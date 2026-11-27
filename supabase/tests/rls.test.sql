begin;

select plan(4);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'listings', 'listings table exists');
select has_table('public', 'messages', 'messages table exists');
select has_table('public', 'purchase_requests', 'purchase_requests table exists');

rollback;
