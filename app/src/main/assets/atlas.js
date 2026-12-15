"use strict";

const messages = {
  vi: {
    app: "Nhà tâm lý học", nav: "Các mục học tập", people: "Nhà tâm lý học",
    diagnosis: "Chẩn đoán tâm lý", interventions: "Can thiệp tâm lý",
    hero: "Các trường phái tâm lý học", schools: "Trường phái & hướng nghiên cứu", branches: "Các nhánh theo thời gian",
    search: "Tìm nhà tâm lý học hoặc trường phái", results: "Kết quả tìm kiếm",
    none: "Không tìm thấy kết quả.", loading: "Đang mở tài liệu…",
    loadError: "Chưa mở được dữ liệu học tập.", retry: "Thử lại",
    missing: "Không tìm thấy hồ sơ này.", goHome: "Về danh sách",
    bio: "Tiểu sử", research: "Hướng nghiên cứu", theories: "Học thuyết và lý thuyết",
    study: "Nghiên cứu", method: "Cách thực hiện", result: "Kết quả và cách diễn giải",
    influence: "Ảnh hưởng", from: "Tiếp nhận từ", later: "Ảnh hưởng về sau",
    works: "Công trình", sources: "Nguồn đọc thêm", portrait: "Nguồn chân dung",
    figure: "Nguồn hình", timelineSources: "Nguồn trục thời gian",
    flip: "Chuyển sang tiếng Nga", close: "Đóng", update: "Cập nhật",
    version: "Phiên bản", available: "Bản mới", check: "Kiểm tra",
    download: "Tải bản mới", install: "Mở trình cài đặt", notify: "Bật thông báo",
    installHelp: "Android sẽ yêu cầu bạn xác nhận cài đặt.",
    status: {
      idle: "Chưa kiểm tra bản nâng cấp.",
      current: "Bạn đang dùng phiên bản mới nhất.",
      available: "Có bản nâng cấp mới. Bản tải sẽ được chuẩn bị tự động khi có Wi-Fi hoặc Ethernet.",
      downloading: "Đang tải và xác minh bản nâng cấp…",
      checking: "Đang kiểm tra bản nâng cấp…",
      ready: "Bản nâng cấp đã sẵn sàng.",
      offline: "Chưa kết nối được. Ứng dụng sẽ kiểm tra lại khi có mạng.",
      error: "Chưa xác minh được bản nâng cấp. Bạn có thể kiểm tra lại sau.",
      unconfigured: "Cập nhật trực tuyến được bật trong bản phát hành từ GitHub.",
      preview: "Chức năng cập nhật có trong ứng dụng Android."
    }
  },
  ru: {
    app: "Психология", nav: "Учебные разделы", people: "Психологи",
    diagnosis: "Психологическая диагностика", interventions: "Психологические интервенции",
    hero: "Школы психологии", schools: "Школы и направления", branches: "Направления в хронологическом порядке",
    search: "Поиск психологов и направлений", results: "Результаты поиска",
    none: "Ничего не найдено.", loading: "Открываем учебник…",
    loadError: "Не удалось открыть учебные материалы.", retry: "Повторить",
    missing: "Профиль не найден.", goHome: "Все направления",
    bio: "Биография", research: "Темы исследований", theories: "Теории и модели",
    study: "Исследование", method: "Метод", result: "Результаты и интерпретация",
    influence: "Влияние", from: "Интеллектуальные истоки", later: "Дальнейшее влияние",
    works: "Работы", sources: "Источники", portrait: "Источник портрета",
    figure: "Источник иллюстрации", timelineSources: "Источники хронологии",
    flip: "Переключить на вьетнамский", close: "Закрыть", update: "Обновления",
    version: "Версия", available: "Новая версия", check: "Проверить",
    download: "Скачать обновление", install: "Открыть установщик", notify: "Включить уведомления",
    installHelp: "Android попросит подтвердить установку.",
    status: {
      idle: "Проверка обновлений ещё не выполнялась.",
      current: "Установлена последняя версия.",
      available: "Доступно обновление. Оно загрузится автоматически через Wi‑Fi или Ethernet.",
      downloading: "Загрузка и проверка обновления…",
      checking: "Проверка обновлений…",
      ready: "Обновление готово к установке.",
      offline: "Не удалось подключиться. При появлении сети проверка повторится.",
      error: "Не удалось проверить обновление. Повторите попытку позже.",
      unconfigured: "Обновления включаются в релизной сборке из GitHub.",
      preview: "Обновления доступны в приложении Android."
    }
  }
};

const screen = document.getElementById("screen");
const tabs = document.getElementById("tabs");
const dialog = document.getElementById("release-dialog");
const packs = new Map();
const indexes = new Map();
const noteButton = document.getElementById("quick-note");
const localeKey = "atlas.locale";
const bridge = window.AtlasAndroid;
let request = 0;
let activePack;
let currentRoute;
let locale = getStoredLocale();
let updateState = { state: bridge ? "idle" : "preview", configured: Boolean(bridge) };
let restoreTopicIds = [];
let restoreScroll = null;
let restoreReading = null;
let attributionRequest;

function getStoredLocale() {
  let saved;
  try { saved = localStorage.getItem(localeKey); } catch (_) { /* private WebView storage */ }
  if (saved === "ru" || saved === "vi") return saved;
  if (bridge && bridge.initialLanguage() === "ru") return "ru";
  return String(navigator.language).toLowerCase().startsWith("ru") ? "ru" : "vi";
}

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function rich(value) {
  return escapeHtml(value)
    .replace(/&lt;(\/?(?:b|i|em|strong))&gt;/gi, "<$1>")
    .replace(/&lt;br\s*\/?&gt;/gi, "<br>");
}

function cleanUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.href : "";
  } catch (_) {
    return "";
  }
}

function external(label, url) {
  const href = cleanUrl(url);
  return href ? '<a href="' + escapeHtml(href) + '" rel="noreferrer">' + escapeHtml(label) + '</a>' : escapeHtml(label);
}

function staticImage(value) {
  return /^media\/[a-z0-9_-]+\.(jpg|png)$/.test(value) ? value : "";
}

function route() {
  const path = AtlasStudy.canonicalPath(location.hash).slice(1).split("/").filter(Boolean);
  const [kind, id, branch] = path;
  const canonical = "#/" + path.join("/");
  const slug = /^[a-z0-9-]+$/;
  if ((kind === "diagnosis" || kind === "interventions") && path.every(part => slug.test(part))) {
    return {tab:kind, path:canonical, parts:path.slice(1)};
  }
  if (kind === "school" && path.length <= 3 && slug.test(id || "") && (branch === undefined || slug.test(branch))) {
    return {tab:"people", path:canonical, school:id, branch};
  }
  if (kind === "person" && path.length === 2 && slug.test(id || "")) return {tab:"people", path:canonical, id};
  if (kind === "people" && path.length === 1) return {tab:kind, path:canonical};
  if (kind === "personal" && path.length <= 2) {
    return {tab:kind, path:"#/personal", section:["notes", "documents"].includes(id) ? id : "favorites"};
  }
  if (kind === "knowledge" && id === "foundation" && AtlasStudy.paths.foundation.includes("#/knowledge/foundation/" + branch) &&
      (path.length === 3 || (path.length === 4 && slug.test(path[3])))) {
    return {tab:kind, path:canonical, section:id, parts:path.slice(1)};
  }
  if (kind === "knowledge" && path.length <= 2) {
    const section = Object.hasOwn(AtlasStudy.paths, id) ? id : "";
    return {tab:kind, path:section ? canonical : "#/knowledge", section, parts:section ? [section] : []};
  }
  if (kind === "quiz" && path.length <= 4 && path.every(part => slug.test(part)) &&
      (path.length <= 3 || (id !== "bank" && AtlasQuizData.modes.includes(branch) && path[3] === "questions"))) {
    return {tab:kind, path:canonical, parts:path.slice(1)};
  }
  if (["exam", "ai-client"].includes(kind) && path.length === 1) return {tab:kind, path:canonical};
  return {tab:"home", path:"#/home"};
}

async function catalogue(language, section) {
  const key = section === "people" ? language : section + "-" + language;
  if (packs.has(key)) return packs.get(key);
  const response = await fetch("data/" + key + ".json");
  if (!response.ok) throw new Error("catalogue response " + response.status);
  const pack = await response.json();
  if (pack.schema !== 1 || pack.locale !== language) throw new Error("catalogue format");
  packs.set(key, pack);
  return pack;
}

function attributions() {
  if (!attributionRequest) {
    attributionRequest = fetch("data/author-attributions.json").then(response => {
      if (!response.ok) throw new Error("attribution response");
      return response.json();
    }).then(pack => {
      if (pack.schema !== 1 || !Array.isArray(pack.tools) ||
          !Array.isArray(pack.identities) || !Array.isArray(pack.mentions)) throw new Error("attribution format");
      return pack;
    }).catch(error => {
      attributionRequest = null;
      throw error;
    });
  }
  return attributionRequest;
}

function pageIndex(language) {
  if (!indexes.has(language)) {
    const pending = Promise.all([
      catalogue(language, "people"), catalogue(language, "diagnosis"), catalogue(language, "interventions"), attributions(),
      catalogue(language, "stress-exercises"), catalogue(language, "foundation"),
    ]).then(([people, diagnosis, interventions, attributionPack, stress, foundation]) =>
      AtlasCatalog.build(people, diagnosis, interventions, attributionPack, stress, foundation, language, messages[language]));
    indexes.set(language, pending.catch(error => {
      indexes.delete(language);
      throw error;
    }));
  }
  return indexes.get(language);
}

function personCount(value) {
  if (locale === "vi") return value + " hồ sơ";
  const category = new Intl.PluralRules("ru").select(value);
  return value + " " + ({ one: "профиль", few: "профиля", many: "профилей", other: "профиля" }[category]);
}

function header(m, r) {
  document.documentElement.lang = locale;
  document.title = m.app;
  document.getElementById("brand-text").textContent = m.app;
  document.getElementById("update-button").setAttribute("aria-label", m.update);
  const language = document.getElementById("language");
  language.setAttribute("aria-label", m.flip);
  language.querySelectorAll("[data-lang]").forEach(part => part.classList.toggle("active", part.dataset.lang === locale));
  tabs.setAttribute("aria-label", m.nav);
  tabs.innerHTML = AtlasStudy.navigation(r.tab, locale);
}

function schoolPath(school, branch) {
  return "#/school/" + school.id + (branch ? "/" + branch.id : "");
}

function categoryCard(href, category, image = "") {
  const count = personCount(category.people.length);
  const detail = category.period ? category.period + " · " + count : count;
  const milestone = category.milestone ? '<span class="branch-milestone">' + escapeHtml(category.milestone) + '</span>' : "";
  return '<a class="card" href="' + href + '">' + image +
    '<span class="card-body"><strong class="card-title">' + escapeHtml(category.title) + '</strong>' +
    '<span class="meta">' + escapeHtml(detail) + '</span>' + milestone + '</span><span class="chevron" aria-hidden="true"></span></a>';
}

function schoolCard(school, people) {
  const first = people.find(p => p.id === school.people[0]);
  const portrait = first && staticImage(first.portrait);
  const image = portrait ? '<img alt="" src="' + portrait + '" loading="lazy">' : "";
  return categoryCard(schoolPath(school), school, image);
}

function personCard(p) {
  const portrait = staticImage(p.portrait);
  const image = portrait ? '<img alt="" src="' + portrait + '" loading="lazy">' : "";
  return '<a class="card" href="#/person/' + p.id + '">' + image +
    '<span class="card-body"><strong class="card-title">' + escapeHtml(p.name) + '</strong>' +
    '<span class="meta">' + escapeHtml(p.years + " · " + p.country) + '</span></span><span class="chevron" aria-hidden="true"></span></a>';
}

function filterValue(s) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d").trim();
}

function search(pack, m, query) {
  const term = filterValue(query);
  const target = document.getElementById("results");
  document.getElementById("result-heading").textContent = term ? m.results : m.schools;
  if (!term) {
    target.innerHTML = pack.schools.map(s => schoolCard(s, pack.people)).join("");
    return;
  }
  const persons = pack.people.filter(p => [p.name, p.shortName, p.country].some(t => filterValue(t).includes(term)));
  const schools = pack.schools.filter(s => filterValue(s.title).includes(term));
  const branches = pack.schools.flatMap(s => (s.branches || [])
    .filter(b => filterValue(b.title).includes(term)).map(b => categoryCard(schoolPath(s, b), b)));
  target.innerHTML = persons.map(personCard).concat(schools.map(s => schoolCard(s, pack.people)), branches).join("") ||
    '<p class="empty">' + escapeHtml(m.none) + '</p>';
}

function sourceList(items) {
  if (!items || !items.length) return "";
  return '<ul class="sources">' + items.map(([label, url]) => '<li>' + external(label, url) + '</li>').join("") + '</ul>';
}

function cover(pack, m) {
  const covers = ["calkins", "jung", "pavlov"].map(id => pack.people.find(person => person.id === id)).filter(Boolean);
  return '<section class="hero"><div class="hero-copy"><h1>' + escapeHtml(m.hero) + '</h1>' +
    '<p class="hero-meta">' + escapeHtml(personCount(pack.people.length) + (locale === "ru" ? " · с 1879 года" : " · Từ năm 1879")) + '</p></div>' +
    '<div class="portrait-strip" aria-hidden="true">' + covers.map(p => '<img alt="" src="' + staticImage(p.portrait) + '">').join("") + '</div></section>' +
    '<label class="search-box"><span class="icon search" aria-hidden="true"></span><input type="search" id="school-search" placeholder="' +
    escapeHtml(m.search) + '" aria-label="' + escapeHtml(m.search) + '" autocomplete="off"></label>' +
    '<div class="section-heading"><h2 id="result-heading">' + escapeHtml(m.schools) + '</h2></div>' +
    '<div id="results" class="stack" aria-live="polite"></div>' +
    '<details class="theory"><summary><span></span><span>' + escapeHtml(m.timelineSources) + '</span></summary><div class="theory-body">' +
    sourceList(pack.timelineSources) + '</div></details>';
}

function backLink(href, title) {
  return '<a class="back" href="' + href + '"><i aria-hidden="true">←</i><span>' + escapeHtml(title) + '</span></a>';
}

function roster(pack, m, school, branch) {
  const category = branch || school;
  const branches = branch ? null : school.branches;
  const cards = branches ?
    '<ol class="stack branch-timeline">' + branches.map(b =>
      '<li>' + categoryCard(schoolPath(school, b), b) + '</li>').join("") + '</ol>' :
    '<div class="stack">' + category.people.map(id =>
      personCard(pack.people.find(p => p.id === id))).join("") + '</div>';
  return (branch ? backLink(schoolPath(school), school.title) : backLink("#/people", m.schools)) +
    '<section class="school-header"><div class="period">' + escapeHtml(category.period) + '</div><h1>' + escapeHtml(category.title) + '</h1><p>' +
    rich(category.description) + '</p></section><div class="section-heading"><h2>' + escapeHtml(branches ? m.branches : m.people) + '</h2>' +
    '<small>' + escapeHtml(personCount(category.people.length)) + '</small></div>' +
    cards;
}

function renderTable(rows, label, stackOnMobile = false, formatCell = rich) {
  if (!rows.length) return "";
  const role = name => stackOnMobile ? ' role="' + name + '"' : '';
  const className = stackOnMobile ? "table-wrap diagnosis-table" : "table-wrap";
  return '<div class="' + className + '" tabindex="0" aria-label="' + escapeHtml(label) + '"><table' + role("table") + '>' +
    '<thead' + role("rowgroup") + '><tr' + role("row") + '>' + rows[0].map(col =>
      '<th scope="col"' + role("columnheader") + '>' + formatCell(col) + '</th>').join("") + '</tr></thead>' +
    '<tbody' + role("rowgroup") + '>' + rows.slice(1).map(row => '<tr' + role("row") + '>' + row.map((cell, i) => {
      if (i === 0) return '<th scope="row"' + role("rowheader") + '>' + formatCell(cell) + '</th>';
      const data = stackOnMobile ? ' data-label="' + escapeHtml(rows[0][i]) + '"' : '';
      return '<td' + role("cell") + data + '>' + formatCell(cell) + '</td>';
    }).join("") + '</tr>').join("") + '</tbody></table></div>';
}

function theoryCard(t, i, m) {
  const open = restoreTopicIds.includes(String(i)) || (restoreScroll === null && i === 0);
  return '<details class="theory" data-topic="' + i + '"' + (open ? " open" : "") + '><summary><span>' + (i + 1) + '</span><span>' +
    escapeHtml(t.title) + '</span></summary><div class="theory-body"><p class="works"><b>' + escapeHtml(m.works) + '</b> ' +
    rich(t.works) + '</p><p>' + rich(t.explanation) + '</p>' + renderTable(t.table, t.title) + '<h3 class="mini">' +
    escapeHtml(t.evidence_label) + '</h3><p>' + rich(t.evidence) + '</p>' + sourceList(t.sources) + '</div></details>';
}

function profileRecord(record, id, first = false) {
  const open = restoreTopicIds.includes(id) || (restoreScroll === null && first);
  const content = record.blocks.map(block => block.table ?
    renderTable(block.table, record.title, block.table[0].length < 4) : '<p>' + rich(block.text) + '</p>').join("");
  return '<details class="theory profile-record" id="' + id + '" data-topic="' + id + '"' + (open ? " open" : "") +
    '><summary><span>' + escapeHtml(record.title) + '</span></summary><div class="theory-body">' +
    content + studyFigure(record.figure, messages[locale]) + sourceList(record.sources) + '</div></details>';
}

function credit(label, item) {
  if (!item) return "";
  return '<p class="photo-credit">' + external(label, item.url) + ' · ' + escapeHtml(item.name) +
    (item.license ? ' · ' + external(item.license, item.licenseUrl) : '') + '</p>';
}

function studyFigure(figure, m) {
  return figure ?
    '<figure><img alt="' + escapeHtml(figure.caption) + '" src="' + staticImage(figure.image) + '" loading="lazy"><figcaption><b>' +
    escapeHtml(figure.kind) + '</b> · ' + escapeHtml(figure.caption) + '</figcaption>' + credit(m.figure, figure.credit) + '</figure>' : "";
}

function singleStudy(study, m) {
  return '<div class="spread"><h3 class="mini">' + escapeHtml(study.title) +
    '</h3><h3>' + escapeHtml(m.method) + '</h3><p>' + rich(study.method) + '</p><h3>' + escapeHtml(m.result) + '</h3><p>' +
    rich(study.result) + '</p>' + studyFigure(study.figure, m) + '</div>';
}

function parentCategory(pack, personId) {
  const school = pack.schools.find(s => s.people.includes(personId));
  if (!school) return {href: "#/people", title: messages[locale].schools};
  const branch = (school.branches || []).find(b => b.people.includes(personId));
  return {href: schoolPath(school, branch), title: branch ? branch.title : school.title};
}

function profile(pack, m, p) {
  const parent = parentCategory(pack, p.id);
  const sections = ["bio", "theories", "study", "influence"];
  const portrait = staticImage(p.portrait);
  const image = portrait ? '<img alt="' + escapeHtml(p.name) + '" src="' + portrait + '">' : "";
  const portraitLabel = p.portraitCredit && p.portraitCredit.label;
  const studies = p.studies ? p.studies.map((item, i) => profileRecord(item, "study-" + i, i === 0)).join("") :
    singleStudy(p.study, m);
  return backLink(parent.href, parent.title) +
    '<div class="person-top' + (portrait ? '' : ' person-top-text') + '">' + image + '<div>' +
    '<span class="period">' + escapeHtml(p.schoolNote) + '</span><h1>' + escapeHtml(p.name) + '</h1><p class="meta">' +
    escapeHtml(p.years + " · " + p.country) + '</p>' +
    (portraitLabel ? '<p class="meta portrait-label">' + escapeHtml(portraitLabel) + '</p>' : '') + '</div></div>' +
    '<nav class="jumpbar" aria-label="' + escapeHtml(m.nav) + '">' + sections.map(s => '<button data-jump="' + s + '" type="button">' + escapeHtml(m[s]) + '</button>').join("") +
    '</nav><article class="reading">' +
    '<section id="bio"><h2>' + escapeHtml(m.bio) + '</h2><p>' + rich(p.bio) + '</p><h3>' + escapeHtml(m.research) + '</h3><p>' +
    rich(p.research) + '</p>' + credit(m.portrait, p.portraitCredit) + '</section>' +
    '<section id="theories"><h2>' + escapeHtml(m.theories) + '</h2>' + p.theories.map((t,i) =>
      t.blocks ? profileRecord(t, "theory-" + i, i === 0) : theoryCard(t, i, m)).join("") + '</section>' +
    '<section id="study"><h2>' + escapeHtml(m.study) + '</h2>' + studies + '</section>' +
    '<section id="influence"><h2>' + escapeHtml(m.influence) + '</h2><div class="spread"><h3 class="mini">' + escapeHtml(m.from) +
    '</h3><p>' + rich(p.influences.from) + '</p><h3>' + escapeHtml(m.later) + '</h3><p>' + rich(p.influences.later) +
    '</p></div><h3>' + escapeHtml(m.sources) + '</h3>' + sourceList(p.sources) + '</section></article>';
}

function missing(m) {
  return '<p class="empty">' + escapeHtml(m.missing) + '</p>' + backLink("#/people", m.goHome);
}

async function render() {
  const thisRequest = ++request;
  const m = messages[locale];
  const next = route();
  currentRoute = next;
  AtlasQuiz.unmount();
  header(m, next);
  screen.setAttribute("aria-busy", "true");
  noteButton.disabled = true;
  if (dialog.open) paintUpdates();
  try {
    const [index, quiz] = await Promise.all([
      pageIndex(locale), next.tab === "quiz" ? AtlasQuiz.load(next.parts, locale) :
        next.tab === "personal" ? AtlasQuizData.catalogue(locale).catch(() => []) : null,
    ]);
    if (thisRequest !== request) return;
    if (quiz) AtlasQuiz.register(index, next.tab === "quiz" ? quiz.banks : quiz, locale);
    const nextPack = packs.get(next.tab === "people" ? locale : next.tab + "-" + locale);
    const entry = index.pages.get(next.path);
    const content = entry && index.categories[entry.category] ? entry : null;
    AtlasPersonal.setPage(content, index, locale, m);
    if (next.tab === "people") activePack = nextPack;
    if (next.tab === "home") {
      screen.innerHTML = AtlasStudy.home(locale, m, index.pages.get(AtlasPersonal.recent()));
    } else if (next.tab === "personal") {
      screen.innerHTML = AtlasPersonal.personal(next.section);
    } else if (next.tab === "knowledge") {
      const [,course,article] = next.parts;
      if (course === "stress-exercises") screen.innerHTML = AtlasStress.page(packs.get("stress-exercises-" + locale), article);
      else if (course) screen.innerHTML = AtlasFoundation.page(packs.get("foundation-" + locale),course,article);
      else screen.innerHTML = AtlasStudy.knowledge(next.section, locale, index);
      AtlasStudy.connectKnowledge(screen, index, m);
    } else if (next.tab === "quiz") {
      AtlasQuiz.mount(quiz, (bank,manage) => {
        // A subject keeps the same notes and documents across its study modes.
        const entry = index.pages.get("#/quiz" + (manage ? "/bank" : bank ? "/" + bank.id : "")) || index.pages.get("#/quiz");
        AtlasPersonal.setPage(entry, index, locale, m);
        const lead = screen.querySelector(".study-heading, .quiz-question-heading");
        lead?.insertAdjacentHTML("afterend", AtlasPersonal.tools(entry, false));
        screen.insertAdjacentHTML("beforeend", AtlasPersonal.supplements(entry));
        AtlasPersonal.connect();
      });
    } else if (["exam", "ai-client"].includes(next.tab)) {
      screen.innerHTML = AtlasStudy.future(next.tab, locale);
    } else if (next.tab === "diagnosis") {
      screen.innerHTML = AtlasDiagnosis.page(nextPack, m, next.parts);
      AtlasDiagnosis.connect(screen, nextPack, m);
    } else if (next.tab === "interventions") {
      screen.innerHTML = AtlasInterventions.page(nextPack, m, next.parts);
      AtlasInterventions.connect(screen, nextPack, m);
    } else if (next.id) {
      const person = activePack.people.find(p => p.id === next.id);
      screen.innerHTML = person ? profile(activePack, m, person) : missing(m);
    } else if (next.school) {
      const school = activePack.schools.find(s => s.id === next.school);
      const branch = school && next.branch && (school.branches || []).find(b => b.id === next.branch);
      screen.innerHTML = school && (!next.branch || branch) ? roster(activePack, m, school, branch) : missing(m);
    } else {
      screen.innerHTML = cover(activePack, m);
      const input = document.getElementById("school-search");
      input.addEventListener("input", () => search(activePack, messages[locale], input.value));
      search(activePack, m, "");
    }
    if (content && next.tab !== "quiz") {
      const groups = index.related(content);
      const lead = screen.querySelector(".person-top, .school-header, .intervention-heading, .diagnosis-heading, .hero, .study-heading");
      if (lead) lead.insertAdjacentHTML("afterend", AtlasPersonal.tools(content, groups.length > 0));
      screen.insertAdjacentHTML("beforeend", AtlasStudy.related(groups, locale, index) + AtlasPersonal.supplements(content));
      AtlasPersonal.track(content);
    }
    AtlasPersonal.connect();
    noteButton.disabled = false;
    const section = restoreReading && restoreReading.hash === location.hash && document.getElementById(restoreReading.id);
    if (section) section.scrollIntoView({block:"start"});
    else window.scrollTo(0, restoreScroll === null ? 0 : restoreScroll);
    restoreTopicIds = [];
    restoreScroll = null;
    restoreReading = null;
  } catch (failure) {
    if (thisRequest !== request) return;
    screen.innerHTML = '<p class="empty">' + escapeHtml(m.loadError) +
      '</p><button type="button" class="action" id="retry">' + escapeHtml(m.retry) + '</button>';
    document.getElementById("retry").addEventListener("click", render);
  } finally {
    if (thisRequest === request) screen.setAttribute("aria-busy", "false");
  }
}

function paintUpdates() {
  const m = messages[locale];
  const u = updateState;
  const busy = u.state === "checking" || u.state === "downloading";
  document.getElementById("update-dot").hidden = !["available", "ready"].includes(u.state);
  if (!dialog.open) return;
  dialog.innerHTML = '<div class="dialog-head"><h2 id="release-title">' + escapeHtml(m.update) +
    '</h2><button type="button" class="close" data-update="close" aria-label="' + escapeHtml(m.close) + '">×</button></div>' +
    (u.current ? '<p class="meta">' + escapeHtml(m.version + " " + u.current) + '</p>' : "") +
    (u.available ? '<p class="meta">' + escapeHtml(m.available + " " + u.available) + '</p>' : "") +
    '<p class="status-text" role="status">' + escapeHtml(m.status[u.state] || m.status.idle) + '</p>' +
    (u.state === "ready" ? '<p class="meta">' + escapeHtml(m.installHelp) + '</p>' : "") +
    (u.configured ? '<div class="dialog-actions"><button type="button" class="action secondary" data-update="check"' +
      (busy ? " disabled" : "") + '>' + escapeHtml(m.check) + '</button>' +
      (u.state === "available" ? '<button type="button" class="action" data-update="download">' + escapeHtml(m.download) + '</button>' : "") +
      (u.state === "ready" ? '<button type="button" class="action" data-update="install">' + escapeHtml(m.install) + '</button>' : "") +
      (!u.notifications ? '<button type="button" class="action secondary" data-update="notify">' + escapeHtml(m.notify) + '</button>' : "") +
      '</div>' : "");
}

window.atlasUpdateChanged = () => {
  if (!bridge) return;
  try { updateState = JSON.parse(bridge.getUpdateState()); } catch (_) { updateState = {state:"error", configured:true}; }
  paintUpdates();
};

window.atlasBack = () => {
  if (AtlasPersonal.close() || AtlasQuiz.close()) return true;
  if (dialog.open) { dialog.close(); return true; }
  if (!currentRoute) return false;
  if (currentRoute.tab === "diagnosis") {
    location.replace(AtlasDiagnosis.parent(packs.get("diagnosis-" + locale), currentRoute.parts));
    return true;
  }
  if (currentRoute.tab === "interventions") {
    location.replace(AtlasInterventions.parent(currentRoute.parts));
    return true;
  }
  if (currentRoute.id && activePack) {
    location.replace(parentCategory(activePack, currentRoute.id).href);
    return true;
  }
  if (currentRoute.branch && activePack) {
    const school = activePack.schools.find(s => s.id === currentRoute.school);
    location.replace(school ? schoolPath(school) : "#/people");
    return true;
  }
  if (currentRoute.school) {
    location.replace("#/people");
    return true;
  }
  if (currentRoute.tab === "home") return false;
  if (currentRoute.tab === "knowledge") {
    const path = currentRoute.path;
    location.replace(path === "#/knowledge" ? "#/home" : path.slice(0,path.lastIndexOf("/")));
  }
  else if (currentRoute.tab === "quiz") location.replace(AtlasQuiz.parent(currentRoute.parts));
  else if (currentRoute.tab === "personal" && currentRoute.section !== "favorites") location.replace("#/personal");
  else location.replace("#/home");
  return true;
};

screen.addEventListener("click", event => {
  const control = event.target.closest("[data-jump]");
  if (control) document.getElementById(control.dataset.jump).scrollIntoView({block:"start"});
});
dialog.addEventListener("click", event => {
  const button = event.target.closest("[data-update]");
  if (!button) return;
  const action = button.dataset.update;
  if (action === "close") { dialog.close(); return; }
  if (!bridge) return;
  if (action === "check") bridge.checkUpdate();
  if (action === "download") bridge.downloadUpdate();
  if (action === "install") bridge.installUpdate();
  if (action === "notify") bridge.enableNotifications();
});
document.getElementById("update-button").addEventListener("click", () => {
  dialog.showModal();
  if (bridge) window.atlasUpdateChanged();
  else paintUpdates();
});
document.getElementById("language").addEventListener("click", () => {
  if (screen.getAttribute("aria-busy") !== "true") {
    restoreTopicIds = Array.from(screen.querySelectorAll("details[data-topic][open]"), element => element.dataset.topic);
    restoreScroll = window.scrollY;
    restoreReading = null;
    const readingTop = document.querySelector(".topbar").getBoundingClientRect().bottom + 16;
    for (const section of screen.querySelectorAll(".reading > section[id], .profile-record[open][id]")) {
      if (section.getBoundingClientRect().top > readingTop) break;
      restoreReading = {id:section.id, hash:location.hash};
    }
  }
  locale = locale === "vi" ? "ru" : "vi";
  try { localStorage.setItem(localeKey, locale); } catch (_) { /* private WebView storage */ }
  if (bridge) bridge.setLanguage(locale);
  screen.innerHTML = '<p class="loading">' + escapeHtml(messages[locale].loading) + '</p>';
  render();
});
window.addEventListener("hashchange", render);
AtlasPersonal.init({target:screen, rerender:() => {
  restoreScroll = window.scrollY;
  render();
}});
render();
window.atlasUpdateChanged();
