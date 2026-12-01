/**
 * GraphQL schema – Owner: Sarith Chamorro
 * One Query (read) and one Mutation (write), as the assignment requires.
 * The resolvers reuse the same authorization and logic as the REST API.
 */
import { createSchema } from "graphql-yoga";
import { GraphQLError } from "graphql";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation/comunes";
import { notaRegistrarSchema } from "@/lib/validation/notas";
import { puedeVerEstudiante, type UsuarioSesion } from "@/server/authz";
import { incluirNota, notaAJson, registrarNota } from "@/server/services/notas";

export type Contexto = { usuario: UsuarioSesion | null };

const typeDefs = /* GraphQL */ `
  enum TipoNota {
    PARCIAL1
    PARCIAL2
    FINAL
  }

  type Materia {
    id: ID!
    codigo: String!
    nombre: String!
  }

  type Estudiante {
    id: ID!
    nombre: String!
  }

  type Nota {
    id: ID!
    tipo: TipoNota!
    valor: Float!
    periodo: String!
    materia: Materia!
    estudiante: Estudiante!
    actualizadaEn: String!
  }

  type Query {
    "A student's grades (the student themselves, their teacher or an administrator)."
    notasPorEstudiante(estudianteId: ID!, periodo: String): [Nota!]!
  }

  type Mutation {
    "Records or updates a grade. Only the course teacher."
    registrarNota(matriculaId: ID!, tipo: TipoNota!, valor: Float!): Nota!
  }
`;

/** Converts our errors into GraphQL errors with a code, without internal details. */
function aErrorGraphQL(error: unknown): never {
  if (error instanceof HttpError) {
    throw new GraphQLError(error.mensajePublico, { extensions: { code: String(error.status) } });
  }
  if (error instanceof Error && error.name === "ZodError") {
    throw new GraphQLError("Invalid data.", { extensions: { code: "400" } });
  }
  throw error; // Yoga hides the details of unexpected errors ("Unexpected error.")
}

function exigirSesion(ctx: Contexto): UsuarioSesion {
  if (!ctx.usuario) throw new GraphQLError("You must log in.", { extensions: { code: "401" } });
  return ctx.usuario;
}

export const schema = createSchema<Contexto>({
  typeDefs,
  resolvers: {
    Query: {
      notasPorEstudiante: async (_raiz, args: { estudianteId: string; periodo?: string }, ctx) => {
        try {
          const usuario = exigirSesion(ctx);
          const estudianteId = idSchema.parse(args.estudianteId);
          if (!(await puedeVerEstudiante(usuario, estudianteId))) {
            throw new GraphQLError("You are not allowed to perform this action.", { extensions: { code: "403" } });
          }
          const notas = await db.nota.findMany({
            where: {
              matricula: {
                estudianteId,
                ...(args.periodo && { periodo: args.periodo }),
                // Teachers only see the grades of THEIR courses.
                ...(usuario.rol === "DOCENTE" && { materia: { docenteId: usuario.id } }),
              },
            },
            include: incluirNota,
            orderBy: [{ matricula: { materia: { codigo: "asc" } } }, { tipo: "asc" }],
          });
          return notas.map(notaAJson);
        } catch (e) {
          return aErrorGraphQL(e);
        }
      },
    },
    Mutation: {
      registrarNota: async (_raiz, args: { matriculaId: string; tipo: string; valor: number }, ctx) => {
        try {
          exigirSesion(ctx);
          return await registrarNota(notaRegistrarSchema.parse(args));
        } catch (e) {
          return aErrorGraphQL(e);
        }
      },
    },
  },
});
