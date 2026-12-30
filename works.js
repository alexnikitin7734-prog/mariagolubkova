async function loadWorks() {
  const en = document.documentElement.lang === 'en';
  const [data, translations] = await Promise.all([
    fetch('/works.json?v=' + Date.now()).then(r => r.json()),
    en ? fetch('/en/works.json').then(r => r.json()) : null
  ]);
  if (en) {
    const translate = (obj, ...keys) => {
      for (const key of keys) obj[key] = translations[obj[key]] ?? obj[key];
    };
    translate(data, 'author', 'subtitle');
    for (const section of data.sections) {
      translate(section, 'title', 'intro');
      for (const work of section.works) translate(work, 'title', 'tech');
    }
  }
  return data;
}
