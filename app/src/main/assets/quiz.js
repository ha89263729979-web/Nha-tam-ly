"use strict";

const AtlasQuiz = (() => {
  const data = AtlasQuizData;
  const root = document.getElementById("screen");
  const dialog = document.getElementById("quiz-dialog");
  const stateKey = "atlas.quiz.progress.v1";
  const copy = {
    vi:{
      title:"Trắc nghiệm", choose:"Chọn môn", questions:"câu hỏi", topics:"chủ đề", completed:"Đã hoàn thành",
      practice:"Luyện tập", exam:"Thi thử", retry:"Ôn câu sai", all:"Tất cả chủ đề", topic:"Chủ đề", jump:"Đi đến câu",
      practiceNote:"Chọn chủ đề và luyện từng câu", examNote:"Làm đề và xem kết quả", retryNote:"Luyện lại các câu đã trả lời sai",
      import:"Nhập bộ đề", export:"Xuất bộ đề", imported:"Bộ đề đã nhập", importedRu:"Bộ đề có nội dung tiếng Nga",
      importedVi:"Bộ đề có nội dung tiếng Việt", importError:"Tệp không đọc được hoặc có câu hỏi sai định dạng.",
      inputFiles:"Chọn tệp", fileTypes:"Chọn tệp JSON, CSV, TSV, TXT hoặc HTML. Mỗi tệp tối đa 8 MB.",
      importPreview:"Bộ đề đã kiểm tra", importConfirm:"Lưu bộ đề", importing:"Đang đọc tệp…", saved:"Đã lưu.",
      exportError:"Chưa lưu được tệp bộ đề.", saveError:"Chưa lưu được thay đổi.", progressError:"Chưa lưu được tiến độ.",
      close:"Đóng", cancel:"Hủy", confirm:"Xác nhận", submit:"Kiểm tra đáp án", saveNext:"Lưu câu trả lời",
      prev:"Câu trước", next:"Câu sau", solution:"Đáp án", explanation:"Giải thích", model:"Câu trả lời mẫu",
      evaluate:"Tự đánh giá", rubric:"Tiêu chí tự đánh giá", compare:"Câu trả lời đáp ứng ý chính trong đáp án mẫu.",
      yes:"Đạt", no:"Chưa đạt", correct:"Chính xác", wrong:"Chưa chính xác", tryAgain:"Thử lại một lần nữa.",
      unanswered:"Chưa trả lời", checkDraft:"Hãy hoàn thành câu trả lời để tiếp tục.", review:"Xem đáp án",
      results:"Kết quả thi thử", finish:"Nộp bài", finishPrompt:"Nộp bài và xem điểm của đề hiện tại?", newExam:"Đề mới",
      newPrompt:"Tạo đề mới và thay thế phiên thi thử hiện tại?", reset:"Đặt lại tiến độ",
      resetPrompt:"Xóa tiến độ luyện tập và danh sách câu sai của chủ đề đã chọn?",
      noMistakes:"Chưa có câu sai trong mục này.", edit:"Sửa đáp án", editHelp:"Ứng dụng lưu các chỉnh sửa trên thiết bị.",
      key:"Đáp án chấm điểm", textHelp:"Mỗi dòng ứng với một ô trống. Dùng dấu | giữa các đáp án tương đương.",
      letterHelp:"Nhập các chữ cái cách nhau bằng dấu phẩy. Giữ thứ tự với câu ghép và sắp xếp.",
      rubricHelp:"Mỗi dòng là một tiêu chí.", invalid:"Kiểm tra lại đáp án theo định dạng của câu.", save:"Lưu chỉnh sửa",
      editReset:"Khi đổi đáp án hoặc tiêu chí, điểm của câu này sẽ được tính lại từ lần trả lời sau.",
      blank:"Ô trống", select:"Chọn", draft:"Câu trả lời của bạn", selected:"Thứ tự đã chọn", clear:"Bỏ chọn tất cả",
      kind:{single:"Chọn một đáp án",two:"Chọn hai đáp án",multi:"Chọn nhiều đáp án",match:"Ghép cặp",order:"Sắp xếp thứ tự",gap:"Điền chỗ trống",essay:"Tự luận"},
      instructions:{
        single:"Chọn một đáp án.",two:"Chọn đúng hai đáp án.",multi:"Chọn tất cả đáp án đúng.",
        match:"Chọn một chữ cái cho mỗi mục. Mỗi chữ cái chỉ dùng một lần.",
        order:"Chạm lần lượt theo thứ tự. Chạm một mục đã chọn để bỏ mục đó.",
        gap:"Điền vào các ô trống theo thứ tự.",essay:"Viết câu trả lời rồi đối chiếu với đáp án mẫu và tự đánh giá.",
      },
    },
    ru:{
      title:"Тесты", choose:"Выберите предмет", questions:"вопросов", topics:"тем", completed:"Выполнено",
      practice:"Тренировка", exam:"Пробный экзамен", retry:"Работа над ошибками", all:"Все темы", topic:"Тема", jump:"Перейти к вопросу",
      practiceNote:"Выберите тему и отвечайте на вопросы", examNote:"Решите вариант и посмотрите результат", retryNote:"Повторите вопросы, в которых были ошибки",
      import:"Импорт банка", export:"Экспорт банка", imported:"Импортированный банк", importedRu:"Банк доступен на русском языке",
      importedVi:"Банк доступен на вьетнамском языке", importError:"Не удалось прочитать файл или в нём есть вопросы неверного формата.",
      inputFiles:"Выбрать файлы", fileTypes:"Выберите JSON, CSV, TSV, TXT или HTML. До 8 МБ на файл.",
      importPreview:"Проверенные банки", importConfirm:"Сохранить банки", importing:"Чтение файлов…", saved:"Сохранено.",
      exportError:"Не удалось сохранить банк.", saveError:"Не удалось сохранить изменения.", progressError:"Не удалось сохранить прогресс.",
      close:"Закрыть", cancel:"Отмена", confirm:"Подтвердить", submit:"Проверить ответ", saveNext:"Сохранить ответ",
      prev:"Предыдущий", next:"Следующий", solution:"Ответ", explanation:"Пояснение", model:"Образец ответа",
      evaluate:"Самооценка", rubric:"Критерии самооценки", compare:"В ответе отражена основная мысль образца.",
      yes:"Выполнено", no:"Не выполнено", correct:"Верно", wrong:"Неверно", tryAgain:"Попробуйте ещё раз.",
      unanswered:"Без ответа", checkDraft:"Заполните ответ, чтобы продолжить.", review:"Посмотреть ответы",
      results:"Результат пробного экзамена", finish:"Завершить экзамен", finishPrompt:"Завершить экзамен и посмотреть результат?",
      newExam:"Новый вариант", newPrompt:"Создать новый вариант вместо текущего?", reset:"Сбросить прогресс",
      resetPrompt:"Сбросить прогресс тренировки и ошибки по выбранной теме?", noMistakes:"В этом разделе пока нет ошибок.",
      edit:"Редактировать ответ", editHelp:"Ключи и пояснения сохраняются на этом устройстве.",
      key:"Ключ", textHelp:"Один пропуск на строку. Равнозначные ответы разделяйте знаком |.",
      letterHelp:"Введите буквы через запятую. Для соответствия и последовательности важен порядок.",
      rubricHelp:"Один критерий на строку.", invalid:"Проверьте формат ключа для этого вопроса.", save:"Сохранить изменения",
      editReset:"При изменении ключа или критериев результат вопроса будет пересчитан после нового ответа.",
      blank:"Пропуск", select:"Выберите", draft:"Ваш ответ", selected:"Выбранный порядок", clear:"Очистить выбор",
      kind:{single:"Один ответ",two:"Два ответа",multi:"Несколько ответов",match:"Соответствие",order:"Последовательность",gap:"Пропуски",essay:"Развёрнутый ответ"},
      instructions:{
        single:"Выберите один ответ.",two:"Выберите ровно два ответа.",multi:"Выберите все правильные ответы.",
        match:"Для каждого пункта выберите букву. Используйте каждую букву один раз.",
        order:"Нажимайте в нужном порядке. Чтобы убрать пункт, нажмите на него снова.",
        gap:"Заполните пропуски по порядку.",essay:"Напишите ответ, сравните его с образцом и оцените по критериям.",
      },
    },
  };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(stateKey) || "{}"); } catch (_) { /* use initial state */ }
  let view = null;
  let modal = null;
  let onPage;
  let noticeTimer;
  const nativeFiles = new Map();

  const h = value => escapeHtml(value ?? "");
  const path = (bank,mode) => "#/quiz" + (bank ? "/" + bank.id : "") + (mode ? "/" + mode : "");
  const btn = (label,action,secondary = false,extra = "") => '<button type="button" class="action' +
    (secondary ? ' secondary' : '') + '" data-quiz="' + action + '" ' + extra + '>' + h(label) + '</button>';
  const opt = (key,label,selected) => '<option value="' + h(key) + '"' +
    (selected ? " selected" : "") + '>' + h(label) + '</option>';

  function parent(parts) {
    return parts.length ? "#/quiz" + (parts[1] ? "/" + parts[0] : "") : "#/home";
  }

  function progress(id) {
    return saved[id] ||= {practice:{}, retry:{}, mistakes:{}, view:{}, exam:null};
  }

  function status(message) {
    const feedback = document.getElementById("quiz-status");
    feedback.textContent = message;
    feedback.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { feedback.hidden = true; },4000);
  }

  function persist() {
    try { localStorage.setItem(stateKey,JSON.stringify(saved)); }
    catch (_) { if (view) status(view.c.progressError); }
  }

  function newExam(v) {
    v.state.exam = {ids:data.exam(v.bank.questions,v.state.exam?.ids || [],v.bank.id === "personality"),
      index:0, answers:{}, finished:false, reviewing:false};
    persist();
  }

  function selectQuestion(v) {
    if (!v.available || !v.mode) return null;
    const {state,bank,mode} = v;
    const selection = mode === "exam" ? state.exam : (state.view[mode] ||= {topic:"",index:0});
    const rows = mode === "exam" ? selection.ids.map(id => bank.questions[id-1]).filter(Boolean) :
      bank.questions.filter(q => (mode !== "retry" || state.mistakes[q.id]) && (!selection.topic || q.topicId === selection.topic));
    if (!rows.length) return null;
    selection.index = Math.min(rows.length-1,Math.max(selection.index,0));
    const q = data.question(bank,rows[selection.index],v.lang);
    const answers = mode === "exam" ? state.exam.answers : state[mode];
    const record = answers[q.id] || {attempts:0,values:{},criteria:[]};
    const slot = q.type === "gap" ? v.lang : q.type === "essay" ? "text" : "shared";
    const value = record.values[slot] ?? (q.type === "gap" ? q.answer.map(() => "") :
      q.type === "match" ? q.left.map(() => "") : q.type === "essay" ? "" : []);
    return {q, selection, rows, answers, record, value, slot};
  }

  function remember(active,value) {
    active.record.values[active.slot] = value;
    active.answers[active.q.id] = active.record;
    persist();
  }

  function menu(v) {
    const {c,bank,lang,state,banks} = v;
    if (!bank) {
      return backLink("#/home",AtlasStudy.copy[lang].home) + AtlasStudy.heading(c.choose) +
        '<div class="quiz-bar">' + btn(c.import,"import",true) + '</div><div class="study-list">' +
        banks.filter(b => !b.imported || b.locale === lang).map(b => AtlasStudy.linkRow(path(b),b.name,
          b.questions.length + " " + c.questions + " · " + data.byTopic(b.questions).size + " " + c.topics,"quiz")).join("") + '</div>';
    }
    const back = backLink("#/quiz",c.choose) + AtlasStudy.heading(v.available ? bank.name : c.title);
    if (!v.available) return back + '<p class="empty">' + h(bank.locale === "ru" ? c.importedRu : c.importedVi) + '</p>';
    const attempted = Object.values(state.practice).filter(entry => entry.grade !== undefined).length;
    return back + '<p class="quiz-progress">' + h(c.completed + " " + attempted + "/" + bank.questions.length) +
      '<progress value="' + attempted + '" max="' + bank.questions.length + '"></progress></p><div class="study-list">' +
      data.modes.map((mode,i) => AtlasStudy.linkRow(path(bank,mode),c[mode],
        c[mode+"Note"] + (mode === "retry" ? " · " + Object.keys(state.mistakes).length : ""),
        ["book","exam","check"][i])).join("") + '</div><div class="quiz-bar">' +
      btn(c.import,"import",true) + btn(c.export,"export",true) + '</div>';
  }

  function prompt(q,value,locked,c) {
    const lock = locked ? ' disabled' : '';
    if (q.type === "essay") return '<label class="quiz-label">' + h(c.draft) +
      '<textarea id="quiz-draft" rows="5" maxlength="12000"' + lock + '>' + h(value) + '</textarea></label>';
    if (q.type === "gap") return '<div class="quiz-inputs">' + value.map((item,i) => '<label class="quiz-label">' +
      h(c.blank + " " + (i+1)) + '<input type="text" data-gap="' + i + '" value="' +
      h(item) + '" maxlength="500" autocomplete="off"' + lock + '></label>').join("") + '</div>';
    if (q.type === "match") return '<ol class="quiz-match-options" type="A">' + q.options.map(item => '<li>' + h(item) + '</li>').join("") +
      '</ol><div class="quiz-inputs">' + q.left.map((item,i) => '<label class="quiz-label">' + h((i+1) + ". " + item) +
        '<select data-pair="' + i + '"' + lock + '>' + opt("",c.select,!value[i]) +
        q.options.map((_,j) => opt(data.letters[j],data.letters[j],value[i] === data.letters[j])).join("") +
        '</select></label>').join("") + '</div>';
    return (q.type === "order" ? '<p class="quiz-order">' + h(c.selected + " · " + value.join(" → ")) + '</p>' : '') +
      '<div class="quiz-options">' + q.options.map((text,i) => {
        const key = data.letters[i];
        return '<button type="button" class="quiz-option" data-quiz="choose" data-option="' + key +
          '" aria-pressed="' + value.includes(key) + '"' + lock + '><span>' + key + '</span><strong>' + h(text) + '</strong></button>';
      }).join("") + '</div>' + (q.type === "order" && value.length && !locked ? btn(c.clear,"clear",true) : "");
  }

  function solution(q,c) {
    let answer;
    if (q.type === "essay") answer = '<p>' + h(q.answer) + '</p>';
    else if (q.type === "gap") answer = '<ol>' + q.answer.map(aliases => '<li>' + h(aliases.join(" / ")) + '</li>').join("") + '</ol>';
    else if (q.type === "match") answer = '<ol>' + q.answer.map((key,i) => '<li>' + h(q.left[i] + " → " +
      q.options[data.letters.indexOf(key)]) + '</li>').join("") + '</ol>';
    else {
      const keys = typeof q.answer === "string" ? [q.answer] : q.answer;
      answer = '<ul>' + keys.map(key => '<li>' + h(key + ". " + q.options[data.letters.indexOf(key)]) + '</li>').join("") + '</ul>';
    }
    return '<div class="quiz-solution"><h3>' + h(q.type === "essay" ? c.model : c.solution) + '</h3>' + answer +
      (q.explanation ? '<h3>' + h(c.explanation) + '</h3><p>' + h(q.explanation) + '</p>' : '') + '</div>';
  }

  function evaluation(q,record,c,locked) {
    const rubric = q.rubric?.length ? q.rubric : [c.compare];
    return '<fieldset class="quiz-rubric"><legend>' + h(c.rubric) + '</legend>' + rubric.map((criterion,i) =>
      '<label class="quiz-label">' + h(criterion) + '<select data-criterion="' + i + '"' + (locked ? " disabled" : "") + '>' +
      opt("",c.select,!record.criteria[i]) + opt("yes",c.yes,record.criteria[i] === "yes") +
      opt("no",c.no,record.criteria[i] === "no") + '</select></label>').join("") + '</fieldset>';
  }

  function filters(v,active) {
    const {c,bank,mode} = v;
    const {selection,rows,q} = active;
    return '<div class="quiz-filters">' + (mode === "exam" ? "" :
      '<label class="quiz-label">' + h(c.topic) + '<select data-topic-select>' + opt("",c.all,!selection.topic) +
      [...data.byTopic(bank.questions)].map(([id,entries]) => opt(id,entries[0].topic,selection.topic === id)).join("") +
      '</select></label>') + '<label class="quiz-label">' + h(c.jump) + '<select data-question-select>' + rows.map((row,i) =>
      opt(i,(i+1) + " / " + rows.length + " · " + c.kind[row.type],row.id === q.id)).join("") + '</select></label></div>';
  }

  function examResults(v) {
    const {c} = v;
    const {ids,answers} = v.state.exam;
    const good = ids.filter(id => answers[id]?.grade === true).length;
    const bad = ids.filter(id => answers[id]?.grade === false).length;
    const left = ids.length-good-bad;
    return '<section class="quiz-card quiz-results"><h2>' + h(c.results) + '</h2><strong>' + good + ' / ' +
      ids.length + '</strong><progress value="' + good + '" max="' + ids.length + '"></progress><dl><div><dt>' +
      h(c.correct) + '</dt><dd>' + good + '</dd></div><div><dt>' + h(c.wrong) + '</dt><dd>' + bad +
      '</dd></div><div><dt>' + h(c.unanswered) + '</dt><dd>' + left + '</dd></div></dl><div class="quiz-bar">' +
      btn(c.review,"review",true) + btn(c.newExam,"new-exam") + '</div></section>';
  }

  function exercise(v) {
    const {c,bank,mode,state} = v;
    const lead = backLink(path(bank),bank.name) + AtlasStudy.heading(c[mode]);
    const exam = mode === "exam" ? state.exam : null;
    if (exam?.finished && !exam.reviewing) return lead + examResults(v);
    const active = selectQuestion(v);
    if (!active) {
      return lead + (state.view[mode]?.topic ? btn(c.all,"all-topics",true) : "") + '<p class="empty">' + h(c.noMistakes) + '</p>';
    }
    const {q,value,record,rows,selection} = active;
    const scored = record.grade !== undefined && (!exam || exam.finished);
    const locked = scored || !!exam?.finished;
    const rubric = q.type === "essay" && (record.evaluating || scored);
    const showSolution = locked || rubric;
    const submission = q.type === "essay" && !rubric ? c.evaluate : exam ? c.saveNext : c.submit;
    return lead + (exam?.finished ? '<div class="quiz-bar">' + btn(c.results,"results",true) + '</div>' : "") +
      filters(v,active) + '<article class="quiz-card"><div class="quiz-context"><span>' +
      h(c.kind[q.type]) + '</span><span>' + (selection.index+1) + ' / ' + rows.length + '</span></div>' +
      '<progress value="' + (selection.index+1) + '" max="' + rows.length + '"></progress><p class="quiz-topic">' + h(q.topic) +
      '</p>' + (q.group ? '<p class="meta">' + h(q.group) + '</p>' : '') + '<h2>' + h(q.question) + '</h2><p class="quiz-guide">' +
      h(q.instruction || c.instructions[q.type]) + '</p>' + prompt(q,value,locked,c) +
      (scored || (!exam && record.attempts) ? '<p class="quiz-feedback ' + (record.grade ? 'good' : 'bad') + '" role="status">' +
        h(scored ? record.grade ? c.correct : c.wrong : c.tryAgain) + '</p>' : '') +
      (showSolution ? solution(q,c) : '') + (rubric ? evaluation(q,record,c,locked) : '') +
      (q.reading && showSolution ? '<p class="meta">' + h(q.reading) + '</p>' : '') +
      '<p class="quiz-error" data-quiz-error role="status" hidden></p><div class="quiz-bar">' +
      (locked ? "" : btn(submission,"submit")) + btn(c.edit,"edit",true) + '</div></article>' +
      '<div class="quiz-bar quiz-pager">' + btn(c.prev,"prev",true,selection.index === 0 ? "disabled" : "") +
      btn(c.next,"next",true,selection.index === rows.length-1 ? "disabled" : "") +
      (exam && !exam.finished ? btn(c.finish,"finish") + btn(c.newExam,"new-exam",true) :
        !exam ? btn(c.reset,"reset",true) : "") + '</div>';
  }

  function paint() {
    if (!view) return;
    root.innerHTML = view.mode && view.available ? exercise(view) : menu(view);
    onPage?.(view.bank);
  }

  async function load(parts,lang) {
    const banks = await data.catalogue(lang);
    const bank = banks.find(entry => entry.id === parts[0]);
    const mode = data.modes.includes(parts[1]) ? parts[1] : "";
    const available = !!bank && (!bank.imported || bank.locale === lang);
    return {banks,bank,mode,available,lang,c:copy[lang],state:bank && progress(bank.id)};
  }

  function register(index,banks,lang) {
    for (const bank of banks) {
      const bankPath = path(bank);
      index.pages.set(bankPath,{path:bankPath,
        title:bank.imported && bank.locale !== lang ? copy[lang].imported : bank.name,
        category:"quiz",mentions:[],
      });
    }
  }

  function mount(v,onContext) {
    view = v;
    onPage = onContext;
    if (v.mode === "exam" && v.available && !v.state.exam) newExam(v);
    paint();
  }

  function unmount() {
    close();
    view = null;
    onPage = null;
  }

  function jump(active,index) {
    if (index < 0 || index >= active.rows.length) return;
    active.selection.index = index;
    persist();
    paint();
    const card = root.querySelector(".quiz-card");
    if (card && card.getBoundingClientRect().top < 70) card.scrollIntoView({block:"start"});
  }

  function score(v,active) {
    const {q,record,value,answers} = active;
    const essay = q.type === "essay";
    const evaluated = essay && record.evaluating;
    const criteriaCount = q.rubric?.length || 1;
    if (!data.ready(q,value) || (evaluated && (record.criteria.length !== criteriaCount ||
        record.criteria.filter(Boolean).length !== criteriaCount))) {
      const feedback = root.querySelector("[data-quiz-error]");
      feedback.textContent = v.c.checkDraft;
      feedback.hidden = false;
      return;
    }
    if (essay && !evaluated) {
      record.evaluating = true;
      answers[q.id] = record;
      persist();
      paint();
      return;
    }
    const passed = data.correct(q,value,record.criteria);
    record.attempts++;
    if (v.mode === "exam") {
      record.grade = passed;
      record.submission = {...record.values};
      record.submittedCriteria = record.criteria.slice();
      answers[q.id] = record;
      if (active.selection.index < active.rows.length-1) { jump(active,active.selection.index+1); return; }
      status(v.c.saved);
    } else {
      if (passed && v.mode === "retry") {
        delete v.state.mistakes[q.id];
        delete answers[q.id];
        persist();
        paint();
        status(v.c.correct);
        return;
      }
      if (!passed) v.state.mistakes[q.id] = true;
      if (passed || record.attempts >= 2 || essay) record.grade = passed;
      answers[q.id] = record;
    }
    persist();
    paint();
  }

  function choose(active,token) {
    const {q,value} = active;
    const next = q.type === "single" ? [token] :
      value.includes(token) ? value.filter(item => item !== token) : [...value,token];
    if (q.type === "two" && next.length > 2) return;
    remember(active,next);
    if (q.type === "order") {
      paint();
      root.querySelector('[data-option="' + token + '"]')?.focus({preventScroll:true});
    } else {
      for (const option of root.querySelectorAll("[data-option]")) {
        option.setAttribute("aria-pressed",String(next.includes(option.dataset.option)));
      }
    }
  }

  function shell(title,body) {
    dialog.innerHTML = '<div class="dialog-head"><h2 id="quiz-dialog-title">' + h(title) +
      '</h2><button class="close" type="button" data-quiz="close" aria-label="' + h(view.c.close) + '">×</button></div>' + body;
    if (!dialog.open) dialog.showModal();
  }

  function close() {
    if (!dialog.open) return false;
    modal = null;
    dialog.close();
    nativeFiles.clear();
    return true;
  }

  function confirm(message, accept) {
    modal = {accept};
    shell(view.c.confirm,'<p>' + h(message) + '</p><div class="quiz-bar">' +
      btn(view.c.cancel,"close",true) + btn(view.c.confirm,"confirm") + '</div>');
  }

  function importForm(incoming = [], error = "", pending = false) {
    const {c} = view;
    modal = {incoming};
    shell(c.import,'<p class="meta">' + h(c.fileTypes) + '</p>' +
      (typeof window.AtlasAndroid?.pickQuizBanks === "function" ? btn(c.inputFiles,"pick-files",true) :
        '<label class="quiz-label">' + h(c.inputFiles) + '<input type="file" id="quiz-files" accept=".json,.csv,.tsv,.txt,.htm,.html" multiple></label>') +
      (pending || error ? '<p role="status">' + h(error || c.importing) + '</p>' : "") +
      (incoming.length ? '<h3>' + h(c.importPreview) + '</h3><ul>' + incoming.map(bank =>
        '<li>' + h((bank.locale === view.lang ? bank.name : bank.locale.toUpperCase()) + " · " +
          bank.questions.length + " " + c.questions) + '</li>').join("") + '</ul>' + btn(c.importConfirm,"save-banks") : ""));
  }

  function preview(files, hadReadError = false) {
    if (!modal || !dialog.open || !view || !files.length) return;
    const incoming = [];
    let invalid = hadReadError;
    for (const file of files) {
      try {
        if (file.error) throw new Error("file");
        incoming.push(...data.candidates(file.text,file.name,view.lang,view.c.all));
      } catch (_) { invalid = true; }
    }
    importForm(incoming,invalid ? view.c.importError : "");
  }

  window.atlasQuizFile = (token,fileId,name,part,last,error) => {
    if (!modal || modal.token !== token || !dialog.open || !view) return;
    if (fileId >= 0) {
      const entry = nativeFiles.get(fileId) || {name,text:"",error:false};
      entry.text += part;
      entry.error ||= error;
      nativeFiles.set(fileId,entry);
    }
    if (last) {
      const files = [...nativeFiles.values()];
      nativeFiles.clear();
      if (files.length) preview(files,error);
      else importForm([],error ? view.c.importError : "");
    }
  };

  function download(v) {
    const json = JSON.stringify(data.bundle(v.bank,v.lang));
    const name = "tamlyhoc-" + v.bank.id + "-" + v.lang + ".json";
    const android = window.AtlasAndroid;
    if (typeof android?.beginQuizExport === "function") {
      try {
        if (!android.beginQuizExport(name)) throw new Error("export");
        for (let i=0; i<json.length;) {
          let end = Math.min(json.length,i+32*1024);
          if (/[\uD800-\uDBFF]/.test(json[end-1])) end--;
          if (!android.appendQuizExport(json.slice(i,end))) throw new Error("export");
          i = end;
        }
        android.finishQuizExport();
      } catch (_) { status(v.c.exportError); }
    } else {
      const url = URL.createObjectURL(new Blob([json],{type:"application/json"}));
      const link = document.createElement("a");
      link.download = name;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),2000);
    }
  }

  function editForm(v,q) {
    const {c} = v;
    modal = {q};
    const value = q.type === "gap" ? q.answer.map(aliases => aliases.join(" | ")).join("\n") :
      Array.isArray(q.answer) ? q.answer.join(", ") : q.answer;
    shell(c.edit,'<p class="meta">' + h(c.editHelp) + '</p><form id="quiz-edit" class="quiz-editor">' +
      '<label class="quiz-label">' + h(q.type === "essay" ? c.model : c.key) +
      '<textarea name="answer" rows="' + (q.type === "essay" ? 6 : 3) + '" required maxlength="20000">' +
      h(value) + '</textarea></label>' + (q.type === "essay" ? '<label class="quiz-label">' + h(c.rubric) +
      '<textarea name="rubric" rows="4" maxlength="10000">' + h((q.rubric || []).join("\n")) +
      '</textarea><small>' + h(c.rubricHelp) + '</small></label>' :
      '<small>' + h(q.type === "gap" ? c.textHelp : c.letterHelp) + '</small>') +
      '<label class="quiz-label">' + h(c.explanation) + '<textarea name="explanation" rows="3" maxlength="12000">' +
      h(q.explanation) + '</textarea></label><p class="meta">' + h(c.editReset) + '</p>' +
      '<p data-edit-error role="status" hidden></p><button class="action" type="submit">' + h(c.save) + '</button></form>');
  }

  function reset(v) {
    const topic = v.state.view[v.mode]?.topic || "";
    for (const q of v.bank.questions.filter(row => !topic || row.topicId === topic)) {
      delete v.state.practice[q.id];
      delete v.state.retry[q.id];
      delete v.state.mistakes[q.id];
    }
    v.state.view[v.mode] = {topic,index:0};
    persist();
    paint();
  }

  function finish(v) {
    v.state.exam.finished = true;
    for (const [id,record] of Object.entries(v.state.exam.answers)) {
      if (record.submission) {
        record.values = record.submission;
        record.criteria = record.submittedCriteria;
      }
      if (record.grade === false) v.state.mistakes[id] = true;
    }
    persist();
    paint();
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-quiz]");
    if (!view || !button) return;
    const v = view;
    const action = button.dataset.quiz;
    if (action === "import") { importForm(); return; }
    if (action === "export") { download(v); return; }
    if (action === "all-topics") {
      v.state.view[v.mode] = {topic:"",index:0};
      persist();
      paint();
      return;
    }
    if (action === "results" || action === "review") {
      v.state.exam.reviewing = action === "review";
      if (action === "review") v.state.exam.index = 0;
      persist();
      paint();
      return;
    }
    if (action === "new-exam") { confirm(v.c.newPrompt,() => { newExam(v); paint(); }); return; }
    const active = selectQuestion(v);
    if (!active) return;
    if (action === "choose") choose(active,button.dataset.option);
    if (action === "clear") { remember(active,[]); paint(); }
    if (action === "submit") score(v,active);
    if (action === "edit") editForm(v,active.q);
    if (action === "prev" || action === "next") jump(active,active.selection.index + (action === "prev" ? -1 : 1));
    if (action === "reset") confirm(v.c.resetPrompt,() => reset(v));
    if (action === "finish") confirm(v.c.finishPrompt,() => finish(v));
  });

  function change(event) {
    const active = view && selectQuestion(view);
    const node = event.target;
    if (!active) return;
    if (node.matches("[data-question-select]")) jump(active,Number(node.value));
    if (node.matches("[data-topic-select]")) {
      active.selection.topic = node.value;
      active.selection.index = 0;
      persist();
      paint();
    }
    if (node.matches("[data-pair], [data-gap]")) {
      const next = active.value.slice();
      next[Number(node.dataset.pair ?? node.dataset.gap)] = node.value;
      remember(active,next);
    }
    if (node.matches("#quiz-draft")) remember(active,node.value);
    if (node.matches("[data-criterion]")) {
      const count = active.q.rubric?.length || 1;
      const criteria = Array.from({length:count},(_,i) => active.record.criteria[i] || "");
      criteria[Number(node.dataset.criterion)] = node.value;
      active.record.criteria = criteria;
      active.answers[active.q.id] = active.record;
      persist();
    }
  }

  root.addEventListener("change",event => {
    if (!event.target.matches("[data-gap], #quiz-draft")) change(event);
  });
  root.addEventListener("input",event => {
    if (event.target.matches("[data-gap], #quiz-draft")) change(event);
  });

  dialog.addEventListener("cancel",event => { event.preventDefault(); close(); });
  dialog.addEventListener("click",async event => {
    const control = event.target.closest("[data-quiz]");
    if (!control || !view) return;
    const action = control.dataset.quiz;
    if (action === "close") close();
    if (action === "confirm") { const accept = modal.accept; close(); accept(); }
    if (action === "pick-files") {
      importForm([], "", true);
      modal.token = [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2,"0")).join("");
      dialog.querySelector('[data-quiz="pick-files"]').disabled = true;
      window.AtlasAndroid.pickQuizBanks(modal.token);
    }
    if (action === "save-banks") {
      const {incoming} = modal;
      const previous = modal;
      const v = view;
      control.disabled = true;
      try {
        const added = await data.addBanks(incoming);
        v.banks.push(...added);
        if (view !== v || modal !== previous) return;
        close();
        if (added.length === 1 && added[0].locale === v.lang) location.hash = path(added[0]);
        else paint();
        status(v.c.saved);
      } catch (_) { if (view === v && modal === previous) importForm(incoming,v.c.saveError); }
    }
  });

  dialog.addEventListener("change",async event => {
    if (!event.target.matches("#quiz-files") || !view) return;
    const files = [...event.target.files];
    if (!files.length) return;
    importForm([], "", true);
    const pending = modal;
    const results = await Promise.all(files.map(async file => {
      try {
        if (file.size > data.maxBytes) throw new Error("size");
        return {name:file.name,text:await file.text()};
      } catch (_) { return {name:file.name,error:true}; }
    }));
    if (modal === pending) preview(results);
  });

  dialog.addEventListener("submit",async event => {
    if (!event.target.matches("#quiz-edit") || !view) return;
    event.preventDefault();
    const {q} = modal;
    const v = view;
    const form = event.target;
    const values = new FormData(form);
    const answer = data.answerValue(q.type,values.get("answer"));
    const error = form.querySelector("[data-edit-error]");
    if (!data.validKey(q,answer)) {
      error.textContent = v.c.invalid;
      error.hidden = false;
      return;
    }
    const patch = {answer,explanation:values.get("explanation").trim()};
    if (q.type === "essay") patch.rubric = values.get("rubric").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const changed = JSON.stringify(q.answer) !== JSON.stringify(answer) ||
      (patch.rubric && JSON.stringify(q.rubric || []) !== JSON.stringify(patch.rubric));
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    try {
      await data.saveEdit(v.bank,q,v.lang,patch);
      if (changed) {
        for (const answers of [v.state.practice,v.state.retry,v.state.exam?.answers]) {
          const item = answers?.[q.id];
          if (item) answers[q.id] = {values:item.values,attempts:0,criteria:[]};
        }
        persist();
      }
      if (view === v && modal?.q === q) { close(); paint(); status(v.c.saved); }
    } catch (_) {
      error.textContent = v.c.saveError;
      error.hidden = false;
      button.disabled = false;
    }
  });

  return {load, register, mount, unmount, close, parent};
})();
