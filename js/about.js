// About Me

document.addEventListener(
  'sectioninit:about',
  ({ detail }) => {
    const section = document.getElementById('about');
    const menu = section.querySelector('.about-tabs');
    // Teaching affiche les nombres calculés à partir de la liste des thèses.
    let countsRequested = false;
    function updateTheses() {
      if (countsRequested) return;
      countsRequested = true;
      detail
        .thesisCounts()
        .then((counts) => {
          for (const [anchor, count] of Object.entries(counts)) {
            const link = section.querySelector('a[href$="#' + anchor + '"]');
            if (link) link.textContent = link.textContent.replace(/^\d+/, count);
          }
        })
        .catch(() => {
          countsRequested = false;
        });
    }

    const tabs = Array.from(menu.querySelectorAll('button'));
    const topics = tabs.map((tab) => section.querySelector('#' + tab.getAttribute('aria-controls')));
    function activate(index) {
      if (topics[index].id === 'about-teaching') updateTheses();
      tabs.forEach((tab, i) => {
        const current = i === index;
        tab.setAttribute('aria-selected', String(current));
        topics[i].hidden = !current;
        tab.tabIndex = current ? 0 : -1;
      });
    }
    tabs.forEach((tab, i) => {
      topics[i].setAttribute('role', 'tabpanel');
      topics[i].setAttribute('aria-labelledby', tab.id);
      topics[i].tabIndex = 0;
      tab.addEventListener('click', () => {
        activate(i);
      });
      tab.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const step = getComputedStyle(menu).gridTemplateColumns.split(' ').length;
        let next;
        switch (event.key) {
          case 'ArrowLeft':
            next = (i + tabs.length - 1) % tabs.length;
            break;
          case 'ArrowRight':
            next = (i + 1) % tabs.length;
            break;
          case 'ArrowUp':
          case 'ArrowDown':
            if (step === tabs.length) return;
            next = (i + step) % tabs.length;
            break;
          case 'Home':
            next = 0;
            break;
          case 'End':
            next = tabs.length - 1;
            break;
          default:
            return;
        }
        event.preventDefault();
        tabs[next].focus({ preventScroll: true });
        tabs[next].click();
      });
    });
    activate(0);
    menu.hidden = false;
  },
  { once: true }
);
