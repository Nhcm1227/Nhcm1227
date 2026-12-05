# Launchpad

Launchpad connects early-stage startups with angel investors, funds, accelerators, co-founders and early hires.
Everyone needs an account: people sign up with an email and password, then confirm the address with a 6-digit code sent by email before they can use the app.

## Run it

Requires **Node.js 22.5 or newer** (it uses the built-in SQLite module).

```bash
npm install
npm start
```

Open http://localhost:3000. Without an email server configured, the app runs in **development mode**: verification and reset codes are printed in the terminal and shown on the screen, so you can test the whole flow locally. To send real emails, set the `SMTP_*` variables from `.env.example`.

```bash
npm test
```

runs the server tests for sign-up, email verification, lockout after wrong codes, password reset, messaging, votes and cross-site request protection.

## What's inside

| Area | What it does |
| --- | --- |
| Accounts | Sign up, email verification code (expires in 15 min, 5 tries), sign in, forgot/reset password, sign out, delete account |
| Overview | Stage ladder (Idea → Series A) with startups per stage, best matches, deadlines, fundraising readiness |
| Startups | Browse, filter by sector, stage, needs and location; upvote, save, contact |
| Investors | Angels, VCs, syndicates and accelerators with a fit score and the reasons behind it |
| Co-founders | People ranked by how well their skills fill your startup's gaps |
| Matches | Three-way matching: founders ↔ investors and teammates, investors ↔ deal flow, builders ↔ startups |
| Fundraising | Kanban pipeline (Interested → Committed) with drag and drop and progress toward the round |
| Programs | Accelerators, competitions and events with deadline countdowns and "good fit" tags |
| Inbox | Real messages between members, unread badges, templates filled from your profile |
| Profile | Role, sector focus, startup details / investment thesis / skills, readiness checklist |

Real members appear in the directory marked **Member**. The built-in profiles marked **Sample** are fictional examples so the directory is never empty; messages to them are saved but not delivered. Remove them from `public/index.html` (`S0`, `INV0`, `TAL0`) once you have real users.

## Security

- Passwords hashed with scrypt and a per-user salt; login errors never reveal whether an email exists.
- Verification and reset codes are stored hashed, expire after 15 minutes and lock after 5 wrong tries; a new code can be requested once a minute.
- Sessions are random 256-bit tokens in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` when `APP_URL` is https), stored hashed, valid 30 days; resetting the password signs out every other session.
- Rate limits on sign-up, sign-in, resend and reset; writes must be same-origin JSON; strict Content-Security-Policy and other security headers.

## Deploying

Any host that runs Node 22 with a persistent disk works (Render, Railway, Fly.io, a VPS). Set `NODE_ENV=production`, `APP_URL` to your https address, `TRUST_PROXY=1` behind a proxy, `DB_FILE` on the persistent disk and the `SMTP_*` variables. In production the server refuses to start without SMTP, so accounts can never be created without a real verification email.

## Preview mode

Opening `public/index.html` directly (or as a hosted static page) with no server behind it starts a clearly labelled preview: accounts live only in that browser and the code is shown on screen instead of emailed.
