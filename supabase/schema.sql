-- Mis finanzas: tablas y seguridad.
-- Pégalo completo en Supabase → SQL Editor → New query → Run.
-- Cada fila es de quien la creó (user_id) y RLS hace que solo esa persona la vea.

create table if not exists deudas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  tipo text not null check (tipo in ('tarjeta', 'prestamo')),
  saldo numeric(12,2) not null default 0,        -- tarjetas: lo que debes hoy
  saldo_original numeric(12,2) not null default 0,
  pago_mensual numeric(12,2) not null default 0, -- tarjetas: lo que pagas cada mes
  dia_pago int not null default 1 check (dia_pago between 1 and 31),
  interes numeric(6,2) not null default 0,       -- % anual, si lo sabes
  created_at timestamptz not null default now()
);

-- Los pagos programados de un préstamo (ej. 13 quincenas).
create table if not exists cuotas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  deuda_id uuid not null references deudas on delete cascade,
  numero int not null,
  fecha date not null,
  monto numeric(12,2) not null,
  pagada boolean not null default false,
  pagada_en date
);

create table if not exists movimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  tipo text not null check (tipo in ('ingreso', 'gasto')),
  monto numeric(12,2) not null check (monto > 0),
  categoria text not null,
  nota text not null default '',
  fecha date not null default current_date,
  deuda_id uuid references deudas on delete set null,
  cuota_id uuid references cuotas on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists ajustes (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  ingreso_fijo numeric(12,2) not null default 0,
  colchon numeric(5,2) not null default 10
);

create index if not exists cuotas_deuda on cuotas (deuda_id, fecha);
create index if not exists movimientos_fecha on movimientos (user_id, fecha);

-- Permiso para que tu usuario (ya con sesión) use las tablas. Los proyectos nuevos
-- de Supabase no lo dan solos; RLS de abajo decide qué filas ve cada quien.
grant usage on schema public to authenticated;
grant select, insert, update, delete on deudas, cuotas, movimientos, ajustes to authenticated;

alter table deudas enable row level security;
alter table cuotas enable row level security;
alter table movimientos enable row level security;
alter table ajustes enable row level security;

do $$
declare t text;
begin
  foreach t in array array['deudas', 'cuotas', 'movimientos', 'ajustes'] loop
    execute format('drop policy if exists "solo yo" on %I', t);
    execute format(
      'create policy "solo yo" on %I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Gastos fijos del mes (también en cambios/002_gastos_fijos.sql)
create table if not exists fijos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nombre text not null,
  monto numeric(12,2) not null check (monto >= 0),
  dia int not null default 1 check (dia between 1 and 31),
  categoria text not null default 'Suscripciones',
  deuda_id uuid references deudas on delete set null, -- null = efectivo o débito
  inicio date not null default current_date,
  cancelado_en date,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on fijos to authenticated;
alter table fijos enable row level security;
drop policy if exists "solo yo" on fijos;
create policy "solo yo" on fijos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
