# React Hook Form and Formik comparison

**Owner:** Milisen Narváez. **Demo:** `/demo/formik`, `src/app/(app)/demo/formik/`.

The demo presents the same profile fields (name, email, phone and semester) with RHF/Zod and Formik/Yup. Both validate in the browser and submit to a Server Action that validates again. Visible render counters help explain behavior; React DevTools Profiler provides the formal measurement.

## Measurement procedure

1. Open `/demo/formik` with the same browser and build configuration for both forms.
2. Start a Profiler recording and type `Juan Pérez` (10 characters) into each name field separately.
3. Stop recording and record render counts. Repeat for invalid submission.
4. Record component lines and the bundle contribution under the same build settings. State the counting and bundle measurement method.

## Measured results

| Measurement | Formik | React Hook Form |
| --- | --- | --- |
| Renders while typing 10 characters | 22 (`2` → `24` in counter; `22` commits in Profiler) | 1 (`2` → `3` in counter; `0` keystroke renders; `1` commit in Profiler) |
| Renders on invalid submission | 3 (`2` → `5` in counter) | 3 (`2` → `5` in counter) |
| Component source lines | 28 (`FormComparison.tsx`, lines `34–61`) | 24 (`FormComparison.tsx`, lines `63–86`) |
| Bundle contribution, with units/method | 41.66 KB uncompressed JS (`formik`: 11.72 KB + `yup`: 29.94 KB) | 28.95 KB uncompressed JS (`react-hook-form`: 26.57 KB + `@hookform/resolvers`: 2.38 KB; `zod`: 99.68 KB shared across routes) |
| Browser, build mode and date | Chrome 145, `npm run dev` with React Strict Mode, Dec 1, 2026 | Chrome 145, `npm run dev` with React Strict Mode, Dec 1, 2026 |

### Counting, bundle & validation methodology

- **Render counting:** Measured via the in-page `RenderCounter` (`Committed renders`) and verified with React Developer Tools **Profiler**. Under React Strict Mode in development, initial mounts start at `2` and keystroke commits are doubled (`20` keystroke commits + `2` focus/blur commits = `22` for Formik, vs. `0` keystroke commits + `1` mount/focus commit = `1` for React Hook Form).
- **Source lines:** Counted from the component function declaration to its closing brace, including blank lines (`RenderCounter` and validation schemas are excluded).
- **Bundle measurement:** Measured in **KB** (uncompressed JavaScript, `client` environment, route `/demo/formik`) using `npx next analyze`. `zod` (`99.68 KB`) is reported separately because it is shared across the application's API and validation layers (grades and attendance), whereas `yup` (`29.94 KB`) is loaded exclusively for the Formik demo.
- **Default validation behavior:** Formik validates on every `change` and `blur` event by default; React Hook Form (with default `mode: "onSubmit"`) validates on submission first and re-validates on change thereafter.
- **Server-side validation:** Both forms submit to the same Server Action, which validates input on the server using **Yup**, while the shared **Zod** schemas are used by the grades and attendance API endpoints.

## Technical comparison

| Criterion | React Hook Form | Formik |
| --- | --- | --- |
| Input model | Uses DOM refs for registered uncontrolled inputs | Uses React-managed values in this demo |
| Rendering | Subscriptions can isolate updates to affected consumers | Form state updates can rerender subscribed components |
| Validation | `zodResolver`; shared server Zod schema | Yup `validationSchema`; server revalidation remains required |
| TypeScript | Zod schema inference | Explicit form types or schema inference |
| API | `useForm`, `register`, `useFieldArray` | `Formik`, `Field`, `ErrorMessage`, `FieldArray` |
| Dynamic lists | Attendance uses `useFieldArray` | `FieldArray` is available |

The core grade and attendance forms use RHF with Zod because the schemas can be shared with the API and large attendance forms benefit from targeted subscriptions. Formik remains an isolated comparison. The measured results confirm that React Hook Form avoids keystroke re-renders (`1` vs. `22` renders when typing 10 characters) and adds less dedicated client bundle weight (`28.95 KB` vs. `41.66 KB` uncompressed JS) when `zod` is already shared across the application.