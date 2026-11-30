# Guía de defensa de Cristopher

## Qué hice

Mi responsabilidad es la base del proyecto y el frontend del paquete 6. Preparé la
configuración de Next.js, TypeScript, Tailwind y ESLint, y organicé las pantallas de
inicio, dashboard, administración y consulta de notas. También incorporé el selector
de periodo, la campana de notificaciones y un módulo Jamstack independiente.

El backend y la base de datos corresponden a Sarith; los componentes visuales y los
formularios, a Milisen; y la autenticación, seguridad y pruebas finales, a Kevin.
Mi frontend consume e integra esas partes.

## Archivos que debo reconocer

| Archivo o carpeta | Para qué sirve |
| --- | --- |
| `package.json` y `package-lock.json` | Dependencias, comandos y versiones exactas instaladas. |
| `src/app/layout.tsx` | Estructura general, idioma español y enlace para saltar al contenido. |
| `src/app/providers.tsx` | Contextos que usan los componentes interactivos; su versión final llega en el paquete 5. |
| `src/app/globals.css` | Estilos y tokens; Milisen aporta el sistema de diseño final. |
| `src/app/(app)/layout.tsx` | Sesión, navegación, periodo y notificaciones del área privada. |
| `src/lib/query/hooks.ts` | Consultas paginadas, búsqueda con espera y mutaciones que invalidan la caché. |
| `src/components/app/admin/` | Pestañas y operaciones del administrador. |
| `src/server/services/dashboard.ts` | Consultas de los indicadores a PostgreSQL mediante Prisma. |
| `src/server/services/notas-estudiante.ts` | Consulta y serialización de las notas que usa la pantalla SSR. |
| `jamstack/` | Mini aplicación con HTML exportado que consume la API pública. |

## Preguntas que debo poder responder

**¿Qué es App Router?** La organización de rutas de Next.js mediante `app/`, con
páginas y layouts anidados. Los grupos `(app)` y `(public)` organizan archivos sin
agregar esos nombres a la URL.

**¿Qué diferencia hay entre SSR, SSG, ISR y CSR?** SSR prepara HTML por petición;
SSG lo prepara al compilar; ISR reutiliza una versión estática y la regenera; CSR
obtiene y actualiza datos desde el navegador. En Next.js, `"use client"` permite
interactividad y no significa, por sí solo, que no exista HTML inicial del servidor.

**¿Qué es la hidratación?** React conecta el comportamiento interactivo del cliente
con el HTML inicial. En las notas también se hidrata la caché de TanStack Query:
el servidor consulta antes y el navegador recibe el resultado con `HydrationBoundary`.
Son dos conceptos relacionados, pero distintos.

**¿TanStack Query y Zustand guardan lo mismo?** TanStack Query administra datos del
servidor, como usuarios y notas. Zustand guarda preferencias de interfaz, como tema
y periodo. Incluir el periodo en la clave de consulta permite pedir los datos correctos
cuando el usuario lo cambia.

**¿Qué pasa después de crear o editar datos?** `useMutation` ejecuta la operación y
`invalidateQueries` marca las consultas afectadas para que se vuelvan a actualizar.

**¿Por qué las notas son dinámicas?** Dependen de la sesión y pertenecen a un
estudiante concreto. No deben compartirse como una página pública cacheada.
Los permisos se verifican también en el servidor.

## Orden de mi demostración

1. Inicio: mostrar la adaptación al tamaño de pantalla y el modo oscuro persistente.
2. Administrador: dashboard, pestañas, búsqueda, filtros y paginación.
3. Estudiante: notas y etiqueta SSR; recargar para observar la hora.
4. Dos sesiones: docente registra una nota y el estudiante recibe el aviso en vivo.
5. Producción: carreras conserva la hora del build; anuncios se actualiza al publicar.
6. Jamstack: mostrar el catálogo exportado y explicar que usa una API separada.

Los pasos de producción del punto 5 se ensayan cuando el grupo integre sus paquetes
y resuelva los errores de tipos registrados en `verificacion-cristopher.md`.
No debo presentar una comprobación pendiente como si ya estuviera aprobada.

## Antes de integrar mi Pull Request

Esperar los paquetes 2 a 5, actualizar la rama desde `main`, repetir las comprobaciones
y pedir revisión a otro integrante. El informe de verificación distingue lo probado
en la copia local de lo disponible realmente en el repositorio compartido.
