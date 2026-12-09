# Mis finanzas

App web para llevar el control de mi dinero: cuánto me queda libre de verdad, si puedo gastar o no, mis préstamos con su barrita de avance, mis tarjetas, la regla 50/30/20 y lecciones cortas.

Hecha con Vite + React + TypeScript, Supabase (base de datos y login) y Vercel.

## 1. Supabase (una sola vez)

1. Entra a [supabase.com](https://supabase.com) y crea un **proyecto nuevo** (por ejemplo `finanzas`). Es mejor que no sea el mismo de Citas, para que tu dinero quede separado.
2. Ve a **SQL Editor → New query**, pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y dale **Run**.
3. Ve a **Authentication → Users → Add user → Create new user**. Pon tu correo y una contraseña, y marca **Auto Confirm User**.
4. Ve a **Authentication → Sign In / Providers** y **apaga “Allow new users to sign up”**. Así nadie más puede crear cuenta.
5. Ve a **Project Settings → API** y copia:
   - **Project URL**
   - La llave **anon / publishable** (nunca la `service_role`).

## 2. Probarla en tu Mac

```bash
npm install
cp .env.example .env.local   # y pega ahí la URL y la llave
npm run dev
```

## 3. Vercel

1. En [vercel.com](https://vercel.com): **Add New → Project** e importa el repo `finanzas`.
2. Antes de darle Deploy, abre **Environment Variables** y agrega:
   - `VITE_SUPABASE_URL` = tu Project URL
   - `VITE_SUPABASE_ANON_KEY` = tu llave anon
3. **Deploy**. Cada vez que se suba algo a `main`, Vercel la vuelve a publicar sola.

> Supabase pausa los proyectos gratis después de 7 días sin uso. Si la usas seguido no pasa nada; si no, puedes copiar el “ping” de GitHub Actions que tienes en Citas.

## 4. Ponerla en el iPhone

Abre tu link de Vercel en **Safari** → botón **Compartir** → **Agregar a pantalla de inicio**.

## 5. Primer uso

1. Entra con tu correo y contraseña.
2. En **Mis tarjetas**, toca **“Cargar mis deudas”**: carga Plata, Stori, Klar (tu parte), el préstamo de $7,000 con sus 13 pagos y tu ingreso fijo de $4,500. El botón desaparece cuando ya hay deudas.
3. Cada vez que pagues una quincena del préstamo: **“Ya lo pagué ✓”** y la barrita se llena. Si te equivocas, abre **“Ver los 13 pagos”** y quita la palomita.
4. Cada abono a una tarjeta: **“Abonar”**.
5. Los gastos del día a día: **Registrar**.

## Cómo calcula “Libre de verdad”

```
ingreso fijo + ingresos extra del mes
− lo que ya gastaste
− lo que todavía te falta pagar de deudas este mes
− tu colchón de ahorro (% de tus ingresos, menos lo que ya ahorraste)
```

## Archivos

- `src/lib/calculo.ts`: las cuentas, los consejos del coach y el “¿Puedo gastar?”.
- `src/lib/datos.ts`: leer y guardar en Supabase.
- `src/lib/semilla.ts`: las deudas de diciembre 2026 que carga el botón.
- `src/lib/lecciones.ts`: las lecciones con analogías.
- `src/components/Prestamos.tsx`: la sección de préstamos con la barrita.
- `supabase/schema.sql`: tablas y seguridad (cada fila solo la ve su dueña).
- `supabase/cambios/`: cambios para correr en un proyecto que ya existía (001 permisos, 002 gastos fijos).
- `src/components/GastosFijos.tsx`: suscripciones y cargos que se repiten cada mes.
