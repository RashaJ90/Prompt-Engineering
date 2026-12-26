import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description:
    "A shortlist request searches recent Israel jobs and returns ranked posting links from the configured boards.",
  async test(t) {
    await t.send(
      "Find Israel Data Scientist roles for 4+ years experience posted in the last 24 hours and return a ranked shortlist.",
      {
        stubs: {
          search_jobs: {
            output: {
              jobs: [
                {
                  title: "Senior Data Scientist",
                  company: "Example Analytics",
                  link: "https://www.drushim.co.il/job/1001/example/",
                  location: "Tel Aviv",
                  source: "drushim",
                  role: "Data Scientist",
                  experience: "5-6 שנים",
                  postedAt: "3 hours ago",
                  snippet:
                    "Build evaluation pipelines in Python and PyTorch for production models.",
                },
              ],
              dropped: 2,
              errors: [
                {
                  source: "indeed",
                  role: "Data Scientist",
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
    t.check(t.reply, includes(/Example Analytics/));
    t.check(t.reply, includes(/https:\/\/www\.drushim\.co\.il\/job\/1001\/example\//));
  },
});
