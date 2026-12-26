import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  TARGET_ROLES,
  keepExperience,
  keepRecent,
  matchesTargetRole,
  type JobListing,
  type SourceError,
} from "../lib/jobs.js";
import { searchSources } from "../lib/sources.js";

const Role = z.enum(TARGET_ROLES);

type SearchResult = {
  jobs: JobListing[];
  dropped: number;
  errors: SourceError[];
};

export default defineTool({
  description:
    "Search Israel job boards and company career pages for Data Scientist, AI Engineer, Business Analyst, and AI Project Manager. Keeps experience bands that include 4 or 5 years and listings posted less than 24 hours ago. Drops a listing when the posted time is missing or older than 24 hours. Records a source error when a site blocks the unauthenticated fetch, and continues with the other sources. Returns title, company, link, location, source, experience, postedAt, and a short snippet. Listing links have tracking parameters removed. LinkedIn is not searched.",
  inputSchema: z.object({
    roles: z.array(Role).min(1).optional(),
    limitPerRole: z.number().int().min(1).max(12).optional(),
  }),
  effect: "read",
  async execute({ roles, limitPerRole }): Promise<SearchResult> {
    const wanted = roles ?? [...TARGET_ROLES];
    const cap = limitPerRole ?? 8;
    const found = await searchSources(wanted, cap);
    const jobs: JobListing[] = [];
    let dropped = 0;

    for (const job of found.jobs) {
      if (!wanted.includes(job.role) && !matchesTargetRole(job.title)) {
        dropped += 1;
        continue;
      }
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

    const errors: SourceError[] = found.errors.map((error) => ({
      source: error.source,
      role: wanted[0] ?? "Data Scientist",
      error: error.error,
    }));

    return { jobs: dedupe(jobs), dropped, errors };
  },
});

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
