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


def check_sources(refs, allow_print_references=False):
    require(bool(refs), "Missing references")
    for label, url in refs:
        require(isinstance(label, str) and bool(label.strip()), f"Missing source label for {url}")
        if not (allow_print_references and url is None):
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


def table_shape(rows):
    require(len(rows) >= 2 and len(rows[0]) >= 2, "Incomplete table")
    width = len(rows[0])
    for row in rows:
        require(len(row) == width and all(isinstance(cell, str) and cell.strip() for cell in row),
                "Malformed table")
    return len(rows), width


def check_figure(figure):
    if figure:
        nonempty(("kind", "caption", "image"), figure, "study figure")
        check_asset(figure["image"])
        check_credit(figure.get("credit"))


def check_record(record, person_id):
    nonempty(("title",), record, person_id)
    check_sources(record["sources"], allow_print_references=True)
    check_figure(record.get("figure"))
    require(isinstance(record["blocks"], list) and record["blocks"], f"No content for {person_id}")
    for block in record["blocks"]:
        if set(block) == {"table"}:
            table_shape(block["table"])
        else:
            require(set(block) == {"text"}, f"Invalid content block for {person_id}")
            nonempty(("text",), block, person_id)


def record_shape(record):
    if "blocks" in record:
        return tuple(table_shape(block["table"]) if "table" in block else "text"
                     for block in record["blocks"])
    return tuple(map(len, record["table"]))


def validate(locale):
    book = json.loads((root / "data" / f"{locale}.json").read_text(encoding="utf-8"))
    require(book["schema"] == 1 and book["locale"] == locale, f"Wrong schema or locale {locale}")
    schools = indexed(book["schools"])
    people = indexed(book["people"])
    members = set()
    for key, school in schools.items():
        nonempty(("period", "title", "description"), school, key)
        require(bool(school["people"]), f"Empty school {key}")
        require(len(school["people"]) == len(set(school["people"])), f"Duplicate member in {key}")
        members.update(school["people"])
        if "branches" in school:
            branches = indexed(school["branches"])
            branch_members = []
            start_years = []
            for branch_id, branch in branches.items():
                nonempty(("title", "description", "period", "milestone"), branch, branch_id)
                require(re.fullmatch(r"\d{4}(?:–\d{4})?", branch["period"]), f"Invalid period for {branch_id}")
                start_years.append(int(branch["period"][:4]))
                require(bool(branch["people"]), f"Empty branch {branch_id}")
                branch_members.extend(branch["people"])
            require(start_years == sorted(start_years), f"Branch dates must be chronological for {key}")
            require(branch_members == school["people"], f"Branches must partition the school roster in order for {key}")
    require(members == set(people), "School rosters must cover all known profiles")
    check_sources(book["timelineSources"])
    for key, person in people.items():
        nonempty(("name", "shortName", "years", "country", "schoolNote", "bio", "research"), person, key)
        if person["portrait"] is not None:
            check_asset(person["portrait"])
        check_credit(person["portraitCredit"])
        check_sources(person["sources"], allow_print_references=True)
        nonempty(("from", "later"), person["influences"], key)
        if "studies" in person:
            require(person["studies"] and "study" not in person, f"Invalid study list for {key}")
            for study in person["studies"]:
                check_record(study, key)
        else:
            study = person["study"]
            nonempty(("title", "method", "result"), study, key)
            check_figure(study.get("figure"))
        require(bool(person["theories"]), f"No theory entries for {key}")
        for topic in person["theories"]:
            if "blocks" in topic:
                check_record(topic, key)
            else:
                nonempty(("title", "works", "explanation", "evidence_label", "evidence"), topic, key)
                check_sources(topic["sources"])
                if topic["table"]:
                    table_shape(topic["table"])
    return schools, people


def validate_diagnosis(locale):
    fields = {"information", "procedure", "materials", "protocol", "scoring", "norms", "report"}
    pack = json.loads((root / "data" / f"diagnosis-{locale}.json").read_text(encoding="utf-8"))
    require(pack["schema"] == 1 and pack["locale"] == locale, f"Wrong diagnosis schema or locale {locale}")
    nonempty(("reference",), pack, locale)
    require(pack["intro"] and all(isinstance(item, str) and item.strip() for item in pack["intro"]), "Missing diagnosis intro")
    shape = []
    tool_count = 0
    for sid, section in indexed(pack["sections"]).items():
        nonempty(("title", "description"), section, sid)
        if "table" in section:
            require("groups" not in section, f"Unexpected groups for {sid}")
            shape.append((sid, table_shape(section["table"]), len(section.get("items", []))))
            continue
        groups = indexed(section["groups"])
        require(groups, f"Empty branch {sid}")
        branch = []
        for gid, group in groups.items():
            nonempty(("title",), group, gid)
            tools = indexed(group["tools"])
            require(tools, f"Empty group {gid}")
            tool_count += len(tools)
            group_shape = []
            for tid, tool in tools.items():
                nonempty(("title",), tool, tid)
                profile = tool["profile"]
                require(isinstance(profile, dict) and set(profile) <= fields, f"Invalid profile {tid}")
                profile_shape = {}
                for field_id, field in profile.items():
                    require(isinstance(field, dict) and field and
                            set(field) <= {"text", "examples", "figures", "tables"}, f"Invalid field in {tid}")
                    for key, items in field.items():
                        require(isinstance(items, list) and items, f"Empty {key} in {tid}")
                    for key in ("text", "examples"):
                        require(all(isinstance(item, str) and item.strip() for item in field.get(key, [])),
                                f"Invalid {key} in {tid}")
                    for table in field.get("tables", []):
                        nonempty(("title",), table, tid)
                        if "caption" in table:
                            nonempty(("caption",), table, tid)
                        table_shape(table["rows"])
                    for figure in field.get("figures", []):
                        nonempty(("alt", "caption", "image"), figure, tid)
                        check_asset(figure["image"])
                    profile_shape[field_id] = {
                        key: [table_shape(t["rows"]) for t in items] if key == "tables" else len(items)
                        for key, items in field.items()
                    }
                if "sources" in tool:
                    check_sources(tool["sources"], allow_print_references=True)
                group_shape.append((tid, profile_shape))
            branch.append((gid, group_shape))
        shape.append((sid, branch))
    return shape, tool_count


def validate_interventions(locale):
    pack = json.loads((root / "data" / f"interventions-{locale}.json").read_text(encoding="utf-8"))
    require(pack["schema"] == 1 and pack["locale"] == locale, f"Wrong intervention schema or locale {locale}")
    nonempty(("document",), pack, locale)
    pages = pack["pages"]
    require(type(pages) is int and pages > 0, f"Invalid page count for {locale}")

    def check_page(page, where):
        require(type(page) is int and 1 <= page <= pages, f"Invalid source page for {where}")

    refs = indexed(pack["sources"])
    require("fedotov" in refs and "quiz" not in refs, "Missing textbook or reserved reference ID")
    for ref, source in refs.items():
        require(ref == "fedotov" or re.fullmatch(r"ref-\d{2,}", ref), f"Invalid intervention source ID {ref}")
        nonempty(("citation",), source, ref)
        require(isinstance(source["links"], list), f"Invalid source links for {ref}")
        if source["links"]:
            check_sources(source["links"])
    check_page(pack["sourcesPage"], "intervention sources")

    def check_refs(text, where):
        for number in re.findall(r"\[(\d+)\]", text):
            require(f"ref-{int(number):02d}" in refs, f"Unknown reference [{number}] in {where}")

    overviews = indexed(pack["overviews"])
    require(list(overviews) == ["components", "professional-activities", "approaches"], "Missing intervention overview")
    overview_shape = []
    for section_id, section in overviews.items():
        nonempty(("title",), section, section_id)
        check_page(section["page"], section_id)
        require(section["blocks"], f"No content in {section_id}")
        blocks = []
        for block in section["blocks"]:
            if set(block) == {"table"}:
                blocks.append(table_shape(block["table"]))
                for row in block["table"]:
                    for cell in row:
                        check_refs(cell, section_id)
            else:
                require(set(block) in ({"text"}, {"heading"}), f"Invalid block in {section_id}")
                key = next(iter(block))
                nonempty((key,), block, section_id)
                check_refs(block[key], section_id)
                blocks.append(key)
        overview_shape.append((section_id, blocks))

    direction_shape = []
    author_ids = set()
    technique_count = 0
    for direction_id, direction in indexed(pack["directions"]).items():
        nonempty(("title", "description"), direction, direction_id)
        check_page(direction["page"], direction_id)
        check_refs(direction["description"], direction_id)
        require(direction["authors"], f"No authors in {direction_id}")
        authors = []
        for author_id, author in indexed(direction["authors"]).items():
            require(author_id not in author_ids, f"Duplicate intervention author {author_id}")
            author_ids.add(author_id)
            nonempty(("name", "description", "references"), author, author_id)
            check_page(author["page"], author_id)
            check_refs(author["description"] + " " + author["references"], author_id)
            require(author["groups"], f"No technique groups for {author_id}")
            groups, technique_ids = [], set()
            for group_id, group in indexed(author["groups"]).items():
                if "title" in group:
                    nonempty(("title",), group, group_id)
                techniques = indexed(group["techniques"])
                require(techniques, f"No techniques in {author_id}/{group_id}")
                for technique_id, technique in techniques.items():
                    where = f"{author_id}/{technique_id}"
                    require(technique_id not in technique_ids, f"Duplicate intervention route {where}")
                    technique_ids.add(technique_id)
                    nonempty(("title", "application"), technique, where)
                    check_page(technique["page"], where)
                    start = technique.get("stepStart", 1)
                    require(type(start) is int and start >= 1, f"Invalid first step for {where}")
                    steps = technique["steps"]
                    require(isinstance(steps, list) and steps and
                            all(isinstance(step, str) and step.strip() for step in steps), f"Missing steps for {where}")
                    check_refs(" ".join(steps) + " " + technique["application"], where)
                groups.append((group_id, list(techniques)))
            technique_count += len(technique_ids)
            authors.append((author_id, groups))
        direction_shape.append((direction_id, authors))
    require(direction_shape, "Missing intervention directions")

    quiz = pack["quiz"]
    nonempty(("title",), quiz, "intervention quiz")
    check_page(quiz["page"], "intervention quiz")
    questions = indexed(quiz["questions"])
    for question_id, question in questions.items():
        nonempty(("title", "prompt", "answer"), question, question_id)
        check_refs(question["prompt"] + " " + question["answer"], question_id)
    return (overview_shape, direction_shape, list(refs), list(questions)), len(author_ids), technique_count


def reading_text(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, list):
        for item in value:
            yield from reading_text(item)
    elif isinstance(value, dict):
        for key, item in value.items():
            if key not in {"id", "sources", "references", "portraitCredit", "searchNames"}:
                yield from reading_text(item)


def validate_attributions(people):
    pack = json.loads((root / "data/author-attributions.json").read_text(encoding="utf-8"))
    require(pack["schema"] == 1, "Invalid knowledge link schema")
    identities = indexed(pack["identities"])
    for key, identity in identities.items():
        nonempty(("vi", "ru"), identity, key)
    for locale in ("vi", "ru"):
        interventions = json.loads((root / "data" / f"interventions-{locale}.json").read_text(encoding="utf-8"))
        diagnosis = json.loads((root / "data" / f"diagnosis-{locale}.json").read_text(encoding="utf-8"))
        author_ids = set(people[locale])
        content = {"#/person/" + key: person for key, person in people[locale].items()}
        for section in interventions["overviews"]:
            content["#/interventions/" + section["id"]] = section
        for direction in interventions["directions"]:
            direction_path = "#/interventions/authors/" + direction["id"]
            content[direction_path] = direction["description"]
            for author in direction["authors"]:
                author_path = direction_path + "/" + author["id"]
                author_ids.add(author["id"])
                content[author_path] = author["description"]
                for group in author["groups"]:
                    for technique in group["techniques"]:
                        content[author_path + "/" + technique["id"]] = technique
        require(not author_ids.intersection(identities), "An additional identity duplicates a catalogue author")
        author_ids.update(identities)
        tools = {}
        for section in diagnosis["sections"]:
            for group in section.get("groups", []):
                for tool in group["tools"]:
                    path = "/".join((section["id"], group["id"], tool["id"]))
                    tools[path] = [tool["title"], tool["profile"].get("information", {})]
        for records, source in ((pack["tools"], tools), (pack["mentions"], content)):
            seen = set()
            for record in records:
                path = record["path"]
                require(path in source and path not in seen, f"Unknown or duplicate attribution path {path}")
                seen.add(path)
                texts = tuple(reading_text(source[path]))
                linked = indexed(record["authors"])
                require(linked and linked.keys() <= author_ids, f"Unknown authors for {path}")
                for author in linked.values():
                    nonempty(("vi", "ru"), author, path)
                    require(any(author[locale] in text for text in texts), f"Attribution evidence missing in {locale}: {path}, {author['id']}")
    named_appearances = sum(len(item["authors"]) for item in pack["mentions"])
    print(f"Validated {len(pack['tools'])} named diagnosis tools and {named_appearances} reading associations, two languages.")


vi_schools, vi_people = validate("vi")
ru_schools, ru_people = validate("ru")
require(list(vi_schools) == list(ru_schools), "School IDs/order differ by language")
require(list(vi_people) == list(ru_people), "People IDs/order differ by language")
for key in vi_schools:
    require(vi_schools[key]["people"] == ru_schools[key]["people"], f"School membership differs: {key}")
    vi_branches = [(b["id"], b["period"], b["people"]) for b in vi_schools[key].get("branches", [])]
    ru_branches = [(b["id"], b["period"], b["people"]) for b in ru_schools[key].get("branches", [])]
    require(vi_branches == ru_branches, f"Branch membership differs: {key}")
for key in vi_people:
    a, b = vi_people[key], ru_people[key]
    require(a["portrait"] == b["portrait"], f"Portraits differ: {key}")
    require(len(a["theories"]) == len(b["theories"]), f"Theory counts differ: {key}")
    for x, y in zip(a["theories"], b["theories"]):
        require(record_shape(x) == record_shape(y), f"Theory content differs in structure: {key}")
    require([record_shape(s) for s in a.get("studies", [])] ==
            [record_shape(s) for s in b.get("studies", [])], f"Study content differs in structure: {key}")
print(f"Validated {len(vi_people)} profiles, {len(vi_schools)} schools, "
      f"{sum(len(p['theories']) for p in vi_people.values())} theory entries, two languages.")

vi_diagnosis, diagnosis_count = validate_diagnosis("vi")
ru_diagnosis, _ = validate_diagnosis("ru")
require(vi_diagnosis == ru_diagnosis, "Diagnosis tables or route IDs/order differ by language")
print(f"Validated {len(vi_diagnosis)} diagnosis sections and {diagnosis_count} tools, two languages.")

vi_interventions, author_count, technique_count = validate_interventions("vi")
ru_interventions, _, _ = validate_interventions("ru")
require(vi_interventions == ru_interventions, "Intervention tables or route IDs/order differ by language")
print(f"Validated {len(vi_interventions[1])} intervention directions, {author_count} authors, "
      f"{technique_count} techniques and {len(vi_interventions[2])} references, two languages.")
validate_attributions({"vi":vi_people, "ru":ru_people})


def validate_quizzes():
    from string import ascii_uppercase

    kinds = {"single", "two", "multi", "match", "order", "gap", "essay"}
    banned = re.compile(r"[\u0400-\u052f\u2047\ufffd]")
    catalogues = {}
    for locale in ("vi","ru"):
        raw = (root / f"data/quiz-{locale}.json").read_text(encoding="utf-8")
        pack = json.loads(raw)
        require(pack["version"] == 1 and pack["locale"] == locale, "Invalid quiz pack")
        if locale == "vi":
            require(not banned.search(raw), "Unexpected alphabet or unresolved character in Vietnamese quiz bank")
        catalogues[locale] = indexed(pack["subjects"])
        for bank_id, bank in catalogues[locale].items():
            nonempty(("name",),bank,bank_id)
            questions = bank["questions"]
            require(questions and {q["type"] for q in questions} <= kinds, f"Invalid question formats: {bank_id}")
            topic_names = {}
            for i, q in enumerate(questions,start=1):
                where = f"{locale}/{bank_id}/{i}"
                kind, answer = q["type"], q["answer"]
                require(q["id"] == i and slug.fullmatch(q["topicId"]), f"Invalid question IDs: {where}")
                nonempty(("topic","question"),q,where)
                require(topic_names.setdefault(q["topicId"],q["topic"]) == q["topic"], f"Inconsistent topic title: {where}")
                if kind == "essay":
                    nonempty(("answer",),q,where)
                    require(q["rubric"] and all(item.strip() for item in q["rubric"]), f"Missing essay criteria: {where}")
                elif kind == "gap":
                    blanks = re.findall(r"_{2,}|\{\{\s*\}\}",q["question"])
                    require(blanks and len(blanks) == len(answer), f"Gap count differs: {where}")
                    require(all(aliases and all(value.strip() for value in aliases) for aliases in answer),
                            f"Empty gap answer: {where}")
                else:
                    options = q["options"]
                    letters = [answer] if kind == "single" else answer
                    require(2 <= len(options) <= len(ascii_uppercase) and all(options), f"Invalid options: {where}")
                    require(letters and len(set(letters)) == len(letters) and
                            all(key in ascii_uppercase[:len(options)] and len(key) == 1 for key in letters),
                            f"Invalid scoring key: {where}")
                    sizes = {"single":1,"two":2,"match":len(q.get("left",[])),"order":len(options)}
                    require(kind == "multi" or len(letters) == sizes[kind], f"Wrong scoring key length: {where}")
                    if kind == "match":
                        require(all(q["left"]), f"Missing left-side item: {where}")
    require(catalogues["vi"] and list(catalogues["vi"]) == list(catalogues["ru"]), "Quiz subject IDs or order differ")
    total = 0
    topics = 0
    for bank_id in catalogues["vi"]:
        first = catalogues["vi"][bank_id]["questions"]
        second = catalogues["ru"][bank_id]["questions"]
        total += len(first)
        topics += len({q["topicId"] for q in first})
        require(len(first) == len(second), f"Question counts differ: {bank_id}")
        for vi, ru in zip(first,second,strict=True):
            where = f"{bank_id}/{vi['id']}"
            require(all(vi[k] == ru[k] for k in ("id","topicId","type")), f"Quiz identities differ: {where}")
            for field in ("left","options","rubric"):
                require(len(vi.get(field,[])) == len(ru.get(field,[])), f"Quiz {field} differs: {where}")
            if vi["type"] not in {"essay","gap"}:
                require(vi["answer"] == ru["answer"], f"Answer keys differ: {where}")
            elif vi["type"] == "gap":
                require(vi.get("unordered") == ru.get("unordered") and len(vi["answer"]) == len(ru["answer"]),
                        f"Gap scoring differs: {where}")
    print(f"Validated {total} quiz items across {len(catalogues['vi'])} subjects and {topics} topics, two languages.")


def validate_exercises():
    signatures = {}
    for locale in ("vi","ru"):
        raw = (root / f"data/stress-exercises-{locale}.json").read_text(encoding="utf-8")
        pack = json.loads(raw)
        require(pack["schema"] == 1 and pack["locale"] == locale, "Invalid stress exercise pack")
        if locale == "vi":
            require(not re.search(r"[\u0400-\u052f]",raw), "Russian text in Vietnamese stress exercises")
        records = indexed(pack["exercises"])
        require(list(records) == [f"exercise-{i:02}" for i in range(1,15)], "Stress exercise routes differ")
        signatures[locale] = []
        for record in records.values():
            nonempty(("title",),record,record["id"])
            require(len(record["paragraphs"]) >= 4 and all(p.strip() for p in record["paragraphs"]), "Missing exercise instructions")
            pages = record["pages"]
            require(pages and pages == sorted(set(pages)), "Invalid exercise source pages")
            for figure in record["figures"]:
                nonempty(("caption",),figure,record["id"])
                check_asset(figure["image"])
                require(figure["page"] in pages, "Exercise figure source page missing")
            signatures[locale].append((pages,[(f["image"],f["page"]) for f in record["figures"]]))
    require(signatures["vi"] == signatures["ru"], "Exercises have different source references")
    print("Validated 14 stress exercises, their figures and PDF references, two languages.")


def foundation_block_shape(blocks, where):
    require(isinstance(blocks, list) and blocks, f"Missing reading blocks for {where}")
    shape = []
    for block in blocks:
        kind = block["kind"]
        if kind == "table":
            shape.append((kind, table_shape(block["rows"])))
        elif kind == "figure":
            nonempty(("image", "caption"), block, where)
            check_asset(block["image"])
            shape.append((kind,))
        else:
            require(kind in {"heading", "paragraph"}, f"Invalid reading block for {where}")
            nonempty(("text",), block, where)
            style = block.get("style", "")
            require(style in {"", "note", "outline", "quote", "formula", "answer", "bibliography"},
                    f"Invalid reading style for {where}")
            if "links" in block:
                check_sources(block["links"])
            shape.append((kind, style, len(block.get("links", []))))
    return shape


def validate_foundation():
    base = "#/knowledge/foundation"
    targets = {"#/person/" + person_id for person_id in vi_people}
    for section, *shape in vi_diagnosis:
        path = "#/diagnosis/" + section
        targets.add(path)
        if len(shape) == 1:
            for group, tools in shape[0]:
                group_path = path + "/" + group
                targets.add(group_path)
                targets.update(group_path + "/" + tool for tool, _ in tools)
    for direction, authors in vi_interventions[1]:
        for author, groups in authors:
            path = "#/interventions/authors/" + direction + "/" + author
            targets.add(path)
            for _, techniques in groups:
                targets.update(path + "/" + technique for technique in techniques)
    targets.update(f"{base}/stress-exercises/exercise-{i:02}" for i in range(1, 15))

    bilingual = {}
    for locale in ("vi", "ru"):
        raw = (root / f"data/foundation-{locale}.json").read_text(encoding="utf-8")
        require(not re.search(r"[\u2047\ufffd]", raw), f"Invalid text encoding in {locale} foundation pack")
        if locale == "vi":
            require(not re.search(r"[\u0400-\u052f]", raw), "Russian text in Vietnamese foundation pack")
        pack = json.loads(raw)
        require(pack["schema"] == 1 and pack["locale"] == locale, "Invalid foundation pack")
        courses = indexed(pack["courses"])
        articles = {}
        signature = []
        for course_id, course in courses.items():
            path = base + "/" + course_id
            nonempty(("title",), course, path)
            guide = foundation_block_shape(course["intro"], path)
            questions = indexed(course["questions"])
            require(questions, f"Missing questions for {path}")
            for i, (key, question) in enumerate(questions.items(), 1):
                require(key == f"question-{i:02}" and question["number"] == i, f"Invalid question order in {path}")
                nonempty(("shortTitle",), question, key)
                require(question["related"], f"Missing related content for {path}/{key}")
            supplements = indexed(course["supplements"])
            require("sources" in supplements and set(questions).isdisjoint(supplements), f"Invalid supplemental routes for {path}")
            entries = []
            for key, article in (questions | supplements).items():
                article_path = path + "/" + key
                nonempty(("title",), article, article_path)
                links = article["related"]
                require(isinstance(links, list) and len(links) == len(set(links)) and article_path not in links,
                        f"Invalid relationships for {article_path}")
                articles[article_path] = links
                entries.append((key, links, foundation_block_shape(article["blocks"], article_path)))
            signature.append((course_id, guide, entries))
        for path, links in articles.items():
            require(set(links) <= targets | articles.keys(), f"Unknown related page in {path}")
        bilingual[locale] = signature
    require(bilingual["vi"] == bilingual["ru"], "Foundation routes, resources or links differ by language")
    count = sum(len(course["questions"]) for course in courses.values())
    print(f"Validated {count} foundation questions in {len(courses)} courses, study resources and {sum(map(len, articles.values()))} links, two languages.")


validate_quizzes()
validate_exercises()
validate_foundation()
