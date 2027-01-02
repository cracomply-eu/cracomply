#!/usr/bin/env python3
"""
Builds the guides and the fixed pages of the site from the Markdown files in content/.

content/guides/<lang>/*.md     guides (front matter + text)
content/pages/<name>.<lang>.md legal notice and privacy policy
content/site.json              site address and owner details

Nothing here depends on the vulnerability catalogue, so a daily data refresh
never rewrites a page whose text has not changed.
"""
from __future__ import annotations

import hashlib
import html
import json
import re
from pathlib import Path
from typing import Any

CONTENT = Path(__file__).resolve().parent.parent / "content"
LANGS = ("en", "es", "de", "fr", "it", "nl")
LANG_NAMES = {"en": "English", "es": "Español", "de": "Deutsch", "fr": "Français", "it": "Italiano", "nl": "Nederlands"}
# Shown on request by functions/api/owner.js; these must never be written to the repository.
PRIVATE_OWNER_FIELDS = ("name", "address", "taxId")

UI: dict[str, dict[str, str]] = {
    "en": {
        "locale": "en_GB", "scanner": "Scanner", "guides": "Guides", "pro": "Pricing", "toc": "On this page", "updated": "Revised",
        "related": "Related guides", "all": "All guides", "legal": "Legal notice", "privacy": "Privacy", "skip": "Skip to content",
        "cta_t": "Check your own product", "cta_p": "The scanner reads your lockfile or SBOM in the browser and lists known and exploited vulnerabilities. It is free and needs no account.",
        "cta_a": "Open the scanner", "cta_b": "See what the Pro Kit adds",
        "note": "Practical guidance, not legal advice. The text of the Regulation prevails.", "o_show": "Show the owner's details", "o_hint": "Name, address and tax number are shown when you press the button.",
        "o_fail": "The details cannot be shown right now. Ask for them at {m}.",
        "f_name": "Owner", "f_address": "Address", "f_email": "Email", "f_taxId": "Tax number",
    },
    "es": {
        "locale": "es_ES", "scanner": "Escáner", "guides": "Guías", "pro": "Precios", "toc": "En esta página", "updated": "Revisada el",
        "related": "Guías relacionadas", "all": "Todas las guías", "legal": "Aviso legal", "privacy": "Privacidad", "skip": "Ir al contenido",
        "cta_t": "Comprueba tu producto", "cta_p": "El escáner lee tu lockfile o tu SBOM en el navegador y muestra las vulnerabilidades conocidas y explotadas. Es gratis y no pide cuenta.",
        "cta_a": "Abrir el escáner", "cta_b": "Ver qué añade el Kit Pro",
        "note": "Orientación práctica, no asesoramiento jurídico. Prevalece el texto del Reglamento.", "o_show": "Ver los datos del titular", "o_hint": "El nombre, el domicilio y el NIF se muestran al pulsar el botón.",
        "o_fail": "Ahora no se pueden mostrar los datos. Pídelos en {m}.",
        "f_name": "Titular", "f_address": "Domicilio", "f_email": "Correo electrónico", "f_taxId": "NIF",
    },
    "de": {
        "locale": "de_DE", "scanner": "Scanner", "guides": "Leitfäden", "pro": "Preise", "toc": "Auf dieser Seite", "updated": "Überarbeitet am",
        "related": "Verwandte Leitfäden", "all": "Alle Leitfäden", "legal": "Impressum", "privacy": "Datenschutz", "skip": "Zum Inhalt",
        "cta_t": "Prüfen Sie Ihr eigenes Produkt", "cta_p": "Der Scanner liest Ihre Lockfile oder SBOM im Browser und zeigt bekannte und ausgenutzte Schwachstellen. Kostenlos und ohne Konto.",
        "cta_a": "Scanner öffnen", "cta_b": "Was das Pro Kit ergänzt",
        "note": "Praktische Orientierung, keine Rechtsberatung. Maßgeblich ist der Text der Verordnung.", "o_show": "Angaben zum Anbieter anzeigen", "o_hint": "Name, Anschrift und Steuernummer erscheinen, wenn Sie die Schaltfläche drücken.",
        "o_fail": "Die Angaben können gerade nicht angezeigt werden. Fragen Sie unter {m} danach.",
        "f_name": "Anbieter", "f_address": "Anschrift", "f_email": "E-Mail", "f_taxId": "Steuernummer",
    },
    "fr": {
        "locale": "fr_FR", "scanner": "Scanner", "guides": "Guides", "pro": "Tarifs", "toc": "Sur cette page", "updated": "Révisé le",
        "related": "Guides associés", "all": "Tous les guides", "legal": "Mentions légales", "privacy": "Confidentialité", "skip": "Aller au contenu",
        "cta_t": "Vérifiez votre propre produit", "cta_p": "Le scanner lit votre lockfile ou votre SBOM dans le navigateur et affiche les vulnérabilités connues et exploitées. Gratuit, sans compte.",
        "cta_a": "Ouvrir le scanner", "cta_b": "Voir ce qu’ajoute le Kit Pro",
        "note": "Conseils pratiques, et non un avis juridique. Seul le texte du règlement fait foi.", "o_show": "Afficher les coordonnées de l'éditeur", "o_hint": "Le nom, l'adresse et le numéro fiscal s'affichent lorsque vous appuyez sur le bouton.",
        "o_fail": "Les coordonnées ne peuvent pas être affichées pour le moment. Demandez-les à {m}.",
        "f_name": "Éditeur", "f_address": "Adresse", "f_email": "E-mail", "f_taxId": "Numéro fiscal",
    },
    "it": {
        "locale": "it_IT", "scanner": "Scanner", "guides": "Guide", "pro": "Prezzi", "toc": "In questa pagina", "updated": "Aggiornata il",
        "related": "Guide correlate", "all": "Tutte le guide", "legal": "Note legali", "privacy": "Privacy", "skip": "Vai al contenuto",
        "cta_t": "Controlla il tuo prodotto", "cta_p": "Lo scanner legge il lockfile o la SBOM nel browser e mostra le vulnerabilità note e sfruttate. È gratuito e non richiede un account.",
        "cta_a": "Apri lo scanner", "cta_b": "Scopri cosa aggiunge il Kit Pro",
        "note": "Indicazioni pratiche, non consulenza legale. Fa fede il testo del regolamento.", "o_show": "Mostra i dati del titolare", "o_hint": "Nome, indirizzo e codice fiscale compaiono quando premi il pulsante.",
        "o_fail": "Al momento non è possibile mostrare i dati. Chiedili a {m}.",
        "f_name": "Titolare", "f_address": "Indirizzo", "f_email": "E-mail", "f_taxId": "Codice fiscale",
    },
    "nl": {
        "locale": "nl_NL", "scanner": "Scanner", "guides": "Gidsen", "pro": "Prijzen", "toc": "Op deze pagina", "updated": "Herzien op",
        "related": "Verwante gidsen", "all": "Alle gidsen", "legal": "Juridische informatie", "privacy": "Privacy", "skip": "Naar de inhoud",
        "cta_t": "Controleer je eigen product", "cta_p": "De scanner leest je lockfile of SBOM in de browser en toont bekende en misbruikte kwetsbaarheden. Gratis en zonder account.",
        "cta_a": "Open de scanner", "cta_b": "Bekijk wat de Pro Kit toevoegt",
        "note": "Praktische uitleg, geen juridisch advies. De tekst van de verordening is bepalend.", "o_show": "Gegevens van de aanbieder tonen", "o_hint": "Naam, adres en belastingnummer verschijnen als je op de knop drukt.",
        "o_fail": "De gegevens kunnen nu niet worden getoond. Vraag ze op via {m}.",
        "f_name": "Aanbieder", "f_address": "Adres", "f_email": "E-mail", "f_taxId": "Belastingnummer",
    },
}

# Old address -> section that now holds that material.
RETIRED_GUIDES = {
    "npm-cra-sbom-compliance": "npm", "nextjs-react-typescript-cra-sbom": "npm",
    "python-pypi-cra-sbom-compliance": "python", "django-fastapi-python-cra-compliance": "python",
    "go-rust-php-cra-compliance": "go-rust", "java-maven-pom-xml-cra-sbom": "java",
    "spring-boot-java-cra-sbom-guide": "java", "laravel-symfony-php-cra-compliance": "php",
    "ruby-rails-gemfile-lock-cra-sbom": "ruby", "cyclonedx-vs-spdx-eu-cra-sbom": "format",
}
SBOM_GUIDE = "sbom-generation-by-ecosystem"
PAGE_ALIASES = {
    "/terms": "/legal#terms", "/contact": "/legal#contact", "/about": "/legal", "/imprint": "/legal", "/impressum": "/legal-de",
    "/aviso-legal": "/legal-es", "/mentions-legales": "/legal-fr", "/privacidad": "/privacy-es", "/datenschutz": "/privacy-de",
}

BRAND = (
    '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">'
    '<path d="M23.5 8.6v6.1c0 5.6-3.9 9.6-9.5 11.5-5.6-1.9-9.5-5.9-9.5-11.5V6.3L14 2.6l5.1 1.9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    '<path class="tick" d="M9.6 13.6l3.5 3.5L24 5.4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    "<span><b>CRA</b>Comply</span>"
)
THEME_JS = 'try{var t=localStorage.getItem("cracomply_v5_theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}'


# ---------- Markdown ----------
def _inline(text: str) -> str:
    kept: list[str] = []

    def keep(fragment: str) -> str:
        kept.append(fragment)
        return f"\x00{len(kept) - 1}\x00"

    def link(m: re.Match[str]) -> str:
        label, url = m.group(1), m.group(2)
        if not re.match(r"(https://|mailto:|/|#)", url):
            return m.group(0)
        ext = ' target="_blank" rel="noopener"' if url.startswith("https://") else ""
        return keep(f'<a href="{html.escape(url)}"{ext}>') + label + keep("</a>")

    text = re.sub(r"`([^`]+)`", lambda m: keep(f"<code>{html.escape(m.group(1), quote=False)}</code>"), text)
    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, text)
    text = html.escape(text, quote=False)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    return re.sub(r"\x00(\d+)\x00", lambda m: kept[int(m.group(1))], text)


def _cells(row: str) -> list[str]:
    parts = re.findall(r"(?:`[^`]*`|[^|`])+", row.strip().strip("|"))
    return [_inline(p.strip()) for p in parts]


def slugify(text: str) -> str:
    import unicodedata
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")


def render_markdown(text: str) -> str:
    lines = text.replace("\r\n", "\n").split("\n")
    out: list[str] = []
    i = 0
    special = re.compile(r"(#{2,3} |```|> |- |\d+\. |\|)")
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1
        elif ln.startswith("```"):
            j = i + 1
            while j < len(lines) and not lines[j].startswith("```"):
                j += 1
            code = html.escape("\n".join(lines[i + 1:j]), quote=False)
            out.append(f"<pre><code>{code}</code></pre>")
            i = j + 1
        elif m := re.match(r"(#{2,3}) (.+?)(?: \{#([\w-]+)\})?$", ln):
            n = len(m.group(1))
            out.append(f'<h{n} id="{m.group(3) or slugify(m.group(2))}">{_inline(m.group(2))}</h{n}>')
            i += 1
        elif ln.startswith("> "):
            j = i
            while j < len(lines) and lines[j].startswith("> "):
                j += 1
            out.append(f"<blockquote><p>{_inline(' '.join(x[2:] for x in lines[i:j]))}</p></blockquote>")
            i = j
        elif m := re.match(r"(- |\d+\. )", ln):
            mark = r"- " if ln.startswith("- ") else r"\d+\. "
            j, items = i, []
            while j < len(lines) and re.match(mark, lines[j]):
                items.append(re.sub(rf"^{mark}", "", lines[j]))
                j += 1
            tag = "ul" if ln.startswith("- ") else "ol"
            out.append(f"<{tag}>" + "".join(f"<li>{_inline(x)}</li>" for x in items) + f"</{tag}>")
            i = j
        elif ln.startswith("|") and i + 1 < len(lines) and re.match(r"\|[\s:|-]+\|$", lines[i + 1]):
            j = i + 2
            while j < len(lines) and lines[j].startswith("|"):
                j += 1
            head = "".join(f"<th>{c}</th>" for c in _cells(ln))
            body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in _cells(r)) + "</tr>" for r in lines[i + 2:j])
            out.append(f'<div class="table" tabindex="0"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
            i = j
        else:
            j = i + 1
            while j < len(lines) and lines[j].strip() and not special.match(lines[j]):
                j += 1
            out.append(f"<p>{_inline(' '.join(x.strip() for x in lines[i:j]))}</p>")
            i = j
    return "\n".join(out)


# ---------- Sources ----------
def _read(path: Path) -> dict[str, str]:
    raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = re.match(r"---\n([\s\S]*?)\n---\n([\s\S]*)$", raw)
    if not m:
        raise ValueError(f"Front matter missing in {path}")
    meta = dict(ln.split(": ", 1) for ln in m.group(1).split("\n") if ln.strip())
    return {**{k: v.strip() for k, v in meta.items()}, "body": m.group(2).strip()}


def load_site() -> dict[str, Any]:
    return json.loads((CONTENT / "site.json").read_text(encoding="utf-8"))


def load_guides() -> list[dict[str, str]]:
    guides = []
    for lc in LANGS:
        found = [{**_read(p), "lang": lc} for p in (CONTENT / "guides" / lc).glob("*.md")]
        guides += sorted(found, key=lambda g: int(g["order"]))
    return guides


def missing_owner_fields(site: dict[str, Any] | None = None) -> list[str]:
    owner = (site or load_site()).get("owner", {})
    return [] if str(owner.get("email") or "").strip() else ["email"]


def exposed_owner_fields(site: dict[str, Any] | None = None) -> list[str]:
    """Anything but the contact address would end up in the public repository."""
    return [k for k in (site or load_site()).get("owner", {}) if k != "email"]


def _owner_block(ui: dict[str, str], mail: str) -> str:
    link = f'<a href="mailto:{html.escape(mail)}">{html.escape(mail)}</a>'
    rows = "".join(f"<li><strong>{html.escape(ui['f_' + k])}:</strong> <span data-owner=\"{k}\"></span></li>" for k in PRIVATE_OWNER_FIELDS)
    fail = html.escape(ui["o_fail"].format(m=mail))
    return f"""<ul><li><strong>{html.escape(ui['f_email'])}:</strong> {link}</li></ul>
<p>{html.escape(ui['o_hint'])}</p>
<ul id="owner-details" tabindex="-1" hidden>{rows}</ul>
<p><button type="button" class="btn" id="owner-show" hidden>{html.escape(ui['o_show'])}</button></p>
<p id="owner-status" role="status" data-fail="{fail}"></p>
<noscript><p>{fail}</p></noscript>"""


# ---------- Pages ----------
def _app(lc: str, anchor: str = "") -> str:
    return ("/" if lc == "en" else f"/{lc}/") + anchor


def _page_path(name: str, lc: str) -> str:
    return f"/{name}" if lc == "en" else f"/{name}-{lc}"


def _alternates(site_url: str, by_lang: dict[str, str]) -> str:
    if len(by_lang) < 2:
        return ""
    rows = [(lc, by_lang[lc]) for lc in LANGS if lc in by_lang]
    if "en" in by_lang:
        rows.append(("x-default", by_lang["en"]))
    return "".join(f'\n  <link rel="alternate" hreflang="{hl}" href="{site_url}{path}">' for hl, path in rows)


def _shell(site_url: str, lc: str, path: str, title: str, description: str, body: str, *, head: str = "", kind: str = "website", index: bool = True) -> str:
    ui, t, d, url = UI[lc], html.escape(title), html.escape(description), site_url + path
    seo = f"""  <link rel="canonical" href="{url}">{head}
  <meta property="og:type" content="{kind}">
  <meta property="og:site_name" content="CRAComply">
  <meta property="og:locale" content="{ui['locale']}">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{t}">
  <meta property="og:description" content="{d}">
  <meta property="og:image" content="{site_url}/og.png">
  <meta name="twitter:card" content="summary_large_image">""" if index else '  <meta name="robots" content="noindex">'
    return f"""<!DOCTYPE html>
<html lang="{lc}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{t if len(title) > 53 else t + " | CRAComply"}</title>
  <meta name="description" content="{d}">
{seo}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <script>{THEME_JS}</script>
  <link rel="stylesheet" href="/pages.css">
</head>
<body>
  <a class="skip" href="#content">{html.escape(ui['skip'])}</a>
  <header class="top">
    <div class="wrap">
      <a class="brand" href="{_app(lc)}">{BRAND}</a>
      <nav>
        <a href="{_app(lc, '#scanner')}">{html.escape(ui['scanner'])}</a>
        <a href="/guides/#{lc}">{html.escape(ui['guides'])}</a>
        <a href="{_app(lc, '#pro-kit')}">{html.escape(ui['pro'])}</a>
      </nav>
    </div>
  </header>
{body}
  <footer class="foot">
    <div class="wrap">
      <p>{html.escape(ui['note'])}</p>
      <nav>
        <a href="{_page_path('legal', lc)}">{html.escape(ui['legal'])}</a>
        <a href="{_page_path('privacy', lc)}">{html.escape(ui['privacy'])}</a>
        <a href="https://github.com/cracomply-eu/cracomply" target="_blank" rel="noopener">GitHub</a>
        <a href="/feed.xml">RSS</a>
      </nav>
    </div>
  </footer>
</body>
</html>
"""


def _toc(body_html: str, ui: dict[str, str]) -> str:
    heads = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body_html)
    items = "".join(f'<li><a href="#{i}">{re.sub(r"<[^>]+>", "", t)}</a></li>' for i, t in heads)
    return f'<nav class="toc" aria-label="{html.escape(ui["toc"])}"><p>{html.escape(ui["toc"])}</p><ol>{items}</ol></nav>'


def _render_guide(g: dict[str, str], guides: list[dict[str, str]], site_url: str) -> str:
    lc, ui, path = g["lang"], UI[g["lang"]], f"/guides/{g['slug']}"
    body = render_markdown(g["body"])
    siblings = {o["lang"]: f"/guides/{o['slug']}" for o in guides if g.get("group") and o.get("group") == g["group"]}
    others = [o for o in guides if o["lang"] == lc and o is not g]
    related = "".join(f'<li><a href="/guides/{o["slug"]}">{html.escape(o["title"])}</a></li>' for o in others[:4])
    also = "".join(f' <a href="{siblings[x]}" hreflang="{x}" lang="{x}">{LANG_NAMES[x]}</a>' for x in LANGS if x in siblings and x != lc)
    ld = json.dumps({
        "@context": "https://schema.org", "@type": "TechArticle", "headline": g["title"], "description": g["description"],
        "dateModified": g["updated"], "inLanguage": lc, "image": f"{site_url}/og.png", "url": site_url + path,
        "author": {"@type": "Organization", "name": "CRAComply", "url": f"{site_url}/"},
        "mainEntityOfPage": {"@type": "WebPage", "@id": site_url + path},
    }, ensure_ascii=False).replace("</", "<\\/")
    main = f"""  <main id="content" class="wrap doc">
    <aside>{_toc(body, ui)}</aside>
    <article>
      <h1>{html.escape(g['title'])}</h1>
      <p class="lead">{html.escape(g['description'])}</p>
      <p class="meta">{html.escape(ui['updated'])} {_day(g['updated'], lc)}{also}</p>
{body}
    </article>
    <section class="next">
      <h2>{html.escape(ui['cta_t'])}</h2>
      <p>{html.escape(ui['cta_p'])}</p>
      <p class="actions"><a class="btn main" href="{_app(lc, '#scanner')}">{html.escape(ui['cta_a'])}</a><a class="btn" href="{_app(lc, '#pro-kit')}">{html.escape(ui['cta_b'])}</a></p>
      <h2>{html.escape(ui['related'])}</h2>
      <ul>{related}<li><a href="/guides/#{lc}">{html.escape(ui['all'])}</a></li></ul>
    </section>
  </main>"""
    head = _alternates(site_url, siblings) + f'\n  <script type="application/ld+json">{ld}</script>'
    return _shell(site_url, lc, path, g["title"], g["description"], main, head=head, kind="article")


def _render_hub(guides: list[dict[str, str]], site_url: str) -> str:
    jump = " ".join(f'<a href="#{lc}" lang="{lc}">{LANG_NAMES[lc]}</a>' for lc in LANGS)
    parts = []
    for lc in LANGS:
        rows = "".join(
            f'<li><a href="/guides/{g["slug"]}">{html.escape(g["title"])}</a><p>{html.escape(g["description"])}</p></li>'
            for g in guides if g["lang"] == lc
        )
        parts.append(f'<section id="{lc}" lang="{lc}"><h2>{LANG_NAMES[lc]}</h2><ul class="cards">{rows}</ul></section>')
    title = "Guides to the EU Cyber Resilience Act"
    desc = "What Regulation (EU) 2024/2847 asks of software makers: reporting, technical documentation, declaration of conformity, SBOM, dates and fines. In six languages."
    main = f'  <main id="content" class="wrap hub">\n    <h1>{title}</h1>\n    <p class="lead">{desc}</p>\n    <p class="meta">{jump}</p>\n    ' + "\n    ".join(parts) + "\n  </main>"
    return _shell(site_url, "en", "/guides/", title, desc, main)


def _render_fixed(name: str, lc: str, site: dict[str, Any]) -> tuple[str, str]:
    page, ui = _read(CONTENT / "pages" / f"{name}.{lc}.md"), UI[lc]
    head = _alternates(site["siteUrl"], {x: _page_path(name, x) for x in LANGS})
    body = render_markdown(page["body"])
    if name == "legal":
        body = body.replace("<p>{{owner}}</p>", _owner_block(ui, site["owner"]["email"]))
        stamp = hashlib.sha256((CONTENT.parent / "public" / "legal-owner.js").read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]
        head += f'\n  <script src="/legal-owner.js?v={stamp}" defer></script>'
    main = f"""  <main id="content" class="wrap doc">
    <aside>{_toc(body, ui)}</aside>
    <article>
      <h1>{html.escape(page['title'])}</h1>
      <p class="meta">{html.escape(ui['updated'])} {_day(page['updated'], lc)}</p>
{body}
    </article>
  </main>"""
    return _shell(site["siteUrl"], lc, _page_path(name, lc), page["title"], page["description"], main, head=head), page["updated"]


def _render_404(site_url: str) -> str:
    msgs = {
        "en": "This page does not exist.", "es": "Esta página no existe.", "de": "Diese Seite existiert nicht.",
        "fr": "Cette page n’existe pas.", "it": "Questa pagina non esiste.", "nl": "Deze pagina bestaat niet.",
    }
    rows = "".join(
        f'<li lang="{lc}">{msgs[lc]} <a href="{_app(lc, "#scanner")}">{html.escape(UI[lc]["scanner"])}</a> · <a href="/guides/#{lc}">{html.escape(UI[lc]["guides"])}</a></li>'
        for lc in LANGS
    )
    main = f'  <main id="content" class="wrap lost">\n    <p class="code">404</p>\n    <h1>Page not found</h1>\n    <ul>{rows}</ul>\n  </main>'
    return _shell(site_url, "en", "/404", "Page not found", "The address does not match any page on this site.", main, index=False)


def _render_redirects() -> str:
    rows = ["# Retired guides now live inside the SBOM guide"]
    for slug, frag in RETIRED_GUIDES.items():
        rows += [f"/guides/{slug}{ext} /guides/{SBOM_GUIDE}#{frag} 301" for ext in ("", ".html")]
    rows.append("# Usual addresses people and crawlers try")
    rows += [f"{src} {dst} 301" for src, dst in PAGE_ALIASES.items()]
    return "\n".join(rows) + "\n"


def _render_llms(guides: list[dict[str, str]], site_url: str) -> str:
    rows = "\n".join(f"- [{g['title']}]({site_url}/guides/{g['slug']}): {g['description']}" for g in guides if g["lang"] == "en")
    names = {"es": "Spanish", "de": "German", "fr": "French", "it": "Italian", "nl": "Dutch"}
    homes = ", ".join(f"[{name}]({site_url}/{lc}/)" for lc, name in names.items())
    return f"""# CRAComply

> Free browser tool for Regulation (EU) 2024/2847 (Cyber Resilience Act): reads dependency files and SBOMs, looks up known vulnerabilities in OSV.dev and the CISA KEV catalogue, and exports a CycloneDX 1.6 SBOM. It does not certify compliance and does not send notifications to authorities.

The scanner, the SBOM export, the product classifier, the Annex I checklist and the Article 14 deadline calculator are free. OpenVEX, CSV, the PDF report and Annexes V and VII are shown as samples; the full versions are in the Pro Kit (39 EUR, one payment per company), an offline generator with Word and Excel files in six languages.

## Tool

- [Scanner]({site_url}/): npm, Python, Go, Rust, PHP, Java, .NET, Ruby, Dart, Elixir and Swift dependency files, plus CycloneDX and SPDX
- The same tool in {homes}

## Guides

{rows}
- [Guides in Spanish, German, French, Italian and Dutch]({site_url}/guides/)

## Policies

- [Legal notice and terms]({site_url}/legal)
- [Privacy]({site_url}/privacy)
"""


MONTHS = {
    "en": "January February March April May June July August September October November December",
    "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
    "de": "Januar Februar März April Mai Juni Juli August September Oktober November Dezember",
    "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre",
    "it": "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre",
    "nl": "januari februari maart april mei juni juli augustus september oktober november december",
}


def _day(iso: str, lc: str) -> str:
    """The date as it is written in that language, inside a <time> that keeps the exact value."""
    year, month, day = (int(x) for x in iso.split("-"))
    name = MONTHS[lc].split()[month - 1]
    first = f"{day}." if lc == "de" else "1er" if lc == "fr" and day == 1 else str(day)
    text = f"{first} de {name} de {year}" if lc == "es" else f"{first} {name} {year}"
    return f'<time datetime="{iso}">{text}</time>'


def render_site(guides: list[dict[str, str]]) -> dict[str, str]:
    """Every generated page except the vulnerability feed, keyed by path inside public/."""
    site = load_site()
    url = site["siteUrl"]
    out = {f"guides/{g['slug']}.html": _render_guide(g, guides, url) for g in guides}
    out["guides/index.html"] = _render_hub(guides, url)
    dated: list[tuple[str, str | None]] = [("/", None), *((f"/{lc}/", None) for lc in LANGS if lc != "en"), ("/guides/", max(g["updated"] for g in guides))]
    dated += [(f"/guides/{g['slug']}", g["updated"]) for g in guides]
    for name in ("legal", "privacy"):
        for lc in LANGS:
            path = _page_path(name, lc)
            out[f"{path[1:]}.html"], updated = _render_fixed(name, lc, site)
            dated.append((path, updated))
    out["404.html"] = _render_404(url)
    out["_redirects"] = _render_redirects()
    out["llms.txt"] = _render_llms(guides, url)
    out[".well-known/security.txt"] = (
        f"Contact: {site['repository']}/security/advisories/new\nExpires: {site['securityTxtExpires']}\n"
        f"Preferred-Languages: en, es\nCanonical: {url}/.well-known/security.txt\nPolicy: {site['repository']}/blob/main/SECURITY.md\n"
    )
    out["robots.txt"] = f"User-agent: *\nAllow: /\nSitemap: {url}/sitemap.xml\n"
    rows = "\n".join(
        f"  <url><loc>{html.escape(url + p)}</loc>{f'<lastmod>{d}</lastmod>' if d else ''}</url>" for p, d in dated
    )
    out["sitemap.xml"] = f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}\n</urlset>\n'
    return out
