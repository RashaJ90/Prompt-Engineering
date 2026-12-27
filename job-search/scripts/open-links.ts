import { spawn } from "node:child_process";
import { cleanListingUrl } from "../bot/lib/jobs.js";
import { hostAllowed } from "../bot/lib/sources.js";

export type OpenResult = {
  opened: string[];
  skipped: string[];
  reason: string | null;
};

export function listingUrls(text: string): string[] {
  const found = text.match(/https?:\/\/[^\s)\]>'"]+/g) ?? [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of found) {
    const cleaned = cleanListingUrl(raw.replace(/[.,;:]+$/, ""));
    if (!cleaned) continue;
    let host: string;
    try {
      host = new URL(cleaned).hostname.toLowerCase();
    } catch {
      continue;
    }
    if (!hostAllowed(host)) continue;
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);
    unique.push(cleaned);
  }
  return unique;
}

export async function openListingUrls(
  urls: string[],
  options: { dryRun?: boolean; platform?: NodeJS.Platform } = {},
): Promise<OpenResult> {
  const allowed = listingUrls(urls.join("\n"));
  const skipped = urls.filter((url) => !allowed.includes(cleanListingUrl(url) ?? url));
  const platform = options.platform ?? process.platform;
  if (allowed.length === 0) {
    return { opened: [], skipped, reason: "no allowed listing links" };
  }
  if (options.dryRun) {
    return { opened: [], skipped: [...skipped, ...allowed], reason: "dry-run" };
  }
  if (platform !== "darwin") {
    return {
      opened: [],
      skipped: [...skipped, ...allowed],
      reason: "browser open runs only on macOS",
    };
  }

  await new Promise<void>((resolve, reject) => {
    const child = spawn("open", allowed, { stdio: "ignore" });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`open exited ${code ?? "null"}`));
    });
  });
  return { opened: allowed, skipped, reason: null };
}
