# Installation Guide

## Prerequisites
- Node.js 20+ (tested on Node v26)
- npm

## Setup
```bash
npm install
cp .env.example .env
```
Optionally set `VITE_API_BASE_URL` (for a live backend) or `ADMIN_DEMO_EMAIL` / `ADMIN_DEMO_PASSWORD` (for local dev preview sign-in). Never commit `.env`.
