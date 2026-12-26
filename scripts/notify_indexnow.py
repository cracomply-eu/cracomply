#!/usr/bin/env python3
"""Tell the search engines that take part in IndexNow (Bing among them) which pages changed.

Without options it names the pages whose sitemap date is yesterday (UTC), so a daily run reports each
change once and after it is online. --since DATE names every page changed from that day on.
The key is public by design: it only shows that the notice comes from whoever runs the site.

Exit codes: 0 accepted or nothing to say, 1 refused or no answer.
"""
import argparse
import datetime
import json
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
ENDPOINT = "https://api.indexnow.org/indexnow"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def read_key():
    keys = [p.stem for p in (ROOT / "public").glob("*.txt") if re.fullmatch(r"[0-9a-f]{32}", p.stem)]
    if len(keys) != 1:
        raise SystemExit(f"Expected one IndexNow key file in public/, found {len(keys)}")
    return keys[0]


def changed(sitemap, today, since=None):
    urls = []
    for entry in ET.fromstring(sitemap.encode("utf-8")).findall("s:url", NS):
        date = entry.findtext("s:lastmod", namespaces=NS)
        if since:
            chosen = not date or datetime.date.fromisoformat(date[:10]) >= since
        else:
            chosen = bool(date) and datetime.date.fromisoformat(date[:10]) == today - datetime.timedelta(days=1)
        if chosen:
            urls.append(entry.findtext("s:loc", namespaces=NS))
    return urls


def main(argv=None, sitemap=None, today=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--since", type=datetime.date.fromisoformat, metavar="YYYY-MM-DD")
    args = parser.parse_args(argv)
    sitemap = sitemap or (ROOT / "public/sitemap.xml").read_text(encoding="utf-8")
    today = today or datetime.datetime.now(datetime.timezone.utc).date()
    urls = changed(sitemap, today, args.since)
    if not urls:
        print("No page changed: nothing to send.")
        return 0
    body = {"host": urllib.parse.urlsplit(urls[0]).netloc, "key": read_key(), "urlList": urls}
    request = urllib.request.Request(
        ENDPOINT, data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": "indexnow-notice/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=30) as reply:
            print(f"{len(urls)} pages sent, answer {reply.status}.")
        return 0
    except urllib.error.HTTPError as error:
        print(f"IndexNow refused the notice: {error.code}", file=sys.stderr)
    except OSError as error:
        print(f"IndexNow did not answer: {error}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
