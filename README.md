# ai-agent-mcp-server-allainetaeza

> Week 4 deliverable — **MCP Server Development & Deployment**
> AI Agent Developer Workshop · Ausbiz Consulting · February 17 Intern Batch
> Intern: **Bernardino Allaine III R. Taeza**

A TypeScript MCP server built with `@modelcontextprotocol/sdk` that exposes
the **Person App** database (Week 3) as five AI-agent tools over the stdio
transport, connectable to VS Code Copilot Chat (Agent Mode) and Claude Desktop.

## Tools

| Tool | Description |
| --- | --- |
| `list_people` | List all people, with optional `search` and `role` filters |
| `count_people` | Count people in the database, with optional `search` filter |
| `get_person` | Fetch a single person by `id` |
| `create_person` | Insert a new Person (validates email uniqueness) |
| `update_person` | Patch one or more fields on an existing Person |
| `delete_person` | Permanently delete a Person by `id` |

The server handles `SIGTERM` and `SIGINT` gracefully — Prisma is disconnected
cleanly before the process exits, so MCP hosts (VS Code, Claude Desktop)
receive a clean close instead of a broken pipe.

## Prerequisites

- Node.js 20+
- The same Neon Postgres database used in Week 3 (`DATABASE_URL` + `DIRECT_URL`)

## Setup

```powershell
# install dependencies (also runs prisma generate)
npm install

# copy the env template and fill in your Neon URLs
Copy-Item .env.example .env

# optional: verify the DB is in sync
npm run db:push

# run the server directly (stdio)
npm run dev
```

### `.env`

```ini
DATABASE_URL="postgresql://...pooler...neon.tech/neondb?sslmode=require&pgbouncer=true"
DIRECT_URL="postgresql://...neon.tech/neondb?sslmode=require"
```

## Connect to VS Code Copilot Chat

The repo includes `.vscode/mcp.json`. Open the project folder in VS Code and
Copilot Chat will automatically discover and start the server.

```json
{
  "$schema": "https://aka.ms/vscode-mcp-schema",
  "servers": {
    "person-app-mcp": {
      "type": "stdio",
      "command": "npx",
      "args": ["tsx", "src/index.ts"],
      "cwd": "${workspaceFolder}",
      "env": {
        "DATABASE_URL": "${env:DATABASE_URL}",
        "DIRECT_URL": "${env:DIRECT_URL}"
      }
    }
  }
}
```

Open Copilot Chat → switch to **Agent Mode** → click the **Tools** icon and
verify `person-app-mcp` appears with all five tools listed.

## Connect to Claude Desktop

Add the following to `claude_desktop_config.json`
(`%APPDATA%\Claude\claude_desktop_config.json` on Windows):

```json
{
  "mcpServers": {
    "person-app-mcp": {
      "command": "npx",
      "args": ["tsx", "C:/path/to/ai-agent-mcp-server-allainetaeza/src/index.ts"],
      "env": {
        "DATABASE_URL": "<your-pooled-url>",
        "DIRECT_URL": "<your-direct-url>"
      }
    }
  }
}
```

## Project structure

```
prisma/
  schema.prisma          # Person model (same as Week 3)
src/
  lib/
    prisma.ts            # Prisma client singleton
    validation.ts        # Zod schemas for create / update
  index.ts               # MCP server — all 5 tools + stdio transport
.vscode/
  mcp.json               # VS Code Copilot Chat MCP config
```

## Submission notes

- 5+ conventional commits showing development progression.
- See `reflection.md` for the 500-word reflection.
- See `VERIFICATION.md` for evidence of each tool working in Copilot Chat.
