/**
 * Central error handling — Kevin Tenorio (MON-06, RF-10, OWASP A10).
 * Clients receive safe messages and appropriate HTTP status codes.
 * Technical details such as stacks, SQL, and paths remain in server logs.
 */
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

/** An error with a message that is safe to show to the user. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly publicMessage: string,
  ) {
    super(publicMessage);
    this.name = "HttpError";
  }
}

export const errors = {
  unauthenticated: () => new HttpError(401, "You must sign in."),
  forbidden: () => new HttpError(403, "You do not have permission to perform this action."),
  notFound: (resource = "Resource") => new HttpError(404, `${resource} not found.`),
  conflict: (message = "The record already exists.") => new HttpError(409, message),
  tooManyRequests: () => new HttpError(429, "Too many requests. Try again later."),
};

/** Convert any error into a safe JSON response. */
export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.publicMessage }, { status: error.status });
  }
  if (error instanceof ZodError) {
    // Validation errors return public fields and messages without exposing internal data.
    const fields = error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return Response.json({ error: "Invalid data.", fields }, { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return Response.json({ error: "The record already exists." }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "Resource not found." }, { status: 404 });
    if (error.code === "P2003") {
      return Response.json({ error: "The record is related to other data." }, { status: 409 });
    }
  }
  if (error instanceof SyntaxError) {
    return Response.json({ error: "The request body is not valid JSON." }, { status: 400 });
  }
  // Log unexpected errors fully on the server and return a generic response.
  const id = crypto.randomUUID();
  console.error(`[error ${id}]`, error);
  return Response.json({ error: "Internal server error.", id }, { status: 500 });
}

/** Wrap a route handler so every error passes through errorResponse. */
export function withErrorHandling<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
