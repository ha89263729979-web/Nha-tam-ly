const AtlasInterventions = (() => {
  const sectionIds = ["components", "professional-activities", "approaches", "authors", "lookup", "sources"];
  const copy = {
    vi: {
      authors: "Tác giả và các kỹ thuật tâm lý",
      lookup: "Tra cứu theo tác giả",
      sources: "Tài liệu và nguồn đối chiếu",
      search: "Nhập tên hoặc họ tác giả",
      techniques: "Kỹ thuật và quy trình",
      steps: "Các bước thực hiện",
      application: "Ứng dụng",
      answer: "Gợi ý.",
      reference: "Tài liệu đối chiếu",
      bibliography: "Danh mục tài liệu",
      sourcePage: "Trang PDF",
      textbookNote: "F chỉ giáo trình của Fedotov và cộng sự. Số trang kèm F là số trang in của giáo trình.",
      missing: "Không tìm thấy mục can thiệp.",
      countAuthors: n => n + " tác giả",
      countTechniques: n => n + " mục",
      catalogue: (directions, authors, techniques) => directions + " hướng · " + authors + " tác giả · " +
        techniques + " mục kỹ thuật, công cụ và quy trình",
    },
    ru: {
      authors: "Авторы и психологические техники",
      lookup: "Поиск по автору",
      sources: "Источники и литература",
      search: "Имя или фамилия автора",
      techniques: "Техники и процедуры",
      steps: "Последовательность действий",
      application: "Применение",
      answer: "Ответ.",
      reference: "Источники",
      bibliography: "Библиография",
      sourcePage: "Страница PDF",
      textbookNote: "Ф обозначает учебник Федотова и соавторов. Номера после Ф относятся к страницам печатного издания.",
      missing: "Раздел интервенций не найден.",
      countAuthors: n => russianCount(n, {one: "автор", few: "автора", many: "авторов"}),
      countTechniques: n => russianCount(n, {one: "пункт", few: "пункта", many: "пунктов"}),
      catalogue: (directions, authors, techniques) =>
        russianCount(directions, {one: "направление", few: "направления", many: "направлений"}) + " · " +
        russianCount(authors, {one: "автор", few: "автора", many: "авторов"}) + " · " +
        russianCount(techniques, {one: "техника, инструмент или процедура", few: "техники, инструмента и процедуры", many: "техник, инструментов и процедур"}),
    },
  };
  const russianPlural = new Intl.PluralRules("ru");
  let query = "";

  function russianCount(n, words) {
    return n + " " + (words[russianPlural.select(n)] || words.many);
  }

  function href(...parts) {
    return "#/interventions" + (parts.length ? "/" + parts.join("/") : "");
  }

  function cited(text) {
    return rich(text).replace(/\[(\d+)\]/g, (_, number) =>
      '<a class="source-ref" href="' + href("sources", "ref-" + number.padStart(2, "0")) + '">[' + number + ']</a>')
      .replace(/([FФ])(?=, (?:tr\.|с\.))/g, (_, key) =>
        '<a class="source-ref" href="' + href("sources", "fedotov") + '">' + key + '</a>');
  }

  function paragraphs(items) {
    return items.map(value => '<p>' + cited(value) + '</p>').join("");
  }

  function card(path, title, detail = "") {
    return '<li><a class="card intervention-card" href="' + path + '"><span class="card-body">' +
      '<strong class="card-title">' + escapeHtml(title) + '</strong>' +
      (detail ? '<span class="intervention-card-note">' + escapeHtml(detail) + '</span>' : '') +
      '</span><span class="chevron" aria-hidden="true"></span></a></li>';
  }

  function cards(items) {
    return '<ul class="stack intervention-cards">' + items.join("") + '</ul>';
  }

  function heading(title, meta = "") {
    return '<header class="intervention-heading"><h1>' + escapeHtml(title) + '</h1>' +
      (meta ? '<p class="meta">' + escapeHtml(meta) + '</p>' : '') + '</header>';
  }

  function countTechniques(author) {
    return author.groups.reduce((sum, group) => sum + group.techniques.length, 0);
  }

  function home(pack, c, m) {
    const authors = pack.directions.flatMap(direction => direction.authors);
    const total = authors.reduce((sum, author) => sum + countTechniques(author), 0);
    return '<section class="hero intervention-hero"><h1>' + escapeHtml(m.interventions) + '</h1>' +
      '<p class="hero-meta">' + escapeHtml(c.catalogue(pack.directions.length, authors.length, total)) + '</p></section>' +
      cards(sectionIds.map(id => card(href(id), pack.overviews.find(section => section.id === id)?.title || c[id])));
  }

  function overview(section, c, m) {
    const body = section.blocks.map(block => {
      if (block.table) return renderTable(block.table, section.title, true, cited);
      if (block.heading) return '<h2>' + escapeHtml(block.heading) + '</h2>';
      return '<p>' + cited(block.text) + '</p>';
    }).join("");
    return backLink(href(), m.interventions) + heading(section.title) +
      '<article class="reading intervention-reading"><section id="intervention-overview">' +
      body + '<p class="meta">' + escapeHtml(c.sourcePage + " " + section.page) + '</p></section></article>';
  }

  function authorCard(direction, author, c, detail = c.countTechniques(countTechniques(author))) {
    return card(href("authors", direction.id, author.id), author.name, detail);
  }

  function directions(pack, c, m) {
    return backLink(href(), m.interventions) + heading(c.authors) +
      cards(pack.directions.map(d => card(href("authors", d.id), d.title, c.countAuthors(d.authors.length))));
  }

  function directionPage(direction, c) {
    return backLink(href("authors"), c.authors) + heading(direction.title, c.countAuthors(direction.authors.length)) +
      '<article class="reading intervention-reading"><section id="intervention-direction">' +
      paragraphs([direction.description]) + '</section></article>' +
      cards(direction.authors.map(author => authorCard(direction, author, c)));
  }

  function authorPage(direction, author, c) {
    const groups = author.groups.map(group => {
      const tiles = group.techniques.map(technique =>
        '<li><a class="technique-tile" href="' + href("authors", direction.id, author.id, technique.id) + '">' +
        escapeHtml(technique.title) + '</a></li>').join("");
      return '<section id="intervention-group-' + group.id + '"><h2>' + escapeHtml(group.title || c.techniques) +
        '</h2><ul class="technique-grid">' + tiles + '</ul></section>';
    }).join("");
    return backLink(href("authors", direction.id), direction.title) + heading(author.name, c.countTechniques(countTechniques(author))) +
      '<article class="reading intervention-reading"><section id="intervention-author-intro">' +
      paragraphs([author.description]) + '<p class="intervention-ref-note">' + cited(author.references) +
      '</p></section>' + groups + '</article>';
  }

  function techniquePage(direction, author, technique, c) {
    const start = technique.stepStart ? ' start="' + technique.stepStart + '"' : "";
    const steps = technique.steps.map(step => '<li>' + cited(step) + '</li>').join("");
    return backLink(href("authors", direction.id, author.id), author.name) + heading(technique.title, direction.title) +
      '<article class="reading intervention-reading"><section id="intervention-steps"><h2>' + escapeHtml(c.steps) +
      '</h2><ol class="intervention-steps"' + start + '>' + steps + '</ol></section>' +
      '<section id="intervention-application"><h2>' + escapeHtml(c.application) + '</h2>' +
      paragraphs([technique.application]) + '</section>' +
      '<section id="intervention-reference"><h2>' + escapeHtml(c.reference) + '</h2>' +
      paragraphs([author.references]) + '<p class="meta">' +
      escapeHtml(c.sourcePage + " " + technique.page) + '</p></section></article>';
  }

  function lookup(c, m) {
    return backLink(href(), m.interventions) + heading(c.lookup) +
      '<label class="search-box"><span class="icon search" aria-hidden="true"></span>' +
      '<input type="search" id="intervention-author-search" aria-label="' + escapeHtml(c.search) +
      '" placeholder="' + escapeHtml(c.search) + '" autocomplete="off" value="' + escapeHtml(query) + '"></label>' +
      '<div id="intervention-author-results" aria-live="polite"></div>';
  }

  function connect(screen, pack, m) {
    const input = screen.querySelector("#intervention-author-search");
    if (!input) return;
    const c = copy[pack.locale];
    const results = screen.querySelector("#intervention-author-results");
    const sort = new Intl.Collator(pack.locale);
    const surname = author => author.name.split(" ").slice(-1)[0];
    const normalize = value => filterValue(value).replace(/[.,()'’\-]/g, " ");
    const entries = pack.directions.flatMap(direction => direction.authors.map(author => ({
      direction, author, names: [author.name].concat(author.searchNames || []).map(normalize),
    }))).sort((a, b) => sort.compare(surname(a.author), surname(b.author)) || sort.compare(a.author.name, b.author.name));

    function filter() {
      query = input.value;
      const terms = normalize(query).split(/\s+/).filter(Boolean);
      const matching = entries.filter(entry => entry.names.some(name => terms.every(term => name.includes(term))));
      results.innerHTML = matching.length ? cards(matching.map(({direction, author}) =>
        authorCard(direction, author, c, direction.title))) : '<p class="empty">' + escapeHtml(m.none) + '</p>';
    }

    input.addEventListener("input", filter);
    filter();
  }

  function sourceCode(source, pack) {
    return source.id === "fedotov" ? (pack.locale === "ru" ? "Ф" : "F") : "[" + Number(source.id.slice(4)) + "]";
  }

  function sourcesPage(pack, c, m) {
    const list = pack.sources.map(source =>
      '<li><a href="' + href("sources", source.id) + '"><span class="source-number">' +
      escapeHtml(sourceCode(source, pack)) + '</span> ' + escapeHtml(source.citation) + '</a></li>').join("");
    return backLink(href(), m.interventions) + heading(c.sources) +
      '<article class="reading intervention-reading"><section id="intervention-document">' +
      '<p><b>' + escapeHtml(pack.document) + '</b></p>' +
      '<p class="meta">' + escapeHtml(c.sourcePage + " " + pack.sourcesPage + "–" + pack.pages) + '</p>' +
      '<p>' + escapeHtml(c.textbookNote) + '</p>' + '</section></article>' +
      cards([card(href("sources", "quiz"), pack.quiz.title)]) +
      '<article class="reading intervention-reading"><section id="intervention-bibliography"><h2>' +
      escapeHtml(c.bibliography) + '</h2><ol class="intervention-references">' + list + '</ol></section></article>';
  }

  function sourcePage(pack, source, c) {
    return backLink(href("sources"), c.sources) + heading(sourceTitle(pack, source)) +
      '<article class="reading intervention-reading"><section id="intervention-source">' +
      '<p>' + escapeHtml(source.citation) + '</p>' + sourceList(source.links) + '</section></article>';
  }

  function quizPage(quiz, c) {
    return backLink(href("sources"), c.sources) + heading(quiz.title, c.sourcePage + " " + quiz.page) +
      '<article class="reading intervention-reading">' + quiz.questions.map(question =>
        '<section id="intervention-' + question.id + '"><h2>' + escapeHtml(question.title) + '</h2>' +
        paragraphs([question.prompt]) + '<p><b>' + escapeHtml(c.answer) + '</b> ' +
        cited(question.answer) + '</p></section>').join("") + '</article>';
  }

  function page(pack, m, parts) {
    const c = copy[pack.locale];
    const [sectionId, directionId, authorId, techniqueId] = parts;
    if (!parts.length) return home(pack, c, m);
    if (parts.length === 1) {
      const section = pack.overviews.find(item => item.id === sectionId);
      if (section) return overview(section, c, m);
      if (sectionId === "authors") return directions(pack, c, m);
      if (sectionId === "lookup") return lookup(c, m);
      if (sectionId === "sources") return sourcesPage(pack, c, m);
    }
    if (sectionId === "authors") {
      const direction = pack.directions.find(item => item.id === directionId);
      if (direction && parts.length === 2) return directionPage(direction, c);
      const author = direction?.authors.find(item => item.id === authorId);
      if (author && parts.length === 3) return authorPage(direction, author, c);
      const technique = author?.groups.flatMap(group => group.techniques).find(item => item.id === techniqueId);
      if (technique && parts.length === 4) return techniquePage(direction, author, technique, c);
    }
    if (sectionId === "sources" && parts.length === 2) {
      if (directionId === "quiz") return quizPage(pack.quiz, c);
      const source = pack.sources.find(item => item.id === directionId);
      if (source) return sourcePage(pack, source, c);
    }
    return backLink(href(), m.interventions) + '<p class="empty">' + escapeHtml(c.missing) + '</p>';
  }

  function parent(parts) {
    if (!parts.length) return "#/home";
    if (parts.length > 1 && (parts[0] === "authors" || parts[0] === "sources")) {
      return href(...parts.slice(0, -1));
    }
    return href();
  }

  function sourceTitle(pack, source) {
    return copy[pack.locale].reference + " " + sourceCode(source, pack);
  }

  return {page, connect, parent, labels: language => copy[language], sourceTitle};
})();
