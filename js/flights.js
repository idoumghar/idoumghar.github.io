// My Flight Log

document.getElementById('flights').addEventListener(
  'sectioninit',
  () => {
    const section = document.getElementById('flights');
    const grid = section.querySelector('.flights-grid');
    const main = section.querySelector('.fl-main');
    const strip = main.querySelector('.fl-strip');
    const visual = main.querySelector('.fl-visual');
    const dialog = section.querySelector('#flight-viewer');
    const hasViewer = typeof dialog.showModal === 'function';
    const videoFile = (link) => /\.(mp4|webm|mov|m4v)$/i.test(link.pathname);
    const imageFile = (link) => /\.(webp|jpe?g|png|avif|gif|svg)$/i.test(link.pathname);
    const browse = main.querySelector('.fl-browse');
    const range = browse.querySelector('.fl-range');
    const newer = browse.querySelector('.fl-newer');
    const older = browse.querySelector('.fl-older');
    const groupSize = 8;
    let groupStart = 0;
    let visible = [];
    let entries = [];
    let active;

    function icon(name) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      const use = document.createElementNS(ns, 'use');
      svg.setAttribute('class', 'fl-icon');
      svg.setAttribute('aria-hidden', 'true');
      use.setAttribute('href', '#fl-' + name);
      svg.append(use);
      return svg;
    }

    // Compare the written date and optional time, independently of the visitor's time zone.
    function flightTime(date) {
      const value = date?.dateTime.trim() || '';
      if (!/^\d{4}-\d{2}-\d{2}(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?$/.test(value))
        return -Infinity;
      const time = Date.parse(value.length === 10 ? value : value + 'Z');
      // Reject invalid dates such as February 30, which Date.parse may roll into March.
      return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value.slice(0, 10)
        ? time
        : -Infinity;
    }

    // The HTML articles are the only source for both the panorama and the file viewer.
    function readFlight(card, order) {
      const links = Array.from(card.querySelectorAll('.flight-links a[href]'));
      const cover = card.querySelector('.flight-cover[href]') || links[0];
      const title = card.querySelector('.title span')?.textContent.trim();
      if (!cover || !title) return null;
      const date = card.querySelector('time');
      const meta = card.querySelector('.flight-meta > div')?.cloneNode(true);
      meta?.querySelector('time')?.remove();
      const files = links.filter((link) => imageFile(link) || videoFile(link));
      if (!files.some((link) => link.href === cover.href) && (imageFile(cover) || videoFile(cover))) {
        files.unshift(cover);
      }
      const preview = cover.querySelector('video');
      const image = cover.querySelector('img');
      const stillUrl = preview?.dataset.poster || preview?.getAttribute('poster');
      const poster = stillUrl || image?.getAttribute('src');
      return {
        card,
        title,
        cover,
        links,
        files,
        date,
        order,
        when: flightTime(date),
        route: card.querySelector('.flight-codes')?.textContent.trim() || '',
        duration: meta?.textContent.trim().replace(/^[·•]\s*/, '') || '',
        aircraft: card.querySelector('.flight-meta > div:nth-child(2)')?.textContent.trim() || '',
        story: card.querySelector('.description'),
        poster: poster || (imageFile(cover) ? cover.href : ''),
        stillUrl,
        thumbnailUrl: cover.dataset.thumb,
        fallback: image?.getAttribute('src'),
        frame: Number(preview?.dataset.frame ?? 1),
        collection: links.some((a) => a.href === cover.href && a.textContent.trim() === 'Photos'),
      };
    }

    function picture(flight, small = false) {
      if (flight.still) {
        const canvas = document.createElement('canvas');
        canvas.width = flight.still.width;
        canvas.height = flight.still.height;
        canvas.setAttribute('aria-hidden', 'true');
        canvas.getContext('2d').drawImage(flight.still, 0, 0);
        return canvas;
      }
      if (!flight.poster) return icon('plane');
      const img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      if (flight.stillUrl || (small && flight.thumbnailUrl)) {
        img.addEventListener(
          'error',
          () => {
            if (flight.fallback) img.src = flight.fallback;
          },
          { once: true }
        );
      }
      img.src = (small && flight.thumbnailUrl) || flight.poster;
      if (flight.collection) img.className = 'fl-collection';
      return img;
    }

    // Decode one frame per visible video, then release the decoder. Keep the original
    // fallback picture if the browser cannot seek or decode this format.
    function loadStill(flight) {
      if (
        section.hidden ||
        flight.stillUrl ||
        !videoFile(flight.cover) ||
        flight.still ||
        flight.loading
      )
        return;
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      flight.loading = video;
      function release() {
        video.onloadedmetadata = video.onseeked = video.onloadeddata = video.onerror = null;
        video.removeAttribute('src');
        video.load();
        flight.loading = null;
        flight.cancelPreview = null;
      }
      flight.cancelPreview = release;
      video.onerror = release;
      video.onloadedmetadata = () => {
        const requested = Number.isFinite(flight.frame) ? Math.max(0, flight.frame) : 1;
        const seconds = requested < video.duration ? requested : 0;
        function capture() {
          try {
            if (!video.videoWidth || !video.videoHeight || !flight.thumbnail.isConnected) return;
            const frame = document.createElement('canvas');
            const scale = Math.min(1, 960 / video.videoWidth, 720 / video.videoHeight);
            frame.width = Math.round(video.videoWidth * scale);
            frame.height = Math.round(video.videoHeight * scale);
            frame.setAttribute('aria-hidden', 'true');
            frame.getContext('2d').drawImage(video, 0, 0, frame.width, frame.height);
            flight.still = frame;
            flight.thumbnail.replaceChildren(frame);
            if (flight === active)
              visual.querySelector('.fl-hero').firstElementChild.replaceWith(picture(flight));
          } finally {
            release();
          }
        }
        if (seconds > 0) {
          video.onseeked = capture;
          video.currentTime = seconds;
        } else if (video.readyState >= 2) {
          capture();
        } else {
          video.onloadeddata = capture;
          video.preload = 'auto';
        }
      };
      video.src = flight.cover.href;
    }

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (changes) => {
              for (const change of changes) {
                if (!change.isIntersecting) continue;
                observer.unobserve(change.target);
                const flight = visible.find((item) => item.thumbnail === change.target);
                if (flight) loadStill(flight);
              }
            },
            { rootMargin: '350px' }
          )
        : null;

    function makeLink(original, classes) {
      const link = original.cloneNode(false);
      link.removeAttribute('id');
      link.className = classes;
      if (hasViewer && (imageFile(link) || videoFile(link)))
        link.setAttribute('aria-haspopup', 'dialog');
      return link;
    }

    function documentLink(source) {
      const link = makeLink(source, 'fl-file');
      const label = source.textContent.trim();
      const type = videoFile(source)
        ? 'video'
        : /SDVFR/i.test(label)
          ? 'map'
          : /VAC/i.test(label) || !imageFile(source)
            ? 'chart'
            : 'photo';
      link.append(icon(type), label || source.title);
      return link;
    }

    function select(flight) {
      if (!visible.includes(flight)) {
        const start = Math.floor(entries.indexOf(flight) / groupSize) * groupSize;
        showGroup(start);
      }
      active = flight;
      for (const item of visible) item.thumbnail.setAttribute('aria-pressed', String(item === flight));
      const hero = makeLink(flight.cover, 'fl-shot fl-hero');
      const isVideo = videoFile(flight.cover);
      const badge = document.createElement('span');
      badge.className = isVideo ? 'fl-action' : 'fl-action fl-enlarge';
      badge.append(icon(isVideo ? 'play' : 'expand'));
      const overlay = document.createElement('span');
      overlay.className = 'fl-overlay';
      const title = document.createElement('b');
      title.textContent = flight.title;
      const codes = document.createElement('span');
      codes.textContent = flight.route;
      overlay.append(title, codes);
      hero.append(picture(flight), badge, overlay);
      visual.replaceChildren(hero);
      const meta = main.querySelector('.fl-meta');
      meta.replaceChildren();
      function detail(type, value) {
        if (!value) return;
        const tag = document.createElement('span');
        if (type === 'plane') tag.className = 'fl-aircraft';
        tag.append(icon(type), value);
        meta.append(tag);
      }
      detail('calendar', flight.date?.cloneNode(true));
      detail('clock', flight.duration);
      detail('plane', flight.aircraft);
      const story = flight.story?.cloneNode(true);
      main.querySelector('.fl-story').replaceChildren(...(story ? story.childNodes : []));
      main.querySelector('.fl-links').replaceChildren(...flight.links.map(documentLink));
      if (
        !flight.stillUrl &&
        videoFile(flight.cover) &&
        !main.hidden &&
        main.getBoundingClientRect().top < innerHeight + 350
      )
        loadStill(flight);
    }

    // Keep the last row balanced, even if a flight is inserted in the middle.
    function layout() {
      if (section.hidden) return;
      const width = strip.clientWidth;
      if (!width || !entries.length) return;
      const gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
      const minimum = width > 580 ? 80 : width > 475 ? 60 : width <= 266 ? 54 : 44;
      const capacity = Math.max(1, Math.floor((width + gap) / (minimum + gap)));
      const size = Math.min(entries.length, groupSize);
      const rows = Math.ceil(size / capacity);
      strip.style.setProperty('--columns', Math.ceil(size / rows));
      avoidOverlap();
    }

    function avoidOverlap() {
      if (section.hidden) return;
      const bounds = main.getBoundingClientRect();
      const corner =
        bounds.right > innerWidth - 65 &&
        bounds.bottom > innerHeight - 65 &&
        bounds.top < innerHeight - 12;
      section.classList.toggle('fl-at-corner', corner);
    }

    function showGroup(start) {
      observer?.disconnect();
      for (const previous of visible) {
        previous.cancelPreview?.();
        previous.still = null;
        previous.thumbnail = null;
      }
      groupStart = start;
      visible = entries.slice(start, start + groupSize);
      const buttons = visible.map((flight) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'fl-thumb';
        button.title = flight.title;
        button.setAttribute('aria-label', flight.title);
        button.addEventListener('click', () => select(flight));
        button.append(picture(flight, true));
        flight.thumbnail = button;
        return button;
      });
      strip.replaceChildren(...buttons);
      range.value = String(start);
      newer.disabled = start === 0;
      older.disabled = start + groupSize >= entries.length;
      layout();
      for (const flight of visible) {
        if (flight.stillUrl || !videoFile(flight.cover)) continue;
        if (observer) observer.observe(flight.thumbnail);
        else loadStill(flight);
      }
    }

    function goToGroup(start) {
      if (!entries[start]) return;
      const control = document.activeElement;
      select(entries[start]);
      if ((control === newer && newer.disabled) || (control === older && older.disabled)) {
        range.focus({ preventScroll: true });
      }
    }
    newer.addEventListener('click', () => goToGroup(groupStart - groupSize));
    older.addEventListener('click', () => goToGroup(groupStart + groupSize));
    range.addEventListener('change', () => goToGroup(Number(range.value)));

    function refresh() {
      const formerNewest = entries[0]?.card;
      const current = active?.card;
      entries = Array.from(grid.querySelectorAll(':scope > article'), readFlight).filter(Boolean);
      // Latest first. Equal timestamps use the last leg in the HTML. Undated entries stay at the end.
      entries.sort(
        (a, b) => b.when - a.when || (Number.isFinite(a.when) ? b.order - a.order : a.order - b.order)
      );
      const newest = entries[0];
      const keep = newest?.card === formerNewest && entries.find((flight) => flight.card === current);
      main.hidden = !newest;
      grid.parentElement.hidden = Boolean(newest);
      browse.hidden = entries.length <= groupSize;
      range.replaceChildren();
      if (!newest) {
        active = null;
        showGroup(0);
        visual.replaceChildren();
        section.classList.remove('fl-at-corner');
        return;
      }
      if (!browse.hidden) {
        const options = document.createDocumentFragment();
        for (let start = 0; start < entries.length; start += groupSize) {
          const end = Math.min(start + groupSize, entries.length);
          const label = start + 1 === end ? 'Flight ' + end : 'Flights ' + (start + 1) + '–' + end;
          options.append(new Option(label + ' of ' + entries.length, String(start)));
        }
        range.append(options);
      }
      select(keep || newest);
    }

    strip.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const i = entries.findIndex((item) => item.thumbnail === event.target);
      if (i < 0) return;
      const last = entries.length - 1;
      const keys = {
        ArrowLeft: i === 0 ? last : i - 1,
        ArrowRight: i === last ? 0 : i + 1,
        Home: 0,
        End: last,
      };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      const next = entries[keys[event.key]];
      select(next);
      next.thumbnail.focus({ preventScroll: true });
      const bounds = next.thumbnail.getBoundingClientRect();
      if (bounds.top < 82 || bounds.bottom > innerHeight)
        next.thumbnail.scrollIntoView({ block: 'nearest' });
    });
    refresh();
    new MutationObserver(refresh).observe(grid, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['datetime'],
    });
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(main);
    section.addEventListener('sectionshown', () => {
      layout();
      if (active && !active.stillUrl) loadStill(active);
    });
    window.addEventListener('scroll', avoidOverlap, { passive: true });
    for (const name of ['resize', 'pageshow']) window.addEventListener(name, layout, { passive: true });

    // Keep native links available for browsers without the dialog element.
    if (!hasViewer) return;
    const stage = dialog.querySelector('.flight-stage');
    let files = [],
      index = 0;
    function clear() {
      const video = stage.querySelector('video');
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      stage.replaceChildren();
    }
    function show(n) {
      clear();
      index = (n + files.length) % files.length;
      const link = files[index];
      const caption = link.title || link.getAttribute('aria-label') || link.textContent.trim();
      const isVideo = videoFile(link);
      const media = document.createElement(isVideo ? 'video' : 'img');
      if (isVideo) {
        media.controls = true;
        media.playsInline = true;
        media.setAttribute('aria-label', caption);
      } else media.alt = caption;
      media.src = link.href;
      stage.append(media);
      dialog.querySelector('#flight-caption').textContent = caption;
      dialog.querySelector('.flight-open').href = link.href;
      dialog.querySelector('.flight-position').textContent = index + 1 + ' / ' + files.length;
      if (!dialog.open) dialog.showModal();
      if (isVideo)
        media.play().catch(() => {
          /* Native controls remain available. */
        });
    }
    main.addEventListener('click', (event) => {
      const link = event.target.closest('a.fl-hero, a.fl-file');
      if (
        !link ||
        event.defaultPrevented ||
        event.button ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const at = active.files.findIndex((file) => file.href === link.href);
      if (at < 0) return;
      event.preventDefault();
      files = active.files;
      show(at);
    });
    dialog.querySelector('.flight-close').onclick = () => dialog.close();
    dialog.querySelector('.flight-prev').onclick = () => show(index - 1);
    dialog.querySelector('.flight-next').onclick = () => show(index + 1);
    dialog.addEventListener('close', clear);
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'VIDEO' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(index + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
  },
  { once: true }
);
