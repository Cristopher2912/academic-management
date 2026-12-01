// Validate the same profile form with Yup (Formik) and Zod (React Hook Form).
import * as Yup from "yup";
import { z } from "zod";

export const profileYup = Yup.object({
  name: Yup.string().trim().min(3, "At least 3 characters").required("Required"),
  email: Yup.string().email("Invalid email").required("Required"),
  phone: Yup.string().matches(/^09\d{8}$/, "Ecuadorian mobile number: 09XXXXXXXX").required("Required"),
  semester: Yup.number().typeError("Enter a number").min(1, "Minimum 1").max(10, "Maximum 10").required("Required"),
});

export const profileZod = z.object({
  name: z.string().trim().min(3, "At least 3 characters"),
  email: z.string().email("Invalid email"),
  phone: z.string().regex(/^09\d{8}$/, "Ecuadorian mobile number: 09XXXXXXXX"),
  semester: z.coerce.number({ message: "Enter a number" }).min(1, "Minimum 1").max(10, "Maximum 10"),
});

export type Profile = { name: string; email: string; phone: string; semester: number };
