import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { albumId, tier, photoKeys } = body;

    if (!albumId || !tier || !photoKeys) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate tier
    const validTiers = ["basic", "premium", "cinematic"];
    if (!validTiers.includes(tier)) {
      return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
    }

    // TODO: Verify payment via Stripe before processing
    // For now, we'll skip this step during development

    // Trigger Modal GPU job
    // In production, this would call the Modal API
    const modalWebhookUrl = process.env.MODAL_WEBHOOK_URL;

    if (modalWebhookUrl) {
      // Call Modal to start processing
      const response = await fetch(modalWebhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.MODAL_TOKEN_SECRET}`,
        },
        body: JSON.stringify({
          albumId,
          tier,
          photoKeys,
          r2Bucket: process.env.R2_BUCKET_NAME,
          callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhook/modal`,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to trigger processing");
      }
    }

    // Return job ID for polling
    return NextResponse.json({
      jobId: `job-${albumId}`,
      status: "processing",
      estimatedTime: tier === "basic" ? 300 : tier === "premium" ? 180 : 120, // seconds
    });
  } catch (error) {
    console.error("Process error:", error);
    return NextResponse.json(
      { error: "Failed to start processing" },
      { status: 500 }
    );
  }
}

// GET: Check job status
// GET: Check job status
export async function GET(request: NextRequest) {
  const albumId = request.nextUrl.searchParams.get("albumId");

  if (!albumId) {
    return NextResponse.json({ error: "Missing albumId" }, { status: 400 });
  }

  // Check R2 for results.json
  try {
    const { S3Client, GetObjectCommand } = await import("@aws-sdk/client-s3");

    const r2 = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });

    const command = new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME || "wedding-ai-photos",
      Key: `albums/${albumId}/results.json`,
    });

    const response = await r2.send(command);
    const bodyString = await response.Body?.transformToString();

    if (bodyString) {
      // Results exist - job is complete
      return NextResponse.json({
        albumId,
        status: "complete",
        progress: 100,
        message: "Album ready!",
      });
    }
  } catch (error: any) {
    // If results.json doesn't exist, job is still processing
    if (error.name !== "NoSuchKey") {
      console.error("Error checking results:", error);
    }
  }

  // Still processing
  return NextResponse.json({
    albumId,
    status: "processing",
    progress: 50,
    message: "AI is analyzing your photos...",
  });
}
