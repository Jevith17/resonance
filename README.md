# Resonance

Resonance is a self-hosted platform where users can convert text to speech using realistic AI voices, manage their own custom voices (via file upload or in-browser mic recording). Everything runs on open-source models — no ElevenLabs API required.

## Features

- **Text-to-speech generation** — convert any text into realistic speech using the Kokoro open-source TTS model
- **Voice library** — browse and preview a set of default system voices
- **Custom voice cloning** — upload an audio file or record directly in-browser to create your own voice
- **Speech history** — view, play back, download, and delete past generations
- **Authentication** — secure sign-in/sign-up with Clerk, synced to the database via webhooks
- **Error monitoring** — full request/error tracing with Sentry

## Architecture

```
Browser
  │
  ├── Next.js 15 (App Router + tRPC) ──── Vercel
  │      │
  │      ├── Clerk ──────────────── Auth & user management
  │      ├── Neon Postgres (Prisma ORM) ── Database
  │      ├── Cloudflare R2 ──────── Audio file storage
  │      └── Sentry ─────────────── Error monitoring
  │
  └── Kokoro TTS Model ──────────── GPU microservice (Railway)
```

- The **Next.js app** (frontend + tRPC API layer) is deployed on **Vercel**.
- The **Kokoro TTS model** runs as an independent GPU-backed microservice on **Railway**, since Vercel doesn't support long-running GPU inference workloads.
- Audio files never touch the Next.js server directly — browsers upload/download straight to **Cloudflare R2** via presigned URLs.

## Tech Stack

| Layer            | Technology                        |
| ---------------- | --------------------------------- |
| Framework        | Next.js 15 (App Router)           |
| Language         | TypeScript                        |
| API layer        | tRPC                              |
| Database         | Neon Postgres                     |
| ORM              | Prisma                            |
| Auth             | Clerk                             |
| Object storage   | Cloudflare R2 (S3-compatible)     |
| TTS model        | Kokoro (self-hosted, open-source) |
| TTS hosting      | Railway (GPU instance)            |
| Audio playback   | WaveSurfer.js                     |
| UI components    | shadcn/ui                         |
| Error monitoring | Sentry                            |
| App deployment   | Vercel                            |

## Project Structure

```
src/
├── app/
│   ├── (auth)/            → sign-in, sign-up pages
│   ├── (dashboard)/
│   │   ├── dashboard/      → usage stats overview
│   │   ├── text-to-speech/ → main TTS generation UI
│   │   ├── voices/         → voice library & custom voice creation
│   │   └── history/        → past generations
│   └── api/
│       ├── trpc/[trpc]/    → tRPC Next.js route handler
│       └── webhooks/       → clerk/
├── components/
│   ├── ui/                 → shadcn/ui components
│   ├── dashboard/          → sidebar, user-button, layout
│   ├── tts/                → text input panel, voice selector, generate button
│   ├── voices/             → voice card, upload/record dialog
│   └── audio-player/       → WaveSurfer-based waveform player
├── server/
│   ├── trpc.ts             → tRPC context + init (Clerk auth, Prisma client)
│   ├── routers/            → speech.ts, voice.ts (per-feature routers)
│   └── trpc/root.ts        → root App Router
├── lib/
│   ├── db.ts               → Prisma client singleton
│   └── r2.ts                → Cloudflare R2 client + presigned URL helpers
└── trpc/
    └── client.ts           → client-side tRPC + React Query provider
```

## Getting Started

### 1. Clone & install

```bash
git clone <your-repo-url>
cd resonance
npm install
```

### 2. Set up services

- **Neon** — create a project at [neon.tech](https://neon.tech) and grab the Postgres connection string
- **Clerk** — create an application at [clerk.com](https://clerk.com), grab your publishable & secret keys
- **Cloudflare R2** — create a bucket at `dash.cloudflare.com`, generate an API token with Object Read/Write permissions
- **Sentry** — create a project, run `npx @sentry/wizard@latest -i nextjs`
- **Kokoro** — deploy the [Kokoro TTS model](https://github.com/) as a separate Railway service (Docker image/GitHub repo with GPU instance)

### 3. Environment variables

Create a `.env` file:

```bash
# Database
DATABASE_URL=

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=

# Cloudflare R2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
NEXT_PUBLIC_R2_PUBLIC_URL=

# Kokoro TTS
KOKORO_API_URL=

# Sentry
SENTRY_DSN=
SENTRY_ORG=
SENTRY_PROJECT=
```

### 4. Set up the database

```bash
npx prisma db push
npx prisma generate
```

### 5. Run the dev server

```bash
npm run dev
```

Visit `http://localhost:3000`.

## License

Distributed under the AGPL-3.0 License. See LICENSE for more information.

## Security

Refer to [SECURITY.md](./SECURITY.md)
