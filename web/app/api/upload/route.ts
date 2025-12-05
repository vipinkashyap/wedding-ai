import { NextRequest, NextResponse } from 'next/server';
import { getUploadUrl, generateAlbumId } from '@/lib/r2';

export const runtime = 'edge';

// Rate limiting: simple in-memory store (use Redis in production)
const uploadCounts = new Map<string, { count: number; resetAt: number }>();
const MAX_UPLOADS_PER_HOUR = 50;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = uploadCounts.get(ip);
  
  if (!record || record.resetAt < now) {
    uploadCounts.set(ip, { count: 1, resetAt: now + 3600000 });
    return true;
  }
  
  if (record.count >= MAX_UPLOADS_PER_HOUR) {
    return false;
  }
  
  record.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { files, albumId: existingAlbumId } = body;
    
    if (!files || !Array.isArray(files)) {
      return NextResponse.json(
        { error: 'Missing files array' },
        { status: 400 }
      );
    }

    // Limit: max 2000 photos per album
    if (files.length > 2000) {
      return NextResponse.json(
        { error: 'Maximum 2000 photos per album' },
        { status: 400 }
      );
    }

    const albumId = existingAlbumId || generateAlbumId();
    
    // Generate presigned URLs for each file
    const uploadUrls = await Promise.all(
      files.map(async (file: { name: string; type: string }) => {
        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
          throw new Error(`Invalid file type: ${file.type}`);
        }

        const key = `albums/${albumId}/uploads/${Date.now()}-${file.name}`;
        const uploadUrl = await getUploadUrl(key, file.type);
        
        return {
          name: file.name,
          key,
          uploadUrl,
        };
      })
    );

    return NextResponse.json({
      albumId,
      uploads: uploadUrls,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
