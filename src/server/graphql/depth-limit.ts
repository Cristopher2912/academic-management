/**
 * GraphQL query depth validation.
 * Rejects deeply nested requests that could exhaust server resources (OWASP A06).
 */
import { GraphQLError, Kind, type ASTNode, type ValidationRule } from "graphql";

function depth(node: ASTNode, current = 0): number {
  if (!("selectionSet" in node) || !node.selectionSet) return current;
  return Math.max(
    ...node.selectionSet.selections.map((s) => (s.kind === Kind.FIELD ? depth(s, current + 1) : depth(s, current))),
  );
}

export function depthLimit(maximum: number): ValidationRule {
  return (context) => ({
    OperationDefinition(node) {
      const p = depth(node);
      if (p > maximum) {
        context.reportError(new GraphQLError(`The query is too deep (${p}). Maximum allowed: ${maximum}.`));
      }
    },
  });
}
