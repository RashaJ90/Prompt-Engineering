import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  TARGET_ROLES,
  fetchText,
  keepExperience,
  keepRecent,
  matchesTargetRole,
  roleFromTitle,
  snippetOf,
  stripTags,
  yearsBand,
  type JobListing,
  type SourceError,
  type TargetRole,
} from "../lib/jobs.js";

const Role = z.enum(TARGET_ROLES);

type SearchResult = {
  jobs: JobListing[];
  dropped: number;
  errors: SourceError[];
};

export default defineTool({
  description:
    "Search LinkedIn, Drushim, and JobMaster for Israel roles: Data Scientist, AI Engineer, Business Analyst, and AI Project Manager. Keeps experience bands that include 4 or 5 years and listings posted less than 24 hours ago. Drops a listing when the posted time is missing or older than 24 hours. Returns title, company, link, location, source, experience, postedAt, and a short snippet.",
  inputSchema: z.object({
    roles: z.array(Role).min(1).optional(),
    limitPerRole: z.number().int().min(1).max(12).optional(),
  }),
  effect: "read",
  async execute({ roles, limitPerRole }): Promise<SearchResult> {
    const wanted = roles ?? [...TARGET_ROLES];
    const cap = limitPerRole ?? 8;
    const jobs: JobListing[] = [];
    const errors: SourceError[] = [];
    let dropped = 0;

    for (const role of wanted) {
      const boards = await Promise.allSettled([
        searchLinkedIn(role, cap),
        searchDrushim(role, cap),
        searchJobMaster(role, cap),
      ]);
      const names = ["linkedin", "drushim", "jobmaster"] as const;
      for (const [index, result] of boards.entries()) {
        if (result.status === "rejected") {
          errors.push({
            source: names[index],
            role,
            error: result.reason instanceof Error ? result.reason.message : String(result.reason),
          });
          continue;
        }
        for (const job of result.value) {
          if (
            !matchesTargetRole(job.title) ||
            !keepExperience(job.title, job.experience ?? job.snippet) ||
            !keepRecent(job.postedAt)
          ) {
            dropped += 1;
            continue;
          }
          jobs.push(job);
        }
      }
    }

    return { jobs: dedupe(jobs), dropped, errors };
  },
});

async function searchLinkedIn(role: TargetRole, cap: number): Promise<JobListing[]> {
  const url =
    "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?" +
    new URLSearchParams({
      keywords: role,
      location: "Israel",
      f_TPR: "r86400",
      start: "0",
    }).toString();
  const html = await fetchText(url);
  const cards = html.split(/data-entity-urn="urn:li:jobPosting:/).slice(1);
  const listings: JobListing[] = [];
  for (const card of cards) {
    if (listings.length >= cap) break;
    const id = card.match(/^(\d+)/)?.[1];
    const title = card.match(/base-search-card__title[^>]*>([\s\S]*?)<\/h3>/)?.[1];
    const company = card.match(
      /base-search-card__subtitle[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/,
    )?.[1];
    const location = card.match(/job-search-card__location[^>]*>([\s\S]*?)<\/span>/)?.[1];
    const link =
      card.match(/href="(https:\/\/(?:il\.)?linkedin\.com\/jobs\/view\/[^"?]+)/)?.[1] ??
      (id ? `https://www.linkedin.com/jobs/view/${id}` : null);
    const postedAt = card.match(/<time[^>]*>([\s\S]*?)<\/time>/)?.[1] ?? null;
    if (!title || !company || !link) continue;
    if (!keepRecent(postedAt ? stripTags(postedAt) : null)) continue;
    const cleanTitle = stripTags(title);
    let experience: string | null = null;
    let snippet = cleanTitle;
    if (id) {
      try {
        const detail = await fetchText(
          `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${id}`,
        );
        const body =
          detail.match(/show-more-less-html__markup[^>]*>([\s\S]*?)<\/div>/)?.[1] ??
          detail;
        experience = yearsBand(stripTags(detail)).label;
        snippet = snippetOf(body);
      } catch {
        experience = null;
      }
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    listings.push({
      title: cleanTitle,
      company: stripTags(company),
      link: link.split("?")[0] ?? link,
      location: location ? stripTags(location) : "Israel",
      source: "linkedin",
      role: roleFromTitle(cleanTitle, role),
      experience,
      postedAt: postedAt ? stripTags(postedAt) : null,
      snippet,
    });
  }
  return listings;
}

async function searchDrushim(role: TargetRole, cap: number): Promise<JobListing[]> {
  const url = `https://www.drushim.co.il/jobs/search/${encodeURIComponent(role)}/`;
  const html = await fetchText(url);
  const raw = html.match(/id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!raw) throw new Error("Drushim search page had no job data");
  const data = JSON.parse(raw) as {
    props?: {
      pageProps?: {
        dehydratedState?: {
          queries?: Array<{
            state?: {
              data?: {
                pages?: Array<{
                  jobs?: Array<{
                    title?: string;
                    companyName?: string;
                    city?: string;
                    experience?: string;
                    description?: string;
                    jobUrl?: string;
                    publishedAt?: string;
                    publishedAtIso?: string;
                  }>;
                }>;
              };
            };
          }>;
        };
      };
    };
  };
  const queries = data.props?.pageProps?.dehydratedState?.queries ?? [];
  const page = queries
    .map((query) => query.state?.data?.pages?.[0])
    .find((item) => Array.isArray(item?.jobs));
  const rows = page?.jobs ?? [];
  const listings: JobListing[] = [];
  for (const row of rows) {
    if (listings.length >= cap) break;
    if (!row.title || !row.companyName || !row.jobUrl) continue;
    const postedAt = row.publishedAt ?? null;
    if (!keepRecent(postedAt)) continue;
    const experience = row.experience ?? yearsBand(row.description).label;
    listings.push({
      title: stripTags(row.title),
      company: stripTags(row.companyName),
      link: row.jobUrl.startsWith("http")
        ? row.jobUrl
        : `https://www.drushim.co.il${row.jobUrl}`,
      location: row.city ? stripTags(row.city) : "Israel",
      source: "drushim",
      role: roleFromTitle(row.title, role),
      experience,
      postedAt,
      snippet: snippetOf(row.description ?? row.title),
    });
  }
  return listings;
}

async function searchJobMaster(role: TargetRole, cap: number): Promise<JobListing[]> {
  const url = `https://www.jobmaster.co.il/jobs/?q=${encodeURIComponent(role)}`;
  const html = await fetchText(url);
  const articles = html.split(/<article[^>]*id="misra(\d+)"/).slice(1);
  const listings: JobListing[] = [];
  for (let index = 0; index < articles.length; index += 2) {
    if (listings.length >= cap) break;
    const key = articles[index];
    const card = articles[index + 1] ?? "";
    if (!key) continue;
    const title = card.match(/class="CardHeader[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1];
    const company =
      card.match(/CompanyNameLink[\s\S]*?<span>([\s\S]*?)<\/span>/)?.[1] ??
      card.match(/ByTitle">([\s\S]*?)<\/span>/)?.[1];
    const location = card.match(/class="jobLocation"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1];
    if (!title) continue;
    const body = card.slice(card.indexOf(">") + 1);
    const postedAt =
      stripTags(card).match(/פורסם\s+לפני\s+\d+\s+\S+|פורסם\s+לפני\s+\S+|פורסם\s+\d{1,2}\/\d{1,2}\/\d{2,4}/)?.[0] ??
      null;
    if (!keepRecent(postedAt)) continue;
    listings.push({
      title: stripTags(title),
      company: company ? stripTags(company) : "Unknown",
      link: `https://www.jobmaster.co.il/jobs/checknum.asp?key=${key}`,
      location: location ? stripTags(location) : "Israel",
      source: "jobmaster",
      role: roleFromTitle(stripTags(title), role),
      experience: yearsBand(stripTags(body)).label,
      postedAt,
      snippet: snippetOf(body),
    });
  }
  return listings;
}

function dedupe(jobs: JobListing[]): JobListing[] {
  const seen = new Set<string>();
  const unique: JobListing[] = [];
  for (const job of jobs) {
    const key = `${job.title.toLowerCase()}|${job.company.toLowerCase()}`;
    if (seen.has(key) || seen.has(job.link)) continue;
    seen.add(key);
    seen.add(job.link);
    unique.push(job);
  }
  return unique;
}
