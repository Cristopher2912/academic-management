"use client";
/** Formik and React Hook Form comparison — Milisen Narváez. Both forms show committed render counts; controlled Formik inputs render on each keystroke. */
import { useEffect, useRef } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Card, CardTitle } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { profileYup, profileZod, type Profile } from "./schemas";
import { validateProfileOnServer } from "./actions";

const empty: Profile = { name: "", email: "", phone: "", semester: 7 };
const fieldClassName =
  "min-h-touch w-full rounded-control border border-border bg-surface px-3 dark:border-slate-700 dark:bg-slate-900";

function RenderCounter({ name }: { name: string }) {
  const renders = useRef(0);
  const counter = useRef<HTMLSpanElement>(null);
  // Count committed updates without changing refs during render.
  // Avoid extra renders caused by updating counter state.
  useEffect(() => {
    renders.current += 1;
    if (counter.current) counter.current.textContent = String(renders.current);
  });
  return (
    <p className="rounded-control bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-900 dark:bg-slate-800 dark:text-brand-100" aria-live="off">
      Committed renders for {name}: <span ref={counter} data-testid={`renders-${name}`}>0</span>
    </p>
  );
}

function FormikProfileForm() {
  const toast = useToast();
  return (
    <Formik
      initialValues={empty}
      validationSchema={profileYup}
      onSubmit={async (values, { setSubmitting }) => {
        const r = await validateProfileOnServer(values);
        toast(r.message, r.ok ? "success" : "error");
        setSubmitting(false);
      }}
    >
      {({ isSubmitting }) => (
        <Form noValidate className="flex flex-col gap-3">
          <RenderCounter name="Formik" />
          {(["name", "email", "phone", "semester"] as const).map((field) => (
            <div key={field} className="flex flex-col gap-1">
              <label htmlFor={`fk-${field}`} className="text-sm font-medium capitalize">{field}</label>
              <Field id={`fk-${field}`} name={field} type={field === "semester" ? "number" : "text"} className={fieldClassName} />
              <ErrorMessage name={field}>{(m) => <p role="alert" className="text-sm text-danger">{m}</p>}</ErrorMessage>
            </div>
          ))}
          <Button type="submit" loading={isSubmitting}>Submit with Formik</Button>
        </Form>
      )}
    </Formik>
  );
}

function RHFProfileForm() {
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(profileZod),
    defaultValues: empty,
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(async (values) => {
        const r = await validateProfileOnServer(values);
        toast(r.message, r.ok ? "success" : "error");
      })}
    >
      <RenderCounter name="RHF" />
      <Input label="Name" error={errors.name?.message} {...register("name")} />
      <Input label="Email" error={errors.email?.message} {...register("email")} />
      <Input label="Phone" error={errors.phone?.message} {...register("phone")} />
      <Input label="Semester" type="number" error={errors.semester?.message} {...register("semester")} />
      <Button type="submit" loading={isSubmitting}>Submit with React Hook Form</Button>
    </form>
  );
}

export function FormComparison() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="flex flex-col gap-3">
        <CardTitle>Formik + Yup</CardTitle>
        <FormikProfileForm />
      </Card>
      <Card className="flex flex-col gap-3">
        <CardTitle>React Hook Form + Zod</CardTitle>
        <RHFProfileForm />
      </Card>
    </div>
  );
}
