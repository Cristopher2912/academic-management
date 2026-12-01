/**
 * POST /api/graphql handles queries and mutations.
 * In development, GET opens GraphiQL in the browser.
 */
import { createYoga, type Plugin } from "graphql-yoga";
import { getSessionUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { errorResponse } from "@/lib/errors";
import { schema, type AppContext } from "@/server/graphql/schema";
import { depthLimit } from "@/server/graphql/depth-limit";

const depthLimitPlugin: Plugin<AppContext> = {
  onValidate({ addValidationRule }) {
    addValidationRule(depthLimit(5));
  },
};

const yoga = createYoga<object, AppContext>({
  schema,
  graphqlEndpoint: "/api/graphql",
  fetchAPI: { Response },
  graphiql: process.env.NODE_ENV !== "production",
  // Read the session cookie on every request.
  context: async () => ({ user: await getSessionUser() }),
  plugins: [depthLimitPlugin],
});

async function manejar(req: Request) {
  try {
    verifyOrigin(req); // CSRF: GraphQL accepts POST requests with cookies
    return await yoga.handleRequest(req, {});
  } catch (error) {
    return errorResponse(error);
  }
}

export { manejar as GET, manejar as POST };
