begin;

alter table public.listings
  add column if not exists last_mutation_id text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'remarket-avatars',
  'remarket-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "purchase_requests_participant_update" on public.purchase_requests;
create policy "purchase_requests_participant_update"
  on public.purchase_requests
  for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

create or replace function public.validate_purchase_request_insert()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  listing_seller_id uuid;
  listing_status text;
begin
  if auth.uid() is null
    or new.buyer_id <> auth.uid()
    or new.status <> 'pending' then
    raise exception 'FORBIDDEN';
  end if;

  select seller_id, status
    into listing_seller_id, listing_status
  from public.listings
  where id = new.listing_id;

  if not found or listing_status <> 'published' or listing_seller_id <> new.seller_id
    or listing_seller_id = new.buyer_id then
    raise exception 'CONFLICT';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists purchase_request_insert_guard on public.purchase_requests;
create trigger purchase_request_insert_guard
  before insert on public.purchase_requests
  for each row execute function public.validate_purchase_request_insert();

create or replace function public.enforce_purchase_request_transition()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id
    or new.listing_id is distinct from old.listing_id
    or new.buyer_id is distinct from old.buyer_id
    or new.seller_id is distinct from old.seller_id
    or new.created_at is distinct from old.created_at then
    raise exception 'FORBIDDEN';
  end if;

  if auth.uid() = old.seller_id
    and old.status = 'pending'
    and new.status in ('accepted', 'rejected') then
    new.updated_at := now();
    return new;
  end if;

  if auth.uid() = old.buyer_id
    and ((old.status = 'pending' and new.status = 'cancelled')
      or (old.status = 'accepted' and new.status = 'completed')) then
    new.updated_at := now();
    return new;
  end if;

  raise exception 'FORBIDDEN';
end;
$$;

drop trigger if exists purchase_request_transition_guard on public.purchase_requests;
create trigger purchase_request_transition_guard
  before update on public.purchase_requests
  for each row execute function public.enforce_purchase_request_transition();

drop policy if exists "listings_admin_read" on public.listings;
create policy "listings_admin_read"
  on public.listings
  for select
  using (public.is_admin());

create or replace function public.admin_moderate_listing(
  target_listing_id uuid,
  moderation_action text
)
returns public.listings
language plpgsql
security definer
set search_path = public
as $$
declare
  listing_record public.listings%rowtype;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select * into listing_record
  from public.listings
  where id = target_listing_id
  for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if moderation_action = 'hide' then
    if listing_record.status <> 'published' or listing_record.deleted_at is not null then
      raise exception 'CONFLICT';
    end if;
    update public.listings
    set status = 'hidden', version = version + 1, updated_at = now()
    where id = target_listing_id
    returning * into listing_record;
  elsif moderation_action = 'publish' then
    if listing_record.status <> 'hidden' or listing_record.deleted_at is not null then
      raise exception 'CONFLICT';
    end if;
    update public.listings
    set status = 'published', version = version + 1, updated_at = now()
    where id = target_listing_id
    returning * into listing_record;
  elsif moderation_action = 'delete' then
    if listing_record.deleted_at is not null then
      raise exception 'CONFLICT';
    end if;
    update public.listings
    set status = 'hidden', deleted_at = now(), version = version + 1, updated_at = now()
    where id = target_listing_id
    returning * into listing_record;
  else
    raise exception 'VALIDATION_ERROR';
  end if;

  insert into public.audit_logs(actor_id, action, target_type, target_id)
  values (auth.uid(), 'admin_listing_' || moderation_action, 'listing', target_listing_id);

  return listing_record;
end;
$$;

revoke all on function public.admin_moderate_listing(uuid, text) from public;
grant execute on function public.admin_moderate_listing(uuid, text) to authenticated;

commit;
