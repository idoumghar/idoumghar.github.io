// Le nom du fichier et l'ancre historique ne coïncident pas toujours.
// Les huit fichiers html/ fonctionnent aussi par double-clic, sans serveur.
(() => {
  const pages = [
    { file: 'home', id: 'home', label: 'Home' },
    { file: 'about', id: 'about', label: 'About me' },
    { file: 'awards', id: 'honors', label: 'Awards' },
    { file: 'research', id: 'publications', label: 'Research' },
    { file: 'projects', id: 'research', label: 'Projects' },
    { file: 'pictures', id: 'moncaroussel', label: 'Pictures' },
    { file: 'flights', id: 'flights', label: 'Flights' },
    { file: 'contact', id: 'contact', label: 'Contact' },
  ];
  const home = pages[0];
  const standalone = document.querySelector('body > section');
  const local = location.protocol === 'file:';
  const directory = new URL(standalone ? './' : 'html/', location.href);
  const fileURL = (page) => new URL(page.file + '.html', directory);
  const byId = (id) => pages.find((page) => page.id === id);

  function countsIn(section) {
    const count = (id) => section.querySelectorAll('#' + id + ' ol > li, #' + id + ' ul > li').length;
    return { theses: count('panel-defended'), 'theses-in-progress': count('panel-in-progress') };
  }

  // Par double-clic, seuls les deux compteurs transitent entre les deux fichiers locaux.
  if (local && standalone?.id === 'publications' && parent !== window && location.search === '?counts') {
    parent.postMessage(countsIn(standalone), '*');
    return;
  }

  function thesisCounts() {
    if (!local) return load(byId('publications')).then(countsIn);
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.title = 'Thesis counts';
      function finish(counts) {
        clearTimeout(timeout);
        window.removeEventListener('message', receive);
        frame.remove();
        if (counts) resolve(counts);
        else reject(new Error('Thesis counts unavailable'));
      }
      function receive(event) {
        if (event.source !== frame.contentWindow) return;
        const defended = event.data?.theses;
        const ongoing = event.data?.['theses-in-progress'];
        if (Number.isInteger(defended) && Number.isInteger(ongoing)) {
          finish({ theses: defended, 'theses-in-progress': ongoing });
        }
      }
      const timeout = setTimeout(() => finish(null), 8000);
      window.addEventListener('message', receive);
      frame.src = 'research.html?counts';
      document.body.append(frame);
    });
  }

  // Accepter les anciens favoris, les liens vers une publication et les ancres de sous-rubriques.
  function destination(anchor) {
    if (!anchor) return standalone ? byId(standalone.id) : home;
    const section = document.getElementById(anchor)?.closest('body > section');
    if (section) return byId(section.id);
    if (byId(anchor)) return byId(anchor);
    if (/^(honors-|research-awards$|rp-tab-award$)/.test(anchor)) return byId('honors');
    if (/^(about-)/.test(anchor)) return byId('about');
    if (/^(research-title$|myresearch|list$|pj-|project-|uha-projects$)/.test(anchor))
      return byId('research');
    if (
      /^(publications-|research-|rp-|paper-|journal$|confs$|national-conferences$|patents$|theses|panel-|datasets)/.test(
        anchor
      )
    )
      return byId('publications');
    if (/^(si-|picture|carousel-example-2$)/.test(anchor)) return byId('moncaroussel');
    if (/^(fl-|flight|flog$)/.test(anchor)) return byId('flights');
    if (/^(contact-|cx-|show-contact-)/.test(anchor)) return byId('contact');
    return home;
  }

  // Les navigateurs limitent fetch() en file://. Ouvrir directement la page demandée.
  if (local && !standalone) {
    const url = fileURL(destination(location.hash.slice(1)));
    url.hash = location.hash;
    location.replace(url.href);
    return;
  }

  const nav = document.getElementById('mainNav');
  const toggle = nav.querySelector('.navbar-toggler');
  const menu = document.getElementById(toggle.getAttribute('aria-controls'));
  const list = menu.querySelector('ul');
  const topLink = document.querySelector('.back-to-top');
  const title = document.title;
  const links = pages.map((page) => {
    const item = document.createElement('li');
    item.className = 'nav-item';
    const link = document.createElement('a');
    link.className = 'nav-link';
    link.textContent = page.label;
    link.href = (standalone && standalone.id !== page.id ? page.file + '.html' : '') + '#' + page.id;
    item.append(link);
    list.append(item);
    return link;
  });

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

  let current;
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
    current?.focus({ preventScroll: true });
  });

  // Insérer uniquement le contenu de la rubrique. Chaque fichier conserve son en-tête
  // pour pouvoir aussi être consulté seul. Les chemins des médias partent de html/.
  async function readSection(page) {
    const source = fileURL(page);
    const response = await fetch(source);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    const section = template.content.querySelector('section#' + page.id);
    if (!section) throw new Error('Missing section ' + page.id);
    for (const attr of ['src', 'href', 'poster', 'data-thumb', 'data-poster']) {
      for (const el of section.querySelectorAll('[' + attr + ']')) {
        const path = el.getAttribute(attr);
        if (!path || path.startsWith('#') || /^(?:[a-z][\w+.-]*:|\/)/i.test(path)) continue;
        const target = new URL(path, source);
        if (target.hash && pages.some((other) => target.pathname === fileURL(other).pathname)) {
          el.setAttribute(attr, target.hash);
        } else {
          el.setAttribute(attr, target.href);
        }
      }
    }
    section.hidden = true;
    topLink.before(section);
    return section;
  }

  // Ne télécharger chaque rubrique qu'une fois, même en cas de clics rapprochés.
  const pending = new Map();
  function load(page) {
    const existing = document.getElementById(page.id);
    if (existing) return Promise.resolve(existing);
    if (!pending.has(page)) {
      pending.set(
        page,
        readSection(page).finally(() => pending.delete(page))
      );
    }
    return pending.get(page);
  }

  let request = 0;
  const initialized = new Set();
  async function showSection(focus) {
    const ticket = ++request;
    const page = destination(location.hash.slice(1));
    setMenu(false);
    if (standalone && standalone.id !== page.id) {
      const url = fileURL(page);
      url.hash = location.hash;
      location.replace(url.href);
      return;
    }
    let next;
    try {
      next = standalone || (await load(page));
    } catch (error) {
      // Si l'inclusion échoue, le fichier autonome reste consultable directement.
      if (ticket === request) {
        const url = fileURL(page);
        url.hash = location.hash;
        location.replace(url.href);
      }
      return;
    }
    if (ticket !== request) return;
    if (current && current !== next) {
      current.dispatchEvent(new Event('sectionleave'));
      current.querySelectorAll('audio,video').forEach((media) => media.pause());
      current.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close());
      current.hidden = true;
    }
    if (!initialized.has(next)) {
      initialized.add(next);
      document.dispatchEvent(
        new CustomEvent('sectioninit:' + page.id, {
          detail: { thesisCounts },
        })
      );
    }
    next.hidden = false;
    document.body.classList.add('site-ready');
    current = next;
    for (const link of links) {
      const selected = link.hash === '#' + page.id;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (!standalone) document.title = page === home ? title : page.label + ' — Lhassane Idoumghar';
    if (window.scrollY || window.scrollX) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (focus) {
      next.tabIndex = -1;
      next.focus({ preventScroll: true });
    }
    next.dispatchEvent(new Event('sectionshown'));
    onScroll();
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  for (const link of links)
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (link.hash === location.hash || (!location.hash && current?.id === link.hash.slice(1))) {
        event.preventDefault();
        showSection(true);
      }
    });
  window.addEventListener('hashchange', () => showSection(true));
  showSection(false);
})();
