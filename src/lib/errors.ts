/**
 * Manejo central de errores – Responsable: Kevin Tenorio (MON-06, RF-10, OWASP A10)
 *
 * Regla: el cliente recibe un mensaje genérico y un código HTTP correcto;
 * los detalles técnicos (stack, SQL, rutas) solo se escriben en el log del servidor.
 */
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

/** Error con un mensaje que SÍ es seguro mostrar al usuario. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly mensajePublico: string,
  ) {
    super(mensajePublico);
    this.name = "HttpError";
  }
}

export const errores = {
  noAutenticado: () => new HttpError(401, "Debes iniciar sesión."),
  prohibido: () => new HttpError(403, "No tienes permiso para realizar esta acción."),
  noEncontrado: (recurso = "Recurso") => new HttpError(404, `${recurso} no encontrado.`),
  conflicto: (mensaje = "El registro ya existe.") => new HttpError(409, mensaje),
  demasiadasPeticiones: () => new HttpError(429, "Demasiadas solicitudes. Intenta más tarde."),
};

/** Convierte cualquier error en una respuesta JSON segura. */
export function respuestaDeError(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.mensajePublico }, { status: error.status });
  }
  if (error instanceof ZodError) {
    // Errores de validación: se devuelven los campos y mensajes (no son datos internos).
    const campos = error.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message }));
    return Response.json({ error: "Datos inválidos.", campos }, { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return Response.json({ error: "El registro ya existe." }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "Recurso no encontrado." }, { status: 404 });
    if (error.code === "P2003") {
      return Response.json({ error: "El registro está relacionado con otros datos." }, { status: 409 });
    }
  }
  if (error instanceof SyntaxError) {
    return Response.json({ error: "El cuerpo de la petición no es JSON válido." }, { status: 400 });
  }
  // Error inesperado: se registra completo en el servidor y se responde genérico.
  const id = crypto.randomUUID();
  console.error(`[error ${id}]`, error);
  return Response.json({ error: "Error interno del servidor.", id }, { status: 500 });
}

/** Envuelve un route handler para que todo error pase por respuestaDeError. */
export function conManejoDeErrores<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return respuestaDeError(error);
    }
  };
}
