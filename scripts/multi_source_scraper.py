#!/usr/bin/env python3
"""Multi-source Pakistan jobs collector for NaukriGhar.

Reads enabled sources from Supabase. Supports RSS/Atom, JSON-LD JobPosting,
and linked job-detail pages. Unverified discoveries stay pending; only jobs
with a direct employer/recruitment application route can be published.
"""
import hashlib
import io
import json
import os
import re
import sys
import time
from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from PIL import Image
import pytesseract

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SERVICE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
HEADERS = {"apikey": SERVICE_KEY, "Authorization": f"Bearer {SERVICE_KEY}",
           "Content-Type": "application/json",
           "Prefer": "resolution=merge-duplicates,return=minimal"}
HTTP = requests.Session()
HTTP.headers.update({"User-Agent": "NaukriGharJobsBot/2.0 (+https://naukrighar-ecob.vercel.app)"})
TODAY = datetime.now(ZoneInfo('Asia/Karachi')).date()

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

def normalize_digits(value):
    return str(value or "").translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789"))

URDU_MONTHS = {
    "جنوری": "January", "فروری": "February", "مارچ": "March",
    "اپریل": "April", "مئی": "May", "جون": "June",
    "جولائی": "July", "اگست": "August", "ستمبر": "September",
    "اکتوبر": "October", "نومبر": "November", "دسمبر": "December",
}

def date_value(value):
    if not value:
        return None
    s = normalize_digits(value).strip().replace("،", ",")
    for urdu, english in URDU_MONTHS.items():
        s = s.replace(urdu, english)
    s = re.sub(r"\s+", " ", s)
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%d.%m.%Y",
                "%d-%m-%y", "%d/%m/%y", "%d.%m.%y",
                "%d %B %Y", "%d %b %Y", "%B %d, %Y", "%b %d, %Y"):
        try:
            return datetime.strptime(s, fmt).date().isoformat()
        except ValueError:
            pass
    try:
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        return datetime.fromisoformat(s).date().isoformat()
    except Exception:
        try:
            return parsedate_to_datetime(s).date().isoformat()
        except Exception:
            return None

def email_from(text):
    normalized = normalize_digits(text)
    m = re.search(r"[A-Z0-9._%+-]+\s*@\s*[A-Z0-9.-]+\s*\.\s*[A-Z]{2,}", normalized, re.I)
    return re.sub(r"\s+", "", m.group(0)).lower() if m else None

def phone_from(text):
    normalized = normalize_digits(text)
    matches = re.findall(r"(?:\+92|0092|0)\s?[0-9][0-9\s().-]{7,16}", normalized)
    for item in matches:
        digits = re.sub(r"\D", "", item)
        if digits.startswith("0092"):
            if len(digits[4:]) in (10, 11):
                return item.strip()
        elif digits.startswith("92"):
            if len(digits[2:]) in (10, 11):
                return item.strip()
        elif digits.startswith("0") and not digits.startswith("00") and 10 <= len(digits) <= 13:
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

def is_allowed_rozee_application(url):
    parsed = urlparse(url or "")
    host = (parsed.hostname or "").lower().removeprefix("www.")
    path = parsed.path.lower()
    return host == "rozee.pk" and "/the-bank-of-punjab-bop-segment-head-digital-lending" in path

def parse_jobposting(obj, page_url):
    org = obj.get("hiringOrganization") or {}
    loc = obj.get("jobLocation") or {}
    if isinstance(loc, list):
        loc = loc[0] if loc else {}
    addr = loc.get("address") or {} if isinstance(loc, dict) else {}
    city = clean(addr.get("addressLocality") or addr.get("addressRegion") or "Pakistan")
    description = BeautifulSoup(clean(obj.get("description")), "html.parser").get_text(" ", strip=True)
    apply_url = clean(obj.get("directApply") or obj.get("applicationUrl") or "")
    if not apply_url:
        for printed_url in re.findall(r"(?:https?://|www\.)[^\s<>]+|[A-Za-z0-9.-]+\.(?:gov\.pk|edu\.pk|org\.pk|com\.pk)(?:/[^\s<>]*)?", description, re.I):
            candidate = printed_url.rstrip(".,;:)]}")
            if candidate.lower().startswith("www."):
                candidate = "https://" + candidate
            elif not candidate.lower().startswith(("http://", "https://")):
                candidate = "https://" + candidate
            host = (urlparse(candidate).hostname or "").lower()
            blocked = ("skillzdunya.com", "dailyads.pk", "asami.pk", "pakrozgar.pk",
                       "pakistanjobsbank.com", "rozee.pk", "mustakbil.com", "paperpk.com",
                       "jobz.pk", "ilmkidunya.com", "facebook.com", "google.com",
                       "youtube.com", "youtu.be", "instagram.com", "linkedin.com")
            if host and (is_allowed_rozee_application(candidate) or not any(host == domain or host.endswith("." + domain) for domain in blocked)):
                apply_url = candidate
                break
    return {
        "title": clean(obj.get("title") or obj.get("name")),
        "company": clean(org.get("name") if isinstance(org, dict) else org),
        "city": city,
        "description": description,
        "qualification": clean(obj.get("educationRequirements")),
        "experience": clean(obj.get("experienceRequirements")),
        "salary": clean(obj.get("baseSalary")),
        "last_date": date_value(obj.get("validThrough")),
        "posted_at": date_value(obj.get("datePosted")),
        "apply_url": apply_url,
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

    # Newspaper article pages often contain the actual vacancy only as an image
    # cutting. OCR the large ad images so contacts, deadlines and application
    # instructions can be extracted instead of saving the article headline alone.
    ocr_parts = []
    if source.get("source_type") == "newspaper":
        seen_images = set()
        for img in soup.find_all("img"):
            raw = (img.get("src") or img.get("data-src") or img.get("data-lazy-src")
                   or img.get("data-original") or "")
            if not raw and img.get("srcset"):
                raw = img.get("srcset").split(",")[0].strip().split(" ")[0]
            image_url = urljoin(response.url, raw) if raw else ""
            if not image_url or image_url in seen_images:
                continue
            image_parts = urlparse(image_url)
            page_host = (urlparse(response.url).hostname or "").lower()
            image_host = (image_parts.hostname or "").lower()
            if image_parts.scheme not in ("http", "https") or not image_host:
                continue
            if image_host != page_host and not image_host.endswith("." + page_host):
                continue
            seen_images.add(image_url)
            try:
                image_response = HTTP.get(image_url, timeout=8)
                if not image_response.ok or len(image_response.content) > 8_000_000:
                    continue
                image = Image.open(io.BytesIO(image_response.content)).convert("L")
                if image.width < 450 or image.height < 220:
                    continue
                try:
                    text = pytesseract.image_to_string(image, lang="eng+urd", timeout=6)
                except Exception:
                    text = pytesseract.image_to_string(image, lang="eng", timeout=6)
                if len(clean(text)) > 35:
                    ocr_parts.append(clean(text))
            except Exception as exc:
                print(f"  OCR skipped {image_url}: {str(exc)[:100]}")
            if len(ocr_parts) >= 2:
                break

    for tag in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        tag.decompose()
    page_text = clean(soup.get_text(" ", strip=True))
    body = clean(page_text + " " + " ".join(ocr_parts))
    if len(body) < 80:
        return []

    company = ""
    aggregator_names = r"(dailyads|asami|pakrozgar|skillzdunya|pakistan jobs bank|rozee|mustakbil|paperpk|jobz\.pk|ilmkidunya)"
    for key in ("og:site_name", "author"):
        meta = soup.find("meta", attrs={"property": key}) or soup.find("meta", attrs={"name": key})
        candidate = clean(meta.get("content")) if meta else ""
        if candidate and not re.search(aggregator_names, candidate, re.I):
            company = candidate
        company_match = re.search(
        r"(?:Employer|Organization|Company|Department|Institute)\s*[:：-]\s*([A-Z][A-Za-z0-9&().,' -]{2,90})",
        body, re.I
    )
    if company_match:
        company = company_match.group(1).strip(" .,-")
    if not company:
        company_match = re.search(
            r"^([A-Z][A-Za-z0-9&().,' -]{2,75}?)\s+(?:jobs?|vacancies|recruitment|careers?)\b",
            title, re.I
        )
        if company_match:
            company = company_match.group(1).strip(" .,-")
    if not company or re.fullmatch(r"(latest|latest govt|today.?s govt|government|private|pakistan|jobs?|careers?|vacancies|recruitment|opportunities)", company, re.I):
        return []

    source_host = (urlparse(source.get("homepage_url", "")).hostname or "").lower()
    blocked_hosts = (
        "dailyads.pk", "asami.pk", "pakrozgar.pk", "skillzdunya.com",
        "pakistanjobsbank.com", "rozee.pk", "mustakbil.com", "paperpk.com",
        "jobz.pk", "ilmkidunya.com", "facebook.com", "google.com",
        "youtube.com", "youtu.be", "instagram.com", "linkedin.com",
        "tiktok.com", "x.com", "twitter.com"
    )
    apply_url = None
    for a in soup.find_all("a", href=True):
        label = clean(a.get_text(" ", strip=True)).lower()
        href = urljoin(response.url, a["href"])
        parsed = urlparse(href)
        host = (parsed.hostname or "").lower()
        apply_words = ("apply", "career", "recruit", "application", "vacancy", "job portal", "register")
        path_words = ("/careers", "/career", "/apply", "/recruit", "/job-application")
        if parsed.scheme not in ("http", "https") or not host:
            continue
        if any(host == blocked or host.endswith("." + blocked) for blocked in blocked_hosts) and not is_allowed_rozee_application(href):
            continue
        if any(word in label for word in apply_words) or any(word in parsed.path.lower() for word in path_words):
            if canonical(href) != canonical(response.url):
                apply_url = href
                break
    # Some newspaper cuttings print the application URL as plain text rather
    # than a clickable link. Recover that URL from the OCR text as well.
    if not apply_url:
        for printed_url in re.findall(r"(?:https?://|www\.)[^\s<>]+", body, re.I):
            candidate = printed_url.rstrip(".,;:)]}")
            if candidate.lower().startswith("www."):
                candidate = "https://" + candidate
            parsed = urlparse(candidate)
            host = (parsed.hostname or "").lower()
            if parsed.scheme in ("http", "https") and host and (is_allowed_rozee_application(candidate) or not any(
                host == blocked or host.endswith("." + blocked) for blocked in blocked_hosts
            )):
                apply_url = candidate
                break

    deadline = None
    date_patterns = (
        r"(?:last date|closing date|deadline|apply before|applications? close(?:s)? on|last date to apply|آخری تاریخ|درخواست دینے کی آخری تاریخ)\s*[:：-]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{1,2}\s+[A-Za-zآ-ی]+\s+\d{4}|\d{4}-\d{2}-\d{2})",
    )
    for pattern in date_patterns:
        dm = re.search(pattern, normalize_digits(body), re.I)
        if dm:
            deadline = date_value(dm.group(1))
            if deadline:
                break
    contact_text = " ".join(ocr_parts) if ocr_parts else body
    return [{
        "title": title, "company": company, "city": "Pakistan",
        "description": body[:5000], "last_date": deadline,
        "apply_url": apply_url, "source_url": response.url,
        "_contact_text": contact_text,
        "application_email": email_from(contact_text),
        "contact_phone": phone_from(contact_text),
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
            if not url or not title:
                continue
            try:
                detailed = extract_detail(url, source)
                records.extend(detailed)
            except Exception as exc:
                print(f"  feed detail skipped {url}: {str(exc)[:120]}")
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
        if "Shaukat Khanum" in source.get("source_name", ""):
            if not any(k in low for k in ("career", "vacan", "recruit", "job", "apply")):
                continue
        elif not any(k in low for k in ("job", "career", "vacan", "recruit", "advertisement", "position", "project", "apply")):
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
    for label, href in candidates[:12 if source.get("source_type") == "newspaper" else 20]:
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
    if source.get("source_name") == "KPPSC" and title.lower().strip() in (
        "khyber pakhtunkhwa public service commission", "kp public service commission"
    ):
        return None
    # Reject category/index/editorial pages and generic page headings.
    generic_title = re.search(r"\b(career advice|job advice|interview tips|how to apply guide|job search tips|syllabus|test preparation|closing soon jobs|test schedule|all jobs in pakistan|latest jobs in pakistan|latest govt jobs in pakistan|today's govt jobs in pakistan|jobs by newspaper|jobs by testing agencies|search jobs in pakistan|support a project|projects of skmt|jobs in (?:karachi|lahore|islamabad|peshawar|multan|faisalabad|rawalpindi|kpk|sindh|punjab|balochistan)|government jobs in pakistan|private jobs in pakistan|female jobs in pakistan|remote jobs in pakistan|spot & report a fake job|(?:fpsc|ppsc|spsc|bpsc|kppsc|ajkpsc) jobs|pak army jobs|police jobs in pakistan|bank jobs in pakistan|teaching jobs in pakistan|railway jobs in pakistan|national job portal jobs|your first job starts|latest jobs 20\d{2})\b", title, re.I)
    path = urlparse(url).path.lower().rstrip("/")
    index_paths = ("/jobs", "/jobs/in/karachi", "/jobs/in/lahore", "/jobs/in/islamabad",
                   "/jobs/private", "/jobs/remote", "/freshers-jobs", "/female-jobs",
                   "/international-jobs", "/government-jobs-pakistan", "/jobs/closing-soon",
                   "/jobs/test-schedule", "/jobs-by-newspaper")
    if generic_title or path in index_paths or re.fullmatch(r"(latest|government|private|pakistan|jobs?|careers?|vacancies|recruitment|opportunities)", company, re.I):
        return None
    if "Shaukat Khanum" in source.get("source_name", "") and not re.search(r"/careers?(?:/|$)", urlparse(url).path, re.I):
        return None
    deadline = date_value(item.get("last_date"))
    apply_url = clean(item.get("apply_url"))
    if apply_url and not apply_url.startswith(("https://", "http://")):
        apply_url = ""
    apply_host = (urlparse(apply_url).hostname or "").lower()
    if apply_url and re.search(r"\.(?:jpg|jpeg|png|gif|webp|svg|pdf)(?:$|[?#])", urlparse(apply_url).path, re.I):
        apply_url = None
        apply_host = ""
    blocked_hosts = (
        "skillzdunya.com", "pakrozgar.pk", "dailyads.pk", "asami.pk",
        "pakistanjobsbank.com", "rozee.pk", "mustakbil.com", "paperpk.com",
        "jobz.pk", "ilmkidunya.com", "facebook.com", "google.com",
        "linkedin.com", "youtube.com", "youtu.be", "instagram.com",
        "tiktok.com", "x.com", "twitter.com"
    )
    if apply_host and any(apply_host == host or apply_host.endswith("." + host) for host in blocked_hosts) and not is_allowed_rozee_application(apply_url):
        apply_url = None
    description = clean(item.get("description"))
    # Newspaper contacts come from OCR text, not the newspaper site's footer.
    contact_text = clean(item.get("_contact_text") or description)
    email = clean(item.get("application_email")) or email_from(contact_text)
    phone = clean(item.get("contact_phone")) or phone_from(contact_text)
    verified = bool(apply_url or email or phone)
    status = "expired" if deadline and date.fromisoformat(deadline) < TODAY else ("published" if verified else "pending")
    identity = canonical(url)
    dedupe = source["source_name"].lower().replace(" ", "-") + ":" + hashlib.sha256(identity.encode()).hexdigest()
    if not description:
        description = f"{title} at {company}. See the original advertisement for full details."
    return {
        "title": title[:250], "company": company[:250],
        "city": clean(item.get("city"))[:120] or "Pakistan",
        "category": "Other", "description": description[:5000],
        "qualification": clean(item.get("qualification"))[:2000] or None,
        "salary": clean(item.get("salary"))[:250] or None,
        "apply_url": apply_url or None, "application_email": email,
        "contact_phone": phone, "source_name": source["source_name"],
        "source_url": url, "last_date": deadline,
        "is_newspaper": source["source_type"] == "newspaper",
        "status": status, "dedupe_key": dedupe,
        "posted_at": datetime.now(timezone.utc).isoformat(),
        "is_verified": verified, "source_id": source["id"],
        "source_job_id": hashlib.sha256(identity.encode()).hexdigest()[:32],
        "experience": clean(item.get("experience"))[:250] or None,
        "department": company[:250], "apply_instructions": None,
        "tags": [source["source_type"]],
    }

def archive_expired_jobs():
    now = datetime.now(timezone.utc).isoformat()
    for old_status in ("published", "pending"):
        sb("PATCH", "jobs", {"status": "eq." + old_status, "last_date": "lt." + TODAY.isoformat()},
           {"status": "expired", "updated_at": now})
        sb("PATCH", "jobs", {"status": "eq." + old_status, "expires_at": "lt." + now},
           {"status": "expired", "updated_at": now})

def main():
    archive_expired_jobs()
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
    archive_expired_jobs()
    print(f"Multi-source run complete: {total} saved; {failures} source errors.")
    if failures == len(sources) and sources:
        raise RuntimeError("Every enabled source failed")

if __name__ == "__main__":
    main()
