(() => {
  'use strict';

  const pageScript = document.querySelector('script[data-site-pages]');
  const pageContainer = document.querySelector('[data-page-container]');

  if (!pageScript || !pageContainer) {
    console.error('[FinanWorld] Falta el script o el contenedor de página.');
    document.documentElement.dataset.pageReady = 'true';
    document.dispatchEvent(new CustomEvent('site:page-ready', { detail: { page: 'error' } }));
    return;
  }

  const pages = {
    inicio: '../paginas/inicio.html',
    legales: '../paginas/legales.html'
  };
  const TIMEOUT_MS = 10000;
  const requestedPage = new URL(window.location.href).searchParams.get('pagina') || 'inicio';

  const updateMobileNavigation = () => {
    const links = document.querySelectorAll('[data-mobile-nav][data-mobile-section]');
    const section = window.location.hash.slice(1) || 'inicio';
    const useSections = requestedPage === 'inicio';

    links.forEach(link => {
      if (useSections && link.dataset.mobileSection === section) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const setBusy = busy => pageContainer.setAttribute('aria-busy', String(busy));

  const finishPageLoad = () => {
    document.documentElement.dataset.pageReady = 'true';
    document.dispatchEvent(new CustomEvent('site:page-ready', { detail: { page: requestedPage } }));

    const targetId = window.location.hash.slice(1);
    if (targetId) {
      requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView();
      });
    }
  };

  const createMessage = (title, message) => {
    const section = document.createElement('section');
    section.className = 'mx-auto my-16 max-w-xl rounded-3xl border border-midnight/10 bg-snow p-8 text-center shadow-sm';
    section.setAttribute('role', 'alert');

    const heading = document.createElement('h1');
    heading.className = 'text-2xl font-extrabold tracking-tight text-midnight';
    heading.textContent = title;

    const description = document.createElement('p');
    description.className = 'mt-3 text-midnight/70';
    description.textContent = message;

    const actions = document.createElement('div');
    actions.className = 'mt-6 flex flex-wrap justify-center gap-3';

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'rounded-full bg-midnight px-5 py-2.5 font-semibold text-snow transition hover:bg-midnight/85';
    retry.textContent = 'Reintentar';
    retry.addEventListener('click', () => window.location.reload());

    const home = document.createElement('a');
    home.href = './index.html';
    home.className = 'rounded-full px-5 py-2.5 font-semibold text-midnight underline underline-offset-4';
    home.textContent = 'Ir al inicio';

    actions.append(retry, home);
    section.append(heading, description, actions);
    return section;
  };

  const fetchPageTemplate = async pagePath => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(new URL(pagePath, pageScript.src), {
        signal: controller.signal,
        cache: 'no-cache'
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const html = await response.text();
      const pageDocument = new DOMParser().parseFromString(html, 'text/html');
      const template = pageDocument.querySelector('#page-content');

      if (!(template instanceof HTMLTemplateElement)) {
        throw new Error('El archivo no contiene una plantilla #page-content válida.');
      }
      return template;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const loadPage = async () => {
    if (!Object.prototype.hasOwnProperty.call(pages, requestedPage)) {
      document.title = 'Página no encontrada | FinanWorld';
      pageContainer.replaceChildren(
        createMessage('Página no encontrada', 'No encontramos el contenido que buscas.')
      );
      setBusy(false);
      finishPageLoad();
      return;
    }

    try {
      const template = await fetchPageTemplate(pages[requestedPage]);
      pageContainer.replaceChildren(template.content.cloneNode(true));
      setBusy(false);

      document.documentElement.dataset.activePage = requestedPage;
      if (template.dataset.title) document.title = template.dataset.title;

      updateMobileNavigation();

      const meta = document.querySelector('meta[name="description"]');
      if (meta && template.dataset.description) meta.content = template.dataset.description;
    } catch (error) {
      console.error(`[FinanWorld] No se pudo cargar "${requestedPage}":`, error);
      document.title = 'No se pudo cargar la página | FinanWorld';
      pageContainer.replaceChildren(
        createMessage('No pudimos cargar esta página', 'Revisa tu conexión e inténtalo de nuevo.')
      );
      setBusy(false);
    }

    finishPageLoad();
  };

  loadPage().catch(error => {
    console.error('[FinanWorld] Error inesperado al cargar la página:', error);
    finishPageLoad();
  });

  window.addEventListener('hashchange', updateMobileNavigation);
})();