// Awards and Honors

document.getElementById('honors').addEventListener(
  'sectioninit',
  () => {
    const section = document.getElementById('honors');
    const menu = section.querySelector('.honors-tabs');
    const tabs = Array.from(menu.querySelectorAll('button'));
    const groups = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

    function activate(index) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        groups[i].hidden = !active;
      });
    }
    tabs.forEach((tab, i) => {
      groups[i].setAttribute('role', 'tabpanel');
      groups[i].setAttribute('aria-labelledby', tab.id);
      groups[i].tabIndex = 0;
      tab.addEventListener('click', () => activate(i));
      tab.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        let next;
        switch (event.key) {
          case 'ArrowLeft':
            next = (i + tabs.length - 1) % tabs.length;
            break;
          case 'ArrowRight':
            next = (i + 1) % tabs.length;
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
        activate(next);
        tabs[next].focus();
      });
    });
    const defaultIndex = Math.max(
      0,
      tabs.findIndex((tab) => tab.hasAttribute('data-default'))
    );
    section.addEventListener('sectionshown', () => {
      const id = location.hash.slice(1);
      const linked = tabs.findIndex((tab, i) => tab.id === id || groups[i].id === id);
      activate(linked < 0 ? defaultIndex : linked);
    });
    menu.hidden = false;

    // Keep the original links intact. Preview controls use the local artwork.
    const dialog = section.querySelector('.honor-viewer');
    if (typeof dialog.showModal !== 'function') return;
    const stage = dialog.querySelector('.honor-stage');
    const original = dialog.querySelector('a');
    function preview(src, alt, file = src) {
      const image = new Image();
      image.src = src;
      image.alt = alt;
      stage.replaceChildren(image);
      original.href = file;
      original.textContent = file.endsWith('.pdf') ? 'Open PDF' : 'Open original image';
      dialog.showModal();
    }
    section.querySelectorAll('.honor-media').forEach((media) => {
      const img = media.querySelector('img');
      const link = media.querySelector('a');
      if (!link) {
        const enlarge = document.createElement('button');
        enlarge.type = 'button';
        enlarge.setAttribute('aria-label', 'Enlarge ' + img.alt);
        enlarge.setAttribute('aria-haspopup', 'dialog');
        enlarge.addEventListener('click', () => preview(img.src, img.alt));
        img.replaceWith(enlarge);
        enlarge.append(img);
      }
      if (!media.dataset.preview) return;
      const tools = document.createElement('div');
      tools.className = 'honor-tools';
      function addPreview(label, src, alt, file) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-haspopup', 'dialog');
        const icon = document.createElement('i');
        icon.className = 'fa fa-expand';
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon, label);
        button.addEventListener('click', () => preview(src, alt, file));
        tools.append(button);
      }
      const pdf = link && link.href.endsWith('.pdf');
      addPreview(media.dataset.preview, img.src, img.alt, pdf ? link.href : img.src);
      // PEPS has two distinct images: the poster and the signed certificate.
      if (link && !pdf && link.href !== img.src) {
        addPreview('View certificate', link.href, img.alt);
      }
      media.closest('article').querySelector('.honor-copy').append(tools);
    });
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      stage.replaceChildren();
      original.removeAttribute('href');
    });
  },
  { once: true }
);
