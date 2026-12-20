import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { fetchText, snippetOf, stripTags, yearsBand } from "../lib/jobs.js";

type JobDetail = {
  link: string;
  title: string | null;
  company: string | null;
  experience: string | null;
  yearsMin: number | null;
  yearsMax: number | null;
  excerpt: string;
};

export default defineTool({
  description:
    "Fetch one job posting URL from LinkedIn, Drushim, or JobMaster and return title, company, experience years, and a short excerpt. Use this when search_jobs left years or fit details empty.",
  inputSchema: z.object({
    url: z.string().url(),
  }),
  effect: "read",
  async execute({ url }): Promise<JobDetail> {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (
      host !== "linkedin.com" &&
      host !== "il.linkedin.com" &&
      host !== "drushim.co.il" &&
      host !== "jobmaster.co.il"
    ) {
      throw new Error("fetch_job only reads LinkedIn, Drushim, or JobMaster posting URLs");
    }

    const html = await fetchText(linkedinGuestUrl(url) ?? url);
    const description = descriptionOf(html);
    const text = stripTags(description ?? html);
    const band = yearsBand(text);
    return {
      link: url,
      title:
        firstMatch(html, /topcard__title[^>]*>([\s\S]*?)<\//) ??
        firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i) ??
        firstMatch(html, /class="CardHeader[^"]*"[^>]*>([^<]+)/) ??
        firstMatch(html, /<title>([\s\S]*?)<\/title>/i) ??
        firstMatch(html, /<h2[^>]*>([\s\S]*?)<\/h2>/i),
      company:
        firstMatch(html, /topcard__org-name-link[^>]*>([\s\S]*?)<\/a>/) ??
        cleanCompany(firstMatch(html, /CompanyNameLink[\s\S]*?<span>([^<]+)<\/span>/)) ??
        firstMatch(html, /ByTitle">([\s\S]*?)<\/span>/) ??
        firstMatch(html, /"hiringOrganization"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/) ??
        firstMatch(html, /companyName"\s*:\s*"([^"]+)"/),
      experience: band.label,
      yearsMin: band.min,
      yearsMax: band.max,
      excerpt: snippetOf(text, 500),
    };
  },
});

function linkedinGuestUrl(url: string): string | null {
  const id = url.match(/jobs\/view\/(?:[^/]*-)?(\d+)/)?.[1];
  if (!id || !/linkedin\.com/.test(url)) return null;
  return `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${id}`;
}

function descriptionOf(html: string): string | null {
  return (
    html.match(/show-more-less-html__markup[^>]*>([\s\S]*?)<\/div>/)?.[1] ??
    html.match(/id="jobRequirementsContent"[^>]*>([\s\S]*?)<\/div>/)?.[1] ??
    html.match(/"description"\s*:\s*"((?:\\.|[^"\\])*)"/)?.[1] ??
    null
  );
}

function firstMatch(html: string, pattern: RegExp): string | null {
  const value = html.match(pattern)?.[1];
  return value ? stripTags(value) : null;
}

function cleanCompany(value: string | null): string | null {
  if (!value) return null;
  return value.replace(/^מעבר למשרות נוספות\s*/, "").trim() || null;
}
