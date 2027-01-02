import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = process.cwd();
const PORT = Number(process.env.LUCIEL_API_PORT || 4179);
const NOTION_VERSION = "2026-12-01";
const DATA_SOURCES = {
  properties: "432d4edb-d96d-81ab-8651-000ba68ea935",
  buyers: "432d4edb-d96d-8125-953d-000b6d974ef4",
  dealSources: "432d4edb-d96d-8115-b624-000b3bf8b0f5",
  referrals: "432d4edb-d96d-81be-a7a3-000baf04c760",
};
const ALLOWED_ORIGINS = new Set(["http://localhost:5173","http://127.0.0.1:5173","http://localhost:4173","http://127.0.0.1:4173"]);

async function loadLocalEnvironment() {
  try {
    const raw = await readFile(resolve(ROOT, ".env.local"), "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]]) continue;
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  } catch { /* .env.local is optional until the owner connects Notion. */ }
}

function sendJson(response, status, payload, origin) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
  });
  response.end(JSON.stringify(payload));
}

async function notionRequest(path, options = {}) {
  const token = process.env.NOTION_API_KEY;
  if (!token) {
    const error = new Error("Notion is not configured. Add NOTION_API_KEY to .env.local.");
    error.code = "not_configured";
    throw error;
  }
  const response = await fetch("https://api.notion.com/v1" + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + token,
      "Notion-Version": NOTION_VERSION,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || "Notion returned HTTP " + response.status + ".");
    error.code = payload.code || "http_" + response.status;
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function queryAllRows(dataSourceId, filterProperties = []) {
  const rows = [];
  let cursor;
  let pagesRead = 0;
  do {
    const query = new URLSearchParams();
    for (const property of filterProperties) query.append("filter_properties", property);
    const endpoint = "/data_sources/" + dataSourceId + "/query" + (query.size ? "?" + query.toString() : "");
    const payload = await notionRequest(endpoint, {
      method: "POST",
      body: JSON.stringify({ page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) }),
    });
    rows.push(...(payload.results || []));
    cursor = payload.has_more ? payload.next_cursor : undefined;
    pagesRead += 1;
  } while (cursor && pagesRead < 10);
  return { rows, partial: Boolean(cursor) };
}

function textValue(property) {
  const values = property?.title || property?.rich_text || [];
  return values.map((part) => part.plain_text || part.text?.content || "").join("");
}
function numberValue(property) {
  return typeof property?.number === "number" ? property.number : null;
}
function selectValue(property) {
  return property?.select?.name || "";
}

async function buildCrmSummary() {
  const identity = await notionRequest("/users/me");
  // Notion API 2026-12-01 returns only each row's title property unless
  // the requested property names are explicitly listed in filter_properties.
  const entries = await Promise.all(Object.entries(DATA_SOURCES).map(async ([key, id]) => [
    key,
    await queryAllRows(id, key === "properties" ? ["Address", "Market", "Asking", "ARV", "Stage", "Strategies"] : []),
  ]));
  const data = Object.fromEntries(entries);
  const properties = data.properties.rows.map((page) => {
    const p = page.properties || {};
    return {
      id: page.id, url: page.url, address: textValue(p.Address), market: textValue(p.Market),
      asking: numberValue(p.Asking), arv: numberValue(p.ARV), stage: selectValue(p.Stage),
      strategies: (p.Strategies?.multi_select || []).map((item) => item.name),
      updatedAt: page.last_edited_time || null,
    };
  });
  return {
    connected: true,
    workspaceUser: identity.name || identity.bot?.owner?.user?.name || "Connected Notion workspace",
    counts: {
      properties: data.properties.rows.length,
      buyers: data.buyers.rows.length,
      dealSources: data.dealSources.rows.length,
      referrals: data.referrals.rows.length,
    },
    properties: properties.slice(0, 12),
    partial: Object.values(data).some((item) => item.partial),
    refreshedAt: new Date().toISOString(),
    access: "read-only",
  };
}

await loadLocalEnvironment();
const server = createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    sendJson(response, 403, { error: "Origin not allowed." });
    return;
  }
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": origin || "null",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    });
    response.end();
    return;
  }
  const url = new URL(request.url || "/", "http://127.0.0.1:" + PORT);
  if (request.method !== "GET") {
    sendJson(response, 405, { error: "This integration bridge is read-only." }, origin);
    return;
  }
  if (url.pathname === "/api/health") {
    sendJson(response, 200, {
      online: true,
      notionConfigured: Boolean(process.env.NOTION_API_KEY),
      mode: "local-read-only",
    }, origin);
    return;
  }
  if (url.pathname === "/api/notion/crm/summary") {
    try {
      sendJson(response, 200, await buildCrmSummary(), origin);
    } catch (error) {
      const code = error?.code || "integration_error";
      const status = code === "not_configured" ? 409 : code === "unauthorized" ? 401 : 502;
      sendJson(response, status, {
        connected: false, code, error: error?.message || "Unable to connect to Notion.",
        hint: code === "object_not_found" || code === "restricted_resource"
          ? "Share the Deal Desk CRM page and its four databases with the internal integration."
          : code === "unauthorized" ? "Check the local Notion token in .env.local." : undefined,
      }, origin);
    }
    return;
  }
  sendJson(response, 404, { error: "Route not found." }, origin);
});
server.listen(PORT, "127.0.0.1", () => {
  console.log("Luciel local integration bridge listening at http://127.0.0.1:" + PORT);
  console.log("Notion token: " + (process.env.NOTION_API_KEY ? "configured" : "not configured"));
  console.log("Mode: read-only. No CRM writes or external messages are exposed.");
});
