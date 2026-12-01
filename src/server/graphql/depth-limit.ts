/**
 * GraphQL query depth validation.
 * Rejects deeply nested requests that could exhaust server resources (OWASP A06).
 */
import { GraphQLError, Kind, type ASTNode, type ValidationContext, type ValidationRule } from "graphql";

/**
 * Every field adds one level. Inline fragments and named fragments (`...Name`) are followed
 * without adding a level, so a fragment cannot hide nesting from the limit.
 */
function depth(node: ASTNode, context: ValidationContext, current = 0, visited: ReadonlySet<string> = new Set()): number {
  if (node.kind === Kind.FRAGMENT_SPREAD) {
    const name = node.name.value;
    const fragment = context.getFragment(name);
    // Unknown or cyclic fragments are reported by the standard GraphQL validation rules.
    if (!fragment || visited.has(name)) return current;
    return depth(fragment, context, current, new Set(visited).add(name));
  }
  if (!("selectionSet" in node) || !node.selectionSet) return current;
  return Math.max(
    current,
    ...node.selectionSet.selections.map((s) => depth(s, context, s.kind === Kind.FIELD ? current + 1 : current, visited)),
  );
}

export function depthLimit(maximum: number): ValidationRule {
  return (context) => ({
    OperationDefinition(node) {
      const p = depth(node, context);
      if (p > maximum) {
        context.reportError(new GraphQLError(`The query is too deep (${p}). Maximum allowed: ${maximum}.`));
      }
    },
  });
}
