import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { validateActivityBatch } from "./validator.js";

const port = Number(process.env.PORT ?? 4173);
const MAX_BODY_BYTES = 1_000_000;

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  let text = "";
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new RangeError("request body is too large");
    text += chunk;
  }
  return JSON.parse(text) as unknown;
}

export function createApp() {
  return createServer(async (request, response) => {
    try {
      if (request.method === "GET" && request.url === "/health") {
        return send(response, 200, { status: "ok", service: "eco-finance-import-validator" });
      }
      if (request.method === "POST" && request.url === "/portfolio-activity/import") {
        const result = validateActivityBatch(await readJson(request));
        return send(response, 200, { synthetic: true, ...result });
      }
      send(response, 404, { error: "not found" });
    } catch (error) {
      const status = error instanceof RangeError ? 413 : 400;
      send(response, status, { error: error instanceof Error ? error.message : "invalid request" });
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  createApp().listen(port, "127.0.0.1", () => console.log(`eco-finance-import-validator listening on http://127.0.0.1:${port}`));
}
