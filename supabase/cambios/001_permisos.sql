-- Arregla "permission denied for table deudas".
-- Corre esto en Supabase → SQL Editor si ya habías corrido schema.sql antes de este cambio.
grant usage on schema public to authenticated;
grant select, insert, update, delete on deudas, cuotas, movimientos, ajustes to authenticated;
