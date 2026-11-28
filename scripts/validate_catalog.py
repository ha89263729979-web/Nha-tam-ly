#!/usr/bin/env python3
from pathlib import Path
from urllib.parse import urlsplit
import json
import re

root = Path(__file__).resolve().parents[1] / "app/src/main/assets"
slug = re.compile(r"[a-z0-9-]+")
asset_name = re.compile(r"media/[a-z0-9_-]+\.(jpg|png)")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_url(url):
    parsed = urlsplit(url)
    require(parsed.scheme == "https" and parsed.hostname and not parsed.username and not parsed.password, url)


def check_sources(refs):
    require(bool(refs), "Missing references")
    for label, url in refs:
        require(isinstance(label, str) and bool(label.strip()), f"Missing source label for {url}")
        check_url(url)


def check_asset(path):
    require(asset_name.fullmatch(path) and (root / path).is_file(), f"Missing or invalid asset {path}")


def indexed(items):
    result = {}
    for record in items:
        key = record["id"]
        require(slug.fullmatch(key) and key not in result, f"Invalid or duplicate ID {key}")
        result[key] = record
    return result


def nonempty(fields, record, where):
    for key in fields:
        value = record.get(key)
        require(isinstance(value, str) and bool(value.strip()), f"{where} missing {key}")


def check_credit(credit):
    if credit is None:
        return
    nonempty(("name", "url"), credit, "credit")
    check_url(credit["url"])
    if credit.get("licenseUrl"):
        check_url(credit["licenseUrl"])


def validate(locale):
    book = json.loads((root / "data" / f"{locale}.json").read_text(encoding="utf-8"))
    require(book["schema"] == 1 and book["locale"] == locale, f"Wrong schema or locale {locale}")
    schools = indexed(book["schools"])
    people = indexed(book["people"])
    members = []
    for key, school in schools.items():
        nonempty(("period", "title", "description"), school, key)
        require(bool(school["people"]), f"Empty school {key}")
        members.extend(school["people"])
    require(len(members) == len(set(members)) and set(members) == set(people), "Every person must belong to one school")
    check_sources(book["timelineSources"])
    for key, person in people.items():
        nonempty(("name", "shortName", "years", "country", "schoolNote", "bio", "research"), person, key)
        check_asset(person["portrait"])
        check_credit(person["portraitCredit"])
        check_sources(person["sources"])
        nonempty(("from", "later"), person["influences"], key)
        study = person["study"]
        nonempty(("title", "method", "result"), study, key)
        if study.get("figure"):
            figure = study["figure"]
            nonempty(("kind", "caption", "image"), figure, key)
            check_asset(figure["image"])
            check_credit(figure.get("credit"))
        require(bool(person["theories"]), f"No theory entries for {key}")
        for topic in person["theories"]:
            nonempty(("title", "works", "explanation", "evidence_label", "evidence"), topic, key)
            check_sources(topic["sources"])
            table = topic.get("table", [])
            if table:
                require(len(table) >= 2 and len(table[0]) >= 2, f"Malformed table in {key}")
                for row in table:
                    require(len(row) == len(table[0]) and all(isinstance(cell, str) and cell.strip() for cell in row), f"Malformed table in {key}")
    return schools, people


vi_schools, vi_people = validate("vi")
ru_schools, ru_people = validate("ru")
require(list(vi_schools) == list(ru_schools), "School IDs/order differ by language")
require(list(vi_people) == list(ru_people), "People IDs/order differ by language")
for key in vi_schools:
    require(vi_schools[key]["people"] == ru_schools[key]["people"], f"School membership differs: {key}")
for key in vi_people:
    a, b = vi_people[key], ru_people[key]
    require(a["portrait"] == b["portrait"], f"Portraits differ: {key}")
    require(len(a["theories"]) == len(b["theories"]), f"Theory counts differ: {key}")
    for x, y in zip(a["theories"], b["theories"]):
        require([len(row) for row in x["table"]] == [len(row) for row in y["table"]], f"Table shapes differ: {key}")
print(f"Validated {len(vi_people)} profiles, {len(vi_schools)} schools, "
      f"{sum(len(p['theories']) for p in vi_people.values())} theory entries, two languages.")
