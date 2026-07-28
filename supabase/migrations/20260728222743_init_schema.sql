-- Somgo Live — initial schema + RLS
-- Step 2: profiles, broadcasts, products, chat, hearts, carts, orders

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('host', 'viewer');
create type public.broadcast_status as enum ('idle', 'live', 'ended');
create type public.chat_message_type as enum ('chat', 'question');
create type public.order_status as enum (
  'pending',
  'paid',
  'failed',
  'cancelled',
  'refunded'
);

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'viewer',
  nickname text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_nickname_len check (char_length(nickname) between 1 and 40)
);

create index profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------------
-- broadcasts
-- ---------------------------------------------------------------------------
create table public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  status public.broadcast_status not null default 'idle',
  ivs_channel_arn text,
  ivs_channel_id text,
  ingest_endpoint text,
  stream_key text,
  playback_url text,
  stage_arn text,
  started_at timestamptz,
  ended_at timestamptz,
  viewer_peak integer not null default 0,
  heart_count bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint broadcasts_title_len check (char_length(title) between 1 and 120),
  constraint broadcasts_viewer_peak_nonneg check (viewer_peak >= 0),
  constraint broadcasts_heart_count_nonneg check (heart_count >= 0)
);

create index broadcasts_host_id_idx on public.broadcasts (host_id);
create index broadcasts_status_idx on public.broadcasts (status);
create index broadcasts_created_at_idx on public.broadcasts (created_at desc);

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text not null default '',
  price integer not null,
  stock integer not null default 0,
  thumbnail_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_name_len check (char_length(name) between 1 and 120),
  constraint products_price_nonneg check (price >= 0),
  constraint products_stock_nonneg check (stock >= 0)
);

create index products_host_id_idx on public.products (host_id);

-- ---------------------------------------------------------------------------
-- broadcast_products (banner linkage)
-- ---------------------------------------------------------------------------
create table public.broadcast_products (
  broadcast_id uuid not null references public.broadcasts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  is_active_banner boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (broadcast_id, product_id)
);

create unique index broadcast_products_one_active_banner_idx
  on public.broadcast_products (broadcast_id)
  where is_active_banner = true;

create index broadcast_products_product_id_idx
  on public.broadcast_products (product_id);

-- ---------------------------------------------------------------------------
-- chat_messages
-- ---------------------------------------------------------------------------
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  broadcast_id uuid not null references public.broadcasts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  type public.chat_message_type not null default 'chat',
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  constraint chat_messages_content_len check (char_length(content) between 1 and 500)
);

create index chat_messages_broadcast_created_idx
  on public.chat_messages (broadcast_id, created_at desc);
create index chat_messages_questions_idx
  on public.chat_messages (broadcast_id, created_at desc)
  where type = 'question';
create unique index chat_messages_one_pin_per_broadcast_idx
  on public.chat_messages (broadcast_id)
  where is_pinned = true;

-- ---------------------------------------------------------------------------
-- hearts (batched aggregates)
-- ---------------------------------------------------------------------------
create table public.hearts (
  id uuid primary key default gen_random_uuid(),
  broadcast_id uuid not null references public.broadcasts (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  count integer not null default 1,
  created_at timestamptz not null default now(),
  constraint hearts_count_positive check (count > 0)
);

create index hearts_broadcast_created_idx
  on public.hearts (broadcast_id, created_at desc);

-- ---------------------------------------------------------------------------
-- chat bans
-- ---------------------------------------------------------------------------
create table public.broadcast_bans (
  broadcast_id uuid not null references public.broadcasts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text,
  banned_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (broadcast_id, user_id)
);

-- ---------------------------------------------------------------------------
-- carts / cart_items
-- ---------------------------------------------------------------------------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  broadcast_id uuid references public.broadcasts (id) on delete set null,
  quantity integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_items_quantity_positive check (quantity > 0),
  unique (cart_id, product_id)
);

create index cart_items_cart_id_idx on public.cart_items (cart_id);

-- ---------------------------------------------------------------------------
-- orders / order_items
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  broadcast_id uuid references public.broadcasts (id) on delete set null,
  status public.order_status not null default 'pending',
  amount integer not null,
  toss_payment_key text,
  toss_order_id text not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_amount_nonneg check (amount >= 0),
  unique (toss_order_id)
);

create unique index orders_toss_payment_key_uidx
  on public.orders (toss_payment_key)
  where toss_payment_key is not null;

create index orders_user_id_idx on public.orders (user_id);
create index orders_broadcast_id_idx on public.orders (broadcast_id);
create index orders_status_idx on public.orders (status);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity integer not null,
  unit_price integer not null,
  created_at timestamptz not null default now(),
  constraint order_items_quantity_positive check (quantity > 0),
  constraint order_items_unit_price_nonneg check (unit_price >= 0)
);

create index order_items_order_id_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger broadcasts_set_updated_at
  before update on public.broadcasts
  for each row execute function public.set_updated_at();

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger carts_set_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

create trigger cart_items_set_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth → profile bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen_nick text;
  chosen_role public.user_role;
begin
  chosen_nick := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1),
    'user_' || substr(new.id::text, 1, 8)
  );

  chosen_role := case
    when coalesce(new.raw_user_meta_data ->> 'role', '') = 'host' then 'host'::public.user_role
    else 'viewer'::public.user_role
  end;

  insert into public.profiles (id, role, nickname, avatar_url)
  values (
    new.id,
    chosen_role,
    left(chosen_nick, 40),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  );

  insert into public.carts (user_id) values (new.id);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Helpers for RLS
-- ---------------------------------------------------------------------------
create or replace function public.is_broadcast_host(p_broadcast_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.broadcasts b
    where b.id = p_broadcast_id
      and b.host_id = auth.uid()
  );
$$;

create or replace function public.is_banned_from_broadcast(p_broadcast_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.broadcast_bans bb
    where bb.broadcast_id = p_broadcast_id
      and bb.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Heart batch apply (increments broadcast.heart_count atomically)
-- ---------------------------------------------------------------------------
create or replace function public.apply_heart_batch(
  p_broadcast_id uuid,
  p_count integer default 1
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_total bigint;
begin
  if p_count is null or p_count < 1 or p_count > 50 then
    raise exception 'invalid heart batch count';
  end if;

  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if public.is_banned_from_broadcast(p_broadcast_id) then
    raise exception 'banned from broadcast';
  end if;

  insert into public.hearts (broadcast_id, user_id, count)
  values (p_broadcast_id, auth.uid(), p_count);

  update public.broadcasts
  set heart_count = heart_count + p_count
  where id = p_broadcast_id
  returning heart_count into new_total;

  if new_total is null then
    raise exception 'broadcast not found';
  end if;

  return new_total;
end;
$$;

-- ---------------------------------------------------------------------------
-- Stock decrement (used by payment webhook — service role / security definer)
-- ---------------------------------------------------------------------------
create or replace function public.decrement_product_stock(
  p_product_id uuid,
  p_qty integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_qty is null or p_qty < 1 then
    raise exception 'invalid quantity';
  end if;

  update public.products
  set stock = stock - p_qty
  where id = p_product_id
    and stock >= p_qty;

  if not found then
    raise exception 'insufficient stock for product %', p_product_id;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.broadcasts enable row level security;
alter table public.products enable row level security;
alter table public.broadcast_products enable row level security;
alter table public.chat_messages enable row level security;
alter table public.hearts enable row level security;
alter table public.broadcast_bans enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- profiles
create policy "profiles_select_all"
  on public.profiles for select
  to authenticated, anon
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- broadcasts (stream_key hidden from non-hosts via column grant below)
create policy "broadcasts_select_public"
  on public.broadcasts for select
  to authenticated, anon
  using (true);

create policy "broadcasts_insert_host"
  on public.broadcasts for insert
  to authenticated
  with check (
    host_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'host'
    )
  );

create policy "broadcasts_update_own"
  on public.broadcasts for update
  to authenticated
  using (host_id = auth.uid())
  with check (host_id = auth.uid());

create policy "broadcasts_delete_own"
  on public.broadcasts for delete
  to authenticated
  using (host_id = auth.uid());

-- products
create policy "products_select_active_or_owner"
  on public.products for select
  to authenticated, anon
  using (is_active = true or host_id = auth.uid());

create policy "products_insert_own"
  on public.products for insert
  to authenticated
  with check (host_id = auth.uid());

create policy "products_update_own"
  on public.products for update
  to authenticated
  using (host_id = auth.uid())
  with check (host_id = auth.uid());

create policy "products_delete_own"
  on public.products for delete
  to authenticated
  using (host_id = auth.uid());

-- broadcast_products
create policy "broadcast_products_select_all"
  on public.broadcast_products for select
  to authenticated, anon
  using (true);

create policy "broadcast_products_mutate_host"
  on public.broadcast_products for all
  to authenticated
  using (public.is_broadcast_host(broadcast_id))
  with check (public.is_broadcast_host(broadcast_id));

-- chat_messages
create policy "chat_select_all"
  on public.chat_messages for select
  to authenticated, anon
  using (true);

create policy "chat_insert_own_not_banned"
  on public.chat_messages for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and not public.is_banned_from_broadcast(broadcast_id)
  );

create policy "chat_update_host_or_own"
  on public.chat_messages for update
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_broadcast_host(broadcast_id)
  )
  with check (
    user_id = auth.uid()
    or public.is_broadcast_host(broadcast_id)
  );

create policy "chat_delete_host_or_own"
  on public.chat_messages for delete
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_broadcast_host(broadcast_id)
  );

-- hearts
create policy "hearts_select_all"
  on public.hearts for select
  to authenticated, anon
  using (true);

create policy "hearts_insert_own"
  on public.hearts for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and not public.is_banned_from_broadcast(broadcast_id)
  );

-- bans
create policy "bans_select_host"
  on public.broadcast_bans for select
  to authenticated
  using (
    public.is_broadcast_host(broadcast_id)
    or user_id = auth.uid()
  );

create policy "bans_mutate_host"
  on public.broadcast_bans for all
  to authenticated
  using (public.is_broadcast_host(broadcast_id))
  with check (
    public.is_broadcast_host(broadcast_id)
    and banned_by = auth.uid()
  );

-- carts
create policy "carts_select_own"
  on public.carts for select
  to authenticated
  using (user_id = auth.uid());

create policy "carts_update_own"
  on public.carts for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- cart_items
create policy "cart_items_select_own"
  on public.cart_items for select
  to authenticated
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  );

create policy "cart_items_insert_own"
  on public.cart_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  );

create policy "cart_items_update_own"
  on public.cart_items for update
  to authenticated
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  );

create policy "cart_items_delete_own"
  on public.cart_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_id and c.user_id = auth.uid()
    )
  );

-- orders
create policy "orders_select_own_or_host"
  on public.orders for select
  to authenticated
  using (
    user_id = auth.uid()
    or (
      broadcast_id is not null
      and public.is_broadcast_host(broadcast_id)
    )
  );

create policy "orders_insert_own"
  on public.orders for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "orders_update_own_pending"
  on public.orders for update
  to authenticated
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid());

-- order_items
create policy "order_items_select_via_order"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and (
          o.user_id = auth.uid()
          or (
            o.broadcast_id is not null
            and public.is_broadcast_host(o.broadcast_id)
          )
        )
    )
  );

create policy "order_items_insert_own_order"
  on public.order_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.user_id = auth.uid()
        and o.status = 'pending'
    )
  );

-- ---------------------------------------------------------------------------
-- Column privileges: hide stream_key from anon / non-owner clients
-- Authenticated users get all columns except stream_key by default view;
-- hosts read stream_key via security definer helper or service role.
-- ---------------------------------------------------------------------------
revoke all on table public.broadcasts from anon, authenticated;
grant select (
  id, host_id, title, status, ivs_channel_arn, ivs_channel_id,
  ingest_endpoint, playback_url, stage_arn, started_at, ended_at,
  viewer_peak, heart_count, created_at, updated_at
) on table public.broadcasts to anon, authenticated;

grant insert (
  id, host_id, title, status, ivs_channel_arn, ivs_channel_id,
  ingest_endpoint, stream_key, playback_url, stage_arn,
  started_at, ended_at, viewer_peak, heart_count
) on table public.broadcasts to authenticated;

grant update (
  title, status, ivs_channel_arn, ivs_channel_id, ingest_endpoint,
  stream_key, playback_url, stage_arn, started_at, ended_at, viewer_peak
) on table public.broadcasts to authenticated;

grant delete on table public.broadcasts to authenticated;

-- Hosts need stream_key: grant select stream_key only through a view
create or replace view public.broadcast_host_credentials
with (security_invoker = true)
as
select
  b.id as broadcast_id,
  b.ingest_endpoint,
  b.stream_key,
  b.ivs_channel_arn,
  b.stage_arn
from public.broadcasts b
where b.host_id = auth.uid();

grant select on public.broadcast_host_credentials to authenticated;

-- RPC grants
grant execute on function public.apply_heart_batch(uuid, integer) to authenticated;
grant execute on function public.decrement_product_stock(uuid, integer) to service_role;
grant execute on function public.is_broadcast_host(uuid) to authenticated, anon;
grant execute on function public.is_banned_from_broadcast(uuid) to authenticated, anon;

-- Realtime publication for tables that sync via postgres changes (optional fallback)
-- Primary realtime path is Broadcast/Presence (step 4); postgres changes still useful for orders.
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.broadcast_products;
alter publication supabase_realtime add table public.broadcasts;
