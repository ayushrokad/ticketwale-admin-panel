# Installation Guide

## Prerequisites
- Node.js 20+ (tested on Node v26)
- npm

## Setup
```bash
npm install
cp .env.example .env.local
```
For offline local preview (`npm run dev` only), set `VITE_ENABLE_DEV_AUTH=true`, leave `VITE_API_BASE_URL=` empty, and set `DEV_AUTH_SUPER_ADMIN_EMAIL` / `DEV_AUTH_SUPER_ADMIN_PASSWORD` in `.env.local`. For live or hosted deployments, configure `VITE_API_BASE_URL` in the hosting provider's build environment with a working backend; dev auth remains disabled in production and `npm run preview`. Never commit `.env.local`.
