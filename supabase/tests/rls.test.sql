begin;

select plan(28);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'listings', 'listings table exists');
select has_table('public', 'messages', 'messages table exists');
select has_table('public', 'purchase_requests', 'purchase_requests table exists');
select ok(has_table_privilege('anon', 'public.categories', 'SELECT'), 'categories can be read by guests');
select ok(has_column_privilege('anon', 'public.profiles', 'display_name', 'SELECT'), 'public profile names are readable');
select ok(not has_column_privilege('anon', 'public.profiles', 'phone', 'SELECT'), 'profile phone is not exposed to guests');
select ok(not has_column_privilege('authenticated', 'public.profiles', 'phone', 'SELECT'), 'profile phone is not directly readable by authenticated users');
select ok(has_column_privilege('authenticated', 'public.profiles', 'phone', 'UPDATE'), 'authenticated users can update profile phone');
select ok(not has_column_privilege('anon', 'public.profiles', 'phone', 'UPDATE'), 'guests cannot update profile phone');
select ok(
  has_function_privilege('authenticated', 'public.get_my_profile_phone()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.get_my_profile_phone()', 'EXECUTE'),
  'only authenticated users can call the private profile phone function'
);
select ok(
  exists (
    select 1
    from pg_trigger
    where tgname = 'purchase_request_transition_guard'
      and not tgisinternal
  ),
  'purchase request updates are guarded by a state transition trigger'
);
select ok(
  exists (
    select 1
    from pg_trigger
    where tgname = 'purchase_request_insert_guard'
      and not tgisinternal
  ),
  'purchase request creation is checked against the listing owner and status'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_moderate_listing(uuid,text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.admin_moderate_listing(uuid,text)', 'EXECUTE'),
  'only authenticated users may call the admin moderation RPC'
);
select ok(
  has_table_privilege('authenticated', 'public.listings', 'SELECT')
  and has_table_privilege('authenticated', 'public.listings', 'INSERT')
  and has_table_privilege('authenticated', 'public.listings', 'UPDATE')
  and has_table_privilege('authenticated', 'public.listings', 'DELETE'),
  'authenticated users have the required listings table grants'
);
select ok(
  has_table_privilege('authenticated', 'public.listing_images', 'SELECT')
  and has_table_privilege('authenticated', 'public.listing_images', 'INSERT')
  and has_table_privilege('authenticated', 'public.listing_images', 'UPDATE')
  and has_table_privilege('authenticated', 'public.listing_images', 'DELETE'),
  'authenticated users have the required listing_images table grants'
);
select ok(
  has_schema_privilege('authenticated', 'storage', 'USAGE')
  and has_schema_privilege('anon', 'storage', 'USAGE')
  and has_table_privilege('authenticated', 'storage.objects', 'SELECT')
  and has_table_privilege('authenticated', 'storage.objects', 'INSERT')
  and has_table_privilege('authenticated', 'storage.objects', 'UPDATE')
  and has_table_privilege('authenticated', 'storage.objects', 'DELETE'),
  'authenticated users have the required storage.objects grants'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'listing_images_owner_all'
      and position('foldername' in coalesce(with_check, '')) > 0
  ),
  'listing image uploads are restricted to the authenticated user folder'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'conversations'
      and policyname = 'conversations_insert_buyer'
      and position('seller_id' in coalesce(with_check, '')) > 0
  ),
  'conversation creation validates the buyer and listing seller'
);
select ok(
  exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ),
  'messages are enabled for Supabase Realtime'
);
select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.listings'::regclass
      and conname = 'listings_status_check'
      and position('pending' in pg_get_constraintdef(oid)) > 0
  ),
  'listing status constraint allows pending moderation'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'listings'
      and policyname = 'listings_public_read'
      and position('published' in coalesce(qual, '')) > 0
      and position('pending' in coalesce(qual, '')) = 0
  )
  and exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'listings'
      and policyname = 'listings_admin_read'
  ),
  'pending listings remain private from guests while admins can read them'
);
select ok(
  position('moderation_action = ''approve''' in pg_get_functiondef('public.admin_moderate_listing(uuid,text)'::regprocedure)) > 0
  and position('moderation_action = ''reject''' in pg_get_functiondef('public.admin_moderate_listing(uuid,text)'::regprocedure)) > 0,
  'admin moderation RPC approves and rejects pending listings'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'listing_images'
      and policyname = 'listing_images_public_read'
      and position('is_admin' in coalesce(qual, '')) > 0
  ),
  'admins can read images of pending listings'
);
select ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'published_listing_images_storage_read'
      and position('is_admin' in coalesce(qual, '')) > 0
  ),
  'admins can read listing image objects for moderation'
);
select ok(
  has_column('public', 'purchase_requests', 'sale_price')
  and has_function_privilege('authenticated', 'public.get_seller_revenue()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.get_seller_revenue()', 'EXECUTE'),
  'sale price snapshots and seller-only revenue RPC are available'
);
select ok(
  position('status = ''sold''' in pg_get_functiondef('public.accept_purchase_request(uuid)'::regprocedure)) > 0
  and position('status = ''rejected''' in pg_get_functiondef('public.accept_purchase_request(uuid)'::regprocedure)) > 0
  and position('sale_price' in pg_get_functiondef('public.accept_purchase_request(uuid)'::regprocedure)) > 0,
  'accepting a request atomically sells the listing, snapshots price, and rejects competing requests'
);
select ok(
  exists (
    select 1
    from pg_trigger
    where tgname = 'listings_status_transition_guard'
      and not tgisinternal
  ),
  'listing status transitions are guarded against seller self-approval'
);

rollback;
