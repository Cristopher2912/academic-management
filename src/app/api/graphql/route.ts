/**
 * Endpoint GraphQL – Responsable: Sarith Chamorro
 * POST /api/graphql   (en desarrollo, GET abre GraphiQL para probar consultas en el navegador)
 */
import { createYoga } from "graphql-yoga";
import { obtenerUsuario } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { respuestaDeError } from "@/lib/errors";
import { schema, type Contexto } from "@/server/graphql/schema";
import { limiteDeProfundidad } from "@/server/graphql/limite-profundidad";

const yoga = createYoga<Record<string, never>, Contexto>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  graphiql: process.env.NODE_ENV !== "production",
  // La sesión se lee de la cookie en cada petición.
  context: async () => ({ usuario: await obtenerUsuario() }),
  plugins: [
    {
      onValidate({ addValidationRule }) {
        addValidationRule(limiteDeProfundidad(5));
      },
    },
  ],
});

async function manejar(req: Request) {
  try {
    verificarOrigen(req); // CSRF: GraphQL acepta POST con cookies
    return await yoga.handleRequest(req, {});
  } catch (error) {
    return respuestaDeError(error);
  }
}

export { manejar as GET, manejar as POST };
