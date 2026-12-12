#!/usr/bin/env python3
"""Import open Pakistan job advertisements from the SkillzDunya public API.

The API is read-only and requires attribution. Every imported listing links back
to its canonical SkillzDunya page and, when available, the original publisher.
"""
import hashlib
import os
import re
import sys
from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo
from urllib.parse import urlparse

import requests

API_URL = "https://skillzdunya.com/index.php/api/v1/jobs"
SOURCE_NAME = "SkillzDunya Pakistan Jobs API"
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SERVICE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
HEADERS = {
    # Supabase sb_secret_* keys are API keys, not JWTs: send apikey only.
    "apikey": SERVICE_KEY,
    "Content-Type": "application/json",
    "Prefer": "resolution=merge-duplicates,return=minimal",
}
session = requests.Session()
session.headers.update({"User-Agent": "NaukriGharJobsBot/1.0 (+https://naukrighar.vercel.app)"})

def api_get(url, params=None):
    response = session.get(url, params=params, timeout=35)
    response.raise_for_status()
    return response.json()

def sb_get(path, params):
    response = requests.get(f"{SUPABASE_URL}/rest/v1/{path}", headers=HEADERS, params=params, timeout=30)
    response.raise_for_status()
    return response.json()

def sb_post(path, payload, params=None):
    response = requests.post(f"{SUPABASE_URL}/rest/v1/{path}", headers=HEADERS, params=params, json=payload, timeout=35)
    response.raise_for_status()
    return response

def sb_patch(path, params, payload):
    response = requests.patch(f"{SUPABASE_URL}/rest/v1/{path}", headers=HEADERS, params=params, json=payload, timeout=30)
    response.raise_for_status()

def first(obj, *keys):
    for key in keys:
        value = obj.get(key) if isinstance(obj, dict) else None
        if value not in (None, "", [], {}):
            return value
    return None

def plain(value):
    if isinstance(value, list):
        return ", ".join(plain(x) for x in value if x)
    if isinstance(value, dict):
        # SkillzDunya returns organization/category/location objects, not just strings.
        return str(value.get("name") or value.get("title") or value.get("label") or "")
    return str(value).strip() if value is not None else ""

def parse_date(value):
    if not value:
        return None
    try:
        text = str(value).strip().replace("Z", "+00:00")
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", text):
            return text
        return datetime.fromisoformat(text).date().isoformat()
    except (ValueError, TypeError):
        return None

def parse_timestamp(value):
    if not value:
        return None
    try:
        text = str(value).strip().replace("Z", "+00:00")
        dt = datetime.fromisoformat(text)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except (ValueError, TypeError):
        return None

def category_for(value, sector):
    text = (plain(value) + " " + plain(sector)).lower()
    for needle, category in [
        ("teach", "Teaching"), ("education", "Teaching"), ("school", "Teaching"),
        ("medical", "Medical"), ("health", "Medical"), ("nurs", "Medical"),
        ("bank", "Banking"), ("finance", "Banking"), ("account", "Banking"),
        ("software", "IT & Software"), ("information technology", "IT & Software"),
        ("computer", "IT & Software"), ("it ", "IT & Software"), ("engineering", "Engineering"),
        ("police", "Government"), ("government", "Government"), ("public sector", "Government"),
    ]:
        if needle in text:
            return category
    return "Other"

def region_for(job, city):
    # Only assign a province when the source location explicitly identifies it
    # or the city is a well-known city in that province.
    location_text = " ".join([
        plain(city),
        plain(first(job, "province", "state", "region", "district")),
        plain(first(job, "address", "location", "locations")),
    ]).lower()
    regions = [
        ("Sindh", ["sindh", "karachi", "hyderabad", "sukkur", "larkana", "nawabshah", "shaheed benazirabad", "mirpur khas", "thatta", "badin", "khairpur", "jacobabad", "shikarpur", "dadu", "ghotki", "umerkot", "sanghar", "jamshoro", "tharparkar"]),
        ("Punjab", ["punjab", "lahore", "rawalpindi", "multan", "faisalabad", "gujranwala", "sialkot", "bahawalpur", "sargodha", "sheikhupura", "rahim yar khan", "dera ghazi khan", "jhang", "kasur", "okara", "sahiwal", "chiniot", "attock", "chakwal", "mianwali", "khushab", "vehari", "muzaffargarh", "layyah", "rajanpur", "narowal", "hafizabad", "mandi bahauddin", "gujrat", "toba tek singh", "pakpattan", "lodhran", "bhakkar", "nankana sahib"]),
        ("KPK", ["khyber pakhtunkhwa", "kpk", "peshawar", "mardan", "abbottabad", "swat", "mansehra", "kohat", "bannu", "dera ismail khan", "charsadda", "nowshera", "swabi", "lower dir", "upper dir"]),
        ("Balochistan", ["balochistan", "quetta", "gwadar", "turbat", "khuzdar", "chaman", "sibi", "zhob", "loralai", "hub"]),
        ("Azad Kashmir", ["azad kashmir", "azad jammu", "ajk", "muzaffarabad", "mirpur", "rawalakot", "kotli", "bhimber", "bagh", "poonch", "neelum"]),
    ]
    for region, terms in regions:
        if any(term in location_text for term in terms):
            return region
    return None


def valid_email(value):
    value = plain(value).lower()
    return value if re.fullmatch(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", value, re.I) else ""

def valid_phone(value):
    value = plain(value)
    digits = re.sub(r"\D", "", value)
    return value[:60] if 7 <= len(digits) <= 15 else ""

def safe_employer_apply_url(value):
    value = plain(value)
    if not value.startswith(("https://", "http://")):
        return ""
    try:
        parsed = urlparse(value)
        host = (parsed.hostname or "").lower().removeprefix("www.")
        blocked = (
            "skillzdunya.com", "facebook.com", "google.com", "rozee.pk",
            "mustakbil.com", "paperpk.com", "jobz.pk", "ilmkidunya.com",
        )
        if not parsed.hostname or any(host == domain or host.endswith("." + domain) for domain in blocked):
            return ""
        return value
    except ValueError:
        return ""

def normalize(job, source_id):
    title = plain(first(job, "title", "job_title", "position", "name"))
    canonical = plain(first(job, "url", "canonical_url", "job_url", "permalink"))
    slug = plain(first(job, "slug", "id", "job_id"))
    organization = plain(first(job, "organization", "company", "employer", "department", "company_name"))
    if not title or not canonical or not organization:
        return None
    if not canonical.startswith(("https://", "http://")):
        return None

    cities = first(job, "cities", "city", "location", "locations")
    city = plain(cities) or "Pakistan"
    if len(city) > 120:
        city = city[:120]
    category = category_for(first(job, "categories", "category", "field"), first(job, "sector", "job_type"))
    region = region_for(job, cities)

    # Only accept fields explicitly labelled as employer application channels.
    # Never use the aggregator's canonical listing as an Apply destination.
    apply_url = safe_employer_apply_url(first(
        job, "official_apply_url", "employer_apply_url", "career_page_url",
        "application_url", "apply_url",
    ))
    application_email = valid_email(first(
        job, "application_email", "official_email", "hr_email",
        "recruitment_email", "contact_email",
    ))
    contact_phone = valid_phone(first(
        job, "application_phone", "official_phone", "hr_phone",
        "employer_phone", "contact_phone",
    ))
    if not any((apply_url, application_email, contact_phone)):
        return None

    salary = plain(first(job, "salary", "salary_range", "pay"))
    qualification = plain(first(job, "qualification", "qualifications", "education", "education_requirement"))
    experience = plain(first(job, "experience", "experience_required", "experience_range"))
    details = [f"{title} at {organization} in {city}."]
    if qualification:
        details.append(f"Qualification listed: {qualification[:400]}.")
    if experience:
        details.append(f"Experience listed: {experience[:200]}.")
    description = " ".join(details) + " Details are summarized by NaukriGhar from the source listing."
    apply_instructions = plain(first(job, "application_instructions", "apply_instructions", "how_to_apply"))

    identity = slug or canonical
    dedupe_key = "skillzdunya:" + hashlib.sha256(identity.encode("utf-8")).hexdigest()
    job_id = str(slug or hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:32])
    department = plain(first(job, "department", "organization")) or organization
    last_date = parse_date(first(job, "last_date", "deadline", "application_deadline", "closing_date"))
    status = "expired" if last_date and date.fromisoformat(last_date) < datetime.now(ZoneInfo('Asia/Karachi')).date() else "published"
    is_newspaper_value = first(job, "is_newspaper", "newspaper")
    is_newspaper = is_newspaper_value if isinstance(is_newspaper_value, bool) else str(is_newspaper_value).lower() in ("1", "true", "yes")

    return {
        "title": title[:250],
        "company": organization[:250],
        "city": city,
        "category": category,
        "description": description[:3000],
        "qualification": qualification[:2000] or None,
        "salary": salary[:250] or None,
        "apply_url": apply_url or None,
        "application_email": application_email or None,
        "contact_phone": contact_phone or None,
        "source_name": SOURCE_NAME,
        "source_url": canonical,
        "last_date": last_date,
        "is_newspaper": is_newspaper,
        "status": status,
        "dedupe_key": dedupe_key,
        "job_type": None,
        "experience": experience[:250] or None,
        "department": department[:250] or None,
        "apply_instructions": apply_instructions[:3000] or None,
        "posted_at": parse_timestamp(first(job, "posted_at", "published_at", "publication_date", "date")) or datetime.now(timezone.utc).isoformat(),
        "is_verified": True,
        "source_id": source_id,
        "source_job_id": job_id,
        "tags": (([plain(x) for x in (first(job, "categories", "tags") or []) if plain(x)] if isinstance(first(job, "categories", "tags"), list) else []) + ([region] if region else []))[:20],
    }

def extract_jobs(body):
    if isinstance(body, list):
        return body
    if isinstance(body, dict):
        for key in ("data", "jobs", "results", "items", "advertisements"):
            value = body.get(key)
            if isinstance(value, list):
                return value
            if isinstance(value, dict):
                nested = extract_jobs(value)
                if nested:
                    return nested
    return []

def main():
    source_rows = sb_get("job_sources", {"select": "id,is_enabled", "source_name": f"eq.{SOURCE_NAME}", "limit": "1"})
    if not source_rows:
        raise RuntimeError(f"Database source row missing: {SOURCE_NAME}")
    if not source_rows[0].get("is_enabled"):
        raise RuntimeError(f"Job source is disabled: {SOURCE_NAME}")
    source_id = source_rows[0]["id"]

    imported = 0
    seen = 0
    errors = []
    for page in range(1, 11):
        body = api_get(API_URL, {"status": "open", "sort": "newest", "per_page": 100, "page": page})
        jobs = extract_jobs(body)
        if not jobs:
            break
        seen += len(jobs)
        batch = []
        for item in jobs:
            normalized = normalize(item, source_id)
            if normalized:
                batch.append(normalized)
        if batch:
            # The database has a unique index on dedupe_key, so reruns safely update
            # existing listings instead of creating duplicate cards.
            sb_post("jobs", batch, {"on_conflict": "dedupe_key"})
            imported += len(batch)
        if len(jobs) < 100:
            break

    sb_patch("job_sources", {"id": f"eq.{source_id}"}, {
        "last_fetched_at": datetime.now(timezone.utc).isoformat(),
        "last_status": "ok",
        "last_error": None,
    })
    sb_post("scraper_runs", {
        "source": SOURCE_NAME,
        "jobs_found": imported,
        "status": "ok",
    })
    print(f"Fetched {seen} source records; upserted {imported} usable jobs.")
    if imported == 0:
        print("No usable open jobs returned by the API; no placeholder jobs were created.")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        message = str(exc)[:2000]
        print(f"Scraper failed: {message}", file=sys.stderr)
        try:
            sb_post("scraper_runs", {"source": SOURCE_NAME, "jobs_found": 0, "status": "error", "error": message})
        except Exception:
            pass
        try:
            rows = sb_get("job_sources", {"select": "id", "source_name": f"eq.{SOURCE_NAME}", "limit": "1"})
            if rows:
                sb_patch("job_sources", {"id": f"eq.{rows[0]['id']}"}, {"last_status": "error", "last_error": message})
        except Exception:
            pass
        raise
