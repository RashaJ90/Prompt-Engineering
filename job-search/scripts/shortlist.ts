import { spawn } from "node:child_process";
import { listingUrls, openListingUrls } from "./open-links.js";

const MESSAGE =
  "Give me a ranked shortlist of matching jobs in Israel. Search the three categories: AI Engineering & Solutions, AI Product & Information Systems, and AI Strategy, Architecture & Transformation. Match each category's titles and selling points. Keep 4+ or 5+ years and listings posted less than 24 hours ago. Do not use LinkedIn. Return the three category headings, and under each heading list the job links found for that category. A job appears in one best-fit category. Keep a one-line fit reason when it still fits.";

type RunJson = {
  ok?: boolean;
  reply?: string;
  trajectory?: unknown;
};

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const run = await runAgent(dryRun);
  if (run.stdout) process.stdout.write(run.stdout.endsWith("\n") ? run.stdout : `${run.stdout}\n`);
  if (run.code !== 0) {
    process.exit(run.code ?? 1);
  }

  const text = replyText(run.stdout);
  const urls = listingUrls(text);
  const result = await openListingUrls(urls, { dryRun });
  if (result.opened.length > 0) {
    console.error(`Opened ${result.opened.length} shortlist links in the default browser.`);
  } else if (result.reason) {
    console.error(`Did not open links: ${result.reason}.`);
    for (const url of urls) console.error(url);
  }
}

async function runAgent(dryRun: boolean): Promise<{ code: number | null; stdout: string }> {
  const args = [
    "--yes",
    "@grok/agent-sdk@0.8.4",
    "run",
    "--dir",
    ".",
    "--message",
    MESSAGE,
    "--json",
  ];
  if (dryRun) args.push("--dry-run");

  return await new Promise((resolve, reject) => {
    const child = spawn("npx", args, { stdio: ["ignore", "pipe", "inherit"] });
    let stdout = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("exit", (code) => resolve({ code, stdout }));
  });
}

function replyText(stdout: string): string {
  try {
    const parsed = JSON.parse(stdout) as RunJson;
    if (typeof parsed.reply === "string" && parsed.reply.trim()) return parsed.reply;
    return collectStrings(parsed.trajectory ?? parsed).join("\n");
  } catch {
    return stdout;
  }
}

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
}

await main();
