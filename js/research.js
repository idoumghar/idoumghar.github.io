// Research and Scientific Contributions

document.getElementById('publications').addEventListener(
  'sectioninit',
  () => {
    const section = document.getElementById('publications');
    const menu = section.querySelector('.rp-navigation');
    const tabs = Array.from(menu.querySelectorAll('a'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const tools = section.querySelector('.rp-tools');
    const group = tools.querySelector('[aria-label="Subcategory"]');
    const year = tools.querySelector('[aria-label="Year"]');
    const total = tools.querySelector('.rp-total');
    const clean = (text) => text.replace(/\s+/g, ' ').trim();
    const text = (node) => clean(node?.textContent || '');
    const make = (name, cls, value) => {
      const node = document.createElement(name);
      if (cls) node.className = cls;
      if (value) node.textContent = value;
      return node;
    };
    // Lire le texte sans dupliquer les éléments et les liens de chaque référence.
    function without(node, selector) {
      let value = '';
      function visit(parent) {
        for (const child of parent.childNodes) {
          if (child.nodeType === Node.TEXT_NODE) value += child.data;
          else if (child.nodeType === Node.ELEMENT_NODE && !child.matches(selector)) visit(child);
        }
      }
      visit(node);
      return clean(value);
    }
    function authorLine(value) {
      const line = make('p', 'rp-byline');
      value.split(/((?:Lhassane|L\.) *Idoumghar)/gi).forEach((part, i) => {
        line.append(i % 2 ? make('b', '', part) : part);
      });
      return line;
    }
    function linkRow(anchors) {
      const links = make('div', 'rp-links');
      anchors.forEach((a) => {
        // Les modèles HTML n’exigent aucune classe ni icône sur les nouveaux liens.
        const label = text(a);
        if (/^PDF\b/i.test(label)) a.classList.add('pub-link', 'pub-pdf');
        else if (/^DOI\b/i.test(label)) a.classList.add('pub-link', 'pub-doi');
        else if (/^(?:source code|code)\b/i.test(label) || a.querySelector('.fa-code,.fa-github'))
          a.classList.add('pub-link', 'pub-code');
        if (!a.querySelector('i,svg')) {
          const glyph = a.classList.contains('pub-pdf')
            ? 'fa-file-pdf-o'
            : a.classList.contains('pub-code')
              ? 'fa-code'
              : a.hasAttribute('download')
                ? 'fa-download'
                : 'fa-external-link';
          const icon = make('i', 'fa ' + glyph);
          icon.setAttribute('aria-hidden', 'true');
          a.prepend(icon);
        }
        links.append(a);
      });
      return links;
    }

    // Les références sont saisies une seule fois dans les listes HTML de la section Research.
    // Les liens sont déplacés avec leurs attributs originaux (DOI, PDF, code, etc.).
    function formatPaper(li, patent) {
      const quote = li.querySelector('blockquote');
      if (!quote) return;
      const citation = without(li, 'blockquote,a');
      const note = without(quote, 'a');
      const parts = (patent ? note : citation).match(/^(.*?)\s*[“"](.+?)[”"]\s*[”".,]*$/);
      if (!parts) return;
      const byline = patent ? clean(li.firstChild.textContent) : parts[1];
      const venue = patent ? citation.slice(byline.length).trim() : note;
      const anchors = Array.from(li.querySelectorAll('a'));
      li.replaceChildren(make('h3', '', parts[2].trim()), authorLine(byline.replace(/,\s*$/, '')));
      if (venue) li.append(make('p', 'rp-venue', venue));
      if (anchors.length) li.append(linkRow(anchors));
    }
    function formatThesis(li) {
      const date = li.querySelector('time');
      const title = li.querySelector('p');
      const name = li.querySelector('.thesis-author');
      if (!title || !date || !name) return;
      const line = authorLine(text(name));
      line.append(' · ', date);
      const info = [text(li.querySelector('.thesis-meta'))].filter(Boolean);
      if (li.closest('#panel-hdr')) info.push('Habilitation (HDR) · University of Haute-Alsace');
      li.querySelectorAll('dt').forEach((term) => info.push(text(term), text(term.nextElementSibling)));
      const anchors = Array.from(li.querySelectorAll('a'));
      li.replaceChildren(make('h3', '', text(title)), line);
      if (info.length) li.append(make('p', 'rp-venue', info.join(' · ')));
      if (anchors.length) li.append(linkRow(anchors));
    }

    // Lire les années et les catégories depuis le HTML à la première ouverture de Research.
    const entries = panels.map((panel, index) => {
      const rows = Array.from(panel.querySelectorAll('ol > li, ul > li, article.rp-entry'));
      tabs[index].querySelector('strong').textContent = rows.length;
      return rows.map((node) => {
        const block = node.closest('[data-sub]');
        const sub = block?.dataset.sub || '';
        const date = node.dataset.year ?? node.querySelector('time')?.dateTime.slice(0, 4) ?? '';
        const years = date.match(/\b\d{4}\b/g) || ['undated'];
        node.classList.add('rp-entry');
        return { node, sub, years, label: block?.dataset.label || sub, ready: false };
      });
    });
    function prepare(row, panel) {
      if (row.ready) return;
      if (row.node.tagName === 'LI') {
        if (panel.id === 'research-theses') formatThesis(row.node);
        else formatPaper(row.node, panel.id === 'patents');
      }
      if (row.sub) row.node.prepend(make('span', 'rp-kind', row.label));
      row.ready = true;
    }
    const thesisRows = entries[panels.findIndex((p) => p.id === 'research-theses')];
    const countTheses = (sub) => thesisRows.filter((row) => row.sub === sub).length;
    const sponsorNote = section.querySelector('#panel-hdr .thesis-intro');
    if (sponsorNote && countTheses('HDR') !== 4) {
      const first = sponsorNote.firstChild;
      if (first?.nodeType === Node.TEXT_NODE)
        first.data = first.data.replace('four colleagues', countTheses('HDR') + ' colleagues');
    }

    let current = -1;
    function showResults() {
      const panel = panels[current];
      const subset = entries[current].filter((row) => !group.value || row.sub === group.value);
      const yearOptions = new Set(subset.flatMap((row) => row.years));
      const undated = yearOptions.delete('undated');
      const oldYear = year.value;
      year.replaceChildren(new Option('All years', ''));
      Array.from(yearOptions)
        .sort()
        .reverse()
        .forEach((y) => year.add(new Option(y, y)));
      if (undated) year.add(new Option('Undated', 'undated'));
      year.value = Array.from(year.options).some((opt) => opt.value === oldYear) ? oldYear : '';
      year.parentElement.hidden = yearOptions.size === 0;
      panel.classList.toggle('rp-one-group', Boolean(group.value));
      let n = 0;
      for (const row of entries[current]) {
        row.node.hidden = Boolean(
          (group.value && row.sub !== group.value) || (year.value && !row.years.includes(year.value))
        );
        if (!row.node.hidden) {
          prepare(row, panel);
          n++;
        }
      }
      panel.querySelectorAll('[data-sub]').forEach((block) => {
        block.hidden = !block.querySelector('.rp-entry:not([hidden])');
      });
      total.textContent = n + ' ' + (n === 1 ? panel.dataset.one : panel.dataset.many);
      panel.scrollTop = 0;
    }
    function select(index, sub = '') {
      current = index;
      const panel = panels[index];
      tabs.forEach((tab, k) => {
        const active = k === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[k].hidden = !active;
      });
      const rows = entries[index];
      const groups = new Set(rows.map((row) => row.sub).filter(Boolean));
      group.replaceChildren(new Option(panel.dataset.all || 'All', ''));
      groups.forEach((name) => {
        const n = rows.filter((row) => row.sub === name).length;
        group.add(new Option(name + ' (' + n + ')', name));
      });
      group.parentElement.hidden = !groups.size;
      group.value = groups.has(sub) ? sub : '';
      year.value = '';
      showResults();
    }
    function setHash() {
      const panel = panels[current];
      const block = Array.from(panel.querySelectorAll('[data-sub]')).find(
        (el) => el.dataset.sub === group.value
      );
      const id = block?.querySelector('h5[id]')?.id || block?.id || panel.id;
      history.replaceState(history.state, '', '#' + id);
    }
    tabs.forEach((tab, index) => {
      tab.setAttribute('role', 'tab');
      panels[index].hidden = true;
      panels[index].setAttribute('role', 'tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      panels[index].tabIndex = 0;
      tab.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        if (index !== current) select(index);
        else panels[index].scrollTop = 0;
        setHash();
      });
      tab.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        let next;
        switch (event.key) {
          case 'ArrowLeft':
            next = (index + tabs.length - 1) % tabs.length;
            break;
          case 'ArrowRight':
            next = (index + 1) % tabs.length;
            break;
          case 'Home':
            next = 0;
            break;
          case 'End':
            next = tabs.length - 1;
            break;
          case ' ':
            next = index;
            break;
          default:
            return;
        }
        event.preventDefault();
        tabs[next].focus({ preventScroll: true });
        tabs[next].click();
      });
    });
    group.addEventListener('change', () => {
      showResults();
      setHash();
    });
    year.addEventListener('change', showResults);
    menu.setAttribute('role', 'tablist');
    section.classList.add('rp-ready');
    tools.hidden = false;
    // Adapter la zone de lecture aux retours à la ligne, au zoom et à la hauteur de l'écran.
    const mainNav = document.getElementById('mainNav');
    const list = section.querySelector('.rp-list');
    function sizeResults() {
      if (section.hidden) return;
      // Sur mobile, le menu déplié recouvre la page sans modifier la hauteur des listes.
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      const offset = mainNav.querySelector('.navbar-toggler').offsetHeight
        ? margin
        : Math.max(margin, mainNav.getBoundingClientRect().height);
      const before = list.getBoundingClientRect().top - section.getBoundingClientRect().top;
      list.style.setProperty('--rp-before-results', Math.ceil(offset + before) + 'px');
    }
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(sizeResults);
      for (const element of [
        mainNav,
        section.querySelector('.rp-banner'),
        menu,
        section.querySelector('.rp-overview'),
        tools,
      ]) {
        observer.observe(element, { box: 'border-box' });
      }
    }
    window.addEventListener('resize', sizeResults, { passive: true });

    // Laisser la barre de défilement accessible lorsque le bouton flottant la recouvrirait.
    if ('IntersectionObserver' in window) {
      let cornerObserver;
      function watchCorner() {
        cornerObserver?.disconnect();
        const top = Math.max(0, window.innerHeight - 60);
        const left = Math.max(0, window.innerWidth - 60);
        cornerObserver = new IntersectionObserver(
          ([entry]) => {
            section.classList.toggle('rp-overlaps-arrow', entry.isIntersecting);
          },
          { rootMargin: '-' + top + 'px -14px -14px -' + left + 'px' }
        );
        cornerObserver.observe(list);
      }
      watchCorner();
      window.addEventListener('resize', watchCorner, { passive: true });
    }

    // Conserver les liens directs depuis About Me, les projets et les favoris.
    function route(id) {
      // Les anciens favoris de l'onglet Awards ouvrent la section Awards and Honors.
      if (id === 'research-awards' || id === 'rp-tab-award') {
        location.replace('#honors');
        return true;
      }
      const target = document.getElementById(id);
      if (!target || !section.contains(target)) return false;
      const panel = target.closest('.rp-panel');
      if (!panel) return false;
      let sub = target.closest('[data-sub]')?.dataset.sub || '';
      if (id === 'theses' || id === 'theses-title') sub = 'Defended';
      const paper = target.closest('.rp-entry');
      select(panels.indexOf(panel), sub);
      section.scrollIntoView();
      if (paper) {
        panel.scrollTop +=
          paper.getBoundingClientRect().top - panel.getBoundingClientRect().top - panel.clientTop;
        paper.focus({ preventScroll: true });
      }
      return true;
    }
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (
        !link ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      if (link.hash === location.hash && route(link.hash.slice(1))) event.preventDefault();
    });
    section.addEventListener('sectionshown', () => {
      if (!route(location.hash.slice(1)) && current < 0) select(0);
      sizeResults();
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted || !location.hash) return;
      const hash = location.hash;
      document.fonts.ready.then(() =>
        requestAnimationFrame(() => {
          if (hash !== location.hash || section.hidden) return;
          if (hash.startsWith('#paper-') && route(hash.slice(1))) return;
          const target = document.getElementById(hash.slice(1));
          if (target?.matches('body > section:not(#home)')) target.scrollIntoView();
        })
      );
    });
  },
  { once: true }
);
