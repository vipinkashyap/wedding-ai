import { NextRequest, NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME || "wedding-ai-photos";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: albumId } = await params;

  try {
    // Fetch results.json from R2
    const command = new GetObjectCommand({
      Bucket: BUCKET,
      Key: `albums/${albumId}/results.json`,
    });

    const response = await r2.send(command);
    const bodyString = await response.Body?.transformToString();

    if (!bodyString) {
      return NextResponse.json({ error: "Results not found" }, { status: 404 });
    }

    // Parse results - handle Python's str() format if needed
    let results;
    try {
      results = JSON.parse(bodyString);
    } catch {
      // Python's str() uses single quotes, try to fix it
      const fixedJson = bodyString
        .replace(/'/g, '"')
        .replace(/None/g, "null")
        .replace(/True/g, "true")
        .replace(/False/g, "false");
      results = JSON.parse(fixedJson);
    }

    // Generate signed URLs for each selected photo
    const photosWithUrls = await Promise.all(
      (results.selected || []).map(
        async (photo: { key: string; score: number }) => {
          const signedUrl = await getSignedUrl(
            r2,
            new GetObjectCommand({
              Bucket: BUCKET,
              Key: photo.key,
            }),
            { expiresIn: 3600 }
          );

          return {
            key: photo.key,
            url: signedUrl,
            score: photo.score,
            selected: true,
          };
        }
      )
    );

    return NextResponse.json({
      albumId: results.album_id,
      tier: results.tier,
      totalProcessed: results.total_processed,
      photos: photosWithUrls,
    });
  } catch (error: any) {
    console.error("Error fetching album:", error);

    if (error.name === "NoSuchKey") {
      return NextResponse.json({ error: "Album not found" }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Failed to fetch album" },
      { status: 500 }
    );
  }
}
