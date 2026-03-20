# AI Instagram Autopilot

Autonomous pipeline: discover trending topics, plan/write with Claude, render carousel images (Satori), upload to R2, publish via Meta Graph API or Late.dev (`PUBLISH_PROVIDER`).

## Setup

1. Copy `.env.agent` to `.env.agent` (or export vars) and fill in keys.
2. `npm install`
3. `npm run start` (or `npm run init-db` once for DB table)

## GitHub Actions

Configure repository secrets as listed in `.github/workflows/instagram-agent.yml`.
