/**
 * Centralized error handling – Owner: Kevin Tenorio (MON-06, RF-10, OWASP A10)
 *
 * Rule: the client receives a generic message and an accurate HTTP status code;
 * technical details (stack traces, SQL, paths) are only written to server logs.
 */
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

/** Error with a message that IS safe to expose to the user. */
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
  tooManyRequests: () => new HttpError(429, "Too many requests. Please try again later."),
};

/** Converts any error into a safe JSON response. */
export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.publicMessage }, { status: error.status });
  }
  if (error instanceof ZodError) {
    // Validation errors: return field paths and messages (not internal data).
    const fields = error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return Response.json({ error: "Invalid input.", fields }, { status: 400 });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return Response.json({ error: "The record already exists." }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "Resource not found." }, { status: 404 });
    if (error.code === "P2003") {
      return Response.json({ error: "The record is referenced by other data." }, { status: 409 });
    }
  }
  if (error instanceof SyntaxError) {
    return Response.json({ error: "Request body is not valid JSON." }, { status: 400 });
  }
  // Unexpected error: log full details on the server and return a generic response.
  const id = crypto.randomUUID();
  console.error(`[error ${id}]`, error);
  return Response.json({ error: "Internal server error.", id }, { status: 500 });
}

/** Wraps a route handler so all errors go through errorResponse. */
export function withErrorHandling<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
