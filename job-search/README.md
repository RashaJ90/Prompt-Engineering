# Job search agent

Searches Israel job boards for Data Scientist, AI Engineer, Business Analyst, and AI Project Manager roles. It keeps openings that ask for 4+ or 5+ years and that were posted less than 24 hours ago. A listing with no posted time, or a posted time older than 24 hours, is dropped. The ranked shortlist is title, company, link, and a one-line fit reason.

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

Each kept job lists title, company, link, and one fit reason. Boards: Drushim and JobMaster. Indeed, Glassdoor, and AllJobs blocked unauthenticated fetches from this environment.

## Local CLI run

On your Mac, from `job-search`:

```bash
npm install
npm run shortlist
```

That command runs one local agent turn, prints the ranked shortlist, and then opens every Drushim and JobMaster listing URL in the default browser. LinkedIn URLs are not opened. Playground, HTTP, hosted deploys, and the weekday schedule do not open a browser.

`npm run shortlist` needs a local Cursor credential for the model turn. Preview the run without opening links:

```bash
npm run shortlist -- --dry-run
```
