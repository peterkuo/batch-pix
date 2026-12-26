'use strict';

(() => {
  const STORAGE_LANG = 'batch-pix.language';
  const STORAGE_SETTINGS = 'batch-pix.settings';
  const SETTINGS_SCHEMA_VERSION = 2;
  const SHARE_URL = 'https://peterkuo.github.io/batch-pix/';

  const DEFAULT_SETTINGS = {
    format: 'image/webp',
    quality: 80,
    maxEdge: 1920,
    ratio: 'orig',
    wmEnabled: false,
    wmText: '',
    wmPos: 'br',
    wmOpacity: 75,
    wmColor: '#FFFFFF',
    wmSize: 100,
    renameEnabled: false,
    renamePrefix: 'photo',
    renameStart: 1
  };

  const THUMB_MAX_EDGE = 360;

  const RATIO_MAP = {
    'orig': null,
    '4:5': 4 / 5,
    '1:1': 1,
    '16:9': 16 / 9,
    '9:16': 9 / 16
  };

  const EXT_MAP = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/png': 'png'
  };

  const SAFE_MAX_PIXELS = 16000000; // Guard against iOS Safari ~16.7 MP canvas limit

  const state = {
    lang: 'en',
    format: 'image/webp',
    quality: 80,
    maxEdge: 1920,
    ratio: 'orig',
    wmEnabled: false,
    wmText: '',
    wmPos: 'br',
    wmOpacity: 75,
    wmColor: '#FFFFFF',
    wmSize: 100,
    renameEnabled: false,
    renamePrefix: 'photo',
    renameStart: 1,
    isProcessing: false,
    cancelRequested: false,
    allDone: false,
    items: [],
    previewId: null
  };

  let previewToken = 0;
  let previewAfterUrl = null;
  let lastPreviewTrigger = null;
  let pendingClear = null;
  let pendingClearTimer = null;
  let toastActionFn = null;
  let errorShown = false;

  // Exposed for site.js update reload guard
  window.canBatchPixReload = () => !state.isProcessing && !state.items.some((it) => !it.isDemo);

  const $ = (id) => document.getElementById(id);
  const el = {
    language: $('language'),
    help: $('help'),
    helpDialog: $('helpDialog'),
    helpShare: $('helpShare'),
    version: $('version'),
    dropzone: $('dropzone'),
    dropzoneTrigger: $('dropzoneTrigger'),
    fileInput: $('fileInput'),
    btnPickFiles: $('btnPickFiles'),
    btnResetDemo: $('btnResetDemo'),
    btnClearQueue: $('btnClearQueue'),
    statsBanner: $('statsBanner'),
    statCount: $('statCount'),
    statOrig: $('statOrig'),
    statAfter: $('statAfter'),
    statSaving: $('statSaving'),
    statsActions: $('statsActions'),
    lblAfter: $('lblAfter'),
    btnShareResult: $('btnShareResult'),
    btnDownloadZip: $('btnDownloadZip'),
    batchProgressWrap: $('batchProgressWrap'),
    batchProgressFill: $('batchProgressFill'),
    presetSummary: $('presetSummary'),
    imageGrid: $('imageGrid'),
    emptyState: $('emptyState'),
    formatGroup: $('formatGroup'),
    formatHint: $('formatHint'),
    qualitySlider: $('qualitySlider'),
    qualityVal: $('qualityVal'),
    maxEdgeSelect: $('maxEdgeSelect'),
    presetGrid: $('presetGrid'),
    wmToggle: $('wmToggle'),
    wmFields: $('wmFields'),
    wmText: $('wmText'),
    wmPosGrid: $('wmPosGrid'),
    wmOpacity: $('wmOpacity'),
    wmOpacityVal: $('wmOpacityVal'),
    wmColorGroup: $('wmColorGroup'),
    wmColorPicker: $('wmColorPicker'),
    wmColorPickerLabel: $('wmColorPickerLabel'),
    wmSize: $('wmSize'),
    wmSizeVal: $('wmSizeVal'),
    renameToggle: $('renameToggle'),
    renameFields: $('renameFields'),
    renamePrefix: $('renamePrefix'),
    renameStart: $('renameStart'),
    renamePreview: $('renamePreview'),
    btnRunBatch: $('btnRunBatch'),
    btnStopBatch: $('btnStopBatch'),
    runBtnLabel: $('runBtnLabel'),
    btnMobilePrimary: $('btnMobilePrimary'),
    mobilePrimaryLabel: $('mobilePrimaryLabel'),
    btnMobileStop: $('btnMobileStop'),
    dragOverlay: $('dragOverlay'),
    previewModal: $('previewModal'),
    compareStage: $('compareStage'),
    modalCanvas: $('modalCanvas'),
    modalBeforeCanvas: $('modalBeforeCanvas'),
    compareDivider: $('compareDivider'),
    compareBadgeBefore: $('compareBadgeBefore'),
    compareBadgeAfter: $('compareBadgeAfter'),
    compareRange: $('compareRange'),
    compareHint: $('compareHint'),
    modalTitle: $('modalTitle'),
    modalMeta: $('modalMeta'),
    modalPrev: $('modalPrev'),
    modalNext: $('modalNext'),
    modalClose: $('modalClose'),
    toast: $('toast'),
    toastMsg: $('toastMsg'),
    toastAction: $('toastAction'),
    errorBanner: $('errorBanner'),
    btnErrorReset: $('btnErrorReset'),
    btnErrorReload: $('btnErrorReload')
  };

  function msg() {
    return messages[state.lang] || messages.en;
  }

  let toastTimer = null;
  function showToast(text, duration = 1800, action = null) {
    el.toastMsg.textContent = text;
    if (action && typeof action.onClick === 'function' && action.label) {
      toastActionFn = action.onClick;
      el.toastAction.textContent = action.label;
      el.toastAction.hidden = false;
      el.toast.classList.add('has-action');
    } else {
      toastActionFn = null;
      el.toastAction.hidden = true;
      el.toast.classList.remove('has-action');
    }
    if (typeof el.toast.showPopover === 'function') {
      try { if (!el.toast.matches(':popover-open')) el.toast.showPopover(); } catch { /* ignore */ }
    }
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show', 'has-action');
      if (typeof el.toast.hidePopover === 'function') {
        try { if (el.toast.matches(':popover-open')) el.toast.hidePopover(); } catch { /* ignore */ }
      }
      toastActionFn = null;
    }, duration);
  }

  function showErrorBanner(err) {
    const text = String((err && (err.message || err)) || '');
    if (text.includes('ResizeObserver loop')) return;
    if (errorShown || !el.errorBanner) return;
    errorShown = true;
    el.errorBanner.hidden = false;
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  function fmt(template, vars) {
    return String(template || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
  }

  /* ================= Settings & Language Persistence ================= */
  function resetSettingsToDefaults() {
    Object.assign(state, DEFAULT_SETTINGS);
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return;
      // Gracefully migrate legacy v1 records (no schemaVersion) or current v2 records
      const schemaVer = Number.isInteger(saved.schemaVersion) ? saved.schemaVersion : 1;
      if (schemaVer > SETTINGS_SCHEMA_VERSION) return;
      if (['image/webp', 'image/jpeg', 'image/png'].includes(saved.format)) state.format = saved.format;
      if (Number.isInteger(saved.quality) && saved.quality >= 50 && saved.quality <= 95) state.quality = saved.quality;
      if ([0, 1280, 1920, 2560].includes(saved.maxEdge)) state.maxEdge = saved.maxEdge;
      if (Object.hasOwn(RATIO_MAP, saved.ratio)) state.ratio = saved.ratio;
      if (typeof saved.wmEnabled === 'boolean') state.wmEnabled = saved.wmEnabled;
      if (typeof saved.wmText === 'string') state.wmText = saved.wmText.slice(0, 32);
      if (['tl', 'tr', 'bl', 'br'].includes(saved.wmPos)) state.wmPos = saved.wmPos;
      if (Number.isInteger(saved.wmOpacity) && saved.wmOpacity >= 15 && saved.wmOpacity <= 100) state.wmOpacity = saved.wmOpacity;
      if (typeof saved.wmColor === 'string' && /^#[0-9a-f]{6}$/i.test(saved.wmColor)) state.wmColor = saved.wmColor.toUpperCase();
      if (Number.isInteger(saved.wmSize) && saved.wmSize >= 50 && saved.wmSize <= 180) state.wmSize = saved.wmSize;
      if (typeof saved.renameEnabled === 'boolean') state.renameEnabled = saved.renameEnabled;
      if (typeof saved.renamePrefix === 'string') state.renamePrefix = saved.renamePrefix.slice(0, 24);
      if (Number.isInteger(saved.renameStart) && saved.renameStart >= 0 && saved.renameStart <= 9999) state.renameStart = saved.renameStart;
    } catch { /* ignore storage restrictions or corrupt JSON */ }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify({
        schemaVersion: SETTINGS_SCHEMA_VERSION,
        format: state.format,
        quality: state.quality,
        maxEdge: state.maxEdge,
        ratio: state.ratio,
        wmEnabled: state.wmEnabled,
        wmText: state.wmText,
        wmPos: state.wmPos,
        wmOpacity: state.wmOpacity,
        wmColor: state.wmColor,
        wmSize: state.wmSize,
        renameEnabled: state.renameEnabled,
        renamePrefix: state.renamePrefix,
        renameStart: state.renameStart
      }));
    } catch { /* ignore storage restrictions */ }
  }

  function resolveInitialLang() {
    const params = new URLSearchParams(location.search);
    const fromUrl = matchLanguage(params.get('lang'));
    if (fromUrl) return { lang: fromUrl, mode: fromUrl };
    try {
      const saved = matchLanguage(localStorage.getItem(STORAGE_LANG));
      if (saved) return { lang: saved, mode: saved };
    } catch { /* ignore */ }
    const detected = detectLanguage(navigator.languages, navigator.language);
    return { lang: detected, mode: 'auto' };
  }

  function populateLanguageSelect(selectedMode) {
    el.language.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = msg().auto;
    el.language.appendChild(autoOpt);

    for (const [code, data] of Object.entries(messages)) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = data.name;
      el.language.appendChild(opt);
    }
    el.language.value = selectedMode;
  }

  function applyLanguage() {
    const t = msg();
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t.pageTitle;
    const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitle) appleTitle.setAttribute('content', t.appName);
    el.language.setAttribute('aria-label', t.language);
    el.help.setAttribute('aria-label', t.help);
    const closeBtn = $('close');
    if (closeBtn) closeBtn.setAttribute('aria-label', t.close);
    const autoOpt = el.language.querySelector('option[value="auto"]');
    if (autoOpt) autoOpt.textContent = t.auto;
    el.wmText.placeholder = t.wmPlaceholder;
    if (el.renamePrefix) {
      el.renamePrefix.placeholder = t.renamePlaceholder;
      el.renamePrefix.setAttribute('aria-label', t.lblRenamePrefix);
    }
    if (el.renameStart) el.renameStart.setAttribute('aria-label', t.lblRenameStart);
    if (el.compareRange) el.compareRange.setAttribute('aria-label', t.baSliderLabel);
    if (el.wmColorGroup) {
      el.wmColorGroup.setAttribute('aria-label', t.lblWmColor);
      const swatchKeys = { '#FFFFFF': 'wmColorWhite', '#111827': 'wmColorDark', '#F97316': 'wmColorOrange' };
      el.wmColorGroup.querySelectorAll('.swatch-btn').forEach((btn) => {
        const k = swatchKeys[btn.dataset.color];
        if (k && t[k]) btn.setAttribute('aria-label', t[k]);
      });
    }
    if (el.wmColorPicker) el.wmColorPicker.setAttribute('aria-label', t.wmColorCustom);
    if (el.wmColorPickerLabel) el.wmColorPickerLabel.title = t.wmColorCustom;

    document.querySelectorAll('[data-text]').forEach((node) => {
      const key = node.dataset.text;
      if (typeof t[key] !== 'string') return;
      if (key.startsWith('help') && t[key].includes('**')) {
        renderRichText(node, t[key]);
      } else {
        node.textContent = t[key];
      }
    });
    if (el.version) el.version.textContent = RELEASE;
    syncControlsToState();
    renderStats();
    renderGrid();
  }

  function renderRichText(node, raw) {
    node.textContent = '';
    const parts = raw.split(/\*\*([^*]+)\*\*/g);
    parts.forEach((part, idx) => {
      if (!part) return;
      if (idx % 2 === 1) {
        const strong = document.createElement('strong');
        strong.textContent = part;
        node.appendChild(strong);
      } else {
        node.appendChild(document.createTextNode(part));
      }
    });
  }

  function syncControlsToState() {
    el.formatGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      const active = btn.dataset.fmt === state.format;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    el.qualitySlider.value = String(state.quality);
    el.qualitySlider.disabled = state.format === 'image/png';
    el.qualityVal.textContent = state.format === 'image/png' ? msg().lossless : state.quality + '%';
    el.maxEdgeSelect.value = String(state.maxEdge);
    el.presetGrid.querySelectorAll('.preset-btn').forEach((btn) => {
      const active = btn.dataset.ratio === state.ratio;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    el.wmToggle.checked = state.wmEnabled;
    el.wmFields.hidden = !state.wmEnabled;
    el.wmText.value = state.wmText;
    el.wmPosGrid.querySelectorAll('.pos-btn').forEach((btn) => {
      const active = btn.dataset.pos === state.wmPos;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    el.wmOpacity.value = String(state.wmOpacity);
    el.wmOpacityVal.textContent = state.wmOpacity + '%';
    const normColor = state.wmColor.toUpperCase();
    let matchedSwatch = false;
    el.wmColorGroup.querySelectorAll('.swatch-btn').forEach((btn) => {
      const hit = btn.dataset.color.toUpperCase() === normColor;
      btn.classList.toggle('active', hit);
      btn.setAttribute('aria-pressed', String(hit));
      if (hit) matchedSwatch = true;
    });
    el.wmColorPicker.value = normColor.toLowerCase();
    el.wmColorPickerLabel.classList.toggle('active', !matchedSwatch);
    el.wmSize.value = String(state.wmSize);
    el.wmSizeVal.textContent = state.wmSize + '%';
    el.renameToggle.checked = state.renameEnabled;
    el.renameFields.hidden = !state.renameEnabled;
    el.renamePrefix.value = state.renamePrefix;
    el.renameStart.value = String(state.renameStart);
    updateRenamePreview();
  }

  function isDarkColor(hex) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''));
    if (!m) return false;
    const r = parseInt(m[1], 16) / 255;
    const g = parseInt(m[2], 16) / 255;
    const b = parseInt(m[3], 16) / 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 0.45;
  }

  function sanitizePrefix(raw) {
    return String(raw || '')
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/^[.-]+|[.-]+$/g, '')
      .slice(0, 24);
  }

  function formatOutName(item, index, ext) {
    const baseName = item.name.replace(/\.[^.]+$/, '') || 'image';
    if (!state.renameEnabled) return `${baseName}_batchpix.${ext}`;
    const prefix = sanitizePrefix(state.renamePrefix);
    const seq = String(Math.max(0, state.renameStart) + index).padStart(3, '0');
    return prefix ? `${prefix}-${seq}.${ext}` : `${baseName}-${seq}.${ext}`;
  }

  function updateRenamePreview() {
    if (!el.renamePreview) return;
    const ext = EXT_MAP[state.format] || 'webp';
    const sampleItem = state.items[0] || { name: 'image.png' };
    el.renamePreview.textContent = '→ ' + formatOutName(sampleItem, 0, ext);
  }

  /* ================= Resource Cleanup ================= */
  function revokeItemUrls(item) {
    if (item.thumbUrl) {
      URL.revokeObjectURL(item.thumbUrl);
      item.thumbUrl = null;
    }
    item.file = null;
    item.outBlob = null;
    item.actualMime = null;
  }

  function finalizePendingClear() {
    clearTimeout(pendingClearTimer);
    pendingClearTimer = null;
    if (!pendingClear) return;
    pendingClear.items.forEach(revokeItemUrls);
    pendingClear = null;
  }

  function restoreClearedQueue() {
    if (!pendingClear || state.isProcessing) return;
    clearTimeout(pendingClearTimer);
    pendingClearTimer = null;
    const restored = pendingClear;
    pendingClear = null;
    state.items.unshift(...restored.items);
    state.allDone = restored.allDone && state.items.some((it) => it.status === 'done');
    renderStats();
    renderGrid();
  }

  function clearQueue(silent) {
    if (state.isProcessing) {
      state.cancelRequested = true;
      return;
    }
    finalizePendingClear();
    if (!state.items.length) return;
    if (silent) {
      state.items.forEach(revokeItemUrls);
      state.items = [];
      state.allDone = false;
      renderStats();
      renderGrid();
      return;
    }
    pendingClear = { items: state.items.slice(), allDone: state.allDone };
    state.items = [];
    state.allDone = false;
    renderStats();
    renderGrid();
    pendingClearTimer = setTimeout(finalizePendingClear, 5200);
    showToast(msg().toastCleared, 5000, { label: msg().btnUndo, onClick: restoreClearedQueue });
  }

  /* ================= Real Sample Image Generator (Zero External Assets) ================= */
  const DEMO_SPECS = [
    { id: 'demo-1', name: 'sneaker-drop-01.png', mime: 'image/png', w: 1200, h: 900, bg1: '#1E293B', bg2: '#F97316', accent: '#FDBA74', label: 'AIR STUDIO 01', sub: 'LIMITED DROP', style: 'sneaker' },
    { id: 'demo-2', name: 'pour-over-coffee.jpg', mime: 'image/jpeg', w: 960, h: 1200, bg1: '#451A03', bg2: '#B45309', accent: '#FDE68A', label: 'ROASTERY', sub: 'ETHIOPIA YIRGACHEFFE', style: 'coffee' },
    { id: 'demo-3', name: 'minimal-watch-hero.png', mime: 'image/png', w: 1280, h: 720, bg1: '#0F172A', bg2: '#334155', accent: '#38BDF8', label: 'CHRONO 40', sub: 'SWISS AUTOMATIC', style: 'watch' },
    { id: 'demo-4', name: 'matcha-latte-cup.jpg', mime: 'image/jpeg', w: 1000, h: 1000, bg1: '#14532D', bg2: '#4ADE80', accent: '#ECFCCB', label: 'UJI MATCHA', sub: 'CEREMONIAL GRADE', style: 'matcha' },
    { id: 'demo-5', name: 'ceramic-vase-set.png', mime: 'image/png', w: 960, h: 1200, bg1: '#78716C', bg2: '#D6D3D1', accent: '#FAFAF9', label: 'WABI-SABI', sub: 'HANDMADE CERAMIC', style: 'vase' },
    { id: 'demo-6', name: 'studio-headphone.jpg', mime: 'image/jpeg', w: 1200, h: 800, bg1: '#18181B', bg2: '#3F3F46', accent: '#FB923C', label: 'PRO ANC-9', sub: 'HI-RES STUDIO', style: 'headphone' }
  ];

  function drawRoundedRect(ctx, x, y, w, h, radii) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radii);
      return;
    }
    const r = Array.isArray(radii) ? radii[0] : radii;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildDemoBlob(spec, seed) {
    const c = document.createElement('canvas');
    c.width = spec.w;
    c.height = spec.h;
    const ctx = c.getContext('2d');
    const w = spec.w, h = spec.h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, spec.bg1);
    grad.addColorStop(1, spec.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle photographic grain so real PNG/JPEG/WebP compression reflects natural photo entropy
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    let s = (seed + 1) * 2654435761 >>> 0;
    for (let i = 0; i < d.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const n = ((s >>> 24) - 128) >> 4; // -8..+7 subtle film grain
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgData, 0, 0);

    // Soft studio spotlight
    const spot = ctx.createRadialGradient(w * 0.5, h * 0.42, 16, w * 0.5, h * 0.45, Math.max(w, h) * 0.55);
    spot.addColorStop(0, 'rgba(255,255,255,0.28)');
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h * 0.47);
    const r = Math.min(w, h) * 0.25;

    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.96, r * 1.15, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (spec.style === 'watch') {
      ctx.fillStyle = '#0B1120';
      ctx.fillRect(-r * 0.28, -r * 1.15, r * 0.56, r * 2.2);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.lineWidth = r * 0.1;
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();
      ctx.strokeStyle = spec.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.44);
      ctx.moveTo(0, 0); ctx.lineTo(r * 0.34, r * 0.14);
      ctx.stroke();
    } else if (spec.style === 'coffee' || spec.style === 'matcha') {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, -r * 0.62, -r * 0.55, r * 1.24, r * 1.3, [18, 18, 64, 64]);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      ctx.arc(r * 0.64, r * 0.02, r * 0.3, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = spec.style === 'matcha' ? '#22C55E' : '#78350F';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.48, r * 0.54, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.style === 'vase') {
      ctx.fillStyle = '#F5F5F4';
      ctx.beginPath();
      ctx.moveTo(-r * 0.26, -r * 0.9);
      ctx.bezierCurveTo(-r * 0.2, -r * 0.3, -r * 0.85, r * 0.1, -r * 0.52, r * 0.85);
      ctx.lineTo(r * 0.52, r * 0.85);
      ctx.bezierCurveTo(r * 0.85, r * 0.1, r * 0.2, -r * 0.3, r * 0.26, -r * 0.9);
      ctx.closePath();
      ctx.fill();
    } else if (spec.style === 'headphone') {
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = r * 0.18;
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.78, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#27272A';
      drawRoundedRect(ctx, -r * 0.96, -r * 0.1, r * 0.38, r * 0.86, 22);
      ctx.fill();
      drawRoundedRect(ctx, r * 0.58, -r * 0.1, r * 0.38, r * 0.86, 22);
      ctx.fill();
      ctx.fillStyle = spec.accent;
      ctx.fillRect(-r * 0.84, r * 0.08, r * 0.08, r * 0.5);
      ctx.fillRect(r * 0.76, r * 0.08, r * 0.08, r * 0.5);
    } else {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, -r * 1.1, r * 0.22, r * 2.2, r * 0.42, 26);
      ctx.fill();
      ctx.fillStyle = spec.accent;
      ctx.beginPath();
      ctx.moveTo(-r * 0.98, r * 0.24);
      ctx.quadraticCurveTo(-r * 0.5, -r * 0.65, r * 0.25, -r * 0.22);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.05, r * 1.02, r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.fillRect(-r * 0.35, -r * 0.1, r * 0.75, r * 0.14);
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `800 ${Math.round(Math.min(w, h) * 0.064)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(spec.label, w / 2, h * 0.84);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `600 ${Math.round(Math.min(w, h) * 0.032)}px ui-monospace, monospace`;
    ctx.fillText(spec.sub, w / 2, h * 0.90);

    return new Promise((resolve) => {
      c.toBlob((blob) => resolve({ blob, w, h }), spec.mime, spec.mime === 'image/jpeg' ? 0.95 : undefined);
    });
  }

  let demoLoadToken = 0;
  async function loadDemoItems(showMsg) {
    if (state.isProcessing) return;
    finalizePendingClear();
    const token = ++demoLoadToken;
    state.items.forEach(revokeItemUrls);
    state.items = [];
    state.allDone = false;

    const built = await Promise.all(DEMO_SPECS.map(async (spec, i) => {
      const res = await buildDemoBlob(spec, i + 1);
      if (!res || !res.blob) return null;
      const decoded = await decodeBlob(res.blob);
      let thumbUrl = null;
      try {
        thumbUrl = await createThumbnailUrl(decoded.img, decoded.w, decoded.h);
      } finally {
        decoded.release();
      }
      return {
        id: spec.id,
        name: spec.name,
        isDemo: true,
        file: res.blob,
        thumbUrl,
        origW: res.w,
        origH: res.h,
        origBytes: res.blob.size,
        status: 'ready',
        outBytes: null,
        outBlob: null,
        outName: null,
        outW: null,
        outH: null,
        actualMime: null,
        errMsg: null
      };
    }));

    if (token !== demoLoadToken) {
      built.filter(Boolean).forEach(revokeItemUrls);
      return;
    }

    state.items = built.filter(Boolean);
    renderStats();
    renderGrid();
    if (showMsg) showToast(msg().toastReset);
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image decode failed'));
      img.setAttribute('src', url);
    });
  }

  async function decodeBlob(blob) {
    if (!blob) throw new Error('Missing image source');
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob);
        return {
          img: bitmap,
          w: bitmap.width || 1,
          h: bitmap.height || 1,
          release() {
            try { bitmap.close(); } catch { /* ignore */ }
          }
        };
      } catch {
        // Fallback to HTMLImageElement decoding
      }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = await loadImage(url);
      return {
        img,
        w: img.naturalWidth || 1,
        h: img.naturalHeight || 1,
        release() {
          URL.revokeObjectURL(url);
        }
      };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
  }

  async function createThumbnailUrl(sourceImg, origW, origH) {
    const scale = Math.min(1, THUMB_MAX_EDGE / Math.max(origW || 1, origH || 1));
    const tw = Math.max(1, Math.round((origW || 1) * scale));
    const th = Math.max(1, Math.round((origH || 1) * scale));
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = th;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(sourceImg, 0, 0, tw, th);
    let blob = await canvasToBlob(c, 'image/webp', 0.78);
    if (!blob) blob = await canvasToBlob(c, 'image/jpeg', 0.78);
    if (!blob) blob = await canvasToBlob(c, 'image/png');
    c.width = 0;
    c.height = 0;
    return blob ? URL.createObjectURL(blob) : null;
  }

  /* ================= Real Local File Ingestion ================= */
  async function handleFiles(fileList) {
    const raw = Array.from(fileList || []);
    const files = raw.filter((f) => (f.type && f.type.startsWith('image/')) || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name));
    if (!files.length) {
      if (raw.length) showToast(msg().toastUnsupported);
      return;
    }

    let added = 0;
    let skipped = 0;
    const newItems = [];

    for (const file of files) {
      let decoded = null;
      try {
        decoded = await decodeBlob(file);
        const thumbUrl = await createThumbnailUrl(decoded.img, decoded.w, decoded.h);
        newItems.push({
          id: 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
          name: file.name || ('image-' + (added + 1) + '.png'),
          isDemo: false,
          file,
          thumbUrl,
          origW: decoded.w,
          origH: decoded.h,
          origBytes: file.size,
          status: 'ready',
          outBytes: null,
          outBlob: null,
          outName: null,
          outW: null,
          outH: null,
          actualMime: null,
          errMsg: null
        });
        added++;
      } catch {
        skipped++;
      } finally {
        if (decoded) decoded.release();
      }
    }

    if (newItems.length) {
      finalizePendingClear();
      const demos = state.items.filter((it) => it.isDemo);
      if (demos.length) {
        demos.forEach(revokeItemUrls);
        state.items = state.items.filter((it) => !it.isDemo);
      }
      state.items.unshift(...newItems);
      state.allDone = false;
      renderStats();
      renderGrid();
      const note = skipped > 0
        ? fmt(msg().toastLoadedSkipped, { n: added, skip: skipped })
        : fmt(msg().toastLoaded, { n: added });
      showToast(note);
    } else if (skipped > 0) {
      showToast(msg().toastUnsupported);
    }
  }

  /* ================= Crop & Compression Math ================= */
  function computeTargetDims(origW, origH, maxEdgeOverride) {
    const targetRatio = RATIO_MAP[state.ratio];
    let cw = origW;
    let ch = origH;
    if (targetRatio) {
      const curRatio = origW / origH;
      if (curRatio > targetRatio) {
        cw = Math.max(1, Math.round(origH * targetRatio));
      } else {
        ch = Math.max(1, Math.round(origW / targetRatio));
      }
    }
    const maxEdge = maxEdgeOverride !== undefined ? maxEdgeOverride : state.maxEdge;
    let scale = maxEdge > 0 ? Math.min(1, maxEdge / Math.max(cw, ch)) : 1;
    // Guard against iOS Safari ~16.7 MP canvas limit
    if (cw * scale * ch * scale > SAFE_MAX_PIXELS) {
      scale = Math.sqrt(SAFE_MAX_PIXELS / (cw * ch));
    }
    return {
      cropW: cw,
      cropH: ch,
      outW: Math.max(1, Math.round(cw * scale)),
      outH: Math.max(1, Math.round(ch * scale))
    };
  }

  function renderToCanvas(sourceImg, item, targetCanvas, maxEdgeOverride, fillWhiteBg, includeWatermark = true) {
    const img = sourceImg;
    if (!img) return null;
    const srcW = img.naturalWidth || img.width || item.origW;
    const srcH = img.naturalHeight || img.height || item.origH;
    const targetRatio = RATIO_MAP[state.ratio];

    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (targetRatio) {
      const curRatio = srcW / srcH;
      if (curRatio > targetRatio) {
        sw = Math.max(1, Math.round(srcH * targetRatio));
        sx = Math.round((srcW - sw) / 2);
      } else {
        sh = Math.max(1, Math.round(srcW / targetRatio));
        sy = Math.round((srcH - sh) / 2);
      }
    }

    const dims = computeTargetDims(srcW, srcH, maxEdgeOverride);
    const dw = dims.outW;
    const dh = dims.outH;

    const canvas = targetCanvas || document.createElement('canvas');
    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (fillWhiteBg) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, dw, dh);
    } else {
      ctx.clearRect(0, 0, dw, dh);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);

    if (includeWatermark && state.wmEnabled && state.wmText.trim()) {
      const text = state.wmText.trim();
      const fontSize = Math.max(12, Math.round(Math.min(dw, dh) * 0.048 * (state.wmSize / 100)));
      ctx.save();
      ctx.globalAlpha = state.wmOpacity / 100;
      ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
      const pad = Math.round(fontSize * 0.8);
      const metrics = ctx.measureText(text);
      const tw = metrics.width;
      const th = fontSize * 1.25;
      const boxW = tw + fontSize * 0.7;
      const boxH = th + fontSize * 0.16;

      let bx = pad;
      let by = pad;
      if (state.wmPos === 'tr') { bx = dw - boxW - pad; by = pad; }
      if (state.wmPos === 'bl') { bx = pad; by = dh - boxH - pad; }
      if (state.wmPos === 'br') { bx = dw - boxW - pad; by = dh - boxH - pad; }

      ctx.fillStyle = isDarkColor(state.wmColor) ? 'rgba(255,255,255,0.68)' : 'rgba(0,0,0,0.42)';
      drawRoundedRect(ctx, bx, by, boxW, boxH, Math.max(4, Math.round(fontSize * 0.25)));
      ctx.fill();

      ctx.fillStyle = state.wmColor;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + fontSize * 0.35, by + boxH / 2 + 1);
      ctx.restore();
    }
    return canvas;
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob), mime, quality);
      } catch {
        resolve(null);
      }
    });
  }

  async function processSingleItem(item, index) {
    const decoded = await decodeBlob(item.file);
    let canvas = null;
    try {
      const wantJpegBg = state.format === 'image/jpeg';
      canvas = renderToCanvas(decoded.img, item, null, state.maxEdge, wantJpegBg, true);
      if (!canvas) throw new Error('Canvas unavailable');

      const q = state.format === 'image/png' ? undefined : state.quality / 100;
      let blob = await canvasToBlob(canvas, state.format, q);

      // Fallback for memory-constrained mobile browsers (e.g., iOS Safari)
      if (!blob && Math.max(canvas.width, canvas.height) > 1920) {
        canvas.width = 0;
        canvas.height = 0;
        canvas = renderToCanvas(decoded.img, item, null, 1920, wantJpegBg, true);
        if (canvas) blob = await canvasToBlob(canvas, state.format, q);
      }
      if (!blob) throw new Error('Encoding failed');

      const actualMime = blob.type && EXT_MAP[blob.type] ? blob.type : state.format;
      const ext = EXT_MAP[actualMime] || 'webp';

      item.outName = formatOutName(item, index, ext);
      item.outBlob = blob;
      item.outBytes = blob.size;
      item.outW = canvas.width;
      item.outH = canvas.height;
      item.actualMime = actualMime;
      item.status = 'done';
      item.errMsg = null;
    } finally {
      decoded.release();
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  }

  /* ================= Zero-Dependency PKZIP Builder (Store + CRC32 + UTF-8 + DOS Date) ================= */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function dosTimestamp(date) {
    const year = Math.max(1980, date.getFullYear());
    const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
    const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
    return { dosDate, dosTime };
  }

  function deduplicateNames(entries) {
    const seen = new Map();
    return entries.map((entry) => {
      const key = entry.name.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, 1);
        return entry;
      }
      const n = seen.get(key) + 1;
      seen.set(key, n);
      const m = entry.name.match(/^(.*?)(\.[^.]+)?$/);
      const next = `${m[1]}-${n}${m[2] || ''}`;
      return { ...entry, name: next };
    });
  }

  async function buildZipBlob(rawEntries) {
    const entries = deduplicateNames(rawEntries);
    const enc = new TextEncoder();
    const { dosDate, dosTime } = dosTimestamp(new Date());
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = enc.encode(entry.name);
      const dataBytes = new Uint8Array(await entry.blob.arrayBuffer());
      const crc = crc32(dataBytes);
      const len = dataBytes.length;

      const lh = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true);      // Store mode (images already compressed)
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, len, true);
      lv.setUint32(22, len, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      new Uint8Array(lh, 30).set(nameBytes);
      localParts.push(new Uint8Array(lh), dataBytes);

      const ch = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); // UTF-8 filename flag
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, len, true);
      cv.setUint32(24, len, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      new Uint8Array(ch, 46).set(nameBytes);
      centralParts.push(new Uint8Array(ch));

      offset += 30 + nameBytes.length + len;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ================= Estimation (before compression) ================= */
  function estimateCompressedBytes(item) {
    const qFactor = (state.quality - 40) / 60;
    const dims = computeTargetDims(item.origW, item.origH);
    const areaFactor = Math.min(1, (dims.outW * dims.outH) / Math.max(1, item.origW * item.origH));
    let baseRatio = 0.14;
    if (state.format === 'image/jpeg') baseRatio = 0.22;
    if (state.format === 'image/png') baseRatio = 0.72;
    const est = item.origBytes * baseRatio * (0.62 + qFactor * 0.58) * Math.max(0.25, areaFactor);
    return Math.max(4 * 1024, Math.min(item.origBytes * 0.98, Math.round(est)));
  }

  /* ================= Rendering (Safe DOM API — no HTML src/href strings) ================= */
  function getThumbBoxDims(item) {
    const stageW = 228, stageH = 152;
    const targetRatio = RATIO_MAP[state.ratio] || (item.origW / Math.max(1, item.origH));
    let w = stageW;
    let h = w / targetRatio;
    if (h > stageH) {
      h = stageH;
      w = h * targetRatio;
    }
    return { w: Math.max(32, Math.round(w)), h: Math.max(32, Math.round(h)) };
  }

  function applyWmCorner(node) {
    const pos = state.wmPos;
    node.style.top = pos === 'tl' || pos === 'tr' ? '6px' : '';
    node.style.bottom = pos === 'bl' || pos === 'br' ? '6px' : '';
    node.style.left = pos === 'tl' || pos === 'bl' ? '6px' : '';
    node.style.right = pos === 'tr' || pos === 'br' ? '6px' : '';
    node.style.opacity = String(state.wmOpacity / 100);
    node.style.color = state.wmColor;
    node.style.fontSize = Math.max(8, Math.min(20, Math.round(11 * (state.wmSize / 100)))) + 'px';
    if (isDarkColor(state.wmColor)) {
      node.style.background = 'rgba(255,255,255,0.68)';
      node.style.textShadow = '0 1px 3px rgba(255,255,255,0.5)';
    } else {
      node.style.background = 'rgba(0,0,0,0.42)';
      node.style.textShadow = '0 1px 4px rgba(0,0,0,0.72)';
    }
  }

  function createCard(item) {
    const t = msg();
    const dims = computeTargetDims(item.origW, item.origH);
    const card = document.createElement('article');
    card.className = 'img-card' + (item.status === 'processing' ? ' processing' : item.status === 'done' ? ' done' : item.status === 'error' ? ' error' : '');
    card.dataset.id = item.id;

    // Thumbnail stage
    const stage = document.createElement('div');
    stage.className = 'thumb-stage';
    stage.dataset.action = 'preview';
    stage.dataset.id = item.id;

    const frame = document.createElement('div');
    frame.className = 'thumb-frame';
    const box = getThumbBoxDims(item);
    frame.style.width = box.w + 'px';
    frame.style.height = box.h + 'px';

    const img = document.createElement('img');
    if (item.thumbUrl) img.setAttribute('src', item.thumbUrl);
    img.alt = item.name;
    img.loading = 'lazy';
    img.decoding = 'async';
    frame.appendChild(img);

    if (state.wmEnabled && state.wmText.trim()) {
      const wm = document.createElement('div');
      wm.className = 'thumb-watermark';
      wm.textContent = state.wmText.trim();
      applyWmCorner(wm);
      frame.appendChild(wm);
    }
    stage.appendChild(frame);

    const badgeTop = document.createElement('span');
    badgeTop.className = 'thumb-badge-top';
    badgeTop.textContent = `${item.origW}×${item.origH}`;
    stage.appendChild(badgeTop);

    if (item.isDemo) {
      const demoTag = document.createElement('span');
      demoTag.className = 'thumb-demo-tag';
      demoTag.textContent = t.sampleTag;
      stage.appendChild(demoTag);
    }

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'thumb-remove';
    removeBtn.dataset.action = 'remove';
    removeBtn.dataset.id = item.id;
    removeBtn.setAttribute('aria-label', fmt(t.removeItem, { name: item.name }));
    removeBtn.textContent = '×';
    stage.appendChild(removeBtn);

    // Progress bar
    const bar = document.createElement('div');
    bar.className = 'card-bar';
    const barFill = document.createElement('div');
    barFill.className = 'card-bar-fill';
    bar.appendChild(barFill);

    // Body
    const body = document.createElement('div');
    body.className = 'card-body';

    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'card-name';
    nameEl.title = item.name;
    nameEl.textContent = item.name;

    const statusEl = document.createElement('span');
    statusEl.className = 'card-status ' + (
      item.status === 'done' ? 'status-done' :
      item.status === 'processing' ? 'status-processing' :
      item.status === 'error' ? 'status-error' : 'status-ready'
    );
    statusEl.textContent =
      item.status === 'done' ? t.statusDone :
      item.status === 'processing' ? t.statusProc :
      item.status === 'error' ? t.statusErr : t.statusReady;

    titleRow.append(nameEl, statusEl);

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const shownMime = item.actualMime || state.format;
    const shownW = item.status === 'done' && item.outW ? item.outW : dims.outW;
    const shownH = item.status === 'done' && item.outH ? item.outH : dims.outH;
    const metaLeft = document.createElement('span');
    metaLeft.textContent = `${shownW}×${shownH} · ${(EXT_MAP[shownMime] || 'webp').toUpperCase()}`;
    const metaRight = document.createElement('span');
    metaRight.textContent = state.ratio === 'orig' ? 'ORIG' : state.ratio;
    meta.append(metaLeft, metaRight);

    const sizeRow = document.createElement('div');
    sizeRow.className = 'card-size-row';

    const compare = document.createElement('div');
    compare.className = 'size-compare';

    if (item.status === 'done' && item.outBytes !== null) {
      const origSpan = document.createElement('span');
      origSpan.className = 'size-orig';
      origSpan.textContent = formatBytes(item.origBytes);

      const newSpan = document.createElement('span');
      newSpan.className = 'size-new';
      newSpan.textContent = formatBytes(item.outBytes);

      const pct = item.origBytes > 0 ? Math.round((1 - item.outBytes / item.origBytes) * 100) : 0;
      const deltaSpan = document.createElement('span');
      deltaSpan.className = 'size-delta' + (pct < 0 ? ' larger' : '');
      deltaSpan.textContent = pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`;

      compare.append(origSpan, newSpan, deltaSpan);
    } else if (item.status === 'error') {
      const errSpan = document.createElement('span');
      errSpan.className = 'size-orig no-strike';
      errSpan.textContent = item.errMsg || t.statusErr;
      compare.appendChild(errSpan);
    } else {
      const origSpan = document.createElement('span');
      origSpan.className = 'size-orig no-strike';
      origSpan.textContent = formatBytes(item.origBytes);

      const estSpan = document.createElement('span');
      estSpan.className = 'size-est';
      estSpan.style.color = 'var(--text-muted)';
      estSpan.textContent = `→ ~${formatBytes(estimateCompressedBytes(item))}`;
      compare.append(origSpan, estSpan);
    }

    sizeRow.appendChild(compare);

    if (item.status === 'done' && item.outBlob) {
      const dlBtn = document.createElement('button');
      dlBtn.type = 'button';
      dlBtn.className = 'btn-dl-one';
      dlBtn.dataset.action = 'download';
      dlBtn.dataset.id = item.id;
      dlBtn.textContent = '↓ ' + t.btnDlOne;
      sizeRow.appendChild(dlBtn);
    }

    body.append(titleRow, meta, sizeRow);
    card.append(stage, bar, body);
    return card;
  }

  function renderGrid() {
    el.imageGrid.innerHTML = '';
    const hasItems = state.items.length > 0;
    el.emptyState.hidden = hasItems;
    el.imageGrid.hidden = !hasItems;
    el.btnClearQueue.disabled = !hasItems || state.isProcessing;

    if (!hasItems) return;
    const frag = document.createDocumentFragment();
    state.items.forEach((item) => frag.appendChild(createCard(item)));
    el.imageGrid.appendChild(frag);
  }

  function renderStats() {
    const t = msg();
    const count = state.items.length;
    const totalOrig = state.items.reduce((s, it) => s + it.origBytes, 0);
    const doneItems = state.items.filter((it) => it.status === 'done' && it.outBytes !== null);

    el.statCount.textContent = fmt(t.countLabel, { n: count });
    el.statOrig.textContent = formatBytes(totalOrig);
    el.statSaving.classList.remove('warn');

    if (state.allDone && doneItems.length > 0) {
      const origDone = doneItems.reduce((s, it) => s + it.origBytes, 0);
      const afterDone = doneItems.reduce((s, it) => s + it.outBytes, 0);
      const pct = origDone > 0 ? Math.round((1 - afterDone / origDone) * 100) : 0;

      el.statsBanner.classList.add('done');
      el.lblAfter.textContent = t.lblDoneAfter;
      el.statAfter.textContent = formatBytes(afterDone);
      if (pct >= 0) {
        el.statSaving.textContent = fmt(t.doneSaving, { pct });
      } else {
        el.statSaving.textContent = fmt(t.doneLarger, { pct: Math.abs(pct) });
        el.statSaving.classList.add('warn');
      }
      el.statsActions.hidden = false;
      el.runBtnLabel.textContent = fmt(t.rerunLabel, { n: count });
    } else {
      const totalEst = state.items.reduce((s, it) => s + estimateCompressedBytes(it), 0);
      const pct = totalOrig > 0 ? Math.round((1 - totalEst / totalOrig) * 100) : 0;
      el.statsBanner.classList.remove('done');
      el.lblAfter.textContent = t.lblEst;
      el.statAfter.textContent = count ? '~' + formatBytes(totalEst) : '0 KB';
      el.statSaving.textContent = count ? fmt(t.estSaving, { pct: Math.max(0, pct) }) : '—';
      el.statsActions.hidden = true;
      if (!state.isProcessing) el.runBtnLabel.textContent = fmt(t.runLabel, { n: count });
    }

    const fmtShort = (EXT_MAP[state.format] || 'webp').toUpperCase();
    const ratioText = state.ratio === 'orig' ? t.pOrig : state.ratio;
    const qText = state.format === 'image/png' ? t.lossless : `${state.quality}%`;
    const edgeText = state.maxEdge > 0 ? `${state.maxEdge}px` : t.edgeOrigShort;
    el.presetSummary.textContent = `${fmtShort} ${qText} · ${edgeText} · ${ratioText}`;
    el.formatHint.textContent = t['fmtHint_' + fmtShort.toLowerCase()] || '';
    updateRenamePreview();
    syncMobileCta(doneItems.length > 0);
  }

  function syncMobileCta(hasDone) {
    if (!el.btnMobilePrimary || !el.mobilePrimaryLabel) return;
    const t = msg();
    if (state.isProcessing) {
      el.btnMobilePrimary.disabled = true;
      el.btnMobilePrimary.classList.remove('is-zip');
      el.mobilePrimaryLabel.textContent = el.runBtnLabel.textContent;
      if (el.btnMobileStop) el.btnMobileStop.hidden = false;
    } else if (state.allDone && hasDone) {
      el.btnMobilePrimary.disabled = false;
      el.btnMobilePrimary.classList.add('is-zip');
      el.mobilePrimaryLabel.textContent = t.btnZip;
      if (el.btnMobileStop) el.btnMobileStop.hidden = true;
    } else {
      el.btnMobilePrimary.disabled = false;
      el.btnMobilePrimary.classList.remove('is-zip');
      el.mobilePrimaryLabel.textContent = el.runBtnLabel.textContent;
      if (el.btnMobileStop) el.btnMobileStop.hidden = true;
    }
  }

  function markDirty(options) {
    const hasProcessed = state.allDone || state.items.some((it) => it.status === 'done' || it.status === 'error');
    if (hasProcessed) {
      state.allDone = false;
      state.items.forEach((it) => {
        it.status = 'ready';
        it.outBytes = null;
        it.outBlob = null;
        it.outW = null;
        it.outH = null;
        it.actualMime = null;
        it.errMsg = null;
      });
    }
    saveSettings();
    renderStats();
    if (!hasProcessed && options && options.live === 'watermark') {
      el.imageGrid.querySelectorAll('.thumb-watermark').forEach(applyWmCorner);
      return;
    }
    if (!hasProcessed && options && options.live === 'estimate') {
      state.items.forEach((item) => {
        const card = el.imageGrid.querySelector(`[data-id="${CSS.escape(item.id)}"]`);
        const estNode = card && card.querySelector('.size-est');
        if (estNode) estNode.textContent = `→ ~${formatBytes(estimateCompressedBytes(item))}`;
      });
      return;
    }
    renderGrid();
  }

  /* ================= Concurrent Batch Runner (pool = 3 + cancelable) ================= */
  async function runBatch() {
    const t = msg();
    if (!state.items.length) {
      showToast(t.toastEmpty);
      return;
    }
    if (state.isProcessing) return;

    state.isProcessing = true;
    state.cancelRequested = false;
    state.allDone = false;
    el.btnRunBatch.disabled = true;
    el.btnStopBatch.hidden = false;
    el.batchProgressWrap.classList.add('active');
    el.batchProgressFill.style.width = '0%';

    state.items.forEach((it) => {
      it.status = 'ready';
      it.outBytes = null;
      it.outBlob = null;
      it.actualMime = null;
      it.errMsg = null;
    });
    renderStats();
    renderGrid();

    const total = state.items.length;
    let cursor = 0;
    let finished = 0;
    let failed = 0;
    const concurrency = Math.min(3, total);

    async function worker() {
      while (!state.cancelRequested) {
        const idx = cursor++;
        if (idx >= total) break;
        const item = state.items[idx];
        item.status = 'processing';
        const progressText = fmt(t.runningLabel, { i: Math.min(total, finished + 1), n: total });
        el.runBtnLabel.textContent = progressText;
        if (el.mobilePrimaryLabel) el.mobilePrimaryLabel.textContent = progressText;
        const card = el.imageGrid.querySelector(`[data-id="${CSS.escape(item.id)}"]`);
        if (card) card.replaceWith(createCard(item));

        try {
          await processSingleItem(item, idx);
        } catch {
          item.status = 'error';
          item.errMsg = t.statusErr;
          failed++;
        }
        finished++;
        el.batchProgressFill.style.width = Math.round((finished / total) * 100) + '%';
        const updatedCard = el.imageGrid.querySelector(`[data-id="${CSS.escape(item.id)}"]`);
        if (updatedCard) updatedCard.replaceWith(createCard(item));
      }
    }

    await Promise.all(Array.from({ length: concurrency }, worker));

    const cancelled = state.cancelRequested;
    state.isProcessing = false;
    state.cancelRequested = false;
    state.allDone = state.items.some((it) => it.status === 'done');
    el.btnRunBatch.disabled = false;
    el.btnStopBatch.hidden = true;
    setTimeout(() => el.batchProgressWrap.classList.remove('active'), 400);

    renderStats();
    renderGrid();

    if (cancelled) {
      showToast(fmt(t.toastStopped, { done: finished, total }), 3000);
      return;
    }

    const doneItems = state.items.filter((it) => it.status === 'done' && it.outBytes !== null);
    if (doneItems.length) {
      const origDone = doneItems.reduce((s, it) => s + it.origBytes, 0);
      const afterDone = doneItems.reduce((s, it) => s + it.outBytes, 0);
      const pct = origDone > 0 ? Math.round((1 - afterDone / origDone) * 100) : 0;
      const summary = pct >= 0
        ? fmt(t.toastDone, { orig: formatBytes(origDone), after: formatBytes(afterDone), pct })
        : fmt(t.toastDoneLarger, { orig: formatBytes(origDone), after: formatBytes(afterDone), pct: Math.abs(pct) });
      showToast(failed ? `${summary} (${fmt(t.failedCount, { n: failed })})` : summary, 3000);
    }
  }

  /* ================= Share App (R053 Help-Top) & Share Result ================= */
  async function shareApp() {
    const t = msg();
    if (navigator.share) {
      try {
        await navigator.share({ title: t.appName, text: t.shareAppText, url: SHARE_URL });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(SHARE_URL);
        showToast(t.toastCopiedLink, 1800);
        return;
      } catch { /* fall through */ }
    }
    window.prompt(t.sharePrompt, SHARE_URL);
  }

  async function shareResult() {
    const t = msg();
    const doneItems = state.items.filter((it) => it.status === 'done' && it.outBytes !== null);
    if (!doneItems.length) return;
    const origDone = doneItems.reduce((s, it) => s + it.origBytes, 0);
    const afterDone = doneItems.reduce((s, it) => s + it.outBytes, 0);
    const pct = origDone > 0 ? Math.round((1 - afterDone / origDone) * 100) : 0;
    const text = fmt(t.shareText, {
      n: doneItems.length,
      orig: formatBytes(origDone),
      after: formatBytes(afterDone),
      delta: pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`
    });

    if (navigator.share) {
      try {
        await navigator.share({ title: 'BatchPix', text, url: SHARE_URL });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const full = `${text}\n${SHARE_URL}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(full);
        showToast(t.toastCopiedShare, 1800);
        return;
      } catch { /* fall through */ }
    }
    window.prompt(t.sharePrompt, full);
  }

  /* ================= Lightbox Preview & Before/After Slider ================= */
  function revokePreviewUrl() {
    if (previewAfterUrl) {
      URL.revokeObjectURL(previewAfterUrl);
      previewAfterUrl = null;
    }
  }

  function setCompareVisible(active) {
    el.modalBeforeCanvas.hidden = !active;
    el.compareDivider.hidden = !active;
    el.compareBadgeBefore.hidden = !active;
    el.compareBadgeAfter.hidden = !active;
    el.compareRange.hidden = !active;
    el.compareHint.textContent = active ? msg().baHint : msg().baPreviewOnly;
  }

  function applyCompareSplit(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct)));
    el.compareStage.style.setProperty('--split', clamped + '%');
    el.compareRange.value = String(clamped);
  }

  async function openPreview(itemId, triggerEl) {
    const item = state.items.find((x) => x.id === itemId);
    if (!item || !item.file) return;
    if (triggerEl !== undefined) lastPreviewTrigger = triggerEl;
    else if (!lastPreviewTrigger) lastPreviewTrigger = document.activeElement;
    const token = ++previewToken;
    revokePreviewUrl();
    state.previewId = itemId;
    const t = msg();
    const hasOutput = item.status === 'done' && item.outBlob;

    setCompareVisible(false);
    applyCompareSplit(50);

    const dims = computeTargetDims(item.origW, item.origH);
    const shownMime = item.actualMime || state.format;
    const sizeInfo = hasOutput
      ? `${formatBytes(item.origBytes)} → ${formatBytes(item.outBytes)}`
      : `${formatBytes(item.origBytes)} → ~${formatBytes(estimateCompressedBytes(item))}`;
    el.modalTitle.textContent = item.name;
    el.modalMeta.textContent = `${item.outW || dims.outW}×${item.outH || dims.outH} · ${(EXT_MAP[shownMime] || 'webp').toUpperCase()} · ${sizeInfo}`;
    const idx = state.items.findIndex((x) => x.id === itemId);
    el.modalPrev.hidden = state.items.length <= 1;
    el.modalNext.hidden = state.items.length <= 1;
    el.modalPrev.disabled = idx <= 0;
    el.modalNext.disabled = idx >= state.items.length - 1;
    el.previewModal.hidden = false;
    el.modalClose.focus({ preventScroll: true });

    let decoded = null;
    try {
      decoded = await decodeBlob(item.file);
      if (token !== previewToken) return;
      renderToCanvas(decoded.img, item, el.modalCanvas, Math.min(960, state.maxEdge || 960), state.format === 'image/jpeg', true);

      if (hasOutput) {
        const objUrl = URL.createObjectURL(item.outBlob);
        previewAfterUrl = objUrl;
        try {
          const afterImg = await loadImage(objUrl);
          if (token !== previewToken) return;
          const previewEdge = Math.min(960, item.outW || 960, item.outH || 960, state.maxEdge || 960);
          const targetEdge = Math.min(960, Math.max(item.outW || 0, item.outH || 0) || previewEdge);
          // Draw pixel-aligned Before (cropped original, no watermark) & After (real decoded compressed blob)
          renderToCanvas(decoded.img, item, el.modalBeforeCanvas, targetEdge, false, false);
          const bw = el.modalBeforeCanvas.width;
          const bh = el.modalBeforeCanvas.height;
          el.modalCanvas.width = bw;
          el.modalCanvas.height = bh;
          const actx = el.modalCanvas.getContext('2d');
          if (actx) {
            actx.clearRect(0, 0, bw, bh);
            actx.imageSmoothingEnabled = true;
            actx.imageSmoothingQuality = 'high';
            actx.drawImage(afterImg, 0, 0, bw, bh);
          }
          el.compareBadgeBefore.textContent = `${t.baBefore} · ${formatBytes(item.origBytes)}`;
          el.compareBadgeAfter.textContent = `${t.baAfter} · ${formatBytes(item.outBytes)}`;
          setCompareVisible(true);
        } catch {
          if (token === previewToken) {
            revokePreviewUrl();
            setCompareVisible(false);
          }
        }
      }
    } catch {
      if (token === previewToken) setCompareVisible(false);
    } finally {
      if (decoded) decoded.release();
    }
  }

  function stepPreview(delta) {
    if (!state.previewId) return;
    const idx = state.items.findIndex((x) => x.id === state.previewId);
    if (idx < 0) return;
    const next = state.items[idx + delta];
    if (next) openPreview(next.id);
  }

  function closePreview() {
    previewToken++;
    revokePreviewUrl();
    setCompareVisible(false);
    el.previewModal.hidden = true;
    state.previewId = null;
    if (lastPreviewTrigger && typeof lastPreviewTrigger.focus === 'function' && lastPreviewTrigger.isConnected) {
      lastPreviewTrigger.focus({ preventScroll: true });
    }
    lastPreviewTrigger = null;
  }

  /* ================= Event Bindings ================= */
  function bindEvents() {
    el.language.addEventListener('change', () => {
      const val = el.language.value;
      if (val === 'auto') {
        try { localStorage.removeItem(STORAGE_LANG); } catch { /* ignore */ }
        state.lang = detectLanguage(navigator.languages, navigator.language);
      } else if (messages[val]) {
        state.lang = val;
        try { localStorage.setItem(STORAGE_LANG, val); } catch { /* ignore */ }
      }
      applyLanguage();
    });

    el.help.addEventListener('click', () => {
      if (typeof el.helpDialog.showModal === 'function') el.helpDialog.showModal();
      else el.helpDialog.setAttribute('open', '');
    });

    el.helpDialog.addEventListener('click', (e) => {
      if (e.target === el.helpDialog && typeof el.helpDialog.close === 'function') el.helpDialog.close();
    });

    if (el.helpShare) el.helpShare.addEventListener('click', shareApp);

    el.toastAction.addEventListener('click', () => {
      const fn = toastActionFn;
      toastActionFn = null;
      clearTimeout(toastTimer);
      el.toast.classList.remove('show', 'has-action');
      if (typeof el.toast.hidePopover === 'function') {
        try { if (el.toast.matches(':popover-open')) el.toast.hidePopover(); } catch { /* ignore */ }
      }
      if (fn) fn();
    });

    el.btnErrorReset.addEventListener('click', () => {
      try { localStorage.removeItem(STORAGE_SETTINGS); } catch { /* ignore */ }
      try { localStorage.removeItem(STORAGE_LANG); } catch { /* ignore */ }
      resetSettingsToDefaults();
      state.lang = detectLanguage(navigator.languages, navigator.language);
      populateLanguageSelect('auto');
      applyLanguage();
      el.errorBanner.hidden = true;
      errorShown = false;
      showToast(msg().toastReset, 1800);
    });

    el.btnErrorReload.addEventListener('click', () => {
      window.history.go(0);
    });

    el.btnPickFiles.addEventListener('click', (e) => { e.stopPropagation(); el.fileInput.click(); });
    el.btnResetDemo.addEventListener('click', (e) => { e.stopPropagation(); loadDemoItems(true); });
    el.btnClearQueue.addEventListener('click', (e) => { e.stopPropagation(); clearQueue(false); });

    if (el.dropzoneTrigger) {
      el.dropzoneTrigger.addEventListener('click', () => el.fileInput.click());
      el.dropzoneTrigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.fileInput.click();
        }
      });
    }
    el.fileInput.addEventListener('change', (e) => {
      handleFiles(e.target.files);
      el.fileInput.value = '';
    });

    // Global drag-and-drop overlay
    let dragDepth = 0;
    document.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
      dragDepth++;
      el.dropzone.classList.add('dragover');
      el.dragOverlay.hidden = false;
    });
    document.addEventListener('dragover', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
    });
    document.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        el.dropzone.classList.remove('dragover');
        el.dragOverlay.hidden = true;
      }
    });
    document.addEventListener('drop', (e) => {
      if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
      e.preventDefault();
      dragDepth = 0;
      el.dropzone.classList.remove('dragover');
      el.dragOverlay.hidden = true;
      handleFiles(e.dataTransfer.files);
    });

    // Clipboard paste support (Ctrl/Cmd+V images)
    document.addEventListener('paste', (e) => {
      const target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const files = items.filter((it) => it.kind === 'file' && it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
      if (files.length) handleFiles(files);
    });

    el.formatGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.format = btn.dataset.fmt;
      syncControlsToState();
      markDirty();
    });

    el.qualitySlider.addEventListener('input', () => {
      state.quality = Number(el.qualitySlider.value);
      el.qualityVal.textContent = state.quality + '%';
      markDirty({ live: 'estimate' });
    });

    el.maxEdgeSelect.addEventListener('change', () => {
      state.maxEdge = Number(el.maxEdgeSelect.value);
      markDirty();
    });

    el.presetGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-btn');
      if (!btn) return;
      state.ratio = btn.dataset.ratio;
      syncControlsToState();
      markDirty();
    });

    el.wmToggle.addEventListener('change', () => {
      state.wmEnabled = el.wmToggle.checked;
      el.wmFields.hidden = !state.wmEnabled;
      markDirty();
    });

    el.wmText.addEventListener('input', () => {
      state.wmText = el.wmText.value;
      markDirty();
    });

    el.wmPosGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.pos-btn');
      if (!btn) return;
      state.wmPos = btn.dataset.pos;
      syncControlsToState();
      markDirty();
    });

    el.wmOpacity.addEventListener('input', () => {
      state.wmOpacity = Number(el.wmOpacity.value);
      el.wmOpacityVal.textContent = state.wmOpacity + '%';
      markDirty({ live: 'watermark' });
    });

    el.wmColorGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.swatch-btn');
      if (!btn) return;
      state.wmColor = btn.dataset.color.toUpperCase();
      syncControlsToState();
      markDirty({ live: 'watermark' });
    });

    el.wmColorPicker.addEventListener('input', () => {
      const val = el.wmColorPicker.value;
      if (/^#[0-9a-f]{6}$/i.test(val)) {
        state.wmColor = val.toUpperCase();
        syncControlsToState();
        markDirty({ live: 'watermark' });
      }
    });

    el.wmSize.addEventListener('input', () => {
      state.wmSize = Number(el.wmSize.value);
      el.wmSizeVal.textContent = state.wmSize + '%';
      markDirty({ live: 'watermark' });
    });

    el.renameToggle.addEventListener('change', () => {
      state.renameEnabled = el.renameToggle.checked;
      el.renameFields.hidden = !state.renameEnabled;
      updateRenamePreview();
      markDirty();
    });

    el.renamePrefix.addEventListener('input', () => {
      state.renamePrefix = el.renamePrefix.value.slice(0, 24);
      updateRenamePreview();
      markDirty();
    });

    el.renameStart.addEventListener('input', () => {
      const n = Math.floor(Number(el.renameStart.value));
      state.renameStart = Number.isFinite(n) ? Math.max(0, Math.min(9999, n)) : 1;
      updateRenamePreview();
      markDirty();
    });

    el.compareRange.addEventListener('input', () => {
      applyCompareSplit(el.compareRange.value);
    });

    el.btnRunBatch.addEventListener('click', runBatch);
    el.btnStopBatch.addEventListener('click', () => { state.cancelRequested = true; });
    if (el.btnMobilePrimary) {
      el.btnMobilePrimary.addEventListener('click', () => {
        if (state.allDone && state.items.some((it) => it.status === 'done' && it.outBlob)) {
          el.btnDownloadZip.click();
        } else {
          runBatch();
        }
      });
    }
    if (el.btnMobileStop) {
      el.btnMobileStop.addEventListener('click', () => { state.cancelRequested = true; });
    }
    el.btnShareResult.addEventListener('click', shareResult);

    el.btnDownloadZip.addEventListener('click', async () => {
      const ready = state.items.filter((it) => it.status === 'done' && it.outBlob);
      if (!ready.length) return;
      el.btnDownloadZip.disabled = true;
      try {
        const zipBlob = await buildZipBlob(ready.map((it) => ({ name: it.outName, blob: it.outBlob })));
        triggerDownload(zipBlob, 'BatchPix_export.zip');
        showToast(fmt(msg().toastZip, { n: ready.length, size: formatBytes(zipBlob.size) }));
      } catch {
        showToast(msg().toastZipError);
      } finally {
        el.btnDownloadZip.disabled = false;
      }
    });

    el.imageGrid.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;

      if (action === 'remove') {
        e.stopPropagation();
        if (state.isProcessing) return;
        const target = state.items.find((it) => it.id === id);
        if (target) revokeItemUrls(target);
        state.items = state.items.filter((it) => it.id !== id);
        if (!state.items.some((it) => it.status === 'done')) state.allDone = false;
        renderStats();
        renderGrid();
      } else if (action === 'download') {
        e.stopPropagation();
        const item = state.items.find((it) => it.id === id);
        if (item && item.outBlob) {
          triggerDownload(item.outBlob, item.outName);
          showToast(fmt(msg().toastDlOne, { name: item.outName }));
        }
      } else if (action === 'preview') {
        openPreview(id, actionEl);
      }
    });

    el.modalPrev.addEventListener('click', () => stepPreview(-1));
    el.modalNext.addEventListener('click', () => stepPreview(1));
    el.modalClose.addEventListener('click', closePreview);
    el.previewModal.addEventListener('click', (e) => {
      if (e.target === el.previewModal) closePreview();
    });

    document.addEventListener('keydown', (e) => {
      if (!el.previewModal.hidden) {
        if (e.key === 'Escape') closePreview();
        if (e.target === el.compareRange && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
        if (e.key === 'ArrowLeft') stepPreview(-1);
        if (e.key === 'ArrowRight') stepPreview(1);
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
        if (!el.helpDialog.open) {
          e.preventDefault();
          if (typeof el.helpDialog.showModal === 'function') el.helpDialog.showModal();
          else el.helpDialog.setAttribute('open', '');
        }
      }
    });

    window.addEventListener('error', (event) => showErrorBanner(event && (event.error || event.message)));
    window.addEventListener('unhandledrejection', (event) => showErrorBanner(event && event.reason));
    window.addEventListener('pagehide', finalizePendingClear);
  }

  /* ================= Init ================= */
  loadSettings();
  const initial = resolveInitialLang();
  state.lang = initial.lang;
  populateLanguageSelect(initial.mode);
  bindEvents();
  applyLanguage();
  loadDemoItems(false);
})();
