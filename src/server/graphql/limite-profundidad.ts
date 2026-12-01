/**
 * Validation rule: limits the depth of GraphQL queries.
 * Prevents huge nested queries from overloading the server (OWASP A06, denial of service).
 */
import { GraphQLError, Kind, type ASTNode, type ValidationRule } from "graphql";

function profundidad(nodo: ASTNode, actual = 0): number {
  if (!("selectionSet" in nodo) || !nodo.selectionSet) return actual;
  return Math.max(
    ...nodo.selectionSet.selections.map((s) => (s.kind === Kind.FIELD ? profundidad(s, actual + 1) : profundidad(s, actual))),
  );
}

export function limiteDeProfundidad(maximo: number): ValidationRule {
  return (contexto) => ({
    OperationDefinition(nodo) {
      const p = profundidad(nodo);
      if (p > maximo) {
        contexto.reportError(new GraphQLError(`The query is too deep (${p}). Maximum allowed: ${maximo}.`));
      }
    },
  });
}
