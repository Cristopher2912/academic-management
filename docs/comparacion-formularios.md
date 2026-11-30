# Comparación práctica: React Hook Form vs Formik

**Responsable:** Milisen Narváez · **Demo:** `/demo/formik` (`src/app/(app)/demo/formik/`)

Se construyó el **mismo formulario de perfil** (nombre, email, teléfono, semestre) con las dos librerías, uno al lado del
otro. Cada formulario muestra un **contador de renders**. Los dos validan en el cliente y luego en el servidor con una
Server Action (MON-01).

## Cómo medir (para la demo en vivo)

1. Abrir `/demo/formik`.
2. Escribir "Juan Pérez" (10 caracteres) en el campo *nombre* de cada formulario.
3. Comparar los contadores. Para una medición más formal: React DevTools → Profiler → Record → escribir → Stop.

Llenar esta tabla con lo que midan en sus computadoras:

| Medición | Formik | React Hook Form |
| --- | --- | --- |
| Renders al escribir 10 caracteres | (aprox. 1 por tecla) | (casi 0 hasta enviar) |
| Renders al enviar con errores | | |
| Líneas del componente | | |

## Comparación técnica

| Criterio | React Hook Form | Formik |
| --- | --- | --- |
| Modelo de inputs | **No controlados**: los valores viven en el DOM (`register` usa una ref) | **Controlados**: cada tecla actualiza el estado de React |
| Re-renders | Mínimos; solo cuando cambia algo que se muestra (errores, envío) | Todo el formulario en cada cambio |
| Validación | Resolvers (`zodResolver`); el **mismo esquema Zod** se usa en el servidor | `validationSchema` con Yup |
| Tipos TypeScript | Se infieren del esquema Zod | Hay que declararlos aparte; Yup infiere peor |
| Dependencias | Ninguna en tiempo de ejecución | Varias (lodash, etc.); paquete más grande |
| Estilo de API | Hooks (`useForm`, `register`, `useFieldArray`) | Componentes (`<Formik>`, `<Field>`, `<ErrorMessage>`) |
| Listas dinámicas | `useFieldArray` (usado en la asistencia) | `<FieldArray>` |
| Mantenimiento | Activo, versión 7 | Versión 2.x con poca actividad (modo mantenimiento) |

## Conclusión del grupo

Se eligió **React Hook Form + Zod** para el núcleo del sistema (formularios de notas y de asistencia) porque la hoja de
asistencia tiene muchos campos y RHF evita re-renders, y porque el esquema Zod se comparte con la API. Formik es fácil de
entender, pero se reserva para código existente.
