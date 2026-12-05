# Ashclock (web + API)

Live: https://dong-ho-doi-nguoi.vercel.app

A countdown to your expected death, built from your habits. Separate pages:
Clock `/`, Certificate `/certificate`, What is left `/weeks`, Tasks `/tasks`, Hours `/hours`, Rank `/rank`,
Profile `/profile`, You `/account`, Premium `/premium`, Terms `/terms`, Admin `/admin`.

Pages are generated from one template: edit `scripts/pages.py`, then run `python3 scripts/pages.py`.
Shared code lives in `public/assets/core.js` and `public/assets/app.css`.

## Run locally

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

## Money

- **Premium**: 24,000 VND per 30 days, paid by bank QR (payOS) or Visa/Mastercard (VNPAY). No auto-renewal.
  Premium removes ads, unlocks unlimited tasks and deadline alarms. New accounts get 3 days free.
- **Ads**: Google AdSense for everyone without Premium. Set `ADSENSE_CLIENT` (`ca-pub-…`) and optionally
  `ADSENSE_SLOT` on Vercel; `/ads.txt` is generated from it. Until then a house ad promotes Premium.

## Environment variables (Vercel)

| Name | Purpose |
|---|---|
| `SESSION_SECRET` | Signs sessions (set) |
| `ADMIN_CLAIM_CODE` | One-time code to become admin at `/admin` (set) |
| `BLOB_READ_WRITE_TOKEN` | Private Vercel Blob store (set) |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` | Bank QR payments |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_URL` | Card payments (`VNPAY_URL` = production endpoint when live) |
| `ADSENSE_CLIENT`, `ADSENSE_SLOT` | Ads |
| `DATA_KEY` | AES-256 key for encrypting stored data (set). Never change it, or stored data becomes unreadable |
| `APP_URL` | Canonical URL once a custom domain is attached |

Webhook / IPN URLs to give the payment providers are shown on `/admin`.
