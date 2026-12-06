(() => {
  'use strict';

  const CONFIG = {
    // Confirmar: el footer y legales usan +57 300 452 0993.
    whatsappNumber: '573004520993',
    whatsappText: 'Hola FinanWorld, quisiera información sobre crédito de libranza. Mi nombre es:',
    contactEndpoint: '/api/contact',
    contactTimeoutMs: 15000,
    email: 'Gerencia@finanworld.com'
  };

  const ALLIES = [
    ['Porvenir', 'porvenir'],
    ['Colpensiones', 'colpensiones'],
    ['Protección', 'proteccion'],
    ['Colfondos', 'colfondos'],
    ['Seguros Bolívar', 'seguros_bolivar'],
    ['Seguros Alfa', 'seguros_alfa'],
    ['Skandia', 'skandia'],
    ['Old Mutual', 'old_mutual'],
    ['Acueducto de Bogotá', 'acueducto'],
    ['Mapfre', 'mapfre'],
    ['Fopep', 'fopep'],
    ['Fiduprevisora', 'fiduprevisora'],
    ['Global Seguros', 'global_seguros'],
    ['BBVA Seguros', 'bbva_seguros'],
    ['Casur', 'casur'],
    ['Asulado', 'asulado'],
    ['ARL Sura', 'arl_sura'],
    ['Ecopetrol', 'ecopetrol'],
    ['FoNCEP', 'foncep'],
    ['Cremil', 'cremil'],
    ['Fondo de Pasivo Social', 'fondo_de_pasivo_social']
  ];

  const $ = id => document.getElementById(id);

  // Aísla errores: si un bloque falla, los demás siguen funcionando.
  const safely = (name, fn) => {
    try {
      fn();
    } catch (error) {
      console.error(`[FinanWorld] Error en ${name}:`, error);
    }
  };

  // Skeleton mientras carga la imagen; si falla, se oculta.
  const trackImage = img => {
    const markLoaded = () => img.classList.remove('img-loading');
    const markFailed = () => {
      img.classList.remove('img-loading');
      img.classList.add('img-failed');
    };

    if (img.complete) {
      if (img.naturalWidth > 0) markLoaded();
      else markFailed();
      return;
    }

    img.classList.add('img-loading');
    img.addEventListener('load', markLoaded, { once: true });
    img.addEventListener('error', markFailed, { once: true });
  };

  const initImages = () => {
    document.querySelectorAll('img').forEach(trackImage);
  };

  const setVisible = (element, visible) => {
    if (element) element.style.display = visible ? '' : 'none';
  };

  const buildCarousel = () => {
    const track = $('carouselTrack');
    const prev = $('prevBtn');
    const next = $('nextBtn');
    if (!track) return;

    // Recalcula los botones: se oculta si todo cabe, se deshabilita al llegar a un extremo.
    const updateControls = () => {
      const max = track.scrollWidth - track.clientWidth;
      const hasOverflow = max > 4;

      setVisible(prev, hasOverflow);
      setVisible(next, hasOverflow);

      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
    };

    const cards = ALLIES.map(([name, file]) => {
      const card = document.createElement('div');
      card.className = 'flex h-28 w-44 flex-none snap-start items-center justify-center rounded-2xl border border-midnight/10 bg-snow p-4 transition hover:-translate-y-0.5 hover:border-solar hover:shadow-lg max-md:w-40';

      const img = document.createElement('img');
      img.src = `./media/empresas/${file}.webp`;
      img.alt = name;
      img.decoding = 'async';
      img.className = 'h-16 w-full object-contain grayscale opacity-70 transition duration-300 hover:grayscale-0 hover:opacity-100';

      // Sin lazy: en un carrusel horizontal, el lazy-load deja logos sin cargar.
      img.addEventListener('load', updateControls, { once: true });
      img.addEventListener('error', () => {
        card.remove();
        updateControls();
      }, { once: true });

      trackImage(img);
      card.append(img);
      return card;
    });

    track.replaceChildren(...cards);

    const step = direction => {
      track.scrollBy({
        left: direction * Math.max(track.clientWidth * 0.8, 240),
        behavior: 'smooth'
      });
    };

    const advanceCarousel = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (max <= 4) return;

      if (track.scrollLeft >= max - 4) {
        track.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }

      const firstCard = track.firstElementChild;
      if (!firstCard) return;

      const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
      track.scrollBy({
        left: firstCard.getBoundingClientRect().width + gap,
        behavior: 'smooth'
      });
    };

    prev?.addEventListener('click', () => step(-1));
    next?.addEventListener('click', () => step(1));
    track.addEventListener('scroll', updateControls, { passive: true });

    const carouselContainer = track.parentElement;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isHovered = false;
    let hasFocus = false;
    let autoplayTimer = null;

    const syncAutoplay = () => {
      const shouldPause = motionPreference.matches || isHovered || hasFocus;
      if (shouldPause && autoplayTimer !== null) {
        window.clearInterval(autoplayTimer);
        autoplayTimer = null;
      } else if (!shouldPause && autoplayTimer === null) {
        autoplayTimer = window.setInterval(advanceCarousel, 3000);
      }
    };

    carouselContainer?.addEventListener('mouseenter', () => {
      isHovered = true;
      syncAutoplay();
    });
    carouselContainer?.addEventListener('mouseleave', () => {
      isHovered = false;
      syncAutoplay();
    });
    carouselContainer?.addEventListener('focusin', () => {
      hasFocus = true;
      syncAutoplay();
    });
    carouselContainer?.addEventListener('focusout', event => {
      if (!carouselContainer.contains(event.relatedTarget)) {
        hasFocus = false;
        syncAutoplay();
      }
    });
    motionPreference.addEventListener?.('change', syncAutoplay);
    syncAutoplay();

    if ('ResizeObserver' in window) {
      new ResizeObserver(updateControls).observe(track);
    } else {
      window.addEventListener('resize', updateControls);
    }

    updateControls();
  };

  const initContactPanel = () => {
    const panel = $('contactPanel');
    if (!panel) return;

    const drawer = $('contactDrawer');
    const backdrop = $('backdrop');
    let lastOpener = null;
    let closeTimer = null;

    const setAriaHidden = hidden => {
      const value = String(hidden);
      panel.setAttribute('aria-hidden', value);
      drawer?.setAttribute('aria-hidden', value);
      backdrop?.setAttribute('aria-hidden', value);
    };

    const open = opener => {
      window.clearTimeout(closeTimer);
      lastOpener = opener;
      panel.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');
      // Doble frame para que la transición se note al mostrarse
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAriaHidden(false);
          drawer?.focus();
        });
      });
    };

    const close = () => {
      if (panel.classList.contains('hidden')) return;
      setAriaHidden(true);
      document.body.classList.remove('overflow-hidden');
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => {
        panel.classList.add('hidden');
        lastOpener?.focus();
      }, 300);
    };

    ['openContact', 'openContactBottom', 'openContactLateral', 'openContactHero', 'openContactFooter', 'needDocs']
      .forEach(id => {
        $(id)?.addEventListener('click', event => {
          event.preventDefault();
          open($(id));
        });
      });

    $('closeContact')?.addEventListener('click', close);
    backdrop?.addEventListener('click', close);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
    });

    // Enlace directo: index.html?pagina=inicio&contacto=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('contacto') === '1') {
      open($('openContact'));
      params.delete('contacto');
      if (params.get('pagina') === 'inicio') params.delete('pagina');
      const rest = params.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`
      );
    }
  };

  const isValidPhone = value => /^\+?[\d\s()-]{7,20}$/.test(value);

  const initContactForm = () => {
    const form = $('contactForm');
    if (!form) return;

    const feedback = $('contactFeedback');
    const submit = $('contactSubmit');
    const label = submit?.querySelector('.submit-label');
    const icon = submit?.querySelector('i');

    const showFeedback = (type, text) => {
      if (!feedback) return;
      feedback.dataset.type = type;
      feedback.replaceChildren(document.createTextNode(text));
      feedback.classList.remove('hidden');
    };

    const setLoading = loading => {
      if (!submit) return;
      submit.disabled = loading;
      submit.setAttribute('aria-busy', String(loading));
      if (label) label.textContent = loading ? 'Enviando…' : 'Enviar solicitud';
      if (icon) icon.className = loading ? 'fa-solid fa-circle-notch animate-spin' : 'fa-solid fa-arrow-right';
    };

    const mailtoFallback = details => {
      const subject = encodeURIComponent('Solicitud de contacto - FinanWorld');
      const body = encodeURIComponent(
        `Nombre: ${details.name}\nTeléfono: ${details.phone}\nCorreo: ${details.email}\nMensaje: ${details.message}`
      );
      const link = document.createElement('a');
      link.href = `mailto:${CONFIG.email}?subject=${subject}&body=${body}`;
      link.textContent = 'Enviar por correo';
      link.className = 'mt-2 inline-block font-semibold underline';
      feedback?.append(link);
    };

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const details = {
        name: String(data.get('name') ?? '').trim(),
        phone: String(data.get('phone') ?? '').trim(),
        email: String(data.get('email') ?? '').trim(),
        message: String(data.get('message') ?? '').trim(),
        privacyConsent: data.get('privacyConsent') === 'on',
        privacyConsentAt: new Date().toISOString(),
        source: window.location.pathname
      };

      if (!isValidPhone(details.phone)) {
        showFeedback('error', 'Revisa el teléfono: debe tener entre 7 y 20 dígitos.');
        return;
      }

      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), CONFIG.contactTimeoutMs);

      feedback?.classList.add('hidden');
      setLoading(true);

      try {
        const response = await fetch(CONFIG.contactEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(details),
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        form.reset();
        showFeedback('success', '¡Gracias! Recibimos tu solicitud. Un asesor se pondrá en contacto contigo.');
      } catch (error) {
        console.error('[FinanWorld] Error al enviar el formulario:', error);
        const message = error.name === 'AbortError'
          ? 'La solicitud tardó demasiado. Intenta de nuevo.'
          : 'No pudimos enviar tu solicitud. Intenta de nuevo o escríbenos por WhatsApp o correo.';
        showFeedback('error', message);
        mailtoFallback(details);
      } finally {
        window.clearTimeout(timer);
        setLoading(false);
      }
    });
  };

  const initWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?phone=${CONFIG.whatsappNumber}&text=${encodeURIComponent(CONFIG.whatsappText)}`;
    ['waButton', 'waQuick'].forEach(id => {
      const link = $(id);
      if (link) link.href = url;
    });
  };

  const initMobileNav = () => {
    const links = Array.from(document.querySelectorAll('[data-mobile-nav][href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    const sections = links
      .map(link => document.getElementById(link.getAttribute('href').slice(1)))
      .filter(Boolean);

    const setActive = id => {
      links.forEach(link => {
        if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    };

    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-40% 0px -55% 0px' });

    sections.forEach(section => observer.observe(section));
  };

  const initHeroRotator = () => {
    const el = $('hero-rotator');
    if (!el || el.dataset.initialized === 'true') return;

    el.dataset.initialized = 'true';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const frases = [
      'Tu pensión,',
      'tu crédito,',
      'sin trámites eternos.'
    ];
    let idx = 0;

    window.setInterval(() => {
      el.classList.add('opacity-0', 'translate-y-2');
      window.setTimeout(() => {
        idx = (idx + 1) % frases.length;
        el.textContent = frases[idx];
        el.classList.remove('opacity-0', 'translate-y-2');
      }, 300);
    }, 2600);
  };

  let initialized = false;

  const initializeSite = () => {
    if (initialized) return;
    initialized = true;

    safely('año', () => {
      const year = $('year');
      if (year) year.textContent = String(new Date().getFullYear());
    });
    safely('imágenes', initImages);
    safely('panel de contacto', initContactPanel);
    safely('formulario', initContactForm);
    safely('WhatsApp', initWhatsApp);
    safely('carrusel de aliados', buildCarousel);
    safely('navegación móvil', initMobileNav);
    safely('rotador del héroe', initHeroRotator);
  };

  document.addEventListener('site:page-ready', initializeSite);
  if (document.documentElement.dataset.pageReady === 'true') initializeSite();

})();