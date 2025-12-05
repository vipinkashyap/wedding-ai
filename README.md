# Wedding Album AI

Cloud-based AI photo curation for wedding albums. Upload thousands of photos, get a beautifully curated album in minutes.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Next.js App   │────▶│ Cloudflare R2   │────▶│   Modal GPU     │
│   (Vercel)      │     │ (Photo Storage) │     │   (AI Worker)   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                                                │
        │              ┌─────────────────┐              │
        └─────────────▶│     Stripe      │◀─────────────┘
                       │   (Payments)    │
                       └─────────────────┘
```

## Stack

- **Frontend**: Next.js 14 (App Router), Tailwind CSS
- **Storage**: Cloudflare R2 (S3-compatible, no egress fees)
- **GPU Compute**: Modal.com (serverless, pay-per-second)
- **Payments**: Stripe Checkout
- **Auth**: Email magic links (or Clerk later)

## Structure

```
/web        → Next.js frontend
/worker     → Python AI worker (Modal)
```

## Cost Estimates

| Component | Cost |
|-----------|------|
| R2 Storage | $0.015/GB/month |
| Modal GPU | ~$0.50-1.00 per album |
| Vercel | Free tier |
| Stripe | 2.9% + $0.30 per transaction |

## Safe Limits

- Max 2000 photos per upload
- Max 500MB per photo
- Spending caps on Modal ($50/month to start)
- Rate limiting on uploads

## Local Development

```bash
# Install dependencies
cd web && npm install

# Set up environment variables
cp .env.example .env.local

# Run dev server
npm run dev
```

## Environment Variables

```
# Cloudflare R2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=

# Modal
MODAL_TOKEN_ID=
MODAL_TOKEN_SECRET=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Deployment

1. Deploy web to Vercel
2. Deploy worker to Modal (`modal deploy worker/main.py`)
3. Set up R2 bucket in Cloudflare
4. Configure Stripe webhooks
