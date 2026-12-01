"use server";
// La validación se repite en el servidor (MON-01): el navegador nunca es la única barrera.
import { perfilYup, type Perfil } from "./esquemas";

export async function validarPerfilEnServidor(datos: Perfil) {
  try {
    const limpio = await perfilYup.validate(datos, { abortEarly: false, stripUnknown: true });
    return { ok: true as const, mensaje: `Datos válidos en el servidor para ${limpio.nombre}.` };
  } catch {
    return { ok: false as const, mensaje: "El servidor rechazó los datos." };
  }
}
