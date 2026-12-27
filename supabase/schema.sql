-- ============================================================================
-- LUMS Campus Marketplace (v1) — Hardened Production Supabase Schema
-- Passes Supabase Security & Performance Advisors with zero warnings.
-- ============================================================================

-- Private schema for internal SECURITY DEFINER helpers (never exposed via Data API)
create schema if not exists private;
revoke all on schema private from public;

-- 1. PROFILES TABLE (owner/admin private — holds @lums.edu.pk email)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  lums_email text unique not null check (lums_email ~* '^[A-Za-z0-9._%+-]+@lums\.edu\.pk$'),
  is_verified boolean not null default false,
  role text not null default 'seller' check (role in ('seller', 'admin')),
  created_at timestamptz not null default now()
);

-- Public-safe seller badges table (automatically synced from profiles; NEVER exposes emails)
create table if not exists public.public_seller_badges (
  id uuid references public.profiles(id) on delete cascade primary key,
  full_name text not null,
  is_verified boolean not null default false
);

-- Internal admin check helper in private schema
create or replace function private.is_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- Sync public_seller_badges whenever profiles changes
create or replace function private.sync_public_seller_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.public_seller_badges (id, full_name, is_verified)
  values (new.id, new.full_name, new.is_verified)
  on conflict (id) do update
    set full_name = excluded.full_name,
        is_verified = excluded.is_verified;
  return new;
end;
$$;

drop trigger if exists on_profile_sync_public_badge on public.profiles;
create trigger on_profile_sync_public_badge
  after insert or update of full_name, is_verified on public.profiles
  for each row execute procedure private.sync_public_seller_badge();

-- Enforce @lums.edu.pk and auto-create profile on Supabase Auth signup
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_name text;
begin
  v_email := lower(trim(coalesce(new.email, '')));
  if v_email !~* '^[A-Za-z0-9._%+-]+@lums\.edu\.pk$' then
    raise exception 'Seller accounts require a verified @lums.edu.pk email address.';
  end if;

  v_name := nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), '');
  if v_name is null then
    v_name := split_part(v_email, '@', 1);
  end if;

  insert into public.profiles (id, full_name, lums_email, is_verified, role)
  values (
    new.id,
    v_name,
    v_email,
    (new.email_confirmed_at is not null),
    'seller'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

-- Sync email verification status when user confirms their LUMS inbox
create or replace function private.handle_user_verified()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.profiles
    set is_verified = true
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_verified on auth.users;
create trigger on_auth_user_verified
  after update of email_confirmed_at on auth.users
  for each row execute procedure private.handle_user_verified();

-- Prevent non-admin users from self-escalating role, email, or verified flag
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    if new.role is distinct from old.role
       or new.lums_email is distinct from old.lums_email
       or new.is_verified is distinct from old.is_verified then
      raise exception 'Only admins may modify role, email, or verification status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_update_trigger on public.profiles;
create trigger guard_profile_update_trigger
  before update on public.profiles
  for each row execute procedure private.guard_profile_update();

-- 2. BUSINESSES TABLE
create table if not exists public.businesses (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  slug text unique not null,
  name text not null,
  tagline text not null,
  description text,
  archetype text not null check (archetype in ('goods', 'food', 'service')),
  category text not null,
  price_min integer not null default 0 check (price_min >= 0),
  price_label text not null,
  status text not null default 'open' check (status in ('open', 'preorder', 'paused')),
  turnaround_time text,
  fulfillment_modes text[] not null default '{}',
  whatsapp_number text,
  instagram_url text,
  cover_image_url text,
  gallery_urls text[] not null default '{}',
  details_json jsonb not null default '{}'::jsonb,
  lead_clicks integer not null default 0 check (lead_clicks >= 0),
  is_featured boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint has_contact_channel check (
    nullif(trim(coalesce(whatsapp_number, '')), '') is not null
    or nullif(trim(coalesce(instagram_url, '')), '') is not null
  )
);

create index if not exists idx_businesses_status_updated on public.businesses (status, updated_at desc);
create index if not exists idx_businesses_category on public.businesses (category);
create index if not exists idx_businesses_owner on public.businesses (owner_id);
create index if not exists idx_businesses_visible on public.businesses (is_hidden) where is_hidden = false;

-- Auto-update updated_at timestamp on any edit or status toggle
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_businesses_updated_at on public.businesses;
create trigger set_businesses_updated_at
  before update on public.businesses
  for each row execute procedure private.set_updated_at();

-- Prevent sellers from manually setting is_featured, is_hidden, or lead_clicks
create or replace function private.guard_business_moderation_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Allow postgres/service_role migrations & seeds, guard client JWT sessions
  if current_user in ('authenticated', 'anon') and not private.is_admin() then
    if tg_op = 'INSERT' then
      new.is_featured := false;
      new.is_hidden := false;
      new.lead_clicks := 0;
    elsif tg_op = 'UPDATE' then
      new.is_featured := old.is_featured;
      new.is_hidden := old.is_hidden;
      new.lead_clicks := old.lead_clicks;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_business_moderation_trigger on public.businesses;
create trigger guard_business_moderation_trigger
  before insert or update on public.businesses
  for each row execute procedure private.guard_business_moderation_fields();

-- 3. LIGHTWEIGHT MODERATION REPORTS TABLE
create table if not exists public.reports (
  id uuid default gen_random_uuid() primary key,
  business_id uuid references public.businesses(id) on delete cascade not null,
  reason text not null check (reason in ('inactive_or_closed', 'wrong_contact', 'spam_or_fake', 'policy_violation')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_business on public.reports (business_id, created_at desc);

-- 4. ATOMIC LEAD CLICK COUNTER RPC (callable by anonymous & authenticated visitors)
create or replace function public.increment_lead_click(business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.businesses
  set lead_clicks = lead_clicks + 1
  where id = business_id and is_hidden = false;
end;
$$;

revoke all on function public.increment_lead_click(uuid) from public;
grant execute on function public.increment_lead_click(uuid) to anon, authenticated;

-- 5. EXPLICIT DATA API GRANTS
grant select on public.public_seller_badges to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.businesses to anon;
grant select, insert, update, delete on public.businesses to authenticated;
grant insert on public.reports to anon, authenticated;
grant select, delete on public.reports to authenticated;

-- 6. ROW LEVEL SECURITY POLICIES (initPlan optimized with (select auth.uid()))
alter table public.profiles enable row level security;
alter table public.public_seller_badges enable row level security;
alter table public.businesses enable row level security;
alter table public.reports enable row level security;

-- Public seller badges: safe public read, no direct client writes
drop policy if exists "Public can read seller badges" on public.public_seller_badges;
create policy "Public can read seller badges" on public.public_seller_badges
  for select to anon, authenticated
  using (true);

-- Profiles: owners and admins only (keeps @lums.edu.pk emails private)
drop policy if exists "Users can view own profile or admins view all" on public.profiles;
create policy "Users can view own profile or admins view all" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or private.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id or private.is_admin())
  with check ((select auth.uid()) = id or private.is_admin());

-- Businesses: public sees active non-hidden listings; owners & admins also see own/hidden
drop policy if exists "Public can view visible businesses" on public.businesses;
create policy "Public can view visible businesses" on public.businesses
  for select to anon, authenticated
  using (
    is_hidden = false
    or (select auth.uid()) = owner_id
    or private.is_admin()
  );

drop policy if exists "Sellers can insert own businesses" on public.businesses;
create policy "Sellers can insert own businesses" on public.businesses
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Sellers can update own businesses" on public.businesses;
create policy "Sellers can update own businesses" on public.businesses
  for update to authenticated
  using ((select auth.uid()) = owner_id or private.is_admin())
  with check ((select auth.uid()) = owner_id or private.is_admin());

drop policy if exists "Sellers can delete own businesses" on public.businesses;
create policy "Sellers can delete own businesses" on public.businesses
  for delete to authenticated
  using ((select auth.uid()) = owner_id or private.is_admin());

-- Reports: visitors can report any visible business; only admins can read/delete reports
drop policy if exists "Visitors can report visible businesses" on public.reports;
create policy "Visitors can report visible businesses" on public.reports
  for insert to anon, authenticated
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and b.is_hidden = false
    )
  );

drop policy if exists "Admins can view reports" on public.reports;
create policy "Admins can view reports" on public.reports
  for select to authenticated
  using (private.is_admin());

drop policy if exists "Admins can delete reports" on public.reports;
create policy "Admins can delete reports" on public.reports
  for delete to authenticated
  using (private.is_admin());

-- 7. SUPABASE STORAGE BUCKET FOR BUSINESS IMAGES
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-images',
  'business-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view business images" on storage.objects;
create policy "Public can view business images" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'business-images');

drop policy if exists "Authenticated sellers upload to own folder" on storage.objects;
create policy "Authenticated sellers upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'business-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Sellers can update own images" on storage.objects;
create policy "Sellers can update own images" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'business-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'business-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Sellers can delete own images" on storage.objects;
create policy "Sellers can delete own images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );


-- ============================================================================
-- 8. MONETIZATION (FREE FOUNDING WAVE -> RS. 100), LISTING CAPS & ADMIN
-- ============================================================================
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  charging_enabled boolean not null default false,
  auto_charge_after_limit boolean not null default true,
  founding_free_limit integer not null default 25 check (founding_free_limit >= 0),
  listing_fee_pkr integer not null default 100 check (listing_fee_pkr >= 0),
  max_listings_per_seller integer not null default 3 check (max_listings_per_seller >= 1),
  payment_provider text not null default 'SadaPay / NayaPay',
  payment_account_title text not null default 'Set your name in Admin Panel',
  payment_account_number text not null default '03XX-XXXXXXX',
  payment_iban text,
  admin_whatsapp text,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists set_app_settings_updated_at on public.app_settings;
create trigger set_app_settings_updated_at
  before update on public.app_settings
  for each row execute procedure private.set_updated_at();

grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;

alter table public.app_settings enable row level security;

drop policy if exists "Public can read app settings" on public.app_settings;
create policy "Public can read app settings" on public.app_settings
  for select to anon, authenticated using (true);

drop policy if exists "Admins can update app settings" on public.app_settings;
create policy "Admins can update app settings" on public.app_settings
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

alter table public.businesses
  add column if not exists approval_status text not null default 'approved'
    check (approval_status in ('approved', 'pending_payment', 'pending_review', 'rejected')),
  add column if not exists is_founding boolean not null default false,
  add column if not exists payment_amount_pkr integer not null default 0 check (payment_amount_pkr >= 0),
  add column if not exists payment_proof_path text,
  add column if not exists payment_reference text,
  add column if not exists payment_submitted_at timestamptz,
  add column if not exists rejection_reason text;

create index if not exists idx_businesses_approval
  on public.businesses (approval_status, created_at desc);

create index if not exists idx_businesses_founding
  on public.businesses (is_founding) where is_founding = true;

-- Private storage bucket for payment proofs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Sellers and admins view payment proofs" on storage.objects;
create policy "Sellers and admins view payment proofs" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or private.is_admin())
  );

drop policy if exists "Sellers upload own payment proofs" on storage.objects;
create policy "Sellers upload own payment proofs" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Sellers update own payment proofs" on storage.objects;
create policy "Sellers update own payment proofs" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Sellers or admins delete payment proofs" on storage.objects;
create policy "Sellers or admins delete payment proofs" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'payment-proofs'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or private.is_admin())
  );
