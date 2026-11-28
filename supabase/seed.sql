-- DEVELOPMENT/TEST ONLY: creates three accounts with the shared password 123456,
-- including an admin. Verify the selected Supabase project before running this
-- in SQL Editor, and apply the project migrations first. Never use these accounts
-- in production.

create extension if not exists pgcrypto with schema extensions;

begin;

do $$
declare
  demo_password constant text := '123456';
begin
  insert into auth.users (
    instance_id,
    id,
    aud,
    "role",
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change,
    phone_change,
    phone_change_token,
    reauthentication_token,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  values
    (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'admin@remarket.test',
      crypt(demo_password, gen_salt('bf')),
      now(),
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Quản trị viên ReMarket"}'::jsonb,
      now(),
      now()
    ),
    (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'seller@remarket.test',
      crypt(demo_password, gen_salt('bf')),
      now(),
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Nguyễn Minh Anh"}'::jsonb,
      now(),
      now()
    ),
    (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'buyer@remarket.test',
      crypt(demo_password, gen_salt('bf')),
      now(),
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Trần Quốc Bảo"}'::jsonb,
      now(),
      now()
    )
  on conflict do nothing;

  update auth.users
  set aud = 'authenticated',
      "role" = 'authenticated',
      encrypted_password = crypt(demo_password, gen_salt('bf')),
      email_confirmed_at = now(),
      confirmation_token = '',
      recovery_token = '',
      email_change_token_new = '',
      email_change = '',
      phone_change = '',
      phone_change_token = '',
      reauthentication_token = '',
      raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
        || '{"provider":"email","providers":["email"]}'::jsonb,
      raw_user_meta_data = jsonb_build_object(
        'display_name',
        case email
          when 'admin@remarket.test' then 'Quản trị viên ReMarket'
          when 'seller@remarket.test' then 'Nguyễn Minh Anh'
          else 'Trần Quốc Bảo'
        end
      ),
      updated_at = now()
  where email in ('admin@remarket.test', 'seller@remarket.test', 'buyer@remarket.test');
end;
$$;

insert into auth.identities (
  id,
  user_id,
  provider_id,
  provider,
  identity_data,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  gen_random_uuid(),
  u.id,
  u.id::text,
  'email',
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', u.email_confirmed_at is not null
  ),
  now(),
  now(),
  now()
from auth.users u
where u.email in ('admin@remarket.test', 'seller@remarket.test', 'buyer@remarket.test')
on conflict do nothing;

insert into public.profiles (id, display_name, status)
select
  u.id,
  u.raw_user_meta_data->>'display_name',
  'active'
from auth.users u
where u.email in ('admin@remarket.test', 'seller@remarket.test', 'buyer@remarket.test')
on conflict (id) do update
set display_name = excluded.display_name,
    status = excluded.status,
    updated_at = now();

insert into public.user_roles (user_id, role)
select
  u.id,
  case when u.email = 'admin@remarket.test' then 'admin' else 'user' end
from auth.users u
where u.email in ('admin@remarket.test', 'seller@remarket.test', 'buyer@remarket.test')
on conflict (user_id) do update
set role = excluded.role;

insert into public.categories (name, slug, is_active, sort_order)
values
  ('Đồ điện tử', 'electronics', true, 1),
  ('Thời trang', 'fashion', true, 2),
  ('Nội thất', 'furniture', true, 3),
  ('Sách', 'books', true, 4),
  ('Khác', 'other', true, 5)
on conflict (slug) do update
set name = excluded.name,
    is_active = excluded.is_active,
    sort_order = excluded.sort_order;

with demo_listings (
  id, category_slug, title, description, price, condition, city, status, days_ago
) as (
  values
    ('10000000-0000-4000-8000-000000000001'::uuid, 'electronics', 'iPhone 13 128GB màu xanh', 'Máy dùng kỹ, pin còn tốt, Face ID và camera hoạt động bình thường. Có cáp sạc, cho kiểm tra trực tiếp.', 8200000, 'good', 'TP.HCM', 'published', 1),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'electronics', 'Laptop Dell Latitude 7420', 'Core i5, RAM 16GB, SSD 512GB. Máy nhẹ, phù hợp học tập và văn phòng, ngoại hình còn đẹp.', 11500000, 'like_new', 'Hà Nội', 'published', 2),
    ('10000000-0000-4000-8000-000000000003'::uuid, 'electronics', 'Tai nghe Sony WH-1000XM4', 'Chống ồn tốt, âm thanh rõ. Đệm tai đã qua sử dụng nhưng vẫn dùng ổn, bán kèm hộp.', 2450000, 'fair', 'Đà Nẵng', 'sold', 4),
    ('10000000-0000-4000-8000-000000000004'::uuid, 'fashion', 'Áo khoác denim form rộng', 'Áo denim màu xanh đậm, ít mặc, không rách hay phai màu. Dáng unisex size M-L.', 420000, 'good', 'Hà Nội', 'published', 3),
    ('10000000-0000-4000-8000-000000000005'::uuid, 'fashion', 'Giày Nike Air Force 1 trắng', 'Size 39, chính hãng, còn sạch và đủ dây. Có thể hẹn xem và thử giày tại quận 3.', 1650000, 'like_new', 'TP.HCM', 'published', 2),
    ('10000000-0000-4000-8000-000000000006'::uuid, 'fashion', 'Túi tote canvas màu kem', 'Túi mới chưa sử dụng, vải dày, quai chắc chắn. Đang để làm tin nháp.', 150000, 'new', 'Đà Nẵng', 'draft', 0),
    ('10000000-0000-4000-8000-000000000007'::uuid, 'furniture', 'Ghế công thái học lưng lưới', 'Ghế nâng hạ tốt, lưng lưới thoáng, bánh xe không kẹt. Phù hợp bàn làm việc tại nhà.', 2850000, 'good', 'TP.HCM', 'published', 6),
    ('10000000-0000-4000-8000-000000000008'::uuid, 'furniture', 'Sofa vải 2 chỗ màu xám', 'Sofa chắc chắn, vải có vài vết sử dụng nhỏ. Người mua tự sắp xếp vận chuyển.', 4200000, 'fair', 'Hà Nội', 'published', 8),
    ('10000000-0000-4000-8000-000000000009'::uuid, 'furniture', 'Bàn làm việc gỗ sáng màu', 'Mặt bàn rộng, chân kim loại tháo lắp được. Đang lưu nháp để bổ sung thông tin.', 1200000, 'good', 'Đà Nẵng', 'draft', 0),
    ('10000000-0000-4000-8000-000000000010'::uuid, 'books', 'Combo 5 sách kỹ năng và kinh doanh', 'Sách còn đủ trang, một vài cuốn có ghi chú bút chì. Bán theo bộ, không tách lẻ.', 350000, 'like_new', 'Hà Nội', 'published', 5),
    ('10000000-0000-4000-8000-000000000011'::uuid, 'books', 'Tuyển tập tiểu thuyết đã đọc', 'Sách cũ, bìa sờn và có ố nhẹ theo thời gian nhưng nội dung nguyên vẹn, đọc tốt.', 35000, 'poor', 'TP.HCM', 'published', 9),
    ('10000000-0000-4000-8000-000000000012'::uuid, 'books', 'Giáo trình lập trình cơ bản', 'Giáo trình có một số ghi chú học tập, không thiếu trang. Hữu ích cho sinh viên năm nhất.', 220000, 'good', 'Đà Nẵng', 'published', 7),
    ('10000000-0000-4000-8000-000000000013'::uuid, 'other', 'Máy ảnh film Canon compact', 'Máy ảnh film nhỏ gọn, đèn flash và cuốn film hoạt động. Người mua có thể kiểm tra máy.', 1800000, 'good', 'TP.HCM', 'published', 3),
    ('10000000-0000-4000-8000-000000000014'::uuid, 'other', 'Bộ LEGO xe đua lắp ráp', 'Bộ sưu tập đã lắp một lần, các mảnh được bảo quản trong hộp, phù hợp làm quà tặng.', 1250000, 'like_new', 'Hà Nội', 'published', 4),
    ('10000000-0000-4000-8000-000000000015'::uuid, 'other', 'Bình giữ nhiệt inox 750ml', 'Bình giữ nhiệt sạch, nắp kín, giữ nóng lạnh tốt. Không móp, bán vì không còn nhu cầu.', 180000, 'new', 'Đà Nẵng', 'published', 1)
),
seller as (
  select id from auth.users where email = 'seller@remarket.test'
)
insert into public.listings (
  id, seller_id, category_id, title, description, price, condition, city,
  status, version, created_at, updated_at, deleted_at
)
select
  seed.id,
  seller.id,
  category.id,
  seed.title,
  seed.description,
  seed.price,
  seed.condition,
  seed.city,
  seed.status,
  1,
  now() - make_interval(days => seed.days_ago),
  now(),
  null
from demo_listings seed
join public.categories category on category.slug = seed.category_slug
cross join seller
on conflict (id) do update
set seller_id = excluded.seller_id,
    category_id = excluded.category_id,
    title = excluded.title,
    description = excluded.description,
    price = excluded.price,
    condition = excluded.condition,
    city = excluded.city,
    status = excluded.status,
    version = excluded.version,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at,
    deleted_at = excluded.deleted_at;

insert into public.listing_images (listing_id, storage_path, position)
values
  ('10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000009', 'https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000010', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000011', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000012', 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000013', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000014', 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=960&q=80', 0),
  ('10000000-0000-4000-8000-000000000015', 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=960&q=80', 0)
on conflict (listing_id, position) do update
set storage_path = excluded.storage_path;

insert into public.favorites (user_id, listing_id)
select buyer.id, listing.id
from auth.users buyer
join public.listings listing
  on listing.id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000007',
    '10000000-0000-4000-8000-000000000010',
    '10000000-0000-4000-8000-000000000014'
  )
where buyer.email = 'buyer@remarket.test'
on conflict (user_id, listing_id) do nothing;

with demo_conversations (id, listing_id) as (
  values
    ('20000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000001'::uuid),
    ('20000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000002'::uuid),
    ('20000000-0000-4000-8000-000000000003'::uuid, '10000000-0000-4000-8000-000000000005'::uuid)
)
insert into public.conversations (id, listing_id, buyer_id, seller_id)
select demo.id, demo.listing_id, buyer.id, seller.id
from demo_conversations demo
cross join auth.users buyer
cross join auth.users seller
where buyer.email = 'buyer@remarket.test'
  and seller.email = 'seller@remarket.test'
on conflict (listing_id, buyer_id) do update
set seller_id = excluded.seller_id;

with demo_messages (id, listing_id, sender_email, body, minutes_ago) as (
  values
    ('30000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'buyer@remarket.test', 'Chào bạn, máy còn đầy đủ phụ kiện và có thể xem trực tiếp không?', 38),
    ('30000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'seller@remarket.test', 'Chào bạn, máy có cáp sạc. Bạn có thể kiểm tra máy tại quận 3 nhé.', 31),
    ('30000000-0000-4000-8000-000000000003'::uuid, '10000000-0000-4000-8000-000000000001'::uuid, 'buyer@remarket.test', 'Cảm ơn bạn, tối nay khoảng 7 giờ mình qua xem được không?', 24),
    ('30000000-0000-4000-8000-000000000004'::uuid, '10000000-0000-4000-8000-000000000002'::uuid, 'buyer@remarket.test', 'Laptop còn bảo hành không bạn?', 54),
    ('30000000-0000-4000-8000-000000000005'::uuid, '10000000-0000-4000-8000-000000000002'::uuid, 'seller@remarket.test', 'Máy đã hết bảo hành hãng nhưng mình cho kiểm tra đầy đủ trước khi mua.', 45),
    ('30000000-0000-4000-8000-000000000006'::uuid, '10000000-0000-4000-8000-000000000005'::uuid, 'buyer@remarket.test', 'Giày size 39 còn hộp không ạ?', 18),
    ('30000000-0000-4000-8000-000000000007'::uuid, '10000000-0000-4000-8000-000000000005'::uuid, 'seller@remarket.test', 'Mình còn hộp và có thể hẹn bạn thử giày cuối tuần.', 12)
)
insert into public.messages (id, conversation_id, sender_id, body, created_at)
select
  message.id,
  conversation.id,
  sender.id,
  message.body,
  now() - make_interval(mins => message.minutes_ago)
from demo_messages message
join auth.users sender on sender.email = message.sender_email
join auth.users buyer on buyer.email = 'buyer@remarket.test'
join public.conversations conversation
  on conversation.listing_id = message.listing_id
  and conversation.buyer_id = buyer.id
on conflict (id) do update
set conversation_id = excluded.conversation_id,
    sender_id = excluded.sender_id,
    body = excluded.body,
    created_at = excluded.created_at;

with demo_requests (id, listing_id) as (
  values
    ('40000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000001'::uuid),
    ('40000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000007'::uuid)
)
insert into public.purchase_requests (id, listing_id, buyer_id, seller_id, status)
select request.id, listing.id, buyer.id, listing.seller_id, 'pending'
from demo_requests request
join public.listings listing on listing.id = request.listing_id
cross join auth.users buyer
where buyer.email = 'buyer@remarket.test'
on conflict (id) do update
set listing_id = excluded.listing_id,
    buyer_id = excluded.buyer_id,
    seller_id = excluded.seller_id,
    status = 'pending',
    updated_at = now();

commit;
