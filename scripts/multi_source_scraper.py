#!/usr/bin/env python3
"""Multi-source Pakistan jobs collector for NaukriGhar.

Reads enabled sources from Supabase. Supports RSS/Atom, JSON-LD JobPosting,
and linked job-detail pages. Unverified discoveries stay pending; only jobs
with a direct employer/recruitment application route can be published.
"""
import hashlib
import json
import os
import re
import sys
import time
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SERVICE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
HEADERS = {"apikey": SERVICE_KEY, "Authorization": f"Bearer {SERVICE_KEY}",
           "Content-Type": "application/json",
           "Prefer": "resolution=merge-duplicates,return=minimal"}
HTTP = requests.Session()
HTTP.headers.update({"User-Agent": "NaukriGharJobsBot/2.0 (+https://naukrighar-ecob.vercel.app)"})
TODAY = date.today()

def sb(method, path, params=None, payload=None):
    r = HTTP.request(method, f"{SUPABASE_URL}/rest/v1/{path}", headers=HEADERS,
                     params=params, json=payload, timeout=35)
    if not r.ok:
        raise requests.HTTPError(f"{r.status_code} {r.reason} for {r.url}: {r.text[:500]}", response=r)
    return r.json() if r.content else None

def get(url):
    r = HTTP.get(url, timeout=6, allow_redirects=True)
    r.raise_for_status()
    if len(r.content) > 5_000_000:
        raise ValueError("Source page too large")
    return r

def clean(value):
    if isinstance(value, list):
        return ", ".join(clean(x) for x in value if x)
    if isinstance(value, dict):
        return clean(value.get("name") or value.get("title") or value.get("value") or "")
    return re.sub(r"\s+", " ", str(value or "")).strip()

def date_value(value):
    if not value:
        return None
    try:
        s = str(value).strip()
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
            return s
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        return datetime.fromisoformat(s).date().isoformat()
    except Exception:
        try:
            return parsedate_to_datetime(str(value)).date().isoformat()
        except Exception:
            return None

def email_from(text):
    m = re.search(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", text or "", re.I)
    return m.group(0).lower() if m else None

def phone_from(text):
    matches = re.findall(r"(?:\+92|0092|0)\s?[0-9][0-9\s().-]{7,14}", text or "")
    for item in matches:
        digits = re.sub(r"\D", "", item)
        if 10 <= len(digits) <= 13:
            return item.strip()
    return None

def jsonld_jobs(soup):
    found = []
    for tag in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(tag.string or tag.get_text())
        except Exception:
            continue
        stack = data if isinstance(data, list) else [data]
        while stack:
            obj = stack.pop()
            if isinstance(obj, list):
                stack.extend(obj)
            elif isinstance(obj, dict):
                typ = obj.get("@type", [])
                if isinstance(typ, str):
                    typ = [typ]
                if "JobPosting" in typ:
                    found.append(obj)
                for key in ("@graph", "itemListElement", "mainEntity"):
                    if key in obj:
                        stack.append(obj[key])
    return found

def canonical(url):
    p = urlparse(url)
    return f"{p.scheme.lower()}://{p.netloc.lower()}{p.path.rstrip('/')}" if p.scheme and p.netloc else url

def parse_jobposting(obj, page_url):
    org = obj.get("hiringOrganization") or {}
    loc = obj.get("jobLocation") or {}
    if isinstance(loc, list):
        loc = loc[0] if loc else {}
    addr = loc.get("address") or {} if isinstance(loc, dict) else {}
    city = clean(addr.get("addressLocality") or addr.get("addressRegion") or "Pakistan")
    return {
        "title": clean(obj.get("title") or obj.get("name")),
        "company": clean(org.get("name") if isinstance(org, dict) else org),
        "city": city,
        "description": BeautifulSoup(clean(obj.get("description")), "html.parser").get_text(" ", strip=True),
        "qualification": clean(obj.get("educationRequirements")),
        "experience": clean(obj.get("experienceRequirements")),
        "salary": clean(obj.get("baseSalary")),
        "last_date": date_value(obj.get("validThrough")),
        "posted_at": date_value(obj.get("datePosted")),
        "apply_url": clean(obj.get("directApply") or obj.get("applicationUrl") or ""),
        "source_url": page_url,
    }

def extract_detail(url, source):
    response = get(url)
    soup = BeautifulSoup(response.text, "html.parser")
    structured = jsonld_jobs(soup)
    if structured:
        return [parse_jobposting(x, response.url) for x in structured]
    title_tag = soup.find("h1") or soup.find("title")
    title = clean(title_tag.get_text(" ", strip=True) if title_tag else "")
    if not title or len(title) > 240:
        return []
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        tag.decompose()
    body = clean(soup.get_text(" ", strip=True))
    if len(body) < 120:
        return []
    # Employer names are accepted only from explicit page metadata/labels.
    company = ""
    for key in ("og:site_name", "author"):
        meta = soup.find("meta", attrs={"property": key}) or soup.find("meta", attrs={"name": key})
        if meta and clean(meta.get("content")):
            company = clean(meta.get("content"))
            break
    m = re.search(r"(?:Employer|Organization|Company|Department)\s*[:：-]\s*([A-Z][A-Za-z0-9&().,' -]{2,90})", body)
    if not company and m:
        company = m.group(1).strip()
    # Never invent an employer from the source brand.
    if not company:
        return []
    apply_url = None
    for a in soup.find_all("a", href=True):
        label = clean(a.get_text(" ", strip=True)).lower()
        href = urljoin(response.url, a["href"])
        if any(k in label for k in ("apply online", "apply now", "online application", "submit application")):
            if urlparse(href).scheme in ("http", "https"):
                apply_url = href
                break
    deadline = None
    dm = re.search(r"(?:last date|closing date|deadline|apply before)\s*[:：-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})", body, re.I)
    if dm:
        raw = dm.group(1)
        for fmt in ("%d-%m-%Y", "%d/%m/%Y", "%d-%m-%y", "%d/%m/%y", "%d %B %Y", "%d %b %Y"):
            try:
                deadline = datetime.strptime(raw, fmt).date().isoformat()
                break
            except ValueError:
                pass
    return [{
        "title": title, "company": company, "city": "Pakistan",
        "description": body[:5000], "last_date": deadline,
        "apply_url": apply_url, "source_url": response.url,
    }]

def discover(source):
    start = source.get("jobs_url") or source.get("feed_url") or source["homepage_url"]
    response = get(start)
    ctype = response.headers.get("content-type", "").lower()
    if "xml" in ctype or response.text.lstrip().startswith(("<?xml", "<rss", "<feed")):
        soup = BeautifulSoup(response.text, "xml")
        records = []
        for item in soup.find_all(["item", "entry"])[:80]:
            link = item.find("link")
            url = (link.get("href") if link and link.has_attr("href") else link.get_text(strip=True) if link else "")
            url = urljoin(response.url, url)
            title = clean(item.find(["title"]).get_text(" ", strip=True) if item.find("title") else "")
            if url and title:
                records.append({"title": title, "source_url": url, "company": "",
                                "city": "Pakistan", "description": clean(item.get_text(" ", strip=True))})
        return records
    soup = BeautifulSoup(response.text, "html.parser")
    jobs = [parse_jobposting(x, response.url) for x in jsonld_jobs(soup)]
    if jobs:
        return jobs
    # Crawl a bounded number of job-like links from the source listing.
    candidates = []
    for a in soup.find_all("a", href=True):
        label = clean(a.get_text(" ", strip=True))
        href = urljoin(response.url, a["href"])
        low = (label + " " + href).lower()
        if len(label) < 8 or len(label) > 180:
            continue
        if not any(k in low for k in ("job", "career", "vacan", "recruit", "advertisement", "position", "project", "apply")):
            continue
        parsed_href = urlparse(href)
        if parsed_href.scheme not in ("http", "https"):
            continue
        host = (parsed_href.hostname or "").lower()
        blocked_hosts = ("youtube.com", "youtu.be", "facebook.com", "instagram.com", "tiktok.com", "linkedin.com", "x.com", "twitter.com")
        if any(host == blocked or host.endswith("." + blocked) for blocked in blocked_hosts):
            continue
        if canonical(href) == canonical(response.url):
            continue
        candidates.append((label, href))
    seen, records = set(), []
    for label, href in candidates[:20]:
        key = canonical(href)
        if key in seen:
            continue
        seen.add(key)
        try:
            found = extract_detail(href, source)
            for item in found:
                if not item.get("title"):
                    item["title"] = label
                records.append(item)
        except Exception as exc:
            print(f"  detail skipped {href}: {str(exc)[:160]}")
        time.sleep(0.08)
    return records

def normalize(item, source):
    title = clean(item.get("title"))
    company = clean(item.get("company"))
    url = clean(item.get("source_url"))
    if not title or not company or not url or not url.startswith("http"):
        return None
    # Exclude editorial/help pages that are not actual vacancies.
    if re.search(r"\b(career advice|job advice|interview tips|how to apply guide|job search tips|syllabus|test preparation)\b", title, re.I):
        return None
    deadline = date_value(item.get("last_date"))
    if deadline and date.fromisoformat(deadline) < TODAY:
        return None
    apply_url = clean(item.get("apply_url"))
    if apply_url and not apply_url.startswith(("https://", "http://")):
        apply_url = ""
    apply_host = (urlparse(apply_url).hostname or "").lower()
    blocked_hosts = ("skillzdunya.com", "rozee.pk", "mustakbil.com", "paperpk.com", "jobz.pk", "ilmkidunya.com", "facebook.com", "google.com", "linkedin.com", "indeed.com", "glassdoor.com")
    if apply_host and any(apply_host == host or apply_host.endswith("." + host) for host in blocked_hosts):
        apply_url = ""
        apply_host = ""
    source_host = (urlparse(source["homepage_url"]).hostname or "").lower()
    # A portal's own apply link is acceptable only for official recruitment sources.
    official_types = {"government", "private"}
    direct_route = bool(apply_url and source["source_type"] in official_types and
                        (apply_host == source_host or apply_host.endswith("." + source_host)))
    # Aggregator/newspaper leads remain pending until an employer channel is confirmed.
    email = email_from(item.get("description", "")) if source["source_type"] == "newspaper" else None
    phone = phone_from(item.get("description", "")) if source["source_type"] == "newspaper" else None
    verified = bool(direct_route)
    status = "published" if verified else "pending"
    if not apply_url:
        apply_url = None
    identity = canonical(url)
    dedupe = source["source_name"].lower().replace(" ", "-") + ":" + hashlib.sha256(identity.encode()).hexdigest()
    description = clean(item.get("description")) or f"{title} at {company}. See original listing for full details."
    return {
        "title": title[:250], "company": company[:250],
        "city": clean(item.get("city"))[:120] or "Pakistan",
        "category": "Other", "description": description[:5000],
        "qualification": clean(item.get("qualification"))[:2000] or None,
        "salary": clean(item.get("salary"))[:250] or None,
        "apply_url": apply_url, "application_email": email, "contact_phone": phone,
        "source_name": source["source_name"], "source_url": url,
        "last_date": deadline, "is_newspaper": source["source_type"] == "newspaper",
        "status": status, "dedupe_key": dedupe, "posted_at": datetime.now(timezone.utc).isoformat(),
        "is_verified": verified, "source_id": source["id"],
        "source_job_id": hashlib.sha256(identity.encode()).hexdigest()[:32],
        "experience": clean(item.get("experience"))[:250] or None,
        "department": company[:250], "apply_instructions": None,
        "tags": [source["source_type"]],
    }

def main():
    sources = sb("GET", "job_sources", {"select": "*", "is_enabled": "eq.true", "order": "source_name"})
    total, failures = 0, 0
    for source in sources:
        name = source["source_name"]
        if source.get("source_type") == "aggregator" and "SkillzDunya" in name:
            continue  # handled by the existing API-specific importer
        count = 0
        try:
            records = discover(source)
            batch = []
            for item in records:
                normalized = normalize(item, source)
                if normalized:
                    batch.append(normalized)
            # Upsert in small batches; duplicate source links are stable across runs.
            for i in range(0, len(batch), 50):
                sb("POST", "jobs", {"on_conflict": "dedupe_key"}, batch[i:i+50])
            count = len(batch)
            total += count
            sb("PATCH", "job_sources", {"id": "eq." + source["id"]},
               {"last_fetched_at": datetime.now(timezone.utc).isoformat(),
                "last_status": "ok", "last_error": None})
            sb("POST", "scraper_runs", payload={"source": name, "jobs_found": count, "status": "ok"})
            print(f"{name}: found {len(records)}, saved {count}")
        except Exception as exc:
            failures += 1
            message = str(exc)[:1500]
            print(f"{name}: ERROR {message}", file=sys.stderr)
            try:
                sb("PATCH", "job_sources", {"id": "eq." + source["id"]},
                   {"last_fetched_at": datetime.now(timezone.utc).isoformat(),
                    "last_status": "error", "last_error": message})
                sb("POST", "scraper_runs", payload={"source": name, "jobs_found": 0,
                   "status": "error", "error": message})
            except Exception:
                pass
    print(f"Multi-source run complete: {total} saved; {failures} source errors.")
    if failures == len(sources) and sources:
        raise RuntimeError("Every enabled source failed")

if __name__ == "__main__":
    main()
