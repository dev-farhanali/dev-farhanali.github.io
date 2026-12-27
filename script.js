(() => {
  const body = document.body;
  const toastEl = document.getElementById('toast');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  document.getElementById('year').textContent = new Date().getFullYear();

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  // ================= 1. EDITORIAL STUDIO PRELOADER =================
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderPct = document.getElementById('preloader-pct');
  const preloaderStatus = document.getElementById('preloader-status');

  const duration = reducedMotion ? 100 : 1900;
  const start = performance.now();

  function stepPreloader(now) {
    const raw = Math.min(1, (now - start) / duration);
    const eased = easeOutQuart(raw);
    const value = Math.round(eased * 100);

    preloaderBar.style.width = `${(eased * 100).toFixed(2)}%`;
    preloaderPct.textContent = String(value).padStart(2, '0');

    if (value >= 35 && value < 78) {
      preloaderStatus.textContent = 'Loading PharNix showcase';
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
        }, 240);
      }, 220);
    }
  }
  requestAnimationFrame(stepPreloader);

  // ================= 2. STAGGERED SCROLL REVEAL & COUNTERS =================
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    group.querySelectorAll('.reveal').forEach((child, idx) => {
      child.style.setProperty('--delay', `${(idx * 0.08).toFixed(2)}s`);
    });
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('revealed');

      // Animated counters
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

  document.querySelectorAll('.reveal, .hero-metrics').forEach((el) => revealObserver.observe(el));

  // Trigger SVG chart draw when Pharnix showcase becomes visible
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

  // ================= 3. LUXURY DAMPED SCROLL PARALLAX, NAVBAR & BACK-TO-TOP =================
  const scrollBar = document.getElementById('scroll-progress');
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('back-to-top');
  const ringFill = document.getElementById('ring-fill');
  const ringCircumference = 2 * Math.PI * 19; // ~119.38
  const parallaxItems = Array.from(document.querySelectorAll('[data-parallax]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));
  const sections = navLinks.map((a) => document.getElementById(a.dataset.nav)).filter(Boolean);

  let targetScrollY = window.scrollY;
  let smoothScrollY = window.scrollY;
  let rafId = null;

  function renderScrollEffects() {
    smoothScrollY += (targetScrollY - smoothScrollY) * 0.12;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, targetScrollY / maxScroll));

    // Top bar & progress ring
    scrollBar.style.width = `${(ratio * 100).toFixed(2)}%`;
    ringFill.style.strokeDashoffset = (ringCircumference * (1 - ratio)).toFixed(2);
    navbar.classList.toggle('scrolled', targetScrollY > 40);
    backToTop.classList.toggle('visible', targetScrollY > 360);

    // Scroll-spy active nav item
    let activeId = '';
    const checkPos = targetScrollY + window.innerHeight * 0.3;
    sections.forEach((sec) => {
      if (sec.offsetTop <= checkPos) activeId = sec.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === activeId);
    });

    // Silky damped parallax on desktop (preserves horizontal centering for hero-cutout-img)
    if (!reducedMotion && window.innerWidth >= 900) {
      parallaxItems.forEach((el) => {
        const speed = parseFloat(el.dataset.parallax) || 0;
        const rect = el.getBoundingClientRect();
        const delta = (smoothScrollY - targetScrollY) * 0.15;
        const offset = ((rect.top - window.innerHeight * 0.42) * speed) + delta * speed * 4;
        if (el.classList.contains('hero-cutout-img')) {
          el.style.transform = `translate3d(-50%, ${offset.toFixed(1)}px, 0)`;
        } else {
          el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
        }
      });
    }

    if (Math.abs(targetScrollY - smoothScrollY) > 0.4) {
      rafId = requestAnimationFrame(renderScrollEffects);
    } else {
      smoothScrollY = targetScrollY;
      rafId = null;
    }
  }

  window.addEventListener('scroll', () => {
    targetScrollY = window.scrollY;
    if (!rafId) {
      rafId = requestAnimationFrame(renderScrollEffects);
    }
  }, { passive: true });
  renderScrollEffects();

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // ================= 4. SPOTLIGHT CURSOR SHEEN & MAGNETIC BUTTONS =================
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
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
        const x = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const y = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // ================= 5. MOBILE MENU =================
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

  // ================= 6. PHARNIX TABS & PROJECT FILTER =================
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

  // ================= 7. UNIVERSAL COPY BUTTONS =================
  function copyText(text, label) {
    navigator.clipboard?.writeText(text).then(() => {
      showToast(`Copied ${label || text}`);
    }).catch(() => {
      showToast(label || text);
    });
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      copyText(btn.dataset.copy, btn.dataset.copyLabel);
    });
  });

  // ================= 8. LIGHTBOX MODAL =================
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');

  document.querySelectorAll('[data-lightbox]').forEach((item) => {
    item.addEventListener('click', () => {
      lightboxImg.src = item.dataset.lightbox;
      lightboxCaption.textContent = item.dataset.caption || '';
      lightboxModal.classList.add('open');
      lightboxModal.setAttribute('aria-hidden', 'false');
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

  // ================= 9. COMMAND PALETTE (Ctrl+K) =================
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
