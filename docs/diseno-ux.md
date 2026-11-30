# Diseño UI/UX y sistema de diseño

**Responsable:** Milisen Narváez

## 1. Las 8 tendencias de la Unidad 5 en el proyecto

| Tendencia | Dónde se ve |
| --- | --- |
| Responsive y adaptativo | `Table` cambia de tarjetas (móvil) a tabla (tablet/escritorio); grids `md:grid-cols-*` |
| Mobile-first | Clases sin prefijo = móvil; `md:` y `lg:` agregan. Navegación inferior en móvil, lateral en escritorio |
| Minimalismo funcional | Máximo dos acciones principales por pantalla, jerarquía con tamaño y peso de fuente |
| Modo oscuro | Botón ☾/☀ → `useUI` (Zustand + `persist`) → clase `.dark` en `<html>`; persiste al recargar |
| Microinteracciones | Esqueletos de carga, spinner en botones, toasts de confirmación, animación `aparecer`, `active:scale` |
| Accesibilidad e inclusión | Ver sección 3 |
| Sistema de diseño | Tokens en `globals.css` + componentes en `src/components/ui` |
| Interfaz asistida por IA | `/demo/ia`: comentario de rendimiento con Gemini y respaldo por reglas, limitaciones documentadas |

PWA queda excluido, como indica la tarea.

## 2. Sistema de diseño

**Tokens** (`src/app/globals.css`, bloque `@theme` de Tailwind v4): se declaran una vez y se convierten en clases.

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-brand-700` | `#114068` | Color institucional (contraste 10.7:1) |
| `--color-text` | `#1e2b37` | Texto principal (14.4:1) |
| `--color-muted` | `#52606d` | Texto secundario (6.4:1) |
| `--color-danger` / `success` / `warning` | rojo / verde / ámbar | Estados (todos ≥ 4.5:1) |
| `--radius-card` / `--radius-control` | 0.75rem / 0.5rem | Bordes |
| `--spacing-touch` | 2.75rem (44 px) | Altura mínima de controles táctiles |

**Componentes** (`src/components/ui`): `Button`, `Input`, `Select`, `Card`, `Indicador`, `Table`, `Paginacion`, `Alert`,
`Badge`, `Skeleton`, `Modal`, `Toast`, `BotonTema`, `Navegacion`. Toda la app los reutiliza: si cambia un token, cambia
en todas las pantallas de estudiantes, docentes y administradores.

## 3. Accesibilidad (WCAG 2.2 AA)

| Requisito | Implementación |
| --- | --- |
| Contraste ≥ 4.5:1 | Tokens verificados; en oscuro se usan tonos claros sobre `slate-900/950` |
| Etiquetas | Todo input tiene `<label htmlFor>`; los obligatorios muestran `*` |
| Errores anunciados | `aria-invalid`, `aria-describedby` y `role="alert"` |
| Teclado | Foco visible (`:focus-visible`), enlace "Saltar al contenido", `<dialog>` nativo atrapa el foco |
| Estado no solo por color | Alertas con icono y texto; página actual con `aria-current="page"` |
| Objetivos táctiles | Mínimo 44 px (WCAG 2.2 pide 24 × 24 px) |
| Movimiento reducido | `prefers-reduced-motion` desactiva animaciones |
| Lectores de pantalla | `caption` en tablas, `sr-only`, regiones `aria-live` para toasts |

**Pruebas:** Lighthouse (Accesibilidad), extensión axe DevTools, navegación solo con teclado (Tab, Shift+Tab, Enter, Esc)
y NVDA o VoiceOver.

## 4. Preguntas probables en la defensa

- **¿Qué es mobile-first?** Diseñar primero la pantalla pequeña y agregar mejoras con `min-width` (`md:`, `lg:`).
- **¿Cómo persiste el modo oscuro?** Zustand con `persist` guarda `tema` en localStorage; un script pequeño lo aplica antes
  de pintar para evitar el destello.
- **¿Por qué tokens?** Una sola fuente de verdad: cambiar `--color-brand-700` cambia toda la app.
- **¿Por qué Chakra y MUI solo en demos?** Imponen su propio modelo y estilos en tiempo de ejecución; el núcleo usa
  Tailwind y componentes propios accesibles.
