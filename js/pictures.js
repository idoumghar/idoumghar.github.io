// Some Pictures

document.getElementById('moncaroussel').addEventListener(
  'sectioninit',
  () => {
    const section = document.getElementById('moncaroussel');
    const source = section.querySelector('#si-source');
    const links = Array.from(source.querySelectorAll('.picture-link'));
    const dialog = section.querySelector('#picture-viewer');
    if (!links.length || typeof dialog.showModal !== 'function') return;

    const main = section.querySelector('.si-main');
    const shot = main.querySelector('.si-shot');
    const zoom = shot.querySelector('.si-zoom');
    const dots = main.querySelector('.si-dots');
    const caption = main.querySelector('.si-caption');
    const play = main.querySelector('.si-play');
    const stage = dialog.querySelector('.picture-stage');
    const dialogPlay = dialog.querySelector('.picture-play');
    const dialogTitle = dialog.querySelector('#picture-title');
    let index = 0;
    let timer = null;

    for (const link of links) dots.append(document.createElement('span'));

    function show(n) {
      index = (n + links.length) % links.length;
      const link = links[index];
      const card = link.closest('article');
      const title = card.querySelector('.title').textContent;
      const meta = card.querySelector('.picture-meta');
      const description = card.querySelector('.description').textContent;
      const image = link.querySelector('img').cloneNode();
      image.removeAttribute('loading');
      image.draggable = false;
      image.lang = 'en';

      if (dialog.open) {
        image.removeAttribute('width');
        image.removeAttribute('height');
        image.src = link.href;
        stage.replaceChildren(image);
        dialogTitle.textContent = title;
        dialog.querySelector('.picture-meta').textContent = meta.textContent;
        dialog.querySelector('#picture-description').textContent = description;
        dialog.querySelector('.picture-count').textContent = index + 1 + ' / ' + links.length;
        dialog.querySelector('.picture-original').href = link.href;
        return;
      }

      shot.replaceChildren(image, zoom);
      shot.setAttribute('aria-label', link.getAttribute('aria-label') || 'Enlarge photo – ' + title);
      caption.querySelector('h3').textContent = title;
      caption.querySelector('.si-place span').textContent = meta.textContent.split('·')[0].trim();
      const date = meta.querySelector('time');
      const time = caption.querySelector('time');
      time.hidden = !date;
      if (date) {
        time.dateTime = date.dateTime;
        time.querySelector('span').textContent = date.textContent;
      }
      caption.querySelector('p').textContent = description;
      const current = document.createElement('b');
      current.textContent = index + 1;
      main.querySelector('.si-numbers').replaceChildren(current, ' / ' + links.length);
      Array.from(dots.children).forEach((dot, i) => dot.classList.toggle('si-current', i === index));
    }

    function setPlaying(on) {
      clearInterval(timer);
      timer = on ? setInterval(() => show(index + 1), 7000) : null;
      const label = on ? 'Pause slideshow' : 'Play slideshow';
      for (const button of [play, dialogPlay]) {
        button.title = label;
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', String(on));
      }
      play.querySelector('use').setAttribute('href', on ? '#si-pause' : '#si-play');
      dialogPlay.querySelector('i').className = on ? 'fa fa-pause' : 'fa fa-play';
      caption.setAttribute('aria-live', on ? 'off' : 'polite');
      dialogTitle.setAttribute('aria-live', on ? 'off' : 'polite');
    }

    function step(direction) {
      setPlaying(false);
      show(index + direction);
    }

    for (const button of [play, dialogPlay]) {
      button.addEventListener('click', () => setPlaying(timer === null));
    }
    for (const button of section.querySelectorAll('.si-prev, .picture-prev')) {
      button.addEventListener('click', () => step(-1));
    }
    for (const button of section.querySelectorAll('.si-next, .picture-next')) {
      button.addEventListener('click', () => step(1));
    }
    shot.addEventListener('click', () => {
      setPlaying(false);
      dialog.showModal();
      show(index);
    });
    dialog.querySelector('.picture-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        dialog.close();
    });
    dialog.addEventListener('close', () => {
      setPlaying(false);
      stage.replaceChildren();
      show(index);
      shot.focus({ preventScroll: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && timer !== null) setPlaying(false);
    });
    window.addEventListener('pagehide', () => setPlaying(false));
    section.addEventListener('sectionleave', () => setPlaying(false));
    section.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    for (const surface of [shot, stage]) {
      let start;
      surface.addEventListener(
        'touchstart',
        (event) => {
          start = event.touches.length === 1 ? event.touches[0] : null;
        },
        { passive: true }
      );
      surface.addEventListener(
        'touchend',
        (event) => {
          if (!start) return;
          const end = event.changedTouches[0];
          const dx = end.clientX - start.clientX;
          const dy = end.clientY - start.clientY;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            if (event.cancelable) event.preventDefault();
            step(dx < 0 ? 1 : -1);
          }
          start = null;
        },
        { passive: false }
      );
    }

    show(0);
    setPlaying(false);
    source.hidden = true;
    main.hidden = false;

    // Keep the floating back-to-top button clear of the slideshow on small screens.
    function protectControls() {
      if (section.hidden) return;
      const rect = main.getBoundingClientRect();
      const corner =
        rect.right > innerWidth - 65 && rect.bottom > innerHeight - 65 && rect.top < innerHeight - 12;
      section.classList.toggle('si-at-corner', corner);
    }
    for (const name of ['scroll', 'resize', 'pageshow']) {
      window.addEventListener(name, protectControls, { passive: true });
    }
    if ('ResizeObserver' in window) new ResizeObserver(protectControls).observe(main);
    section.addEventListener('sectionshown', protectControls);
  },
  { once: true }
);
