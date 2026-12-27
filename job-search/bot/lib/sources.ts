import { hebrewSearchTerm, matchesTargetTitle } from "./categories.js";
import {
  cleanListingUrl,
  fetchJson,
  fetchText,
  listing,
  roleFromTitle,
  stripTags,
  yearsBand,
  type JobListing,
  type TargetRole,
} from "./jobs.js";

export type SourceSearch = {
  id: string;
  hosts: string[];
  search: (roles: TargetRole[], cap: number) => Promise<JobListing[]>;
};

const BLOCKED: Array<{ id: string; url: string }> = [
  { id: "machinelearning", url: "https://machinelearning.co.il/jobs/" },
  { id: "secrethunter", url: "https://secrethunter.io/jobs/role/ai?lang=en" },
  { id: "joblim", url: "https://joblim.com/" },
  { id: "goozali", url: "https://goozali.com/he/resources" },
  { id: "alljobs", url: "https://www.alljobs.co.il/" },
  { id: "indeed", url: "https://il.indeed.com/" },
  { id: "glassdoor", url: "https://www.glassdoor.com/Job/israel-jobs-SRCH_IL.0,6_IN119.htm" },
  { id: "gotfriends", url: "https://www.gotfriends.co.il/" },
  { id: "dialog", url: "https://www.dialog.co.il/" },
  { id: "jobinfo", url: "https://www.jobinfo.co.il/" },
  { id: "talentplace", url: "https://talentplace.co.il/" },
  { id: "ibex", url: "https://www.ibex-ai.com/careers/" },
  { id: "cps", url: "https://www.cps.co.il/search_page/?free_text=Data%20Scientist" },
];

export const EGRESS_DOMAINS = [
  "www.drushim.co.il",
  "www.jobmaster.co.il",
  "job-scouter.com",
  "devjobs.co.il",
  "www.jobnet.co.il",
  "b.log-on.com",
  "www.sqlink.com",
  "www.nisha.co.il",
  "ethosia.co.il",
  "www.ors.co.il",
  "g-stat.com",
  "experis.co.il",
  "experiscontent.experis.co.il",
  "www.manpower.co.il",
  "manpowercontent.manpower.co.il",
  "boards-api.greenhouse.io",
  "job-boards.eu.greenhouse.io",
  "boards.greenhouse.io",
  "api.ashbyhq.com",
  "jobs.ashbyhq.com",
  "nym.health",
  "api.eu.lever.co",
  "jobs.eu.lever.co",
  "jobs.paloaltonetworks.com",
  "apply.careers.microsoft.com",
  "careers.microsoft.com",
  "careers.mobileye.com",
  "www.aidoc.com",
  "www.viz.ai",
  "machinelearning.co.il",
  "secrethunter.io",
  "joblim.com",
  "goozali.com",
  "www.alljobs.co.il",
  "il.indeed.com",
  "www.glassdoor.com",
  "www.gotfriends.co.il",
  "www.dialog.co.il",
  "www.jobinfo.co.il",
  "talentplace.co.il",
  "www.ibex-ai.com",
  "briya.com",
  "briya.careers.hibob.com",
  "www.cps.co.il",
  "www.adecco.com",
  "jobs.nvidia.com",
  "www.ibm.com",
  "www-api.ibm.com",
  "careers.ibm.com",
  "careers.qualcomm.com",
  "cybord.ai",
];

export const SOURCE_HOSTS = [
  "drushim.co.il",
  "www.drushim.co.il",
  "jobmaster.co.il",
  "www.jobmaster.co.il",
  "job-scouter.com",
  "www.job-scouter.com",
  "devjobs.co.il",
  "www.devjobs.co.il",
  "jobnet.co.il",
  "www.jobnet.co.il",
  "b.log-on.com",
  "log-on.com",
  "www.log-on.com",
  "sqlink.com",
  "www.sqlink.com",
  "nisha.co.il",
  "www.nisha.co.il",
  "ethosia.co.il",
  "www.ethosia.co.il",
  "ors.co.il",
  "www.ors.co.il",
  "g-stat.com",
  "www.g-stat.com",
  "experis.co.il",
  "www.experis.co.il",
  "experiscontent.experis.co.il",
  "manpower.co.il",
  "www.manpower.co.il",
  "manpowercontent.manpower.co.il",
  "aidoc.com",
  "www.aidoc.com",
  "boards-api.greenhouse.io",
  "boards.greenhouse.io",
  "job-boards.eu.greenhouse.io",
  "viz.ai",
  "www.viz.ai",
  "api.ashbyhq.com",
  "jobs.ashbyhq.com",
  "nym.health",
  "www.nym.health",
  "careers.mobileye.com",
  "api.eu.lever.co",
  "jobs.eu.lever.co",
  "jobs.paloaltonetworks.com",
  "careers.microsoft.com",
  "apply.careers.microsoft.com",
  "machinelearning.co.il",
  "secrethunter.io",
  "api.secrethunter.io",
  "joblim.com",
  "goozali.com",
  "alljobs.co.il",
  "www.alljobs.co.il",
  "il.indeed.com",
  "glassdoor.com",
  "www.glassdoor.com",
  "gotfriends.co.il",
  "www.gotfriends.co.il",
  "dialog.co.il",
  "www.dialog.co.il",
  "jobinfo.co.il",
  "www.jobinfo.co.il",
  "talentplace.co.il",
  "ibex-ai.com",
  "www.ibex-ai.com",
  "briya.com",
  "www.briya.com",
  "briya.careers.hibob.com",
  "cps.co.il",
  "www.cps.co.il",
  "adecco.com",
  "www.adecco.com",
  "jobs.nvidia.com",
  "ibm.com",
  "www.ibm.com",
  "www-api.ibm.com",
  "careers.ibm.com",
  "qualcomm.com",
  "careers.qualcomm.com",
  "cybord.ai",
  "www.cybord.ai",
];

export function hostAllowed(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return SOURCE_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export async function searchSources(
  roles: TargetRole[],
  cap: number,
): Promise<{ jobs: JobListing[]; rawCounts: Record<string, number>; errors: Array<{ source: string; error: string }> }> {
  const jobs: JobListing[] = [];
  const rawCounts: Record<string, number> = {};
  const errors: Array<{ source: string; error: string }> = [];
  const tasks = [
    ...PARSERS.map((source) => ({
      id: source.id,
      run: () => source.search(roles, cap),
    })),
    ...BLOCKED.map((source) => ({
      id: source.id,
      run: () => probeBlocked(source.id, source.url),
    })),
  ];

  const results = await mapPool(tasks, 5, async (task) => {
    try {
      const found = await task.run();
      return { id: task.id, found, error: null as string | null };
    } catch (error) {
      return {
        id: task.id,
        found: [] as JobListing[],
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });

  for (const result of results) {
    rawCounts[result.id] = result.found.length;
    if (result.error) errors.push({ source: result.id, error: result.error });
    jobs.push(...result.found);
  }
  return { jobs, rawCounts, errors };
}

const PARSERS: SourceSearch[] = [
  { id: "drushim", hosts: ["drushim.co.il"], search: searchDrushim },
  { id: "jobmaster", hosts: ["jobmaster.co.il"], search: searchJobMaster },
  { id: "job-scouter", hosts: ["job-scouter.com"], search: searchJobScouter },
  { id: "devjobs", hosts: ["devjobs.co.il"], search: searchDevJobs },
  { id: "jobnet", hosts: ["jobnet.co.il"], search: searchJobnet },
  { id: "logon", hosts: ["log-on.com"], search: searchLogon },
  { id: "sqlink", hosts: ["sqlink.com"], search: searchSqlink },
  { id: "nisha", hosts: ["nisha.co.il"], search: searchNisha },
  { id: "ethosia", hosts: ["ethosia.co.il"], search: searchEthosia },
  { id: "ors", hosts: ["ors.co.il"], search: searchOrs },
  { id: "gstat", hosts: ["g-stat.com"], search: searchGstat },
  { id: "experis", hosts: ["experis.co.il"], search: (roles, cap) => searchGraphqlBoard("experis", "https://experiscontent.experis.co.il/graphql", "https://experis.co.il", roles, cap) },
  { id: "manpower", hosts: ["manpower.co.il"], search: (roles, cap) => searchGraphqlBoard("manpower", "https://manpowercontent.manpower.co.il/graphql", "https://www.manpower.co.il", roles, cap) },
  { id: "aidoc", hosts: ["aidoc.com"], search: searchAidoc },
  { id: "vizai", hosts: ["viz.ai"], search: searchViz },
  { id: "nym", hosts: ["nym.health"], search: searchNym },
  { id: "mobileye", hosts: ["mobileye.com"], search: searchMobileye },
  { id: "paloalto", hosts: ["paloaltonetworks.com"], search: searchPaloAlto },
  { id: "microsoft", hosts: ["microsoft.com"], search: searchMicrosoft },
  { id: "briya", hosts: ["briya.com", "hibob.com"], search: searchBriya },
  { id: "adecco", hosts: ["adecco.com"], search: searchAdecco },
  { id: "nvidia", hosts: ["jobs.nvidia.com"], search: searchNvidia },
  { id: "ibm", hosts: ["ibm.com", "careers.ibm.com"], search: searchIbm },
  { id: "qualcomm", hosts: ["qualcomm.com", "careers.qualcomm.com"], search: searchQualcomm },
  { id: "cybord", hosts: ["cybord.ai"], search: searchCybord },
];

async function probeBlocked(id: string, url: string): Promise<JobListing[]> {
  const html = await fetchText(url);
  if (looksBlocked(html) || html.length < 500 || /http-equiv="refresh"/i.test(html)) {
    throw new Error(`unauthenticated fetch blocked for ${url}`);
  }
  if (id === "secrethunter") {
    throw new Error("Secret Hunter job search requires verification; the public page has no listings");
  }
  if (id === "cps") {
    throw new Error(`${id} page loaded but no job listings were present in the unauthenticated response`);
  }
  throw new Error(`${id} returned a page without usable job listings`);
}

function looksBlocked(html: string): boolean {
  return /radware|captcha|access denied|bot detection|verification required/i.test(html) && html.length < 200000;
}

async function searchDrushim(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const url = `https://www.drushim.co.il/jobs/search/${encodeURIComponent(role)}/`;
    const html = await fetchText(url);
    const raw = html.match(/id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
    if (!raw) throw new Error("Drushim search page had no job data");
    const data = JSON.parse(raw) as {
      props?: {
        pageProps?: {
          dehydratedState?: {
            queries?: Array<{
              state?: { data?: { pages?: Array<{ jobs?: Array<Record<string, string>> }> } };
            }>;
          };
        };
      };
    };
    const queries = data.props?.pageProps?.dehydratedState?.queries ?? [];
    const page = queries.map((query) => query.state?.data?.pages?.[0]).find((item) => Array.isArray(item?.jobs));
    let kept = 0;
    for (const row of page?.jobs ?? []) {
      if (kept >= cap) break;
      if (!row.title || !row.companyName || !row.jobUrl) continue;
      const link = row.jobUrl.startsWith("http") ? row.jobUrl : `https://www.drushim.co.il${row.jobUrl}`;
      const item = listing({
        title: row.title,
        company: row.companyName,
        link,
        location: row.city || "Israel",
        source: "drushim",
        role: roleFromTitle(row.title, role),
        experience: row.experience ?? yearsBand(row.description).label,
        postedAt: row.publishedAt ?? null,
        snippet: row.description ?? row.title,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchJobMaster(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const html = await fetchText(`https://www.jobmaster.co.il/jobs/?q=${encodeURIComponent(role)}`);
    const articles = html.split(/<article[^>]*id="misra(\d+)"/).slice(1);
    let kept = 0;
    for (let index = 0; index < articles.length; index += 2) {
      if (kept >= cap) break;
      const key = articles[index];
      const card = articles[index + 1] ?? "";
      if (!key) continue;
      const title = card.match(/class="CardHeader[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1];
      const company =
        card.match(/CompanyNameLink[\s\S]*?<span>([\s\S]*?)<\/span>/)?.[1] ??
        card.match(/ByTitle">([\s\S]*?)<\/span>/)?.[1];
      const location = card.match(/class="jobLocation"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1];
      if (!title) continue;
      const postedAt =
        stripTags(card).match(/פורסם\s+לפני\s+\d+\s+\S+|פורסם\s+לפני\s+\S+|פורסם\s+\d{1,2}\/\d{1,2}\/\d{2,4}/)?.[0] ??
        null;
      const item = listing({
        title,
        company: company ?? "Unknown",
        link: `https://www.jobmaster.co.il/jobs/checknum.asp?key=${key}`,
        location: location ?? "Israel",
        source: "jobmaster",
        role: roleFromTitle(stripTags(title), role),
        experience: yearsBand(stripTags(card)).label,
        postedAt,
        snippet: card,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchJobScouter(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const html = await fetchText(`https://job-scouter.com/en/search?q=${encodeURIComponent(role)}`);
    const cards = html.match(/<article class="jcard"[\s\S]*?<\/article>/g) ?? [];
    if (cards.length === 0) continue;
    let kept = 0;
    for (const card of cards) {
      if (kept >= cap) break;
      const href = card.match(/href="(\/en\/jobs\/\d+)"/)?.[1];
      const title = card.match(/jcard-title[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1];
      const company = card.match(/jcard-co[^>]*>([\s\S]*?)<\/a>/)?.[1];
      const location = card.match(/jcard-loc-link[^>]*>([\s\S]*?)<\/a>/)?.[1];
      const timed = [...card.matchAll(/<time datetime="([^"]+)">([^<]*)<\/time>/g)];
      const precise = timed.find((item) => item[1]?.includes("T"));
      if (!href || !title) continue;
      const item = listing({
        title,
        company: company ?? "Unknown",
        link: `https://job-scouter.com${href}`,
        location: location ?? "Israel",
        source: "job-scouter",
        role: roleFromTitle(stripTags(title), role),
        postedAt: precise?.[1] ?? precise?.[2] ?? timed[0]?.[2] ?? null,
        snippet: card,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchDevJobs(_roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const html = await fetchText("https://devjobs.co.il/public/jobs-grid?developerTypes=AI%2FML");
  const cards = html.split('class="card-grid-2').slice(1);
  if (cards.length === 0) throw new Error("DevJobs grid had no listing cards");
  const listings: JobListing[] = [];
  for (const card of cards) {
    if (listings.length >= cap * 2) break;
    const title = card.match(/class="name-job"[^>]*>([\s\S]*?)<\/a>/)?.[1];
    const company = card.match(/class="profession[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1];
    const href = card.match(/href="(https:\/\/devjobs\.co\.il\/public\/job-details\/\d+)"/)?.[1];
    const location = card.match(/class="location-small">([\s\S]*?)<\/span>/)?.[1];
    const postedAt = card.match(/class="card-time">([\s\S]*?)<\/span>/)?.[1] ?? null;
    const years = card.match(/(\d+)\s*Years/)?.[0] ?? null;
    if (!title || !href) continue;
    const item = listing({
      title,
      company: company ?? "Unknown",
      link: href,
      location: location ?? "Israel",
      source: "devjobs",
      role: roleFromTitle(stripTags(title), "AI Engineer"),
      experience: years,
      postedAt,
      snippet: card,
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchJobnet(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const html = await fetchText(`https://www.jobnet.co.il/jobs?q=${encodeURIComponent(role)}`);
    const blocks = html.split(/href='\/jobs\?positionid=/).slice(1);
    let kept = 0;
    for (const block of blocks) {
      if (kept >= cap) break;
      const id = block.match(/^(\d+)/)?.[1];
      const title = block.match(/itemprop="title"\s*>([\s\S]*?)<\/h2>/)?.[1];
      const company = block.match(/itemprop="hiringOrganization"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1];
      const postedAt = block.match(/itemprop="datePosted">([\s\S]*?)<\/p>/)?.[1] ?? null;
      if (!id || !title) continue;
      const item = listing({
        title,
        company: company ?? "Unknown",
        link: `https://www.jobnet.co.il/jobs?positionid=${id}`,
        location: "Israel",
        source: "jobnet",
        role: roleFromTitle(stripTags(title), role),
        postedAt,
        snippet: block.slice(0, 500),
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  if (listings.length === 0) throw new Error("Jobnet returned no listing cards");
  return listings;
}

async function searchLogon(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const html = await fetchText(`https://b.log-on.com/?s=${encodeURIComponent(role)}`);
    const articles = html.match(/<article[^>]*type-job[\s\S]*?<\/article>/g) ?? [];
    let kept = 0;
    for (const article of articles) {
      if (kept >= cap) break;
      const href = article.match(/href="(https:\/\/b\.log-on\.com\/job\/[^"]+)"/)?.[1];
      const title = article.match(/entry-title[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1];
      let postedAt = article.match(/datetime="([^"]+)"/)?.[1] ?? null;
      if (!href || !title) continue;
      if (!postedAt && matchesTargetRoleSafe(title)) {
        const page = await fetchText(href);
        postedAt = page.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1] ?? null;
      }
      const item = listing({
        title,
        company: "Log-on",
        link: href,
        location: "Israel",
        source: "logon",
        role: roleFromTitle(stripTags(title), role),
        postedAt,
        snippet: article,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchSqlink(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const pages = [
    "https://www.sqlink.com/career/data-big-data-bi/",
    "https://www.sqlink.com/career/ai-artificial-intelligence/",
  ];
  const listings: JobListing[] = [];
  for (const page of pages) {
    const html = await fetchText(page);
    const cards = html.split('class="positionItem"').slice(1);
    for (const card of cards) {
      if (listings.length >= cap * roles.length) break;
      const href = card.match(/href="(https:\/\/www\.sqlink\.com\/career\/[^"]+)"/)?.[1];
      const title = card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1];
      if (!href || !title) continue;
      const item = listing({
        title,
        company: "SQLink",
        link: href,
        location: "Israel",
        source: "sqlink",
        role: roleFromTitle(stripTags(title), roles[0] ?? "AI Engineer"),
        postedAt: card.match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0] ?? null,
        snippet: card,
      });
      if (item) listings.push(item);
    }
  }
  return listings;
}

async function searchNisha(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    let html = "";
    try {
      html = await fetchText(`https://www.nisha.co.il/?s=${encodeURIComponent(role)}`);
    } catch {
      continue;
    }
    const cards = html.split('class="item-job').slice(1);
    let kept = 0;
    for (const card of cards) {
      if (kept >= cap) break;
      const href = card.match(/href="(https:\/\/www\.nisha\.co\.il\/job\/\d+\/)"/)?.[1];
      const title = card.match(/class="job-title"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1];
      if (!href || !title) continue;
      const item = listing({
        title,
        company: "Nisha",
        link: href,
        location: "Israel",
        source: "nisha",
        role: roleFromTitle(stripTags(title), role),
        postedAt: stripTags(card).match(/\d{1,2}\/\d{1,2}\/\d{4}/)?.[0] ?? null,
        snippet: card,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchEthosia(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const xml = await fetchText(`https://ethosia.co.il/search/${encodeURIComponent(role)}/feed/rss2/`);
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
    let kept = 0;
    for (const itemXml of items) {
      if (kept >= cap) break;
      const title = itemXml.match(/<title>([\s\S]*?)<\/title>/)?.[1];
      const link = itemXml.match(/<link>([\s\S]*?)<\/link>/)?.[1];
      const postedAt = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? null;
      const description = itemXml.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? title ?? "";
      if (!title || !link) continue;
      const item = listing({
        title: decodeXml(title),
        company: "Ethosia",
        link: link.trim(),
        location: "Israel",
        source: "ethosia",
        role: roleFromTitle(decodeXml(title), role),
        postedAt,
        snippet: description,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchOrs(_roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const html = await fetchText("https://www.ors.co.il/");
  const headings = [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((match) => stripTags(match[1] ?? ""));
  if (!html.includes("/job/")) throw new Error("ORS homepage had no job links");
  const listings: JobListing[] = [];
  for (let index = 0; index < headings.length; index += 1) {
    if (listings.length >= cap * 2) break;
    const heading = headings[index] ?? "";
    const id = heading.match(/(\d{4,})/)?.[1];
    const title = headings[index + 1];
    if (!id || !title || title.includes("מספר משרה")) continue;
    const item = listing({
      title,
      company: "ORS",
      link: `https://www.ors.co.il/job/${id}/`,
      location: "Israel",
      source: "ors",
      role: roleFromTitle(title, "AI Business Analyst"),
      postedAt: null,
      snippet: title,
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchGstat(_roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const html = await fetchText("https://g-stat.com/careers/");
  const titles = [...html.matchAll(/class="job-title"[^>]*>([\s\S]*?)<\/div>/g)];
  if (titles.length === 0) throw new Error("G-Stat careers page had no job titles");
  const listings: JobListing[] = [];
  for (const match of titles) {
    if (listings.length >= cap * 2) break;
    const title = stripTags(match[1] ?? "");
    const after = html.slice(match.index ?? 0, (match.index ?? 0) + 2500);
    const href =
      after.match(/https:\/\/g-stat\.com\/jobs\/[^"'&\s]+/)?.[0] ??
      after.match(/https:\/\/g-stat\.com\/jobs\/[^"']+/)?.[0];
    if (!title || !href) continue;
    const item = listing({
      title,
      company: "G-Stat",
      link: href,
      location: "Israel",
      source: "gstat",
      role: roleFromTitle(title, "AI Engineer"),
      postedAt: null,
      snippet: after,
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchGraphqlBoard(
  source: string,
  endpoint: string,
  publicBase: string,
  roles: TargetRole[],
  cap: number,
): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const query = `query SearchByFilter($where: RootQueryToJobConnectionWhereArgs) {
          allJob(where: $where, first: 30) {
            nodes { title uri date jobFields { jobdescription } jobAreas { nodes { name } } }
          }
        }`;
    let data = await fetchJson<{
      data?: { allJob?: { nodes?: Array<{ title?: string; uri?: string; date?: string; jobFields?: { jobdescription?: string }; jobAreas?: { nodes?: Array<{ name?: string }> } }> } };
      errors?: Array<{ message?: string }>;
    }>(endpoint, {
      method: "POST",
      body: JSON.stringify({ query, variables: { where: { search: searchTerm(source, role) } } }),
    });
    if (data.errors?.length) throw new Error(data.errors[0]?.message ?? `${source} GraphQL error`);
    if ((data.data?.allJob?.nodes ?? []).length === 0) {
      data = await fetchJson(endpoint, {
        method: "POST",
        body: JSON.stringify({
          query: `query { allJob(first: 40) { nodes { title uri date jobFields { jobdescription } jobAreas { nodes { name } } } } }`,
        }),
      });
    }
    let kept = 0;
    for (const node of data.data?.allJob?.nodes ?? []) {
      if (kept >= cap) break;
      if (!node.title || !node.uri) continue;
      const item = listing({
        title: node.title,
        company: source === "experis" ? "Experis" : "Manpower",
        link: `${publicBase}${node.uri}`,
        location: node.jobAreas?.nodes?.[0]?.name ?? "Israel",
        source,
        role: roleFromTitle(node.title, role),
        experience: yearsBand(node.jobFields?.jobdescription).label,
        postedAt: node.date ?? null,
        snippet: node.jobFields?.jobdescription ?? node.title,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

function searchTerm(source: string, role: TargetRole): string {
  if (source !== "manpower") return role;
  return hebrewSearchTerm(role);
}

async function searchAidoc(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const data = await fetchJson<{
    jobs?: Array<{ title?: string; absolute_url?: string; location?: { name?: string }; first_published?: string; updated_at?: string }>;
  }>("https://boards-api.greenhouse.io/v1/boards/aidocmedical/jobs");
  const listings: JobListing[] = [];
  for (const job of data.jobs ?? []) {
    if (listings.length >= cap * roles.length) break;
    if (!job.title || !job.absolute_url) continue;
    const item = listing({
      title: job.title,
      company: "Aidoc",
      link: job.absolute_url,
      location: job.location?.name ?? "",
      source: "aidoc",
      role: roleFromTitle(job.title, roles[0] ?? "AI Engineer"),
      postedAt: job.first_published ?? null,
      snippet: job.title,
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchViz(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const data = await fetchJson<{
    jobs?: Array<{ title?: string; location?: string; publishedAt?: string; jobUrl?: string; applyUrl?: string }>;
  }>("https://api.ashbyhq.com/posting-api/job-board/viz.ai");
  const listings: JobListing[] = [];
  for (const job of data.jobs ?? []) {
    if (listings.length >= cap * roles.length) break;
    const link = job.jobUrl ?? job.applyUrl;
    if (!job.title || !link) continue;
    const item = listing({
      title: job.title,
      company: "Viz.ai",
      link,
      location: job.location ?? "",
      source: "vizai",
      role: roleFromTitle(job.title, roles[0] ?? "AI Engineer"),
      postedAt: job.publishedAt ?? null,
      snippet: job.title,
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchNym(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const html = await fetchText("https://nym.health/careers/");
  const hrefs = [...html.matchAll(/(?:https?:)?\/\/nym\.health\/job\/co\/tlv\/[^"'\\\s]+/g)].map((match) =>
    match[0].startsWith("//") ? `https:${match[0]}` : match[0],
  );
  const unique = [...new Set(hrefs)];
  if (unique.length === 0) throw new Error("Nym careers page had no Israel job links");
  const listings: JobListing[] = [];
  for (const href of unique) {
    if (listings.length >= cap * roles.length) break;
    const slug = decodeURIComponent(href.split("/").slice(-2, -1)[0] ?? "").replace(/-/g, " ");
    const page = await fetchText(href);
    const title = page.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? slug;
    const postedAt = page.match(/"datePosted"\s*:\s*"([^"]+)"/)?.[1] ?? null;
    const item = listing({
      title: stripTags(title).replace(/^Job opportunity:\s*/i, ""),
      company: "Nym",
      link: href,
      location: "Tel Aviv, Israel",
      source: "nym",
      role: roleFromTitle(slug, roles[0] ?? "AI Engineer"),
      postedAt,
      snippet: page.slice(0, 800),
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchMobileye(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const posts = await fetchJson<
    Array<{
      text?: string;
      hostedUrl?: string;
      createdAt?: number;
      categories?: { location?: string; allLocations?: string[] };
      descriptionPlain?: string;
    }>
  >("https://api.eu.lever.co/v0/postings/mobileye?mode=json");
  const listings: JobListing[] = [];
  for (const post of posts) {
    if (listings.length >= cap * roles.length) break;
    if (!post.text || !post.hostedUrl) continue;
    const location = post.categories?.location ?? post.categories?.allLocations?.[0] ?? "";
    const item = listing({
      title: post.text,
      company: "Mobileye",
      link: post.hostedUrl,
      location,
      source: "mobileye",
      role: roleFromTitle(post.text, roles[0] ?? "AI Engineer"),
      postedAt: post.createdAt ? String(post.createdAt) : null,
      snippet: post.descriptionPlain ?? post.text,
    });
    if (item) listings.push(item);
  }
  return listings;
}

async function searchPaloAlto(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const html = await fetchText(
      `https://jobs.paloaltonetworks.com/en/search-jobs/${encodeURIComponent(role)}/Israel`,
    );
    const hrefs = [...html.matchAll(/href="(\/en\/job\/[^"]+)"/g)].map((match) => match[1] ?? "");
    let kept = 0;
    for (const href of hrefs) {
      if (kept >= cap) break;
      if (!/tel-aviv|petah|jerusalem|herzli|raanana|israel|yokneam/i.test(href)) continue;
      const slug = decodeURIComponent(href.split("/")[4] ?? "").replace(/-/g, " ");
      const item = listing({
        title: slug,
        company: "Palo Alto Networks",
        link: `https://jobs.paloaltonetworks.com${href}`,
        location: "Israel",
        source: "paloalto",
        role: roleFromTitle(slug, role),
        postedAt: null,
        snippet: slug,
      });
      if (!item) continue;
      listings.push(item);
      kept += 1;
    }
  }
  return listings;
}

async function searchBriya(_roles: TargetRole[], _cap: number): Promise<JobListing[]> {
  const html = await fetchText("https://briya.com/careers/");
  const locations = new Map<string, string>();
  for (const block of html.split('class="job"').slice(1)) {
    const title = stripTags(block.match(/job-title">([\s\S]*?)<\/h2>/)?.[1] ?? "");
    const location = stripTags(block.match(/class="location">([\s\S]*?)<\/div>/)?.[1] ?? "");
    if (title) locations.set(title.toLowerCase(), location);
  }

  const xml = await fetchText("https://briya.com/careers/feed/");
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const listings: JobListing[] = [];
  for (const item of items) {
    const title = decodeXml(item.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
    const href = decodeXml(item.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "");
    const guid = decodeXml(item.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)?.[1] ?? "");
    const postedAt = decodeXml(item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "") || null;
    const description = decodeXml(item.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/)?.[1] ?? item);
    if (!title) continue;
    const link =
      href && !/^https:\/\/briya\.careers\.hibob\.com\/jobs\/?$/.test(href) ? href : guid || href;
    const location = locations.get(title.toLowerCase()) || "Israel";
    const job = listing({
      title,
      company: "Briya",
      link,
      location: location || "Tel Aviv",
      source: "briya",
      role: roleFromTitle(title, "AI Engineer"),
      postedAt,
      snippet: description || title,
    });
    if (job) listings.push(job);
  }
  if (listings.length === 0) {
    throw new Error("Briya careers page returned no job listings");
  }
  return listings;
}

async function searchAdecco(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  const seen = new Set<string>();
  const queries = ["Israel", ...roles];
  for (const query of queries) {
    let kept = 0;
    for (let range = 0; range < 30 && kept < cap; range += 10) {
      const data = await fetchJson<{
        jobs?: Array<{
          jobTitle?: string;
          jobLocation?: string;
          countryId?: string;
          jobDescriptionUrl?: string;
          postedDate?: string;
          expDurationTitle?: string;
          description?: string;
        }>;
      }>("https://www.adecco.com/api/data/jobs/summarized", {
        method: "POST",
        body: JSON.stringify({
          baseSearchQuery: "",
          filtersToDisplay: "",
          selectedFilters: "",
          queryString: query,
          range,
          siteName: "AdeccoUS",
          brand: "adecco",
          countryCookie: "US",
          langCookie: "en-US",
        }),
        headers: { referer: "https://www.adecco.com/en-us/job-search" },
      });
      const jobs = data.jobs ?? [];
      if (jobs.length === 0) break;
      for (const row of jobs) {
        if (kept >= cap) break;
        const title = row.jobTitle?.trim();
        const link = row.jobDescriptionUrl;
        if (!title || !link || seen.has(link)) continue;
        const location = [row.jobLocation, row.countryId].filter(Boolean).join(" ");
        const job = listing({
          title,
          company: "Adecco",
          link,
          location,
          source: "adecco",
          role: roleFromTitle(title, query === "Israel" ? "AI Engineer" : query),
          experience: row.expDurationTitle ?? null,
          postedAt: row.postedDate ?? null,
          snippet: row.description ?? title,
        });
        if (!job) continue;
        seen.add(link);
        listings.push(job);
        kept += 1;
      }
    }
  }
  return listings;
}

async function searchNvidia(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  const seen = new Set<string>();
  for (const role of roles) {
    let kept = 0;
    for (let start = 0; start < 30 && kept < cap; start += 10) {
      const data = await fetchJson<{
        data?: {
          positions?: Array<{
            name?: string;
            locations?: string[];
            postedTs?: number;
            positionUrl?: string;
          }>;
        };
      }>(
        `https://jobs.nvidia.com/api/pcsx/search?domain=nvidia.com&location=israel&sort_by=timestamp&start=${start}&num=10&query=${encodeURIComponent(role)}`,
      );
      const positions = data.data?.positions ?? [];
      if (positions.length === 0) break;
      let olderThanDay = false;
      for (const position of positions) {
        if (kept >= cap) break;
        const title = position.name?.trim();
        const path = position.positionUrl;
        if (!title || !path) continue;
        const postedAt =
          typeof position.postedTs === "number"
            ? new Date(position.postedTs * 1000).toISOString()
            : null;
        if (postedAt && Date.now() - Date.parse(postedAt) >= 24 * 60 * 60 * 1000) {
          olderThanDay = true;
        }
        const location = (position.locations ?? []).join("; ");
        if (!/israel/i.test(location)) continue;
        const link = path.startsWith("http") ? path : `https://jobs.nvidia.com${path}`;
        if (seen.has(link)) continue;
        const job = listing({
          title,
          company: "NVIDIA",
          link,
          location,
          source: "nvidia",
          role: roleFromTitle(title, role),
          postedAt,
          snippet: title,
        });
        if (!job) continue;
        seen.add(link);
        listings.push(job);
        kept += 1;
      }
      if (olderThanDay) break;
    }
  }
  if (listings.length === 0) {
    throw new Error("NVIDIA Israel careers search returned no job listings");
  }
  return listings;
}

async function searchCybord(roles: TargetRole[], _cap: number): Promise<JobListing[]> {
  const html = await fetchText("https://cybord.ai/career/");
  const cards = html.match(/<div class="flex-4 box career-[\s\S]*?<\/a>/g) ?? [];
  const listings: JobListing[] = [];
  for (const card of cards) {
    const locationKey = card.match(/data-location="([^"]+)"/)?.[1] ?? "";
    const locationText = stripTags(card.match(/class="location">([^<]+)</)?.[1] ?? "");
    const location = locationText || locationKey;
    if (!/israel/i.test(location) && locationKey.toLowerCase() !== "israel") continue;
    const title = stripTags(card.match(/<h3>([\s\S]*?)<\/h3>/)?.[1] ?? "");
    const href = card.match(/href="(https:\/\/cybord\.ai\/careers\/[^"]+)"/)?.[1];
    if (!title || !href) continue;
    let snippet = title;
    let postedAt: string | null = null;
    try {
      const page = await fetchText(href);
      postedAt = page.match(/article:modified_time" content="([^"]+)"/)?.[1] ?? null;
      const requirements = page.match(/Requirements[\s\S]{0,1500}/)?.[0];
      const body = requirements ?? page.match(/section-career-single[\s\S]*?<\/section>/)?.[0] ?? page;
      snippet = stripTags(body).slice(0, 700) || title;
    } catch {
      snippet = title;
    }
    const job = listing({
      title,
      company: "Cybord",
      link: href,
      location: /israel/i.test(location) ? location : "Israel",
      source: "cybord",
      role: roleFromTitle(title, roles[0] ?? "AI Engineer"),
      postedAt,
      snippet,
    });
    if (job) listings.push(job);
  }
  if (listings.length === 0) {
    throw new Error("Cybord careers page returned no Israel job listings");
  }
  return listings;
}

async function searchQualcomm(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  const seen = new Set<string>();
  const limit = Math.max(cap * roles.length, cap);
  for (let start = 0; start < 40 && listings.length < limit; start += 10) {
    const data = await fetchJson<{
      data?: {
        positions?: Array<{
          name?: string;
          locations?: string[];
          postedTs?: number;
          positionUrl?: string;
        }>;
      };
    }>(
      `https://careers.qualcomm.com/api/pcsx/search?domain=qualcomm.com&location=israel&sort_by=timestamp&start=${start}&num=10`,
    );
    const positions = data.data?.positions ?? [];
    if (positions.length === 0) break;
    for (const position of positions) {
      if (listings.length >= limit) break;
      const title = position.name?.trim();
      const path = position.positionUrl;
      if (!title || !path) continue;
      const location = (position.locations ?? []).join("; ");
      if (!/israel/i.test(location)) continue;
      const link = path.startsWith("http") ? path : `https://careers.qualcomm.com${path}`;
      if (seen.has(link)) continue;
      const postedAt =
        typeof position.postedTs === "number" ? new Date(position.postedTs * 1000).toISOString() : null;
      const job = listing({
        title,
        company: "Qualcomm",
        link,
        location,
        source: "qualcomm",
        role: roleFromTitle(title, roles[0] ?? "AI Engineer"),
        postedAt,
        snippet: title,
      });
      if (!job) continue;
      seen.add(link);
      listings.push(job);
    }
  }
  if (listings.length === 0) {
    throw new Error("Qualcomm Israel careers search returned no job listings");
  }
  return listings;
}

async function searchIbm(roles: TargetRole[], cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  const seen = new Set<string>();
  const queries = ["", ...roles];
  for (const query of queries) {
    const data = await fetchJson<{
      resultset?: {
        searchresults?: {
          searchresultlist?: Array<{
            title?: string;
            url?: string;
            description?: string;
            docattributes?: Array<Record<string, string>>;
          }>;
        };
      };
    }>(
      `https://www-api.ibm.com/search/api/v2/ibmcom/appid/careers/responseFormat/json?scope=careers2&rmdt=ALL&appid=careers&query=${encodeURIComponent(query)}&fr=0&nr=20&page=1&filter=${encodeURIComponent("field_keyword_05:Israel")}`,
    );
    let kept = 0;
    for (const row of data.resultset?.searchresults?.searchresultlist ?? []) {
      if (kept >= cap) break;
      const attrs = Object.assign({}, ...(row.docattributes ?? [])) as Record<string, string>;
      const title = row.title?.trim();
      const link = row.url;
      if (!title || !link || seen.has(link)) continue;
      const country = attrs.country ?? "";
      const place = attrs.field_keyword_19 || attrs.field_keyword_21 || "";
      if (country && country.toLowerCase() !== "il" && !/israel/i.test(`${place} ${attrs.field_keyword_05 ?? ""}`)) {
        continue;
      }
      const location = `${place} Israel`.trim();
      const job = listing({
        title,
        company: "IBM",
        link,
        location,
        source: "ibm",
        role: roleFromTitle(title, query || "AI Engineer"),
        postedAt: attrs.dcdate ?? null,
        snippet: row.description ?? title,
      });
      if (!job) continue;
      seen.add(link);
      listings.push(job);
      kept += 1;
    }
  }
  if (listings.length === 0) {
    throw new Error("IBM Israel careers search returned no job listings");
  }
  return listings;
}

async function searchMicrosoft(roles: TargetRole[], _cap: number): Promise<JobListing[]> {
  const listings: JobListing[] = [];
  for (const role of roles) {
    const html = (
      await fetchText(
        `https://apply.careers.microsoft.com/careers?query=${encodeURIComponent(role)}&location=Israel&domain=microsoft.com&sort_by=relevance`,
      )
    )
      .replace(/&#34;/g, '"')
      .replace(/&quot;/g, '"');
    const blocks = html.match(/"@type":\s*"JobPosting"[\s\S]{0,1800}?"title":\s*"[^"]+"/g) ?? [];
    for (const block of blocks) {
      const title = block.match(/"title":\s*"([^"]+)"/)?.[1];
      const postedAt = block.match(/"datePosted":\s*"([^"]+)"/)?.[1] ?? null;
      const locality = block.match(/"addressLocality":\s*"([^"]+)"/)?.[1] ?? "";
      const country = block.match(/"addressCountry"[\s\S]{0,80}?"name":\s*"([^"]+)"/)?.[1] ?? "";
      const jobUrl = block.match(/"url":\s*"(https:[^"]+)"/)?.[1];
      if (!title) continue;
      const location = `${locality} ${country}`.trim();
      if (location && !/israel/i.test(location) && !/israel/i.test(block)) continue;
      const item = listing({
        title,
        company: "Microsoft",
        link:
          jobUrl ??
          `https://apply.careers.microsoft.com/careers?query=${encodeURIComponent(title)}&location=Israel&domain=microsoft.com`,
        location: location || "Israel",
        source: "microsoft",
        role: roleFromTitle(title, role),
        postedAt,
        snippet: block,
      });
      if (item) listings.push(item);
    }
  }
  if (listings.length === 0) {
    throw new Error(
      "Microsoft careers search returned no job listings in the unauthenticated response",
    );
  }
  return listings;
}

function matchesTargetRoleSafe(title: string): boolean {
  return matchesTargetTitle(title);
}

function decodeXml(value: string): string {
  return stripTags(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"));
}

async function mapPool<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  async function run(): Promise<void> {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index] as T);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

export function allowedListingUrl(url: string): boolean {
  const cleaned = cleanListingUrl(url);
  if (!cleaned) return false;
  try {
    return hostAllowed(new URL(cleaned).hostname);
  } catch {
    return false;
  }
}
