import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    egressDomains: [
      "www.linkedin.com",
      "il.linkedin.com",
      "www.drushim.co.il",
      "www.jobmaster.co.il",
    ],
  },
});
