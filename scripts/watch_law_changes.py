#!/usr/bin/env python3
"""Tell when the EU publishes an act that amends, corrects or builds on the Cyber Resilience Act.

Asks the public database of the EU Publications Office (no key, no account) and compares the answer
with content/law-known.json. It never changes a page: a person reads the act and decides.

Exit codes: 0 nothing new, 5 something new (one file per act in --out), 3 no reliable answer.
"""
import argparse
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = "https://publications.europa.eu/webapi/rdf/sparql"
CELEX = re.compile(r"[0-9][0-9A-Z]{5,20}(\([0-9]{1,3}\)|-[0-9]{8})?")
RELATIONS = {
    "amends": "It amends the Regulation.",
    "corrects": "It corrects the wording of the Regulation in at least one language.",
    "based": "It is adopted under the Regulation (delegated or implementing act, or guidance).",
    "consolidates": "It is a consolidated version of the Regulation.",
    "standards": "Its title mentions the Regulation together with harmonised standards.",
}
QUERY = """PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?celex ?date ?relation ?title WHERE {
  ?cra cdm:resource_legal_id_celex "32024R2847"^^xsd:string .
  { ?w cdm:resource_legal_amends_resource_legal ?cra . BIND("amends" AS ?relation) } UNION
  { ?w cdm:resource_legal_corrects_resource_legal ?cra . BIND("corrects" AS ?relation) } UNION
  { ?w cdm:resource_legal_based_on_resource_legal ?cra . BIND("based" AS ?relation) } UNION
  { ?w cdm:act_consolidated_consolidates_resource_legal ?cra . BIND("consolidates" AS ?relation) } UNION
  { ?w cdm:work_cites_work ?cra . ?s cdm:expression_belongs_to_work ?w . ?s cdm:expression_title ?st .
    FILTER(CONTAINS(STR(?st), "2024/2847") && CONTAINS(LCASE(STR(?st)), "harmonised standards"))
    BIND("standards" AS ?relation) }
  ?w cdm:resource_legal_id_celex ?celex . ?w cdm:work_date_document ?date .
  OPTIONAL { ?e cdm:expression_belongs_to_work ?w . ?e cdm:expression_title ?title .
    ?e cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG> }
} LIMIT 5000"""


def ask():
    body = urllib.parse.urlencode({"query": QUERY, "format": "application/sparql-results+json"}).encode()
    request = urllib.request.Request(SOURCE, data=body, headers={"User-Agent": "law-watch/1.0"})
    with urllib.request.urlopen(request, timeout=90) as reply:
        return reply.read()


def plain(text):
    """Titles come from outside: keep the words, drop anything that could act as a link, a mention or HTML."""
    return " ".join(re.sub(r"[^\w\s.,;:()/'’–-]", " ", str(text)).split())[:400]


def read_answer(raw):
    acts = {}
    for item in json.loads(raw)["results"]["bindings"]:
        celex, relation = item["celex"]["value"], item["relation"]["value"]
        if not CELEX.fullmatch(celex) or relation not in RELATIONS:
            raise ValueError("unexpected identifier in the answer")
        date = item["date"]["value"]
        if not re.fullmatch(r"\d{4}-\d\d-\d\d", date):
            raise ValueError("unexpected date in the answer")
        acts.setdefault(celex, {"celex": celex, "relation": relation, "date": date, "title": plain(item.get("title", {}).get("value", ""))})
    return acts


def notice(act):
    link = "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:" + act["celex"]
    return f"""# Law change to review: {act["celex"]}

{RELATIONS[act["relation"]]}

- Date: {act["date"]}
- Title: {act["title"] or "not given in English"}
- Text: {link}

## What to do

1. Read the act. Note which articles, annexes, dates or amounts it touches, and in which languages.
2. Search for those articles in `content/guides`, `content/pages`, `public/assistant-kb.js`, `public/i18n-assistant.js`, `public/index.html` and, in the private copy, `scripts/kit_content`.
3. Correct every language, run the tests and publish.
4. Run `python scripts/watch_law_changes.py --accept` and commit `content/law-known.json`.

If nothing on the site is affected, do only step 4. This notice is automatic and is not legal advice.
"""


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--known", type=pathlib.Path, default=ROOT / "content/law-known.json")
    parser.add_argument("--out", type=pathlib.Path, default=ROOT / "reports/law")
    parser.add_argument("--accept", action="store_true", help="save the current list as reviewed")
    args = parser.parse_args(argv)
    known = {a["celex"]: a for a in json.loads(args.known.read_text(encoding="utf-8"))["acts"]} if args.known.exists() else {}
    try:
        found = read_answer(ask())
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"No reliable answer from the Publications Office: {type(error).__name__}")
        return 3
    missing = sorted(set(known) - set(found))
    if not found or missing:
        print(f"The answer is incomplete, so it cannot be compared. Missing: {', '.join(missing) or 'everything'}")
        return 3
    if args.accept:
        acts = sorted(found.values(), key=lambda a: (a["date"], a["celex"]))
        args.known.write_text(json.dumps({"acts": acts}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
        print(f"Saved {len(acts)} acts as reviewed.")
        return 0
    news = [found[c] for c in sorted(set(found) - set(known))]
    for act in news:
        args.out.mkdir(parents=True, exist_ok=True)
        (args.out / (re.sub(r"[^0-9A-Z]", "_", act["celex"]) + ".md")).write_text(notice(act), encoding="utf-8", newline="\n")
        print(f"New: {act['celex']} ({act['relation']}, {act['date']})")
    print(f"{len(found)} acts found, {len(news)} new.")
    return 5 if news else 0


if __name__ == "__main__":
    sys.exit(main())
