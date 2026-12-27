(() => {
  const root = document.documentElement;
  const body = document.body;
  const toastEl = document.getElementById('toast');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2500);
  }

  function trackEvent(eventName, params = {}) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
  }

  document.getElementById('year').textContent = new Date().getFullYear();

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  // ================= 0. THEME SWITCHER (LIGHT STUDIO / MIDNIGHT GLASS) =================
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('fa-theme') || 'light';
  root.setAttribute('data-theme', savedTheme);

  function toggleTheme() {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('fa-theme', next);
    showToast(next === 'dark' ? 'Switched to Midnight Glass' : 'Switched to Light Studio');
  }
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  // ================= 1. EDITORIAL STUDIO PRELOADER =================
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderPct = document.getElementById('preloader-pct');
  const preloaderStatus = document.getElementById('preloader-status');

  const duration = reducedMotion ? 100 : 1850;
  const start = performance.now();

  function stepPreloader(now) {
    const raw = Math.min(1, (now - start) / duration);
    const eased = easeOutQuart(raw);
    const value = Math.round(eased * 100);

    preloaderBar.style.width = `${(eased * 100).toFixed(2)}%`;
    preloaderPct.textContent = String(value).padStart(2, '0');

    if (value >= 35 && value < 78) {
      preloaderStatus.textContent = 'Preparing UI components';
    } else if (value >= 78 && value < 100) {
      preloaderStatus.textContent = 'Almost ready';
    } else if (value === 100) {
      preloaderStatus.textContent = 'Welcome';
    }

    if (raw < 1) {
      requestAnimationFrame(stepPreloader);
    } else {
      setTimeout(() => {
        preloader.classList.add('is-leaving');
        setTimeout(() => {
          preloader.classList.add('done');
          body.classList.remove('is-loading');
          body.classList.add('hero-ready');
          setTimeout(() => preloader.classList.add('hidden'), 1000);
        }, 230);
      }, 200);
    }
  }
  requestAnimationFrame(stepPreloader);

  // ================= 2. INTERACTIVE 60FPS DOT-MATRIX CANVAS =================
  const uiCanvas = document.getElementById('ui-canvas');
  const pointer = { x: -9999, y: -9999 };

  if (uiCanvas && !reducedMotion) {
    const ctx = uiCanvas.getContext('2d');
    let cw = 0;
    let ch = 0;
    const gap = 42;

    function resizeUiCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      uiCanvas.width = cw * dpr;
      uiCanvas.height = ch * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeUiCanvas();
    window.addEventListener('resize', resizeUiCanvas);

    function drawDots() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, cw, ch);
        const isDark = root.getAttribute('data-theme') === 'dark';
        const baseColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
        const radius = 165;

        for (let x = gap / 2; x < cw; x += gap) {
          for (let y = gap / 2; y < ch; y += gap) {
            const dx = pointer.x - x;
            const dy = pointer.y - y;
            const dist = Math.hypot(dx, dy);

            if (dist < radius && hasFinePointer) {
              const force = 1 - dist / radius;
              const pull = force * 8;
              const angle = Math.atan2(dy, dx);
              const px = x - Math.cos(angle) * pull;
              const py = y - Math.sin(angle) * pull;
              ctx.beginPath();
              ctx.arc(px, py, 1.3 + force * 1.9, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(124, 58, 237, ${(0.2 + force * 0.55).toFixed(2)})`;
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(x, y, 1.1, 0, Math.PI * 2);
              ctx.fillStyle = baseColor;
              ctx.fill();
            }
          }
        }
      }
      requestAnimationFrame(drawDots);
    }
    requestAnimationFrame(drawDots);
  }

  // ================= 3. CUSTOM PRECISION MAGNETIC CURSOR =================
  const cursorDot = document.getElementById('cursor-dot');
  const cursorRing = document.getElementById('cursor-ring');
  const cursorLabel = document.getElementById('cursor-label');

  if (hasFinePointer && !reducedMotion && cursorDot && cursorRing) {
    body.classList.add('has-cursor');
    let rx = -100;
    let ry = -100;

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      cursorDot.style.left = `${e.clientX}px`;
      cursorDot.style.top = `${e.clientY}px`;
      cursorDot.classList.add('active');
      cursorRing.classList.add('active');
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cursorDot.classList.remove('active');
      cursorRing.classList.remove('active');
      pointer.x = -9999;
      pointer.y = -9999;
    });

    function followRing() {
      rx += (pointer.x - rx) * 0.16;
      ry += (pointer.y - ry) * 0.16;
      cursorRing.style.left = `${rx.toFixed(1)}px`;
      cursorRing.style.top = `${ry.toFixed(1)}px`;
      requestAnimationFrame(followRing);
    }
    requestAnimationFrame(followRing);

    const hoverTargets = [
      { sel: '.project-card', label: 'VIEW' },
      { sel: '.gallery-item', label: 'EXPAND' },
      { sel: '.social-card', label: 'CONNECT' },
      { sel: '.orbit-node', label: 'STACK' },
      { sel: '[data-cursor]', label: null }
    ];

    hoverTargets.forEach(({ sel, label }) => {
      document.querySelectorAll(sel).forEach((el) => {
        el.addEventListener('pointerenter', () => {
          const text = el.dataset.cursor || label;
          if (text) {
            cursorLabel.textContent = text;
            cursorRing.classList.add('cursor-pill');
          } else {
            cursorRing.classList.add('cursor-hover');
          }
        });
        el.addEventListener('pointerleave', () => {
          cursorRing.classList.remove('cursor-pill', 'cursor-hover');
          cursorLabel.textContent = '';
        });
      });
    });

    document.querySelectorAll('a, button, summary').forEach((el) => {
      el.addEventListener('pointerenter', () => {
        if (!cursorRing.classList.contains('cursor-pill')) {
          cursorRing.classList.add('cursor-hover');
        }
      });
      el.addEventListener('pointerleave', () => {
        cursorRing.classList.remove('cursor-hover');
      });
    });
  } else {
    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }, { passive: true });
  }

  // ================= 4. ROTATING HERO ROLE TEXT & ORBIT STAGE INTERACTION =================
  const roleEl = document.getElementById('role-rotator');
  if (roleEl && !reducedMotion) {
    const roles = ['interactive UIs', 'modern websites', 'scalable web apps', 'SaaS products'];
    let roleIdx = 0;
    setInterval(() => {
      roleIdx = (roleIdx + 1) % roles.length;
      roleEl.classList.add('is-switching');
      setTimeout(() => {
        roleEl.textContent = roles[roleIdx];
        roleEl.classList.remove('is-switching');
      }, 280);
    }, 2900);
  }

  const orbitStage = document.getElementById('hero-orbit-stage');
  const orbitRing = document.getElementById('tech-orbit-ring');
  const orbitPill = document.getElementById('orbit-caption-pill');
  const orbitDot = document.getElementById('orbit-caption-dot');
  const orbitText = document.getElementById('orbit-caption-text');

  if (orbitStage && orbitText && orbitDot) {
    const defaultText = 'Hover any icon to inspect stack';
    document.querySelectorAll('.orbit-node').forEach((node) => {
      node.addEventListener('pointerenter', () => {
        const tech = node.dataset.tech || '';
        const color = node.dataset.color || '#7c3aed';
        orbitText.textContent = tech;
        orbitDot.style.background = color;
        orbitDot.style.boxShadow = `0 0 12px ${color}`;
        if (orbitPill) orbitPill.style.borderColor = color;
        if (orbitRing) orbitRing.style.borderColor = color;
      });
      node.addEventListener('pointerleave', () => {
        orbitText.textContent = defaultText;
        orbitDot.style.background = '';
        orbitDot.style.boxShadow = '';
        if (orbitPill) orbitPill.style.borderColor = '';
        if (orbitRing) orbitRing.style.borderColor = '';
      });
    });

    // 2.5D Mouse Depth Parallax inside Hero Orbit Stage
    if (hasFinePointer && !reducedMotion) {
      const depthEls = Array.from(orbitStage.querySelectorAll('[data-depth]'));
      orbitStage.addEventListener('pointermove', (e) => {
        const rect = orbitStage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        depthEls.forEach((el) => {
          const depth = parseFloat(el.dataset.depth) || 10;
          const tx = (nx * depth).toFixed(1);
          const ty = (ny * depth).toFixed(1);
          if (el.classList.contains('orbit-node')) {
            el.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px))`;
          } else {
            el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          }
        });
      }, { passive: true });

      orbitStage.addEventListener('pointerleave', () => {
        depthEls.forEach((el) => {
          el.style.transform = '';
        });
      });
    }
  }

  // ================= 5. KINETIC WORD-SPLIT HEADINGS & STAGGER REVEAL =================
  document.querySelectorAll('.section-head .section-title').forEach((title) => {
    let wordCount = 0;
    Array.from(title.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = node.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const outer = document.createElement('span');
            outer.className = 'word-reveal';
            const inner = document.createElement('span');
            inner.className = 'word-inner';
            inner.style.setProperty('--w-delay', `${(wordCount * 0.055).toFixed(2)}s`);
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
            wordCount += 1;
          }
        });
        node.replaceWith(frag);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const text = node.textContent;
        const outer = document.createElement('span');
        outer.className = 'word-reveal';
        const inner = document.createElement('span');
        inner.className = `word-inner ${node.className}`.trim();
        inner.style.setProperty('--w-delay', `${(wordCount * 0.055).toFixed(2)}s`);
        inner.textContent = text;
        outer.appendChild(inner);
        node.replaceWith(outer);
        wordCount += 1;
      }
    });
  });

  document.querySelectorAll('[data-stagger]').forEach((group) => {
    group.querySelectorAll('.reveal').forEach((child, idx) => {
      child.style.setProperty('--delay', `${(idx * 0.08).toFixed(2)}s`);
    });
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('revealed');

      entry.target.querySelectorAll('[data-count]').forEach((el) => {
        if (el.dataset.done) return;
        el.dataset.done = '1';
        const target = Number(el.dataset.count);
        const startTime = performance.now();
        const animDur = reducedMotion ? 1 : 1100;
        function tickCount(t) {
          const p = Math.min(1, (t - startTime) / animDur);
          el.textContent = Math.round(easeOutQuart(p) * target).toLocaleString('en-US');
          if (p < 1) requestAnimationFrame(tickCount);
        }
        requestAnimationFrame(tickCount);
      });

      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal, .section-head, .hero-metrics').forEach((el) => revealObserver.observe(el));

  const showcaseEl = document.querySelector('.pharnix-showcase');
  if (showcaseEl) {
    const chartObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          showcaseEl.classList.add('chart-drawn');
          chartObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    chartObs.observe(showcaseEl);
  }

  // ================= 6. LUXURY DAMPED SCROLL PARALLAX, MARQUEE SKEW & PROGRESS RING =================
  const scrollBar = document.getElementById('scroll-progress');
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('back-to-top');
  const ringFill = document.getElementById('ring-fill');
  const ringCircumference = 2 * Math.PI * 19;
  const parallaxItems = Array.from(document.querySelectorAll('[data-parallax]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));
  const sections = navLinks.map((a) => document.getElementById(a.dataset.nav)).filter(Boolean);
  const marqueeWrap = document.querySelector('.marquee-wrap');

  let targetScrollY = window.scrollY;
  let smoothScrollY = window.scrollY;
  let rafId = null;

  function renderScrollEffects() {
    smoothScrollY += (targetScrollY - smoothScrollY) * 0.12;
    const velocity = targetScrollY - smoothScrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, targetScrollY / maxScroll));

    scrollBar.style.width = `${(ratio * 100).toFixed(2)}%`;
    ringFill.style.strokeDashoffset = (ringCircumference * (1 - ratio)).toFixed(2);
    navbar.classList.toggle('scrolled', targetScrollY > 40);
    backToTop.classList.toggle('visible', targetScrollY > 360);

    let activeId = '';
    const checkPos = targetScrollY + window.innerHeight * 0.3;
    sections.forEach((sec) => {
      if (sec.offsetTop <= checkPos) activeId = sec.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === activeId);
    });

    if (!reducedMotion && marqueeWrap) {
      const skew = Math.max(-4, Math.min(4, velocity * 0.04));
      marqueeWrap.style.transform = Math.abs(skew) > 0.08 ? `skewX(${skew.toFixed(2)}deg)` : '';
    }

    if (!reducedMotion && window.innerWidth >= 900) {
      parallaxItems.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax) || 0;
        const rect = el.getBoundingClientRect();
        const delta = (smoothScrollY - targetScrollY) * 0.15;
        const offset = ((rect.top - window.innerHeight * 0.42) * speed) + delta * speed * 4;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    }

    if (Math.abs(targetScrollY - smoothScrollY) > 0.4) {
      rafId = requestAnimationFrame(renderScrollEffects);
    } else {
      smoothScrollY = targetScrollY;
      if (marqueeWrap) marqueeWrap.style.transform = '';
      rafId = null;
    }
  }

  window.addEventListener('scroll', () => {
    targetScrollY = window.scrollY;
    if (!rafId) rafId = requestAnimationFrame(renderScrollEffects);
  }, { passive: true });
  renderScrollEffects();

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // ================= 7. SPOTLIGHT CURSOR SHEEN & MAGNETIC BUTTONS =================
  if (!reducedMotion && hasFinePointer) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      }, { passive: true });
    });

    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) * 0.15;
        const y = (e.clientY - (r.top + r.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // ================= 8. SLIDING PILL GLIDE FOR TABS & FILTERS =================
  function setupSlidingPills(containerSelector, itemSelector) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    container.classList.add('has-glide');
    const glide = document.createElement('span');
    glide.className = 'pill-glide';
    glide.setAttribute('aria-hidden', 'true');
    container.prepend(glide);

    function moveGlide(target) {
      if (!target) return;
      glide.style.width = `${target.offsetWidth}px`;
      glide.style.height = `${target.offsetHeight}px`;
      glide.style.transform = `translate3d(${target.offsetLeft}px, ${target.offsetTop}px, 0)`;
    }

    const active = container.querySelector(`${itemSelector}.active`);
    requestAnimationFrame(() => moveGlide(active));
    document.fonts?.ready?.then(() => moveGlide(container.querySelector(`${itemSelector}.active`)));
    window.addEventListener('resize', () => moveGlide(container.querySelector(`${itemSelector}.active`)));

    container.querySelectorAll(itemSelector).forEach((btn) => {
      btn.addEventListener('click', () => moveGlide(btn));
    });
  }

  setupSlidingPills('.tab-switcher', '.tab-btn');
  setupSlidingPills('.filter-bar', '.filter-btn');

  // ================= 9. MOBILE MENU =================
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  mobileBtn.addEventListener('click', () => {
    const isOpen = mobileDrawer.classList.toggle('open');
    mobileBtn.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
  });
  document.querySelectorAll('.drawer-link').forEach((link) => {
    link.addEventListener('click', () => {
      mobileDrawer.classList.remove('open');
      mobileBtn.setAttribute('aria-expanded', 'false');
      mobileDrawer.setAttribute('aria-hidden', 'true');
    });
  });

  // ================= 10. PHARNIX TABS & PROJECT FILTER =================
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', String(b === btn));
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `tab-${target}`);
      });
      if (target === 'capabilities' && showcaseEl) {
        showcaseEl.classList.remove('chart-drawn');
        requestAnimationFrame(() => requestAnimationFrame(() => showcaseEl.classList.add('chart-drawn')));
      }
    });
  });

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.project-card').forEach((card) => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('hidden', !show);
        if (show) card.classList.add('revealed');
      });
    });
  });

  // ================= 11. INSTANT WHATSAPP BRIEF BUILDER =================
  const briefChips = document.querySelectorAll('.brief-chip');
  const briefNameInput = document.getElementById('brief-name');
  const sendWaBriefBtn = document.getElementById('send-wa-brief');
  let selectedService = 'Custom Business Website';

  briefChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      briefChips.forEach((c) => c.classList.toggle('active', c === chip));
      selectedService = chip.dataset.service || 'Custom Website';
    });
  });

  if (sendWaBriefBtn) {
    sendWaBriefBtn.addEventListener('click', () => {
      const note = (briefNameInput?.value || '').trim();
      trackEvent('whatsapp_brief_click', { service: selectedService });
      const msg = note
        ? `Assalam-o-Alaikum Farhan Ali! I'm interested in: ${selectedService}. Details: ${note}`
        : `Assalam-o-Alaikum Farhan Ali! I'd like to discuss: ${selectedService}.`;
      window.open(`https://wa.me/923206457172?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
  }

  // ================= 12. UNIVERSAL COPY BUTTONS WITH CHECKMARK MORPH =================
  function copyText(text, label, btnEl) {
    trackEvent('copy_contact', { label: label || text });
    navigator.clipboard?.writeText(text).then(() => {
      showToast(`Copied ${label || text}`);
      if (btnEl && btnEl.classList.contains('copy-chip')) {
        const span = btnEl.querySelector('span');
        if (span) {
          const prev = span.textContent;
          span.textContent = '✓ Copied';
          setTimeout(() => { span.textContent = prev; }, 1600);
        }
      }
    }).catch(() => {
      showToast(label || text);
    });
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      copyText(btn.dataset.copy, btn.dataset.copyLabel, btn);
    });
  });

  // ================= 13. LIGHTBOX MODAL =================
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');

  document.querySelectorAll('[data-lightbox]').forEach((item) => {
    item.addEventListener('click', () => {
      trackEvent('gallery_open', { image: item.dataset.lightbox });
      lightboxImg.src = item.dataset.lightbox;
      lightboxCaption.textContent = item.dataset.caption || '';
      lightboxModal.classList.add('open');
      lightboxModal.setAttribute('aria-hidden', 'false');
    });
  });

  // Track outbound social & CTA clicks in GA4
  document.querySelectorAll('.social-open-btn, .project-links a, .hero-cta a, .phone-callout-number').forEach((link) => {
    link.addEventListener('click', () => {
      const brand = link.closest('.social-card')?.dataset.brand || 'link';
      trackEvent('outbound_click', { destination: link.getAttribute('href'), brand });
    });
  });

  function closeLightbox() {
    lightboxModal.classList.remove('open');
    lightboxModal.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
  lightboxModal.addEventListener('click', (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  // ================= 14. COMMAND PALETTE (Ctrl+K) =================
  const cmdModal = document.getElementById('cmd-modal');
  const cmdInput = document.getElementById('cmd-input');
  const cmdList = document.getElementById('cmd-list');

  const commands = [
    { label: 'Visit PharNix.com (Official Site)', hint: 'External', action: () => window.open('https://pharnix.com', '_blank', 'noopener') },
    { label: 'Chat on WhatsApp (+92 320 6457172)', hint: 'Direct', action: () => window.open('https://wa.me/923206457172', '_blank', 'noopener') },
    { label: 'YouTube (@pharnixpro)', hint: 'Social', action: () => window.open('https://www.youtube.com/@pharnixpro', '_blank', 'noopener') },
    { label: 'Facebook (farhan.pharnix)', hint: 'Social', action: () => window.open('https://www.facebook.com/farhan.pharnix', '_blank', 'noopener') },
    { label: 'Pinterest (@farhanali_pharnix)', hint: 'Social', action: () => window.open('https://www.pinterest.com/farhanali_pharnix', '_blank', 'noopener') },
    { label: 'GitHub (dev-farhanali)', hint: 'Code', action: () => window.open('https://github.com/dev-farhanali', '_blank', 'noopener') },
    { label: 'Toggle Light / Midnight Theme', hint: 'Theme', action: toggleTheme },
    { label: 'Jump to PharNix Showcase', hint: '#pharnix', action: () => { location.hash = '#pharnix'; } },
    { label: 'Jump to Work & Projects', hint: '#work', action: () => { location.hash = '#work'; } },
    { label: 'Jump to Gallery', hint: '#gallery', action: () => { location.hash = '#gallery'; } },
    { label: 'Jump to Social Links', hint: '#socials', action: () => { location.hash = '#socials'; } },
    { label: 'Copy Email (farhan@pharnix.com)', hint: 'Clipboard', action: () => copyText('farhan@pharnix.com', 'farhan@pharnix.com') }
  ];

  function renderCommands(q = '') {
    const query = q.trim().toLowerCase();
    cmdList.innerHTML = '';
    commands.filter((c) => c.label.toLowerCase().includes(query)).forEach((cmd) => {
      const li = document.createElement('li');
      li.className = 'cmd-item';
      li.innerHTML = `<span>${cmd.label}</span><span>${cmd.hint}</span>`;
      li.addEventListener('click', () => {
        closeCmd();
        cmd.action();
      });
      cmdList.appendChild(li);
    });
  }

  function openCmd() {
    cmdModal.classList.add('open');
    cmdModal.setAttribute('aria-hidden', 'false');
    cmdInput.value = '';
    renderCommands('');
    setTimeout(() => cmdInput.focus(), 40);
  }

  function closeCmd() {
    cmdModal.classList.remove('open');
    cmdModal.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('cmd-trigger').addEventListener('click', openCmd);
  document.getElementById('cmd-close').addEventListener('click', closeCmd);
  cmdModal.addEventListener('click', (e) => {
    if (e.target === cmdModal) closeCmd();
  });
  cmdInput.addEventListener('input', (e) => renderCommands(e.target.value));

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      cmdModal.classList.contains('open') ? closeCmd() : openCmd();
    }
    if (e.key === 'Escape') {
      closeCmd();
      closeLightbox();
    }
  });
})();
