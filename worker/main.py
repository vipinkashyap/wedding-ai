"""
Wedding Album AI - GPU Worker
Runs on Modal.com for serverless GPU processing

Deploy with: modal deploy main.py
"""

import modal
import os
from pathlib import Path

# Define the Modal app
app = modal.App("wedding-album-ai")

# Create a container image with all dependencies
image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install([
        "torch",
        "torchvision",
        "transformers",
        "pillow",
        "numpy",
        "opencv-python-headless",
        "boto3",
        "scikit-learn",
        "fastapi[standard]"
    ])
)

# Secrets for R2 access
r2_secret = modal.Secret.from_name("r2-credentials")


@app.cls(
    image=image,
    gpu="T4",  # Cheapest GPU, ~$0.40/hr
    timeout=1800,  # 30 min max
    secrets=[r2_secret],
)
class AlbumProcessor:
    """Process wedding photos and select the best ones."""

    @modal.enter()
    def setup(self):
        """Load models on container startup."""
        import torch
        from transformers import CLIPProcessor, CLIPModel
        
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"Using device: {self.device}")
        
        # Load CLIP for aesthetic/semantic understanding
        print("Loading CLIP model...")
        self.clip_model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").to(self.device)
        self.clip_processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        
        print("Models loaded!")

    @modal.method()
    def process_album(
        self,
        album_id: str,
        photo_keys: list[str],
        tier: str,
        r2_bucket: str,
    ) -> dict:
        """
        Process an album and select the best photos.
        
        Args:
            album_id: Unique album identifier
            photo_keys: List of R2 keys for uploaded photos
            tier: 'basic', 'premium', or 'cinematic'
            r2_bucket: R2 bucket name
            
        Returns:
            dict with selected photo keys and scores
        """
        import boto3
        from PIL import Image
        import io
        import numpy as np
        import cv2
        import torch
        import json

        # Tier configuration
        tier_config = {
            "basic": {"max_photos": 500, "selections": 50},
            "premium": {"max_photos": 1500, "selections": 80},
            "cinematic": {"max_photos": 2000, "selections": 120},
        }
        config = tier_config.get(tier, tier_config["premium"])
        
        # Initialize R2 client
        r2 = boto3.client(
            "s3",
            endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
            aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
            aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        )
        
        # Process each photo
        photo_scores = []
        
        for i, key in enumerate(photo_keys[:config["max_photos"]]):
            try:
                # Download from R2
                response = r2.get_object(Bucket=r2_bucket, Key=key)
                image_data = response["Body"].read()
                
                # Load image
                image = Image.open(io.BytesIO(image_data)).convert("RGB")
                
                # Score the image
                scores = self._score_image(image)
                
                photo_scores.append({
                    "key": key,
                    "scores": scores,
                    "total_score": self._calculate_total_score(scores),
                })
                
                if i % 50 == 0:
                    print(f"Processed {i + 1}/{len(photo_keys)} photos")
                    
            except Exception as e:
                print(f"Error processing {key}: {e}")
                continue
        
        # Select top photos
        photo_scores.sort(key=lambda x: x["total_score"], reverse=True)
        
        # Ensure diversity (don't pick too many similar photos)
        selected = self._select_diverse(photo_scores, config["selections"])
        
        # Upload results to R2
        results = {
            "album_id": album_id,
            "tier": tier,
            "total_processed": len(photo_scores),
            "selected": selected,
        }
        
        results_key = f"albums/{album_id}/results.json"
        r2.put_object(
            Bucket=r2_bucket,
            Key=results_key,
            Body=json.dumps(results),
            ContentType="application/json",
        )
        
        return results

    def _score_image(self, image: "Image.Image") -> dict:
        """Score an image on multiple criteria."""
        import torch
        import cv2
        import numpy as np
        
        scores = {}
        
        # 1. Technical quality (sharpness)
        img_array = np.array(image)
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        scores["sharpness"] = min(laplacian_var / 500, 1.0)  # Normalize
        
        # 2. Exposure (not too dark or bright)
        brightness = np.mean(gray) / 255
        # Optimal brightness around 0.4-0.6
        scores["exposure"] = 1 - abs(brightness - 0.5) * 2
        
        # 3. Face detection (OpenCV Haar cascades)
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        )
        faces = face_cascade.detectMultiScale(gray, 1.1, 4)
        scores["has_faces"] = min(len(faces) / 3, 1.0)  # More faces = better (up to 3)
        
        # 4. CLIP aesthetic score
        inputs = self.clip_processor(images=image, return_tensors="pt").to(self.device)
        
        # Score against positive prompts
        positive_prompts = [
            "a beautiful wedding photo",
            "an emotional moment",
            "professional photography",
            "happy people celebrating",
        ]
        
        text_inputs = self.clip_processor(
            text=positive_prompts, return_tensors="pt", padding=True
        ).to(self.device)
        
        with torch.no_grad():
            image_features = self.clip_model.get_image_features(**inputs)
            text_features = self.clip_model.get_text_features(**text_inputs)
            
            # Cosine similarity
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
            text_features = text_features / text_features.norm(dim=-1, keepdim=True)
            
            similarities = (image_features @ text_features.T).squeeze()
            scores["aesthetic"] = float(similarities.mean())
        
        return scores

    def _calculate_total_score(self, scores: dict) -> float:
        """Weighted combination of all scores."""
        weights = {
            "sharpness": 0.2,
            "exposure": 0.15,
            "has_faces": 0.25,
            "aesthetic": 0.4,
        }
        
        total = 0
        for key, weight in weights.items():
            total += scores.get(key, 0) * weight
            
        return total

    def _select_diverse(self, scored_photos: list, num_select: int) -> list:
        """Select diverse photos (avoid too many similar ones)."""
        # Simple approach: just take top N for now
        # TODO: Add embedding-based diversity selection
        
        selected = []
        for photo in scored_photos[:num_select]:
            selected.append({
                "key": photo["key"],
                "score": float(photo["total_score"]),
            })
            
        return selected


# Webhook endpoint for triggering jobs
@app.function(image=image, secrets=[r2_secret])
@modal.fastapi_endpoint(method="POST")
def process_webhook(data: dict):
    """HTTP endpoint to trigger album processing."""
    processor = AlbumProcessor()
    
    result = processor.process_album.remote(
        album_id=data["albumId"],
        photo_keys=data["photoKeys"],
        tier=data["tier"],
        r2_bucket=data["r2Bucket"],
    )
    
    # TODO: Call callback URL with results
    # callback_url = data.get("callbackUrl")
    # if callback_url:
    #     import requests
    #     requests.post(callback_url, json=result)
    
    return {"status": "complete", "result": result}


# Local testing
if __name__ == "__main__":
    # Test locally with: python main.py
    print("Run with: modal serve main.py (for dev) or modal deploy main.py (for prod)")
