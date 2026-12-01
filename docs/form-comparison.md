# React Hook Form and Formik comparison

**Owner:** Milisen Narváez. **Demo:** `/demo/formik`, `src/app/(app)/demo/formik/`.

The demo presents the same profile fields (name, email, phone and semester) with RHF/Zod and Formik/Yup. Both validate in the browser and submit to a Server Action that validates again. Visible render counters help explain behavior; React DevTools Profiler provides the formal measurement.

## Measurement procedure

1. Open `/demo/formik` with the same browser and build configuration for both forms.
2. Start a Profiler recording and type `Juan Pérez` (10 characters) into each name field separately.
3. Stop recording and record render counts. Repeat for invalid submission.
4. Record component lines and the bundle contribution under the same build settings. State the counting and bundle measurement method.

**Pending: Milisen must record the measured results.** Predictions are not measurements, and development Strict Mode can affect render counts.

| Measurement | Formik | React Hook Form |
| --- | --- | --- |
| Renders while typing 10 characters | Pending | Pending |
| Renders on invalid submission | Pending | Pending |
| Component source lines | Pending | Pending |
| Bundle contribution, with units/method | Pending | Pending |
| Browser, build mode and date | Pending | Pending |

## Technical comparison

| Criterion | React Hook Form | Formik |
| --- | --- | --- |
| Input model | Uses DOM refs for registered uncontrolled inputs | Uses React-managed values in this demo |
| Rendering | Subscriptions can isolate updates to affected consumers | Form state updates can rerender subscribed components |
| Validation | `zodResolver`; shared server Zod schema | Yup `validationSchema`; server revalidation remains required |
| TypeScript | Zod schema inference | Explicit form types or schema inference |
| API | `useForm`, `register`, `useFieldArray` | `Formik`, `Field`, `ErrorMessage`, `FieldArray` |
| Dynamic lists | Attendance uses `useFieldArray` | `FieldArray` is available |

The core grade and attendance forms use RHF with Zod because the schemas can be shared with the API and large attendance forms benefit from targeted subscriptions. Formik remains an isolated comparison. Actual performance and bundle conclusions must follow the pending measurements.
