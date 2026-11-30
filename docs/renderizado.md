# Arquitectura y estrategias de renderizado

**Responsable:** Cristopher Alquinga

## 1. Dónde y cuándo se genera cada página

| Página | Estrategia | Dónde se genera el HTML | Cuándo | Cómo se actualiza | Archivo |
| --- | --- | --- | --- | --- | --- |
| `/carreras`, `/carreras/[slug]` | **SSG** | Máquina de build | Durante `next build` | Solo con un nuevo build | `src/app/(public)/carreras/` |
| `/anuncios` | **ISR** | Build y luego el servidor | En el build y al revalidar | Cada 60 s o al publicar (`revalidateTag`) | `src/app/(public)/anuncios/page.tsx` |
| `/estudiante/notas` | **SSR** + prefetch | Servidor | En cada petición | Siempre actual; TanStack Query refresca | `src/app/(app)/estudiante/notas/page.tsx` |
| `/dashboard` | **SSR** + bloque CSR | Servidor (indicadores) y navegador (actividad) | Cada petición / al montar | Al recargar / TanStack Query | `src/app/(app)/dashboard/page.tsx` |
| `/admin` | **CSR** | Navegador | Después de cargar el JavaScript | En cada consulta a la API | `src/components/app/admin/PanelAdmin.tsx` |
| `jamstack/` | **Jamstack** | Build del mini sitio | `npm run build` en `jamstack/` | Nuevo build; JS consulta la API en vivo | `jamstack/app/page.tsx` |

Cada página muestra una **etiqueta** con la estrategia y la hora de generación (`EtiquetaRender`). En la demo:

- **SSG:** la hora de `/carreras` es la del build y no cambia al recargar.
- **ISR:** la hora de `/anuncios` se mantiene; tras publicar un anuncio en `/admin → Anuncios`, la siguiente visita muestra
  el anuncio nuevo y una hora nueva.
- **SSR:** la hora de `/estudiante/notas` cambia en **cada** recarga.
- **CSR:** en F12 → Network se ven las llamadas a `/api/usuarios`, `/api/materias`, etc. desde el navegador.

> Importante: SSG/ISR se ven de verdad en producción (`npm run build && npm start`). En `npm run dev` Next.js regenera
> todo en cada petición.

```mermaid
flowchart LR
    BD[(PostgreSQL)]
    subgraph Build["next build"]
        SSG[/carreras SSG/]
        ISR0[/anuncios ISR/]
    end
    subgraph Servidor["Servidor Next.js"]
        SSR[/estudiante/notas SSR/]
        REG[Regeneración ISR]
        API[API REST]
    end
    subgraph Navegador
        CSR[/admin CSR/]
        HID[Hidratación]
    end
    BD --> Build
    BD --> SSR
    BD --> REG --> ISR0
    BD --> API --> CSR
    SSG --> HID
    ISR0 --> HID
    SSR --> HID
```

## 2. Hidratación

En SSG, ISR y SSR el navegador recibe HTML ya armado: el usuario **ve** la página antes de que el JavaScript cargue.
Después React ejecuta `hydrateRoot`: recorre ese HTML, lo compara con lo que él mismo generaría y le conecta los eventos
(`onClick`, estado). Desde ese momento la página es **interactiva**.

- Si el HTML del servidor y el del cliente no coinciden, ocurre un **error de hidratación**. Por eso la hora de
  `EtiquetaRender` se calcula solo en Server Components, y el modo oscuro se aplica con un script antes de pintar
  (`suppressHydrationWarning` en `<html>`).
- **Server Components** (por defecto en el App Router) no envían JavaScript y **no se hidratan**. Solo se hidratan los
  componentes marcados con `"use client"` (botones, formularios, tablas interactivas).
- En una aplicación exclusivamente CSR, el navegador crea el contenido desde JavaScript. En Next.js,
  `"use client"` marca un componente interactivo, pero no desactiva por sí solo el prerenderizado:
  también puede recibir HTML inicial del servidor e hidratarse. En `/admin`, las consultas de las tablas
  se ejecutan en el navegador con TanStack Query; eso es lo que se demuestra como CSR.

**Prefetch + HydrationBoundary** (`/estudiante/notas`): el servidor ejecuta la consulta, `dehydrate()` mete el resultado
en el HTML y `<HydrationBoundary>` lo carga en la caché del navegador con la **misma queryKey**
(`["notas", "estudiante", id, periodo]`). El cliente no vuelve a pedir los datos al hidratar.

## 3. Estado: dónde vive cada cosa

| Tipo | Herramienta | Ejemplo en el proyecto |
| --- | --- | --- |
| Local | `useState` | Pestaña activa del panel admin, texto de búsqueda |
| Global del cliente | **Zustand** (`src/stores/ui-store.ts`) | Tema, periodo seleccionado, sidebar |
| Del servidor | **TanStack Query** | Usuarios, materias, notas, notificaciones |
| De formulario | React Hook Form / Formik | Registro de notas, asistencia |

- **El periodo de Zustand forma parte del `queryKey`**: al cambiar el periodo en la cabecera, TanStack Query pide los
  datos del nuevo periodo (y guarda los del anterior en caché).
- **Nunca** se copian datos del servidor en Zustand.
- `useMutation` + `invalidateQueries`: al crear, editar o eliminar, las tablas afectadas se vuelven a pedir solas.
- `useDebounce` (300 ms): la búsqueda no hace una petición por cada tecla.
- `placeholderData: keepPreviousData`: al cambiar de página se mantiene la anterior visible mientras llega la nueva.

## 4. App Router vs Pages Router

Este proyecto usa **App Router** (`src/app/`). El equivalente en Pages Router sería:

| Estrategia | App Router (usado) | Pages Router (equivalente) |
| --- | --- | --- |
| SSG | Server Component sin datos dinámicos + `generateStaticParams` | `getStaticProps` + `getStaticPaths` |
| ISR | `export const revalidate = 60` + `revalidateTag` | `getStaticProps` con `revalidate: 60` + `res.revalidate()` |
| SSR | Leer `cookies()`/`auth()` o `dynamic = "force-dynamic"` | `getServerSideProps` |
| CSR | `"use client"` + TanStack Query | Componente normal + `useEffect`/TanStack Query |
| Layouts | `layout.tsx` anidados (`(app)/layout.tsx`) | `_app.tsx` y layouts manuales |

```tsx
// Pages Router (solo explicativo): SSR equivalente a /estudiante/notas
export async function getServerSideProps(ctx) {
  const sesion = await getSession(ctx);
  return { props: { notas: await notasDeEstudiante(sesion.user.id, "2026-2") } };
}
```

## 5. Jamstack (`jamstack/`)

Mini proyecto independiente con `output: "export"`:

```bash
cd jamstack
npm install
API_URL=http://localhost:3000 npm run build   # Windows PowerShell: $env:API_URL="http://localhost:3000"; npm run build
npm run preview                               # sirve out/ en http://localhost:3002
```

- **Markup pregenerado:** la carpeta `out/` contiene HTML listo para cualquier CDN.
- **APIs:** los datos vienen de `/api/public/materias` del sistema principal (otro servidor).
- **JavaScript:** `Disponibilidad` vuelve a consultar la API desde el navegador.
- **Distribución desacoplada:** el sitio no necesita servidor propio; se puede publicar en Netlify o GitHub Pages.

## 6. Preguntas probables en la defensa

- **¿Por qué `/admin` es CSR?** Muy interactivo, detrás de login, sin SEO; el servidor no necesita generar el HTML.
- **¿Por qué las notas no usan ISR?** Son privadas y deben ser exactas; una versión cacheada podría mostrar datos viejos o de
  otra persona. Por eso SSR con `force-dynamic` y `Cache-Control: no-store`.
- **¿Qué es stale-while-revalidate?** Se entrega la versión guardada al instante y se regenera en segundo plano.
- **¿Qué hace `generateStaticParams`?** Lista en el build qué slugs pre-renderizar; con `dynamicParams = false`, otro slug da
  404.
- **¿Qué es la hidratación?** Convertir el HTML del servidor en una página interactiva conectándole los eventos de React.
