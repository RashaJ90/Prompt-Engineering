import { spawn } from "node:child_process";

const ALLOWED_HOSTS = new Set([
  "drushim.co.il",
  "www.drushim.co.il",
  "jobmaster.co.il",
  "www.jobmaster.co.il",
]);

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
    const cleaned = raw.replace(/[.,;:]+$/, "");
    let url: URL;
    try {
      url = new URL(cleaned);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    const host = url.hostname.toLowerCase();
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) continue;
    if (!ALLOWED_HOSTS.has(host)) continue;
    const href = url.toString();
    if (seen.has(href)) continue;
    seen.add(href);
    unique.push(href);
  }
  return unique;
}

export async function openListingUrls(
  urls: string[],
  options: { dryRun?: boolean; platform?: NodeJS.Platform } = {},
): Promise<OpenResult> {
  const allowed = listingUrls(urls.join("\n"));
  const skipped = urls.filter((url) => !allowed.includes(url));
  const platform = options.platform ?? process.platform;
  if (allowed.length === 0) {
    return { opened: [], skipped, reason: "no Drushim or JobMaster links" };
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
