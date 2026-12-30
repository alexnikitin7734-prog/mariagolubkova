const languageLink = document.querySelector('.language, .top .lang');
if (languageLink) {
  function syncLanguageLink() {
    const url = new URL(languageLink.href);
    url.search = location.search;
    url.hash = location.hash;
    languageLink.href = url.href;
  }
  syncLanguageLink();
  addEventListener('hashchange', syncLanguageLink);
}
