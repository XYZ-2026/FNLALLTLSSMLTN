"""Convert the commerce admissions workbook into the JSON files the /commerce pages read
(data/commerce/*.json, rendered by netlify/functions/commerce-page).

Usage:  python data/commerce/build_data.py [path/to/workbook.xlsx]   (default: data/commerce/source.xlsx)
Needs:  pip install openpyxl
Re-run it whenever the workbook changes, then deploy. professional.json (CA, CFA and the other
professional courses) is written by hand and is not touched by this script.
"""
import json
import re
import sys
from datetime import datetime, date
from pathlib import Path

import openpyxl

OUT = Path(__file__).resolve().parent  # data/commerce


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s or "").lower()).strip("-")


def txt(v):
    if v is None:
        return ""
    if isinstance(v, (datetime, date)):
        return v.strftime("%Y-%m-%d")
    return str(v).strip()


def num(v):
    try:
        f = float(v)
        return int(f) if f.is_integer() else f
    except (TypeError, ValueError):
        return None


def lst(v, sep=r";|\n"):
    return [x.strip() for x in re.split(sep, txt(v)) if x.strip()]


def rows(ws):
    it = ws.iter_rows(values_only=True)
    head = [txt(h) for h in next(it)]
    for r in it:
        if any(c is not None and str(c).strip() for c in r):
            yield {h: r[i] if i < len(r) else None for i, h in enumerate(head) if h}


def label_links(v):
    """'Label: https://...' lines -> [{label, url}]"""
    out = []
    for line in lst(v, r"\n"):
        m = re.match(r"^(.*?):\s*(https?://\S+)$", line)
        if m:
            out.append({"label": m.group(1).strip(), "url": m.group(2)})
    return out


def date_row(r, exam_key="Exam"):
    start = txt(r.get("Start date"))
    if not start:
        return None
    return {
        "start": start[:10],
        "end": txt(r.get("End date"))[:10] or None,
        "precision": txt(r.get("Date precision")) or "day",
        "title": txt(r.get("Event")),
        "kind": txt(r.get("Type")) or "Other",
        "cycle": txt(r.get("Cycle")),
        "status": txt(r.get("Status")),
        "exam": txt(r.get(exam_key)),
        "college": txt(r.get("College")) if exam_key != "College" else txt(r.get("College2")),
        "university": txt(r.get("University")),
        "programs": txt(r.get("Applies to programs")),
        "note": txt(r.get("Note")),
        "source": txt(r.get("Source")) if txt(r.get("Source")).startswith("http") else "",
    }


def main(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    OUT.mkdir(exist_ok=True)

    # ── Exams ──
    profiles = {txt(r["Exam"]): r for r in rows(wb["Exam Profiles"])}
    exams = []
    for order, r in enumerate(rows(wb["Exams"])):
        name = txt(r["Exam"])
        p = profiles.get(name, {})
        exams.append({
            "slug": slugify(name),
            "name": name,
            "fullName": txt(r["Full name"]),
            "body": txt(r["Conducted by"]),
            "acceptedBy": lst(p.get("Accepted by"), r"\n") if p.get("Accepted by") else lst(r["Accepted by"], r"\n"),
            "mode": txt(r["Mode"]),
            "language": txt(r["Language"]),
            "duration": num(r["Duration (min)"]),
            "questions": num(r["Questions"]),
            "totalMarks": num(r["Total marks"]),
            "negative": txt(r["Negative marking"]),
            "status": txt(r["2027-28 status"]),
            "skills": lst(r["Skills tested"], r","),
            "about": txt(p.get("About") or r["Description"]),
            "notes": txt(p.get("Notes (eligibility, fees, attempts)") or r["Notes"]),
            "forms": label_links(p.get("Forms")),
            "order": order,
        })
    by_name = {e["name"]: e for e in exams}

    for r in rows(wb["Exam Pattern"]):
        e = by_name.get(txt(r["Exam"]))
        if not e:
            continue
        e.setdefault("pattern", {}).setdefault(txt(r["Variant / program"]) or "All", []).append({
            "section": txt(r["Section"]),
            "weight": num(r["Weight"]),
            "questions": num(r["Questions"]),
            "marks": num(r["Marks"]),
            "topics": lst(r["Topics"]),
        })

    for r in rows(wb["Exam Official Links"]):
        e = by_name.get(txt(r["Exam"]))
        url = txt(r["URL"])
        if e and url.startswith("http"):
            e.setdefault("links", []).append({"label": txt(r["Link label"]), "kind": txt(r["Kind"]), "url": url})

    for r in rows(wb["Exam Syllabus Links"]):
        e = by_name.get(txt(r["Exam"]))
        url = txt(r["URL"])
        if e and url.startswith("http") and not any(l["url"] == url for l in e.get("links", [])):
            e.setdefault("links", []).append({"label": txt(r["Document"]), "kind": txt(r["Kind"]), "url": url})

    for r in rows(wb["Exam Dates"]):
        e = by_name.get(txt(r["Exam"]))
        d = date_row(r)
        if e and d:
            key = "dates" if "this year" in txt(r["Which year"]) else "lastDates"
            e.setdefault(key, []).append(d)

    for e in exams:
        for k in ("pattern", "links", "dates", "lastDates"):
            e.setdefault(k, {} if k == "pattern" else [])
        e["dates"].sort(key=lambda d: (d["start"], d["end"] or d["start"]))
        e["lastDates"].sort(key=lambda d: (d["start"], d["end"] or d["start"]))

    # ── Colleges ──
    colleges = []
    for r in rows(wb["Colleges"]):
        name = txt(r["College / university"])
        aka = lst(r["Also known as"])
        colleges.append({
            "slug": slugify(aka[0] if aka and len(aka[0]) < 40 else name)[:60].strip("-"),
            "name": name,
            "short": aka[0] if aka and len(aka[0]) < 30 else "",
            "kind": txt(r["Kind"]),
            "type": txt(r["College type"]),
            "parent": txt(r["Parent"]),
            "affiliation": txt(r["Affiliation"]),
            "city": txt(r["City"]),
            "address": txt(r["Address"]),
            "exams": lst(r["Entrance exams used"], r",|;|\n"),
            "tags": [t for t in lst(r["Tags"], r",") if t.lower() not in ("extra",)],
            "aka": aka,
            "verified": txt(r["Info verified on"])[:10],
            "about": txt(r["Description"]),
            "website": txt(r["Website"]) if txt(r["Website"]).startswith("http") else "",
            "links": [], "courses": [], "dates": [], "lastDates": [],
        })
    # make slugs unique
    seen = set()
    for c in colleges:
        s, i = c["slug"], 2
        while c["slug"] in seen:
            c["slug"] = f"{s}-{i}"; i += 1
        seen.add(c["slug"])
    col_by_name = {c["name"]: c for c in colleges}

    for r in rows(wb["College Links"]):
        c = col_by_name.get(txt(r["College"]))
        url = txt(r["URL"])
        if c and url.startswith("http"):
            c["links"].append({"label": txt(r["Link label"]), "kind": txt(r["Kind"]), "url": url})

    for r in rows(wb["College Dates"]):
        c = col_by_name.get(txt(r["College"]))
        d = date_row(r, exam_key="Exam")
        if c and d:
            (c["dates"] if "this year" in txt(r["Which year"]) else c["lastDates"]).append(d)
    for c in colleges:
        for k in ("dates", "lastDates"):
            uniq = {(d["start"], d["end"], d["title"]): d for d in c[k]}
            c[k] = sorted(uniq.values(), key=lambda d: (d["start"], d["end"] or d["start"]))

    for r in rows(wb["College Courses"]):
        c = col_by_name.get(txt(r["College"]))
        if not c:
            continue
        c["courses"].append({
            "code": txt(r["Code"]),
            "program": txt(r["Program"]),
            "specialisation": txt(r["Specialisation"]),
            "stream": txt(r["Stream"]),
            "route": txt(r["How you get in"]),
            "exams": lst(r["Entrance exams"], r",|;"),
            "examNote": txt(r["Exam note"]),
            "details": txt(r["Eligibility, fees & notes"]),
            "study": lst(r["What you study"]),
            "careers": lst(r["Where it can lead"]),
            "forms": label_links(r["Forms"]),
        })

    # ── Streams & programs ──
    programs = []
    for r in rows(wb["Programs"]):
        programs.append({
            "code": txt(r["Code"]), "name": txt(r["Program"]), "level": txt(r["Level"]),
            "family": txt(r["Family"]), "streams": lst(r["Streams"], r",|;"),
            "colleges": num(r["Colleges offering"]) or 0,
            "topics": lst(r["Syllabus topics"]), "careers": lst(r["Careers"]),
            "about": txt(r["Description"]),
        })

    streams = []
    for r in rows(wb["Streams"]):
        name = txt(r["Stream"])
        if name.lower() == "extra":
            name_disp = "Design, Architecture & More"
        else:
            name_disp = name
        streams.append({
            "slug": slugify(txt(r["Short"]) or name),
            "name": name_disp, "key": name, "short": txt(r["Short"]),
            "oneLiner": txt(r["One-liner"]), "about": txt(r["Description"]),
            "forWho": txt(r["Who it is for"]), "careers": lst(r["Typical careers"]),
            "colleges": lst(r["All colleges"], r"\n"), "exams": lst(r["All entrance exams"], r"\n"),
            "programs": [],
        })
    st_by_key = {s["key"]: s for s in streams}
    for r in rows(wb["Stream Programs"]):
        s = st_by_key.get(txt(r["Stream"]))
        if s:
            s["programs"].append({
                "code": txt(r["Code"]), "name": txt(r["Program"]), "level": txt(r["Level"]),
                "offeredAt": lst(r["Offered at"], r"\n"), "routes": lst(r["Admission routes"], r",|;"),
                "exams": lst(r["Entrance exams"], r",|;"), "study": lst(r["What you study"]),
                "careers": lst(r["Careers"]), "about": txt(r["Description"]),
            })

    # ── Calendar & forms ──
    calendar = [d for d in (date_row(r) for r in rows(wb["Dates 2027-28"])) if d]
    last_year = [d for d in (date_row(r) for r in rows(wb["Dates 2026-27 Last Year"])) if d]
    forms = []
    for r in rows(wb["Application Forms"]):
        url = txt(r["URL"])
        if url.startswith("http"):
            forms.append({
                "form": txt(r["Form"]), "exam": txt(r["Exam"]), "college": txt(r["College"]),
                "university": txt(r["University"]), "scope": txt(r["Scope"]),
                "programs": txt(r["Applies to programs"]), "why": txt(r["Why you need it"]), "url": url,
            })

    meta = {"cycle": "2027-28", "builtAt": datetime.now().strftime("%Y-%m-%d"), "source": Path(path).name}
    for name, obj in [("exams", exams), ("colleges", colleges), ("streams", streams), ("programs", programs),
                      ("calendar", calendar), ("last_year", last_year), ("forms", forms), ("meta", meta)]:
        (OUT / f"{name}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{name}.json: {len(obj)}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(OUT / "source.xlsx"))
