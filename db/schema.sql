-- Smiley bag shop. Run on a Neon project that has Neon Auth and the Data API switched on.
-- Money only moves through the functions below. Every table has row level security.
set check_function_bodies = off;
create schema if not exists app;
-- Whoever may claim Backstage. Add the owner's email by hand, never in this file: insert into app.owner values ('...');
create table app.owner(email text primary key);
alter table app.owner enable row level security;

create table app.pin_tries(order_id uuid not null, tries integer default 0 not null);
create table public.areas(id text not null, name text not null, city text not null, lat numeric not null, lng numeric not null);
create table public.barcodes(code text not null, product_id text not null, source text default 'sample'::text not null, added_by text, added_at timestamp with time zone default now() not null);
create table public.card_log(id bigint generated always as identity not null, user_id text not null, kind text not null, amount_cents integer default 0 not null, points integer default 0 not null, payment_id uuid, note text default ''::text not null, at timestamp with time zone default now() not null);
create table public.cards(user_id text not null, no text not null, balance_cents integer default 0 not null, points integer default 0 not null, created_at timestamp with time zone default now() not null);
create table public.cms(key text not null, type text not null, data jsonb default '{}'::jsonb not null, deleted boolean default false not null, updated_at timestamp with time zone default now() not null, updated_by text default auth.user_id());
create table public.favourites(user_id text default auth.user_id() not null, kind text not null, ref text not null, added_at timestamp with time zone default now() not null);
create table public.order_contacts(order_id uuid not null, name text not null, phone text not null, address text not null);
create table public.order_items(order_id uuid not null, line integer not null, product_id text not null, name text not null, price_cents integer not null, qty integer not null, got integer default 0 not null, status text default 'todo'::text not null, checked_by text, barcode text, swap_product_id text, swap_price_cents integer, swapped boolean default false not null);
create table public.order_pins(order_id uuid not null, pin text not null);
create table public.orders(id uuid default gen_random_uuid() not null, no bigint generated always as identity (start with 1001) not null, customer_id text not null, store_id text not null, area_id text, first_name text default ''::text not null, shopper_id text not null, rider_id text, status text default 'booked'::text not null, note text default ''::text not null, est_cents integer default 0 not null, shopper_fee_cents integer default 0 not null, rider_fee_cents integer default 0 not null, till_cents integer, pay_ask integer default 0 not null, pay_no integer default 0 not null, bags integer, created_at timestamp with time zone default now() not null, paid_at timestamp with time zone, delivered_at timestamp with time zone, shopper_name text default ''::text not null, rider_name text default ''::text not null, pay_ref text, pay_method text, points integer default 0 not null);
create table public.payments(id uuid default gen_random_uuid() not null, user_id text not null, kind text not null, order_id uuid, method text not null, amount_cents integer not null, status text default 'pending'::text not null, provider_ref text, created_at timestamp with time zone default now() not null, confirmed_at timestamp with time zone);
create table public.products(id text not null, name text not null, aisle integer not null, size numeric not null, unit text not null, pack_group text not null, blurb text default ''::text not null, img text default ''::text not null, active boolean default true not null);
create table public.profiles(user_id text default auth.user_id() not null, name text default ''::text not null, phone text default ''::text not null, area_id text, address text default ''::text not null, created_at timestamp with time zone default now() not null);
create table public.settings(key text not null, value jsonb not null);
create table public.staff(user_id text not null, role text not null, store_id text, area_id text, display_name text default ''::text not null, about text default ''::text not null, fee_cents integer default 0 not null, on_duty boolean default false not null, approved boolean default false not null, created_at timestamp with time zone default now() not null);
create table public.store_products(store_id text not null, product_id text not null, price_cents integer not null, was_cents integer default 0 not null, qty integer default 0 not null, in_stock boolean default true not null);
create table public.supermarkets(id text not null, label text not null, area_id text, address text default ''::text not null, active boolean default true not null);
alter table app.pin_tries add constraint pin_tries_pkey PRIMARY KEY (order_id);
alter table public.areas add constraint areas_pkey PRIMARY KEY (id);
alter table public.barcodes add constraint barcodes_code_check CHECK ((code ~ '^[0-9]{8,14}$'::text));
alter table public.barcodes add constraint barcodes_pkey PRIMARY KEY (code);
alter table public.card_log add constraint card_log_kind_check CHECK ((kind = ANY (ARRAY['load'::text, 'pay'::text, 'points'::text, 'swap'::text, 'refund'::text])));
alter table public.card_log add constraint card_log_pkey PRIMARY KEY (id);
alter table public.cards add constraint cards_balance_cents_check CHECK ((balance_cents >= 0));
alter table public.cards add constraint cards_no_key UNIQUE (no);
alter table public.cards add constraint cards_pkey PRIMARY KEY (user_id);
alter table public.cards add constraint cards_points_check CHECK ((points >= 0));
alter table public.cms add constraint cms_pkey PRIMARY KEY (key);
alter table public.favourites add constraint favourites_kind_check CHECK ((kind = ANY (ARRAY['product'::text, 'recipe'::text])));
alter table public.favourites add constraint favourites_pkey PRIMARY KEY (user_id, kind, ref);
alter table public.favourites add constraint favourites_ref_check CHECK ((length(ref) <= 60));
alter table public.order_contacts add constraint order_contacts_pkey PRIMARY KEY (order_id);
alter table public.order_items add constraint order_items_check CHECK (((got >= 0) AND (got <= qty)));
alter table public.order_items add constraint order_items_checked_by_check CHECK ((checked_by = ANY (ARRAY['scan'::text, 'eye'::text])));
alter table public.order_items add constraint order_items_pkey PRIMARY KEY (order_id, line);
alter table public.order_items add constraint order_items_price_cents_check CHECK ((price_cents > 0));
alter table public.order_items add constraint order_items_qty_check CHECK (((qty >= 1) AND (qty <= 99)));
alter table public.order_items add constraint order_items_status_check CHECK ((status = ANY (ARRAY['todo'::text, 'done'::text, 'out'::text, 'ask'::text])));
alter table public.order_pins add constraint order_pins_pkey PRIMARY KEY (order_id);
alter table public.orders add constraint orders_pkey PRIMARY KEY (id);
alter table public.orders add constraint orders_status_check CHECK ((status = ANY (ARRAY['booked'::text, 'picking'::text, 'till'::text, 'paid'::text, 'courier'::text, 'delivered'::text, 'cancelled'::text])));
alter table public.payments add constraint payments_amount_cents_check CHECK ((amount_cents > 0));
alter table public.payments add constraint payments_kind_check CHECK ((kind = ANY (ARRAY['order'::text, 'topup'::text])));
alter table public.payments add constraint payments_pkey PRIMARY KEY (id);
alter table public.payments add constraint payments_provider_ref_key UNIQUE (provider_ref);
alter table public.payments add constraint payments_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'failed'::text])));
alter table public.products add constraint products_aisle_check CHECK (((aisle >= 1) AND (aisle <= 6)));
alter table public.products add constraint products_pkey PRIMARY KEY (id);
alter table public.products add constraint products_size_check CHECK ((size > (0)::numeric));
alter table public.products add constraint products_unit_check CHECK ((unit = ANY (ARRAY['g'::text, 'ml'::text, 'ea'::text])));
alter table public.profiles add constraint profiles_address_check CHECK ((length(address) <= 400));
alter table public.profiles add constraint profiles_name_check CHECK ((length(name) <= 120));
alter table public.profiles add constraint profiles_phone_check CHECK ((length(phone) <= 40));
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (user_id);
alter table public.settings add constraint settings_pkey PRIMARY KEY (key);
alter table public.staff add constraint staff_fee_cents_check CHECK (((fee_cents >= 0) AND (fee_cents <= 5000)));
alter table public.staff add constraint staff_pkey PRIMARY KEY (user_id, role);
alter table public.staff add constraint staff_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'manager'::text, 'shopper'::text, 'rider'::text])));
alter table public.store_products add constraint store_products_pkey PRIMARY KEY (store_id, product_id);
alter table public.store_products add constraint store_products_price_cents_check CHECK ((price_cents > 0));
alter table public.store_products add constraint store_products_qty_check CHECK ((qty >= 0));
alter table public.store_products add constraint store_products_was_cents_check CHECK ((was_cents >= 0));
alter table public.supermarkets add constraint supermarkets_pkey PRIMARY KEY (id);
alter table app.pin_tries add constraint pin_tries_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.barcodes add constraint barcodes_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.card_log add constraint card_log_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES payments(id);
alter table public.order_contacts add constraint order_contacts_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.order_items add constraint order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.order_items add constraint order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id);
alter table public.order_items add constraint order_items_swap_product_id_fkey FOREIGN KEY (swap_product_id) REFERENCES products(id);
alter table public.order_pins add constraint order_pins_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public.orders add constraint orders_area_id_fkey FOREIGN KEY (area_id) REFERENCES areas(id);
alter table public.orders add constraint orders_store_id_fkey FOREIGN KEY (store_id) REFERENCES supermarkets(id);
alter table public.payments add constraint payments_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id);
alter table public.profiles add constraint profiles_area_id_fkey FOREIGN KEY (area_id) REFERENCES areas(id);
alter table public.staff add constraint staff_area_id_fkey FOREIGN KEY (area_id) REFERENCES areas(id);
alter table public.staff add constraint staff_store_id_fkey FOREIGN KEY (store_id) REFERENCES supermarkets(id);
alter table public.store_products add constraint store_products_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
alter table public.store_products add constraint store_products_store_id_fkey FOREIGN KEY (store_id) REFERENCES supermarkets(id) ON DELETE CASCADE;
alter table public.supermarkets add constraint supermarkets_area_id_fkey FOREIGN KEY (area_id) REFERENCES areas(id);
CREATE UNIQUE INDEX one_payment_per_order ON public.payments USING btree (order_id) WHERE ((kind = 'order'::text) AND (status = 'confirmed'::text));
CREATE INDEX orders_customer_id_idx ON public.orders USING btree (customer_id);
CREATE INDEX orders_shopper_id_idx ON public.orders USING btree (shopper_id);
CREATE INDEX orders_rider_id_idx ON public.orders USING btree (rider_id);
CREATE INDEX card_log_user_id_at_idx ON public.card_log USING btree (user_id, at DESC);
CREATE INDEX staff_role_area_id_idx ON public.staff USING btree (role, area_id) WHERE (approved AND on_duty);
CREATE OR REPLACE FUNCTION app.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists(select 1 from public.staff where user_id=auth.user_id() and role='admin' and approved) $function$;
CREATE OR REPLACE FUNCTION app.runs_store(s text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select app.is_admin() or exists(select 1 from public.staff where user_id=auth.user_id() and role='manager' and approved and store_id=s) $function$;
CREATE OR REPLACE FUNCTION app.on_order(o uuid, contacts boolean)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists(select 1 from public.orders x where x.id=o and (x.customer_id=auth.user_id() or (x.rider_id=auth.user_id() and x.status in('courier','delivered')) or (not contacts and x.shopper_id=auth.user_id()) or app.is_admin() or (not contacts and app.runs_store(x.store_id)))) $function$;
CREATE OR REPLACE FUNCTION app.me()
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$ declare u text := auth.user_id(); begin if u is null then raise exception 'Sign in first'; end if; return u; end $function$;
CREATE OR REPLACE FUNCTION app.order_for(o uuid, who text, VARIADIC st text[])
 RETURNS orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare r public.orders; u text := app.me(); begin select * into r from public.orders where id=o for update; if r.id is null or not ((who='customer' and r.customer_id=u) or (who='shopper' and r.shopper_id=u) or (who='rider' and r.rider_id=u)) then raise exception 'That job is not yours'; end if; if not r.status = any(st) then raise exception 'The job is at the wrong step (%)', r.status; end if; return r; end $function$;
CREATE OR REPLACE FUNCTION app.card_for(u text)
 RETURNS cards
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare c public.cards; begin insert into public.cards(user_id,no) values(u,'7000'||lpad((floor(random()*100000000))::text,8,'0')) on conflict (user_id) do nothing; select * into c from public.cards where user_id=u for update; return c; end $function$;
CREATE OR REPLACE FUNCTION app.setting(k text, d numeric)
 RETURNS numeric
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select coalesce((select (value#>>'{}')::numeric from public.settings where key=k), d) $function$;
CREATE OR REPLACE FUNCTION app.settle(o orders, m text, ref text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare p uuid; pts int := floor(o.till_cents/100.0*app.setting('points_per_dollar',1)); due int := o.till_cents+o.shopper_fee_cents+o.rider_fee_cents; c public.cards; begin c := app.card_for(o.customer_id); if m='card' then if c.balance_cents < due then raise exception 'There is not enough on the card'; end if; update public.cards set balance_cents=balance_cents-due where user_id=o.customer_id; end if; insert into public.payments(user_id,kind,order_id,method,amount_cents,status,provider_ref,confirmed_at) values(o.customer_id,'order',o.id,m,due,'confirmed',ref,now()) returning id into p; update public.cards set points=points+pts where user_id=o.customer_id; insert into public.card_log(user_id,kind,amount_cents,points,payment_id,note) values(o.customer_id,case when m='card' then 'pay' else 'points' end,case when m='card' then -due else 0 end,pts,p,'Job '||o.no); update public.store_products s set qty=greatest(0,s.qty-i.n) from (select product_id, sum(got)::int n from public.order_items where order_id=o.id and status='done' group by product_id) i where s.store_id=o.store_id and s.product_id=i.product_id; update public.orders set status='paid',paid_at=now(),pay_method=m,points=pts,pay_ref=upper(substr(replace(p::text,'-',''),1,6)) where id=o.id; return p; end $function$;
CREATE OR REPLACE FUNCTION public.claim_admin() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
declare u text := app.me();
begin
  if not exists(select 1 from neon_auth."user" a join app.owner o on lower(o.email)=lower(a.email::text) where a.id::text=u) then raise exception 'Sign in with the shop owner''s email to claim Backstage'; end if;
  lock table public.staff in exclusive mode;
  if exists(select 1 from public.staff where role='admin') then return false; end if;
  insert into public.staff(user_id,role,display_name,approved) values(u,'admin','Owner',true); return true;
end $$;
CREATE OR REPLACE FUNCTION public.apply_staff(p_role text, p_name text, p_area text, p_about text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare u text := app.me(); begin if p_role not in('shopper','rider') then raise exception 'Choose shopper or rider'; end if; if length(trim(p_name)) not between 1 and 60 then raise exception 'Give a name'; end if; insert into public.staff(user_id,role,display_name,area_id,about) values(u,p_role,trim(p_name),p_area,left(p_about,200)) on conflict (user_id,role) do update set display_name=excluded.display_name, area_id=excluded.area_id, about=excluded.about; end $function$;
CREATE OR REPLACE FUNCTION public.set_duty(p_role text, p_on boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin update public.staff set on_duty=p_on where user_id=app.me() and role=p_role and approved; if not found then raise exception 'You are not approved for this yet'; end if; end $function$;
CREATE OR REPLACE FUNCTION public.nearby(p_area text, p_role text)
 RETURNS TABLE(user_id text, display_name text, about text, fee_cents integer, area_id text, area text, km numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select s.user_id, s.display_name, s.about, s.fee_cents, b.id, b.name, round((12742*asin(sqrt(power(sin(radians(b.lat-a.lat)/2),2)+cos(radians(a.lat))*cos(radians(b.lat))*power(sin(radians(b.lng-a.lng)/2),2))))::numeric,1) as km from public.areas a join public.areas b on b.city=a.city join public.staff s on s.area_id=b.id where a.id=p_area and s.role=p_role and p_role in('shopper','rider') and s.approved and s.on_duty and auth.user_id() is not null order by km $function$;
CREATE OR REPLACE FUNCTION public.place_order(p_store text, p_shopper text, p_items jsonb, p_name text, p_phone text, p_address text, p_area text, p_note text DEFAULT ''::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare u text := app.me(); o uuid; f int; n int := 0; e int; r record; begin if trim(p_name)='' or trim(p_phone)='' or trim(p_address)='' or p_name is null or p_phone is null or p_address is null then raise exception 'Name, phone and address are needed'; end if; if p_shopper=u then raise exception 'You cannot shop for yourself'; end if; select fee_cents into f from public.staff where user_id=p_shopper and role='shopper' and approved and on_duty; if f is null then raise exception 'That shopper is not on duty'; end if; if not exists(select 1 from public.supermarkets where id=p_store and active) then raise exception 'That supermarket is closed'; end if; if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 100 then raise exception 'The list needs 1 to 100 products'; end if; insert into public.orders(customer_id,store_id,area_id,first_name,shopper_id,note,shopper_fee_cents,rider_fee_cents) values(u,p_store,p_area,split_part(trim(p_name),' ',1),p_shopper,left(coalesce(p_note,''),300),f,app.setting('rider_fee_cents',350)::int) returning id into o; for r in select i->>'id' pid, sum((i->>'q')::int)::int q from jsonb_array_elements(p_items) i group by 1 order by 1 loop n := n+1; insert into public.order_items(order_id,line,product_id,name,price_cents,qty) select o,n,p.id,p.name,s.price_cents,r.q from public.products p join public.store_products s on s.product_id=p.id and s.store_id=p_store where p.id=r.pid and p.active and s.in_stock; if not found then raise exception 'Not stocked here: %', r.pid; end if; end loop; select sum(price_cents*qty) into e from public.order_items where order_id=o; update public.orders set est_cents=e where id=o; insert into public.order_contacts values(o,left(trim(p_name),120),left(trim(p_phone),40),left(trim(p_address),400)); insert into public.order_pins values(o,lpad(floor(random()*10000)::int::text,4,'0')); return o; end $function$;
CREATE OR REPLACE FUNCTION public.accept_order(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin perform app.order_for(p_order,'shopper','booked'); update public.orders set status='picking' where id=p_order; end $function$;
CREATE OR REPLACE FUNCTION public.check_item(p_order uuid, p_line integer, p_got integer, p_code text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare i public.order_items; w text; begin perform app.order_for(p_order,'shopper','picking'); select * into i from public.order_items where order_id=p_order and line=p_line; if i.status is distinct from 'todo' then raise exception 'That item is already settled'; end if; if p_got not between 1 and i.qty then raise exception 'Check the count'; end if; if p_code is not null then select product_id into w from public.barcodes where code=p_code; if w is null then insert into public.barcodes(code,product_id,source,added_by) values(p_code,i.product_id,'shopper',app.me()); elsif w<>i.product_id then raise exception 'Wrong product scanned'; end if; end if; update public.order_items set status='done',got=p_got,barcode=p_code,checked_by=case when p_code is null then 'eye' else 'scan' end where order_id=p_order and line=p_line; end $function$;
CREATE OR REPLACE FUNCTION public.offer_swap(p_order uuid, p_line integer, p_product text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o public.orders; begin o := app.order_for(p_order,'shopper','picking'); if p_product is null then update public.order_items set status='out' where order_id=p_order and line=p_line and status='todo'; else update public.order_items i set status='ask',swap_product_id=p_product,swap_price_cents=s.price_cents from public.store_products s where i.order_id=p_order and i.line=p_line and i.status='todo' and s.store_id=o.store_id and s.product_id=p_product and s.in_stock; end if; if not found then raise exception 'That cannot be changed'; end if; end $function$;
CREATE OR REPLACE FUNCTION public.answer_swap(p_order uuid, p_line integer, p_yes boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin perform app.order_for(p_order,'customer','picking'); if p_yes then update public.order_items i set status='todo',swapped=true,product_id=i.swap_product_id,name=p.name,price_cents=i.swap_price_cents from public.products p where i.order_id=p_order and i.line=p_line and i.status='ask' and p.id=i.swap_product_id; else update public.order_items set status='out' where order_id=p_order and line=p_line and status='ask'; end if; if not found then raise exception 'There is nothing to answer'; end if; end $function$;
CREATE OR REPLACE FUNCTION public.ask_payment(p_order uuid, p_till_cents integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o public.orders; begin o := app.order_for(p_order,'shopper','picking','till'); if o.status='till' and o.pay_no<o.pay_ask then raise exception 'Still waiting for an answer'; end if; if exists(select 1 from public.order_items where order_id=p_order and status in('todo','ask')) or not exists(select 1 from public.order_items where order_id=p_order and status='done') then raise exception 'Finish the list first'; end if; if p_till_cents is null or p_till_cents<1 then raise exception 'Check the till total'; end if; update public.orders set status='till',till_cents=p_till_cents,pay_ask=pay_ask+1 where id=p_order; end $function$;
CREATE OR REPLACE FUNCTION public.decline_payment(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin perform app.order_for(p_order,'customer','till'); update public.orders set pay_no=pay_ask where id=p_order; end $function$;
CREATE OR REPLACE FUNCTION public.pay_with_card(p_order uuid, p_expected_cents integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o public.orders; begin o := app.order_for(p_order,'customer','till'); if o.pay_no>=o.pay_ask then raise exception 'You said not yet. Wait for the shopper to ask again'; end if; if p_expected_cents is distinct from o.till_cents+o.shopper_fee_cents+o.rider_fee_cents then raise exception 'The total has changed. Check it again'; end if; return app.settle(o,'card',null); end $function$;
CREATE OR REPLACE FUNCTION public.confirm_order_payment(p_order uuid, p_method text, p_ref text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o public.orders; begin if not app.is_admin() then raise exception 'Admins only'; end if; select * into o from public.orders where id=p_order for update; if o.status is distinct from 'till' then raise exception 'That job is not waiting for payment'; end if; if p_method='card' or coalesce(p_ref,'')='' then raise exception 'A provider reference is needed'; end if; return app.settle(o,p_method,p_ref); end $function$;
CREATE OR REPLACE FUNCTION public.dispatch(p_order uuid, p_rider text, p_bags integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin perform app.order_for(p_order,'shopper','paid'); if not exists(select 1 from public.staff where user_id=p_rider and role='rider' and approved and on_duty) then raise exception 'That rider is not on duty'; end if; if p_bags not between 1 and 30 then raise exception 'Check the bags'; end if; update public.orders set status='courier',rider_id=p_rider,bags=p_bags where id=p_order; end $function$;
CREATE OR REPLACE FUNCTION public.deliver(p_order uuid, p_pin text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare t int; begin perform app.order_for(p_order,'rider','courier'); insert into app.pin_tries values(p_order,1) on conflict(order_id) do update set tries=app.pin_tries.tries+1 returning tries into t; if t>5 then raise exception 'Too many wrong codes. Ask the shop for help'; end if; if not exists(select 1 from public.order_pins where order_id=p_order and pin=p_pin) then return false; end if; update public.orders set status='delivered',delivered_at=now() where id=p_order; return true; end $function$;
CREATE OR REPLACE FUNCTION public.cancel_order(p_order uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare o public.orders; u text := app.me(); begin select * into o from public.orders where id=p_order for update; if o.id is null or o.status not in('booked','picking') then raise exception 'That job cannot be cancelled now'; end if; if o.customer_id<>u and not (o.shopper_id=u and (o.status='booked' or not exists(select 1 from public.order_items where order_id=p_order and status in('todo','ask','done')))) then raise exception 'That job is not yours to cancel'; end if; update public.orders set status='cancelled' where id=p_order; end $function$;
CREATE OR REPLACE FUNCTION public.start_topup(p_cents integer, p_method text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare u text := app.me(); p uuid; begin if p_cents is null or p_cents not between 100 and 50000 then raise exception 'Load between $1 and $500'; end if; if p_method is null or p_method='card' then raise exception 'Choose how to load'; end if; insert into public.payments(user_id,kind,method,amount_cents) values(u,'topup',left(p_method,30),p_cents) returning id into p; return p; end $function$;
CREATE OR REPLACE FUNCTION public.confirm_topup(p_payment uuid, p_ref text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare p public.payments; begin if not app.is_admin() then raise exception 'Admins only'; end if; if coalesce(p_ref,'')='' then raise exception 'A provider reference is needed'; end if; select * into p from public.payments where id=p_payment and kind='topup' for update; if p.status is distinct from 'pending' then raise exception 'That load is already settled'; end if; perform app.card_for(p.user_id); update public.payments set status='confirmed',provider_ref=p_ref,confirmed_at=now() where id=p.id; update public.cards set balance_cents=balance_cents+p.amount_cents where user_id=p.user_id; insert into public.card_log(user_id,kind,amount_cents,payment_id,note) values(p.user_id,'load',p.amount_cents,p.id,'Loaded with '||p.method); end $function$;
CREATE OR REPLACE FUNCTION public.swap_points()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare c public.cards; per int := app.setting('points_per_swap_dollar',100)::int; d int; begin c := app.card_for(app.me()); if per<1 then raise exception 'Swapping is switched off'; end if; d := c.points/per; if d<1 then raise exception 'Not enough points yet'; end if; update public.cards set points=points-d*per,balance_cents=balance_cents+d*100 where user_id=c.user_id; insert into public.card_log(user_id,kind,amount_cents,points,note) values(c.user_id,'swap',d*100,-d*per,(d*per)||' points swapped'); return d*100; end $function$;
CREATE OR REPLACE FUNCTION app.name_shopper()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if new.shopper_name='' then new.shopper_name := coalesce((select display_name from public.staff where user_id=new.shopper_id and role='shopper'),''); end if; if new.rider_id is not null and new.rider_name='' then new.rider_name := coalesce((select display_name from public.staff where user_id=new.rider_id and role='rider'),''); end if; return new; end $function$;
CREATE OR REPLACE FUNCTION public.admin_exists()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select exists(select 1 from public.staff where role='admin') $function$;
CREATE OR REPLACE FUNCTION public.admin_topups()
 RETURNS TABLE(id uuid, name text, email text, method text, amount_cents integer, created_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not app.is_admin() then raise exception 'Admins only'; end if; return query select p.id, u.name::text, u.email::text, p.method, p.amount_cents, p.created_at from public.payments p left join neon_auth."user" u on u.id::text=p.user_id where p.kind='topup' and p.status='pending' order by p.created_at; end $function$;
CREATE OR REPLACE FUNCTION public.reject_topup(p_payment uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not app.is_admin() then raise exception 'Admins only'; end if; update public.payments set status='failed' where id=p_payment and kind='topup' and status='pending'; if not found then raise exception 'That load is already settled'; end if; end $function$;
CREATE OR REPLACE FUNCTION public.admin_people()
 RETURNS TABLE(user_id text, role text, display_name text, email text, area_id text, about text, fee_cents integer, on_duty boolean, approved boolean, store_id text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not app.is_admin() then raise exception 'Admins only'; end if; return query select s.user_id, s.role, s.display_name, u.email::text, s.area_id, s.about, s.fee_cents, s.on_duty, s.approved, s.store_id from public.staff s left join neon_auth."user" u on u.id::text=s.user_id order by s.approved, s.role, s.display_name; end $function$;
CREATE TRIGGER names BEFORE INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION app.name_shopper();
alter table app.pin_tries enable row level security;
alter table public.areas enable row level security;
alter table public.barcodes enable row level security;
alter table public.card_log enable row level security;
alter table public.cards enable row level security;
alter table public.cms enable row level security;
alter table public.favourites enable row level security;
alter table public.order_contacts enable row level security;
alter table public.order_items enable row level security;
alter table public.order_pins enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.staff enable row level security;
alter table public.store_products enable row level security;
alter table public.supermarkets enable row level security;
create policy admin_del on public.areas for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.areas for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.areas for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy read_all on public.areas for SELECT to anonymous, authenticated using (true);
create policy admin_del on public.barcodes for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.barcodes for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.barcodes for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy read_codes on public.barcodes for SELECT to authenticated using (true);
create policy own_log on public.card_log for SELECT to authenticated using ((user_id = auth.user_id()));
create policy own_card on public.cards for SELECT to authenticated using ((user_id = auth.user_id()));
create policy admin_del on public.cms for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.cms for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.cms for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy read_all on public.cms for SELECT to anonymous, authenticated using (true);
create policy own_favs on public.favourites for ALL to authenticated using ((user_id = auth.user_id())) with check ((user_id = auth.user_id()));
create policy see_contacts on public.order_contacts for SELECT to authenticated using (app.on_order(order_id, true));
create policy see_items on public.order_items for SELECT to authenticated using (app.on_order(order_id, false));
create policy see_pin on public.order_pins for SELECT to authenticated using ((EXISTS ( SELECT 1
   FROM orders o
  WHERE ((o.id = order_pins.order_id) AND (o.customer_id = auth.user_id())))));
create policy see_orders on public.orders for SELECT to authenticated using (((customer_id = auth.user_id()) OR (shopper_id = auth.user_id()) OR (rider_id = auth.user_id()) OR app.runs_store(store_id)));
create policy own_payments on public.payments for SELECT to authenticated using (((user_id = auth.user_id()) OR app.is_admin()));
create policy admin_del on public.products for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.products for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.products for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy read_all on public.products for SELECT to anonymous, authenticated using (true);
create policy own_profile on public.profiles for ALL to authenticated using ((user_id = auth.user_id())) with check ((user_id = auth.user_id()));
create policy admin_del on public.settings for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.settings for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.settings for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy read_all on public.settings for SELECT to anonymous, authenticated using (true);
create policy admin_del on public.staff for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.staff for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.staff for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy see_staff on public.staff for SELECT to authenticated using (((user_id = auth.user_id()) OR app.is_admin()));
create policy read_all on public.store_products for SELECT to anonymous, authenticated using (true);
create policy stock_del on public.store_products for DELETE to authenticated using (app.runs_store(store_id));
create policy stock_ins on public.store_products for INSERT to authenticated with check (app.runs_store(store_id));
create policy stock_upd on public.store_products for UPDATE to authenticated using (app.runs_store(store_id)) with check (app.runs_store(store_id));
create policy admin_del on public.supermarkets for DELETE to authenticated using (app.is_admin());
create policy admin_ins on public.supermarkets for INSERT to authenticated with check (app.is_admin());
create policy admin_upd on public.supermarkets for UPDATE to authenticated using (app.is_admin()) with check (app.is_admin());
create policy read_all on public.supermarkets for SELECT to anonymous, authenticated using (true);
grant select on public.areas to anonymous;
grant delete, insert, select, update on public.areas to authenticated;
grant delete, insert, select, update on public.barcodes to authenticated;
grant select on public.card_log to authenticated;
grant select on public.cards to authenticated;
grant select on public.cms to anonymous;
grant delete, insert, select, update on public.cms to authenticated;
grant delete, insert, select on public.favourites to authenticated;
grant select on public.order_contacts to authenticated;
grant select on public.order_items to authenticated;
grant select on public.order_pins to authenticated;
grant select on public.orders to authenticated;
grant select on public.payments to authenticated;
grant select on public.products to anonymous;
grant delete, insert, select, update on public.products to authenticated;
grant delete, insert, select, update on public.profiles to authenticated;
grant select on public.settings to anonymous;
grant delete, insert, select, update on public.settings to authenticated;
grant delete, insert, select, update on public.staff to authenticated;
grant select on public.store_products to anonymous;
grant delete, insert, select, update on public.store_products to authenticated;
grant select on public.supermarkets to anonymous;
grant delete, insert, select, update on public.supermarkets to authenticated;
grant execute on function app.is_admin() to authenticated;
grant execute on function app.runs_store(text) to authenticated;
grant execute on function app.on_order(uuid,boolean) to authenticated;
grant execute on function claim_admin() to authenticated;
grant execute on function apply_staff(text,text,text,text) to authenticated;
grant execute on function set_duty(text,boolean) to authenticated;
grant execute on function nearby(text,text) to authenticated;
grant execute on function place_order(text,text,jsonb,text,text,text,text,text) to authenticated;
grant execute on function accept_order(uuid) to authenticated;
grant execute on function check_item(uuid,integer,integer,text) to authenticated;
grant execute on function offer_swap(uuid,integer,text) to authenticated;
grant execute on function answer_swap(uuid,integer,boolean) to authenticated;
grant execute on function ask_payment(uuid,integer) to authenticated;
grant execute on function decline_payment(uuid) to authenticated;
grant execute on function pay_with_card(uuid,integer) to authenticated;
grant execute on function confirm_order_payment(uuid,text,text) to authenticated;
grant execute on function dispatch(uuid,text,integer) to authenticated;
grant execute on function deliver(uuid,text) to authenticated;
grant execute on function cancel_order(uuid) to authenticated;
grant execute on function start_topup(integer,text) to authenticated;
grant execute on function confirm_topup(uuid,text) to authenticated;
grant execute on function swap_points() to authenticated;
grant execute on function admin_exists() to authenticated;
grant execute on function admin_topups() to authenticated;
grant execute on function reject_topup(uuid) to authenticated;
grant execute on function admin_people() to authenticated;

grant usage on schema public to anonymous, authenticated;
grant usage on schema app to authenticated;
revoke execute on all functions in schema app from public;
revoke execute on all functions in schema public from public;
