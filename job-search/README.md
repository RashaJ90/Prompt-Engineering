# Job search agent

Searches Israel job boards, agencies, and company career pages for three categories: AI Engineering & Solutions, AI Product & Information Systems, and AI Strategy, Architecture & Transformation. A listing is kept when its title matches that category and its description matches the category's selling points. AI Solutions Architect and AI Program Manager can fit two categories; each listing goes to the better selling-point match, and a job appears in one category only. It keeps openings that ask for 4+ or 5+ years and that were posted less than 24 hours ago. A listing with no posted time, or a posted time older than 24 hours, is dropped. Listing links have `utm_source`, `profile_type`, `pid`, and other tracking parameters removed. LinkedIn is not searched. The reply has three category headings, and under each heading the job links found for that category. A one-line fit reason is kept when it still fits.

## Trigger it

Playground or HTTP, after the agent is served or deployed:

```bash
npx --yes "@grok/agent-sdk@0.8.4" serve --dir ./job-search --mode single --dev
# open http://127.0.0.1:3000/playground
```

Ask: `Give me a ranked shortlist of matching jobs in Israel.`

HTTP:

```bash
curl -X POST http://127.0.0.1:3000/v1/session \
  -H 'content-type: application/json' \
  -d '{"message":"Give me a ranked shortlist of matching jobs in Israel."}'
```

The weekday schedule is `0 6 * * 0-4` UTC (Sunday–Thursday). That is 08:00 Asia/Jerusalem in winter and 09:00 in summer. Agent SDK cron is UTC only. In `--dev`, dispatch it by hand:

```bash
curl -X POST http://127.0.0.1:3000/v1/dev/schedules/weekday-morning
```

## Shortlist

The shortlist prints three category headings. Under each heading it lists the job links found for that category, and a one-line fit reason when that reason still fits. Search covers Machine Learning Israel, Secret Hunter, DevJobs, Job Scouter, JobLim, Goozali, AllJobs, Drushim, JobMaster, Jobnet, Indeed Israel, Glassdoor, GotFriends, Dialog, Log-on, SQLink, Nisha, Ethosia, JobInfo, CPS, Experis, Manpower, ORS, G-Stat, TalentPlace, Adecco, and the career pages for Aidoc, Viz.ai, ibex, Nym, Mobileye, NVIDIA, IBM, Qualcomm, Cybord, Microsoft, Palo Alto Networks, and Briya. Manpower is searched once. Company pages keep Israel roles that match the filters when the site exposes them.

From this environment, unauthenticated fetches returned listings from Drushim, JobMaster, Job Scouter, DevJobs, Jobnet, Log-on, SQLink, Nisha, Ethosia, ORS, G-Stat, Experis, Manpower, Aidoc, Viz.ai, Nym, Mobileye, Palo Alto Networks, Briya, NVIDIA, IBM, Qualcomm, and Cybord. Qualcomm and Cybord search keep Israel locations only. Cybord job pages expose a modified time and no posted date. Adecco's US job search returns listings, and the Israel location filter keeps a listing only when its location is in Israel. These sources blocked the fetch or did not expose listings without a browser session: Machine Learning Israel, Secret Hunter, JobLim, Goozali, AllJobs, Indeed, Glassdoor, GotFriends, Dialog, JobInfo, TalentPlace, ibex, CPS, and Microsoft. A blocked source is recorded and the other sources still run. Date-only posted values are treated as missing and dropped by the 24-hour filter.

## Local CLI run

On your Mac, from `job-search`:

```bash
npm install
npm run shortlist
```

That command runs one local agent turn, prints the three category headings with the job links found under each heading, and then opens every resulting listing URL from the configured sources in the default browser. Tracking parameters are stripped before a link is opened. LinkedIn URLs are not opened. Playground, HTTP, hosted deploys, and the weekday schedule do not open a browser.

`npm run shortlist` needs a local Cursor credential for the model turn. Preview the run without opening links:

```bash
npm run shortlist -- --dry-run
```
