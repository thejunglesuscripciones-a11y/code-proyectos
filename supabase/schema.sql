-- FAM Club · esquema de base de datos para Supabase
-- Pega todo este archivo en Supabase → SQL Editor → New query → Run.

-- ---------- tablas ----------
create table if not exists config (
  id int primary key default 1 check (id = 1),
  meta int not null default 4,
  multa numeric not null default 20,
  pozo_nombre text default '',
  pozo_monto numeric default 0,
  inicio bigint,                       -- lunes desde el que se cuentan las semanas (ms)
  admin_id uuid references auth.users(id)
);
insert into config (id, meta, multa, inicio) values (1, 4, 20, 1798434000000) on conflict (id) do nothing;

create table if not exists miembros (
  id uuid primary key default gen_random_uuid(),
  apodo text not null,
  deuda_inicial numeric not null default 0,
  pagado_inicial numeric not null default 0,
  user_id uuid unique references auth.users(id) on delete set null,
  unido timestamptz not null default now()
);

create table if not exists entrenos (
  id uuid primary key default gen_random_uuid(),
  miembro_id uuid not null references miembros(id) on delete cascade,
  tipo text not null,
  min numeric, km numeric, kcal numeric,
  nota text default '',
  foto text, foto_reloj text,          -- rutas en el bucket "fotos"
  ok jsonb not null default '{}',      -- vistos buenos: { user_id: true }
  anulado boolean not null default false,
  por uuid references auth.users(id),
  creado timestamptz not null default now()
);

create table if not exists estados (   -- decisiones del administrador por semana
  id text primary key,                 -- "<lunes ms>_<miembro_id>"
  estado text not null check (estado in ('pagado','perdonado','comodin')),
  ts timestamptz not null default now()
);

create table if not exists pedidos (   -- pedidos de comodín
  id uuid primary key default gen_random_uuid(),
  miembro_id uuid not null references miembros(id) on delete cascade,
  ws bigint not null,
  ts timestamptz not null default now()
);

create table if not exists push_subs (  -- suscripciones a notificaciones
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  sub jsonb not null,
  creado timestamptz not null default now()
);

-- ---------- miembros iniciales (deuda anterior según el grupo) ----------
insert into miembros (apodo, deuda_inicial, unido)
select * from (values
  ('Franco', 360, now()), ('Antonio', 300, now()), ('Apa', 20, now()),
  ('Bryan', 190, now()), ('Iván Ramírez', 140, now()), ('Joaquín', 40, now())
) v(apodo, deuda_inicial, unido)
where not exists (select 1 from miembros);

-- ---------- funciones ----------
create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from config where id = 1 and admin_id = auth.uid());
$$;

-- El primero que la llame queda como administrador (solo si aún no hay uno).
create or replace function ser_admin() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update config set admin_id = auth.uid() where id = 1 and admin_id is null;
  return es_admin();
end $$;

-- Vincular tu cuenta a un nombre libre de la lista.
create or replace function reclamar(mid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from miembros where user_id = auth.uid()) then
    raise exception 'Tu cuenta ya está vinculada';
  end if;
  update miembros set user_id = auth.uid() where id = mid and user_id is null;
end $$;

-- Unirse con un nombre nuevo.
create or replace function unirme(nombre text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from miembros where user_id = auth.uid()) then
    raise exception 'Tu cuenta ya está vinculada';
  end if;
  insert into miembros (apodo, user_id) values (trim(nombre), auth.uid());
end $$;

-- Dar o quitar visto bueno sin poder tocar nada más del entrenamiento.
create or replace function visto_bueno(eid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare k text := auth.uid()::text;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  update entrenos
    set ok = case when coalesce((ok->>k)::boolean, false) then ok - k else ok || jsonb_build_object(k, true) end
    where id = eid;
end $$;

-- ---------- seguridad (RLS) ----------
alter table config enable row level security;
alter table miembros enable row level security;
alter table entrenos enable row level security;
alter table estados enable row level security;
alter table pedidos enable row level security;
alter table push_subs enable row level security;

-- Todos los que iniciaron sesión ven todo el club.
create policy "leer config" on config for select to authenticated using (true);
create policy "leer miembros" on miembros for select to authenticated using (true);
create policy "leer entrenos" on entrenos for select to authenticated using (true);
create policy "leer estados" on estados for select to authenticated using (true);
create policy "leer pedidos" on pedidos for select to authenticated using (true);

-- Solo el administrador cambia ajustes, miembros y estados.
create policy "admin config" on config for update to authenticated using (es_admin()) with check (es_admin());
create policy "admin miembros" on miembros for all to authenticated using (es_admin()) with check (es_admin());
create policy "admin estados" on estados for all to authenticated using (es_admin()) with check (es_admin());

-- Entrenamientos: cada uno registra los suyos; el administrador, los de cualquiera.
create policy "crear entreno" on entrenos for insert to authenticated with check (
  es_admin() or miembro_id in (select id from miembros where user_id = auth.uid()));
create policy "borrar entreno" on entrenos for delete to authenticated using (
  es_admin() or miembro_id in (select id from miembros where user_id = auth.uid()));
create policy "admin edita entreno" on entrenos for update to authenticated using (es_admin()) with check (es_admin());

-- Comodines: cada uno pide el suyo; el administrador los resuelve.
create policy "pedir comodin" on pedidos for insert to authenticated with check (
  miembro_id in (select id from miembros where user_id = auth.uid()));
create policy "admin pedidos" on pedidos for delete to authenticated using (es_admin());

-- Notificaciones: cada uno gestiona solo su suscripción.
create policy "mis subs" on push_subs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- fotos ----------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
create policy "subir fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "ver fotos" on storage.objects for select using (bucket_id = 'fotos');
create policy "borrar mis fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and owner = auth.uid());

-- ---------- tiempo real ----------
alter publication supabase_realtime add table miembros, entrenos, estados, pedidos, config;
