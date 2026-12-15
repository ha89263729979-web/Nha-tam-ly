"use strict";

const AtlasFoundation = (() => {
  const root = "#/knowledge/foundation";
  const labels = {
    vi: {question:"Câu", questions:"câu hỏi", guide:"Hướng dẫn ôn tập", sources:"Tài liệu tham khảo", previous:"Câu trước", next:"Câu sau"},
    ru: {question:"Вопрос", questions:"вопросов", guide:"Как пользоваться материалами", sources:"Литература", previous:"Предыдущий вопрос", next:"Следующий вопрос"},
  };

  function questionCount(n, language) {
    if (language === "vi") return n + " " + labels.vi.questions;
    const form = new Intl.PluralRules("ru").select(n);
    return n + " " + (form === "one" ? "вопрос" : form === "few" ? "вопроса" : labels.ru.questions);
  }

  function title(article, c) {
    return article.number ? c.question + " " + article.number + ". " + article.title : article.title;
  }

  function register(pack, add) {
    const c = labels[pack.locale];
    for (const course of pack.courses) {
      const path = root + "/" + course.id;
      add(path,course.title,"knowledge",{detail:questionCount(course.questions.length,pack.locale),searchable:true});
      for (const article of [...course.questions,...course.supplements]) {
        add(path + "/" + article.id,title(article,c),"knowledge",{
          detail:course.title, recent:true, searchable:true, studyLinks:article.related,
        });
      }
    }
  }

  function blocks(items, tableLabel) {
    const text = value => rich(value.replace(/\n/g,"<br>"));
    return items.map(block => {
      if (block.kind === "heading") return "<h2>" + escapeHtml(block.text) + "</h2>";
      if (block.kind === "table") return renderTable(block.rows,tableLabel,true,text);
      if (block.kind === "figure") return '<figure><img src="' + staticImage(block.image) + '" alt="' +
        escapeHtml(block.caption) + '" loading="lazy"><figcaption>' + escapeHtml(block.caption) + '</figcaption></figure>';
      const style = block.style || "";
      const tag = style === "quote" ? "blockquote" : "p";
      const body = "<" + tag + ' class="foundation-' + escapeHtml(style || "paragraph") + '">' +
        text(block.text) + "</" + tag + ">";
      return body + sourceList(block.links);
    }).join("");
  }

  function page(pack, courseId, articleId) {
    const c = labels[pack.locale];
    const course = pack.courses.find(item => item.id === courseId);
    const path = root + "/" + course.id;
    const article = [...course.questions,...course.supplements].find(item => item.id === articleId);
    if (!article) {
      return backLink(root,AtlasStudy.copy[pack.locale].foundation) + AtlasStudy.heading(course.title) +
        '<details class="foundation-guide"><summary>' + escapeHtml(c.guide) + '</summary>' +
        '<article class="reading foundation-reading">' + blocks(course.intro,course.title) + '</article></details>' +
        '<div class="study-list">' + course.questions.map(item =>
          AtlasStudy.linkRow(path + "/" + item.id,c.question + " " + item.number + ". " + item.shortTitle,"","book")).join("") +
        '</div><div class="study-list foundation-extra">' + course.supplements.map(item =>
          AtlasStudy.linkRow(path + "/" + item.id,item.title,"",item.id === "sources" ? "folder" : "check")).join("") + '</div>';
    }

    const source = course.supplements.find(item => item.id === "sources");
    const previous = article.number && course.questions[article.number - 2];
    const next = article.number && course.questions[article.number];
    return backLink(path,course.title) + AtlasStudy.heading(title(article,c)) +
      '<article class="reading foundation-reading">' + blocks(article.blocks,article.title) + '</article>' +
      '<div class="study-list foundation-extra">' +
      (source && source !== article ? AtlasStudy.linkRow(path + "/" + source.id,c.sources,"","folder") : "") +
      (previous ? AtlasStudy.linkRow(path + "/" + previous.id,c.previous,previous.shortTitle,"book") : "") +
      (next ? AtlasStudy.linkRow(path + "/" + next.id,c.next,next.shortTitle,"book") : "") + '</div>';
  }

  return {register,page};
})();
