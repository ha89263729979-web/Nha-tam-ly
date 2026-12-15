"use strict";

const AtlasCatalog = (() => {
  function build(people, diagnosis, interventions, attributionPack, stress, foundation, language, m) {
    const pages = new Map();
    const authors = new Map();
    const names = new Map(attributionPack.identities.map(author => [author.id, author[language]]));
    const mentions = new Map(attributionPack.mentions.map(page => [page.path, page.authors.map(author => author.id)]));
    const categories = {...AtlasStudy.labels(language, m), quiz:AtlasStudy.copy[language].quiz};
    const attribution = new Map(attributionPack.tools.map(tool => [
      "#/diagnosis/" + tool.path, tool.authors.map(author => author.id),
    ]));

    function assign(authorId, page) {
      if (!authors.has(authorId)) authors.set(authorId, []);
      authors.get(authorId).push(page);
    }

    function add(path, title, category, options = {}) {
      const page = {path, title, category, ...options, mentions:mentions.get(path) || []};
      pages.set(path, page);
      for (const id of new Set([...(page.authors || []), ...page.mentions])) assign(id, page);
      return page;
    }

    add("#/people", m.people, "people");
    for (const school of people.schools) {
      add("#/school/" + school.id, school.title, "people", {kind:"school", detail:school.period});
      for (const branch of school.branches || []) {
        add("#/school/" + school.id + "/" + branch.id, branch.title, "people", {kind:"school", detail:branch.period});
      }
    }
    for (const person of people.people) {
      names.set(person.id, person.name);
      add("#/person/" + person.id, person.name, "people", {
        kind:"person", detail:person.schoolNote, authors:[person.id], recent:true,
      });
    }

    add("#/diagnosis", m.diagnosis, "diagnosis");
    for (const section of diagnosis.sections) {
      const sectionPath = "#/diagnosis/" + section.id;
      add(sectionPath, section.title, "diagnosis", {recent:!section.groups});
      for (const group of section.groups || []) {
        const groupPath = sectionPath + "/" + group.id;
        add(groupPath, group.title, "diagnosis");
        for (const tool of group.tools) {
          const path = groupPath + "/" + tool.id;
          const linked = attribution.get(path) || [];
          add(path, tool.title, "diagnosis", {kind:"tool", detail:group.title, authors:linked, recent:true});
        }
      }
    }

    const interventionLabels = AtlasInterventions.labels(language);
    add("#/interventions", m.interventions, "interventions");
    for (const overview of interventions.overviews) {
      add("#/interventions/" + overview.id, overview.title, "interventions", {recent:true});
    }
    for (const key of ["authors", "lookup", "sources"]) {
      add("#/interventions/" + key, interventionLabels[key], "interventions");
    }
    for (const direction of interventions.directions) {
      const directionPath = "#/interventions/authors/" + direction.id;
      add(directionPath, direction.title, "interventions");
      for (const author of direction.authors) {
        if (!names.has(author.id)) names.set(author.id, author.name);
        const authorPath = directionPath + "/" + author.id;
        const options = {detail:direction.title, authors:[author.id], recent:true};
        add(authorPath, author.name, "interventions", {...options, kind:"intervention-author"});
        for (const group of author.groups) {
          for (const technique of group.techniques) {
            add(authorPath + "/" + technique.id, technique.title, "interventions",
              {...options, kind:"technique", detail:author.name});
          }
        }
      }
    }
    for (const source of interventions.sources) {
      add("#/interventions/sources/" + source.id, AtlasInterventions.sourceTitle(interventions, source), "interventions");
    }
    add("#/interventions/sources/quiz", interventions.quiz.title, "interventions");

    const ui = AtlasStudy.copy[language];
    add("#/knowledge", ui.knowledge, "knowledge");
    for (const key of Object.keys(AtlasStudy.paths)) add("#/knowledge/" + key, ui[key], "knowledge");
    AtlasStress.register(stress, add);
    AtlasFoundation.register(foundation, add);
    add("#/quiz", ui.quiz, "quiz");
    add("#/home", ui.home, "home");
    add("#/personal", ui.personal, "personal");

    const studyLinks = new Map();
    function connectStudy(from,to) {
      if (!studyLinks.has(from.path)) studyLinks.set(from.path,new Set());
      studyLinks.get(from.path).add(to);
    }

    for (const page of pages.values()) {
      for (const target of page.studyLinks || []) {
        const other = pages.get(target);
        if (!other) continue;
        connectStudy(page,other);
        connectStudy(other,page);
      }
    }

    function related(page) {
      const sections = [];
      const direct = page.authors || [];
      for (const authorId of new Set([...direct, ...page.mentions])) {
        const links = new Map();
        for (const entry of authors.get(authorId) || []) {
          if (entry.category === page.category) continue;
          if (!links.has(entry.category)) links.set(entry.category, new Map());
          links.get(entry.category).set(entry.path, entry);
        }
        for (const [category, entries] of links) {
          sections.push({category, name:names.get(authorId), direct:direct.includes(authorId), entries:Array.from(entries.values())});
        }
      }
      const byCategory = new Map();
      for (const entry of studyLinks.get(page.path) || []) {
        if (!byCategory.has(entry.category)) byCategory.set(entry.category,[]);
        byCategory.get(entry.category).push(entry);
      }
      for (const [category, entries] of byCategory) {
        sections.push({category, name:categories[category], direct:true, entries});
      }
      return sections;
    }

    return {pages, categories, related};
  }

  return {build};
})();
