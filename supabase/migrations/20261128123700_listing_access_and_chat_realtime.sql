begin;

grant select on table public.listings, public.listing_images to anon, authenticated;
grant insert, update, delete on table public.listings, public.listing_images to authenticated;

grant usage on schema storage to anon, authenticated;
grant select on table storage.objects to anon, authenticated;
grant insert, update, delete on table storage.objects to authenticated;

drop policy if exists "listing_images_owner_all" on storage.objects;
create policy "listing_images_owner_all" on storage.objects
  for all
  using (
    bucket_id = 'remarket-listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'remarket-listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "conversations_participants" on public.conversations;
drop policy if exists "conversations_select_participants" on public.conversations;
drop policy if exists "conversations_insert_buyer" on public.conversations;
drop policy if exists "conversations_update_participants" on public.conversations;
drop policy if exists "conversations_delete_participants" on public.conversations;

create policy "conversations_select_participants" on public.conversations
  for select using (auth.uid() = buyer_id or auth.uid() = seller_id);

create policy "conversations_insert_buyer" on public.conversations
  for insert with check (
    auth.uid() = buyer_id
    and buyer_id <> seller_id
    and exists (
      select 1
      from public.listings l
      where l.id = conversations.listing_id
        and l.seller_id = conversations.seller_id
        and l.status = 'published'
        and l.deleted_at is null
    )
  );

create policy "conversations_update_participants" on public.conversations
  for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

create policy "conversations_delete_participants" on public.conversations
  for delete using (auth.uid() = buyer_id or auth.uid() = seller_id);

do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise exception 'PUBLICATION_NOT_FOUND: supabase_realtime';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$$;

commit;
