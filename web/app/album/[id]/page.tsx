"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type AlbumStatus = "processing" | "complete" | "failed";

interface Photo {
  key: string;
  url: string;
  score: number;
  selected: boolean;
}

export default function AlbumPage() {
  const params = useParams();
  const albumId = params.id as string;

  const [status, setStatus] = useState<AlbumStatus>("processing");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("Starting analysis...");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedCount, setSelectedCount] = useState(0);

  // Fetch actual album data when complete
  const fetchAlbumData = async () => {
    try {
      const response = await fetch(`/api/album/${albumId}`);
      if (response.ok) {
        const data = await response.json();
        const sortedPhotos = (data.photos || []).sort(
          (a: Photo, b: Photo) => b.score - a.score
        );
        setPhotos(sortedPhotos);
        setSelectedCount(sortedPhotos.length);
        setStatus("complete");
        return true;
      }
    } catch (error) {
      console.error("Failed to fetch album:", error);
    }
    return false;
  };

  // Poll for status updates
  useEffect(() => {
    if (status !== "processing") return;

    const pollStatus = async () => {
      try {
        const response = await fetch(`/api/process?albumId=${albumId}`);
        const data = await response.json();

        setProgress(data.progress || 0);
        setMessage(data.message || "Processing...");

        if (data.status === "complete") {
          // Fetch the actual photos from R2
          await fetchAlbumData();
        } else if (data.status === "failed") {
          setStatus("failed");
        }
      } catch (error) {
        console.error("Failed to fetch status:", error);
      }
    };

    // Check immediately in case already complete
    pollStatus();

    const interval = setInterval(pollStatus, 2000);

    return () => {
      clearInterval(interval);
    };
  }, [albumId, status]);

  const togglePhoto = (index: number) => {
    const wasSelected = photos[index].selected;
    setPhotos((prev) => {
      const newPhotos = [...prev];
      newPhotos[index] = {
        ...newPhotos[index],
        selected: !newPhotos[index].selected,
      };
      return newPhotos;
    });
    setSelectedCount((prev) => (wasSelected ? prev - 1 : prev + 1));
  };

  return (
    <main className="min-h-screen bg-cream">
      {/* Header */}
      <nav className="border-b border-champagne bg-cream/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl text-wine">
            Album AI
          </Link>
          {status === "complete" && (
            <button className="px-5 py-2.5 bg-wine text-cream rounded-full hover:bg-wine/90 transition-colors">
              Download Album
            </button>
          )}
        </div>
      </nav>

      {/* Processing State */}
      {status === "processing" && (
        <div className="max-w-xl mx-auto px-6 py-32 text-center">
          <div className="w-20 h-20 mx-auto mb-8 relative">
            <div className="absolute inset-0 rounded-full border-4 border-champagne"></div>
            <div
              className="absolute inset-0 rounded-full border-4 border-wine border-t-transparent animate-spin"
              style={{ animationDuration: "1.5s" }}
            ></div>
          </div>
          <h1 className="font-display text-3xl text-charcoal mb-4">
            Creating Your Album
          </h1>
          <p className="text-charcoal/60 mb-8">{message}</p>
          <div className="h-2 bg-champagne rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-wine transition-all duration-500"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          <span className="text-sm text-charcoal/40">
            {Math.round(progress)}% complete
          </span>
        </div>
      )}

      {/* Failed State */}
      {status === "failed" && (
        <div className="max-w-xl mx-auto px-6 py-32 text-center">
          <div className="w-20 h-20 mx-auto mb-8 bg-red-100 rounded-full flex items-center justify-center">
            <span className="text-4xl">😕</span>
          </div>
          <h1 className="font-display text-3xl text-charcoal mb-4">
            Something Went Wrong
          </h1>
          <p className="text-charcoal/60 mb-8">
            We couldn't process your album. Please try again.
          </p>
          <Link
            href="/create"
            className="inline-block px-8 py-4 bg-wine text-cream rounded-full hover:bg-wine/90"
          >
            Try Again
          </Link>
        </div>
      )}

      {/* Complete State - Gallery */}
      {status === "complete" && (
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display text-3xl text-charcoal">
                Your Curated Album
              </h1>
              <p className="text-charcoal/60 mt-1">
                {selectedCount} photos selected • Click to deselect
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-charcoal/50">
                Album ID: {albumId}
              </span>
            </div>
          </div>

          {/* Photo Grid */}
          <div className="photo-grid">
            {photos.map((photo, i) => (
              <button
                key={photo.key}
                onClick={() => togglePhoto(i)}
                className={`relative rounded-xl overflow-hidden transition-all ${
                  !photo.selected
                    ? "opacity-40 grayscale"
                    : "hover:scale-[1.02]"
                }`}
              >
                <img
                  src={photo.url}
                  alt={`Photo ${i + 1}`}
                  className="w-full"
                  loading="lazy"
                />
                {photo.selected && (
                  <div className="absolute top-2 right-2 w-6 h-6 bg-wine text-cream rounded-full flex items-center justify-center text-xs">
                    ✓
                  </div>
                )}
                <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/50 text-white text-xs rounded">
                  Score: {Math.round(photo.score * 100)}
                </div>
              </button>
            ))}
          </div>

          {/* Bottom Actions */}
          <div className="fixed bottom-0 left-0 right-0 bg-cream/90 backdrop-blur-md border-t border-champagne p-4">
            <div className="max-w-6xl mx-auto flex items-center justify-between">
              <div>
                <span className="text-charcoal/50">
                  {selectedCount} photos selected
                </span>
              </div>
              <div className="flex items-center gap-4">
                <button className="px-6 py-3 border-2 border-rose text-charcoal rounded-full hover:bg-rose/10">
                  Request Changes
                </button>
                <button
                  onClick={async () => {
                    const selectedPhotos = photos.filter((p) => p.selected);
                    for (let i = 0; i < selectedPhotos.length; i++) {
                      const photo = selectedPhotos[i];
                      const link = document.createElement("a");
                      link.href = `/api/download?key=${encodeURIComponent(
                        photo.key
                      )}`;
                      link.download =
                        photo.key.split("/").pop() || `photo-${i + 1}.jpg`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      // Delay between downloads
                      await new Promise((r) => setTimeout(r, 500));
                    }
                  }}
                  className="px-6 py-3 bg-wine text-cream rounded-full hover:bg-wine/90 shadow-lg shadow-wine/20"
                >
                  Download Selected ({selectedCount})
                </button>
              </div>
            </div>
          </div>

          {/* Spacer for fixed bottom bar */}
          <div className="h-24"></div>
        </div>
      )}
    </main>
  );
}
