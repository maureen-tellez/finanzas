-- Gastos fijos del mes (suscripciones y otros cargos que se repiten).
-- Corre esto en Supabase → SQL Editor → New query → Run.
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
