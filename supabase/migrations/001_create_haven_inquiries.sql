-- Run in the Supabase SQL editor before enabling production enquiries.
create table if not exists public.haven_inquiries (
  id uuid primary key,
  created_at timestamptz not null,
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) <= 254),
  phone text not null default '',
  interest text not null check (interest in (
    'Private viewing',
    'Property details',
    'Architecture and design',
    'Other enquiry'
  )),
  message text not null default '' check (char_length(message) <= 2000)
);

alter table public.haven_inquiries enable row level security;

-- Browser clients must not read or write enquiries. The server uses the
-- service-role key, which must remain in a Vercel server-side environment var.
revoke all on table public.haven_inquiries from anon, authenticated;
grant insert on table public.haven_inquiries to service_role;
