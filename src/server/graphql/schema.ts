/**
 * GraphQL schema — Sarith Chamorro.
 * Provides a read query and a write mutation using the same authorization and business rules as REST.
 */
import { createSchema } from "graphql-yoga";
import { GraphQLError } from "graphql";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation/common";
import { gradeCreateSchema } from "@/lib/validation/grades";
import { canViewStudent, type SessionUser } from "@/server/authz";
import { gradeInclude, serializeGrade, recordGrade } from "@/server/services/grades";

export type AppContext = { user: SessionUser | null };

const typeDefs = /* GraphQL */ `
  enum GradeType {
    MIDTERM1
    MIDTERM2
    FINAL
  }

  type Course {
    id: ID!
    code: String!
    name: String!
  }

  type Student {
    id: ID!
    name: String!
  }

  type Grade {
    id: ID!
    type: GradeType!
    value: Float!
    period: String!
    course: Course!
    student: Student!
    updatedAt: String!
  }

  type Query {
    "Grades for a student (the student, their teacher, or an administrator)."
    studentGrades(studentId: ID!, period: String): [Grade!]!
  }

  type Mutation {
    "Record or update a grade. Restricted to the course teacher."
    recordGrade(enrollmentId: ID!, type: GradeType!, value: Float!): Grade!
  }
`;

/** Convert application errors into GraphQL errors with status codes and no internal details. */
function toGraphQLError(error: unknown): never {
  if (error instanceof HttpError) {
    throw new GraphQLError(error.publicMessage, { extensions: { code: String(error.status) } });
  }
  if (error instanceof Error && error.name === "ZodError") {
    throw new GraphQLError("Invalid data.", { extensions: { code: "400" } });
  }
  throw error; // Yoga masks unexpected error details ("Unexpected error.")
}

function requireSession(ctx: AppContext): SessionUser {
  if (!ctx.user) throw new GraphQLError("You must sign in.", { extensions: { code: "401" } });
  return ctx.user;
}

export const schema = createSchema<AppContext>({
  typeDefs,
  resolvers: {
    Query: {
      studentGrades: async (_root, args: { studentId: string; period?: string }, ctx) => {
        try {
          const user = requireSession(ctx);
          const studentId = idSchema.parse(args.studentId);
          if (!(await canViewStudent(user, studentId))) {
            throw new GraphQLError("You do not have permission to perform this action.", { extensions: { code: "403" } });
          }
          const grades = await db.grade.findMany({
            where: {
              enrollment: {
                studentId,
                ...(args.period && { period: args.period }),
                // Teachers see grades only for their own courses.
                ...(user.role === "TEACHER" && { course: { teacherId: user.id } }),
              },
            },
            include: gradeInclude,
            orderBy: [{ enrollment: { course: { code: "asc" } } }, { type: "asc" }],
          });
          return grades.map(serializeGrade);
        } catch (e) {
          return toGraphQLError(e);
        }
      },
    },
    Mutation: {
      recordGrade: async (_root, args: { enrollmentId: string; type: string; value: number }, ctx) => {
        try {
          requireSession(ctx);
          return await recordGrade(gradeCreateSchema.parse(args));
        } catch (e) {
          return toGraphQLError(e);
        }
      },
    },
  },
});
