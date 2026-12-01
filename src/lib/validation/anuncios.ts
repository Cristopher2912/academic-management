// Institutional announcement validation (ISR page /anuncios).
import { z } from "zod";

export const anuncioCrearSchema = z.object({
  titulo: z.string().trim().min(5, "At least 5 characters").max(120),
  contenido: z.string().trim().min(10, "At least 10 characters").max(2000),
});

export type AnuncioCrear = z.infer<typeof anuncioCrearSchema>;
