# Maintenance

This page is for whoever looks after CRAComply. No AI service, paid subscription or personal computer takes part in running it.

## What runs by itself

| Job | When | What it does | When it needs you |
| --- | --- | --- | --- |
| `.github/workflows/daily-update.yml` | Every day | Downloads the CISA KEV list, rebuilds the pages that use it, runs the tests and publishes | The run fails: GitHub emails the owner |
| `.github/workflows/weekly-report.yml` | Mondays | Checks the age of the data, the sitemap, the feed and the internal links | The run fails and names the problem |
| `.github/workflows/law-watch.yml` | Mondays | Asks the EU Publications Office for new acts that amend, correct or build on the Regulation | It opens an issue that lists what to review |
| `.github/workflows/indexnow.yml` | Every day | Tells Bing and the other IndexNow search engines which pages changed the day before | The run fails: the notice was refused. Run it by hand with the date of the last change |
| `.github/dependabot.yml` | Monthly | Proposes newer versions of the actions these jobs use | It opens a pull request for you to accept |

The scanner itself asks OSV.dev, CISA data and FIRST from each visitor's browser, so new vulnerabilities appear without any update here.

## What a person has to do

- **Legal texts.** `scripts/watch_law_changes.py` says that something changed, never what to write. Read the act, correct every language, including the dated answer `amended` in `public/assistant-kb.js`, then run `python scripts/watch_law_changes.py --accept` and commit `content/law-known.json`.
- **New file formats.** When a package manager changes its lock file, the reader has to be adapted and tested with a real file.
- **New features, support, prices and the legal notice.**

## Limits worth knowing

- The site depends on free services: GitHub, Cloudflare Pages, OSV.dev, CISA, FIRST and the EU Publications Office. If one changes its rules or its address, the job that uses it fails and has to be adapted.
- GitHub pauses scheduled jobs in public repositories after 60 days without activity. The daily job normally commits often enough. If GitHub sends an email about it, open the Actions tab and enable the job again.
- The law watch does not see press releases, ENISA pages or standards that are only sold by standards bodies. Look at those by hand twice a year.

## Making a change

1. Write a test that fails.
2. Make the change in the six languages: en, es, de, fr, it, nl.
3. Rebuild the pages with `python scripts/update_kev_and_seo.py` if you touched `content/`.
4. Run `python -m unittest discover -s tests`.
5. Open the site with `python scripts/serve_public.py` and use what you changed.
