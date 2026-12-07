"use strict";

const AtlasQuizData = (() => {
  const modes = ["practice", "exam", "retry"];
  const kinds = ["single", "two", "multi", "match", "order", "gap", "essay"];
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const blanks = /_{2,}|\{\{\s*\}\}/g;
  const maxBytes = 8 * 1024 * 1024;
  const packs = new Map();
  const banks = new Map();
  const edits = new Map();
  let db;
  let opening;
  let bankWrites = Promise.resolve();

  function open() {
    if (!opening) opening = new Promise((resolve, reject) => {
      const request = indexedDB.open("atlas-quiz", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("banks", {keyPath:"id"});
        request.result.createObjectStore("edits", {keyPath:"id"});
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).then(async handle => {
      const load = store => new Promise((resolve, reject) => {
        const request = handle.transaction(store).objectStore(store).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const [savedBanks,savedEdits] = await Promise.all([load("banks"),load("edits")]);
      for (const bank of savedBanks) banks.set(bank.id, bank);
      for (const edit of savedEdits) edits.set(edit.id, edit);
      db = handle;
    }).catch(error => {
      opening = null;
      throw error;
    });
    return opening;
  }

  function store(name, entries) {
    return new Promise((resolve,reject) => {
      const tx = db.transaction(name,"readwrite");
      for (const entry of entries) tx.objectStore(name).put(entry);
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
  }

  function pack(lang) {
    if (!packs.has(lang)) {
      packs.set(lang, fetch("data/quiz-" + lang + ".json").then(async response => {
        if (!response.ok) throw new Error("quiz data");
        const data = await response.json();
        if (data.version !== 1 || data.locale !== lang) throw new Error("quiz schema");
        return data.subjects;
      }).catch(error => {
        packs.delete(lang);
        throw error;
      }));
    }
    return packs.get(lang);
  }

  async function catalogue(lang) {
    const [bundled] = await Promise.all([pack(lang), open()]);
    const imported = Array.from(banks.values(), stored => {
      const {translation, ...bank} = stored;
      const edition = translation?.locale === lang ? translation : bank;
      return {...bank, name:edition.name, locale:edition.locale, questions:edition.questions, bilingual:!!translation};
    });
    return [...bundled, ...imported];
  }

  function question(bank, q, lang) {
    const edit = edits.get(bank.id + "/" + q.id);
    return edit ? {...q, ...edit.shared, ...edit[lang]} : q;
  }

  async function saveEdit(bank, q, lang, patch) {
    const id = bank.id + "/" + q.id;
    const edit = {...edits.get(id), id};
    if (q.type !== "gap" && q.type !== "essay") {
      edit.shared = {answer:patch.answer};
      delete patch.answer;
    }
    edit[lang] = {...edit[lang], ...patch};
    await store("edits", [edit]);
    edits.set(id, edit);
  }

  function validKey(q, key) {
    if (q.type === "essay") return typeof key === "string" && !!key.trim();
    if (q.type === "gap") return Array.isArray(key) && key.length === (q.question.match(blanks)?.length || 0) &&
      key.length > 0 && key.every(aliases => Array.isArray(aliases) && aliases.length &&
        aliases.every(value => typeof value === "string" && value.trim()));
    const allowed = letters.slice(0, q.options.length);
    const set = typeof key === "string" ? [key] : key;
    if (!Array.isArray(set) || !set.length || new Set(set).size !== set.length ||
        !set.every(value => typeof value === "string" && value.length === 1 && allowed.includes(value))) return false;
    switch (q.type) {
      case "single": return typeof key === "string";
      case "two": return Array.isArray(key) && key.length === 2;
      case "multi": return Array.isArray(key);
      case "match": return set.length === q.left.length;
      case "order": return set.length === q.options.length;
      default: return false;
    }
  }

  const normal = text => String(text).normalize("NFC").toLocaleLowerCase().replace(/ё/g,"е")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();

  function correct(q, value, criteria = []) {
    if (q.type === "essay") return criteria.length === (q.rubric?.length || 1) && criteria.every(item => item === "yes");
    if (q.type === "gap") {
      const answers = q.answer.map(aliases => aliases.map(normal));
      const draft = value.map(normal);
      if (!q.unordered) return draft.every((text,i) => answers[i].includes(text));
      const matches = answers.map(() => -1);
      function assign(index,seen) {
        for (let i=0; i<answers.length; i++) {
          if (seen.has(i) || !answers[i].includes(draft[index])) continue;
          seen.add(i);
          if (matches[i] === -1 || assign(matches[i],seen)) {
            matches[i] = index;
            return true;
          }
        }
        return false;
      }
      return draft.every((_,i) => assign(i,new Set()));
    }
    if (q.type === "single") return value[0] === q.answer;
    const comparable = keys => (["two","multi"].includes(q.type) ? keys.slice().sort() : keys).join("");
    return comparable(value) === comparable(q.answer);
  }

  function ready(q, value) {
    if (q.type === "essay") return typeof value === "string" && !!value.trim();
    if (!Array.isArray(value) || !value.length || value.some(item => !item?.trim())) return false;
    if (q.type === "gap") return value.length === q.answer.length;
    return validKey(q,q.type === "single" ? value[0] : value);
  }

  function shuffled(items) {
    const result = items.slice();
    for (let i=result.length-1; i>0; --i) {
      const j = Math.floor(Math.random() * (i+1));
      [result[i],result[j]] = [result[j],result[i]];
    }
    return result;
  }

  function byTopic(questions) {
    const groups = new Map();
    for (const q of questions) {
      if (!groups.has(q.topicId)) groups.set(q.topicId, []);
      groups.get(q.topicId).push(q);
    }
    return groups;
  }

  function balancedPersonality(questions) {
    const topics = [...byTopic(questions).values()];
    if (topics.length !== 10 || topics.some(rows => rows.length < 2)) return null;
    const pairs = topics.map(rows => {
      const samples = new Map();
      for (const q of shuffled(rows)) {
        const values = samples.get(q.type) || [];
        if (values.length < 2) values.push(q);
        samples.set(q.type,values);
      }
      const types = [...samples.keys()];
      return shuffled(types.flatMap((first,i) => types.slice(i).flatMap(second => {
        const a = samples.get(first)[0];
        const b = samples.get(second)[first === second ? 1 : 0];
        return b ? [[a,b]] : [];
      })));
    }).sort((a,b) => a.length-b.length);
    const limits = Object.fromEntries(kinds.map(kind => [kind,kind === "essay" ? 2 : 3]));
    const rejected = new Set();

    function find(i) {
      if (i === pairs.length) return [];
      const signature = i + ":" + kinds.map(kind => limits[kind]).join("");
      if (rejected.has(signature)) return null;
      for (const pair of pairs[i]) {
        for (const q of pair) limits[q.type]--;
        const remaining = pair.every(q => limits[q.type] >= 0) && find(i+1);
        for (const q of pair) limits[q.type]++;
        if (remaining) return [...pair,...remaining];
      }
      rejected.add(signature);
      return null;
    }
    return find(0);
  }

  function exam(questions, previous, personality) {
    const known = new Set(previous);
    const fresh = questions.filter(q => !known.has(q.id));
    if (personality) {
      const sample = balancedPersonality(fresh) || balancedPersonality(questions);
      if (sample) return shuffled(sample).map(q => q.id);
    }
    const limit = Math.min(20,questions.length);
    const picked = [];
    for (const pool of [fresh,questions.filter(q => known.has(q.id))]) {
      const groups = shuffled([...byTopic(pool).values()]).map(shuffled);
      while (picked.length < limit && groups.some(group => group.length)) {
        for (const group of groups) if (group.length && picked.length < limit) picked.push(group.pop().id);
      }
    }
    return shuffled(picked);
  }

  const text = value => typeof value === "string" ? value.trim() : "";
  const array = value => Array.isArray(value) ? value.map(text) : text(value).split("|").map(text).filter(Boolean);

  function answerValue(type, value) {
    if (type === "gap") return (Array.isArray(value) ? value : text(value).split(/\r?\n/)).map(array);
    if (type === "essay") return text(value);
    if (type === "single") return text(value).toUpperCase();
    return Array.isArray(value) ? value.map(token => text(token).toUpperCase()) : text(value).toUpperCase().match(/[A-Z]/g) || [];
  }

  function normalizeQuestion(raw, fallbackTopic, lang) {
    if (!raw || typeof raw !== "object") throw new Error("question");
    const binary = raw.type === "true_false";
    const type = binary ? "single" : text(raw.type);
    const q = {type, question:text(raw.question), topic:text(raw.topic) || fallbackTopic};
    if (!kinds.includes(type) || !q.question) throw new Error("question");
    if (["single","two","multi","order","match"].includes(type)) {
      q.options = array(raw.options);
      if (binary && !q.options.length) q.options = lang === "ru" ? ["Верно","Неверно"] : ["Đúng","Sai"];
      if (q.options.length < 2 || q.options.length > letters.length || q.options.some(option => !option)) throw new Error("options");
    }
    if (type === "match") {
      q.left = array(raw.left);
      if (!q.left.length || q.left.length > q.options.length || q.left.some(item => !item)) throw new Error("match");
    }
    if (type === "essay") q.rubric = array(raw.rubric).filter(Boolean);
    if (type === "gap" && raw.unordered === true) q.unordered = true;
    q.answer = answerValue(type,raw.answer);
    if (binary && /^(true|false)$/i.test(String(raw.answer))) q.answer = String(raw.answer).toLowerCase() === "true" ? "A" : "B";
    if (!validKey(q,q.answer)) throw new Error("key");
    for (const k of ["group","reading","instruction","explanation","answerText","typeName"]) {
      if (text(raw[k])) q[k] = text(raw[k]);
    }
    return q;
  }

  function table(source, delimiter) {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;
    for (let i=0; i<=source.length; i++) {
      const char = source[i];
      if (char === '"' && (quoted || value === "")) {
        if (quoted && source[i+1] === '"') { value += '"'; i++; }
        else quoted = !quoted;
      } else if (!quoted && (char === delimiter || char === "\n" || char === undefined)) {
        row.push(value.trim());
        value = "";
        if (char !== delimiter) {
          if (row.some(Boolean)) rows.push(row);
          row = [];
        }
      } else if (char !== undefined) value += char;
    }
    if (quoted) throw new Error("table");
    const columns = rows.shift()?.map(value => value.toLowerCase()) || [];
    if (!["subject","type","question","answer"].every(key => columns.includes(key))) throw new Error("header");
    const subjects = new Map();
    for (const values of rows) {
      if (values.length !== columns.length) throw new Error("row");
      const q = Object.fromEntries(columns.map((key,i) => [key,values[i]]));
      if (!subjects.has(q.subject)) subjects.set(q.subject, []);
      subjects.get(q.subject).push(q);
    }
    return {version:1,subjects:[...subjects].map(([name,questions]) => ({name,questions}))};
  }

  function candidates(source, name, liveLang, fallbackTopic) {
    if (source.length > maxBytes || new TextEncoder().encode(source).length > maxBytes) throw new Error("size");
    source = source.replace(/^\uFEFF/, "").trim();
    if (/\.html?$/i.test(name) || source.startsWith("<")) {
      const payload = source.match(/<script\b[^>]*\bid\s*=\s*["']question-bank["'][^>]*>([\s\S]*?)<\/script\s*>/i);
      if (!payload) throw new Error("html");
      source = payload[1].trim();
    }
    const data = source.startsWith("{") ? JSON.parse(source) : table(source,source.split("\n",1)[0].includes("\t") ? "\t" : ",");
    if (data.version !== 1 || !Array.isArray(data.subjects) || !data.subjects.length) throw new Error("format");
    return data.subjects.map(raw => {
      const label = text(raw?.name);
      if (!label || !Array.isArray(raw.questions) || !raw.questions.length) throw new Error("subject");
      const translationId = text(raw.translationId);
      if (raw.translationId !== undefined && !translationId) throw new Error("translation id");
      const sample = [label,...raw.questions.slice(0,20).map(q => text(q?.question))].join(" ");
      const lang = ["vi","ru"].includes(data.locale) ? data.locale : /[\u0400-\u052F]/.test(sample) ? "ru" : liveLang;
      const questions = raw.questions.map(q => normalizeQuestion(q,lang === liveLang ? fallbackTopic :
        lang === "ru" ? "Все темы" : "Tất cả chủ đề",lang));
      return {name:label, locale:lang, questions, translationId};
    });
  }

  function numberedQuestions(questions) {
    const topics = new Map();
    return questions.map((question,index) => {
      if (!topics.has(question.topic)) topics.set(question.topic,"topic-" + (topics.size+1));
      return {...question,id:index+1,topicId:topics.get(question.topic)};
    });
  }

  function compatibleTranslations(first, second) {
    return first.locale !== second.locale && first.questions.length === second.questions.length &&
      first.questions.every((question,index) => {
        const other = second.questions[index];
        if (question.type !== other.type || question.topicId !== other.topicId ||
            question.options?.length !== other.options?.length || question.left?.length !== other.left?.length) return false;
        if (question.type === "essay") return question.rubric?.length === other.rubric?.length;
        if (question.type === "gap") return question.answer.length === other.answer.length && !!question.unordered === !!other.unordered;
        return correct(question, question.type === "single" ? [other.answer] : other.answer);
      });
  }

  function writeBanks(operation) {
    const result = bankWrites.then(operation);
    bankWrites = result.catch(() => {});
    return result;
  }

  function addBanks(incoming) {
    return writeBanks(async () => {
      const byTranslationId = new Map(Array.from(banks.values())
        .filter(bank => bank.translationId).map(bank => [bank.translationId,bank]));
      const pending = new Map();
      const importedIds = new Set();
      for (const {translationId,name,locale,questions} of incoming) {
        const edition = {name, locale, questions:numberedQuestions(questions)};
        const existing = byTranslationId.get(translationId);
        const sameLanguage = existing?.locale === locale ? existing : existing?.translation?.locale === locale ? existing.translation : null;
        if (sameLanguage) {
          if (sameLanguage.name !== name || JSON.stringify(sameLanguage.questions) !== JSON.stringify(edition.questions)) {
            throw new Error("duplicate translation");
          }
          importedIds.add(existing.id);
          continue;
        }
        if (existing && !compatibleTranslations(existing,edition)) throw new Error("translation mismatch");
        const bank = existing ? {...existing,translation:edition} :
          {...edition,id:"import-" + crypto.randomUUID(),imported:true,translationId};
        if (translationId) byTranslationId.set(translationId,bank);
        pending.set(bank.id,bank);
        importedIds.add(bank.id);
      }
      if (pending.size) await store("banks",[...pending.values()]);
      for (const bank of pending.values()) banks.set(bank.id,bank);
      return importedIds;
    });
  }

  function attachTranslation(bankId, sourceId) {
    return writeBanks(async () => {
      const bank = banks.get(bankId);
      const source = banks.get(sourceId);
      if (!bank || !source || bank.translation || !compatibleTranslations(bank,source)) throw new Error("translation mismatch");
      // Copy the other edition so its original bank and independent attempts are still available.
      const translation = {name:source.name,locale:source.locale,questions:source.questions};
      const paired = {...bank,translation,translationId:bank.translationId || crypto.randomUUID()};
      await store("banks",[paired]);
      banks.set(bank.id,paired);
    });
  }

  function removeBank(id) {
    return writeBanks(async () => {
      if (!banks.has(id)) return;
      const prefix = id + "/";
      const keys = [...edits.keys()].filter(key => key.startsWith(prefix));
      await new Promise((resolve, reject) => {
        const tx = db.transaction(["banks", "edits"], "readwrite");
        tx.objectStore("banks").delete(id);
        const store = tx.objectStore("edits");
        for (const key of keys) store.delete(key);
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error);
      });
      banks.delete(id);
      for (const key of keys) edits.delete(key);
    });
  }

  function bundle(bank,lang) {
    const translation = bank.translationId ? {translationId:bank.translationId} : {};
    return {version:1, locale:lang, subjects:[{name:bank.name, ...translation, questions:bank.questions.map(raw => {
      const {id, topicId, answerText, ...data} = question(bank,raw,lang);
      return data;
    })}]};
  }

  return {modes, letters, maxBytes, catalogue, question, saveEdit, answerValue, validKey,
    correct, ready, byTopic, exam, candidates, addBanks, compatibleTranslations, attachTranslation, removeBank, bundle};
})();
