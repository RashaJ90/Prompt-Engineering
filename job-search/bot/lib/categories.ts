export const CATEGORY_IDS = ["ai-engineering", "ai-product", "ai-strategy"] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export type Category = {
  id: CategoryId;
  title: string;
  subtitle: string;
  titles: string[];
  sellingPoints: string[];
  positioning: string;
};

export const CATEGORIES: Category[] = [
  {
    id: "ai-engineering",
    title: "AI Engineering & Solutions",
    subtitle: "Building, integrating and deploying AI systems",
    titles: [
      "AI Solutions Engineer",
      "AI Engineer",
      "Machine Learning Engineer",
      "ML Solutions Engineer",
      "AI Implementation Engineer",
      "Enterprise AI Engineer",
      "Deep Learning Engineer",
      "MLOps Engineer",
      "AI Solutions Architect",
      "Computer Vision / NLP Engineer",
    ],
    sellingPoints: [
      "Python, PyTorch, TensorFlow",
      "Audio ML, NLP, Computer Vision",
      "LLMs, RAG and AI applications",
      "Model deployment and optimization",
      "APIs, system integration and cloud",
      "MLOps and production monitoring",
    ],
    positioning:
      "Technical AI professional who develops and integrates production-ready AI solutions.",
  },
  {
    id: "ai-product",
    title: "AI Product & Information Systems",
    subtitle: "Connecting AI technology, business requirements and enterprise systems",
    titles: [
      "AI Product Analyst",
      "AI Product Manager",
      "Technical Product Manager – AI",
      "Data Product Manager",
      "AI Business Analyst",
      "AI Systems Analyst",
      "AI Technical Project Manager",
      "AI Program Manager",
      "AI Project Manager",
      "AI Business Systems Analyst",
    ],
    sellingPoints: [
      "AI product development",
      "Requirements analysis",
      "Cross-functional collaboration",
      "Data-driven decision-making",
      "KPI definition and monitoring",
      "Business process optimization",
      "Technical communication between Product and Engineering",
    ],
    positioning:
      "AI and Data professional who translates business needs into technical solutions and measurable product outcomes.",
  },
  {
    id: "ai-strategy",
    title: "AI Strategy, Architecture & Transformation",
    subtitle: "Driving organizational AI adoption and enterprise transformation",
    titles: [
      "AI Transformation Consultant",
      "AI Strategy Analyst",
      "AI Strategy Consultant",
      "AI Solutions Architect",
      "Enterprise AI Architect",
      "AI Governance Specialist",
      "Data & AI Governance Specialist",
      "AI Operations Consultant",
      "AI Adoption Specialist",
      "AI Program Manager",
    ],
    sellingPoints: [
      "AI implementation strategy",
      "Enterprise AI solutions",
      "Information systems management",
      "AI governance and data quality",
      "Business process analysis",
      "AI performance evaluation",
      "Technology assessment and ROI",
    ],
    positioning:
      "AI professional combining technical expertise, information systems knowledge and business-oriented technology implementation.",
  },
];

export const SEARCH_QUERIES = [
  "AI Engineer",
  "Machine Learning Engineer",
  "MLOps Engineer",
  "Computer Vision Engineer",
  "NLP Engineer",
  "AI Product Manager",
  "AI Business Analyst",
  "AI Project Manager",
  "AI Solutions Architect",
  "AI Program Manager",
  "AI Strategy",
  "AI Governance",
] as const;

export type SearchQuery = (typeof SEARCH_QUERIES)[number];

const TITLE_PATTERNS: Record<CategoryId, RegExp[]> = {
  "ai-engineering": [
    /ai solutions engineer/i,
    /\bai engineer\b/i,
    /machine learning engineer|\bml engineer\b/i,
    /ml solutions engineer/i,
    /ai implementation engineer/i,
    /enterprise ai engineer/i,
    /deep learning engineer/i,
    /mlops engineer|\bmlops\b/i,
    /ai solutions architect/i,
    /computer vision(?:\s*\/\s*nlp)? engineer|\bnlp engineer\b|computer vision|עיבוד שפה|ראייה ממוחשבת/i,
    /מהנדס(?:ת)?\s*(?:ai|בינה|למידת מכונה|ml)/i,
  ],
  "ai-product": [
    /ai product analyst/i,
    /ai product manager/i,
    /technical product manager.{0,12}ai|ai.{0,12}technical product manager/i,
    /data product manager/i,
    /ai business analyst/i,
    /ai systems analyst/i,
    /ai technical project manager/i,
    /ai program manager/i,
    /ai project manager/i,
    /ai business systems analyst/i,
    /מנהל(?:ת)?\s*מוצר.{0,16}(?:ai|בינה)|אנליסט(?:ית)?\s*(?:מוצר|מערכות).{0,12}(?:ai|בינה)/i,
  ],
  "ai-strategy": [
    /ai transformation consultant/i,
    /ai strategy analyst/i,
    /ai strategy consultant/i,
    /ai solutions architect/i,
    /enterprise ai architect/i,
    /ai governance specialist/i,
    /data\s*(?:&|and)?\s*ai governance/i,
    /ai operations consultant/i,
    /ai adoption specialist/i,
    /ai program manager/i,
    /יועץ(?:ת)?\s*(?:אסטרטגי|טרנספורמצ)|ממשל\s*(?:ai|בינה|נתונים)/i,
  ],
};

const SELLING_PATTERNS: Record<CategoryId, RegExp[]> = {
  "ai-engineering": [
    /\bpython\b|\bpytorch\b|\btensorflow\b/i,
    /audio ml|\bnlp\b|computer vision|עיבוד שפה|ראייה ממוחשבת/i,
    /\bllms?\b|\brag\b|ai applications|generative ai/i,
    /model deployment|model optimi[sz]|deploy(?:ing|ment).{0,24}model|אופטימיזצי/i,
    /\bapis?\b|system integration|\bcloud\b|אינטגרצי/i,
    /\bmlops\b|production monitoring|model monitoring|ניטור/i,
  ],
  "ai-product": [
    /ai product|product development|פיתוח מוצר/i,
    /requirements analysis|business requirements|דרישות/i,
    /cross[- ]functional|stakeholder|שיתוף פעולה/i,
    /data[- ]driven|decision[- ]making|קבלת החלטות/i,
    /\bkpis?\b|metric definition|ניטור מדדים/i,
    /business process|process optimi[sz]|ייעול תהליכ/i,
    /product and engineering|product.{0,20}engineering|תקשורת טכנית/i,
  ],
  "ai-strategy": [
    /implementation strategy|ai strategy|\bstrategy\b|transformation|adoption|אסטרטגי|טרנספורמצ/i,
    /enterprise ai|enterprise solution|enterprise|פתרונות ארגונ/i,
    /information systems|מערכות מידע/i,
    /governance|data quality|data governance|ממשל|איכות נתונים/i,
    /business process analysis|process analysis|ניתוח תהליכ/i,
    /performance evaluation|model evaluation|הערכת ביצוע/i,
    /technology assessment|\broi\b|return on investment|הערכת טכנולוג/i,
  ],
};

export function categoryById(id: CategoryId): Category {
  const found = CATEGORIES.find((category) => category.id === id);
  if (!found) throw new Error(`Unknown category ${id}`);
  return found;
}

export function titleCategories(title: string): CategoryId[] {
  return CATEGORY_IDS.filter((id) => TITLE_PATTERNS[id].some((pattern) => pattern.test(title)));
}

export function matchesTargetTitle(title: string): boolean {
  return titleCategories(title).length > 0;
}

export function sellingPointScore(category: CategoryId, text: string): number {
  return SELLING_PATTERNS[category].filter((pattern) => pattern.test(text)).length;
}

export function descriptionIsThin(text: string | null | undefined, title: string): boolean {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length < 40) return true;
  return clean.toLowerCase() === title.replace(/\s+/g, " ").trim().toLowerCase();
}

export function assignCategory(
  title: string,
  description: string | null | undefined,
): CategoryId | null {
  const matched = titleCategories(title);
  if (matched.length === 0) return null;
  const text = `${title}\n${description ?? ""}`;
  const thin = descriptionIsThin(description, title);
  const scored = matched
    .map((id) => ({ id, score: sellingPointScore(id, text) }))
    .sort((left, right) => right.score - left.score);
  const best = scored[0];
  if (!best) return null;
  if (!thin && best.score === 0) return null;
  return best.id;
}

export function categoryForQuery(query: string): CategoryId {
  return assignCategory(query, query) ?? titleCategories(query)[0] ?? "ai-engineering";
}

export function hebrewSearchTerm(query: string): string {
  const extra: Record<string, string> = {
    "AI Strategy": "אסטרטגיית AI",
    "AI Governance": "ממשל AI",
  };
  if (extra[query]) return extra[query];
  const map: Record<string, string> = {
    "AI Solutions Engineer": "מהנדס פתרונות AI",
    "AI Engineer": "מהנדס AI",
    "Machine Learning Engineer": "מהנדס למידת מכונה",
    "ML Solutions Engineer": "מהנדס פתרונות ML",
    "AI Implementation Engineer": "מהנדס הטמעת AI",
    "Enterprise AI Engineer": "מהנדס AI ארגוני",
    "Deep Learning Engineer": "מהנדס למידה עמוקה",
    "MLOps Engineer": "MLOps",
    "AI Solutions Architect": "ארכיטקט פתרונות AI",
    "Computer Vision Engineer": "ראייה ממוחשבת",
    "NLP Engineer": "עיבוד שפה",
    "AI Product Analyst": "אנליסט מוצר AI",
    "AI Product Manager": "מנהל מוצר AI",
    "Technical Product Manager AI": "מנהל מוצר טכני AI",
    "Data Product Manager": "מנהל מוצר דאטה",
    "AI Business Analyst": "אנליסט עסקי AI",
    "AI Systems Analyst": "אנליסט מערכות AI",
    "AI Technical Project Manager": "מנהל פרויקט טכני AI",
    "AI Program Manager": "מנהל תוכנית AI",
    "AI Project Manager": "מנהל פרויקט AI",
    "AI Business Systems Analyst": "אנליסט מערכות עסקיות AI",
    "AI Transformation Consultant": "יועץ טרנספורמציית AI",
    "AI Strategy Analyst": "אנליסט אסטרטגיית AI",
    "AI Strategy Consultant": "יועץ אסטרטגיית AI",
    "Enterprise AI Architect": "ארכיטקט AI ארגוני",
    "AI Governance Specialist": "מומחה ממשל AI",
    "Data AI Governance Specialist": "מומחה ממשל דאטה ו-AI",
    "AI Operations Consultant": "יועץ תפעול AI",
    "AI Adoption Specialist": "מומחה הטמעת AI",
  };
  return map[query] ?? query;
}
