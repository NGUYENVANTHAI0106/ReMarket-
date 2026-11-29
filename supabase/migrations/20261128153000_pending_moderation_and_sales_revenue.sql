begin;

alter table public.listings
  drop constraint if exists listings_status_check;
alter table public.listings
  add constraint listings_status_check
  check (status in ('draft', 'pending', 'published', 'hidden', 'sold'));

alter table public.purchase_requests
  add column if not exists sale_price numeric(14,0);

-- Adding sale_price locks this table for the transaction. Temporarily pause
-- the transition trigger while copying prices for previously finalized orders.
alter table public.purchase_requests
  disable trigger purchase_request_transition_guard;

update public.purchase_requests pr
set sale_price = l.price
from public.listings l
where l.id = pr.listing_id
  and pr.status in ('accepted', 'completed')
  and pr.sale_price is null;

alter table public.purchase_requests
  enable trigger purchase_request_transition_guard;

alter table public.purchase_requests
  drop constraint if exists purchase_requests_sale_price_check;
alter table public.purchase_requests
  add constraint purchase_requests_sale_price_check
  check (sale_price is null or sale_price >= 0);

alter table public.purchase_requests
  drop constraint if exists purchase_requests_sale_price_status_check;
alter table public.purchase_requests
  add constraint purchase_requests_sale_price_status_check
  check (status not in ('accepted', 'completed') or sale_price is not null);

drop policy if exists "listings_admin_read" on public.listings;
create policy "listings_admin_read"
  on public.listings
  for select
  using (public.is_admin());

drop policy if exists "listing_images_public_read" on public.listing_images;
create policy "listing_images_public_read"
  on public.listing_images
  for select
  using (
    exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and (
          (l.status = 'published' and l.deleted_at is null)
          or l.seller_id = auth.uid()
          or public.is_admin()
        )
    )
  );

drop policy if exists "published_listing_images_storage_read" on storage.objects;
create policy "published_listing_images_storage_read"
  on storage.objects
  for select
  using (
    bucket_id = 'remarket-listing-images'
    and exists (
      select 1
      from public.listing_images li
      join public.listings l on l.id = li.listing_id
      where li.storage_path = objects.name
        and (
          (l.status = 'published' and l.deleted_at is null)
          or public.is_admin()
        )
    )
  );

create or replace function public.guard_listing_status_transition()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if current_user = 'authenticated'
    and auth.uid() = old.seller_id
    and ((old.status = 'draft' and new.status = 'pending')
      or (old.status = 'published' and new.status = 'hidden')) then
    return new;
  end if;

  if current_user <> 'authenticated'
    and (auth.uid() = old.seller_id or public.is_admin()) then
    return new;
  end if;

  raise exception 'FORBIDDEN';
end;
$$;

drop trigger if exists listings_status_transition_guard on public.listings;
create trigger listings_status_transition_guard
  before update of status on public.listings
  for each row execute function public.guard_listing_status_transition();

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
    and new.status = 'accepted'
    and current_user <> 'authenticated'
    and new.sale_price = (select price from public.listings where id = old.listing_id) then
    new.updated_at := now();
    return new;
  end if;

  if new.sale_price is distinct from old.sale_price then
    raise exception 'FORBIDDEN';
  end if;

  if auth.uid() = old.seller_id
    and old.status = 'pending'
    and new.status = 'rejected' then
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

create or replace function public.accept_purchase_request(request_id uuid)
returns public.purchase_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.purchase_requests%rowtype;
  listing_record public.listings%rowtype;
begin
  select * into req
  from public.purchase_requests
  where id = request_id
  for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  if req.seller_id <> auth.uid() then
    raise exception 'FORBIDDEN';
  end if;
  if req.status <> 'pending' then
    raise exception 'CONFLICT';
  end if;

  select * into listing_record
  from public.listings
  where id = req.listing_id
  for update;
  if not found
    or listing_record.status <> 'published'
    or listing_record.deleted_at is not null
    or listing_record.seller_id <> req.seller_id then
    raise exception 'CONFLICT';
  end if;

  update public.listings
  set status = 'sold', version = version + 1, updated_at = now()
  where id = req.listing_id and status = 'published';
  if not found then
    raise exception 'CONFLICT';
  end if;

  update public.purchase_requests
  set status = 'accepted', sale_price = listing_record.price, updated_at = now()
  where id = request_id;

  update public.purchase_requests
  set status = 'rejected', updated_at = now()
  where listing_id = req.listing_id
    and id <> request_id
    and status = 'pending';

  insert into public.audit_logs(actor_id, action, target_type, target_id)
  values (auth.uid(), 'accept_purchase_request', 'purchase_request', request_id);

  select * into req
  from public.purchase_requests
  where id = request_id;
  return req;
end;
$$;

revoke all on function public.accept_purchase_request(uuid) from public;
grant execute on function public.accept_purchase_request(uuid) to authenticated;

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

  if moderation_action = 'approve' then
    if listing_record.status <> 'pending' or listing_record.deleted_at is not null then
      raise exception 'CONFLICT';
    end if;
    update public.listings
    set status = 'published', version = version + 1, updated_at = now()
    where id = target_listing_id
    returning * into listing_record;
  elsif moderation_action = 'reject' then
    if listing_record.status <> 'pending' or listing_record.deleted_at is not null then
      raise exception 'CONFLICT';
    end if;
    update public.listings
    set status = 'hidden', version = version + 1, updated_at = now()
    where id = target_listing_id
    returning * into listing_record;
  elsif moderation_action = 'hide' then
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

create or replace function public.get_seller_revenue()
returns table(total_revenue numeric, sold_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(pr.sale_price), 0)::numeric, count(pr.id)::bigint
  from public.purchase_requests pr
  where pr.seller_id = auth.uid()
    and pr.status in ('accepted', 'completed')
    and pr.sale_price is not null;
$$;

revoke all on function public.get_seller_revenue() from public, anon;
grant execute on function public.get_seller_revenue() to authenticated;

commit;
