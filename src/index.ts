#!/usr/bin/env node
/**
 * ai-agent-mcp-server-allainetaeza
 *
 * An MCP server that exposes full CRUD operations on the Person model
 * from the Week 3 Person App, backed by the same Neon Postgres database.
 *
 * Tools exposed:
 *   list_people    — query all people (optional search filter)
 *   get_person     — fetch a single person by id
 *   create_person  — insert a new Person record
 *   update_person  — update fields on an existing Person
 *   delete_person  — delete a Person by id
 *
 * Transport: stdio (works with VS Code Copilot Chat Agent Mode and Claude Desktop)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./lib/prisma.js";
import {
  PersonCreateSchema,
  PersonUpdateSchema,
} from "./lib/validation.js";

// ---------------------------------------------------------------------------
// Server definition
// ---------------------------------------------------------------------------

const server = new McpServer({
  name: "person-app-mcp",
  version: "0.1.0",
});

// ---------------------------------------------------------------------------
// Tool: list_people
// ---------------------------------------------------------------------------

server.tool(
  "list_people",
  "List all people in the database. Optionally filter by name or email.",
  {
    search: z
      .string()
      .optional()
      .describe("Optional substring to filter by first name, last name, or email"),
    role: z
      .string()
      .optional()
      .describe("Optional exact role/job title to filter by (case-insensitive)"),
  },
  async ({ search, role }) => {
    const conditions: Prisma.PersonWhereInput[] = [];

    if (search) {
      conditions.push({
        OR: [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    if (role) {
      conditions.push({ role: { contains: role, mode: "insensitive" } });
    }

    const where: Prisma.PersonWhereInput = conditions.length
      ? { AND: conditions }
      : {};

    const people = await prisma.person.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(people, null, 2),
        },
      ],
    };
  },
);

// ---------------------------------------------------------------------------
// Tool: get_person
// ---------------------------------------------------------------------------

server.tool(
  "get_person",
  "Get a single person record by their unique id.",
  {
    id: z.string().describe("The cuid of the person to retrieve"),
  },
  async ({ id }) => {
    const person = await prisma.person.findUnique({ where: { id } });

    if (!person) {
      return {
        content: [{ type: "text", text: `No person found with id: ${id}` }],
        isError: true,
      };
    }

    return {
      content: [{ type: "text", text: JSON.stringify(person, null, 2) }],
    };
  },
);

// ---------------------------------------------------------------------------
// Tool: create_person
// ---------------------------------------------------------------------------

server.tool(
  "create_person",
  "Create a new person record. Email must be unique.",
  {
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
    email: z.string().email(),
    role: z.string().max(120).optional().describe("Job title or role"),
    bio: z.string().max(2000).optional().describe("Short biography"),
  },
  async (args) => {
    const parsed = PersonCreateSchema.safeParse(args);
    if (!parsed.success) {
      return {
        content: [
          {
            type: "text",
            text: `Validation error: ${parsed.error.message}`,
          },
        ],
        isError: true,
      };
    }

    try {
      const person = await prisma.person.create({
        data: {
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          email: parsed.data.email,
          role: parsed.data.role ?? null,
          bio: parsed.data.bio ?? null,
        },
      });
      return {
        content: [
          {
            type: "text",
            text: `Person created successfully:\n${JSON.stringify(person, null, 2)}`,
          },
        ],
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        return {
          content: [
            {
              type: "text",
              text: `A person with email "${parsed.data.email}" already exists.`,
            },
          ],
          isError: true,
        };
      }
      throw err;
    }
  },
);

// ---------------------------------------------------------------------------
// Tool: update_person
// ---------------------------------------------------------------------------

server.tool(
  "update_person",
  "Update one or more fields on an existing person. Only supplied fields are changed.",
  {
    id: z.string().describe("The cuid of the person to update"),
    firstName: z.string().min(1).max(80).optional(),
    lastName: z.string().min(1).max(80).optional(),
    email: z.string().email().optional(),
    role: z.string().max(120).optional(),
    bio: z.string().max(2000).optional(),
  },
  async ({ id, ...fields }) => {
    const parsed = PersonUpdateSchema.safeParse(fields);
    if (!parsed.success) {
      return {
        content: [
          {
            type: "text",
            text: `Validation error: ${parsed.error.message}`,
          },
        ],
        isError: true,
      };
    }

    try {
      const person = await prisma.person.update({
        where: { id },
        data: parsed.data,
      });
      return {
        content: [
          {
            type: "text",
            text: `Person updated successfully:\n${JSON.stringify(person, null, 2)}`,
          },
        ],
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        return {
          content: [{ type: "text", text: `No person found with id: ${id}` }],
          isError: true,
        };
      }
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        return {
          content: [{ type: "text", text: "That email is already in use." }],
          isError: true,
        };
      }
      throw err;
    }
  },
);

// ---------------------------------------------------------------------------
// Tool: delete_person
// ---------------------------------------------------------------------------

server.tool(
  "delete_person",
  "Permanently delete a person record by id.",
  {
    id: z.string().describe("The cuid of the person to delete"),
  },
  async ({ id }) => {
    try {
      const person = await prisma.person.delete({ where: { id } });
      return {
        content: [
          {
            type: "text",
            text: `Deleted person: ${person.firstName} ${person.lastName} (${person.email})`,
          },
        ],
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        return {
          content: [{ type: "text", text: `No person found with id: ${id}` }],
          isError: true,
        };
      }
      throw err;
    }
  },
);

// ---------------------------------------------------------------------------
// Tool: count_people
// ---------------------------------------------------------------------------

server.tool(
  "count_people",
  "Return the total number of people in the database, or the count matching an optional search string.",
  {
    search: z
      .string()
      .optional()
      .describe("Optional substring to filter by first name, last name, or email"),
  },
  async ({ search }) => {
    const where: Prisma.PersonWhereInput = search
      ? {
          OR: [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const count = await prisma.person.count({ where });
    const label = search ? `people matching "${search}"` : "people total";
    return {
      content: [{ type: "text", text: `${count} ${label}` }],
    };
  },
);

// ---------------------------------------------------------------------------
// Start (stdio transport)
// ---------------------------------------------------------------------------

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // All communication is via stdio; stderr is safe for diagnostics
  process.stderr.write("Person App MCP server running on stdio\n");

  // Graceful shutdown — disconnect before the process exits so the MCP host
  // (VS Code / Claude Desktop) receives a clean close rather than a broken pipe.
  const shutdown = async (signal: string) => {
    process.stderr.write(`Received ${signal}. Shutting down…\n`);
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
