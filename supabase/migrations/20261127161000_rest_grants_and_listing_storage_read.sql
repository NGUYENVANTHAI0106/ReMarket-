grant usage on schema public to anon, authenticated;

revoke all privileges on table public.profiles from public, anon, authenticated;
revoke select (phone) on table public.profiles from public, anon, authenticated;
grant select (id, display_name, avatar_path, status, created_at, updated_at)
  on public.profiles to anon, authenticated;
grant update (display_name, avatar_path, phone, updated_at)
  on public.profiles to authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.user_roles to authenticated;

grant select on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;
grant select on public.listing_images to anon, authenticated;
grant insert, update, delete on public.listing_images to authenticated;
grant select, insert, update, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.purchase_requests to authenticated;
grant select on public.audit_logs to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('remarket-listing-images', 'remarket-listing-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.get_my_profile_phone()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select phone from public.profiles where id = auth.uid();
$$;

revoke all on function public.get_my_profile_phone() from public, anon;
grant execute on function public.get_my_profile_phone() to authenticated;

drop policy if exists "published_listing_images_storage_read" on storage.objects;
create policy "published_listing_images_storage_read" on storage.objects for select
  using (
    bucket_id = 'remarket-listing-images'
    and exists (
      select 1
      from public.listing_images li
      join public.listings l on l.id = li.listing_id
      where li.storage_path = objects.name
        and l.status = 'published'
        and l.deleted_at is null
    )
  );
