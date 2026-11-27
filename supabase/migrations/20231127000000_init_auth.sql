create extension if not exists pg_trgm;

create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text not null default '',
  avatar_path text,
  phone text,
  status text not null default 'active' check (status in ('active', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid references auth.users on delete cascade primary key,
  role text not null default 'user' check (role in ('user', 'admin'))
);

create table public.categories (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table public.listings (
  id uuid default gen_random_uuid() primary key,
  seller_id uuid references auth.users on delete cascade not null default auth.uid(),
  category_id uuid references public.categories(id) not null,
  title text not null,
  description text not null default '',
  price numeric(14,0) not null check (price >= 0),
  condition text not null check (condition in ('new','like_new','good','fair','poor')),
  city text not null,
  status text not null default 'draft' check (status in ('draft','published','hidden','sold')),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.listing_images (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid references public.listings(id) on delete cascade not null,
  storage_path text not null,
  position integer not null check (position between 0 and 4),
  unique (listing_id, position)
);

create table public.favorites (
  user_id uuid references auth.users on delete cascade not null,
  listing_id uuid references public.listings(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.conversations (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid references public.listings(id) on delete cascade not null,
  buyer_id uuid references auth.users on delete cascade not null,
  seller_id uuid references auth.users on delete cascade not null,
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);

create table public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id uuid references auth.users on delete cascade not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.purchase_requests (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid references public.listings(id) on delete cascade not null,
  buyer_id uuid references auth.users on delete cascade not null,
  seller_id uuid references auth.users on delete cascade not null,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (buyer_id <> seller_id)
);

create table public.audit_logs (
  id uuid default gen_random_uuid() primary key,
  actor_id uuid references auth.users,
  action text not null,
  target_type text not null,
  target_id uuid,
  created_at timestamptz not null default now()
);

create index listings_status_created_idx on public.listings(status, created_at desc);
create index listings_category_status_idx on public.listings(category_id, status);
create index listings_seller_status_idx on public.listings(seller_id, status);
create index listings_price_idx on public.listings(price);
create index listings_title_trgm_idx on public.listings using gin(title gin_trgm_ops);
create index messages_conversation_created_idx on public.messages(conversation_id, created_at desc);
create index favorites_user_idx on public.favorites(user_id);
create index purchase_requests_buyer_status_idx on public.purchase_requests(buyer_id, status);
create index purchase_requests_seller_status_idx on public.purchase_requests(seller_id, status);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.favorites enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.purchase_requests enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

create policy "profiles_public_read" on public.profiles for select using (true);
create policy "profiles_insert_self" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_self" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "roles_read_self" on public.user_roles for select using (auth.uid() = user_id);
create policy "categories_public_read" on public.categories for select using (is_active);
create policy "categories_admin_write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "listings_public_read" on public.listings for select
  using ((status = 'published' and deleted_at is null) or seller_id = auth.uid());
create policy "listings_insert_owner" on public.listings for insert with check (auth.uid() = seller_id);
create policy "listings_update_owner" on public.listings for update using (auth.uid() = seller_id) with check (auth.uid() = seller_id);
create policy "listings_delete_owner" on public.listings for update using (auth.uid() = seller_id) with check (auth.uid() = seller_id);

create policy "listing_images_public_read" on public.listing_images for select
  using (exists (select 1 from public.listings l where l.id = listing_id and (l.status = 'published' or l.seller_id = auth.uid())));
create policy "listing_images_owner_write" on public.listing_images for all
  using (exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid()))
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid()));

create policy "favorites_owner" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "conversations_participants" on public.conversations for all
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);
create policy "messages_participants" on public.messages for all
  using (exists (select 1 from public.conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())))
  with check (
    auth.uid() = sender_id and
    exists (select 1 from public.conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid()))
  );
create policy "purchase_requests_buyer_read" on public.purchase_requests for select using (auth.uid() = buyer_id or auth.uid() = seller_id);
create policy "purchase_requests_buyer_insert" on public.purchase_requests for insert with check (auth.uid() = buyer_id);
create policy "purchase_requests_participant_update" on public.purchase_requests for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);
create policy "audit_admin_read" on public.audit_logs for select using (public.is_admin());
create policy "audit_admin_insert" on public.audit_logs for insert with check (public.is_admin());

insert into public.categories (name, slug, sort_order) values
  ('Đồ điện tử', 'electronics', 1),
  ('Thời trang', 'fashion', 2),
  ('Nội thất', 'furniture', 3),
  ('Sách', 'books', 4),
  ('Khác', 'other', 5);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.accept_purchase_request(request_id uuid)
returns public.purchase_requests language plpgsql security definer set search_path = public as $$
declare
  req public.purchase_requests%rowtype;
  listing_record public.listings%rowtype;
begin
  select * into req from public.purchase_requests where id = request_id for update;
  if req.id is null then raise exception 'NOT_FOUND'; end if;
  if req.seller_id <> auth.uid() then raise exception 'FORBIDDEN'; end if;
  if req.status <> 'pending' then raise exception 'CONFLICT'; end if;

  select * into listing_record from public.listings where id = req.listing_id for update;
  if listing_record.id is null or listing_record.status = 'sold' then raise exception 'CONFLICT'; end if;

  update public.listings set status = 'sold', version = version + 1, updated_at = now()
  where id = req.listing_id and status <> 'sold';
  if not found then raise exception 'CONFLICT'; end if;

  update public.purchase_requests set status = 'accepted', updated_at = now()
  where id = request_id;
  update public.purchase_requests set status = 'rejected', updated_at = now()
  where listing_id = req.listing_id and id <> request_id and status = 'pending';

  insert into public.audit_logs(actor_id, action, target_type, target_id)
  values (auth.uid(), 'accept_purchase_request', 'purchase_request', request_id);

  select * into req from public.purchase_requests where id = request_id;
  return req;
end;
$$;

revoke all on function public.accept_purchase_request(uuid) from public;
grant execute on function public.accept_purchase_request(uuid) to authenticated;

insert into storage.buckets (id, name, public)
values ('remarket-avatars', 'remarket-avatars', false),
       ('remarket-listing-images', 'remarket-listing-images', false)
on conflict (id) do nothing;

create policy "avatar_owner_all" on storage.objects for all
  using (bucket_id = 'remarket-avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'remarket-avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "listing_images_owner_all" on storage.objects for all
  using (bucket_id = 'remarket-listing-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'remarket-listing-images' and (storage.foldername(name))[1] = auth.uid()::text);
