/**
 * Esquema GraphQL – Responsable: Sarith Chamorro
 * Una Query (leer) y una Mutation (escribir), como pide la tarea.
 * Los resolvers reutilizan la misma autorización y lógica que la API REST.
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
    "Notas de un estudiante (el propio estudiante, su docente o un administrador)."
    notasPorEstudiante(estudianteId: ID!, periodo: String): [Nota!]!
  }

  type Mutation {
    "Registra o actualiza una nota. Solo el docente de la materia."
    registrarNota(matriculaId: ID!, tipo: TipoNota!, valor: Float!): Nota!
  }
`;

/** Convierte nuestros errores en errores GraphQL con código, sin detalles internos. */
function aErrorGraphQL(error: unknown): never {
  if (error instanceof HttpError) {
    throw new GraphQLError(error.mensajePublico, { extensions: { code: String(error.status) } });
  }
  if (error instanceof Error && error.name === "ZodError") {
    throw new GraphQLError("Datos inválidos.", { extensions: { code: "400" } });
  }
  throw error; // Yoga oculta el detalle de errores inesperados ("Unexpected error.")
}

function exigirSesion(ctx: Contexto): UsuarioSesion {
  if (!ctx.usuario) throw new GraphQLError("Debes iniciar sesión.", { extensions: { code: "401" } });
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
            throw new GraphQLError("No tienes permiso para realizar esta acción.", { extensions: { code: "403" } });
          }
          const notas = await db.nota.findMany({
            where: {
              matricula: {
                estudianteId,
                ...(args.periodo && { periodo: args.periodo }),
                // El docente solo ve las notas de SUS materias.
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
