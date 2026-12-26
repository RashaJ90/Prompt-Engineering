---
cron: "0 6 * * 0-4"
---

Weekday morning job search. Search the configured Israel boards, agencies, and company career pages for Data Scientist, AI Engineer, Business Analyst, and AI Project Manager roles. Do not search LinkedIn. Keep experience 4+ or 5+. Keep only listings posted less than 24 hours ago, and drop any listing whose posted time is missing or older than 24 hours. If a source blocks the unauthenticated fetch, record it and continue. Return a ranked shortlist: title, company, link, and a one-line fit reason.
