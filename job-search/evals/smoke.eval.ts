import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "A shortlist request searches recent Drushim and JobMaster jobs and returns ranked posting links.",
  async test(t) {
    await t.send(
      "Find Israel Data Scientist roles on Drushim and JobMaster for 4+ years experience posted in the last 24 hours and return a ranked shortlist.",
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
              errors: [],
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
