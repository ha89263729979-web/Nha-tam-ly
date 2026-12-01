"use strict";

const AtlasStudy = (() => {
  const copy = {
    vi: {
      home: "Trang chủ", quiz: "Trắc nghiệm", exam: "Luyện thi", personal: "Cá nhân",
      "ai-client": "AI-thân chủ", soon: "Sắp có", knowledge: "Kho kiến thức chung",
      people: "Tác giả và trường phái", diagnosis: "Công cụ và phương pháp",
      interventions: "Kỹ thuật và quy trình", knowledgeDescription: "Chủ đề và thuật ngữ",
      library: "Thư viện", resume: "Đọc tiếp", open: "Mở bài", explore: "Mở thư viện",
      intro: "Thư viện tâm lý học", search: "Tìm chủ đề hoặc thuật ngữ",
      foundation: "Kiến thức nền tảng", terms: "Thuật ngữ", references: "Tài liệu học tập",
      foundationNote: "Các khái niệm và dạng hoạt động", termsNote: "Các bảng tra cứu theo chủ đề",
      referencesNote: "Nguồn đọc và tài liệu đối chiếu",
      future: "Tính năng sẽ được cập nhật trong phiên bản sau.",
      related: "Kiến thức liên quan", author: "Tất cả kỹ thuật của tác giả",
    },
    ru: {
      home: "Главная", quiz: "Тесты", exam: "Экзамен", personal: "Личное",
      "ai-client": "ИИ-клиент", soon: "Скоро", knowledge: "База знаний",
      people: "Авторы и школы", diagnosis: "Методы и инструменты",
      interventions: "Техники и процедуры", knowledgeDescription: "Темы и термины",
      tileTitles: {diagnosis:"Диагностика", interventions:"Интервенции"},
      library: "Библиотека", resume: "Продолжить чтение", open: "Открыть", explore: "Открыть библиотеку",
      intro: "Библиотека психологии", search: "Поиск темы или термина",
      foundation: "Основы психологии", terms: "Термины", references: "Учебные материалы",
      foundationNote: "Понятия и виды деятельности", termsNote: "Справочные таблицы по темам",
      referencesNote: "Источники и литература для чтения",
      future: "Этот раздел появится в одном из следующих обновлений.",
      related: "Связанные материалы", author: "Все техники автора",
    },
  };

  const paths = {
    foundation: [
      "#/people", "#/diagnosis/collection", "#/interventions/components", "#/interventions/professional-activities",
    ],
    terms: [
      "#/diagnosis/classifications", "#/diagnosis/projective-techniques", "#/interventions/approaches",
    ],
    references: ["#/interventions/sources"],
  };
  const nav = ["quiz", "exam", "home", "personal", "ai-client"];
  const upcoming = new Set(["quiz", "exam", "ai-client"]);
  const symbols = {
    book: '<path d="M3 5.5c2.9-1 6-.6 9 1.3v13c-3-1.9-6.1-2.2-9-1.3zm18 0c-2.9-1-6-.6-9 1.3v13c3-1.9 6.1-2.2 9-1.3z"/>',
    home: '<path d="m3.3 10.1 8.7-7.3 8.7 7.3V20a.9.9 0 0 1-.9.9H4.2a.9.9 0 0 1-.9-.9zM9.3 20.9v-6.5h5.4v6.5"/>',
    person: '<circle cx="12" cy="7.5" r="3.3"/><path d="M4.6 21v-1.8a7.4 7.4 0 0 1 14.8 0V21"/>',
    diagnosis: '<rect x="5.1" y="4.3" width="13.8" height="16.5" rx="2.1"/><path d="M9 4.3V3.1h6v1.2M9 10.5h6M9 15h6"/>',
    quiz: '<rect x="5.1" y="3.8" width="13.8" height="17" rx="2.1"/><path d="M9.85 9.3a2.15 2.15 0 1 1 3.14 1.9c-.79.41-.99.85-.99 1.81m0 3h.01"/>',
    exam: '<path d="m2 9.2 10-5.3 10 5.3-10 5.2zM6 11.4v5.1c3.4 2.4 8.6 2.4 12 0v-5.1m3.9-1.7v6"/>',
    interventions: '<path d="M20.7 11.3c0 3.9-3.8 7.1-8.6 7.1-.9 0-1.7-.1-2.5-.3l-4.1 3.2 1.2-4.5a6.7 6.7 0 0 1-3.4-5.5c0-3.9 3.8-7.1 8.7-7.1s8.7 3.2 8.7 7.1ZM8.2 11.2h7.6"/>',
    "ai-client": '<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 7V3m-7 9H2m20 0h-3M8.5 12h.01m7 0h.01M10 15.5h4"/>',
    knowledge: '<path d="M3.3 5.2h4.8v14H3.3zm6.2 0h4.8v14H9.5zm6.25 1 3.4-1.1 4.05 12.5-3.4 1.1z"/>',
    pen: '<path d="m15.6 5.2 3.2 3.2M4.2 19.8l1-4.7 10.6-10.6a2.3 2.3 0 0 1 3.3 0l.4.4a2.3 2.3 0 0 1 0 3.3L8.9 18.8z"/>',
    arrow: '<path d="M4.2 12h15.1m-6.1-6.1 6.1 6.1-6.1 6.1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    external: '<path d="M8 16 18 6m-9 0h9v9"/>',
    bookmark: '<path d="M6.7 4h10.6c.6 0 1 .4 1 1v15l-6.3-4.2L5.7 20V5c0-.6.4-1 1-1z"/>',
    file: '<path d="M6 3.4h8.2L18.6 8v11.6c0 .6-.4 1-1 1H6.4c-.6 0-1-.4-1-1V4.4c0-.6.4-1 1-1Z"/><path d="M14 3.6V8h4.3M8.8 12h6.4m-6.4 4h6.4"/>',
    chain: '<path d="m10.5 9.1 3.9-3.9a3.1 3.1 0 0 1 4.4 4.4l-3.9 3.9M13.5 14.9l-3.9 3.9a3.1 3.1 0 0 1-4.4-4.4l3.9-3.9m-.2 4.4 6-6"/>',
    note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8 8h8m-8 4h8"/>',
    folder: '<path d="M3.6 6.5h7l1.5 2h8.3V19H3.6z"/>',
    check: '<path d="m5 12 4 4 10-9"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    terms: '<path d="m12 4 9 5-9 5-9-5zm-9 9 9 5 9-5M3 17l9 5 9-5"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3m4 0-1.2 15H6.2L5 6m5 4v7m4-7v7"/>',
  };

  function icon(name, extra = "") {
    return '<svg class="study-icon ' + extra + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + symbols[name] + '</svg>';
  }

  function labels(language, messages) {
    return {people: messages.people, diagnosis: messages.diagnosis, interventions: messages.interventions,
      knowledge: copy[language].knowledge};
  }

  function categoryIcon(category) {
    return category === "people" ? "person" : category;
  }

  function navigation(current, language) {
    const c = copy[language];
    return nav.map(key => {
      const currentPage = current === key ? ' aria-current="page"' : "";
      const status = upcoming.has(key) ? '<small class="tab-soon">' + escapeHtml(c.soon) + '</small>' : "";
      return '<a class="tab study-tab' + (key === "home" ? ' tab-home' : '') + '" href="#/' + key + '"' + currentPage +
        '><span class="tab-icon">' + icon(key === "personal" ? "person" : key) + '</span>' +
        '<span class="tab-label">' + escapeHtml(c[key]) + '</span>' + status + '</a>';
    }).join("");
  }

  function linkRow(href, title, note, mark, extra = "") {
    return '<a class="study-row ' + extra + '" href="' + href + '"><span class="study-glyph">' + icon(mark) +
      '</span><span class="study-row-copy"><strong>' + escapeHtml(title) + '</strong>' +
      (note ? '<small>' + escapeHtml(note) + '</small>' : '') + '</span><span class="chevron" aria-hidden="true"></span></a>';
  }

  function heading(title) {
    return '<header class="study-heading"><h1>' + escapeHtml(title) + '</h1></header>';
  }

  function home(language, m, recent) {
    const c = copy[language];
    const sectionNames = labels(language, m);
    const tileNotes = {...c, knowledge: c.knowledgeDescription};
    const heroTitle = recent ? recent.title : c.intro;
    const heroNote = recent && (recent.detail || sectionNames[recent.category]);
    const heroPath = recent ? recent.path : "#/people";
    return '<section class="study-hero"><div class="study-hero-copy">' +
      (recent ? '<p class="study-hero-label">' + escapeHtml(c.resume) + '</p>' : '') +
      '<h1>' + escapeHtml(heroTitle) + '</h1>' + (heroNote ? '<p>' + escapeHtml(heroNote) + '</p>' : '') +
      '<a class="study-hero-button" href="' + heroPath + '">' + escapeHtml(recent ? c.open : c.explore) + icon("arrow") +
      '</a></div><img src="media/study-home.webp" alt=""></section><h2 class="study-library-title">' +
      escapeHtml(c.library) + '</h2><div class="study-shelf">' + Object.keys(sectionNames).map(section =>
        '<a class="study-tile study-tile-' + section + '" href="#/' + section + '"><span class="study-glyph">' +
        icon(categoryIcon(section)) + '</span>' + icon("external", "tile-arrow") + '<strong>' +
        escapeHtml(c.tileTitles?.[section] || sectionNames[section]) +
        '</strong><small>' + escapeHtml(tileNotes[section]) + '</small></a>').join("") + '</div>';
  }

  function future(key, language) {
    const c = copy[language];
    return backLink("#/home", c.home) + heading(c[key]) +
      '<div class="study-message"><span class="study-glyph">' + icon(key) +
      '</span><p>' + escapeHtml(c.future) + '</p></div>';
  }

  function knowledge(group, language, index) {
    const c = copy[language];
    if (group && paths[group]) {
      return backLink("#/knowledge", c.knowledge) + heading(c[group]) +
        '<div class="study-list">' + paths[group].map(path => {
          const page = index.pages.get(path);
          return linkRow(path, page.title, index.categories[page.category], categoryIcon(page.category));
        }).join("") + '</div>';
    }
    const rows = Object.keys(paths).map(key =>
      linkRow("#/knowledge/" + key, c[key], c[key + "Note"], key === "foundation" ? "book" : key === "terms" ? "terms" : "folder"));
    return heading(c.knowledge) +
      '<label class="search-box"><span class="icon search" aria-hidden="true"></span><input id="knowledge-search" type="search" ' +
      'aria-label="' + escapeHtml(c.search) + '" placeholder="' + escapeHtml(c.search) + '" autocomplete="off"></label>' +
      '<div class="study-list" id="knowledge-groups">' + rows.join("") + '</div>' +
      '<div class="study-list" id="knowledge-results" aria-live="polite" hidden></div>';
  }

  function connectKnowledge(screen, index, m) {
    const input = screen.querySelector("#knowledge-search");
    if (!input) return;
    const groups = screen.querySelector("#knowledge-groups");
    const results = screen.querySelector("#knowledge-results");
    const entries = Array.from(new Set(Object.values(paths).flat()), path => index.pages.get(path));
    input.addEventListener("input", () => {
      const words = filterValue(input.value).split(/\s+/).filter(Boolean);
      groups.hidden = words.length > 0;
      results.hidden = words.length === 0;
      results.innerHTML = entries.filter(page => words.every(word => filterValue(page.title).includes(word)))
        .map(page => linkRow(page.path, page.title, index.categories[page.category], categoryIcon(page.category))).join("") ||
        '<p class="empty">' + escapeHtml(m.none) + '</p>';
    });
  }

  function related(groups, language, index) {
    if (!groups.length) return "";
    const c = copy[language];
    return '<section class="workspace-section related-section" id="related-reading"><div class="workspace-heading"><h2>' +
      icon("chain") + escapeHtml(c.related) + '</h2></div>' + groups.map(({category, name, direct, entries}) =>
        '<details class="study-related-group"' + (direct && entries.length <= 9 ? ' open' : '') + '><summary>' +
        '<span class="study-glyph">' + icon(categoryIcon(category)) + '</span><strong>' +
        escapeHtml(name) + '<span>' + escapeHtml(index.categories[category]) + '</span></strong><small>' +
        entries.length + '</small></summary>' +
        '<div class="study-list">' + entries.map(page => linkRow(page.path, page.title,
          page.kind === "intervention-author" ? c.author : page.detail, categoryIcon(category), "study-related-link")).join("") +
        '</div></details>').join("") + '</section>';
  }

  return {copy, paths, navigation, labels, categoryIcon, icon, linkRow, heading, home, future, knowledge, connectKnowledge, related};
})();
