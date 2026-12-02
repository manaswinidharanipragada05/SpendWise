# SpendWise Frontend

React + TypeScript + Vite web application for **SpendWise** personal finance, budgeting, and expense tracking.

## Prerequisites

- Node.js (v20+ recommended)
- npm

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` (or `.env.local`).
3. Start the development server:
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.

## Available Scripts

- `npm run dev` — Start Vite development server on port 3000
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)

## Supabase Setup

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the values from your Supabase Project Dashboard -> Settings -> API.

- Only use the **anon/publishable** key in frontend environment variables.
- Never place a `service_role` key, `SUPABASE_JWT_SECRET`, or `DATABASE_URL` in frontend `.env` files.
- Apply [`supabase/migrations/20261202000000_contribute_to_savings_goal.sql`](supabase/migrations/20261202000000_contribute_to_savings_goal.sql) once in the Supabase SQL Editor to enable atomic goal contributions.
