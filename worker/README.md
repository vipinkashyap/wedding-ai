# Wedding Album AI - GPU Worker

Serverless GPU worker running on Modal.com

## Setup

1. Install Modal CLI:
```bash
pip install modal
```

2. Authenticate with Modal:
```bash
modal token new
```

3. Create R2 secrets in Modal dashboard:
```bash
modal secret create r2-credentials \
  R2_ACCOUNT_ID=your_account_id \
  R2_ACCESS_KEY_ID=your_access_key \
  R2_SECRET_ACCESS_KEY=your_secret_key
```

4. Deploy:
```bash
modal deploy main.py
```

## Development

Run locally with hot reload:
```bash
modal serve main.py
```

## Architecture

- **GPU**: NVIDIA T4 (~$0.40/hr)
- **Models**: 
  - CLIP (OpenAI) for aesthetic scoring
  - OpenCV for face detection and sharpness
- **Timeout**: 30 minutes max per album
- **Cold start**: ~30 seconds (model loading)

## Cost Estimates

| Photos | Processing Time | Cost |
|--------|----------------|------|
| 500    | ~3-5 min       | ~$0.03 |
| 1500   | ~10-15 min     | ~$0.10 |
| 2000   | ~15-20 min     | ~$0.15 |

## Scoring Weights

- Aesthetic (CLIP): 40%
- Face detection: 25%
- Sharpness: 20%
- Exposure: 15%
