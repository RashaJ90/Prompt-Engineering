export const TARGET_ROLES = [
  "Data Scientist",
  "AI Engineer",
  "Business Analyst",
  "AI Project Manager",
] as const;

export type TargetRole = (typeof TARGET_ROLES)[number];

export type JobListing = {
  title: string;
  company: string;
  link: string;
  location: string;
  source: string;
  role: TargetRole;
  experience: string | null;
  postedAt: string | null;
  snippet: string;
};

export type SourceError = {
  source: string;
  role: TargetRole;
  error: string;
};

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const JUNIOR =
  /\b(junior|intern|internship|student|graduate|entry[- ]level|trainee)\b|ללא נסיון|סטודנט|ג'וניור/i;

export async function fetchText(url: string): Promise<string> {
  let lastError = "request failed";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(url, {
      headers: {
        "user-agent": USER_AGENT,
        accept: "text/html,application/json;q=0.9,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) return await response.text();
    lastError = `${response.status} ${response.statusText} for ${url}`;
    if (response.status !== 429 || attempt === 1) break;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error(lastError);
}

export async function fetchJson<T>(
  url: string,
  init: { method?: string; body?: string; headers?: Record<string, string> } = {},
): Promise<T> {
  const response = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      "user-agent": USER_AGENT,
      accept: "application/json",
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
    body: init.body,
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  return (await response.json()) as T;
}

export function listing(input: {
  title: string;
  company: string;
  link: string;
  location?: string | null;
  source: string;
  role: TargetRole;
  experience?: string | null;
  postedAt?: string | null;
  snippet?: string | null;
}): JobListing | null {
  const link = cleanListingUrl(input.link);
  if (!link || !input.title.trim()) return null;
  const location = input.location?.trim() || "Israel";
  if (!isIsraelLocation(location)) return null;
  return {
    title: stripTags(input.title),
    company: stripTags(input.company) || "Unknown",
    link,
    location: stripTags(location),
    source: input.source,
    role: input.role,
    experience: input.experience ?? yearsBand(input.snippet ?? input.title).label,
    postedAt: input.postedAt ?? null,
    snippet: snippetOf(input.snippet ?? input.title),
  };
}

export function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCharCode(Number(code)),
    )
    .replace(/\s+/g, " ")
    .trim();
}

export function stripTags(value: string): string {
  return decodeHtml(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/<[^>]*$/g, " "),
  );
}

export function matchesTargetRole(title: string): boolean {
  return /data scientist|data science|מדען.?נתונים|ai engineer|machine learning|ml engineer|llm engineer|business analyst|אנליסט(?:\/ית)?\s*עסק|אנליסט עסק|project manager|program manager|מנהל(?:\/ת)?\s*פרויקט/i.test(
    title,
  );
}

export function yearsBand(text: string | null | undefined): {
  min: number | null;
  max: number | null;
  label: string | null;
} {
  if (!text) return { min: null, max: null, label: null };
  const source = decodeHtml(text);
  const range = source.match(
    /(\d+)\s*[-–]\s*(\d+)\s*(?:\+)?\s*(?:years|yrs|שנים|שנה)/i,
  );
  if (range) {
    return {
      min: Number(range[1]),
      max: Number(range[2]),
      label: range[0],
    };
  }
  const plus = source.match(
    /(\d+)\s*\+\s*(?:years|yrs|שנים|שנה)|(?:at least|minimum|לפחות)\s*(\d+)\s*(?:years|yrs|שנים|שנה)?/i,
  );
  if (plus) {
    const min = Number(plus[1] ?? plus[2]);
    return { min, max: min + 4, label: plus[0] };
  }
  const hebrewPlus = source.match(/(\d+)\s*שנים ומעלה/);
  if (hebrewPlus) {
    const min = Number(hebrewPlus[1]);
    return { min, max: min + 4, label: hebrewPlus[0] };
  }
  const single = source.match(/(\d+)\s*(?:years|yrs|שנים|שנה)/i);
  if (single) {
    const years = Number(single[1]);
    return { min: years, max: years, label: single[0] };
  }
  if (/ללא נסיון|no experience|entry[- ]level/i.test(source)) {
    return { min: 0, max: 0, label: "no experience" };
  }
  return { min: null, max: null, label: null };
}

const HOUR_MS = 60 * 60 * 1000;

export function postedAgeHours(text: string | null | undefined, now = Date.now()): number | null {
  if (!text) return null;
  const source = decodeHtml(text).toLowerCase();
  if (/just now|moments? ago|עכשיו|הרגע/.test(source)) return 0;

  const minutes = source.match(
    /(\d+)\s*(?:minutes?|mins?|דקות|דקה)|(?:minute|דקה)\s+ago|לפני\s+דקה/,
  );
  if (minutes) return Number(minutes[1] ?? 1) / 60;

  if (/לפני\s+שעתיים|two hours ago/.test(source)) return 2;
  if (/(?:an?\s+hour\s+ago)|לפני\s+שעה|(?:^|[^\d])שעה(?:\s|$)/.test(source) && !/\d+\s*שע/.test(source)) {
    return 1;
  }
  const hours = source.match(/(\d+)\s*(?:hours?|hrs?|שעות|שעה)/);
  if (hours) return Number(hours[1]);

  if (/לפני\s+יומיים|two days ago/.test(source)) return 48;
  if (/(?:an?\s+day\s+ago)|לפני\s+יום|(?:^|[^\d])יום(?:\s|$)/.test(source) && !/\d+\s*ימ/.test(source)) {
    return 24;
  }
  const days = source.match(/(\d+)\s*(?:days?|ימים|יום)/);
  if (days) return Number(days[1]) * 24;

  const weeks = source.match(/(\d+)\s*(?:weeks?|שבועות|שבוע)/);
  if (weeks) return Number(weeks[1]) * 24 * 7;
  if (/לפני\s+שבוע|a week ago/.test(source)) return 24 * 7;

  const iso = source.match(
    /\d{4}-\d{2}-\d{2}t\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:z|[+-]\d{2}:?\d{2})?/,
  );
  if (iso) {
    const stamp = /(?:z|[+-]\d{2}:?\d{2})$/.test(iso[0]) ? iso[0] : `${iso[0]}z`;
    const parsed = Date.parse(stamp);
    if (!Number.isNaN(parsed)) return (now - parsed) / HOUR_MS;
  }

  const rfc = source.match(
    /(?:mon|tue|wed|thu|fri|sat|sun),?\s+\d{1,2}\s+[a-z]{3}\s+\d{4}\s+\d{2}:\d{2}(?::\d{2})?\s+(?:gmt|utc|[+-]\d{4})/,
  );
  if (rfc) {
    const parsed = Date.parse(rfc[0]);
    if (!Number.isNaN(parsed)) return (now - parsed) / HOUR_MS;
  }

  if (/^\d{12,13}$/.test(source.trim())) {
    const parsed = Number(source.trim());
    if (parsed > 1_000_000_000_000) return (now - parsed) / HOUR_MS;
  }

  return null;
}

const TRACKING_PARAM =
  /^(utm_|fbclid$|gclid$|gbraid$|wbraid$|msclkid$|mc_cid$|mc_eid$|igshid$|yclid$|_hsenc$|_hsmi$|mkt_tok$|vero_id$)/i;

export function cleanListingUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  }
  url.hash = "";
  return url.toString();
}

export function isIsraelLocation(location: string | null | undefined): boolean {
  if (!location) return true;
  return /israel|ישראל|tel aviv|jerusalem|haifa|herzliya|ra'?anana|ramat gan|petah|yokne'?am|beer sheva|netanya|rehovot|tlv|center|מרכז|ירושלים|תל אביב|חיפה|רעננה|הרצליה/i.test(
    location,
  );
}

export function keepRecent(postedAt: string | null | undefined, now = Date.now()): boolean {
  const age = postedAgeHours(postedAt, now);
  return age !== null && age >= 0 && age < 24;
}

export function keepExperience(title: string, experienceText: string | null): boolean {
  if (JUNIOR.test(title) || (experienceText && JUNIOR.test(experienceText))) {
    return false;
  }
  const band = yearsBand(experienceText ?? title);
  if (band.min === null || band.max === null) {
    return !JUNIOR.test(title);
  }
  if (band.min >= 4 && band.min <= 6) return true;
  return band.min === 3 && band.max !== null && band.max <= 4;
}

export function snippetOf(text: string, max = 280): string {
  const clean = stripTags(text);
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

export function roleFromTitle(title: string, fallback: TargetRole): TargetRole {
  const value = title.toLowerCase();
  if (/project manager|program manager|technical program/.test(value)) {
    return "AI Project Manager";
  }
  if (/business analyst|אנליסט/.test(value) && !/data scientist|מדען/.test(value)) {
    return "Business Analyst";
  }
  if (/ai engineer|machine learning engineer|ml engineer|llm engineer/.test(value)) {
    return "AI Engineer";
  }
  if (/data scientist|מדען.?נתונים|data science/.test(value)) {
    return "Data Scientist";
  }
  return fallback;
}
