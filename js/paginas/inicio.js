let siteInitialized = false;

const initializeSite = () => {
  if (siteInitialized || document.documentElement.dataset.pageReady !== 'true') return;
  siteInitialized = true;

  const $ = id => document.getElementById(id);
  const body = document.body;

  const year = $('year');
  if (year) year.textContent = new Date().getFullYear();

  document.querySelectorAll('img').forEach(image => {
    image.classList.add('animate-pulse');
    const hasSkeletonBackground = !image.closest('#inicio');
    if (hasSkeletonBackground) image.classList.add('bg-slate-200');
    const revealImage = () => {
      image.classList.remove('animate-pulse');
      if (hasSkeletonBackground) image.classList.remove('bg-slate-200');
    };
    if (image.complete) {
      revealImage();
    } else {
      image.addEventListener('load', revealImage, { once: true });
      image.addEventListener('error', revealImage, { once: true });
    }
  });

  const contactPanel = $('contactPanel');
  const contactDrawer = $('contactDrawer');
  const contactBackdrop = $('backdrop');
  const contactOpeners = [
    'openContact',
    'openContactBottom',
    'openContactRequirements',
    'needDocs',
    'openContactLateral'
  ].map($).filter(Boolean);
  let lastContactOpener;
  let contactCloseTimer;

  const closeContactPanel = () => {
    if (!contactPanel || contactPanel.classList.contains('hidden')) return;
    contactPanel.setAttribute('aria-hidden', 'true');
    contactDrawer?.setAttribute('aria-hidden', 'true');
    contactBackdrop?.setAttribute('aria-hidden', 'true');
    body.classList.remove('overflow-hidden');
    window.clearTimeout(contactCloseTimer);
    contactCloseTimer = window.setTimeout(() => {
      contactPanel.classList.add('hidden');
      lastContactOpener?.focus();
    }, 300);
  };

  const openContactPanel = opener => {
    if (!contactPanel) return;
    window.clearTimeout(contactCloseTimer);
    lastContactOpener = opener;
    contactPanel.classList.remove('hidden');
    contactPanel.setAttribute('aria-hidden', 'false');
    contactDrawer?.setAttribute('aria-hidden', 'false');
    contactBackdrop?.setAttribute('aria-hidden', 'false');
    body.classList.add('overflow-hidden');
    requestAnimationFrame(() => {
      contactDrawer?.focus();
    });
  };

  contactOpeners.forEach(button => button.addEventListener('click', event => {
    if (!contactPanel) return;
    event.preventDefault();
    openContactPanel(button);
  }));
  $('closeContact')?.addEventListener('click', closeContactPanel);
  contactBackdrop?.addEventListener('click', closeContactPanel);

  const query = new URLSearchParams(window.location.search);
  if (contactPanel && query.get('contacto') === '1') {
    openContactPanel($('openContact'));
    query.delete('contacto');
    if (query.get('pagina') === 'inicio') query.delete('pagina');
    const remainingQuery = query.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${remainingQuery ? `?${remainingQuery}` : ''}${window.location.hash}`);
  }

  const mobileNavItems = Array.from(document.querySelectorAll('[data-mobile-nav]'));
  const setActiveMobileNav = activeItem => {
    mobileNavItems.forEach(item => {
      const active = item === activeItem;
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
      item.classList.toggle('-translate-y-2', active);
      item.classList.toggle('text-[#102a43]', active);
      item.classList.toggle('text-slate-300', !active);
      item.classList.toggle('hover:text-white', !active);
      item.querySelector('span')?.classList.toggle('bg-[#f4c34e]', active);
      item.querySelector('span')?.classList.toggle('shadow-lg', active);
    });
  };
  const mobileNavSections = mobileNavItems
    .filter(item => item.matches('a[href^="#"]'))
    .map(item => ({ item, section: document.querySelector(item.getAttribute('href')) }))
    .filter(entry => entry.section)
    .sort((a, b) => a.section.offsetTop - b.section.offsetTop);
  let mobileNavScrollFrame = 0;
  const syncMobileNavToScroll = () => {
    mobileNavScrollFrame = 0;
    if (window.innerWidth >= 768 || !mobileNavSections.length) return;
    const activationLine = window.scrollY + window.innerHeight * 0.38;
    let current = mobileNavSections[0];
    mobileNavSections.forEach(entry => {
      if (entry.section.getBoundingClientRect().top + window.scrollY <= activationLine) current = entry;
    });
    setActiveMobileNav(current.item);
  };
  const queueMobileNavSync = () => {
    if (!mobileNavScrollFrame) mobileNavScrollFrame = window.requestAnimationFrame(syncMobileNavToScroll);
  };
  mobileNavItems.forEach(item => item.addEventListener('click', () => setActiveMobileNav(item)));
  window.addEventListener('scroll', queueMobileNavSync, { passive: true });
  window.addEventListener('resize', queueMobileNavSync);
  syncMobileNavToScroll();

  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    closeContactPanel();
  });

  const contactForm = $('contactForm');
  const contactFeedback = $('contactFeedback');
  const contactSubmit = $('contactSubmit');
  const submitLabel = contactSubmit?.querySelector('.submit-label');

  const setFeedback = (message, type) => {
    if (!contactFeedback) return;
    contactFeedback.textContent = message;
    contactFeedback.dataset.type = type;
    contactFeedback.classList.remove('hidden');
  };

  contactForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const formData = new FormData(contactForm);
    const details = {
      name: String(formData.get('name') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      message: String(formData.get('message') || '').trim(),
      privacyConsent: formData.get('privacyConsent') === 'on',
      privacyConsentAt: new Date().toISOString()
    };
    if (!details.name || !details.phone || !details.privacyConsent) return;

    if (contactSubmit) {
      contactSubmit.disabled = true;
      contactSubmit.setAttribute('aria-busy', 'true');
      if (submitLabel) submitLabel.textContent = 'Enviando…';
      const spinner = document.createElement('span');
      spinner.className = 'size-4 animate-spin rounded-full border-2 border-white/40 border-t-white';
      spinner.setAttribute('aria-hidden', 'true');
      contactSubmit.querySelector('i')?.replaceWith(spinner);
    }
    if (contactFeedback) contactFeedback.classList.add('hidden');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(details)
      });
      if (!response.ok) throw new Error(`No se pudo enviar la solicitud (${response.status}).`);

      setFeedback('¡Gracias! Recibimos tu solicitud. Un asesor se pondrá en contacto contigo.', 'success');
      contactForm.reset();
    } catch (error) {
      console.error('Error al enviar la solicitud de contacto:', error);
      setFeedback('No pudimos enviar tu solicitud. Intenta de nuevo o contáctanos por estas alternativas:', 'error');
      const emailLink = document.createElement('a');
      const subject = encodeURIComponent('Solicitud de contacto - FinanWorld');
      const message = encodeURIComponent(
        `Nombre: ${details.name}\nTeléfono: ${details.phone}\nCorreo: ${details.email}\nMensaje: ${details.message}`
      );
      emailLink.href = `mailto:Gerencia@finanworld.com?subject=${subject}&body=${message}`;
      emailLink.textContent = 'Enviar por correo';
      emailLink.className = 'font-semibold underline';
      contactFeedback?.append(' ', emailLink);
    } finally {
      if (contactSubmit) {
        contactSubmit.disabled = false;
        contactSubmit.removeAttribute('aria-busy');
        if (submitLabel) submitLabel.textContent = 'Enviar solicitud';
        const spinner = contactSubmit.querySelector('.animate-spin');
        if (spinner) {
          const icon = document.createElement('i');
          icon.className = 'fa-solid fa-arrow-right';
          icon.setAttribute('aria-hidden', 'true');
          spinner.replaceWith(icon);
        }
      }
    }
  });

  const whatsappBase = 'https://api.whatsapp.com/send?phone=573025934518&text=';
  const whatsappMessage = encodeURIComponent('Hola FinanWorld, quisiera información sobre crédito de libranza. Mi nombre es:');
  const whatsappQuick = $('waQuick');
  const whatsappButton = $('waButton');
  if (whatsappQuick) whatsappQuick.href = whatsappBase + whatsappMessage;
  if (whatsappButton) whatsappButton.href = whatsappBase + whatsappMessage;

  const carousel = $('carousel');
  const carouselTrack = $('carouselTrack');
  const previousButton = $('prevBtn');
  const nextButton = $('nextBtn');

  if (carousel && carouselTrack && previousButton && nextButton) {
    const updateCarouselControls = () => {
      const maxScroll = carouselTrack.scrollWidth - carouselTrack.clientWidth;
      previousButton.disabled = carouselTrack.scrollLeft <= 1;
      nextButton.disabled = carouselTrack.scrollLeft >= maxScroll - 1;
    };
    const scrollCarousel = direction => {
      carouselTrack.scrollBy({
        left: direction * Math.max(carouselTrack.clientWidth * .8, 240),
        behavior: 'smooth'
      });
    };

    previousButton.addEventListener('click', () => scrollCarousel(-1));
    nextButton.addEventListener('click', () => scrollCarousel(1));
    carouselTrack.addEventListener('scroll', updateCarouselControls, { passive: true });
    window.addEventListener('resize', updateCarouselControls);
    updateCarouselControls();
  }
};

document.addEventListener('site:page-ready', initializeSite);
if (document.readyState !== 'loading') {
  initializeSite();
} else {
  document.addEventListener('DOMContentLoaded', initializeSite, { once: true });
}
