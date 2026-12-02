<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/64c63546-587e-40d4-b5f3-530f51880056

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the Supabase variables in [.env.local](.env.local). If enabling Gemini API calls, also add `GEMINI_API_KEY`.
3. Run the app:
   `npm run dev`

## Supabase setup

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` using the
values from your Supabase project's API settings. The anon/publishable key is
used by the browser client; do not put a service-role key or PostgreSQL
connection string in frontend environment variables. `.env.local` is ignored
by Git.

The existing tables and RLS policies are not recreated by this app. Apply
`supabase/migrations/20261202000000_contribute_to_savings_goal.sql` once in the
Supabase SQL Editor to enable atomic goal contributions. The function runs as
the authenticated user and remains subject to the tables' RLS policies.
