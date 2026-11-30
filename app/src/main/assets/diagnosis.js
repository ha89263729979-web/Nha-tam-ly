"use strict";

const AtlasDiagnosis = (() => {
  const copy = {
    vi: {
      trail: "Đường dẫn chẩn đoán tâm lý",
      search: "Tìm tên công cụ",
      count: count => count + " công cụ",
      toc: "Các mục trong hồ sơ",
      information: "Thông tin về công cụ",
      procedure: "Hướng dẫn tiến hành",
      materials: "Tài liệu kích thích",
      protocol: "Phiếu trả lời và biên bản",
      scoring: "Quy tắc chấm điểm",
      norms: "Căn cứ so sánh",
      report: "Diễn giải và báo cáo",
      exercise: "Bài luyện minh họa",
      draft: "Hồ sơ đang chờ bổ sung nội dung.",
      sourceTable: "Bảng tra cứu",
      missing: "Không tìm thấy mục chẩn đoán này.",
      template: {
        information: "Tên, phiên bản, tác giả, đối tượng và đặc điểm đánh giá",
        procedure: "Chuẩn bị, hướng dẫn, thứ tự và thời lượng",
        materials: "Tài liệu sử dụng, định dạng đáp ứng và ví dụ",
        protocol: "Phiếu ghi phản hồi, thời gian và điều kiện thực hiện",
        scoring: "Khóa chấm, cách tính điểm và xử lý dữ liệu thiếu",
        norms: "Nhóm chuẩn hoặc tiêu chí, độ tin cậy và độ giá trị",
        report: "Cách đọc kết quả, cách trình bày và giới hạn diễn giải"
      }
    },
    ru: {
      trail: "Путь к разделу психодиагностики",
      search: "Поиск по названию методики",
      count: count => count + " " +
        ({ one: "методика", few: "методики", many: "методик", other: "методики" }[new Intl.PluralRules("ru").select(count)]),
      toc: "Содержание профиля",
      information: "Сведения о методике",
      procedure: "Порядок проведения",
      materials: "Стимульный материал",
      protocol: "Бланк ответов и протокол",
      scoring: "Подсчёт и обработка",
      norms: "Основания для сравнения",
      report: "Интерпретация и отчёт",
      exercise: "Учебный пример",
      draft: "Содержание профиля будет добавлено позднее.",
      sourceTable: "Справочная таблица",
      missing: "Раздел психодиагностики не найден.",
      template: {
        information: "Название, версия, автор, целевая группа и предмет оценки",
        procedure: "Подготовка, инструкция, порядок и длительность",
        materials: "Материалы, формат ответа и примеры",
        protocol: "Запись ответов, времени и условий проведения",
        scoring: "Ключ, вычисление баллов и обработка пропусков",
        norms: "Нормативная группа или критерий, надёжность и валидность",
        report: "Чтение результатов, форма отчёта и границы интерпретации"
      }
    }
  };

  const fields = ["information", "procedure", "materials", "protocol", "scoring", "norms", "report"];
  const queries = { vi: "", ru: "" };

  function href(...parts) {
    return "#/diagnosis" + parts.map(part => "/" + part).join("");
  }

  function resolve(pack, parts) {
    const [sectionId, groupId, toolId] = parts;
    const section = pack && pack.sections.find(item => item.id === sectionId);
    const group = section && section.groups && section.groups.find(item => item.id === groupId);
    const tool = group && group.tools.find(item => item.id === toolId);
    return { section, group, tool };
  }

  function parent(pack, parts) {
    if (!parts.length) return "#/people";
    const { section, group } = resolve(pack, parts);
    if (group && parts.length > 2) return href(section.id, group.id);
    return section && parts.length > 1 ? href(section.id) : href();
  }

  function paragraphs(items) {
    return items.map(item => "<p>" + rich(item) + "</p>").join("");
  }

  function trail(labels, links, c) {
    return '<nav class="diagnosis-trail" aria-label="' + escapeHtml(c.trail) + '"><ol>' +
      labels.map((label, i) =>
        '<li><a href="' + links[i] + '">' + escapeHtml(label) + '</a></li>').join("") + '</ol></nav>';
  }

  function heading(title, detail = "") {
    return '<header class="diagnosis-heading"><h1>' + escapeHtml(title) + '</h1>' +
      (detail ? '<p>' + rich(detail) + '</p>' : '') + '</header>';
  }

  function card(link, title, text = "") {
    return '<li><a class="card diagnosis-card" href="' + link + '">' +
      '<span class="card-body"><strong class="card-title">' + escapeHtml(title) + '</strong>' +
      (text ? '<span class="diagnosis-card-note">' + escapeHtml(text) + '</span>' : '') +
      '</span><span class="chevron" aria-hidden="true"></span></a></li>';
  }

  function cards(items, className = "") {
    return '<ul class="stack diagnosis-cards ' + className + '">' + items.join("") + '</ul>';
  }

  function overview(pack, m, c) {
    const items = pack.sections.map(s => card(href(s.id), s.title, s.description));
    return '<section class="hero diagnosis-hero"><h1>' + escapeHtml(m.diagnosis) + '</h1>' +
      paragraphs(pack.intro) + '</section>' +
      '<label class="search-box"><span class="icon search" aria-hidden="true"></span>' +
      '<input type="search" id="diagnosis-search" aria-label="' + escapeHtml(c.search) + '" placeholder="' +
      escapeHtml(c.search) + '" autocomplete="off" value="' + escapeHtml(queries[pack.locale]) + '"></label>' +
      '<section id="diagnosis-index">' + cards(items) + '</section>' +
      '<section id="diagnosis-results" aria-label="' + escapeHtml(m.results) + '" aria-live="polite" hidden></section>' +
      '<p class="diagnosis-reference">' + escapeHtml(pack.reference) + '</p>';
  }

  function sectionPage(section, c) {
    if (section.groups) {
      return cards(section.groups.map(g => card(href(section.id, g.id), g.title, c.count(g.tools.length))));
    }
    const items = section.items || [];
    return '<article class="reading diagnosis-reading">' +
      (items.length ? '<ul class="diagnosis-classifications">' + items.map(item =>
        '<li><strong>' + escapeHtml(item.title) + '</strong><p>' + rich(item.text) + '</p></li>').join("") + '</ul>' : '') +
      renderTable(section.table, section.tableTitle || c.sourceTable, true) +
      (section.notes || []).map(note =>
        '<section><h2>' + escapeHtml(note.title) + '</h2>' + paragraphs(note.text) + '</section>').join("") +
      '</article>';
  }

  function profiles(section, group) {
    return cards(group.tools.map(tool => card(href(section.id, group.id, tool.id), tool.title)));
  }

  function figures(items) {
    return (items || []).map(figure =>
      '<figure class="diagnosis-figure"><img src="' + staticImage(figure.image) + '" alt="' +
      escapeHtml(figure.alt) + '" loading="lazy"><figcaption>' + escapeHtml(figure.caption) + '</figcaption></figure>').join("");
  }

  function profile(tool, c, m) {
    const steps = fields.map(id => {
      const field = tool.profile[id] || {};
      const examples = paragraphs(field.examples || []) + figures(field.figures);
      const content = paragraphs(field.text || []) + (examples ?
        '<div class="diagnosis-exercise"><h3>' + escapeHtml(c.exercise) + '</h3>' + examples + '</div>' : '') +
        (field.tables || []).map(table => '<h3>' + escapeHtml(table.title) + '</h3>' +
          renderTable(table.rows, table.title, table.rows[0].length < 4) +
          (table.caption ? '<p class="table-note">' + rich(table.caption) + '</p>' : '')).join("");
      return '<section class="diagnosis-detail" id="diagnosis-' + id + '"><h2>' + escapeHtml(c[id]) + '</h2>' +
        (content || '<p class="diagnosis-slot">' + escapeHtml(c.template[id]) + '</p>') + '</section>';
    }).join("");
    const references = sourceList(tool.sources);
    return heading(tool.title, Object.keys(tool.profile).length ? "" : c.draft) +
      '<nav class="jumpbar diagnosis-jump" aria-label="' + escapeHtml(c.toc) + '">' +
      fields.map(id => '<button type="button" data-jump="diagnosis-' + id + '">' + escapeHtml(c[id]) + '</button>').join("") +
      '</nav><article class="reading diagnosis-reading">' + steps + (references ?
        '<section class="diagnosis-detail" id="diagnosis-sources"><h2>' + escapeHtml(m.sources) + '</h2>' + references + '</section>' : '') + '</article>';
  }

  function page(pack, m, parts) {
    const c = copy[pack.locale];
    if (!parts.length) return overview(pack, m, c);
    const { section, group, tool } = resolve(pack, parts);
    const labels = [m.diagnosis];
    const links = [href()];
    if (section && parts.length >= 2) {
      labels.push(section.title);
      links.push(href(section.id));
    }
    if (group && parts.length >= 3) {
      labels.push(group.title);
      links.push(href(section.id, group.id));
    }
    let content;
    if (section && parts.length === 1) content = heading(section.title) + sectionPage(section, c);
    else if (group && parts.length === 2) content = heading(group.title, c.count(group.tools.length)) + profiles(section, group);
    else if (tool && parts.length === 3) content = profile(tool, c, m);
    else content = '<p class="empty">' + escapeHtml(c.missing) + '</p>';
    return trail(labels, links, c) + content;
  }

  function connect(screen, pack, m) {
    const input = screen.querySelector("#diagnosis-search");
    if (!input) return;
    const index = screen.querySelector("#diagnosis-index");
    const results = screen.querySelector("#diagnosis-results");
    const entries = [];
    for (const section of pack.sections) {
      for (const group of section.groups || []) {
        group.tools.forEach(tool => entries.push({ section, group, tool }));
      }
    }
    function filter() {
      queries[pack.locale] = input.value;
      const words = filterValue(input.value).split(/\s+/).filter(Boolean);
      index.hidden = words.length > 0;
      results.hidden = words.length === 0;
      if (!words.length) {
        results.innerHTML = "";
        return;
      }
      const matches = entries.filter(({ group, tool }) => {
        const haystack = filterValue(tool.title);
        return words.every(word => haystack.includes(word));
      }).map(({ section, group, tool }) =>
        card(href(section.id, group.id, tool.id), tool.title, group.title));
      results.innerHTML = matches.length ? cards(matches) : '<p class="empty">' + escapeHtml(m.none) + '</p>';
    }
    input.addEventListener("input", filter);
    filter();
  }

  return { page, connect, parent };
})();
