create type public.app_role as enum ('admin','user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique(user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id=_user_id and role=_role)
$$;

-- first user to sign up becomes admin
create or replace function public.handle_new_user_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_role after insert on auth.users
for each row execute function public.handle_new_user_role();

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read cats" on public.categories for select to anon, authenticated using (true);
create policy "admin write cats" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  price numeric(10,2) not null,
  sale_price numeric(10,2),
  sizes text[] not null default '{S,M,L,XL,XXL}',
  colors text[] not null default '{}',
  images text[] not null default '{}',
  stock int not null default 100,
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read active products" on public.products for select to anon, authenticated using (active or public.has_role(auth.uid(),'admin'));
create policy "admin write products" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.settings (
  id int primary key default 1 check (id = 1),
  delivery_inside_dhaka numeric(10,2) not null default 60,
  delivery_outside_dhaka numeric(10,2) not null default 120
);
grant select on public.settings to anon, authenticated;
grant update on public.settings to authenticated;
grant all on public.settings to service_role;
alter table public.settings enable row level security;
create policy "public read settings" on public.settings for select to anon, authenticated using (true);
create policy "admin update settings" on public.settings for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
insert into public.settings(id) values (1);

create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint not null default nextval('public.order_number_seq') unique,
  customer_name text not null,
  phone text not null,
  address text not null,
  area text not null,
  inside_dhaka boolean not null,
  note text,
  subtotal numeric(10,2) not null,
  delivery_charge numeric(10,2) not null,
  total numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  created_at timestamptz not null default now()
);
grant select, update, delete on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "admin all orders" on public.orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text,
  color text,
  unit_price numeric(10,2) not null,
  quantity int not null
);
grant select, update, delete on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "admin all items" on public.order_items for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- guest checkout: server-side price calculation
create or replace function public.place_order(
  _name text, _phone text, _address text, _area text, _inside_dhaka boolean, _note text, _items jsonb
) returns bigint language plpgsql security definer set search_path = public as $$
declare
  _sub numeric := 0; _del numeric; _oid uuid; _num bigint; it jsonb; p record; q int;
begin
  if coalesce(trim(_name),'')='' or coalesce(trim(_phone),'')='' or coalesce(trim(_address),'')='' then
    raise exception 'Missing customer details';
  end if;
  if length(_name)>100 or length(_phone)>20 or length(_address)>500 or length(coalesce(_note,''))>500 then
    raise exception 'Input too long';
  end if;
  if jsonb_typeof(_items)<>'array' or jsonb_array_length(_items)=0 or jsonb_array_length(_items)>50 then
    raise exception 'Cart is empty';
  end if;
  select case when _inside_dhaka then delivery_inside_dhaka else delivery_outside_dhaka end into _del from settings where id=1;
  insert into orders(customer_name, phone, address, area, inside_dhaka, note, subtotal, delivery_charge, total)
    values (trim(_name), trim(_phone), trim(_address), coalesce(_area,''), _inside_dhaka, _note, 0, _del, 0)
    returning id, order_number into _oid, _num;
  for it in select * from jsonb_array_elements(_items) loop
    q := greatest(1, least(20, (it->>'quantity')::int));
    select * into p from products where id = (it->>'product_id')::uuid and active;
    if not found then raise exception 'Product unavailable'; end if;
    insert into order_items(order_id, product_id, product_name, size, color, unit_price, quantity)
      values (_oid, p.id, p.name, left(it->>'size',10), left(it->>'color',30), coalesce(p.sale_price, p.price), q);
    _sub := _sub + coalesce(p.sale_price, p.price) * q;
  end loop;
  update orders set subtotal=_sub, total=_sub+_del where id=_oid;
  return _num;
end $$;
grant execute on function public.place_order(text,text,text,text,boolean,text,jsonb) to anon, authenticated;

-- seed
insert into public.categories(name, slug, image_url, sort_order) values
('Men','men','/images/cat-men.jpg',1),
('Women','women','/images/cat-women.jpg',2),
('Unisex','unisex','/images/cat-unisex.jpg',3),
('T-Shirts','t-shirts','/images/p-tee-teal.jpg',4),
('Polo','polo','/images/p-polo-navy.jpg',5),
('Henley T-Shirt','henley','/images/p-henley-mint.jpg',6);

insert into public.products(name, slug, description, category_id, price, sale_price, colors, images, featured) values
('Deep Teal Classic Tee','deep-teal-classic-tee','Soft 180 GSM combed cotton tee with a relaxed everyday fit.',(select id from categories where slug='t-shirts'),550,450,'{Teal,Black,White}','{/images/p-tee-teal.jpg}',true),
('Navy Signature Polo','navy-signature-polo','Breathable pique cotton polo with ribbed collar.',(select id from categories where slug='polo'),950,790,'{Navy,White}','{/images/p-polo-navy.jpg}',true),
('Mint Henley Tee','mint-henley-tee','Three-button henley in premium cotton jersey.',(select id from categories where slug='henley'),750,null,'{Mint,Grey}','{/images/p-henley-mint.jpg}',true),
('Oversized Black Tee','oversized-black-tee','Drop-shoulder oversized unisex tee.',(select id from categories where slug='unisex'),650,550,'{Black,Off-white}','{/images/p-oversized-black.jpg}',true),
('Women Relaxed White Tee','women-relaxed-white-tee','Lightweight relaxed-fit tee for women.',(select id from categories where slug='women'),500,null,'{White,Pink}','{/images/p-women-white.jpg}',false),
('Men Grey Henley','men-grey-henley','Long-lasting henley tee, perfect for daily wear.',(select id from categories where slug='men'),800,690,'{Grey,Olive}','{/images/p-henley-grey.jpg}',false);
