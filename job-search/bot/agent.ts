import { defineAgent } from "@grok/agent-sdk";
import { EGRESS_DOMAINS } from "./lib/sources.js";

export default defineAgent({
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  hosting: {
    egressDomains: EGRESS_DOMAINS,
  },
});
