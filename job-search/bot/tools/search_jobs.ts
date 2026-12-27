import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { CATEGORY_IDS, assignCategory } from "../lib/categories.js";
import {
  SEARCH_QUERIES,
  keepExperience,
  keepRecent,
  type JobListing,
  type SourceError,
} from "../lib/jobs.js";
import { searchSources } from "../lib/sources.js";

const Category = z.enum(CATEGORY_IDS);

type SearchResult = {
  jobs: JobListing[];
  dropped: number;
  errors: SourceError[];
};

export default defineTool({
  description:
    "Search Israel job boards and company career pages for the three AI categories: AI Engineering & Solutions, AI Product & Information Systems, and AI Strategy, Architecture & Transformation. Keeps titles that match those categories, experience bands that include 4 or 5 years, and listings posted less than 24 hours ago. Drops a listing when the posted time is missing or older than 24 hours, or when a usable description does not match that category's selling points. A title that fits two categories is kept in the category whose selling points fit the description better. Records a source error when a site blocks the unauthenticated fetch, and continues with the other sources. Returns title, company, link, location, source, role as the category id, experience, postedAt, and a short snippet. Listing links have tracking parameters removed. LinkedIn is not searched.",
  inputSchema: z.object({
    categories: z.array(Category).min(1).optional(),
    limitPerRole: z.number().int().min(1).max(12).optional(),
  }),
  effect: "read",
  async execute({ categories, limitPerRole }): Promise<SearchResult> {
    const wanted = categories ?? [...CATEGORY_IDS];
    const cap = limitPerRole ?? 4;
    const found = await searchSources([...SEARCH_QUERIES], cap);
    const jobs: JobListing[] = [];
    let dropped = 0;

    for (const job of found.jobs) {
      const category = assignCategory(job.title, job.snippet);
      if (
        !category ||
        !wanted.includes(category) ||
        !keepExperience(job.title, job.experience ?? job.snippet) ||
        !keepRecent(job.postedAt)
      ) {
        dropped += 1;
        continue;
      }
      jobs.push({ ...job, role: category });
    }

    const errors: SourceError[] = found.errors.map((error) => ({
      source: error.source,
      role: wanted[0] ?? "ai-engineering",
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
