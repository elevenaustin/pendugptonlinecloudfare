# PenduGPT™ — AI Website Masterclass Funnel & Training

Official high-converting interactive training funnel and enrollment platform for **PenduGPT™**.

## Features
- **Multi-Step Training Gate**: Step-by-step video progress tracking with anti-skip verification and automatic session resume.
- **Lead Capture & WhatsApp Automation**: Automated registration syncing with n8n and WACRM.
- **Razorpay Integration**: Instant 1-click live checkout with automatic receipt confirmation and verified webhook capture.
- **Full Localization**: Punjabi and English multi-language interface.
- **Admin CRM Panel**: Live dashboard with lead filtering, order reconciliation, and real-time metrics.

---

## Razorpay API & Payment Gateway Configuration

PenduGPT uses Razorpay's Standard Checkout and Server Orders API for secure payments.

### 1. Required Environment Variables

Configure the following variables in your `.env` file (local development) and in your production deployment dashboard (Cloudflare Pages / Vercel):

| Variable Name | Scope | Description | Example / Format |
|---|---|---|---|
| `RAZORPAY_KEY_ID` | Server | Razorpay API Key ID used for server-side order creation (`/api/orders`) | `rzp_live_xxxxxxxxxxxxxx` |
| `VITE_RAZORPAY_KEY_ID` | Client | Razorpay Key ID injected into Vite client bundle for Standard Checkout modal | `rzp_live_xxxxxxxxxxxxxx` |
| `RAZORPAY_KEY_SECRET` | Server-Only | Razorpay Key Secret for HTTP Basic Auth with `https://api.razorpay.com/v1` | `your_secret_key` |
| `RAZORPAY_WEBHOOK_SECRET` | Server-Only | Shared secret for timing-safe HMAC-SHA256 signature verification | `your_webhook_secret` |

> ⚠️ **Security Warning**: `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` must **never** be prefixed with `VITE_` or exposed to the client.

### 2. Webhook Setup (Razorpay Dashboard)

To ensure automatic reconciliation even if the student closes their browser tab immediately after payment, configure Razorpay Webhooks:

1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Navigate to **Account & Settings** ➔ **Webhooks** ➔ **Add New Webhook**.
3. Set **Webhook URL**:
   ```
   https://<your-live-domain>/api/webhooks/razorpay
   ```
   *(Fallback route `/api/razorpay-webhook` is also supported)*
4. Enter your **Secret** and copy it to `RAZORPAY_WEBHOOK_SECRET` in your environment variables.
5. Select the following **Active Events**:
   - `order.paid`
   - `payment.captured`
   - `payment.failed`
6. Click **Save Webhook**.

### 3. Payment Flow & Anti-Bypass Architecture

1. **Pre-requisite Gate**: Server checks that the student completed $\ge$ 95% (815s) of the training video before creating an official Razorpay order.
2. **Order Creation (`createRazorpayOrder`)**: Server calls `POST https://api.razorpay.com/v1/orders` with amount in paise (`249900` for ₹2,499) and logs order state to Supabase.
3. **Checkout Execution**: Razorpay modal opens on client with pre-filled student details.
4. **Signature Verification & WhatsApp Confirmation**:
   - On payment capture, client submits payment ID, order ID, and signature.
   - Webhook verifies `x-razorpay-signature` using HMAC-SHA256 (`crypto.timingSafeEqual`).
   - Order marked `captured`, WhatsApp notification dispatched, and student lead status set to `PAID`.

---

## Development Setup

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run test suite
npx vitest run
```

---

## Build & Deploy to Live Website

```bash
# Production build
npm run build

# Preview build locally
npm run preview
```

### Git Remotes

This project is deployed across two primary repositories:
- `origin`: Cloudflare repository (`https://github.com/elevenaustin/pendugptonlinecloudfare.git`)
- `live`: Live Website production repository (`https://github.com/elevenaustin/pendugptonlinelive.git`)

```bash
# Deploy to GitHub (Cloudflare)
git push origin main

# Deploy to Live Website
git push live main
```
