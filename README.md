# NaukriGhar

Mobile-first Pakistan jobs portal built with React, Vite and Supabase.

## Local development

1. Install Node.js 20.19+ or 22.12+.
2. Copy `.env.example` to `.env.local`.
3. Add the Supabase project URL and publishable key.
4. Run `npm install` and `npm run dev`.

## Environment variables

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Only the Supabase publishable key belongs in browser code. Never add a service-role or secret key to this project.

## Deployment

Import this repository into Vercel, add the two environment variables above, and deploy. Build command: `npm run build`; output directory: `dist`.

The jobs page reads published rows from `public.jobs`. Current database fields used: `status`, `title`, `company_name`, `city`, `category`, `job_type`, `work_mode`, `description`, `last_date`, `posted_at`, `is_verified`, `apply_url`, `source_name`.
