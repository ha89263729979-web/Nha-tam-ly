"use strict";

const AtlasQuiz = (() => {
  const data = AtlasQuizData;
  const root = document.getElementById("screen");
  const dialog = document.getElementById("quiz-dialog");
  const stateKey = "atlas.quiz.progress.v1";
  const activeKey = "atlas.quiz.active-bank";
  const copy = {
    vi:{
      bankTitle:"Ngân hàng câu hỏi", bankNote:"Quản lý các bộ đề đã nhập và bộ có sẵn",
      activeBank:"Bộ câu hỏi đang dùng", builtin:"Bộ có sẵn", importedBanks:"Các bộ đã nhập",
      noImports:"Chưa có bộ đề đã nhập.", importAction:"Nhập câu hỏi", exportAction:"Xuất JSON",
      remove:"Xóa bộ đề", removed:"Đã xóa bộ đề.", removeHint:"Xóa bộ đề này cùng tiến độ và đáp án đã sửa?",
      removeBilingual:"Xóa cả bản Việt và Nga của bộ đề này cùng tiến độ và đáp án đã sửa?",
      bilingual:"Bộ song ngữ VI/RU", linkTranslation:"Ghép bản dịch", translationSource:"Bộ đề dùng làm bản dịch",
      translationHint:"Chọn bản dịch đã nhập cho bộ đang dùng. Tiến độ của bộ đang dùng sẽ được sử dụng ở cả hai ngôn ngữ.",
      translationMismatch:"Hai bản cần tương ứng về thứ tự câu, cấu trúc chủ đề, dạng câu, số phương án và khóa đáp án chữ cái.",
      translationDuplicate:"Mã bộ này đã có một bản cùng ngôn ngữ. Dùng mã khác nếu muốn nhập một bộ riêng.",
      translationLinked:"Đã ghép bản dịch. Bấm VI/RU để đổi ngôn ngữ.",
      paste:"Dán bảng Excel hoặc dữ liệu JSON", pasteHint:"Dán nội dung bảng vào đây…", checkImport:"Kiểm tra dữ liệu",
      chooseQuestion:"Chọn câu hỏi", chooseShort:"Chọn câu", inTopic:"Các câu trong chủ đề", inExam:"Các câu trong đề",
      current:"Đang làm", savedAnswer:"Đã lưu câu trả lời", numbered:"Câu", continue:"Tiếp tục câu",
      modesTitle:"Cách làm bài", formatCount:"dạng bài", resetTopic:"Đặt lại câu trả lời theo chủ đề",
      editModel:"Sửa câu trả lời mẫu", correctFirst:"Đúng ở lượt đầu", correctSecond:"Đúng ở lượt hai",
      title:"Trắc nghiệm", choose:"Chọn môn", questions:"câu hỏi", topics:"chủ đề", completed:"Đã hoàn thành",
      practice:"Luyện tập", exam:"Thi thử", retry:"Ôn câu sai", all:"Tất cả chủ đề", topic:"Chủ đề",
      practiceNote:"Chọn chủ đề và luyện từng câu", examNote:"Làm đề và xem kết quả", retryNote:"Luyện lại các câu đã trả lời sai",
      imported:"Bộ đề đã nhập", importedRu:"Bộ đề có nội dung tiếng Nga",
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
      bankTitle:"Банк вопросов", bankNote:"Управление встроенными и импортированными банками",
      activeBank:"Текущий банк вопросов", builtin:"Встроенный банк", importedBanks:"Импортированные банки",
      noImports:"Импортированных банков пока нет.", importAction:"Импорт вопросов", exportAction:"Экспорт JSON",
      remove:"Удалить банк", removed:"Банк удалён.", removeHint:"Удалить банк, его прогресс и изменения ответов?",
      removeBilingual:"Удалить русскую и вьетнамскую версии банка вместе с прогрессом и изменениями ответов?",
      bilingual:"Двуязычный банк VI/RU", linkTranslation:"Связать перевод", translationSource:"Банк с переводом",
      translationHint:"Выберите ранее импортированный перевод текущего банка. Прогресс текущего банка будет доступен на обоих языках.",
      translationMismatch:"В версиях должны совпадать порядок вопросов, структура тем, форматы, число вариантов и буквенные ключи.",
      translationDuplicate:"У банка с этим кодом уже есть версия на этом языке. Для отдельного банка укажите другой код.",
      translationLinked:"Перевод связан. Для смены языка нажмите VI/RU.",
      paste:"Вставьте таблицу Excel или данные JSON", pasteHint:"Вставьте данные сюда…", checkImport:"Проверить данные",
      chooseQuestion:"Выбор вопроса", chooseShort:"К вопросам", inTopic:"Вопросы темы", inExam:"Вопросы экзамена",
      current:"Текущий", savedAnswer:"Ответ сохранён", numbered:"Вопрос", continue:"Продолжить с вопроса",
      modesTitle:"Режимы работы", formatCount:"типов заданий", resetTopic:"Сбросить ответы по теме",
      editModel:"Редактировать образец ответа", correctFirst:"Верно с первой попытки", correctSecond:"Верно со второй попытки",
      title:"Тесты", choose:"Выберите предмет", questions:"вопросов", topics:"тем", completed:"Выполнено",
      practice:"Тренировка", exam:"Пробный экзамен", retry:"Работа над ошибками", all:"Все темы", topic:"Тема",
      practiceNote:"Выберите тему и отвечайте на вопросы", examNote:"Решите вариант и посмотрите результат", retryNote:"Повторите вопросы, в которых были ошибки",
      imported:"Импортированный банк", importedRu:"Банк доступен на русском языке",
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
  let activeBankId = "";
  try { activeBankId = localStorage.getItem(activeKey) || ""; } catch (_) { /* use initial choice */ }
  let view = null;
  let modal = null;
  let onPage;
  let noticeTimer;
  const nativeFiles = new Map();

  const h = value => escapeHtml(value ?? "");
  const path = (bank,mode) => "#/quiz" + (bank ? "/" + bank.id : "") + (mode ? "/" + mode : "");
  const bankPath = bank => "#/quiz/bank" + (bank ? "/" + bank.id : "");
  const chooserPath = (bank,mode) => path(bank,mode) + "/questions";
  const accessibleBank = (bank,lang) => !!bank && (!bank.imported || bank.locale === lang);
  const icon = name => AtlasStudy.icon(name);
  const btn = (label,action,secondary = false,extra = "") => '<button type="button" class="action' +
    (secondary ? ' secondary' : '') + '" data-quiz="' + action + '" ' + extra + '>' + h(label) + '</button>';
  const opt = (key,label,selected) => '<option value="' + h(key) + '"' +
    (selected ? " selected" : "") + '>' + h(label) + '</option>';

  function parent(parts) {
    if (parts[0] === "bank") return "#/quiz";
    if (parts[2] === "questions") return path({id:parts[0]},parts[1]);
    return parts.length ? "#/quiz" + (parts[1] ? "/" + parts[0] : "") : "#/home";
  }

  function rememberBank(bank) {
    if (!bank || activeBankId === bank.id) return;
    activeBankId = bank.id;
    try { localStorage.setItem(activeKey,activeBankId); } catch (_) { /* usable for this session */ }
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

  function bankSummary(bank,c) {
    const count = data.byTopic(bank.questions).size + " " + c.topics + " · " + bank.questions.length + " " + c.questions;
    return bank.bilingual ? c.bilingual + " · " + count : count;
  }

  function progressBar(v,rows,answers) {
    const total = rows.filter(q => answers[q.id]?.grade !== undefined).length;
    return '<div class="quiz-meter"><div><span>' + h(v.c.completed) + '</span><strong>' +
      total + " / " + rows.length + '</strong></div><progress aria-label="' + h(v.c.completed) +
      '" value="' + total + '" max="' + rows.length + '"></progress></div>';
  }

  function menu(v) {
    const {c,bank,lang,state,banks} = v;
    const bankRow = AtlasStudy.linkRow(bankPath(bank),c.bankTitle,c.bankNote,"folder");
    if (!bank) {
      return backLink("#/home",AtlasStudy.copy[lang].home) + AtlasStudy.heading(c.choose) +
        '<div class="study-list">' + banks.filter(b => accessibleBank(b,lang)).map(b =>
          AtlasStudy.linkRow(path(b),b.name,bankSummary(b,c),"quiz")).join("") +
        '</div><div class="quiz-manage-link">' + bankRow + '</div>';
    }
    const back = backLink("#/quiz",c.choose) + AtlasStudy.heading(c.title);
    if (!v.available) return back + '<p class="empty">' + h(bank.locale === "ru" ? c.importedRu : c.importedVi) + '</p>';
    const kinds = new Set(bank.questions.map(q => q.type)).size;
    return back + '<div class="quiz-hero"><span>' + h(c.activeBank) + '</span><h2>' + h(bank.name) +
      '</h2><p>' + h(bankSummary(bank,c) + " · " + kinds + " " + c.formatCount) + '</p></div>' +
      progressBar(v,bank.questions,state.practice) + '<h2 class="quiz-subheading">' + h(c.modesTitle) + '</h2><div class="study-list">' +
      data.modes.map((mode,i) => AtlasStudy.linkRow(mode === "practice" ? chooserPath(bank,mode) : path(bank,mode),c[mode],
        c[mode+"Note"] + (mode === "retry" ? " · " + Object.keys(state.mistakes).length : ""),
        ["pen","exam","check"][i],mode === "practice" ? "quiz-mode-primary" : "")).join("") +
      '</div><div class="quiz-manage-link">' + bankRow + '</div>';
  }

  function bankPage(v) {
    const {c,bank,lang,banks} = v;
    const visible = banks.filter(b => accessibleBank(b,lang));
    const imports = visible.filter(b => b.imported);
    const canLink = bank?.imported && !bank.bilingual && banks.some(entry => entry.imported && entry.locale !== lang);
    const rows = imports.map(entry =>
      '<li class="quiz-bank-entry"><div class="study-glyph">' + icon("folder") +
      '</div><div class="study-row-copy"><a href="' + path(entry) + '"><strong>' + h(entry.name) +
      '</strong></a><small>' + h(bankSummary(entry,c)) + '</small></div>' +
      '<button class="personal-icon quiz-delete" type="button" data-quiz="remove-bank" data-bank="' + entry.id +
      '" aria-label="' + h(c.remove + " · " + entry.name) + '" title="' + h(c.remove) + '">' + icon("trash") + '</button></li>').join("");
    const kind = !bank || bank.bilingual ? "" : (bank.imported ? c.imported : c.builtin) + " · ";
    const selectedBank = bank ? '<span class="quiz-select-value" aria-hidden="true"><span class="study-glyph">' + icon("book") +
      '</span><span><strong>' + h(bank.name) + '</strong><small>' +
      h(kind + bankSummary(bank,c)) + '</small></span>' +
      '<span class="chevron"></span></span>' : '';
    return backLink("#/quiz",c.title) + AtlasStudy.heading(c.bankTitle) +
      '<label class="quiz-label quiz-bank-select">' + h(c.activeBank) +
      '<span class="quiz-select">' + selectedBank + '<select aria-label="' + h(c.activeBank) + '" data-bank-select>' +
      visible.map(entry => opt(entry.id,entry.name,entry.id === bank?.id)).join("") + '</select></span></label>' +
      '<div class="quiz-bar quiz-bank-actions">' + btn(c.importAction,"import") +
      (bank ? btn(c.exportAction,"export",true) : "") +
      (canLink ? btn(c.linkTranslation,"link-translation",true) : "") + '</div>' +
      '<h2 class="quiz-subheading">' + h(c.importedBanks) + '</h2>' +
      (rows ? '<ul class="quiz-bank-list">' + rows + '</ul>' : '<p class="empty">' + h(c.noImports) + '</p>');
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

  function topicFilter(v) {
    if (v.mode === "exam") return "";
    const {bank,c,mode,state} = v;
    const topic = state.view[mode]?.topic || "";
    const allowed = mode === "retry" ? bank.questions.filter(q => state.mistakes[q.id]) : bank.questions;
    const topics = data.byTopic(allowed);
    const title = topics.get(topic)?.[0].topic || c.all;
    return '<label class="quiz-label quiz-topic-filter">' + h(c.topic) + '<span class="quiz-select">' +
      '<span class="quiz-select-value" aria-hidden="true"><strong>' + h(title) + '</strong><span class="chevron"></span></span>' +
      '<select aria-label="' + h(c.topic) + '" data-topic-select>' + opt("",c.all,!topic) +
      [...topics].map(([id,entries]) => opt(id,entries[0].topic,topic === id)).join("") + '</select></span></label>';
  }

  function questionPicker(v) {
    const {c,bank,mode,state} = v;
    const active = selectQuestion(v);
    const caption = backLink(path(bank,mode),c[mode] + " · " + bank.name) + AtlasStudy.heading(c.chooseQuestion);
    if (!active) return caption + topicFilter(v) + '<p class="empty">' + h(c.noMistakes) + '</p>';
    const {rows,answers,selection} = active;
    const blindExam = mode === "exam" && !state.exam.finished;
    const labels = {current:c.current, good:c.correct, bad:c.wrong, done:c.savedAnswer, idle:c.unanswered};
    const keys = blindExam ? ["current","done","idle"] : ["current","good","bad","idle"];
    return caption + topicFilter(v) + progressBar(v,rows,answers) +
      '<section class="quiz-grid-panel"><h2>' + h(mode === "exam" ? c.inExam : c.inTopic) + '</h2>' +
      '<div class="quiz-question-grid">' + rows.map((row,i) => {
        const grade = answers[row.id]?.grade;
        const state = grade === undefined ? "idle" : blindExam ? "done" : grade ? "good" : "bad";
        const selected = selection.index === i;
        const status = selected ? "current" : state;
        const mark = blindExam ? state === "done" : grade !== undefined;
        return '<button type="button" class="quiz-grid-number quiz-grid-' + status + '" data-quiz="grid" data-index="' + i +
          '" aria-pressed="' + selected + '" aria-label="' + h(c.numbered + " " + (i+1) + " · " +
            (selected ? labels.current + " · " : "") + labels[state]) + '">' + (i+1) +
          (mark ? '<span aria-hidden="true">' + (grade === false && !blindExam ? "×" : "✓") + '</span>' : "") + '</button>';
      }).join("") + '</div><ul class="quiz-grid-key">' + keys.map(key =>
        '<li><span class="quiz-grid-' + key + '"></span>' + h(labels[key]) + '</li>').join("") + '</ul></section>' +
      '<div class="quiz-chooser-actions"><a class="action" href="' + path(bank,mode) + '">' + icon("arrow") +
      h(c.continue + " " + (selection.index+1)) + '</a>' +
      (mode === "exam" ? "" : btn(c.resetTopic,"reset",true)) + '</div>';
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
    const lead = backLink(path(bank),c[mode] + " · " + bank.name);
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
    const topic = '<p class="quiz-topic"><strong>' + h(c.topic) + '</strong> · ' + h(q.topic) + '</p>';
    const correctLabel = !exam && q.type !== "essay" ? record.attempts === 1 ? c.correctFirst : c.correctSecond : c.correct;
    return lead + (exam?.finished ? '<div class="quiz-bar">' + btn(c.results,"results",true) + '</div>' : "") +
      '<header class="quiz-question-heading"><h1>' + h(c.numbered) + " " + (selection.index+1) + ' / ' + rows.length +
      '</h1><a class="action secondary" href="' + chooserPath(bank,mode) + '">' + h(c.chooseShort) + '</a></header>' +
      topic + progressBar(v,rows,active.answers) +
      '<article class="quiz-card"><div class="quiz-context"><span class="quiz-kind">' + h(c.kind[q.type]) +
      '</span>' + btn(c.edit,"edit",true) + '</div>' +
      (q.group ? '<p class="meta">' + h(q.group) + '</p>' : '') + '<h2>' + h(q.question) + '</h2><p class="quiz-guide">' +
      h(q.instruction || c.instructions[q.type]) + '</p>' + prompt(q,value,locked,c) +
      (scored || (!exam && record.attempts) ? '<p class="quiz-feedback ' + (record.grade ? 'good' : 'bad') + '" role="status">' +
        h(scored ? record.grade ? correctLabel : c.wrong : c.tryAgain) + '</p>' : '') +
      (showSolution ? solution(q,c) : '') + (rubric ? evaluation(q,record,c,locked) : '') +
      (q.reading && showSolution ? '<p class="meta">' + h(q.reading) + '</p>' : '') +
      '<p class="quiz-error" data-quiz-error role="status" hidden></p><div class="quiz-bar">' +
      (locked ? "" : btn(submission,"submit")) + '</div></article>' +
      '<div class="quiz-bar quiz-pager">' + btn(c.prev,"prev",true,selection.index === 0 ? "disabled" : "") +
      btn(c.next,"next",!locked,selection.index === rows.length-1 ? "disabled" : "") +
      (exam && !exam.finished ? btn(c.finish,"finish") + btn(c.newExam,"new-exam",true) : "") + '</div>';
  }

  function paint() {
    if (!view) return;
    root.innerHTML = view.manage ? bankPage(view) : view.mode && view.available ?
      (view.picker ? questionPicker(view) : exercise(view)) : menu(view);
    onPage?.(view.bank,view.manage);
  }

  async function load(parts,lang) {
    const banks = await data.catalogue(lang);
    const manage = parts[0] === "bank";
    let bank = banks.find(entry => entry.id === (manage ? parts[1] || activeBankId : parts[0]));
    if (manage && !accessibleBank(bank,lang)) bank = banks.find(entry => accessibleBank(entry,lang));
    const mode = !manage && data.modes.includes(parts[1]) ? parts[1] : "";
    const available = accessibleBank(bank,lang);
    return {banks,bank,mode,manage,picker:parts[2] === "questions",available,lang,c:copy[lang],
      state:bank && progress(bank.id)};
  }

  function register(index,banks,lang) {
    const imported = new Set(banks.filter(bank => bank.imported).map(bank => path(bank)));
    for (const key of index.pages.keys()) {
      if (key.startsWith("#/quiz/import-") && !imported.has(key)) index.pages.delete(key);
    }
    index.pages.set(bankPath(),{path:bankPath(),title:copy[lang].bankTitle,category:"quiz",mentions:[]});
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
    if (!v.manage && v.available) rememberBank(v.bank);
    if (v.mode === "exam" && v.available && !v.state.exam) newExam(v);
    if (v.picker && v.mode === "practice" && v.available && !v.state.view.practice) {
      v.state.view.practice = {topic:v.bank.questions[0].topicId,index:0};
      persist();
    }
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
    if (view.picker) root.querySelector('[data-index="' + index + '"]')?.focus({preventScroll:true});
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

  function translationForm(v) {
    const {bank,banks,c} = v;
    const matches = banks.filter(other => other.imported && data.compatibleTranslations(bank,other));
    modal = {};
    shell(c.linkTranslation,'<p class="meta">' + h(c.translationHint) + '</p>' + (matches.length ?
      '<form id="quiz-translation" class="quiz-editor"><label class="quiz-label">' + h(c.translationSource) +
      '<select name="source">' + matches.map(entry => opt(entry.id,entry.name,false)).join("") +
      '</select></label><p data-edit-error role="status" hidden></p><div class="quiz-bar">' +
      btn(c.cancel,"close",true) + '<button type="submit" class="action">' + h(c.linkTranslation) + '</button></div></form>' :
      '<p class="quiz-error" role="status">' + h(c.translationMismatch) + '</p>'));
  }

  function showBank(v, bank) {
    rememberBank(bank);
    if (location.hash !== bankPath(bank)) {
      location.replace(bankPath(bank));
      return;
    }
    v.bank = bank;
    v.available = true;
    paint();
  }

  function importForm(form = {files:[], draft:"", incoming:[]}) {
    const {c,lang} = view;
    modal = form;
    const native = typeof window.AtlasAndroid?.pickQuizBanks === "function";
    const count = form.incoming.reduce((sum, bank) => sum + bank.questions.length, 0);
    shell(c.importAction,'<div class="quiz-import-sheet">' +
      (native ? btn(c.inputFiles,"pick-files",true,form.pending ? "disabled" : "") :
        '<label class="quiz-label quiz-file-picker">' + h(c.inputFiles) +
          '<input type="file" id="quiz-files" accept=".json,.csv,.tsv,.txt,.htm,.html" multiple></label>') +
      '<p class="meta">' + h(c.fileTypes) + '</p><label class="quiz-label">' + h(c.paste) +
      '<textarea id="quiz-paste" rows="4" placeholder="' + h(c.pasteHint) + '">' + h(form.draft) + '</textarea></label>' +
      (form.files.length ? '<ul class="quiz-import-files">' + form.files.map(file =>
        '<li>' + icon("file") + h(file.name) + '</li>').join("") + '</ul>' : '') +
      '<div data-import-preview>' +
      (form.error || form.pending ? '<p role="status">' + h(form.error || c.importing) + '</p>' : "") +
      (count ? '<div class="quiz-import-summary"><strong>' + h(c.importPreview) + " · " + count + " " + h(c.questions) +
        '</strong><ul>' + form.incoming.map(bank =>
        '<li>' + h(bank.locale === lang ? bank.name : bank.locale.toUpperCase()) + '</li>').join("") + '</ul></div>' : "") +
      '</div><div class="quiz-bar">' + btn(c.checkImport,"check-import",true,form.pending ? "disabled" : "") +
      btn(c.importConfirm,"save-banks",false,count ? "" : "disabled") + '</div></div>');
  }

  function preview(form, hadReadError = false) {
    const {lang,c} = view;
    const files = form.draft.trim() ? [...form.files,{name:"",text:form.draft}] : form.files;
    const incoming = [];
    let invalid = hadReadError || !files.length;
    for (const file of files) {
      try {
        if (file.error) throw new Error("file");
        incoming.push(...data.candidates(file.text,file.name,lang,c.all));
      } catch (_) { invalid = true; }
    }
    form.pending = false;
    form.incoming = incoming;
    form.error = invalid ? c.importError : "";
    importForm(form);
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
      delete modal.token;
      if (files.length) {
        modal.files = files;
        preview(modal,error);
      } else {
        modal.pending = false;
        modal.error = error ? view.c.importError : "";
        importForm(modal);
      }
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
    shell(q.type === "essay" ? c.editModel : c.edit,'<p class="meta">' + h(c.editHelp) + '</p><form id="quiz-edit" class="quiz-editor">' +
      '<label class="quiz-label">' + h(q.type === "essay" ? c.model : c.key) +
      '<textarea name="answer" rows="' + (q.type === "essay" ? 6 : 3) + '" required maxlength="20000">' +
      h(value) + '</textarea></label>' + (q.type === "essay" ? '<label class="quiz-label">' + h(c.rubric) +
      '<textarea name="rubric" rows="4" maxlength="10000">' + h((q.rubric || []).join("\n")) +
      '</textarea><small>' + h(c.rubricHelp) + '</small></label>' :
      '<small>' + h(q.type === "gap" ? c.textHelp : c.letterHelp) + '</small>') +
      '<label class="quiz-label">' + h(c.explanation) + '<textarea name="explanation" rows="3" maxlength="12000">' +
      h(q.explanation) + '</textarea></label><p class="meta">' + h(c.editReset) + '</p>' +
      '<p data-edit-error role="status" hidden></p><div class="quiz-bar">' + btn(c.cancel,"close",true) +
      '<button class="action" type="submit">' + h(c.save) + '</button></div></form>');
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

  async function remove(v,bank) {
    try {
      await data.removeBank(bank.id);
      delete saved[bank.id];
      persist();
      v.banks = v.banks.filter(entry => entry.id !== bank.id);
      if (view !== v) return;
      if (v.bank?.id === bank.id) {
        v.bank = v.banks.find(entry => accessibleBank(entry,v.lang));
        rememberBank(v.bank);
        location.replace(bankPath(v.bank));
      } else paint();
      status(v.c.removed);
    } catch (_) { status(v.c.saveError); }
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-quiz]");
    if (!view || !button) return;
    const v = view;
    const action = button.dataset.quiz;
    if (v.manage) {
      if (action === "import") importForm();
      if (action === "export" && v.available) download(v);
      if (action === "link-translation" && v.bank?.imported) translationForm(v);
      if (action === "remove-bank") {
        const bank = v.banks.find(entry => entry.imported && entry.id === button.dataset.bank);
        if (bank) confirm(bank.name + " · " + (bank.bilingual ? v.c.removeBilingual : v.c.removeHint),() => remove(v,bank));
      }
      return;
    }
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
    if (action === "grid") jump(active,Number(button.dataset.index));
    if (action === "choose") choose(active,button.dataset.option);
    if (action === "clear") { remember(active,[]); paint(); }
    if (action === "submit") score(v,active);
    if (action === "edit") editForm(v,active.q);
    if (action === "prev" || action === "next") jump(active,active.selection.index + (action === "prev" ? -1 : 1));
    if (action === "reset") confirm(v.c.resetPrompt,() => reset(v));
    if (action === "finish") confirm(v.c.finishPrompt,() => finish(v));
  });

  function change(event) {
    const node = event.target;
    if (!view) return;
    if (node.matches("[data-bank-select]")) {
      const bank = view.banks.find(entry => entry.id === node.value);
      if (accessibleBank(bank,view.lang)) {
        rememberBank(bank);
        location.replace(bankPath(bank));
      }
      return;
    }
    if (node.matches("[data-topic-select]")) {
      view.state.view[view.mode] = {topic:node.value,index:0};
      persist();
      paint();
      root.querySelector("[data-topic-select]")?.focus({preventScroll:true});
      return;
    }
    const active = selectQuestion(view);
    if (!active) return;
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
      modal.token = [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2,"0")).join("");
      modal.pending = true;
      modal.error = "";
      modal.incoming = [];
      importForm(modal);
      window.AtlasAndroid.pickQuizBanks(modal.token);
    }
    if (action === "check-import") preview(modal);
    if (action === "save-banks") {
      const {incoming} = modal;
      const previous = modal;
      const v = view;
      control.disabled = true;
      try {
        const ids = await data.addBanks(incoming);
        v.banks = await data.catalogue(v.lang);
        if (view !== v || modal !== previous) return;
        close();
        const active = v.banks.find(bank => ids.has(bank.id) && accessibleBank(bank,v.lang));
        if (active) showBank(v,active);
        else paint();
        status(v.c.saved);
      } catch (error) {
        if (view !== v || modal !== previous) return;
        const message = error.message === "translation mismatch" ? v.c.translationMismatch :
          error.message === "duplicate translation" ? v.c.translationDuplicate : v.c.saveError;
        importForm({...modal,error:message});
      }
    }
  });

  dialog.addEventListener("change",async event => {
    if (!event.target.matches("#quiz-files") || !view) return;
    const files = [...event.target.files];
    if (!files.length) return;
    const pending = modal;
    pending.pending = true;
    pending.incoming = [];
    pending.error = "";
    importForm(pending);
    const results = await Promise.all(files.map(async file => {
      try {
        if (file.size > data.maxBytes) throw new Error("size");
        return {name:file.name,text:await file.text()};
      } catch (_) { return {name:file.name,error:true}; }
    }));
    if (modal === pending) {
      pending.files = results;
      preview(pending);
    }
  });

  dialog.addEventListener("input",event => {
    if (event.target.id !== "quiz-paste" || !modal) return;
    modal.draft = event.target.value;
    modal.incoming = [];
    if (!modal.pending) dialog.querySelector("[data-import-preview]").replaceChildren();
    dialog.querySelector('[data-quiz="save-banks"]').disabled = true;
  });

  dialog.addEventListener("submit",async event => {
    if (!event.target.matches("#quiz-translation") || !view) return;
    event.preventDefault();
    const v = view;
    const form = event.target;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      await data.attachTranslation(v.bank.id,new FormData(form).get("source"));
      v.banks = await data.catalogue(v.lang);
      if (view !== v || !form.isConnected || !dialog.open) return;
      close();
      showBank(v,v.banks.find(bank => bank.id === v.bank.id));
      status(v.c.translationLinked);
    } catch (error) {
      const feedback = form.querySelector("[data-edit-error]");
      feedback.textContent = error.message === "translation mismatch" ? v.c.translationMismatch : v.c.saveError;
      feedback.hidden = false;
      submit.disabled = false;
    }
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
