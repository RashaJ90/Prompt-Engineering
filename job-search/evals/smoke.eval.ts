import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description:
    "A shortlist request searches recent Israel jobs and returns three category headings with posting links.",
  async test(t) {
    await t.send(
      "Find recent Israel AI roles for 4+ years experience and return the three category headings with job links.",
      {
        stubs: {
          search_jobs: {
            output: {
              jobs: [
                {
                  title: "Senior AI Engineer",
                  company: "Example Analytics",
                  link: "https://www.drushim.co.il/job/1001/example/",
                  location: "Tel Aviv",
                  source: "drushim",
                  role: "ai-engineering",
                  experience: "5-6 שנים",
                  postedAt: "3 hours ago",
                  snippet:
                    "Build and deploy Python, PyTorch, and NLP models, with MLOps monitoring for production AI systems.",
                },
                {
                  title: "AI Product Manager",
                  company: "Example Product",
                  link: "https://www.jobmaster.co.il/jobs/checknum.asp?key=2002",
                  location: "Tel Aviv",
                  source: "jobmaster",
                  role: "ai-product",
                  experience: "4+ years",
                  postedAt: "2 hours ago",
                  snippet:
                    "Own AI product development, requirements analysis, KPI definition, and technical communication between Product and Engineering.",
                },
                {
                  title: "AI Solutions Architect",
                  company: "Example Advisory",
                  link: "https://job-scouter.com/en/jobs/3003",
                  location: "Jerusalem",
                  source: "job-scouter",
                  role: "ai-strategy",
                  experience: "5+ years",
                  postedAt: "5 hours ago",
                  snippet:
                    "Lead AI implementation strategy, enterprise AI solutions, AI governance and data quality, and technology assessment and ROI.",
                },
              ],
              dropped: 2,
              errors: [
                {
                  source: "indeed",
                  role: "ai-engineering",
                  error: "403 Forbidden for https://il.indeed.com/",
                },
              ],
            },
          },
        },
      },
    );
    t.succeeded();
    t.calledTool("search_jobs");
    t.check(t.reply, includes(/AI Engineering & Solutions/));
    t.check(t.reply, includes(/AI Product & Information Systems/));
    t.check(t.reply, includes(/AI Strategy, Architecture & Transformation/));
    t.check(t.reply, includes(/https:\/\/www\.drushim\.co\.il\/job\/1001\/example\//));
    t.check(t.reply, includes(/https:\/\/www\.jobmaster\.co\.il\/jobs\/checknum\.asp\?key=2002/));
    t.check(t.reply, includes(/https:\/\/job-scouter\.com\/en\/jobs\/3003/));
  },
});
