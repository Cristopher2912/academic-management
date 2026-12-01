/**
 * Regla de validación: limita la profundidad de las consultas GraphQL.
 * Evita consultas anidadas enormes que saturen el servidor (OWASP A06, denegación de servicio).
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
        contexto.reportError(new GraphQLError(`La consulta es demasiado profunda (${p}). Máximo permitido: ${maximo}.`));
      }
    },
  });
}
