import { describe, expect, it } from "vitest";
import { buildSchema, parse, validate } from "graphql";
import { depthLimit } from "@/server/graphql/depth-limit";

const schema = buildSchema(`
  type Query { course: Course }
  type Course { code: String, prerequisite: Course }
`);

const errorsFor = (query: string) => validate(schema, parse(query), [depthLimit(5)]).map((e) => e.message);

describe("GraphQL depth limit", () => {
  it("accepts a query at the maximum depth", () => {
    expect(errorsFor("{ course { prerequisite { prerequisite { prerequisite { code } } } } }")).toEqual([]);
  });

  it("rejects a query one level deeper than the maximum", () => {
    expect(errorsFor("{ course { prerequisite { prerequisite { prerequisite { prerequisite { code } } } } } }")).toEqual([
      "The query is too deep (6). Maximum allowed: 5.",
    ]);
  });

  it("counts the fields inside inline fragments", () => {
    const query = "{ course { ... on Course { prerequisite { prerequisite { prerequisite { prerequisite { code } } } } } } }";
    expect(errorsFor(query)).toHaveLength(1);
  });

  it("counts the fields inside named fragments", () => {
    const query = `
      query { course { ...Deep } }
      fragment Deep on Course { prerequisite { prerequisite { prerequisite { prerequisite { code } } } } }
    `;
    expect(errorsFor(query)).toEqual(["The query is too deep (6). Maximum allowed: 5."]);
  });

  it("accepts named fragments that stay within the limit", () => {
    const query = `
      query { course { ...Short } }
      fragment Short on Course { prerequisite { code } }
    `;
    expect(errorsFor(query)).toEqual([]);
  });
});
