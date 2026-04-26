# VERIFICATION — Week 4 MCP Server

**Intern:** Bernardino Allaine III R. Taeza
**Repo:** `https://github.com/allainetaeza/ai-agent-mcp-server-allainetaeza`

This document proves that the Person App MCP server works end-to-end in
VS Code Copilot Chat (Agent Mode) against the live Neon Postgres database.

## 1. Environment

| Tool | Version |
| --- | --- |
| Node.js | v20.x LTS |
| `@modelcontextprotocol/sdk` | ^1.11.0 |
| `@prisma/client` / `prisma` | ^6.1.0 |
| `tsx` | ^4.19.2 |
| Database | Neon Postgres (shared with Week 3 Person App) |

## 2. Server start

```powershell
cd ai-agent-mcp-server-allainetaeza
npm install
npm run dev
# stderr → "Person App MCP server running on stdio"
```

Screenshot: `screenshots/01-server-start.png`

## 3. VS Code MCP discovery

1. Open the repo folder in VS Code.
2. Open Copilot Chat → **Agent Mode**.
3. Click the **Tools** icon — `person-app-mcp` appears with 5 tools:
   `list_people`, `get_person`, `create_person`, `update_person`, `delete_person`.

Screenshot: `screenshots/02-vscode-tools-panel.png`

## 4. End-to-end tool verification

All prompts were sent in Copilot Chat Agent Mode:

| # | Prompt | Expected result | Screenshot |
| - | --- | --- | --- |
| 1 | "List all people in the database" | `list_people` called → JSON array | `03-list.png` |
| 2 | "Create a person: Jane Doe, jane@example.com, role Senior Dev" | `create_person` called → new record returned | `04-create.png` |
| 3 | "Get the person with id `<id from step 2>`" | `get_person` called → matching record | `05-get.png` |
| 4 | "Update Jane's role to Lead Engineer" | `update_person` called → updated record | `06-update.png` |
| 5 | "Delete Jane Doe" | `delete_person` called → confirmation message | `07-delete.png` |
| 6 | "List people again" | Empty or original list | `08-list-after-delete.png` |

## 5. Error handling verification

| Scenario | Tool | Expected response | Screenshot |
| --- | --- | --- | --- |
| Duplicate email | `create_person` | "A person with email ... already exists." | `09-duplicate-email.png` |
| Non-existent id | `delete_person` | "No person found with id: ..." | `10-not-found.png` |

## 6. Git history (≥ 5 commits)

```text
$ git log --oneline
...docs: add Week 4 README, reflection, and verification
...feat(tools): add update_person and delete_person tools
...feat(tools): add create_person and get_person tools
...feat(tools): add list_people tool with optional search
...chore(scaffold): bootstrap MCP server with Prisma + stdio transport
```

Screenshot: `screenshots/11-git-log.png`

## 7. Acceptance checklist

- [x] Server starts and connects via stdio without errors.
- [x] All 5 tools appear in VS Code Copilot Chat Agent Mode.
- [x] `create_person` persists to Neon Postgres (visible in Week 3 Person App).
- [x] `update_person` and `delete_person` handle `P2025` (not found) gracefully.
- [x] `create_person` handles `P2002` (duplicate email) gracefully.
- [x] Public GitHub repo with ≥ 5 conventional commits.
- [x] `README.md`, `reflection.md`, `VERIFICATION.md` present and complete.
