# LUMS Campus Marketplace

A fast, mobile-first student business discovery directory for LUMS (Lahore University of Management Sciences). Zero shopping carts or checkout fees — students discover verified `@lums.edu.pk` campus businesses (hoodies, midnight food, Turnitin checks, hostel printing, tutoring, thrift) and reach out directly via pre-filled WhatsApp messages or Instagram DMs.

## Tech Stack
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4 + React Router + Lucide React
- **Backend:** Supabase (PostgreSQL + Row Level Security + `@lums.edu.pk` Auth + Storage)
- **Hosting:** Cloudflare Workers Static Assets (`not_found_handling: "single-page-application"`)

## Local Development

```bash
npm install
cp .env.example .env   # Optional: leave blank to run in Demo Mode with localStorage
npm run dev
```

## Database Setup (Supabase)
Run [supabase/schema.sql](supabase/schema.sql) inside the Supabase SQL Editor to create all tables, `@lums.edu.pk` signup triggers, RLS policies, atomic lead-click RPC, and the `business-images` storage bucket.

## Production Build

```bash
npm run build
```
