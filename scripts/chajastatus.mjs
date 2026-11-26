#!/usr/bin/env node

import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface, emitKeypressEvents } from "node:readline";
import { remoteNodeArgs } from "./ssh-command.mjs";
import { modelLines, safeText, wrapLine } from "./status-view.mjs";

const projectDir = dirname(import.meta.dirname);
const models = [
  ["User", "users"], ["Session", "sessions"], ["EmailToken", "email_tokens"],
  ["Category", "categories"], ["Post", "posts"],
  ["PostRecommendation", "post_recommendations"], ["PostImage", "post_images"],
  ["ChatRoom", "chat_rooms"], ["Message", "messages"],
];
const usage = `Usage: chajastatus [production|local] [--rows N] [--model MODEL] [--once] [--json]

Show live service health and actual rows from all 9 models.
Default: production, up to 5 recent rows per model.
--rows N       Preview 1 to 50 rows per model
--model MODEL  Open one model with full field details (e.g. ChatRoom or chat_rooms)
--once         Print the selected rows once, without paging
--json         Output snapshots as JSON

Keys: 1-9 select a model, 0 shows all models, Up/Down scroll,
PgUp/PgDn change pages, Home/End jump, q or Ctrl+C exits.
`;

function resolveModel(value) {
  const normalize = (text) => text.replaceAll("_", "").toLowerCase();
  if (value === "all") return "all";
  const model = models.find((entry) => entry.some((name) => normalize(name) === normalize(value)));
  if (!model) throw new Error(`Unknown model: ${value}`);
  return model[1];
}

let mode = "production";
let once = false;
let json = false;
let rowLimit = 5;
let selected = "all";
try {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "production" || arg === "local") mode = arg;
    else if (arg === "--once") once = true;
    else if (arg === "--json") json = true;
    else if (arg === "--help" || arg === "-h") {
      console.log(usage);
      process.exit(0);
    } else if (arg === "--rows") {
      rowLimit = Number(args[++i]);
      if (!Number.isInteger(rowLimit) || rowLimit < 1 || rowLimit > 50) {
        throw new Error("--rows requires an integer between 1 and 50.");
      }
    } else if (arg === "--model") {
      const value = args[++i];
      if (!value) throw new Error("--model requires a model or table name.");
      selected = resolveModel(value);
    } else throw new Error(`Unknown argument: ${arg}`);
  }
} catch (error) {
  console.error(`${error.message}\n${usage}`);
  process.exit(1);
}
const local = mode === "local";
const siteUrl = local
  ? `http://localhost:${process.env.CHAJA_WEB_PORT ?? 3000}`
  : "https://parso.newbie.sparcs.net";
const config = {
  once,
  rows: rowLimit,
  siteUrl,
  apiUrl: local
    ? `http://127.0.0.1:${process.env.CHAJA_API_PORT ?? 4000}/api/health`
    : "http://127.0.0.1:8000/api/health",
};
const source = readFileSync(join(import.meta.dirname, "status-probe.mjs"), "utf8");

function httpStatus(info) {
  return info.status
    ? `${info.ok ? "OK" : "HTTP error"} (HTTP ${info.status}, ${info.ms} ms)`
    : `Connection failed: ${safeText(info.error)}`;
}

const interactive = process.stdin.isTTY && process.stdout.isTTY && !once && !json;
let latestSnapshot;
let scrollOffset = 0;
let pageSize = 10;
let inputActive = false;
const previousRawMode = process.stdin.isRaw;

function render(snapshot) {
  if (json) {
    console.log(JSON.stringify(snapshot));
    return;
  }
  const db = snapshot.database;
  const time = new Date(snapshot.checked_at).toLocaleString("en-GB", {
    timeZone: "Asia/Seoul",
    hour12: false,
  });
  const columns = Math.max(2, (process.stdout.columns ?? 100) - 1);
  const header = [
    `Chajadeurim live status: ${local ? "LOCAL" : "PRODUCTION"}`,
    `Checked: ${time} (Asia/Seoul)`,
    `Site:   ${siteUrl}`,
    `Web: ${httpStatus(snapshot.site)} | API: ${httpStatus(snapshot.api)}`,
    `DB:     ${db.ok ? `OK (${db.ms} ms, ${db.size})` : `Connection failed: ${safeText(db.error)}`}`,
  ].flatMap((line) => wrapLine(line, columns));
  let content = ["Database row previews unavailable."];
  if (db.ok) {
    header.push(...wrapLine(
      `Email verified users: ${db.verified_users} / Valid login sessions: ${db.valid_sessions}`,
      columns,
    ));
    content = modelLines(db.models, selected, columns);
  }
  if (!interactive) {
    console.log([
      ...header, "", ...content,
      once ? "Check complete" : "Refresh: ~2 seconds / Stop: Ctrl+C",
    ].join("\n"));
    return;
  }
  const controls = [
    "1 User | 2 Session | 3 EmailToken | 4 Category | 5 Post",
    "6 PostRecommendation | 7 PostImage | 8 ChatRoom | 9 Message",
    "0 All | Up/Down Scroll | PgUp/PgDn Page | Home/End Jump | q Quit",
  ].flatMap((line) => wrapLine(line, columns));
  pageSize = Math.max(1, (process.stdout.rows ?? 24) - header.length - controls.length - 3);
  scrollOffset = Math.min(Math.max(0, scrollOffset), Math.max(0, content.length - pageSize));
  const visible = content.slice(scrollOffset, scrollOffset + pageSize);
  while (visible.length < pageSize) visible.push("");
  const position = `View: ${selected} | Lines ${scrollOffset + 1}-${Math.min(content.length, scrollOffset + pageSize)}/${content.length} | Up to ${rowLimit} rows/model | Refresh: ~2s`;
  process.stdout.write(`\x1b[2J\x1b[H${[
    ...header, "", ...visible, "", wrapLine(position, columns)[0], ...controls,
  ].join("\n")}`);
}

function restoreTerminal() {
  if (!inputActive) return;
  inputActive = false;
  process.stdin.setRawMode(Boolean(previousRawMode));
  process.stdin.removeListener("keypress", onKeypress);
  process.stdin.pause();
  process.stdout.write("\x1b[?25h\n");
}

function stop() {
  stopping = true;
  restoreTerminal();
  child.kill("SIGTERM");
}

function onKeypress(text, key = {}) {
  if ((key.ctrl && key.name === "c") || text === "q") return stop();
  if (/^[0-9]$/.test(text ?? "")) {
    selected = text === "0" ? "all" : models[Number(text) - 1][1];
    scrollOffset = 0;
  } else if (key.name === "up") scrollOffset -= 1;
  else if (key.name === "down") scrollOffset += 1;
  else if (key.name === "pageup") scrollOffset -= pageSize;
  else if (key.name === "pagedown") scrollOffset += pageSize;
  else if (key.name === "home") scrollOffset = 0;
  else if (key.name === "end") scrollOffset = Number.MAX_SAFE_INTEGER;
  else return;
  if (latestSnapshot) render(latestSnapshot);
}

function enableInput() {
  if (!interactive || inputActive) return;
  inputActive = true;
  emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.on("keypress", onKeypress);
  process.stdin.resume();
  process.stdout.write("\x1b[?25l");
}
process.stdout.on("resize", () => { if (latestSnapshot) render(latestSnapshot); });
process.once("exit", restoreTerminal);

let command;
let commandArgs;
let options;
if (local) {
  command = process.execPath;
  commandArgs = ["--input-type=module", "-e", source, "--", JSON.stringify(config)];
  options = {
    cwd: join(projectDir, "backend"),
    env: {
      ...process.env,
      DATABASE_URL:
        "postgresql://chajadeurim:local-development-only@127.0.0.1:54329/chajadeurim?schema=public",
    },
  };
} else {
  if (!json) console.log("Connecting to production. Enter your SSH password when prompted.");
  command = "ssh";
  commandArgs = remoteNodeArgs(source, config);
  options = {};
}

const child = spawn(command, commandArgs, {
  ...options,
  stdio: ["ignore", "pipe", "inherit"],
});
let stopping = false;
let failedSnapshot = false;
createInterface({ input: child.stdout }).on("line", (line) => {
  try {
    const snapshot = JSON.parse(line);
    failedSnapshot = !snapshot.site.ok || !snapshot.api.ok || !snapshot.database.ok;
    latestSnapshot = snapshot;
    enableInput();
    render(snapshot);
  } catch {
    console.error("Could not read the server status response.");
    failedSnapshot = true;
  }
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, stop);
}
child.once("error", (error) => {
  console.error(`Status check failed: ${error.message}`);
  process.exitCode = 1;
});
child.once("close", (code) => {
  restoreTerminal();
  process.exitCode = stopping ? 0 : (code ?? 1) || (failedSnapshot && once ? 1 : 0);
});
