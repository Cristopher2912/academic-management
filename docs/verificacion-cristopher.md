# Verificación de los paquetes de Cristopher

## Alcance

El paquete 1 se publica en `main`. El paquete 6 se prepara en `cristopher/renderizado`
y permanece en un Pull Request en borrador hasta integrar los paquetes 2, 3, 4 y 5.
No se incorporó a esta rama código asignado a otros integrantes.

Para comprobar las dependencias antes de que el grupo publique sus aportes se armó
una copia local independiente con los paquetes originales 1 a 6 y PostgreSQL temporal.
Las comprobaciones de integración que siguen corresponden a esa copia, no a `main`.
No se modificaron los archivos originales de los compañeros para conseguir estos resultados.

## Resultados comprobados

| Comprobación | Resultado |
| --- | --- |
| Paquete 1: `npm run lint` | Correcto |
| Paquete 1: `npm run typecheck` | Correcto |
| Paquete 1: `npm run build` | Correcto |
| Página inicial del paquete 1 en producción | HTTP 200 y contenido esperado |
| ESLint sobre los 23 archivos TS/TSX del paquete 6, sin Jamstack | Correcto |
| Inicio, carreras, anuncios y API pública en la copia integrada | HTTP 200 |
| Acceso a `/admin` sin sesión | Redirección a `/login` |
| Sesiones de administrador, docente y estudiante | Correcto con cuentas de prueba |
| Dashboard y panel de administrador | HTTP 200 y contenido esperado |
| Notas del estudiante | HTTP 200, contenido SSR presente |
| Consulta de usuarios como estudiante | HTTP 403 |
| Listado, búsqueda por Juan, filtro de estudiantes y paginación | Respuestas correctas de la API usada por el panel |
| Registro de nota por docente | HTTP 201 |
| Notificación WebSocket al estudiante al registrar esa nota | Recibida |
| Inicio en vista móvil | Revisado en navegador |
| Modo oscuro | Cambio visible y persistente después de recargar |
| Jamstack: instalación, tipos, build y exportación estática | Correcto, consumiendo la API real de la copia local |
| Jamstack: HTML exportado y recursos `_next` | Presentes, con el catálogo de materias |

Las comprobaciones HTTP de las pantallas privadas y de sus servicios no sustituyen
una prueba completa de todos los clics y formularios en el navegador.

## Incidencias del conjunto original

Al instalar las versiones resueltas por el lockfile y compilar la copia con los paquetes
1 a 6, aparecen errores en archivos de apoyo:

| Responsable según el reparto | Archivo | Incidencia observada |
| --- | --- | --- |
| Milisen | `src/app/(app)/demo/formik/Comparacion.tsx` | ESLint `react-hooks/refs`: lectura y modificación de `ref.current` durante el render del contador. |
| Milisen | `src/app/(app)/demo/mui/DemoMui.tsx` | Props de estilos de `Stack`, `Typography` y `Box` rechazadas por los tipos de la versión instalada de MUI. |
| Sarith | `src/app/api/graphql/route.ts` | Tipos de contexto de Yoga incompatibles y parámetro `addValidationRule` sin tipo inferido. |
| Kevin | `src/auth.config.ts` | `token.id` y `token.rol` no se pueden asignar con los tipos inferidos actuales. |

La compilación de producción del conjunto no terminó correctamente por esos errores.
No se desactivaron la comprobación de tipos ni las reglas de lint para ocultarlos.

## Pendiente para cerrar el paquete 6

1. Integrar en `main` los paquetes 2 a 5, cada uno con su autor y revisión.
2. Resolver las incidencias de integración y actualizar esta rama desde `main`.
3. Repetir lint, tipos y build sobre el conjunto real publicado.
4. Demostrar SSG e ISR en producción: hora fija de carreras y actualización de anuncios
   tras publicar uno como administrador. Estas dos pruebas quedan pendientes.
5. Completar la revisión de todas las interacciones del panel en móvil y escritorio,
   incluido el cambio de periodo y la campana en el navegador.
6. Solicitar revisión a otro integrante antes de integrar el Pull Request.

Los secretos de prueba se guardaron únicamente en archivos `.env` locales excluidos de Git.
