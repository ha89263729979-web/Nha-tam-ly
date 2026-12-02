"use strict";

const AtlasStress = (() => {
  const foundation = "#/knowledge/foundation";
  const path = foundation + "/stress-exercises";
  const labels = {
    vi:{
      title:"Bài tập vượt qua stress", source:"Nguồn bài tập",
      page:"tr.", pdf:"Okhotnikov · Tài liệu bài tập tự điều chỉnh",
    },
    ru:{
      title:"Упражнения для преодоления стресса", source:"Источник упражнения",
      page:"с.", pdf:"Охотников · Подборка упражнений по саморегуляции",
    },
  };

  function register(pack,add) {
    const {title} = labels[pack.locale];
    add(path,title,"knowledge");
    for (const exercise of pack.exercises) {
      add(path + "/" + exercise.id,exercise.title,"knowledge",{detail:title,recent:true});
    }
  }

  function parent(parts) {
    if (parts.length === 3) return path;
    if (parts.length === 2) return foundation;
    return parts.length === 1 ? "#/knowledge" : "#/home";
  }

  function page(pack,id) {
    const c = labels[pack.locale];
    const exercise = pack.exercises.find(item => item.id === id);
    if (!exercise) return backLink(foundation,AtlasStudy.copy[pack.locale].foundation) + AtlasStudy.heading(c.title) +
      '<div class="study-list">' + pack.exercises.map(item =>
        AtlasStudy.linkRow(path + "/" + item.id,item.title,"","book")).join("") + '</div>';
    const text = exercise.paragraphs.map(paragraph => paragraph.startsWith("# ") ?
      '<h2>' + escapeHtml(paragraph.slice(2)) + '</h2>' : '<p>' + escapeHtml(paragraph) + '</p>').join("");
    const figures = exercise.figures.map(figure =>
      '<figure><img src="' + escapeHtml(figure.image) + '" alt="' + escapeHtml(figure.caption) +
      '" loading="lazy"><figcaption>' + escapeHtml(figure.caption + " · " + c.page + " " + figure.page) + '</figcaption></figure>').join("");
    return backLink(path,c.title) + AtlasStudy.heading(exercise.title) + '<article class="stress-reading">' +
      text + (figures ? '<div class="stress-figures">' + figures + '</div>' : '') +
      '<section class="stress-source"><h2>' + escapeHtml(c.source) + '</h2><p>' + escapeHtml(c.pdf + ", " + c.page + " " +
        exercise.pages.join(", ")) + '</p></section></article>';
  }

  return {path,register,parent,page};
})();
