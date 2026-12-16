const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  nav?.classList.toggle('is-open', !isOpen);
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });
});

const revealTargets = document.querySelectorAll(
  '.feature-card, .discover-card, .privacy-points article, .install-step, .faq-item'
);
revealTargets.forEach((element, index) => {
  element.classList.add('reveal');
  element.style.transitionDelay = `${(index % 4) * 65}ms`;
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealTargets.forEach((element) => observer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
}

// ── Character Showcase Horizontal Selector (Display-Only Preview: 3 Classic + 2 Holo) ──
(function initShowcaseCarousel() {
  const carousel = document.getElementById('showcaseCarousel');
  const stage = document.getElementById('scStage');
  const prevBtn = document.getElementById('scPrevBtn');
  const nextBtn = document.getElementById('scNextBtn');
  const statusLine = document.getElementById('scStatusLine');
  const dotsWrap = document.getElementById('scDots');
  if (!carousel || !stage) return;

  const cards = Array.from(stage.querySelectorAll('.sc-card'));
  const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.sc-dot')) : [];
  const total = cards.length;
  if (!total) return;

  // Start centered on index 2 (Miel Crema) so all 5 cards fan out symmetrically [-2, -1, 0, +1, +2]
  let activeIndex = 2;
  let dragOffsetPx = 0;
  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0;

  function shortestOffset(idx, center) {
    let diff = idx - center;
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  }

  function layout(extraOffset = 0) {
    const narrow = window.innerWidth <= 760;
    const step1 = narrow ? 150 : 210;
    const step2 = narrow ? 250 : 388;

    cards.forEach((card, idx) => {
      const raw = shortestOffset(idx, activeIndex) + extraOffset;
      const abs = Math.abs(raw);
      const sign = raw < 0 ? -1 : 1;

      let tx;
      if (abs <= 1) {
        tx = raw * step1;
      } else if (abs <= 2) {
        tx = sign * (step1 + (abs - 1) * (step2 - step1));
      } else {
        tx = sign * (step2 + (abs - 2) * 120);
      }

      const scale = abs <= 1
        ? 1.05 - abs * 0.21
        : Math.max(0.64, 0.84 - (abs - 1) * 0.14);
      const rotY = Math.max(-24, Math.min(24, -raw * 11));
      const ty = abs * (narrow ? 8 : 11);
      const opacity = abs > 2.25 ? 0 : (abs <= 1 ? 1 - abs * 0.12 : Math.max(0.35, 0.88 - (abs - 1) * 0.34));
      const zIndex = Math.round(20 - abs * 5);

      const prevRaw = card._prevRaw;
      const wrapped = extraOffset === 0 && typeof prevRaw === 'number' && Math.abs(raw - prevRaw) > 2.2;
      card._prevRaw = raw;

      if (wrapped) {
        card.style.transition = 'none';
      }

      card.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(1)}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(zIndex);

      if (wrapped) {
        void card.offsetWidth;
        card.style.transition = '';
      }

      const rounded = Math.round(Math.abs(raw));
      card.classList.toggle('is-active', rounded === 0 && extraOffset === 0);
      card.classList.toggle('is-side', rounded === 1);
      card.classList.toggle('is-far', rounded >= 2);
      card.setAttribute('aria-current', idx === activeIndex ? 'true' : 'false');
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === activeIndex);
      dot.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');
    });

    const activeCard = cards[activeIndex];
    if (statusLine && activeCard) {
      const name = activeCard.dataset.name || '';
      const rarity = activeCard.dataset.rarity || '';
      statusLine.textContent = `${activeIndex + 1} / ${total} · ${name} · ${rarity}`;
    }
  }

  function step(delta) {
    activeIndex = (activeIndex + delta + total) % total;
    layout(0);
  }

  function goTo(idx) {
    activeIndex = ((idx % total) + total) % total;
    layout(0);
  }

  prevBtn?.addEventListener('click', () => step(-1));
  nextBtn?.addEventListener('click', () => step(1));

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => goTo(idx));
  });

  // Clicking a side card slides it into the center (display-only: clicking center card does nothing)
  cards.forEach((card, idx) => {
    card.addEventListener('click', () => {
      if (dragMoved) return;
      if (idx !== activeIndex) goTo(idx);
    });

    // 3D Mouse Tilt + Holographic Chrome Sheen on hover
    card.addEventListener('pointermove', (e) => {
      if (dragging || idx !== activeIndex) return;
      const rect = card.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const rx = (0.5 - ny) * 16;
      const ry = (nx - 0.5) * 18;
      card.classList.add('is-tilting');
      card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      card.style.setProperty('--ty', '-5px');
      card.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
      card.style.setProperty('--foil-x', `${(10 + nx * 80).toFixed(1)}%`);
      card.style.setProperty('--foil-y', `${(10 + ny * 80).toFixed(1)}%`);
    });

    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
      card.style.removeProperty('--ty');
    });
  });

  // Smooth horizontal drag / swipe support
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragOffsetPx = 0;
    stage.classList.add('is-dragging');
    stage.setPointerCapture?.(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dragOffsetPx = e.clientX - dragStartX;
    if (Math.abs(dragOffsetPx) > 8) dragMoved = true;
    const stepPx = window.innerWidth <= 760 ? 150 : 210;
    layout(Math.max(-1.6, Math.min(1.6, dragOffsetPx / stepPx)));
  });

  const finishDrag = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    const threshold = window.innerWidth <= 760 ? 42 : 58;
    if (dragOffsetPx <= -threshold) step(1);
    else if (dragOffsetPx >= threshold) step(-1);
    else layout(0);
    setTimeout(() => { dragMoved = false; }, 40);
  };

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);

  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  window.addEventListener('resize', () => layout(0));
  layout(0);
})();

// ── Automatic Direct Download from Latest GitHub Release (No Redirect) ───────
(function initDirectDownload() {
  const REPO = 'Whisgaray/MirrorCat';
  const CACHE_KEY = 'mirrorcat_latest_release_v1';
  const CACHE_TTL_MS = 10 * 60 * 1000;
  const FALLBACK = {
    version: 'v1.22.1',
    fileName: 'MirrorCat-Setup-1.22.1.exe',
    url: 'https://github.com/Whisgaray/MirrorCat/releases/download/1.22.1/MirrorCat-Setup-1.22.1.exe',
  };

  const links = Array.from(document.querySelectorAll('[data-direct-download]'));
  if (!links.length) return;

  const versionEls = Array.from(document.querySelectorAll('[data-release-version]'));
  const filenameEls = Array.from(document.querySelectorAll('[data-release-filename]'));

  let activeRelease = { ...FALLBACK };

  function applyRelease(info) {
    if (!info || !info.url) return;
    activeRelease = info;
    links.forEach((link) => {
      link.href = info.url;
      if (info.fileName) link.setAttribute('download', info.fileName);
    });
    if (info.version) {
      versionEls.forEach((el) => { el.textContent = info.version; });
    }
    if (info.fileName) {
      filenameEls.forEach((el) => { el.textContent = info.fileName; });
    }
  }

  function readCache() {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.url && (Date.now() - (parsed.savedAt || 0)) < CACHE_TTL_MS) {
        return parsed;
      }
    } catch (_) {}
    return null;
  }

  function writeCache(info) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...info, savedAt: Date.now() }));
    } catch (_) {}
  }

  async function resolveLatestRelease() {
    const cached = readCache();
    if (cached) {
      applyRelease(cached);
      return cached;
    }
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) return activeRelease;
      const data = await res.json();
      const assets = Array.isArray(data?.assets) ? data.assets : [];
      const exe = assets.find((a) => /\.exe$/i.test(a.name) && /setup/i.test(a.name))
        || assets.find((a) => /\.exe$/i.test(a.name));
      if (exe && exe.browser_download_url) {
        const rawTag = String(data.tag_name || FALLBACK.version).trim();
        const info = {
          version: rawTag.startsWith('v') ? rawTag : `v${rawTag}`,
          fileName: exe.name || FALLBACK.fileName,
          url: exe.browser_download_url,
        };
        applyRelease(info);
        writeCache(info);
        return info;
      }
    } catch (_) {}
    return activeRelease;
  }

  const readyPromise = resolveLatestRelease();

  links.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (link.dataset.downloading === '1') return;
      link.dataset.downloading = '1';
      const originalHtml = link.innerHTML;
      link.innerHTML = 'Iniciando descarga… <span aria-hidden="true">↓</span>';

      // Wait briefly if latest release lookup is still in flight, then trigger silent file download
      const timeout = new Promise((resolve) => setTimeout(() => resolve(activeRelease), 1200));
      Promise.race([readyPromise, timeout]).then((info) => {
        const target = info && info.url ? info : activeRelease;
        const a = document.createElement('a');
        a.href = target.url;
        if (target.fileName) a.download = target.fileName;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();

        setTimeout(() => {
          link.innerHTML = originalHtml;
          delete link.dataset.downloading;
        }, 2200);
      });
    });
  });
})();
