# Reflection — Week 4

**AI Agent Developer Workshop · Week 4 — MCP Server Development & Deployment**
Intern: Bernardino Allaine III R. Taeza · Cohort: February 17 Intern Batch

Week 4 was the week the program's title finally made full sense to me. Up to
this point I had been building *for* AI tools — configuring MCP servers others
had written (Week 1), vibe-coding a CV site (Week 2), wiring a database behind
a Next.js form (Week 3). This week I built *the server that the AI calls*. That
inversion of perspective — from consuming tools to producing them — is the
sharpest shift I have experienced in the entire program.

The Model Context Protocol itself is simpler than I expected once I stopped
thinking of it as a messaging system and started thinking of it as an RPC
contract. An MCP server declares tools (name, description, input schema), and
any MCP-compatible host (VS Code Copilot Chat, Claude Desktop) can discover and
call those tools at inference time. The SDK handles framing, transport, and
capability negotiation. My job is just to write the handlers. That simplicity
is deliberate — the protocol is designed so that adding a new tool costs one
`server.tool(...)` call, not a new API route, a new auth header, and a new
client SDK.

The most interesting design decision this week was how to validate tool input.
MCP tools already declare a Zod schema for each parameter — the SDK uses it to
validate and type the handler's arguments before the handler runs. I could have
stopped there. But I kept the same Zod schemas that the Week 3 Server Actions
used, because the business rules (maximum field lengths, email format, the
`DIRECT_URL` / `DATABASE_URL` distinction) belong at the data layer, not at
the transport layer. An AI calling `create_person` with a 10,000-character bio
should get the same rejection as a human submitting the web form.

Prisma error handling taught me something new this week too. In Week 3 I only
handled `P2002` (unique constraint). The MCP server also needs `P2025`
(record not found on update or delete) because an AI agent might hallucinate
or cache a stale id. Returning `isError: true` with a readable message lets
the host's reasoning loop understand what went wrong and ask a clarifying
question rather than silently failing.

The stdio transport surprised me with its simplicity. The server process reads
JSON-RPC messages from stdin and writes responses to stdout. There is no port
to open, no auth token to manage, no network to configure. VS Code starts the
process when a session begins and kills it when it ends. For local development
this is ideal. The trade-off is that stdio is not deployable over HTTP — for a
remote MCP endpoint you would switch to the SSE or Streamable HTTP transport,
add a persistent process manager, and handle authentication at the network
boundary. That is Week 5+ territory.

What I will carry into the project phase is an appreciation for how thin the
MCP layer should be. The server in this repo is under 250 lines, but it gives
any MCP-compatible AI agent the same capabilities as the full Next.js web UI
from Week 3. The AI can list, create, edit, and delete people in natural
language, with full database persistence and validation — because the hard work
was already done in the data layer. MCP is not a second application; it is a
protocol facade over the first one.
