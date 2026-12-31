// Menu principal, liens directs et historique du navigateur

(() => {
  const nav = document.getElementById('mainNav');
  const toggle = nav.querySelector('.navbar-toggler');
  const menu = document.getElementById(toggle.getAttribute('aria-controls'));
  const links = Array.from(menu.querySelectorAll('a[href^="#"]'));
  const sections = Array.from(document.querySelectorAll('body > section'));
  const topLink = document.querySelector('.back-to-top');
  const home = document.getElementById('home');
  const pageTitle = document.title;
  let current;

  function setMenu(open) {
    menu.classList.toggle('show', open);
    toggle.classList.toggle('collapsed', !open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('show')));
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) && menu.classList.contains('show')) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('show')) {
      setMenu(false);
      toggle.focus({ preventScroll: true });
    }
  });
  matchMedia('(min-width:768px)').addEventListener('change', () => setMenu(false));

  function onScroll() {
    nav.classList.toggle('is-scrolled', window.scrollY > 10);
    topLink.classList.toggle('is-visible', window.scrollY > 100);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  topLink.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    });
    current.focus({ preventScroll: true });
  });

  // Les ancres internes (#theses, #datasets, #paper-…) appartiennent à leur rubrique.
  function destination() {
    const id = location.hash.slice(1);
    if (id === 'research-awards' || id === 'rp-tab-award') return document.getElementById('honors');
    return document.getElementById(id || 'home')?.closest('body > section') || home;
  }
  function showSection(focus) {
    const next = destination();
    setMenu(false);
    if (current && current !== next) {
      current.dispatchEvent(new Event('sectionleave'));
      current.querySelectorAll('audio,video').forEach((media) => media.pause());
      current.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
    }
    if (!current) {
      for (const section of sections) section.hidden = section !== next;
    } else if (current !== next) {
      current.hidden = true;
    }
    // Chaque rubrique se prépare une seule fois. Ses choix restent en mémoire ensuite.
    if (current !== next) next.dispatchEvent(new Event('sectioninit'));
    next.hidden = false;
    if (!current) document.body.classList.add('site-ready');
    current = next;
    for (const link of links) {
      const selected = link.hash === '#' + next.id;
      link.classList.toggle('active', selected);
      if (selected) {
        link.setAttribute('aria-current', 'page');
        document.title = next === home ? pageTitle : link.textContent.trim() + ' — Lhassane Idoumghar';
      } else link.removeAttribute('aria-current');
    }
    if (window.scrollY || window.scrollX) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (focus) {
      next.tabIndex = -1;
      next.focus({ preventScroll: true });
    }
    // Mesurer la liste et positionner la référence après avoir rendu la rubrique visible.
    next.dispatchEvent(new Event('sectionshown'));
    onScroll();
  }
  // Les liens natifs conservent leur adresse et l'historique du navigateur.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  for (const link of links)
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.hash === location.hash || (!location.hash && link.hash === '#home')) {
        event.preventDefault();
        showSection(true);
      }
    });
  window.addEventListener('hashchange', () => showSection(true));
  showSection(false);
})();
