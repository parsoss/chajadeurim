#!/usr/bin/env node

import { spawn } from "node:child_process";
import { remoteNodeArgs } from "./ssh-command.mjs";

const usage = `Usage: chajadb [production|local] [table] [options]

With no table, open an interactive PostgreSQL console.
The default target is PRODUCTION. Sessions are read-only by default.

Options:
  --tables            List database tables
  --limit N           Show at most N rows (default: 20)
  --all               Show all rows
  --expanded, -x      Display each row vertically
  --sql QUERY         Run a query, including filters and joins
  --help, -h          Show this help

Examples:
  chajadb users
  chajadb posts --expanded --limit 5
  chajadb local chat_rooms --all
  chajadb --sql "SELECT email, nickname FROM users WHERE email_verified"

Interactive commands:
  \\dt                List tables
  \\d posts           Show columns and indexes
  \\x auto            Automatically expand wide results
  \\watch 2           Repeat the last query every 2 seconds
  \\q                 Exit
`;

const tables = {
  users: {
    columns: "id, email, nickname, email_verified, created_at, updated_at",
    order: "created_at DESC, id",
  },
  posts: { columns: "*", order: "created_at DESC, id" },
  categories: { columns: "*", order: "sort_order, id" },
  chat_rooms: { columns: "*", order: "created_at DESC, id" },
  messages: { columns: "*", order: "created_at DESC, id" },
  post_images: { columns: "*", order: "created_at DESC, id" },
  post_recommendations: { columns: "*", order: "created_at DESC, post_id, user_id" },
  sessions: {
    columns: "user_id, created_at, expires_at, last_active_at, mfa, metadata",
    order: "created_at DESC, user_id",
  },
  email_tokens: {
    columns: "purpose, user_id, email, created_at, expires_at",
    order: "created_at DESC, user_id",
  },
};

function parseArgs(args) {
  const options = { mode: "production", limit: 20, expanded: false };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "production" || arg === "local") options.mode = arg;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--expanded" || arg === "-x") options.expanded = true;
    else if (arg === "--tables") options.listTables = true;
    else if (arg === "--all") options.all = true;
    else if (arg === "--limit") {
      options.limit = Number(args[++i]);
      if (!Number.isSafeInteger(options.limit) || options.limit < 1) {
        throw new Error("--limit requires a positive integer.");
      }
    } else if (arg === "--sql") {
      options.sql = args[++i];
      if (!options.sql?.trim()) throw new Error("--sql requires a query.");
    } else if (!arg.startsWith("-") && !options.table) options.table = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (options.table && !Object.hasOwn(tables, options.table)) {
    throw new Error(`Unknown table: ${options.table}. Available: ${Object.keys(tables).join(", ")}`);
  }
  if ([options.table, options.sql, options.listTables].filter(Boolean).length > 1) {
    throw new Error("Choose a table, --sql, or --tables.");
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage);
    return;
  }
  const local = options.mode === "local";
  let query = options.sql;
  if (options.table) {
    const { columns, order } = tables[options.table];
    query = `SELECT ${columns} FROM public."${options.table}" ORDER BY ${order}${options.all ? "" : ` LIMIT ${options.limit}`};`;
  } else if (options.listTables) query = "\\dt public.*";

  const interactive = !query;
  const psqlArgs = [
    "--no-psqlrc",
    "--pset=pager=off",
    "--pset=null=NULL",
    `--pset=expanded=${options.expanded ? "on" : "auto"}`,
    `--set=PROMPT1=[${options.mode}] %/%R%# `,
    `--set=PROMPT2=[${options.mode}] ... `,
  ];
  if (query) psqlArgs.push("--command", query);
  if (!interactive || !process.stdin.isTTY) psqlArgs.push("--set=ON_ERROR_STOP=1");
  const pgOptions = "-c default_transaction_read_only=on -c timezone=Asia/Seoul -c statement_timeout=10000";

  console.log(`Chajadeurim database: ${options.mode.toUpperCase()}`);
  console.log("Access: read-only by default / Time zone: Asia/Seoul");
  if (interactive) console.log("Commands: \\dt (tables), \\d posts (schema), \\watch 2 (refresh), \\q (exit)\n");
  else if (options.table) console.log(`Table: ${options.table} / Rows: ${options.all ? "all" : `up to ${options.limit}`}\n`);

  let command;
  let args;
  if (local) {
    command = "docker";
    args = [
      "exec", "-i",
      ...(interactive && process.stdin.isTTY && process.stdout.isTTY ? ["-t"] : []),
      "--env", `PGOPTIONS=${pgOptions}`,
      "--env", "PGAPPNAME=chajadb-readonly",
      "--env", "TZ=Asia/Seoul",
      "chajadeurim-postgres-1",
      "psql", "--username=chajadeurim", "--dbname=chajadeurim",
      ...psqlArgs,
    ];
  } else {
    command = "ssh";
    const source = `
      import { spawn } from "node:child_process";
      const { psqlArgs, pgOptions, interactive } = JSON.parse(process.argv[1]);
      if (interactive) process.on("SIGINT", () => {});
      const url = new URL(process.env.DATABASE_URL);
      const child = spawn("psql", psqlArgs, {
        stdio: "inherit",
        env: {
          ...process.env,
          PGHOST: url.hostname,
          PGPORT: url.port || "5432",
          PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
          PGUSER: decodeURIComponent(url.username),
          PGPASSWORD: decodeURIComponent(url.password),
          PGSSLMODE: url.searchParams.get("sslmode") || "prefer",
          PGOPTIONS: pgOptions,
          PGAPPNAME: "chajadb-readonly",
          TZ: "Asia/Seoul",
        },
      });
      child.once("error", (error) => {
        console.error("Could not start psql: " + error.message);
        process.exitCode = 1;
      });
      child.once("close", (code) => { process.exitCode = code ?? 1; });
    `;
    args = remoteNodeArgs(source, { psqlArgs, pgOptions, interactive }, {
      tty: interactive && process.stdin.isTTY && process.stdout.isTTY,
    });
  }
  const child = spawn(command, args, { stdio: "inherit" });
  if (interactive) process.on("SIGINT", () => {});
  child.once("error", (error) => {
    console.error(`Could not open the database console: ${error.message}`);
    process.exitCode = 1;
  });
  child.once("close", (code) => { process.exitCode = code ?? 1; });
  process.once("SIGTERM", () => child.kill("SIGTERM"));
}

try {
  main();
} catch (error) {
  console.error(`Database console error: ${error.message}\nRun chajadb --help for usage.`);
  process.exitCode = 1;
}
