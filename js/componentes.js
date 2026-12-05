(() => {
  const pageScript = document.querySelector('script[data-site-pages]');
  const pageContainer = document.querySelector('[data-page-container]');
  if (!pageScript || !pageContainer) {
    throw new Error('Falta el contenedor o el script para cargar el contenido de la página.');
  }

  const pages = {
    inicio: '../paginas/inicio.html',
    legales: '../paginas/legales.html'
  };
  const requestedPage = new URL(window.location.href).searchParams.get('pagina') || 'inicio';

  const renderMessage = (title, message) => {
    const section = document.createElement('section');
    section.className = 'mx-auto my-12 max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm';
    section.setAttribute('role', 'status');

    const heading = document.createElement('h1');
    heading.className = 'text-2xl font-bold text-sky-950';
    heading.textContent = title;

    const description = document.createElement('p');
    description.className = 'mt-3 text-slate-600';
    description.textContent = message;

    const homeLink = document.createElement('a');
    homeLink.href = './index.html';
    homeLink.className = 'mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-400 px-5 py-2.5 font-bold text-sky-950 transition hover:bg-amber-500';
    homeLink.textContent = 'Volver al inicio';

    section.append(heading, description, homeLink);
    pageContainer.replaceChildren(section);
    pageContainer.setAttribute('aria-busy', 'false');
  };

  const finishPageLoad = () => {
    document.documentElement.dataset.pageReady = 'true';
    document.dispatchEvent(new CustomEvent('site:page-ready', {
      detail: { page: requestedPage }
    }));

    const targetId = window.location.hash.slice(1);
    if (targetId) {
      window.requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView();
      });
    }
  };

  const loadPage = async () => {
    const pagePath = Object.prototype.hasOwnProperty.call(pages, requestedPage)
      ? pages[requestedPage]
      : null;
    if (!pagePath) {
      document.title = 'Página no encontrada | FinanWorld';
      renderMessage('Página no encontrada', 'No encontramos el contenido que solicitaste.');
      finishPageLoad();
      return;
    }

    pageContainer.setAttribute('aria-busy', 'true');

    try {
      const pageUrl = new URL(pagePath, pageScript.src);
      const response = await fetch(pageUrl);
      if (!response.ok) {
        throw new Error(`No se pudo cargar el contenido (${response.status}).`);
      }

      const pageDocument = new DOMParser().parseFromString(await response.text(), 'text/html');
      const pageTemplate = pageDocument.querySelector('#page-content');
      if (!pageTemplate) {
        throw new Error('El archivo de la página no contiene la plantilla #page-content.');
      }

      pageContainer.replaceChildren(pageTemplate.content.cloneNode(true));
      pageContainer.setAttribute('aria-busy', 'false');
      document.documentElement.dataset.activePage = requestedPage;

      if (pageTemplate.dataset.title) document.title = pageTemplate.dataset.title;
      const description = document.querySelector('meta[name="description"]');
      if (description && pageTemplate.dataset.description) {
        description.content = pageTemplate.dataset.description;
      }
    } catch (error) {
      console.error(`Error al cargar la página "${requestedPage}":`, error);
      document.title = 'No se pudo cargar la página | FinanWorld';
      renderMessage('No se pudo cargar la página', 'Comprueba tu conexión e inténtalo nuevamente desde el inicio.');
    }

    finishPageLoad();
  };

  loadPage();
})();
