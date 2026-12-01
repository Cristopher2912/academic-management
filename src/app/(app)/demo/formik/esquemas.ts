// El mismo formulario de perfil validado con Yup (Formik) y con Zod (React Hook Form).
import * as Yup from "yup";
import { z } from "zod";

export const perfilYup = Yup.object({
  nombre: Yup.string().trim().min(3, "Mínimo 3 caracteres").required("Obligatorio"),
  email: Yup.string().email("Correo inválido").required("Obligatorio"),
  telefono: Yup.string().matches(/^09\d{8}$/, "Celular ecuatoriano: 09XXXXXXXX").required("Obligatorio"),
  semestre: Yup.number().typeError("Ingresa un número").min(1, "Mínimo 1").max(10, "Máximo 10").required("Obligatorio"),
});

export const perfilZod = z.object({
  nombre: z.string().trim().min(3, "Mínimo 3 caracteres"),
  email: z.string().email("Correo inválido"),
  telefono: z.string().regex(/^09\d{8}$/, "Celular ecuatoriano: 09XXXXXXXX"),
  semestre: z.coerce.number({ message: "Ingresa un número" }).min(1, "Mínimo 1").max(10, "Máximo 10"),
});

export type Perfil = { nombre: string; email: string; telefono: string; semestre: number };
