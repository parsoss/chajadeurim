#!/usr/bin/env node

import { spawn } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdtempSync,
  openSync,
} from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const projectDir = dirname(import.meta.dirname);
const backendDir = join(projectDir, "backend");
const logDir = mkdtempSync(join(tmpdir(), "chajaon-"));
const children = new Set();
let stopping = false;

function portNumber(value, fallback) {
  const port = Number(value ?? fallback);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Ports must be integers between 1 and 65535.");
  }
  return port;
}

async function requireFreePort(port) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", () =>
      reject(new Error(`Port ${port} is already in use. Please stop the existing server.`)),
    );
    server.listen(port, "127.0.0.1", () => server.close(resolve));
  });
}

function launch(command, args, env, cwd = projectDir, logPath) {
  const logFd = logPath ? openSync(logPath, "a", 0o600) : undefined;
  const child = spawn(command, args, {
    cwd,
    env,
    detached: true,
    stdio: logFd === undefined ? "inherit" : ["ignore", logFd, logFd],
  });
  if (logFd !== undefined) closeSync(logFd);
  children.add(child);
  child.once("close", () => children.delete(child));
  return child;
}

async function run(command, args, env, cwd) {
  const child = launch(command, args, env, cwd);
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Failed to run ${command} ${args.join(" ")}.`));
    });
  });
}

function service(name, args, env) {
  const child = launch("npm", args, env, projectDir, join(logDir, `${name}.log`));
  child.once("error", fail);
  child.once("close", (code) => {
    if (!stopping) fail(new Error(`The ${name} server stopped. Exit code: ${code}`));
  });
}

async function waitFor(url) {
  const deadline = Date.now() + 180_000;
  while (!stopping && Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      await response.arrayBuffer();
      if (response.ok) return;
    } catch {
      // The development server may still be compiling its first request.
    }
    await delay(500);
  }
  throw new Error(`Timed out waiting for ${url} to be ready.`);
}

async function shutdown(code) {
  if (stopping) return;
  stopping = true;
  const active = [...children];
  const closed = active.map(
    (child) => new Promise((resolve) => child.once("close", resolve)),
  );
  for (const child of active) {
    if (child.pid) {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        // The process may already have exited.
      }
    }
  }
  await Promise.race([Promise.all(closed), delay(5_000)]);
  for (const child of children) {
    if (child.pid) {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        // The process may already have exited.
      }
    }
  }
  if (active.length > 0) {
    console.log("\nChajadeurim web and API servers stopped.");
  }
  process.exit(code);
}

function fail(error) {
  if (stopping) return;
  console.error(`\nStartup failed: ${error.message}\nLogs: ${logDir}`);
  void shutdown(1);
}

process.once("SIGINT", () => void shutdown(0));
process.once("SIGTERM", () => void shutdown(0));

async function main() {
  if (Number(process.versions.node.split(".")[0]) !== 24) {
    throw new Error("Node.js 24 is required. Please use the version specified in .nvmrc.");
  }
  const webPort = portNumber(process.env.CHAJA_WEB_PORT, 3000);
  const apiPort = portNumber(process.env.CHAJA_API_PORT, 4000);
  if (webPort === apiPort) throw new Error("Web and API ports must be different.");
  await Promise.all([requireFreePort(webPort), requireFreePort(apiPort)]);

  const webUrl = `http://localhost:${webPort}`;
  const apiUrl = `http://127.0.0.1:${apiPort}/api`;
  const env = {
    ...process.env,
    COMPOSE_PROGRESS: "plain",
    NODE_ENV: "development",
    HOST: "127.0.0.1",
    PORT: String(apiPort),
    API_URL: apiUrl,
    NEXT_PUBLIC_SITE_URL: webUrl,
    WEB_URL: webUrl,
    DATABASE_URL:
      "postgresql://chajadeurim:local-development-only@127.0.0.1:54329/chajadeurim?schema=public",
    SMTP_URL: "smtp://127.0.0.1:1025",
    MAIL_FROM: "찾아드림 <accounts@local.chajadeurim.test>",
  };

  console.log("Preparing the Chajadeurim local demo environment.");
  if (!existsSync(join(projectDir, "node_modules/next/package.json"))) {
    await run("npm", ["ci"], env);
  }
  if (!existsSync(join(backendDir, "node_modules/prisma/package.json"))) {
    await run("npm", ["ci"], env, backendDir);
  }
  await run("docker", ["compose", "up", "-d", "--wait", "--wait-timeout", "90"], env);
  await run("npm", ["run", "db:migrate:deploy"], env, backendDir);

  const requireBackend = createRequire(join(backendDir, "package.json"));
  const { Client } = requireBackend("pg");
  const db = new Client({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 5_000 });
  let empty;
  try {
    await db.connect();
    const result = await db.query("SELECT NOT EXISTS (SELECT 1 FROM users) AS empty");
    empty = result.rows[0].empty;
  } finally {
    await db.end();
  }
  if (empty) {
    console.log("Setting up categories and demo accounts for the new database.");
    await run("npm", ["run", "db:generate"], env, backendDir);
    await run(
      process.execPath,
      [join(projectDir, "node_modules/tsx/dist/cli.mjs"), "prisma/seed.ts"],
      { ...env, SEED_DEMO_PASSWORD: "ChajaDemo2026!" },
      backendDir,
    );
  }

  console.log("Starting the web and API servers and preparing demo pages.");
  service("api", ["run", "dev:api"], env);
  service("web", ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", String(webPort)], env);
  await waitFor(`${apiUrl}/health`);
  await Promise.all([waitFor(`${webUrl}/login`), waitFor(`${webUrl}/posts`)]);

  console.log(`
Chajadeurim is ready

  Open:               ${webUrl}
  Login:              ${webUrl}/login
  Verification email: http://localhost:8025
  API health:         ${apiUrl}/health

  Stop: Ctrl+C
  Logs: ${logDir}
`);
}

main().catch(fail);
