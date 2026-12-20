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
  return /data scientist|data science|מדען.?נתונים|ai engineer|machine learning|ml engineer|llm engineer|business analyst|אנליסט.?עסק|project manager|program manager|מנהל.?פרויקט/i.test(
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
