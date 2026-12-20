/*
 * Formenter — content script
 * Adds a marker next to editable fields and renders the insertion menu.
 */
(function () {
  'use strict';

  if (window.__FORMENTER_CONTENT_LOADED__) return;
  window.__FORMENTER_CONTENT_LOADED__ = true;

  const IFE = globalThis.IFE;
  if (!IFE) return;

  const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password']);
  const MARKER_SIZE = 18;
  const MAX_MARKERS = 500;
  const MAX_FILL_FIELDS = 50;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  let settings = IFE.normalizeSettings();
  let lang = 'en';
  let t = IFE.makeT(lang);
  let siteCheckKey = '';
  let siteCheckAllowed = false;

  let host = null;
  let shadow = null;
  let layer = null;
  let menu = null;
  let toastEl = null;
  let toastTimer = 0;
  let started = false;

  const markers = new Map();
  let markerField = null;
  let hoveredField = null;
  let hoveredMarkerField = null;
  let markerHideTimer = 0;
  let lastField = null;
  let targetField = null;
  let menuState = null;
  let menuOpen = false;
  let itemButtons = [];

  let suggestEl = null;
  let suggestOpen = false;
  let suggestRows = [];
  let suggestIndex = -1;
  let suggestField = null;
  let suggestOutsideHandler = null;
  let profileCache = null;
  let profileCachePromise = null;
  let profileCacheTimer = 0;
  let suppressSuggestInput = false;

  let mutationObserver = null;
  let scanTimer = 0;
  let positionFrame = 0;
  let positionInterval = 0;
  let outsideHandler = null;
  let lastPassword = '';

  boot();

  async function boot() {
    try {
      const stored = await browser.storage.local.get('settings');
      settings = IFE.normalizeSettings(stored && stored.settings);
    } catch (_) {
      settings = IFE.normalizeSettings();
    }

    lang = IFE.resolveLanguage(settings.uiLanguage);
    t = IFE.makeT(lang);

    if (!document.documentElement) return;

    bindStorageWatcher();
    if (isSiteAllowedHere()) start();
  }

  function start() {
    if (started) return;
    started = true;

    createOverlay();
    applySettings();
    wireEvents();
    positionInterval = setInterval(function () {
      if (!document.hidden && isActiveHere() && markers.size) updatePositions();
    }, 650);
  }

  function bindStorageWatcher() {
    try {
      browser.storage.onChanged.addListener(function (changes, area) {
        if (area !== 'local') return;
        if ((changes.profiles || changes.activeProfileId) && profileCache) scheduleProfileCacheRefresh();
        if (!changes.settings) return;
        const next = IFE.normalizeSettings(changes.settings.newValue);
        const languageChanged = next.uiLanguage !== settings.uiLanguage;
        settings = next;
        siteCheckKey = '';
        if (!started) {
          if (isSiteAllowedHere()) start();
          return;
        }
        if (languageChanged) {
          if (menuOpen) closeMenu();
          if (suggestOpen) closeSuggestions();
        }
        applySettings();
        if (!settings.suggestionsEnabled) closeSuggestions();
      });
    } catch (_) {}
  }

  function isSiteAllowedHere() {
    const href = String(location.href || '');
    const referrer = document.referrer || '';
    const key = href + '\n' + referrer;
    if (key === siteCheckKey) return siteCheckAllowed;

    let allowed = IFE.isUrlAllowed(href, settings);
    if (!allowed && (href === 'about:blank' || href === 'about:srcdoc')) {
      allowed = !referrer || IFE.isUrlAllowed(referrer, settings);
    }

    siteCheckKey = key;
    siteCheckAllowed = allowed;
    return allowed;
  }

  function isActiveHere() {
    return settings.enabled && isSiteAllowedHere();
  }

  function createOverlay() {
    if (host && host.isConnected) return;

    host = document.createElement('div');
    host.id = 'formenter-overlay';
    host.setAttribute('data-formenter-ignore', 'true');
    host.style.cssText =
      'all:initial!important;position:fixed!important;inset:0!important;width:0!important;height:0!important;' +
      'overflow:visible!important;pointer-events:none!important;z-index:2147483646!important;';

    shadow = host.attachShadow ? host.attachShadow({ mode: 'closed' }) : null;
    if (!shadow) return;

    layer = document.createElement('div');
    layer.className = 'ife-layer';

    try {
      if (typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in shadow) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(IFE.CONTENT_CSS);
        shadow.adoptedStyleSheets = [sheet];
      } else {
        const style = document.createElement('style');
        style.textContent = IFE.CONTENT_CSS;
        shadow.appendChild(style);
      }
    } catch (_) {
      const style = document.createElement('style');
      style.textContent = IFE.CONTENT_CSS;
      shadow.appendChild(style);
    }

    shadow.appendChild(layer);
    document.documentElement.appendChild(host);

    toastEl = document.createElement('div');
    toastEl.className = 'ife-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    layer.appendChild(toastEl);
  }

  function applySettings() {
    lang = IFE.resolveLanguage(settings.uiLanguage);
    t = IFE.makeT(lang);

    for (const marker of markers.values()) {
      marker.title = t('markerTooltip');
      marker.setAttribute('aria-label', t('markerTooltip'));
    }

    if (!settings.enabled) {
      clearMarkers();
      if (menuOpen) closeMenu();
      closeSuggestions();
      stopObserver();
      return;
    }

    if (!isSiteAllowedHere()) {
      clearMarkers();
      if (menuOpen) closeMenu();
      closeSuggestions();
      stopObserver();
      return;
    }

    if (!settings.suggestionsEnabled && suggestOpen) closeSuggestions();
    startObserver();
    scan();
  }

  function wireEvents() {
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    document.addEventListener('mouseover', onPointerOver, true);
    document.addEventListener('mouseout', onPointerOut, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('keydown', onPageKeydown, true);
    document.addEventListener('input', onFieldInput, true);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        scan();
        schedulePositions();
      }
    });

    try {
      browser.runtime.onMessage.addListener(function (message) {
        if (!message || typeof message.type !== 'string') return;
        if (message.type.indexOf('ui:') !== 0) return;
        return handleRuntimeMessage(message);
      });
    } catch (_) {}

    loadLastPassword();
  }

  function startObserver() {
    if (mutationObserver || !document.documentElement) return;
    mutationObserver = new MutationObserver(function (records) {
      for (const record of records) {
        if (host && (record.target === host || (record.target.nodeType === 1 && host.contains(record.target)))) {
          continue;
        }
        scheduleScan();
        return;
      }
    });
    mutationObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['type', 'disabled', 'readonly', 'hidden']
    });
  }

  function stopObserver() {
    if (!mutationObserver) return;
    mutationObserver.disconnect();
    mutationObserver = null;
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 160);
  }

  function schedulePositions() {
    if (positionFrame) return;
    positionFrame = requestAnimationFrame(function () {
      positionFrame = 0;
      updatePositions();
    });
  }

  function scan() {
    if (!isActiveHere() || !document.documentElement) return;

    const candidates = document.querySelectorAll('input, textarea');

    for (let i = 0; i < candidates.length; i++) {
      const field = candidates[i];
      if (markers.has(field)) continue;
      if (markers.size >= MAX_MARKERS) break;
      if (!isMarkable(field)) continue;
      addMarker(field);
    }

    for (const [field, marker] of markers) {
      if (!field.isConnected || !isTextField(field) || !settings.enabled) {
        marker.remove();
        markers.delete(field);
        if (markerField === field) markerField = null;
      }
    }
  }

  function isTextField(field) {
    if (!field || !field.matches) return false;
    if (field.matches('textarea')) return true;
    if (!field.matches('input')) return false;
    const type = (field.getAttribute('type') || 'text').toLowerCase();
    return TEXT_INPUT_TYPES.has(type);
  }

  function isMarkable(field) {
    if (!isTextField(field) || field.disabled || field.readOnly) return false;
    if (field.closest('[data-formenter-ignore="true"]')) return false;
    if (field.getAttribute('aria-hidden') === 'true') return false;
    if (field.closest('[contenteditable="true"]')) return false;

    const rect = field.getBoundingClientRect();
    if (rect.width < 44 || rect.height < 16) return false;

    let style;
    try {
      style = getComputedStyle(field);
    } catch (_) {
      return true;
    }
    if (!style || style.visibility === 'hidden' || style.display === 'none') return false;
    if (Number(style.opacity) === 0) return false;
    return true;
  }

  function isFillable(field) {
    if (!isTextField(field) || field.disabled || field.readOnly) return false;
    if (field.getAttribute('aria-hidden') === 'true') return false;
    const rect = field.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    try {
      const style = getComputedStyle(field);
      if (style.visibility === 'hidden' || style.display === 'none') return false;
    } catch (_) {}
    return true;
  }

  function svgNode(tag, attributes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const name of Object.keys(attributes || {})) {
      node.setAttribute(name, attributes[name]);
    }
    return node;
  }

  function markerIcon() {
    const svg = svgNode('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' });
    const enter = svgNode('path', {
      d: 'M14.6 5.2v7.3H6.2M9.5 9.1 6.2 12.5l3.3 3.4',
      fill: 'none',
      stroke: '#fff',
      'stroke-width': '1.8',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    svg.append(
      svgNode('rect', { x: '0.5', y: '0.5', width: '19', height: '19', rx: '4.2', fill: '#2f7cf6' }),
      enter
    );
    return svg;
  }

  function logoIcon() {
    const svg = svgNode('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' });
    const chevron = svgNode('path', {
      d: 'M10 4.6v6.6M7.2 8.6l2.8 2.8 2.8-2.8',
      fill: 'none',
      stroke: '#fff',
      'stroke-width': '1.9',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    const underline = svgNode('path', {
      d: 'M5.4 14.9h9.2',
      fill: 'none',
      stroke: '#fff',
      'stroke-width': '1.7',
      'stroke-linecap': 'round',
      opacity: '.9'
    });
    svg.append(
      svgNode('rect', {
        x: '0.5',
        y: '0.5',
        width: '19',
        height: '19',
        rx: '4.2',
        fill: '#ffffff',
        'fill-opacity': '.18'
      }),
      chevron,
      underline
    );
    return svg;
  }

  function clearMarkerHide() {
    if (!markerHideTimer) return;
    clearTimeout(markerHideTimer);
    markerHideTimer = 0;
  }

  function showMarker(field) {
    const marker = field && markers.get(field);
    if (!marker) return;
    clearMarkerHide();
    if (markerField && markerField !== field) {
      const previous = markers.get(markerField);
      if (previous) previous.classList.remove('is-visible');
    }
    markerField = field;
    marker.classList.add('is-visible');
  }

  function hideMarker(field) {
    const target = field || markerField;
    if (!target) return;
    const marker = markers.get(target);
    if (marker) marker.classList.remove('is-visible');
    if (markerField === target) markerField = null;
  }

  function hideAllMarkers() {
    for (const marker of markers.values()) marker.classList.remove('is-visible');
    markerField = null;
  }

  function scheduleMarkerHide(field) {
    clearMarkerHide();
    markerHideTimer = setTimeout(function () {
      markerHideTimer = 0;
      if (!field) {
        hideAllMarkers();
        return;
      }
      if (hoveredField === field || hoveredMarkerField === field) return;
      if (menuOpen && targetField === field) return;
      hideMarker(field);
    }, 180);
  }

  function addMarker(field) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ife-marker';
    button.tabIndex = -1;
    button.title = t('markerTooltip');
    button.setAttribute('aria-label', t('markerTooltip'));
    const inner = document.createElement('span');
    inner.className = 'ife-marker-inner';
    inner.appendChild(markerIcon());
    button.appendChild(inner);

    button.addEventListener('mousedown', function (event) {
      event.preventDefault();
      event.stopPropagation();
    });
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      lastField = field;
      openMenu(field);
    });
    button.addEventListener('contextmenu', function (event) {
      event.preventDefault();
      event.stopPropagation();
      toggleMarkerSide();
    });
    button.addEventListener('mouseenter', function () {
      hoveredMarkerField = field;
      showMarker(field);
    });
    button.addEventListener('mouseleave', function () {
      if (hoveredMarkerField === field) hoveredMarkerField = null;
      scheduleMarkerHide(field);
    });
    button.addEventListener('focus', function () {
      showMarker(field);
    });
    button.addEventListener('blur', function () {
      scheduleMarkerHide(field);
    });

    layer.appendChild(button);
    markers.set(field, button);
    positionMarker(field, button);
  }

  function clearMarkers() {
    clearMarkerHide();
    hoveredField = null;
    hoveredMarkerField = null;
    markerField = null;
    for (const marker of markers.values()) marker.remove();
    markers.clear();
  }

  function updatePositions() {
    if (!isActiveHere()) return;
    for (const [field, marker] of markers) {
      if (!field.isConnected) {
        marker.remove();
        markers.delete(field);
        if (markerField === field) markerField = null;
        continue;
      }
      positionMarker(field, marker);
    }
  }

  function positionMarker(field, marker) {
    const rect = field.getBoundingClientRect();
    const visible =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth;

    if (!visible) {
      marker.style.display = 'none';
      marker.classList.remove('is-visible');
      if (markerField === field) markerField = null;
      return;
    }

    const maxX = window.innerWidth - MARKER_SIZE - 2;
    const maxY = window.innerHeight - MARKER_SIZE - 2;
    let x = settings.markerSide === 'left' ? rect.left + 2 : rect.right - MARKER_SIZE - 2;
    let y = rect.top + (rect.height - MARKER_SIZE) / 2;
    x = Math.max(2, Math.min(maxX, x));
    y = Math.max(2, Math.min(maxY, y));

    marker.style.display = 'block';
    marker.classList.toggle('is-left', settings.markerSide === 'left');
    marker.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
  }

  async function openMenu(field) {
    if (!settings.enabled) {
      showToast(t('menuDisabled'));
      return;
    }
    if (!isSiteAllowedHere()) return;
    if (!field || !field.isConnected || !isTextField(field)) {
      showToast(t('menuNoField'));
      return;
    }

    if (menuOpen) closeMenu();
    closeSuggestions();
    lastField = field;
    targetField = field;
    showMarker(field);

    const rect = field.getBoundingClientRect();
    menu = document.createElement('div');
    menu.className = 'ife-menu';
    menu.tabIndex = -1;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Formenter');

    const head = document.createElement('div');
    head.className = 'ife-head';
    const logo = document.createElement('span');
    logo.className = 'ife-logo';
    logo.appendChild(logoIcon());
    const brand = document.createElement('span');
    brand.className = 'ife-brand';
    brand.textContent = 'Formenter';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'ife-close';
    close.textContent = '×';
    close.title = t('menuCancel');
    close.setAttribute('aria-label', t('menuCancel'));
    close.addEventListener('click', closeMenu);
    head.append(logo, brand, close);

    const profileBar = document.createElement('div');
    profileBar.className = 'ife-profilebar';

    const body = document.createElement('div');
    body.className = 'ife-body';
    const loading = document.createElement('div');
    loading.className = 'ife-loading';
    loading.textContent = t('menuLoading');
    body.appendChild(loading);

    const footer = document.createElement('div');
    footer.className = 'ife-footer';

    menu.append(head, profileBar, body, footer);
    menu.addEventListener('keydown', onMenuKeydown);

    layer.appendChild(menu);
    menuOpen = true;
    placeMenu(rect);
    menu.focus({ preventScroll: true });
    bindOutsideClose();

    let passwordPromise = loadLastPassword();
    let response;
    try {
      const results = await Promise.all([browser.runtime.sendMessage({ type: 'state:get' }), passwordPromise]);
      response = results[0];
    } catch (error) {
      if (menu && menu.isConnected) renderMenuError();
      return;
    }

    if (!menu || !menu.isConnected) return;
    if (!response || !response.ok) {
      renderMenuError();
      return;
    }

    menuState = response.state;
    adoptProfileCache(menuState);
    settings = IFE.normalizeSettings(menuState.settings);
    if (!settings.enabled) {
      closeMenu();
      showToast(t('menuDisabled'));
      return;
    }

    lang = IFE.resolveLanguage(settings.uiLanguage);
    t = IFE.makeT(lang);
    renderMenu();
    placeMenu(field.getBoundingClientRect());
    menu.focus({ preventScroll: true });
  }

  function renderMenu() {
    if (!menu || !menuState) return;

    const profiles = Array.isArray(menuState.profiles) ? menuState.profiles : [];
    const active = IFE.activeProfile(menuState);
    if (!active) return;

    // Header close button already exists; refresh localized labels.
    const close = menu.querySelector('.ife-close');
    if (close) {
      close.title = t('menuCancel');
      close.setAttribute('aria-label', t('menuCancel'));
    }

    const profileBar = menu.querySelector('.ife-profilebar');
    profileBar.textContent = '';
    const label = document.createElement('label');
    label.textContent = t('menuProfileLabel');
    const select = document.createElement('select');
    select.setAttribute('aria-label', t('menuProfileLabel'));
    for (const profile of profiles) {
      const option = document.createElement('option');
      option.value = profile.id;
      option.textContent = profile.name || t('untitledProfile');
      option.selected = profile.id === active.id;
      select.appendChild(option);
    }
    select.addEventListener('change', async function () {
      const id = select.value;
      const resp = await sendMessage({ type: 'profile:setActive', id: id });
      if (!resp || !resp.ok) {
        showToast(t('toastError'));
        return;
      }
      menuState = resp.state;
      adoptProfileCache(menuState);
      settings = IFE.normalizeSettings(menuState.settings);
      const next = IFE.activeProfile(menuState);
      renderMenu();
      if (next) showToast(t('toastProfileSwitched', { name: next.name }));
    });
    profileBar.append(label, select);

    const oldPanel = menu.querySelector('.ife-panel');
    if (oldPanel) oldPanel.remove();
    const oldBody = menu.querySelector('.ife-body');
    const body = document.createElement('div');
    body.className = 'ife-body';
    body.setAttribute('role', 'menu');
    if (oldBody) oldBody.replaceWith(body);
    renderItemsInto(body, active);

    const oldQuick = menu.querySelector('.ife-quick');
    if (oldQuick) oldQuick.remove();
    const quick = document.createElement('div');
    quick.className = 'ife-quick';

    const addButton = createActionButton(
      [
        {
          tag: 'path',
          attributes: {
            d: 'M8 3.2v9.6M3.2 8h9.6',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '1.7',
            'stroke-linecap': 'round'
          }
        }
      ],
      t('menuAddToProfile'),
      t('menuAddHint')
    );
    addButton.addEventListener('click', function (event) {
      if (event.ctrlKey || event.metaKey) {
        quickAddFromField('top');
      } else {
        showAddPanel(getFieldValue(targetField), 'end');
      }
    });

    const passButton = createActionButton(
      [
        {
          tag: 'path',
          attributes: {
            d: 'M5.2 7.2V5.6a2.8 2.8 0 1 1 5.6 0v1.6',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '1.5',
            'stroke-linecap': 'round'
          }
        },
        {
          tag: 'rect',
          attributes: {
            x: '3.4',
            y: '7.2',
            width: '9.2',
            height: '6.2',
            rx: '1.4',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': '1.5'
          }
        }
      ],
      t('menuGeneratePassword'),
      t('menuGeneratePassword')
    );
    passButton.addEventListener('click', showPasswordPanel);

    quick.append(addButton, passButton);
    const footer = menu.querySelector('.ife-footer');
    if (footer) footer.before(quick);

    renderFooter(footer);
    if (targetField) placeMenu(targetField.getBoundingClientRect());
  }

  function renderItemsInto(body, profile) {
    body.textContent = '';
    itemButtons = [];

    const parsed = (profile.lines || []).map(IFE.parseLine);
    let lastWasSeparator = true;
    let hasItems = false;

    for (const item of parsed) {
      if (item.type === 'separator') {
        if (!lastWasSeparator) {
          const separator = document.createElement('div');
          separator.className = 'ife-separator';
          separator.setAttribute('role', 'separator');
          body.appendChild(separator);
          lastWasSeparator = true;
        }
        continue;
      }
      if (item.type !== 'item') continue;

      hasItems = true;
      lastWasSeparator = false;

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ife-item' + (item.styles.length ? ' ' + item.styles.join(' ') : '');
      button.setAttribute('role', 'menuitem');

      const label = document.createElement('span');
      label.className = 'ife-item-label';
      label.textContent = IFE.menuLabel(item, t);
      button.appendChild(label);

      if (item.segments.length > 1) {
        const meta = document.createElement('span');
        meta.className = 'ife-item-meta';
        meta.textContent = t('menuFieldsMeta', { n: item.segments.length });
        button.appendChild(meta);
      }

      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        const field = targetField;
        const mods = { ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey };
        closeMenu();
        if (field) insertItem(field, item, mods);
      });

      body.appendChild(button);
      itemButtons.push(button);
    }

    if (!hasItems) {
      const empty = document.createElement('div');
      empty.className = 'ife-empty';
      const strong = document.createElement('strong');
      strong.textContent = t('menuEmptyTitle');
      const text = document.createElement('div');
      text.textContent = t('menuEmptyBody');
      empty.append(strong, text);
      body.appendChild(empty);
    }
  }

  function renderFooter(footer) {
    if (!footer) return;
    footer.textContent = '';

    const hint = document.createElement('div');
    hint.className = 'ife-hint';
    hint.textContent = t('menuShortcutHint');

    const options = document.createElement('button');
    options.type = 'button';
    options.className = 'ife-link';
    options.textContent = t('menuOptions');
    options.addEventListener('click', function () {
      sendMessage({ type: 'options:open' });
      closeMenu();
    });

    const checkLabel = document.createElement('label');
    checkLabel.className = 'ife-check';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = settings.enabled;
    const checkText = document.createElement('span');
    checkText.textContent = t('menuEnabled');
    checkLabel.append(checkbox, checkText);
    checkbox.addEventListener('change', async function () {
      const enabled = checkbox.checked;
      const resp = await sendMessage({ type: 'settings:update', patch: { enabled: enabled } });
      if (!resp || !resp.ok) {
        checkbox.checked = !enabled;
        showToast(t('toastError'));
        return;
      }
      settings = IFE.normalizeSettings(resp.state.settings);
      if (!settings.enabled) {
        closeMenu();
        showToast(t('menuDisabled'));
      } else {
        showToast(t('toastEnabled'));
      }
    });

    footer.append(hint, options, checkLabel);
  }

  function renderMenuError() {
    if (!menu) return;
    const body = menu.querySelector('.ife-body');
    if (!body) return;
    body.textContent = '';
    const empty = document.createElement('div');
    empty.className = 'ife-empty';
    const strong = document.createElement('strong');
    strong.textContent = t('menuError');
    const text = document.createElement('div');
    text.textContent = t('menuLoadingError');
    empty.append(strong, text);
    body.appendChild(empty);
  }

  function createActionButton(elements, text, title) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ife-action';
    button.title = title || text;

    const icon = svgNode('svg', {
      viewBox: '0 0 16 16',
      width: '16',
      height: '16',
      'aria-hidden': 'true'
    });
    for (const element of elements) {
      icon.appendChild(svgNode(element.tag, element.attributes));
    }
    const label = document.createElement('span');
    label.textContent = text;
    button.append(icon, label);
    return button;
  }

  function placeMenu(rect) {
    if (!menu) return;
    const width = menu.offsetWidth || 330;
    const height = menu.offsetHeight || 220;
    const margin = 8;

    let left;
    if (settings.markerSide === 'left') {
      left = Math.min(rect.left, window.innerWidth - width - margin);
    } else {
      left = rect.right - width;
    }
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));

    let top = rect.bottom + 6;
    if (top + height > window.innerHeight - margin) {
      const above = rect.top - height - 6;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - height - margin);
    }

    menu.style.left = Math.round(left) + 'px';
    menu.style.top = Math.round(top) + 'px';
  }

  function bindOutsideClose() {
    if (outsideHandler) return;
    outsideHandler = function (event) {
      if (!menuOpen) return;
      if (isEventInsideUi(event)) return;
      closeMenu();
    };
    document.addEventListener('pointerdown', outsideHandler, true);
  }

  function unbindOutsideClose() {
    if (!outsideHandler) return;
    document.removeEventListener('pointerdown', outsideHandler, true);
    outsideHandler = null;
  }

  function isEventInsideUi(event) {
    if (!host) return false;
    try {
      if (event.composedPath && event.composedPath().indexOf(host) !== -1) return true;
    } catch (_) {}
    return event.target === host;
  }

  function closeMenu() {
    const field = targetField;
    unbindOutsideClose();
    if (menu) {
      menu.remove();
      menu = null;
    }
    menuOpen = false;
    menuState = null;
    itemButtons = [];
    if (field) scheduleMarkerHide(field);
  }

  function onMenuKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      const panel = menu && menu.querySelector('.ife-panel');
      if (panel) {
        panel.remove();
        if (menu) menu.focus({ preventScroll: true });
      } else {
        closeMenu();
      }
      return;
    }

    const target = event.target;
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'SELECT')) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!itemButtons.length) return;
      event.preventDefault();
      event.stopPropagation();
      const focused = (shadow && shadow.activeElement) || document.activeElement;
      let index = itemButtons.indexOf(focused);
      if (index === -1) index = event.key === 'ArrowDown' ? -1 : 0;
      index += event.key === 'ArrowDown' ? 1 : -1;
      if (index < 0) index = itemButtons.length - 1;
      if (index >= itemButtons.length) index = 0;
      itemButtons[index].focus({ preventScroll: false });
    }
  }

  function onPageKeydown(event) {
    if (event.defaultPrevented || event.isComposing) return;
    if (suggestOpen && handleSuggestKeydown(event)) return;
    if (event.repeat) return;

    if (event.key === 'Escape' && menuOpen) {
      event.preventDefault();
      closeMenu();
      return;
    }

    if (!settings.enabled) return;
    if (!isSiteAllowedHere()) return;
    if (!event.ctrlKey || event.altKey || event.metaKey) return;

    const active = getTextField(document.activeElement);
    const field = active || lastField;

    if ((event.key === '0' || event.code === 'Digit0') && !event.shiftKey) {
      if (!field) return;
      event.preventDefault();
      event.stopPropagation();
      lastField = field;
      openMenu(field);
      return;
    }

    if ((event.key === '0' || event.code === 'Digit0') && event.shiftKey) {
      if (!field) return;
      event.preventDefault();
      event.stopPropagation();
      lastField = field;
      openMenu(field);
      return;
    }

    if (!event.shiftKey && /^[1-9]$/.test(event.key)) {
      if (!field) return;
      event.preventDefault();
      event.stopPropagation();
      lastField = field;
      insertNth(Number(event.key), field);
    }
  }

  function onFocusIn(event) {
    if (!isActiveHere()) return;
    const field = getTextField(event.target);
    if (!field) return;
    lastField = field;
    if (!markers.has(field) && isMarkable(field)) addMarker(field);
    showMarker(field);
  }

  function onFocusOut(event) {
    const field = getTextField(event.target);
    if (!field) return;
    if (suggestField === field) closeSuggestions();
    scheduleMarkerHide(field);
  }

  function onPointerOver(event) {
    if (!isActiveHere()) return;
    const field = getTextField(event.target);
    if (!field) return;
    if (!markers.has(field) && isMarkable(field)) addMarker(field);
    lastField = field;
    hoveredField = field;
    showMarker(field);
  }

  function onPointerOut(event) {
    const field = getTextField(event.target);
    if (!field) return;
    if (event.relatedTarget && field.contains(event.relatedTarget)) return;
    if (hoveredField === field) hoveredField = null;
    scheduleMarkerHide(field);
  }

  function onContextMenu(event) {
    const field = getTextField(event.target);
    if (field) lastField = field;
  }

  function onScroll(event) {
    if (menuOpen && !isEventInsideUi(event)) closeMenu();
    if (suggestOpen && !isEventInsideUi(event)) closeSuggestions();
    schedulePositions();
  }

  function onResize() {
    if (menuOpen) closeMenu();
    if (suggestOpen) closeSuggestions();
    schedulePositions();
  }

  function getTextField(node) {
    let element = node;
    if (element && element.nodeType !== 1) element = element.parentElement;
    if (!element || !element.closest) return null;
    if (!element.matches('input, textarea')) element = element.closest('input, textarea');
    if (!element || !isTextField(element)) return null;
    if (element.disabled || element.readOnly) return null;
    return element;
  }

  function scheduleProfileCacheRefresh() {
    clearTimeout(profileCacheTimer);
    profileCacheTimer = setTimeout(function () {
      profileCacheTimer = 0;
      refreshProfileCache();
    }, 150);
  }

  function adoptProfileCache(state) {
    if (!state || !Array.isArray(state.profiles)) return;
    profileCache = {
      profiles: state.profiles,
      activeProfileId: state.activeProfileId
    };
  }

  function refreshProfileCache() {
    if (profileCachePromise) return profileCachePromise;
    profileCachePromise = (async function () {
      const resp = await sendMessage({ type: 'state:get' });
      profileCachePromise = null;
      if (resp && resp.ok && resp.state) adoptProfileCache(resp.state);
      return profileCache;
    })();
    return profileCachePromise;
  }

  function activeCachedProfile() {
    return profileCache ? IFE.activeProfile(profileCache) : null;
  }

  function optimisticallyBumpUsage(line) {
    const profile = activeCachedProfile();
    if (!profile || !Array.isArray(profile.lines) || profile.lines.indexOf(line) === -1) return;
    const usage = profile.usage && typeof profile.usage === 'object' ? profile.usage : {};
    const previous = usage[line] && typeof usage[line] === 'object' ? usage[line] : null;
    usage[line] = {
      count: Math.min(IFE.MAX_USAGE_COUNT, (previous ? Number(previous.count) || 0 : 0) + 1),
      lastUsed: Date.now()
    };
    profile.usage = usage;
  }

  function recordUsage(line) {
    if (typeof line !== 'string' || !line) return;
    optimisticallyBumpUsage(line);
    sendMessage({ type: 'item:used', raw: line }).then(function (resp) {
      if (resp && resp.ok && resp.state) adoptProfileCache(resp.state);
    });
  }

  function isSuggestibleField(field) {
    if (!field || !isTextField(field) || field.disabled || field.readOnly) return false;
    if (field.matches('input')) {
      const type = (field.getAttribute('type') || 'text').toLowerCase();
      if (type === 'password') return false;
    }
    return isFillable(field);
  }

  function onFieldInput(event) {
    if (suppressSuggestInput) return;
    if (!isActiveHere() || !settings.suggestionsEnabled) {
      if (suggestOpen) closeSuggestions();
      return;
    }
    const field = getTextField(event.target);
    if (!field || !isSuggestibleField(field)) {
      if (suggestOpen) closeSuggestions();
      return;
    }
    if (event.isComposing) return;

    if (!profileCache) {
      refreshProfileCache().then(function () {
        if (document.activeElement === field) updateSuggestions(field);
      });
      return;
    }
    updateSuggestions(field);
  }

  function updateSuggestions(field) {
    if (!field || !field.isConnected) {
      closeSuggestions();
      return;
    }
    const profile = activeCachedProfile();
    if (!profile) {
      closeSuggestions();
      return;
    }

    const value = getFieldValue(field);
    let caretStart = value.length;
    let caretEnd = value.length;
    try {
      if (typeof field.selectionStart === 'number') caretStart = field.selectionStart;
      if (typeof field.selectionEnd === 'number') caretEnd = field.selectionEnd;
    } catch (_) {}

    const rows = IFE.suggestItems(profile, {
      value: value,
      caretStart: caretStart,
      caretEnd: caretEnd,
      multiline: field.tagName === 'TEXTAREA'
    });
    if (!rows.length) {
      closeSuggestions();
      return;
    }
    renderSuggestions(field, rows);
  }

  function ensureSuggestEl() {
    if (suggestEl && suggestEl.isConnected) return suggestEl;
    suggestEl = document.createElement('div');
    suggestEl.className = 'ife-suggest';
    suggestEl.addEventListener('mousedown', function (event) {
      event.preventDefault();
    });
    layer.appendChild(suggestEl);
    return suggestEl;
  }

  function renderSuggestions(field, rows) {
    const el = ensureSuggestEl();
    el.textContent = '';
    suggestRows = rows;
    suggestField = field;
    suggestIndex = 0;
    suggestOpen = true;

    const list = document.createElement('div');
    list.className = 'ife-suggest-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', t('suggestLabel'));

    rows.forEach(function (row, index) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ife-suggest-item' + (index === suggestIndex ? ' is-active' : '');
      button.id = 'ife-suggest-opt-' + index;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', index === suggestIndex ? 'true' : 'false');

      const label = document.createElement('span');
      label.className = 'ife-suggest-label';
      appendHighlightedText(label, row.text, row.matchStart, row.matchEnd);

      const meta = document.createElement('span');
      meta.className = 'ife-suggest-meta';
      if (row.count > 0) {
        meta.textContent = '×' + row.count;
        meta.title = t('suggestUsage', { n: row.count });
      }

      button.append(label, meta);
      button.addEventListener('mouseenter', function () {
        setSuggestIndex(index, false);
      });
      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        acceptSuggestion(index);
      });
      list.appendChild(button);
    });

    const hint = document.createElement('div');
    hint.className = 'ife-suggest-hint';
    hint.textContent = t('suggestHint');

    el.append(list, hint);
    placeSuggestions(field);
    bindSuggestOutside();
  }

  function foldWithMap(text) {
    const source = String(text);
    let folded = '';
    const map = [];
    let offset = 0;
    for (const ch of source) {
      const part = IFE.foldSearch(ch);
      for (let i = 0; i < part.length; i++) map.push(offset);
      folded += part;
      offset += ch.length;
    }
    map.push(source.length);
    return { folded: folded, map: map };
  }

  function appendHighlightedText(container, text, matchStart, matchEnd) {
    const source = String(text);
    const info = foldWithMap(source);
    const startIndex = Math.max(0, Math.min(matchStart, info.folded.length));
    const endIndex = Math.max(startIndex, Math.min(matchEnd, info.folded.length));
    const start = info.map[startIndex];
    const end = info.map[endIndex];

    if (start > 0) container.appendChild(document.createTextNode(source.slice(0, start)));
    if (end > start) {
      const typed = document.createElement('span');
      typed.className = 'ife-suggest-typed';
      typed.textContent = source.slice(start, end);
      container.appendChild(typed);
    }
    if (end < source.length) {
      const rest = document.createElement('span');
      rest.className = 'ife-suggest-rest';
      rest.textContent = source.slice(end);
      container.appendChild(rest);
    }
  }

  function setSuggestIndex(index, scroll) {
    if (!suggestEl || !suggestRows.length) return;
    const count = suggestRows.length;
    suggestIndex = ((index % count) + count) % count;
    const items = suggestEl.querySelectorAll('.ife-suggest-item');
    items.forEach(function (node, i) {
      const active = i === suggestIndex;
      node.classList.toggle('is-active', active);
      node.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (scroll !== false) {
      const list = suggestEl.querySelector('.ife-suggest-list');
      const activeNode = items[suggestIndex];
      if (list && activeNode) {
        if (activeNode.offsetTop < list.scrollTop) list.scrollTop = activeNode.offsetTop;
        else if (activeNode.offsetTop + activeNode.offsetHeight > list.scrollTop + list.clientHeight) {
          list.scrollTop = activeNode.offsetTop + activeNode.offsetHeight - list.clientHeight;
        }
      }
    }
  }

  function placeSuggestions(field) {
    if (!suggestEl || !field) return;
    const rect = field.getBoundingClientRect();
    const margin = 8;
    const viewportW = window.innerWidth || document.documentElement.clientWidth || 0;
    const viewportH = window.innerHeight || document.documentElement.clientHeight || 0;
    const width = Math.max(220, Math.min(360, rect.width || 0, viewportW - margin * 2));
    suggestEl.style.width = Math.round(width) + 'px';
    const height = suggestEl.offsetHeight || 180;

    let left = rect.left;
    if (left + width > viewportW - margin) left = viewportW - width - margin;
    if (left < margin) left = margin;

    let top = rect.bottom + 4;
    if (top + height > viewportH - margin) {
      const above = rect.top - height - 4;
      if (above >= margin) top = above;
      else top = Math.max(margin, viewportH - height - margin);
    }

    suggestEl.style.left = Math.round(left) + 'px';
    suggestEl.style.top = Math.round(top) + 'px';
  }

  function bindSuggestOutside() {
    if (suggestOutsideHandler) return;
    suggestOutsideHandler = function (event) {
      if (!suggestOpen) return;
      if (isEventInsideUi(event)) return;
      closeSuggestions();
    };
    document.addEventListener('pointerdown', suggestOutsideHandler, true);
  }

  function unbindSuggestOutside() {
    if (!suggestOutsideHandler) return;
    document.removeEventListener('pointerdown', suggestOutsideHandler, true);
    suggestOutsideHandler = null;
  }

  function closeSuggestions() {
    unbindSuggestOutside();
    if (suggestEl) {
      suggestEl.remove();
      suggestEl = null;
    }
    suggestOpen = false;
    suggestRows = [];
    suggestIndex = -1;
    suggestField = null;
  }

  function acceptSuggestion(index) {
    const field = suggestField;
    const row = suggestRows[index];
    if (!field || !field.isConnected || !row) return;
    const value = getFieldValue(field);
    const start = Math.max(0, Math.min(value.length, row.rangeStart));
    const end = Math.max(start, Math.min(value.length, row.rangeEnd));
    const nextValue = value.slice(0, start) + row.text + value.slice(end);
    const caret = start + row.text.length;
    closeSuggestions();
    setFieldValue(field, nextValue);
    try {
      field.focus({ preventScroll: true });
      if (typeof field.setSelectionRange === 'function') field.setSelectionRange(caret, caret);
    } catch (_) {}
    recordUsage(row.line);
  }

  function handleSuggestKeydown(event) {
    if (!suggestOpen) return false;
    const activeField = getTextField(document.activeElement);
    if (!activeField || activeField !== suggestField) {
      closeSuggestions();
      return false;
    }

    const key = event.key;
    const plain = !event.ctrlKey && !event.altKey && !event.metaKey;
    if ((key === 'ArrowDown' || key === 'ArrowUp') && plain && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      if (suggestRows.length) setSuggestIndex(suggestIndex + (key === 'ArrowDown' ? 1 : -1));
      return true;
    }
    if (key === 'Enter' && plain && !event.shiftKey && suggestIndex >= 0) {
      event.preventDefault();
      event.stopPropagation();
      acceptSuggestion(suggestIndex);
      return true;
    }
    if (key === 'Tab' && plain && !event.shiftKey && suggestIndex >= 0) {
      event.preventDefault();
      event.stopPropagation();
      acceptSuggestion(suggestIndex);
      return true;
    }
    if (key === 'Escape' && plain) {
      event.preventDefault();
      event.stopPropagation();
      closeSuggestions();
      return true;
    }
    return false;
  }

  async function insertNth(number, field) {
    let state = menuState;
    if (!state) {
      const resp = await sendMessage({ type: 'state:get' });
      if (!resp || !resp.ok) {
        showToast(t('toastError'));
        return;
      }
      state = resp.state;
      settings = IFE.normalizeSettings(state.settings);
      t = IFE.makeT(IFE.resolveLanguage(settings.uiLanguage));
    }

    const profile = IFE.activeProfile(state);
    if (!profile) return;
    const items = profile.lines.map(IFE.parseLine).filter((item) => item.type === 'item');
    const item = items[number - 1];
    if (!item) {
      showToast(t('menuNoItemsForShortcut', { n: number }));
      return;
    }
    if (menuOpen) closeMenu();
    insertItem(field, item, { ctrl: false, shift: false });
  }

  async function insertItem(field, item, mods) {
    closeSuggestions();
    if (!field || !field.isConnected) {
      showToast(t('toastNoField'));
      return;
    }

    // Start clipboard access immediately so Firefox still sees the user gesture.
    const clipboardPromise = item.hasClipboard ? readClipboard() : null;

    const context = {
      settings: settings,
      lastPassword: lastPassword,
      oldText: getFieldValue(field),
      clipboardText: ''
    };

    if (clipboardPromise) {
      try {
        context.clipboardText = await clipboardPromise;
      } catch (_) {
        context.clipboardText = '';
      }
    }

    let resolved;
    try {
      resolved = IFE.resolveItem(item, context);
    } catch (_) {
      showToast(t('toastError'));
      return;
    }

    if (resolved.generatedPassword) rememberPassword(resolved.generatedPassword);

    if (resolved.copy) {
      const ok = await copyText(resolved.generatedPassword || resolved.segments[0] || '');
      if (ok) showToast(t('toastCopied'));
      else showToast(t('toastCopyError'));
    }

    if (!resolved.segments.length) return;

    if (mods && mods.ctrl) {
      const text = resolved.segments.join(field.tagName === 'TEXTAREA' ? '\n' : ' ');
      insertAtCursor(field, text);
      recordUsage(item.raw);
      return;
    }

    const following = getFollowingFields(field);
    const fields = [field].concat(following).slice(0, MAX_FILL_FIELDS);
    let filled = 0;

    if (mods && mods.shift) {
      for (let i = 0; i < fields.length; i++) {
        const value = resolved.segments.length > 1 ? resolved.segments[i % resolved.segments.length] : resolved.segments[0];
        setFieldValue(fields[i], value);
        filled++;
      }
    } else {
      const count = Math.min(fields.length, resolved.segments.length);
      for (let i = 0; i < count; i++) {
        setFieldValue(fields[i], resolved.segments[i]);
        filled++;
      }
      if (filled < resolved.segments.length) {
        showToast(t('menuFillPartial', { n: filled }));
      }
    }
    if (filled > 0) recordUsage(item.raw);

    try {
      field.focus({ preventScroll: true });
      if (typeof field.setSelectionRange === 'function') {
        const end = field.value.length;
        field.setSelectionRange(end, end);
      }
    } catch (_) {}
  }

  function getFollowingFields(field) {
    const root = findFormRoot(field);
    if (!root) return [];
    let all;
    try {
      all = Array.prototype.slice.call(root.querySelectorAll('input, textarea'));
    } catch (_) {
      return [];
    }
    return all.filter(function (candidate) {
      if (candidate === field) return false;
      if (!isFillable(candidate)) return false;
      return Boolean(field.compareDocumentPosition(candidate) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
  }

  function findFormRoot(field) {
    if (field.form) return field.form;
    let node = field.parentElement;
    for (let depth = 0; depth < 6 && node; depth++) {
      try {
        const count = node.querySelectorAll('input, textarea').length;
        if (count > 1) return node;
      } catch (_) {}
      node = node.parentElement;
    }
    return null;
  }

  function getFieldValue(field) {
    if (!field) return '';
    try {
      return String(field.value == null ? '' : field.value);
    } catch (_) {
      return '';
    }
  }

  function setFieldValue(field, value) {
    if (!field) return;
    try {
      field.focus({ preventScroll: true });
    } catch (_) {}
    const text = String(value == null ? '' : value);
    try {
      const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) descriptor.set.call(field, text);
      else field.value = text;
    } catch (_) {
      try {
        field.value = text;
      } catch (__) {}
    }
    dispatchValueEvents(field);
  }

  function insertAtCursor(field, text) {
    try {
      field.focus({ preventScroll: true });
      const start = typeof field.selectionStart === 'number' ? field.selectionStart : field.value.length;
      const end = typeof field.selectionEnd === 'number' ? field.selectionEnd : start;
      if (typeof field.setRangeText === 'function') {
        field.setRangeText(String(text), start, end, 'end');
      } else {
        field.value = field.value.slice(0, start) + text + field.value.slice(end);
      }
    } catch (_) {
      setFieldValue(field, getFieldValue(field) + text);
      return;
    }
    dispatchValueEvents(field);
  }

  function dispatchValueEvents(field) {
    suppressSuggestInput = true;
    try {
      field.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) {
    } finally {
      suppressSuggestInput = false;
    }
  }

  function showAddPanel(prefill, position) {
    if (!menu) return;
    const existing = menu.querySelector('.ife-panel');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.className = 'ife-panel';

    const title = document.createElement('p');
    title.className = 'ife-panel-title';
    title.textContent = t('menuAddTitle');

    const textarea = document.createElement('textarea');
    textarea.value = prefill || '';
    textarea.placeholder = t('menuAddPlaceholder');
    textarea.spellcheck = false;

    const hint = document.createElement('p');
    hint.className = 'ife-syntax';
    hint.textContent = t('menuAddSyntaxHint');

    const row = document.createElement('div');
    row.className = 'ife-row';
    const grow = document.createElement('span');
    grow.className = 'ife-grow';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'ife-btn';
    cancel.textContent = t('menuCancel');
    cancel.addEventListener('click', function () {
      panel.remove();
      if (menu) menu.focus({ preventScroll: true });
    });

    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'ife-btn primary';
    save.textContent = t('menuAddSave');
    save.addEventListener('click', async function () {
      const value = textarea.value;
      if (!value.trim()) {
        showToast(t('toastEmptyField'));
        textarea.focus();
        return;
      }
      save.disabled = true;
      const ok = await addLine(value, position || 'end');
      save.disabled = false;
      if (ok && menu) {
        renderMenu();
        if (menu) menu.focus({ preventScroll: true });
      }
    });

    textarea.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        save.click();
      }
    });

    row.append(grow, cancel, save);
    panel.append(title, textarea, hint, row);
    const footer = menu.querySelector('.ife-footer');
    if (footer) footer.before(panel);
    else menu.appendChild(panel);
    if (targetField) placeMenu(targetField.getBoundingClientRect());

    setTimeout(function () {
      textarea.focus();
      textarea.select();
    }, 0);
  }

  async function quickAddFromField(direction) {
    const field = targetField;
    const value = getFieldValue(field);
    if (!value.trim()) {
      if (menu) {
        showAddPanel('', direction === 'top' ? 'top' : 'end');
        const textarea = menu.querySelector('.ife-panel textarea');
        if (textarea) textarea.focus();
      }
      return;
    }
    const ok = await addLine(value, direction);
    if (ok && menu) {
      renderMenu();
      menu.focus({ preventScroll: true });
    }
  }

  async function addLine(value, position) {
    const line = String(value).replace(/\r\n?/g, '\n').replace(/\n/g, '@@');
    const resp = await sendMessage({ type: 'line:add', text: line, position: position });
    if (!resp || !resp.ok) {
      showToast(t('toastAddError'));
      return false;
    }
    menuState = resp.state;
    adoptProfileCache(menuState);
    settings = IFE.normalizeSettings(menuState.settings);
    showToast(t('menuSaved'));
    return true;
  }

  function showPasswordPanel() {
    if (!menu) return;
    const existing = menu.querySelector('.ife-panel');
    if (existing) existing.remove();

    const panel = document.createElement('div');
    panel.className = 'ife-panel';

    const title = document.createElement('p');
    title.className = 'ife-panel-title';
    title.textContent = t('menuPasswordPanelTitle');

    let password = IFE.generatePassword(settings);
    rememberPassword(password);

    const row = document.createElement('div');
    row.className = 'ife-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'ife-password-input';
    input.value = password;
    input.spellcheck = false;
    input.setAttribute('aria-label', t('menuPasswordPreviewLabel'));
    input.addEventListener('focus', function () {
      input.select();
    });

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'ife-btn';
    copy.textContent = t('menuCopy');
    copy.addEventListener('click', async function () {
      const ok = await copyText(input.value);
      showToast(ok ? t('toastCopied') : t('toastCopyError'));
    });

    const use = document.createElement('button');
    use.type = 'button';
    use.className = 'ife-btn primary';
    use.textContent = t('menuUse');
    use.addEventListener('click', function () {
      const field = targetField;
      if (!field || !field.isConnected) {
        showToast(t('toastNoField'));
        return;
      }
      const value = input.value;
      rememberPassword(value);
      setFieldValue(field, value);
      closeMenu();
    });

    row.append(input, copy, use);

    const actions = document.createElement('div');
    actions.className = 'ife-row';
    const regenerate = document.createElement('button');
    regenerate.type = 'button';
    regenerate.className = 'ife-btn';
    regenerate.textContent = t('menuRegenerate');
    regenerate.addEventListener('click', function () {
      password = IFE.generatePassword(settings);
      input.value = password;
      rememberPassword(password);
      input.focus();
      input.select();
    });
    actions.append(regenerate);

    panel.append(title, row, actions);
    const footer = menu.querySelector('.ife-footer');
    if (footer) footer.before(panel);
    else menu.appendChild(panel);
    if (targetField) placeMenu(targetField.getBoundingClientRect());

    setTimeout(function () {
      input.focus();
      input.select();
    }, 0);
  }

  async function toggleMarkerSide() {
    const next = settings.markerSide === 'left' ? 'right' : 'left';
    settings = IFE.normalizeSettings(Object.assign({}, settings, { markerSide: next }));
    updatePositions();
    await sendMessage({ type: 'settings:update', patch: { markerSide: next } });
    showToast(next === 'left' ? t('toastMovedLeft') : t('toastMovedRight'));
  }

  async function rememberPassword(password) {
    lastPassword = password;
    try {
      if (browser.storage && browser.storage.session) {
        await browser.storage.session.set({ lastPassword: password });
      }
    } catch (_) {}
  }

  async function loadLastPassword() {
    try {
      if (browser.storage && browser.storage.session) {
        const data = await browser.storage.session.get('lastPassword');
        if (data && data.lastPassword) lastPassword = data.lastPassword;
      }
    } catch (_) {}
  }

  async function readClipboard() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) return await navigator.clipboard.readText();
    } catch (_) {}
    return '';
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(String(text));
        return true;
      }
    } catch (_) {}
    try {
      const area = document.createElement('textarea');
      area.value = String(text);
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  async function sendMessage(message) {
    try {
      return await browser.runtime.sendMessage(message);
    } catch (_) {
      return { ok: false };
    }
  }

  async function handleRuntimeMessage(message) {
    if (message.type === 'ui:ping') return { ok: true };

    if (!settings.enabled) {
      showToast(t('toastDisabled'));
      return { ok: false, error: 'disabled' };
    }

    if (!isSiteAllowedHere()) {
      return { ok: false, error: 'site-not-allowed' };
    }

    if (message.type === 'ui:insert-item') {
      const item = IFE.parseLine(message.raw || '');
      if (item.type !== 'item') return { ok: false, error: 'invalid' };
      const field = getTextField(document.activeElement) || lastField;
      if (!field) {
        showToast(t('toastNoField'));
        return { ok: false, error: 'no-field' };
      }
      await insertItem(field, item, { ctrl: false, shift: false });
      return { ok: true };
    }

    if (message.type === 'ui:open-menu') {
      const field = getTextField(document.activeElement) || lastField || firstMarkedField();
      if (!field) {
        showToast(t('toastNoField'));
        return { ok: false, error: 'no-field' };
      }
      lastField = field;
      openMenu(field);
      return { ok: true };
    }

    if (message.type === 'ui:save-field') {
      const field = getTextField(document.activeElement) || lastField;
      if (!field) {
        showToast(t('toastNoField'));
        return { ok: false, error: 'no-field' };
      }
      const value = getFieldValue(field);
      if (!value.trim()) {
        showToast(t('toastEmptyField'));
        return { ok: false, error: 'empty' };
      }
      const line = value.replace(/\r\n?/g, '\n').replace(/\n/g, '@@');
      const resp = await sendMessage({ type: 'line:add', text: line, position: 'end' });
      if (!resp || !resp.ok) {
        showToast(t('toastAddError'));
        return { ok: false, error: 'save-failed' };
      }
      showToast(t('toastSavedField'));
      return { ok: true };
    }

    if (message.type === 'ui:insert-password') {
      const field = getTextField(document.activeElement) || lastField || firstMarkedField();
      if (!field) {
        showToast(t('toastNoField'));
        return { ok: false, error: 'no-field' };
      }
      const password = IFE.generatePassword(settings);
      rememberPassword(password);
      setFieldValue(field, password);
      showToast(t('toastPasswordInserted'));
      return { ok: true };
    }

    return { ok: false, error: 'unknown' };
  }

  function firstMarkedField() {
    for (const field of markers.keys()) {
      if (field.isConnected && isMarkable(field)) return field;
    }
    return null;
  }

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('show');
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2400);
  }
})();
