import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { config } from "dotenv";
import { TOOLS } from "./tools/index.js";

config();

function validateEnv(): void {
  const required = ["LARAVEL_API_BASE_URL", "LARAVEL_API_KEY"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    process.stderr.write(
      `[my-workout-mcp] Errore: variabili d'ambiente mancanti: ${missing.join(", ")}\n` +
        `Copia .env.example in .env e compila i valori richiesti.\n`
    );
    process.exit(1);
  }
}

async function main(): Promise<void> {
  validateEnv();

  const server = new McpServer({
    name: "my-workout-mcp",
    version: "1.0.0",
  });

  for (const tool of TOOLS) {
    server.tool(
      tool.name,
      tool.description,
      tool.schema.shape,
      (args, _extra) => tool.handler(args)
    );
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);

  process.stderr.write(
    `[my-workout-mcp] Server avviato. ${TOOLS.length} tool registrati: ${TOOLS.map((t) => t.name).join(", ")}\n`
  );
}

process.on("uncaughtException", (err) => {
  process.stderr.write(`[my-workout-mcp] Errore non gestito: ${err.message}\n`);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  process.stderr.write(`[my-workout-mcp] Promise rifiutata: ${String(reason)}\n`);
  process.exit(1);
});

main().catch((err) => {
  process.stderr.write(`[my-workout-mcp] Avvio fallito: ${err.message}\n`);
  process.exit(1);
});
