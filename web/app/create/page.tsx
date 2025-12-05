'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import clsx from 'clsx';

type UploadStatus = 'idle' | 'uploading' | 'processing' | 'complete' | 'error';

interface FileWithPreview extends File {
  preview?: string;
}

export default function CreatePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedTier, setSelectedTier] = useState<'basic' | 'premium' | 'cinematic'>('premium');

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      file => file.type.startsWith('image/')
    );
    
    addFiles(droppedFiles);
  }, []);

  const addFiles = (newFiles: File[]) => {
    // Limit to 2000 photos
    const totalFiles = [...files, ...newFiles].slice(0, 2000);
    
    // Add preview URLs for first 20 files
    const filesWithPreviews = totalFiles.map((file, i) => {
      if (i < 20 && !('preview' in file)) {
        return Object.assign(file, {
          preview: URL.createObjectURL(file),
        });
      }
      return file;
    });
    
    setFiles(filesWithPreviews);
    setError(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => {
      const newFiles = [...prev];
      const removed = newFiles.splice(index, 1)[0];
      if (removed.preview) {
        URL.revokeObjectURL(removed.preview);
      }
      return newFiles;
    });
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please add some photos first');
      return;
    }

    setStatus('uploading');
    setProgress(0);
    setError(null);

    try {
      // Step 1: Get presigned URLs
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: files.map(f => ({ name: f.name, type: f.type })),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to get upload URLs');
      }

      const { albumId, uploads } = await response.json();

      // Step 2: Upload files directly to R2
      const uploadedKeys: string[] = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const upload = uploads[i];
        
        await fetch(upload.uploadUrl, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': file.type,
          },
        });

        uploadedKeys.push(upload.key);
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }

      // Step 3: Trigger processing
      setStatus('processing');
      
      const processResponse = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          albumId,
          tier: selectedTier,
          photoKeys: uploadedKeys,
        }),
      });

      if (!processResponse.ok) {
        throw new Error('Failed to start processing');
      }

      // Redirect to album page to see results
      router.push(`/album/${albumId}`);
      
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const tierConfig = {
    basic: { photos: 500, selections: 50, price: 19 },
    premium: { photos: 1500, selections: 80, price: 29 },
    cinematic: { photos: 2000, selections: 120, price: 39 },
  };

  return (
    <main className="min-h-screen bg-cream">
      {/* Header */}
      <nav className="border-b border-champagne bg-cream/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl text-wine">
            Album AI
          </Link>
          <span className="text-charcoal/50">Create Your Album</span>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Tier Selection */}
        <div className="mb-10">
          <h2 className="font-display text-2xl text-charcoal mb-4">Choose Your Plan</h2>
          <div className="grid grid-cols-3 gap-4">
            {(['basic', 'premium', 'cinematic'] as const).map((tier) => (
              <button
                key={tier}
                onClick={() => setSelectedTier(tier)}
                className={clsx(
                  'p-4 rounded-xl border-2 transition-all text-left',
                  selectedTier === tier
                    ? 'border-wine bg-wine/5'
                    : 'border-champagne hover:border-rose'
                )}
              >
                <span className="font-display text-xl capitalize">{tier}</span>
                <span className="font-display text-3xl text-wine block">${tierConfig[tier].price}</span>
                <span className="text-sm text-charcoal/50">
                  Up to {tierConfig[tier].photos} photos → {tierConfig[tier].selections} selections
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Upload Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={clsx(
            'drop-zone p-12 text-center cursor-pointer',
            isDragging && 'active',
            status !== 'idle' && 'pointer-events-none opacity-50'
          )}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          
          {files.length === 0 ? (
            <>
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-champagne flex items-center justify-center">
                <svg className="w-8 h-8 text-wine" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="font-display text-2xl text-charcoal mb-2">
                Drop your photos here
              </h3>
              <p className="text-charcoal/50">
                or click to browse • JPG, PNG, HEIC • Max {tierConfig[selectedTier].photos} photos
              </p>
            </>
          ) : (
            <>
              <h3 className="font-display text-2xl text-charcoal mb-2">
                {files.length} photos selected
              </h3>
              <p className="text-charcoal/50 mb-4">
                Drop more or click to add • {tierConfig[selectedTier].photos - files.length} slots remaining
              </p>
            </>
          )}
        </div>

        {/* Preview Grid */}
        {files.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl text-charcoal">Preview</h3>
              <button
                onClick={() => setFiles([])}
                className="text-sm text-charcoal/50 hover:text-wine"
              >
                Clear all
              </button>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {files.slice(0, 20).map((file, i) => (
                <div key={i} className="relative aspect-square group">
                  {file.preview ? (
                    <img
                      src={file.preview}
                      alt={file.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-full bg-champagne rounded-lg flex items-center justify-center">
                      <span className="text-xs text-charcoal/50">No preview</span>
                    </div>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(i);
                    }}
                    className="absolute top-1 right-1 w-6 h-6 bg-charcoal/80 text-cream rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
              {files.length > 20 && (
                <div className="aspect-square bg-champagne rounded-lg flex items-center justify-center">
                  <span className="text-charcoal/50">+{files.length - 20} more</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
            {error}
          </div>
        )}

        {/* Progress */}
        {(status === 'uploading' || status === 'processing') && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-charcoal/70">
                {status === 'uploading' ? 'Uploading photos...' : 'AI is curating your album...'}
              </span>
              <span className="text-charcoal/50">{progress}%</span>
            </div>
            <div className="h-2 bg-champagne rounded-full overflow-hidden">
              <div
                className="h-full bg-wine transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-10 flex items-center justify-between">
          <div>
            <span className="text-charcoal/50">Total: </span>
            <span className="font-display text-3xl text-wine">${tierConfig[selectedTier].price}</span>
          </div>
          <button
            onClick={handleUpload}
            disabled={files.length === 0 || status !== 'idle'}
            className={clsx(
              'px-10 py-4 rounded-full text-lg font-medium transition-all',
              files.length > 0 && status === 'idle'
                ? 'bg-wine text-cream hover:bg-wine/90 shadow-lg shadow-wine/20'
                : 'bg-champagne text-charcoal/40 cursor-not-allowed'
            )}
          >
            {status === 'idle' && 'Create Album'}
            {status === 'uploading' && 'Uploading...'}
            {status === 'processing' && 'Processing...'}
            {status === 'error' && 'Try Again'}
          </button>
        </div>

        {/* Trust Note */}
        <p className="mt-8 text-center text-sm text-charcoal/40">
          Your photos are encrypted and automatically deleted after 30 days.
          <br />
          We never share or sell your data.
        </p>
      </div>
    </main>
  );
}
