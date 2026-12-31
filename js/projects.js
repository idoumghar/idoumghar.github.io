// My Research Projects

document.getElementById('research').addEventListener(
  'sectioninit',
  () => {
    const section = document.getElementById('research');
    const mainNav = document.getElementById('mainNav');
    const tabs = section.querySelector('.pj-tabs');
    const buttons = Array.from(tabs.querySelectorAll('button'));
    const list = section.querySelector('.pj-content');
    const groups = Array.from(list.querySelectorAll('[data-category]'));
    const tools = section.querySelector('.pj-tools');
    const intro = tools.querySelector('.pj-intro');
    const overview = tools.querySelector('button');
    const total = tools.querySelector('[role="status"]');

    // Le nombre de projets est calculé à partir des articles de chaque catégorie.
    const counts = new Map(
      groups.map((g) => [g.dataset.category, g.querySelectorAll('.pj-entry').length])
    );
    counts.set('all', list.querySelectorAll('.pj-entry').length);
    for (const button of buttons) {
      button.querySelector('strong').textContent = counts.get(button.dataset.category);
      button.addEventListener('click', () => filter(button.dataset.category));
    }
    function filter(category) {
      for (const details of list.querySelectorAll('details[open]')) details.open = false;
      for (const group of groups)
        group.hidden = category !== 'all' && group.dataset.category !== category;
      for (const button of buttons)
        button.setAttribute('aria-pressed', String(button.dataset.category === category));
      const n = counts.get(category);
      total.textContent = n + (n === 1 ? ' project' : ' projects');
      list.scrollTop = 0;
    }
    filter('all');
    tabs.hidden = false;
    overview.hidden = false;
    intro.hidden = true;
    overview.addEventListener('click', () => {
      intro.hidden = !intro.hidden;
      overview.setAttribute('aria-expanded', String(!intro.hidden));
    });

    // Quand un budget s'ouvre en bas de la liste, faire défiler seulement la liste.
    for (const details of list.querySelectorAll('.pj-budget')) {
      const title = details.closest('.pj-entry').querySelector('.pj-heading').textContent.trim();
      details.querySelector('summary').setAttribute('aria-label', 'Budget — ' + title);
      details.addEventListener('toggle', () => {
        if (!details.open) return;
        const bottom = details.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
        if (bottom > -5) list.scrollTop += bottom + 5;
      });
    }

    function measure() {
      if (section.hidden) return;
      // Ignorer la hauteur du menu déplié lors du calcul de la position de Contact.
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      const offset = mainNav.querySelector('.navbar-toggler').offsetHeight
        ? margin
        : Math.max(margin, mainNav.getBoundingClientRect().height);
      const before = list.getBoundingClientRect().top - section.getBoundingClientRect().top;
      list.style.setProperty('--before-content', Math.ceil(offset + before) + 'px');
    }
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(measure);
      for (const node of [mainNav, section.querySelector('.pj-banner'), tabs, tools]) {
        observer.observe(node, { box: 'border-box' });
      }
    }
    window.addEventListener('resize', measure, { passive: true });

    function oldLink() {
      if (['#myresearch', '#myresearch-title', '#list'].includes(location.hash)) {
        filter('all');
        section.scrollIntoView();
      }
    }
    section.addEventListener('sectionshown', () => {
      measure();
      oldLink();
    });
    window.addEventListener('pageshow', oldLink);

    // Laisser la barre de défilement accessible sur les petits écrans.
    if ('IntersectionObserver' in window) {
      let observer;
      function watchCorner() {
        observer?.disconnect();
        const top = Math.max(0, window.innerHeight - 60);
        const left = Math.max(0, window.innerWidth - 60);
        observer = new IntersectionObserver(
          ([entry]) => {
            section.classList.toggle('pj-corner', entry.isIntersecting);
          },
          { rootMargin: '-' + top + 'px -14px -14px -' + left + 'px' }
        );
        observer.observe(list);
      }
      watchCorner();
      window.addEventListener('resize', watchCorner, { passive: true });
    }
  },
  { once: true }
);
