/**
 * GraphQL endpoint – Owner: Sarith Chamorro
 * POST /api/graphql   (in development, GET opens GraphiQL to try queries in the browser)
 */
import { createYoga, type Plugin } from "graphql-yoga";
import { obtenerUsuario } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { respuestaDeError } from "@/lib/errors";
import { schema, type Contexto } from "@/server/graphql/schema";
import { limiteDeProfundidad } from "@/server/graphql/limite-profundidad";

const controlProfundidad: Plugin<Contexto> = {
  onValidate({ addValidationRule }) {
    addValidationRule(limiteDeProfundidad(5));
  },
};

const yoga = createYoga<object, Contexto>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  graphiql: process.env.NODE_ENV !== "production",
  // The session is read from the cookie on every request.
  context: async () => ({ usuario: await obtenerUsuario() }),
  plugins: [controlProfundidad],
});

async function manejar(req: Request) {
  try {
    verificarOrigen(req); // CSRF: GraphQL accepts POST with cookies
    return await yoga.handleRequest(req, {});
  } catch (error) {
    return respuestaDeError(error);
  }
}

export { manejar as GET, manejar as POST };
