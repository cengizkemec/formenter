/*
 * Formenter — toolbar popup
 */
(function () {
  'use strict';

  const IFE = globalThis.IFE;
  const $ = function (id) {
    return document.getElementById(id);
  };

  const els = {
    enabledToggle: $('enabledToggle'),
    profileSelect: $('profileSelect'),
    profileCount: $('profileCount'),
    syncBadge: $('syncBadge'),
    openMenu: $('openMenu'),
    error: $('error'),
    optionsBtn: $('optionsBtn'),
    version: $('version')
  };

  let state = null;
  let settings = IFE.normalizeSettings();
  let t = IFE.makeT('en');

  init();

  async function init() {
    bindEvents();
    const response = await send({ type: 'state:get' });
    if (!response || !response.ok) {
      showError(t('toastError'));
      return;
    }
    state = response.state;
    settings = IFE.normalizeSettings(state.settings);
    t = IFE.makeT(IFE.resolveLanguage(settings.uiLanguage));
    applyI18n();
    render();
  }

  function bindEvents() {
    els.enabledToggle.addEventListener('change', async function () {
      const enabled = els.enabledToggle.checked;
      const response = await send({ type: 'settings:update', patch: { enabled: enabled } });
      if (!response || !response.ok) {
        els.enabledToggle.checked = !enabled;
        showError(t('toastError'));
        return;
      }
      settings = IFE.normalizeSettings(response.state.settings);
      els.enabledToggle.checked = settings.enabled;
    });

    els.profileSelect.addEventListener('change', async function () {
      const response = await send({ type: 'profile:setActive', id: els.profileSelect.value });
      if (!response || !response.ok) {
        showError(t('toastError'));
        return;
      }
      state = response.state;
      renderProfileMeta();
    });

    els.openMenu.addEventListener('click', async function () {
      hideError();
      try {
        const tabs = await browser.tabs.query({ active: true, currentWindow: true });
        const tab = tabs && tabs[0];
        if (!tab || typeof tab.id !== 'number') {
          showError(t('popupNoPage'));
          return;
        }
        const response = await browser.tabs.sendMessage(tab.id, { type: 'ui:open-menu' });
        if (!response || !response.ok) {
          showError(t('popupOpenMenuError'));
          return;
        }
        window.close();
      } catch (_) {
        showError(t('popupNoPage'));
      }
    });

    els.optionsBtn.addEventListener('click', function () {
      browser.runtime.openOptionsPage();
      window.close();
    });
  }

  function applyI18n() {
    document.documentElement.lang = IFE.resolveLanguage(settings.uiLanguage);
    document.title = t('extName');
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    els.version.textContent = t('popupVersion', { version: IFE.VERSION });
    els.openMenu.textContent = t('popupOpenMenu');
  }

  function render() {
    if (!state) return;
    els.enabledToggle.checked = settings.enabled;
    els.profileSelect.textContent = '';
    for (const profile of state.profiles) {
      const option = document.createElement('option');
      option.value = profile.id;
      option.textContent = profile.name || t('untitledProfile');
      option.selected = profile.id === state.activeProfileId;
      els.profileSelect.appendChild(option);
    }
    els.profileSelect.disabled = state.profiles.length <= 1;
    renderProfileMeta();
  }

  function renderProfileMeta() {
    if (!state) return;
    const active = IFE.activeProfile(state);
    const count = active ? active.lines.filter(function (line) {
      return line.trim() && !line.trim().startsWith('---');
    }).length : 0;
    els.profileCount.textContent = t('itemCount', { n: count });
    els.syncBadge.textContent = settings.syncEnabled ? t('popupSyncOn') : t('popupSyncOff');
    els.syncBadge.classList.toggle('on', settings.syncEnabled);
    if (active) els.profileSelect.value = active.id;
  }

  function showError(message) {
    els.error.textContent = message;
    els.error.hidden = false;
  }

  function hideError() {
    els.error.hidden = true;
    els.error.textContent = '';
  }

  async function send(message) {
    try {
      return await browser.runtime.sendMessage(message);
    } catch (_) {
      return { ok: false };
    }
  }
})();
