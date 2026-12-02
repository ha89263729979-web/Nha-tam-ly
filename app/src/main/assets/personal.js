"use strict";

const AtlasPersonal = (() => {
  const storageKey = "atlas.personal.v1";
  const requestKey = "atlas.pdf-request";
  const defaultPath = "#/home";
  const words = {
    vi: {
      review: "Ôn tập của tôi", favorites: "Ưa thích", notes: "Ghi chú", documents: "Tài liệu",
      recentNotes: "Ghi chú gần đây", myNotes: "Ghi chú của tôi", myDocuments: "Tài liệu của tôi",
      all: "Tất cả", noFavorites: "Bấm biểu tượng đánh dấu trên bài đọc để lưu vào danh sách ôn tập.",
      noNotes: "Bấm nút bút tròn để ghi lại ý trong lúc đọc.", noDocuments: "Bấm dấu + ở trang học liệu để gắn PDF hoặc liên kết.",
      bookmark: "Đánh dấu ưa thích", bookmarked: "Đã đánh dấu ưa thích", unbookmark: "Bỏ đánh dấu ưa thích",
      quickNote: "Ghi chú nhanh", editNote: "Sửa ghi chú", linked: "Gắn với", general: "Ghi chú chung",
      noteHint: "Ghi lại điều bạn muốn xem lại…", saveNote: "Lưu ghi chú", noteSaved: "Đã lưu ghi chú.",
      additional: "Tài liệu bổ sung", addDocument: "Thêm tài liệu", pdf: "Chọn PDF", url: "Dán liên kết",
      selected: "Tệp đã chọn", documentUrl: "Địa chỉ tài liệu", documentTitle: "Tên hiển thị",
      urlHint: "https://…", saveDocument: "Lưu tài liệu", documentSaved: "Đã gắn tài liệu.",
      pdfFile: "PDF · Thiết bị hoặc đám mây", web: "Liên kết · Web", choosePdf: "Chọn một tệp PDF.",
      pdfUnavailable: "Mở ứng dụng Android để chọn PDF từ thiết bị hoặc đám mây.",
      pickerError: "Chưa mở được tệp đã chọn. Hãy chọn lại PDF từ nơi lưu.",
      invalidUrl: "Nhập địa chỉ HTTPS của tài liệu.", documentSearch: "Tìm tên tệp hoặc trang đã gắn",
      saveError: "Chưa lưu được vào bộ nhớ cá nhân. Dữ liệu trước đó vẫn được giữ.",
      remove: "Xóa", removeNote: "Xóa ghi chú", removeDocument: "Gỡ tài liệu",
      removeDocumentHint: "Tài liệu sẽ được gỡ khỏi trang và danh mục cá nhân. Tệp gốc vẫn ở nơi lưu.",
      removed: "Đã xóa ghi chú.", detached: "Đã gỡ tài liệu.", cancel: "Hủy",
      noteDestination: "Cá nhân → Ghi chú", documentDestination: "Cá nhân → Tài liệu",
      unavailablePage: "Trang học liệu", openSource: "Mở trang đã gắn", duplicate: "Tài liệu này đã được gắn vào trang.",
      documentOpenError: "Chưa mở được PDF. Kiểm tra tệp gốc hoặc chọn lại.",
    },
    ru: {
      review: "Моё повторение", favorites: "Избранное", notes: "Заметки", documents: "Материалы",
      recentNotes: "Недавние заметки", myNotes: "Мои заметки", myDocuments: "Мои материалы",
      all: "Все", noFavorites: "Отмечайте учебные страницы закладкой, чтобы вернуться к ним при повторении.",
      noNotes: "Нажмите круглую кнопку с карандашом, чтобы записать мысль во время чтения.",
      noDocuments: "Нажмите плюс на учебной странице, чтобы прикрепить PDF или ссылку.",
      bookmark: "В избранное", bookmarked: "В избранном", unbookmark: "Убрать из избранного",
      quickNote: "Быстрая заметка", editNote: "Изменить заметку", linked: "К странице", general: "Общая заметка",
      noteHint: "Запишите, к чему хотите вернуться…", saveNote: "Сохранить заметку", noteSaved: "Заметка сохранена.",
      additional: "Дополнительные материалы", addDocument: "Добавить материал", pdf: "Выбрать PDF", url: "Вставить ссылку",
      selected: "Файл выбран", documentUrl: "Адрес материала", documentTitle: "Название для списка",
      urlHint: "https://…", saveDocument: "Сохранить материал", documentSaved: "Материал прикреплён.",
      pdfFile: "PDF · Устройство или облако", web: "Ссылка · Интернет", choosePdf: "Выберите PDF-файл.",
      pdfUnavailable: "Откройте приложение Android, чтобы выбрать PDF с устройства или из облака.",
      pickerError: "Не удалось открыть выбранный файл. Выберите PDF заново.",
      invalidUrl: "Введите HTTPS-адрес материала.", documentSearch: "Поиск по названию файла или страницы",
      saveError: "Не удалось сохранить личные данные. Предыдущие записи сохранены.",
      remove: "Удалить", removeNote: "Удалить заметку", removeDocument: "Открепить материал",
      removeDocumentHint: "Материал будет удалён со страницы и из личного списка. Файл останется по месту хранения.",
      removed: "Заметка удалена.", detached: "Материал откреплён.", cancel: "Отмена",
      noteDestination: "Личное → Заметки", documentDestination: "Личное → Материалы",
      unavailablePage: "Учебная страница", openSource: "Открыть связанную страницу", duplicate: "Материал уже прикреплён к странице.",
      documentOpenError: "Не удалось открыть PDF. Проверьте файл или выберите его заново.",
    },
  };

  let data;
  let storageReady = true;
  let page;
  let index;
  let language;
  let messages;
  let screen;
  let sheet;
  let status;
  let refresh;
  let draft;
  let statusTimer;
  let favoriteFilter = "all";
  let documentQuery = "";
  let picking = false;

  function read() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.schema === 1 && Array.isArray(saved.favorites) &&
            saved.favorites.every(path => typeof path === "string") &&
            Array.isArray(saved.notes) && saved.notes.every(note => recordWithStrings(note, ["id", "path", "text"])) &&
            Array.isArray(saved.documents) && saved.documents.every(doc =>
              recordWithStrings(doc, ["id", "path", "title", "resource"]) && ["pdf", "link"].includes(doc.kind)) &&
            typeof saved.recent === "string") {
          const canonical = AtlasStudy.canonicalPath;
          // Personal records from 1.4.1 follow the social-learning branch into behaviorism.
          return {...saved, favorites:[...new Set(saved.favorites.map(canonical))],
            notes:saved.notes.map(note => ({...note,path:canonical(note.path)})),
            documents:saved.documents.map(doc => ({...doc,path:canonical(doc.path)})),
            recent:canonical(saved.recent)};
        }
        storageReady = false;
      }
    } catch (_) {
      storageReady = false;
    }
    return {schema:1, favorites:[], notes:[], documents:[], recent:""};
  }

  function recordWithStrings(record, fields) {
    return record && fields.every(field => typeof record[field] === "string");
  }

  function commit(changes, quiet = false) {
    const next = {...data, ...changes};
    try {
      if (!storageReady) throw new Error("storage unavailable");
      localStorage.setItem(storageKey, JSON.stringify(next));
      data = next;
      return true;
    } catch (_) {
      if (!quiet) report(words[language].saveError, true);
      return false;
    }
  }

  function id() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
  }

  function glyph(name, extra = "") {
    return AtlasStudy.icon(name, extra);
  }

  function button(action, label, mark, extra = "", key = "") {
    return '<button class="personal-button ' + extra + '" type="button" data-personal="' + action + '"' +
      (key ? ' data-key="' + escapeHtml(key) + '"' : '') + '>' + glyph(mark) +
      (extra.includes("personal-icon") ? '<span class="sr-only">' + escapeHtml(label) + '</span>' : '<span>' + escapeHtml(label) + '</span>') +
      '</button>';
  }

  function context(path) {
    const known = index && index.pages.get(path);
    return known || {path:defaultPath, title:words[language].unavailablePage, category:"home"};
  }

  function category(page) {
    return index.categories[page.category] || AtlasStudy.copy[language].library;
  }

  function heading(id, title, mark, action = "") {
    return '<div class="workspace-heading"><h2' + (id ? ' id="' + id + '"' : '') + '>' + glyph(mark) +
      escapeHtml(title) + '</h2>' + action + '</div>';
  }

  function recent() {
    return data.recent;
  }

  function track(page) {
    if (page && page.recent && data.recent !== page.path) commit({recent:page.path}, true);
  }

  function searchBox() {
    const label = words[language].documentSearch;
    return '<label class="search-box personal-search"><span class="icon search" aria-hidden="true"></span>' +
      '<input type="search" id="personal-document-search" value="' + escapeHtml(documentQuery) + '" aria-label="' +
      escapeHtml(label) + '" placeholder="' + escapeHtml(label) + '" autocomplete="off"></label>';
  }

  function noteRow(note, inCollection) {
    const linked = context(note.path);
    const c = words[language];
    const label = note.path === defaultPath ? c.general : linked.title;
    return '<div class="study-row personal-note"><span class="study-glyph">' + glyph("note") +
      '</span><div class="study-row-copy"><strong>' + escapeHtml(label) + '</strong><p>' + escapeHtml(note.text) +
      '</p>' + (inCollection && note.path !== defaultPath ? '<a href="' + linked.path + '">' +
        escapeHtml(c.openSource) + '</a>' : '') + '</div>' +
      button("edit-note", c.editNote, "pen", "personal-icon", note.id) + '</div>';
  }

  function documentRow(document, withCategory) {
    const c = words[language];
    const pdf = document.kind === "pdf";
    const note = (withCategory ? category(context(document.path)) + " · " : "") + (pdf ? c.pdfFile : c.web);
    const label = '<span class="study-glyph">' + glyph(pdf ? "file" : "chain") +
      '</span><span class="study-row-copy"><strong>' + escapeHtml(document.title) +
      '</strong><small>' + escapeHtml(note) + '</small></span>' + glyph("external");
    const action = pdf ?
      '<button class="personal-document-open" type="button" data-personal="open-pdf" data-key="' +
        escapeHtml(document.id) + '">' + label + '</button>' :
      '<a class="personal-document-open" href="' + escapeHtml(cleanUrl(document.resource) || "#/personal/documents") +
        '" rel="noreferrer">' + label + '</a>';
    return '<div class="study-row personal-document">' + action +
      button("remove-document", c.removeDocument, "trash", "personal-icon", document.id) + '</div>';
  }

  function list(rows) {
    return '<div class="study-list">' + rows.join("") + '</div>';
  }

  function empty(text) {
    return '<p class="personal-empty">' + escapeHtml(text) + '</p>';
  }

  function favorites() {
    const c = words[language];
    const saved = data.favorites.map(path => index.pages.get(path)).filter(Boolean);
    const filters = ["all", ...Object.keys(index.categories)];
    const shown = saved.filter(item => favoriteFilter === "all" || item.category === favoriteFilter);
    const options = filters.map(value => '<button class="personal-filter" type="button" data-personal="filter" data-key="' +
      value + '" aria-pressed="' + String(value === favoriteFilter) + '">' +
      escapeHtml(value === "all" ? c.all : index.categories[value]) + '</button>').join("");
    const rows = shown.map(item => '<div class="favorite-row">' +
      AtlasStudy.linkRow(item.path, item.title, category(item) + (item.detail ? " · " + item.detail : ""),
        AtlasStudy.categoryIcon(item.category)) +
      button("unbookmark", c.unbookmark, "bookmark", "personal-icon personal-bookmark-active", item.path) + '</div>');
    return '<div class="personal-filters">' + options + '</div>' + (rows.length ? list(rows) :
      empty(saved.length ? messages.none : c.noFavorites)) +
      (data.notes.length ? '<section class="workspace-section">' + heading("", c.recentNotes, "note") +
        list(data.notes.slice(0, 2).map(note => noteRow(note, true))) + '</section>' : '');
  }

  function documents() {
    const c = words[language];
    if (!data.documents.length) return empty(c.noDocuments);
    const groups = new Map();
    for (const document of data.documents) {
      if (!groups.has(document.path)) groups.set(document.path, []);
      groups.get(document.path).push(document);
    }
    const items = Array.from(groups, ([path, files]) => {
      const linked = context(path);
      return '<section class="personal-folder" data-document-folder data-name="' + escapeHtml(linked.title) + '">' +
        '<h2>' + glyph("folder") + '<a href="' + linked.path + '">' + escapeHtml(linked.title) + '</a></h2>' +
        list(files.map(file => documentRow(file, true))) + '</section>';
    });
    return searchBox() + items.join("") + '<p class="empty" id="personal-document-empty" hidden>' + escapeHtml(messages.none) + '</p>';
  }

  function personal(tab) {
    const c = words[language];
    const titles = {favorites:c.review, notes:c.myNotes, documents:c.myDocuments};
    const keys = [["favorites", "bookmark"], ["notes", "note"], ["documents", "folder"]];
    return '<div class="personal-page">' + AtlasStudy.heading(titles[tab]) + '<nav class="personal-tabs">' +
      keys.map(([key, mark]) => '<a href="' + (key === "favorites" ? "#/personal" : "#/personal/" + key) + '"' +
        (key === tab ? ' aria-current="page"' : '') + '>' + glyph(mark) + escapeHtml(c[key]) + '</a>').join("") + '</nav>' +
      (tab === "favorites" ? favorites() : tab === "notes" ?
        (data.notes.length ? list(data.notes.map(note => noteRow(note, true))) : empty(c.noNotes)) : documents()) + '</div>';
  }

  function filterDocuments() {
    const terms = filterValue(documentQuery).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const group of screen.querySelectorAll("[data-document-folder]")) {
      let matches = 0;
      for (const row of group.querySelectorAll(".personal-document")) {
        const name = row.querySelector("strong").textContent;
        const text = filterValue(group.dataset.name + " " + name);
        row.hidden = !terms.every(term => text.includes(term));
        if (!row.hidden) matches++;
      }
      group.hidden = matches === 0;
      count += matches;
    }
    const emptyResult = screen.querySelector("#personal-document-empty");
    if (emptyResult) emptyResult.hidden = count > 0;
  }

  function tools(current, hasRelated) {
    const c = words[language];
    const saved = data.favorites.includes(current.path);
    const bookmark = '<button class="personal-button bookmark-control' +
      (saved ? ' personal-bookmark-active' : '') + '" data-personal="bookmark" type="button" aria-pressed="' +
      String(saved) + '">' + glyph("bookmark") + escapeHtml(saved ? c.bookmarked : c.bookmark) + '</button>';
    const link = hasRelated ? '<button class="personal-button" type="button" data-jump="related-reading">' +
      glyph("chain") + escapeHtml(AtlasStudy.copy[language].related) + '</button>' : "";
    const attach = button("add-document", c.addDocument, "plus", "attach-action");
    return '<div class="workspace-actions">' + bookmark + link + attach + '</div>';
  }

  function supplements(current) {
    const c = words[language];
    const docs = data.documents.filter(document => document.path === current.path);
    const notes = data.notes.filter(note => note.path === current.path);
    const attach = button("add-document", c.addDocument, "plus", "personal-icon personal-add");
    return '<section class="workspace-section" id="supplementary-materials">' +
      heading("supplementary-title", c.additional, "folder", attach) +
      (docs.length ? list(docs.map(doc => documentRow(doc, false))) : '') + '</section>' +
      (notes.length ? '<section class="workspace-section" id="page-notes">' + heading("", c.myNotes, "note") +
        list(notes.map(note => noteRow(note, false))) + '</section>' : '');
  }

  function canPickPdf() {
    return Boolean(bridge && typeof bridge.pickPdf === "function");
  }

  function report(message, error = false) {
    const inline = error && sheet.open && sheet.querySelector(".personal-form-error");
    if (inline) {
      inline.textContent = message;
      return;
    }
    status.textContent = message;
    status.hidden = false;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { status.hidden = true; }, 3300);
  }

  function releaseUnused(resource) {
    if (resource && canPickPdf() && !data.documents.some(doc => doc.kind === "pdf" && doc.resource === resource)) {
      bridge.releasePdf(resource);
    }
  }

  function swapPdf(file) {
    if (draft.pdf && (!file || draft.pdf.uri !== file.uri)) releaseUnused(draft.pdf.uri);
    draft.pdf = file;
  }

  function open(next) {
    if (draft && draft.pdf) releaseUnused(draft.pdf.uri);
    draft = next;
    paintSheet();
    if (!sheet.open) sheet.showModal();
  }

  function sheetTitle(text) {
    return '<div class="personal-handle" aria-hidden="true"></div><div class="dialog-head"><h2 id="personal-dialog-title">' +
      escapeHtml(text) + '</h2>' + button("close", messages.close, "close", "personal-icon") + '</div>';
  }

  function linked(path) {
    const c = words[language];
    return '<p class="personal-context">' + glyph("chain") + (path === defaultPath ?
      escapeHtml(c.general) : escapeHtml(c.linked) + ' <strong>' + escapeHtml(context(path).title) + '</strong>') + '</p>';
  }

  function noteForm() {
    const c = words[language];
    return sheetTitle(draft.id ? c.editNote : c.quickNote) + linked(draft.path) +
      '<form class="personal-form" data-form="note"><textarea name="note" rows="4" required aria-label="' +
      escapeHtml(c.notes) + '" placeholder="' + escapeHtml(c.noteHint) + '">' + escapeHtml(draft.text) +
      '</textarea><p class="personal-destination">' + escapeHtml(c.noteDestination) +
      '</p><p class="personal-form-error" role="alert"></p><div class="personal-form-actions">' +
      '<button class="action" type="submit">' + glyph("check") + escapeHtml(c.saveNote) + '</button>' +
      (draft.id ? button("remove-note", c.removeNote, "trash", "personal-icon", draft.id) : '') + '</div></form>';
  }

  function documentForm() {
    const c = words[language];
    const linkMode = draft.mode === "link";
    const usePdf = button("choose-pdf", c.pdf, "file", linkMode ? "" : "personal-selected");
    const useUrl = button("link-mode", c.url, "chain", linkMode ? "personal-selected" : "");
    const fields = linkMode ?
      '<label>' + escapeHtml(c.documentUrl) + '<input name="url" type="url" required placeholder="' +
        escapeHtml(c.urlHint) + '" value="' + escapeHtml(draft.url) + '"></label><label>' + escapeHtml(c.documentTitle) +
        '<input name="title" type="text" value="' + escapeHtml(draft.title) + '"></label>' :
      draft.pdf ? '<div class="study-row"><span class="study-glyph">' + glyph("file") +
        '</span><span class="study-row-copy"><strong>' + escapeHtml(draft.pdf.name) +
        '</strong><small>' + escapeHtml(c.selected) + '</small></span></div>' :
        empty(canPickPdf() ? c.choosePdf : c.pdfUnavailable);
    return sheetTitle(c.addDocument) + linked(draft.path) +
      '<div class="personal-document-choices">' + usePdf + useUrl + '</div>' +
      '<form class="personal-form" data-form="document">' + fields + '<p class="personal-destination">' +
      escapeHtml(c.documentDestination) + '</p><p class="personal-form-error" role="alert"></p>' +
      '<div class="personal-form-actions"><button class="action" type="submit"' +
      (!linkMode && !draft.pdf ? ' disabled' : '') + '>' + glyph("check") + escapeHtml(c.saveDocument) + '</button></div></form>';
  }

  function removalForm() {
    const c = words[language];
    return sheetTitle(draft.entity === "notes" ? c.removeNote : c.removeDocument) +
      (draft.entity === "documents" ? '<p class="meta">' + escapeHtml(c.removeDocumentHint) + '</p>' : '') +
      '<form class="personal-form" data-form="remove"><p class="personal-form-error" role="alert"></p>' +
      '<div class="personal-form-actions"><button class="action" type="submit">' + glyph("trash") + escapeHtml(c.remove) +
      '</button>' + button("close", c.cancel, "close") + '</div></form>';
  }

  function paintSheet() {
    if (draft.type === "note") sheet.innerHTML = noteForm();
    else if (draft.type === "document") sheet.innerHTML = documentForm();
    else sheet.innerHTML = removalForm();
  }

  function saveNote(form) {
    const text = String(new FormData(form).get("note") || "").trim();
    if (!text) {
      form.elements.note.focus();
      return;
    }
    const note = {id:draft.id || id(), path:draft.path, text, updated:Date.now()};
    if (!commit({notes:[note, ...data.notes.filter(entry => entry.id !== note.id)]})) return;
    sheet.close();
    report(words[language].noteSaved);
    refresh();
  }

  function saveDocument(form) {
    const c = words[language];
    const fields = new FormData(form);
    const kind = draft.mode;
    const resource = kind === "pdf" ? draft.pdf?.uri : cleanUrl(fields.get("url"));
    if (!resource) {
      report(kind === "pdf" ? c.choosePdf : c.invalidUrl, true);
      return;
    }
    if (data.documents.some(doc => doc.path === draft.path && doc.kind === kind && doc.resource === resource)) {
      report(c.duplicate, true);
      return;
    }
    const title = kind === "pdf" ? draft.pdf.name : String(fields.get("title") || "").trim() || resource;
    const document = {id:id(), path:draft.path, kind, resource, title, added:Date.now()};
    if (!commit({documents:[document, ...data.documents]})) return;
    draft.pdf = null;
    sheet.close();
    report(c.documentSaved);
    refresh();
  }

  function removeEntry() {
    const {entity, id} = draft;
    const removed = data[entity].find(item => item.id === id);
    if (!removed || !commit({[entity]:data[entity].filter(item => item.id !== id)})) return;
    if (removed.kind === "pdf") releaseUnused(removed.resource);
    sheet.close();
    report(entity === "notes" ? words[language].removed : words[language].detached);
    refresh();
  }

  function bookmark(path) {
    const saved = data.favorites.includes(path);
    if (!commit({favorites:saved ? data.favorites.filter(item => item !== path) : [path, ...data.favorites]})) return;
    refresh();
  }

  function choosePdf() {
    const c = words[language];
    if (!canPickPdf()) { report(c.pdfUnavailable, true); return; }
    if (picking) return;
    const token = id();
    try {
      localStorage.setItem(requestKey, JSON.stringify({token, path:draft.path}));
    } catch (_) {
      report(c.saveError, true);
      return;
    }
    picking = true;
    bridge.pickPdf(token);
  }

  function acceptPdfResult() {
    if (!canPickPdf() || !index) return;
    const raw = bridge.takePdfResult();
    if (!raw) return;
    picking = false;
    const result = JSON.parse(raw);
    let request;
    try {
      request = JSON.parse(localStorage.getItem(requestKey));
      localStorage.removeItem(requestKey);
    } catch (_) {
      request = null;
    }
    if (!request || request.token !== result.token || !index.pages.has(request.path)) {
      releaseUnused(result.uri);
      return;
    }
    if (result.status === "cancel") return;
    if (result.status !== "ok") {
      report(words[language].pickerError, true);
      return;
    }
    if (!sheet.open || draft.type !== "document" || draft.path !== request.path) {
      open({type:"document", path:request.path, mode:"pdf", pdf:null, url:"", title:""});
    }
    swapPdf({uri:result.uri, name:result.name});
    draft.mode = "pdf";
    paintSheet();
  }

  function click(event) {
    const element = event.target.closest("[data-personal]");
    if (!element) return;
    const action = element.dataset.personal;
    const key = element.dataset.key;
    if (action === "close") { sheet.close(); return; }
    if (action === "new-note") {
      open({type:"note", path:page?.path || defaultPath, text:""});
    } else if (action === "edit-note") {
      const note = data.notes.find(entry => entry.id === key);
      if (note) open({...note, type:"note"});
    } else if (action === "add-document" && page) {
      open({type:"document", path:page.path, mode:canPickPdf() ? "pdf" : "link", pdf:null, url:"", title:""});
    } else if (action === "bookmark" && page) {
      bookmark(page.path);
    } else if (action === "unbookmark") {
      bookmark(key);
    } else if (action === "filter") {
      favoriteFilter = key;
      refresh();
    } else if (action === "choose-pdf") {
      choosePdf();
    } else if (action === "link-mode" && draft.mode !== "link") {
      draft.mode = "link";
      paintSheet();
    } else if (action === "open-pdf") {
      const doc = data.documents.find(item => item.id === key && item.kind === "pdf");
      if (doc && canPickPdf()) bridge.openPdf(doc.resource);
      else report(words[language].documentOpenError, true);
    } else if (action === "remove-note" || action === "remove-document") {
      open({type:"remove", entity:action === "remove-note" ? "notes" : "documents", id:key});
    }
  }

  function setPage(nextPage, nextIndex, nextLanguage, nextMessages) {
    if (language !== nextLanguage) {
      status.hidden = true;
      clearTimeout(statusTimer);
    }
    index = nextIndex;
    language = nextLanguage;
    messages = nextMessages;
    page = nextPage;
    const button = document.getElementById("quick-note");
    button.setAttribute("aria-label", words[language].quickNote);
    button.title = words[language].quickNote;
  }

  function connect() {
    filterDocuments();
    acceptPdfResult();
  }

  function close() {
    if (!sheet.open) return false;
    sheet.close();
    return true;
  }

  function init({target, rerender}) {
    data = read();
    screen = target;
    refresh = rerender;
    sheet = document.getElementById("personal-dialog");
    status = document.getElementById("personal-status");
    document.getElementById("quick-note").innerHTML = glyph("pen");
    document.addEventListener("click", click);
    screen.addEventListener("input", event => {
      if (event.target.id === "personal-document-search") {
        documentQuery = event.target.value;
        filterDocuments();
      }
    });
    sheet.addEventListener("input", event => {
      if (event.target.name === "url" || event.target.name === "title") draft[event.target.name] = event.target.value;
    });
    sheet.addEventListener("submit", event => {
      event.preventDefault();
      const form = event.target;
      if (form.dataset.form === "note") saveNote(form);
      else if (form.dataset.form === "document") saveDocument(form);
      else if (form.dataset.form === "remove") removeEntry();
    });
    sheet.addEventListener("close", () => {
      if (sheet.open) return;
      if (draft?.pdf) releaseUnused(draft.pdf.uri);
      draft = null;
    });
    window.atlasPdfAvailable = acceptPdfResult;
  }

  return {init, setPage, connect, personal, recent, track, tools, supplements, close};
})();
