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
    textList: $('textList'),
    noTexts: $('noTexts'),
    openMenu: $('openMenu'),
    error: $('error'),
    siteNote: $('siteNote'),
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
    checkCurrentSite();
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
      renderTexts();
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
          if (response && response.error === 'site-not-allowed') showError(t('popupSiteBlocked'));
          else showError(t('popupOpenMenuError'));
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

  async function checkCurrentSite() {
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.url) return;
      if (IFE.isUrlAllowed(tab.url, settings)) return;
      els.siteNote.textContent = t('popupSiteBlocked');
      els.siteNote.classList.remove('hidden');
      els.openMenu.disabled = true;
      els.textList.querySelectorAll('button').forEach(function (button) {
        button.disabled = true;
      });
    } catch (_) {}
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
    renderTexts();
  }

  function renderTexts() {
    if (!state) return;
    els.textList.textContent = '';
    const active = IFE.activeProfile(state);
    const items = active
      ? active.lines.map(IFE.parseLine).filter(function (item) {
          return item.type === 'item';
        })
      : [];

    els.noTexts.classList.toggle('hidden', items.length > 0);
    for (const item of items.slice(0, 50)) {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'text-item' + (item.styles.length ? ' ' + item.styles.join(' ') : '');
      const label = document.createElement('span');
      label.className = 'label';
      label.textContent = IFE.menuLabel(item, t);
      button.appendChild(label);

      if (item.segments.length > 1) {
        const meta = document.createElement('span');
        meta.className = 'meta';
        meta.textContent = t('menuFieldsMeta', { n: item.segments.length });
        button.appendChild(meta);
      }

      button.addEventListener('click', function () {
        insertPreparedText(item.raw);
      });
      li.appendChild(button);
      els.textList.appendChild(li);
    }
  }

  async function insertPreparedText(raw) {
    hideError();
    try {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') {
        showError(t('popupNoPage'));
        return;
      }
      const response = await browser.tabs.sendMessage(tab.id, {
        type: 'ui:insert-item',
        raw: raw
      });
      if (!response || !response.ok) {
        if (response && response.error === 'site-not-allowed') showError(t('popupSiteBlocked'));
        else if (response && response.error === 'no-field') showError(t('popupNoField'));
        else if (response && response.error === 'disabled') showError(t('menuDisabled'));
        else showError(t('popupNoPage'));
        return;
      }
      window.close();
    } catch (_) {
      showError(t('popupNoPage'));
    }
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
    els.error.classList.remove('hidden');
  }

  function hideError() {
    els.error.classList.add('hidden');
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
