// Validación de anuncios institucionales (página ISR /anuncios).
import { z } from "zod";

export const anuncioCrearSchema = z.object({
  titulo: z.string().trim().min(5, "Mínimo 5 caracteres").max(120),
  contenido: z.string().trim().min(10, "Mínimo 10 caracteres").max(2000),
});

export type AnuncioCrear = z.infer<typeof anuncioCrearSchema>;
