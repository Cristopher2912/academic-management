# Verificación de la entrega de Cristopher

## Estado

La entrega técnica de los paquetes 1 y 6 está integrada y verificada en la rama
`cristopher/renderizado`. La rama incluye las dependencias originales del ZIP y
las correcciones necesarias para que la aplicación completa se pueda ejecutar.
La aprobación de un compañero y la defensa individual corresponden al grupo.

## Procedencia e integración

- Los dos commits iniciales del paquete 1 están en `main`.
- Se conservan los seis commits previstos del paquete 6.
- Los paquetes originales 2 a 5 se incorporaron en un commit de soporte separado,
  con las responsabilidades de sus autores documentadas en los archivos.
- Las correcciones de integración se registran como cambios de Cristopher;
  no se crearon commits con identidades de Sarith, Milisen o Kevin.
- Se incorporaron las pruebas originales y la corrección inicial de login del
  paquete 7, y se añadieron regresiones específicas de esta entrega.

## Comprobaciones aprobadas

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores |
| `npm run typecheck` | Sin errores |
| Compilación de producción de Next.js | Correcta, sin omitir errores de tipos |
| `npm test` | 28 pruebas unitarias aprobadas |
| Suite completa de Playwright en producción | 28 pruebas aprobadas |
| Migración inicial sobre PostgreSQL vacío | Aplicada correctamente |
| Seed sobre la base creada mediante migración | 24 usuarios, 6 materias, 80 matrículas, 160 notas y 640 asistencias |
| Jamstack con API local real | Build, tipos y exportación estática correctos |

La ejecución completa de navegador quedó registrada en
[evidencias/pruebas-e2e.txt](evidencias/pruebas-e2e.txt).

## Flujos comprobados en navegador

- Inicio y cierre de sesión; formularios con errores accesibles.
- Dashboard, registro de nota y confirmación al docente.
- Panel CSR: búsqueda, filtros, paginación, creación, desactivación y eliminación de usuario.
- Cambio de periodo, incluida la regresión al cambiar desde la segunda página.
- Campana WebSocket, recepción de nota y marcado como leído.
- Marcado de más de 20 avisos sin modificar los de otro usuario.
- Pestañas con flechas y traslado correcto del foco; títulos únicos de los diálogos.
- Vista móvil con tarjetas y modo oscuro persistente.
- Permisos 403, validación del servidor, JSON mal formado, búsqueda con payload de inyección,
  firma de webhook, cabeceras y cookies de sesión.
- Bloqueo por contraseñas incorrectas tanto desde la interfaz como desde el callback de Auth.js.

## Renderizado y demostración

- **SSG:** `/carreras` conserva su hora al recargar. El manifiesto de producción
  registra `initialRevalidateSeconds: false` y el build genera los slugs de carreras.
- **ISR:** `/anuncios` usa revalidación de 60 segundos. Publicar un anuncio como
  administrador actualiza la página pública sin volver a compilar.
- **SSR:** la etiqueta de `/estudiante/notas` cambia entre peticiones autenticadas.
- **CSR:** los flujos del administrador consultan la API y actualizan las tablas.
- **Jamstack:** se exporta el catálogo con datos de `/api/public/materias` a `jamstack/out/`.

## Correcciones verificadas

1. Estilos de MUI trasladados a `sx`, compatibles con sus tipos instalados.
2. Contexto y plugin de GraphQL Yoga tipados explícitamente.
3. Claims del JWT comprobados antes de exponer id y rol en la sesión.
4. Contador de la demo Formik actualizado después del render.
5. Diálogos con `useId` y pestañas que trasladan el foco con las flechas.
6. Campana con operación autenticada para marcar todas las pendientes propias.
7. Paginación reiniciada al cambiar el periodo académico.
8. Límite de login aplicado en `authorize`, también al callback HTTP; no cuenta accesos correctos.
9. E2E inicia producción nueva y toma el origen de `E2E_BASE_URL` o `AUTH_URL`.

La segunda revisión de código no encontró regresiones importantes en estas correcciones.
Las pruebas se ejecutaron sobre PostgreSQL local y datos de demostración; esto no constituye
una auditoría exhaustiva de seguridad ni una comprobación de infraestructura remota.

## Capturas

- [Panel móvil en modo oscuro](evidencias/admin-movil-oscuro.png)
- [Panel de escritorio](evidencias/admin-escritorio.png)

## Reproducción

Seguir el README para instalar con `npm ci`, completar `.env`, aplicar
`npx prisma migrate deploy`, cargar el seed e iniciar WebSocket.
`npm run test:e2e` compila e inicia una instancia de producción nueva: su puerto
ha de estar libre. La suite modifica únicamente la base de pruebas configurada.

La copia local de demostración utiliza el puerto 3200, PostgreSQL en el 55439 y
WebSocket en el 8082 para evitar conflictos con otros proyectos. Las credenciales
locales permanecen exclusivamente en `.env`, excluido de Git.
