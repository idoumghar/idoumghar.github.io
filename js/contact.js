// Contact

document.getElementById('contact').addEventListener(
  'sectioninit',
  () => {
    const root = document.getElementById('contact');
    function contactLink(button) {
      const phone = button.dataset.method === 'phone';
      const value = Array.from(button.dataset.value, (c) =>
        String.fromCharCode(c.charCodeAt(0) - 1)
      ).join('');
      const a = document.createElement('a');
      a.id = button.id.replace('show-', '');
      a.href = phone ? 'tel:' + value.replace(/\s/g, '') : 'mailto:' + value;
      a.textContent = value;
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg'),
        use = document.createElementNS(ns, 'use');
      svg.setAttribute('class', 'cx-icon');
      svg.setAttribute('aria-hidden', 'true');
      use.setAttribute('href', '#cx-go');
      svg.append(use);
      a.append(svg);
      return a;
    }

    for (const action of root.querySelectorAll('[data-channel]')) {
      const button = action.querySelector('[data-method]');
      const disclosed = action.querySelector('.cx-disclosed');
      const target = disclosed.querySelector('.cx-target');
      const close = disclosed.querySelector('.cx-close');
      const hide = () => {
        target.replaceChildren();
        disclosed.hidden = true;
        button.hidden = false;
      };
      button.hidden = false;
      button.addEventListener('click', (e) => {
        if (!e.isTrusted) return;
        const link = contactLink(button);
        target.replaceChildren(link);
        button.hidden = true;
        disclosed.hidden = false;
        link.focus({ preventScroll: true });
      });
      close.addEventListener('click', () => {
        hide();
        button.focus({ preventScroll: true });
      });
      window.addEventListener('pagehide', hide);
    }

    // Keep the floating arrow clear of the contact buttons when details expand.
    const actions = root.querySelector('.cx-actions');
    function protectContactControls() {
      if (root.hidden) return;
      const rect = actions.getBoundingClientRect();
      const corner =
        rect.right > innerWidth - 65 && rect.bottom > innerHeight - 65 && rect.top < innerHeight - 12;
      root.classList.toggle('cx-at-corner', corner);
    }
    for (const name of ['scroll', 'resize', 'pageshow']) {
      window.addEventListener(name, protectContactControls, { passive: true });
    }
    if ('ResizeObserver' in window) new ResizeObserver(protectContactControls).observe(actions);
    root.addEventListener('sectionshown', protectContactControls);
  },
  { once: true }
);
