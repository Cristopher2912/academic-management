"use client";
/**
 * Comparación práctica Formik vs React Hook Form – Milisen Narváez
 * El MISMO formulario hecho con las dos librerías. Cada uno muestra cuántas veces se renderizó:
 * escribe en ambos y compara. Formik (inputs controlados) re-renderiza en cada tecla;
 * React Hook Form (inputs no controlados) casi no re-renderiza.
 */
import { useEffect, useRef } from "react";
import { ErrorMessage, Field, Form, Formik } from "formik";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Card, CardTitulo } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { perfilYup, perfilZod, type Perfil } from "./esquemas";
import { validarPerfilEnServidor } from "./actions";

const vacio: Perfil = { nombre: "", email: "", telefono: "", semestre: 7 };
const claseCampo =
  "min-h-touch w-full rounded-control border border-border bg-surface px-3 dark:border-slate-700 dark:bg-slate-900";

function ContadorRenders({ nombre }: { nombre: string }) {
  const renders = useRef(0);
  const contador = useRef<HTMLSpanElement>(null);
  // Medimos las actualizaciones confirmadas sin mutar refs durante el render
  // ni provocar otra renderización por actualizar un estado del contador.
  useEffect(() => {
    renders.current += 1;
    if (contador.current) contador.current.textContent = String(renders.current);
  });
  return (
    <p className="rounded-control bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-900 dark:bg-slate-800 dark:text-brand-100" aria-live="off">
      Renders confirmados de {nombre}: <span ref={contador} data-testid={`renders-${nombre}`}>0</span>
    </p>
  );
}

function FormularioFormik() {
  const toast = useToast();
  return (
    <Formik
      initialValues={vacio}
      validationSchema={perfilYup}
      onSubmit={async (valores, { setSubmitting }) => {
        const r = await validarPerfilEnServidor(valores);
        toast(r.mensaje, r.ok ? "exito" : "error");
        setSubmitting(false);
      }}
    >
      {({ isSubmitting }) => (
        <Form noValidate className="flex flex-col gap-3">
          <ContadorRenders nombre="Formik" />
          {(["nombre", "email", "telefono", "semestre"] as const).map((campo) => (
            <div key={campo} className="flex flex-col gap-1">
              <label htmlFor={`fk-${campo}`} className="text-sm font-medium capitalize">{campo}</label>
              <Field id={`fk-${campo}`} name={campo} type={campo === "semestre" ? "number" : "text"} className={claseCampo} />
              <ErrorMessage name={campo}>{(m) => <p role="alert" className="text-sm text-danger">{m}</p>}</ErrorMessage>
            </div>
          ))}
          <Button type="submit" cargando={isSubmitting}>Enviar con Formik</Button>
        </Form>
      )}
    </Formik>
  );
}

function FormularioRHF() {
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(perfilZod),
    defaultValues: vacio,
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(async (valores) => {
        const r = await validarPerfilEnServidor(valores);
        toast(r.mensaje, r.ok ? "exito" : "error");
      })}
    >
      <ContadorRenders nombre="RHF" />
      <Input label="Nombre" error={errors.nombre?.message} {...register("nombre")} />
      <Input label="Email" error={errors.email?.message} {...register("email")} />
      <Input label="Teléfono" error={errors.telefono?.message} {...register("telefono")} />
      <Input label="Semestre" type="number" error={errors.semestre?.message} {...register("semestre")} />
      <Button type="submit" cargando={isSubmitting}>Enviar con React Hook Form</Button>
    </form>
  );
}

export function Comparacion() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="flex flex-col gap-3">
        <CardTitulo>Formik + Yup</CardTitulo>
        <FormularioFormik />
      </Card>
      <Card className="flex flex-col gap-3">
        <CardTitulo>React Hook Form + Zod</CardTitulo>
        <FormularioRHF />
      </Card>
    </div>
  );
}
