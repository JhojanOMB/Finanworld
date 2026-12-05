(() => {
  const storageKey = 'finanworld-cookie-consent-v1';
  const validChoices = ['all', 'necessary'];

  const initializeCookieNotice = () => {
    const notice = document.getElementById('cookieNotice');
    const acceptAllButton = document.getElementById('acceptAllCookies');
    const necessaryButton = document.getElementById('acceptNecessaryCookies');
    const manageButton = document.getElementById('manageCookiePreferences');
    if (!notice || !acceptAllButton || !necessaryButton) return;

    let hasSavedPreference = false;
    try {
      const savedPreference = window.localStorage.getItem(storageKey);
      if (savedPreference) {
        const preference = JSON.parse(savedPreference);
        hasSavedPreference = preference.version === 1 && validChoices.includes(preference.choice);
      }
    } catch (error) {
      console.error('No se pudo leer la preferencia de cookies guardada:', error);
    }

    if (!hasSavedPreference) notice.classList.remove('hidden');

    const savePreference = choice => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify({
          version: 1,
          choice
        }));
      } catch (error) {
        console.error('No se pudo guardar la preferencia de cookies:', error);
      }
      notice.classList.add('hidden');
    };

    acceptAllButton.addEventListener('click', () => savePreference('all'));
    necessaryButton.addEventListener('click', () => savePreference('necessary'));
    manageButton?.addEventListener('click', () => {
      notice.classList.remove('hidden');
      acceptAllButton.focus();
    });
  };

  if (document.documentElement.dataset.pageReady === 'true') {
    initializeCookieNotice();
  } else {
    document.addEventListener('site:page-ready', initializeCookieNotice, { once: true });
  }
})();
