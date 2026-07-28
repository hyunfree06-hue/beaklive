/**
 * Cleanup orphan IVS channels named somgo-*.
 *
 * Usage:
 *   pnpm tsx scripts/cleanup-ivs.ts           # dry-run
 *   pnpm tsx scripts/cleanup-ivs.ts --delete  # delete
 */

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

import {
  DeleteChannelCommand,
} from "@aws-sdk/client-ivs";

import {
  createIvsLowLatencyClient,
  listSomgoChannels,
} from "../lib/ivs";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

async function main() {
  loadEnvLocal();
  const shouldDelete = process.argv.includes("--delete");

  const channels = await listSomgoChannels();

  if (channels.length === 0) {
    console.log("No somgo-* IVS channels found.");
    return;
  }

  console.log(`Found ${channels.length} channel(s):`);
  for (const ch of channels) {
    console.log(` - ${ch.name}\n   ${ch.arn}`);
  }

  if (!shouldDelete) {
    console.log("\nDry-run only. Re-run with --delete to remove these channels.");
    return;
  }

  const ivs = createIvsLowLatencyClient();
  for (const ch of channels) {
    try {
      await ivs.send(new DeleteChannelCommand({ arn: ch.arn }));
      console.log(`Deleted ${ch.name}`);
    } catch (error) {
      console.error(`Failed to delete ${ch.name}:`, error);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
