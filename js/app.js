/* =============================================================
 * 算 24 点 · 交互与游戏流程
 * 发牌 / 选牌 / 合并动画 / 计时 / 设置 / 历史 / 弹窗 / 键盘
 * ============================================================= */
(function () {
  'use strict';

  const E = window.Engine24;
  const SFX = window.SFX24;
  if (!E || !SFX) {
    console.error('[24点] 引擎或音效脚本未加载');
    return;
  }

  const STORE_KEY = 'make24.records.v1';

  /* ---------------- 小工具 ---------------- */
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };
  const escapeHTML = function (str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReduced() {
    return !!(reducedMotionQuery && reducedMotionQuery.matches);
  }

  // 计时与记录统一只显示整秒，不显示毫秒/小数
  function formatTime(ms) {
    const total = Math.max(0, Math.floor((ms || 0) / 1000));
    if (total >= 60) {
      const m = Math.floor(total / 60);
      const s = total % 60;
      return m + ':' + String(s).padStart(2, '0');
    }
    return total + 's';
  }

  /* ---------------- 本地记录 ---------------- */
  const MAX_HISTORY = 50;
  const SUIT_INFO = {};
  E.SUITS.forEach(function (s) { SUIT_INFO[s.key] = { glyph: s.glyph, red: !!s.red }; });

  function validTime(v) {
    return (typeof v === 'number' && isFinite(v) && v > 0) ? v : null;
  }
  function validCount(v) {
    return (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.floor(v) : 0;
  }
  function loadBest(raw, mode) {
    const direct = raw.best && validTime(raw.best[mode]);
    if (direct !== null && direct !== undefined) return direct;
    const oldRec = raw.records && raw.records[mode];
    if (oldRec && validTime(oldRec.bestTimeMs) !== null) return validTime(oldRec.bestTimeMs);
    if (mode === 'standard' && validTime(raw.bestTimeMs) !== null) return validTime(raw.bestTimeMs);
    return null;
  }
  function loadStore() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { raw = null; }
    raw = raw && typeof raw === 'object' ? raw : {};

    // 累计解出：两种 JQK 规则共用；兼容旧版分开统计的数据
    let totalSolved;
    if (typeof raw.totalSolved === 'number' && isFinite(raw.totalSolved) && raw.totalSolved >= 0) {
      totalSolved = Math.floor(raw.totalSolved);
    } else if (raw.records && typeof raw.records === 'object') {
      totalSolved = validCount(raw.records.standard && raw.records.standard.totalSolved) +
        validCount(raw.records.ten && raw.records.ten.totalSolved);
    } else {
      totalSolved = validCount(raw.totalSolved);
    }

    const history = Array.isArray(raw.history) ? raw.history.filter(function (item) {
      return item && typeof item === 'object' && validTime(item.ms) !== null;
    }).slice(-MAX_HISTORY).map(function (item) {
      const entry = { ms: item.ms, jqk: E.normalizeJqk(item.jqk) };
      const cards = sanitizeCards(item.cards);
      if (cards) {
        entry.cards = cards;
        if (typeof item.expr === 'string' && item.expr) entry.expr = item.expr.slice(0, 96);
      }
      return entry;
    }) : [];

    // 默认偏好：经典牌面 + 浅色背景；旧版未记录 prefsV 的存档一次性迁移到新默认
    const legacyPrefs = raw.prefsV !== 2;
    return {
      sound: raw.sound !== false,
      jqk: E.normalizeJqk(raw.jqk),
      face: legacyPrefs ? 'classic' : (raw.face === 'minimal' ? 'minimal' : 'classic'),
      theme: legacyPrefs ? 'light' : normalizeTheme(raw.theme),
      prefsV: 2,
      best: { standard: loadBest(raw, 'standard'), ten: loadBest(raw, 'ten') },
      totalSolved: totalSolved,
      maxStreak: validCount(raw.maxStreak),
      history: history
    };
  }

  function sanitizeCards(list) {
    if (!Array.isArray(list) || list.length !== 4) return null;
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c || typeof c !== 'object') return null;
      const rank = Number(c.rank);
      const suit = String(c.suit || '');
      if (!(rank >= 1 && rank <= 13) || Math.floor(rank) !== rank || !SUIT_INFO[suit]) return null;
      out.push({ rank: rank, suit: suit });
    }
    return out;
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* 忽略隐私模式等写入失败 */ }
  }

  /* ---------------- 元素引用 ---------------- */
  const els = {
    btnSettings: $('#btnSettings'),
    btnRules: $('#btnRules'),
    btnSound: $('#btnSound'),
    shell: $('#gameShell'),
    timerValue: $('#timerValue'),
    table: $('#table'),
    cardsLayer: $('#cardsLayer'),
    fxLayer: $('#fxLayer'),
    formula: $('#formula'),
    opBtns: $$('.op-btn'),
    btnUndo: $('#btnUndo'),
    btnHint: $('#btnHint'),
    btnAnswer: $('#btnAnswer'),
    btnSkip: $('#btnSkip'),
    toastWrap: $('#toastWrap'),
    modalOverlay: $('#modalOverlay'),
    modalCard: $('#modalCard'),
    modalContent: $('#modalContent'),
    modalClose: $('#modalClose'),
    btnHistory: $('#btnHistory'),
    historyPanel: $('#historyPanel'),
    historyClose: $('#historyClose'),
    historyScrim: $('#historyScrim'),
    historyList: $('#historyList'),
    historyEmpty: $('#historyEmpty'),
    statBest: $('#statBest'),
    statTotal: $('#statTotal'),
    statMaxStreak: $('#statMaxStreak'),
    statStreak: $('#statStreak'),
    chartWrap: $('#chartWrap'),
    chartCanvas: $('#scoreChart'),
    chartEmpty: $('#chartEmpty'),
    chartMeta: $('#chartMeta'),
    chartTip: $('#chartTip')
  };

  const store = loadStore();

  /* ---------------- 游戏状态 ---------------- */
  const state = {
    jqk: store.jqk,
    face: store.face,
    busy: true,
    modalOpen: false,
    historyOpen: false,
    active: [],
    hand: null,
    history: [],
    selected: [],
    op: null,
    uid: 0,
    assisted: null,
    hint: null,
    note: null,
    formulaOverride: null,
    busyLabel: '',
    streak: 0,
    handTimeMs: 0,
    handStart: null,
    timeouts: new Set(),
    transitionToken: 0
  };

  let nodes = new Map();
  let toastSeq = 0;

  /* =============================================================
   * 计时与数据条
   * ============================================================= */
  function startTimer() {
    if (state.modalOpen || state.busy) return;
    if (state.handStart === null) state.handStart = performance.now();
  }

  function pauseTimer() {
    const now = performance.now();
    if (state.handStart !== null) {
      state.handTimeMs += Math.max(0, now - state.handStart);
      state.handStart = null;
    }
  }

  function resumeClockIfNeeded() {
    if (state.modalOpen || state.busy) return;
    startTimer();
  }

  function getHandTime(now) {
    now = now === undefined ? performance.now() : now;
    return state.handTimeMs + (state.handStart !== null ? Math.max(0, now - state.handStart) : 0);
  }

  function overallBest() {
    const a = store.best.standard;
    const b = store.best.ten;
    if (a === null || a === undefined) return b === undefined ? null : b;
    if (b === null || b === undefined) return a;
    return Math.min(a, b);
  }

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function renderSummary() {
    const best = overallBest();
    setText(els.statBest, best !== null ? formatTime(best) : '—');
    setText(els.statTotal, String(store.totalSolved));
    setText(els.statMaxStreak, String(Math.max(store.maxStreak, state.streak)));
    setText(els.statStreak, String(state.streak));
  }

  function renderHud() {
    const t = formatTime(getHandTime());
    setText(els.timerValue, t);
    renderSummary();
  }

  function uiLoop() {
    renderHud();
    window.requestAnimationFrame(uiLoop);
  }

  function later(fn, ms) {
    const id = window.setTimeout(function () {
      state.timeouts.delete(id);
      fn();
    }, Math.max(0, ms));
    state.timeouts.add(id);
    return id;
  }

  function cancelAllTimers() {
    state.timeouts.forEach(function (id) { window.clearTimeout(id); });
    state.timeouts.clear();
  }

  /* =============================================================
   * 牌桌布局与卡牌 DOM
   * ============================================================= */
  const SUIT_NAMES = { spade: '黑桃', heart: '红桃', club: '梅花', diamond: '方块' };

  // 经典牌面：花色图标位置（百分比，x 对称分布）
  const PIP_LAYOUT = {
    1: [],
    2: [[50, 18], [50, 82]],
    3: [[50, 17], [50, 50], [50, 84]],
    4: [[25, 18], [75, 18], [25, 82], [75, 82]],
    5: [[25, 18], [75, 18], [50, 50], [25, 82], [75, 82]],
    6: [[25, 16], [75, 16], [25, 50], [75, 50], [25, 84], [75, 84]],
    7: [[25, 15], [75, 15], [50, 32], [25, 50], [75, 50], [25, 85], [75, 85]],
    8: [[25, 15], [75, 15], [50, 32], [25, 50], [75, 50], [50, 68], [25, 85], [75, 85]],
    9: [[25, 14], [75, 14], [25, 38], [75, 38], [50, 50], [25, 62], [75, 62], [25, 86], [75, 86]],
    10: [[25, 15], [75, 15], [50, 29], [25, 39], [75, 39], [25, 61], [75, 61], [50, 71], [25, 85], [75, 85]]
  };

  function centerHTML(c) {
    // J / Q / K：经典牌面用英式宫廷人物立绘（双头对称）；脚本缺失时退回大字母
    if (c.rank >= 11) {
      const art = window.CourtArt24;
      const markup = art && art.svg(c.suit, c.rank);
      if (markup) return markup;
      return '<span class="court"><span class="court-letter">' + c.label + '</span></span>';
    }
    if (c.rank === 1) {
      if (c.suit === 'spade') return '<span class="pips pips--ace-art">' + spadeAceArt() + '</span>';
      return '<span class="pips"><span class="pip pip--ace">' + c.glyph + '</span></span>';
    }
    const pos = PIP_LAYOUT[c.rank] || [];
    let html = '<span class="pips">';
    for (let i = 0; i < pos.length; i++) {
      html += '<span class="pip' + (pos[i][1] > 50 ? ' is-flip' : '') +
        '" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%">' + c.glyph + '</span>';
    }
    return html + '</span>';
  }

  /* 黑桃 A 的繁复花饰：双线椭圆框 + 上下冠饰 + 主黑桃（带内雕线）+ 两侧卷草 + 四角星芒 + 底部缎带结 */
  function spadeAceArt() {
    const SPADE = 'M50 2 C46 20 8 36 8 60 C8 76 20 86 33 86 C41 86 47 81 50 74 C50 82 45 91 37 97 L63 97 C55 91 50 82 50 74 C53 81 59 86 67 86 C80 86 92 76 92 60 C92 36 54 20 50 2 Z';
    // 单侧卷草（左侧），右侧由镜像得到
    const vine =
      '<path d="M24 63 C18.5 70 17.5 80 20.5 88 C21.8 92 25 94 28 92.6" stroke-width="1.5"/>' +
      '<path d="M20.5 88 C17 93 19 98.5 23.5 98.5 C27 98.5 28.4 95 26.2 92.6" stroke-width="1.3"/>' +
      '<path d="M21.6 75 C19.2 71.6 20.4 67.6 24.2 65.4 C25.4 69 24.4 72.6 21.6 75 Z" fill="currentColor" stroke="none"/>' +
      '<circle cx="23.4" cy="59.2" r="1.5" fill="currentColor" stroke="none"/>' +
      '<circle cx="17.6" cy="66.4" r="1.1" fill="currentColor" stroke="none"/>' +
      '<circle cx="30.4" cy="99.6" r="1.2" fill="currentColor" stroke="none"/>';
    // 四角星芒
    function twinkle(x, y, s) {
      return '<path d="M' + x + ' ' + (y - s) + ' Q' + x + ' ' + y + ' ' + (x + s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + s) +
        ' Q' + x + ' ' + y + ' ' + (x - s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - s) + ' Z" fill="currentColor" stroke="none"/>';
    }
    // 顶部小冠饰：居中三瓣 + 两侧小花苞
    function crest() {
      return '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M65 13.6 C68.2 17.6 68.2 22.6 65 27 C61.8 22.6 61.8 17.6 65 13.6 Z" fill="currentColor" stroke="none"/>' +
        '<path d="M56.8 19.4 C60 19.2 62.2 21.2 63 25 C59.4 24.6 56.8 22.6 56.8 19.4 Z" fill="currentColor" stroke="none"/>' +
        '<path d="M73.2 19.4 C70 19.2 67.8 21.2 67 25 C70.6 24.6 73.2 22.6 73.2 19.4 Z" fill="currentColor" stroke="none"/>' +
        '<circle cx="50.8" cy="25.4" r="1.4" fill="currentColor" stroke="none"/>' +
        '<circle cx="79.2" cy="25.4" r="1.4" fill="currentColor" stroke="none"/>' +
        '<path d="M65 29.6 l1.5 2.4 -1.5 2.4 -1.5 -2.4 Z" fill="currentColor" stroke="none"/>' +
        '<circle cx="59.4" cy="31.2" r="1.05" fill="currentColor" stroke="none"/>' +
        '<circle cx="70.6" cy="31.2" r="1.05" fill="currentColor" stroke="none"/>' +
        '</g>';
    }
    // 底部缎带结
    const bow =
      '<path d="M65 130 C58.4 124.2 49 125.4 48.6 130.4 C48.4 135.6 58.6 137 65 130 Z" stroke-width="1.5"/>' +
      '<path d="M65 130 C71.6 124.2 81 125.4 81.4 130.4 C81.6 135.6 71.4 137 65 130 Z" stroke-width="1.5"/>' +
      '<path d="M62.4 131.8 L57.6 140.6 M67.6 131.8 L72.4 140.6" stroke-width="1.5"/>' +
      '<circle cx="65" cy="130.4" r="2.6" fill="currentColor" stroke="none"/>' +
      '<circle cx="44.6" cy="131" r="1.2" fill="currentColor" stroke="none"/>' +
      '<circle cx="85.4" cy="131" r="1.2" fill="currentColor" stroke="none"/>';

    return '<svg class="ace-art" viewBox="0 0 130 158" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      // 双线椭圆外框
      '<ellipse cx="65" cy="79" rx="56.5" ry="70.5" fill="none" stroke="currentColor" stroke-width="1.9"/>' +
      '<ellipse cx="65" cy="79" rx="50.5" ry="64.5" fill="none" stroke="currentColor" stroke-width="0.9"/>' +
      // 顶部冠饰
      crest() +
      // 两侧卷草（右为镜像）
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + vine +
        '<g transform="translate(130 0) scale(-1 1)">' + vine + '</g>' +
      '</g>' +
      // 四角星芒
      twinkle(34.2, 46, 3.4) + twinkle(95.8, 46, 3.4) +
      twinkle(30.8, 111.6, 2.8) + twinkle(99.2, 111.6, 2.8) +
      '<circle cx="43.4" cy="40.4" r="1.15" fill="currentColor"/>' +
      '<circle cx="86.6" cy="40.4" r="1.15" fill="currentColor"/>' +
      // 主黑桃：实心 + 内雕轮廓
      '<g transform="translate(65 79) scale(0.86) translate(-50 -49.5)">' +
        '<path d="' + SPADE + '" fill="currentColor"/>' +
        '<path d="' + SPADE + '" transform="translate(50 49.5) scale(0.8) translate(-50 -49.5)" fill="none" stroke="#fdfaf1" stroke-opacity="0.62" stroke-width="1.5" stroke-linejoin="round"/>' +
      '</g>' +
      // 底部缎带结
      '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + bow + '</g>' +
      '</svg>';
  }

  function createCardEl(item) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = item.id;
    btn.dataset.kind = item.kind;

    if (item.kind === 'paper') {
      btn.dataset.value = String(item.value.n);
      const c = item.card;
      const cls = ['pcard', 'pcard--paper'];
      if (c.red) cls.push('is-red');
      if (c.rank === 10) cls.push('is-ten');
      if (c.rank >= 6) cls.push('is-dense');
      btn.className = cls.join(' ');
      const cinfo = c.rank >= 11 && window.CourtArt24 && window.CourtArt24.info
        ? window.CourtArt24.info[c.suit + '-' + c.rank] : null;
      const desc = SUIT_NAMES[c.suit] + ' ' + c.label + (cinfo ? ' ' + cinfo.name : '') + '，' + item.value.n +
        (c.value !== item.value.n ? '（按 ' + item.value.n + ' 计）' : '');
      btn.title = desc;
      btn.setAttribute('aria-label', desc);
      btn.setAttribute('aria-pressed', 'false');
      // 两种牌面同时入 DOM，由 body[data-face] 切换显示
      btn.innerHTML =
        '<span class="pcard-in">' +
          '<span class="face-minimal" aria-hidden="true">' +
            '<span class="face-suit">' + c.glyph + '</span>' +
            '<span class="face-rank">' + c.label + '</span>' +
          '</span>' +
          '<span class="face-classic" aria-hidden="true">' +
            '<span class="card-corner card-corner--tl"><span class="corner-rank">' + c.label + '</span><span class="corner-suit">' + c.glyph + '</span></span>' +
            '<span class="card-center' + (c.rank >= 11 ? ' card-center--court' : '') + '">' + centerHTML(c) + '</span>' +
            '<span class="card-corner card-corner--br"><span class="corner-rank">' + c.label + '</span><span class="corner-suit">' + c.glyph + '</span></span>' +
          '</span>' +
          '<span class="slot-badge" aria-hidden="true"></span>' +
        '</span>';
      return btn;
    }

    const text = E.formatValue(item.value);
    const expr = E.formatAst(item.ast);
    const exprCompact = expr.replace(/\s+/g, '');
    const exprLen = exprCompact.length;
    const exprCls = exprLen <= 5 ? ' is-short' : exprLen <= 8 ? '' : exprLen <= 11 ? ' is-long' : ' is-xlong';
    const len = text.length;
    const sizeCls = len <= 2 ? 'val-xl' : len === 3 ? 'val-lg' : len === 4 ? 'val-md' : len === 5 ? 'val-sm' : len === 6 ? 'val-xs' : 'val-xxs';
    btn.className = 'pcard pcard--merged';
    btn.dataset.value = text;
    btn.title = text + ' = ' + expr;
    btn.setAttribute('aria-label', '合成牌 ' + text + '，来自 ' + expr);
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML =
      '<span class="pcard-in">' +
        '<span class="merged-value ' + sizeCls + '">' + escapeHTML(text) + '</span>' +
        '<span class="merged-expr' + exprCls + '">' + escapeHTML(exprCompact) + '</span>' +
        '<span class="slot-badge" aria-hidden="true"></span>' +
      '</span>';
    return btn;
  }

  function computeSlots(n) {
    const W = els.table.clientWidth || 900;
    const H = els.table.clientHeight || 272;
    const narrow = W < 560;
    const gap = Math.min(24, Math.max(8, W * (narrow ? 0.027 : 0.032)));
    const side = narrow ? 6 : 42;
    let cw = Math.floor((W - side * 2 - gap * 3) / 4);
    cw = clamp(cw, 54, 148);
    const ch = Math.round(cw * 1.4);
    const total = n * cw + Math.max(0, n - 1) * gap;
    const start = (W - total) / 2;
    const y = Math.round((H - ch) / 2) - 2;
    const rots = n === 4 ? [-2.2, -0.65, 0.65, 2.2] : n === 3 ? [-1.4, 0, 1.4] : n === 2 ? [-1.1, 1.1] : [0];
    const slots = [];
    for (let i = 0; i < n; i++) {
      slots.push({
        x: Math.round(start + i * (cw + gap)),
        y: y,
        rot: rots[i] || 0,
        cw: cw,
        ch: ch
      });
    }
    return slots;
  }

  function applyMetrics(slots) {
    if (!slots || !slots.length) return;
    els.cardsLayer.style.setProperty('--cw', slots[0].cw + 'px');
    els.cardsLayer.style.setProperty('--ch', slots[0].ch + 'px');
  }

  function applyVars(node, slot) {
    node.style.setProperty('--x', slot.x + 'px');
    node.style.setProperty('--y', slot.y + 'px');
    node.style.setProperty('--rot', slot.rot + 'deg');
  }

  function relayoutActive(animate) {
    if (!state.active.length) return;
    const slots = computeSlots(state.active.length);
    applyMetrics(slots);
    if (!animate) els.cardsLayer.classList.add('no-anim');
    state.active.forEach(function (item, i) {
      const n = nodes.get(item.id);
      if (n) applyVars(n, slots[i]);
    });
    if (!animate) {
      void els.cardsLayer.offsetWidth;
      els.cardsLayer.classList.remove('no-anim');
    }
  }

  function makeGhost(node, slot) {
    if (!node) return null;
    const keep = Array.prototype.filter.call(node.classList, function (c) {
      return c === 'pcard--paper' || c === 'pcard--merged' || c === 'is-red' || c === 'is-ten' || /^val-/.test(c);
    });
    const ghost = document.createElement('div');
    ghost.className = ['pcard', 'ghost'].concat(keep).join(' ');
    ghost.setAttribute('aria-hidden', 'true');
    const slotAttr = node.getAttribute('data-slot');
    if (slotAttr) ghost.setAttribute('data-slot', slotAttr);
    ghost.style.setProperty('--cw', slot.cw + 'px');
    ghost.style.setProperty('--ch', slot.ch + 'px');
    ghost.style.width = slot.cw + 'px';
    ghost.style.height = slot.ch + 'px';
    ghost.style.fontSize = (slot.cw * 0.12) + 'px';
    ghost.style.transform = 'translate3d(' + slot.x + 'px,' + slot.y + 'px,0) rotate(' + slot.rot + 'deg)';
    const inner = node.querySelector('.pcard-in');
    if (inner) ghost.appendChild(inner.cloneNode(true));
    return ghost;
  }

  function animateGhostMerge(ghost, fromSlot, toX, toY, endOpacity) {
    if (!ghost) return;
    els.fxLayer.appendChild(ghost);
    const endOp = endOpacity === undefined ? 0.25 : endOpacity;
    if (prefersReduced()) {
      ghost.style.transform = 'translate3d(' + toX + 'px,' + toY + 'px,0)';
      ghost.style.opacity = String(endOp);
      return;
    }
    // 从「已选中」的实际视觉位置起飞：上浮 15px 并放大 3.5%
    const selAttr = ghost.getAttribute('data-slot');
    const startX = fromSlot.x - fromSlot.cw * 0.0175;
    const startY = fromSlot.y - 15 - fromSlot.ch * 0.0175;
    const startRot = 0;
    const startScale = selAttr ? 1.035 : 1;
    if (!selAttr) ghost.style.setProperty('--cw', fromSlot.cw + 'px');
    ghost.animate([
      {
        transform: 'translate3d(' + startX + 'px,' + startY + 'px,0) rotate(' + startRot + 'deg) scale(' + startScale + ')',
        opacity: 1
      },
      {
        transform: 'translate3d(' + toX + 'px,' + toY + 'px,0) rotate(' + (Math.random() * 8 - 4).toFixed(1) + 'deg) scale(.66)',
        opacity: endOp
      }
    ], { duration: 185, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
  }

  function animateDealIn(node, index, slot) {
    if (prefersReduced()) return;
    const W = els.table.clientWidth || 900;
    const fromX = Math.max(8, W - slot.cw - (W >= 760 ? 58 : 18));
    const fromY = -Math.round(slot.ch * 0.55);
    const rot = slot.rot + 16 + index * 2;
    node.animate([
      { transform: 'translate3d(' + fromX + 'px,' + fromY + 'px,0) rotate(' + rot + 'deg) scale(.82)', opacity: 0 },
      { transform: 'translate3d(' + slot.x + 'px,' + slot.y + 'px,0) rotate(' + slot.rot + 'deg) scale(1)', opacity: 1 }
    ], { duration: 400, delay: index * 44, easing: 'cubic-bezier(.2,.9,.25,1.05)', fill: 'backwards' });
  }

  /* =============================================================
   * 通用界面渲染
   * ============================================================= */
  function getSelectedItems() {
    return state.selected.map(function (id) {
      return state.active.find(function (x) { return x.id === id; });
    }).filter(Boolean);
  }

  function tokenHTML(item, tone) {
    const txt = E.formatValue(item.value);
    return '<span class="ftoken ftoken--' + tone + (txt.length > 4 ? ' is-long' : '') + '">' + escapeHTML(txt) + '</span>';
  }
  function opHTML(op, active) {
    return '<span class="fop' + (active ? ' is-active' : '') + '">' + E.OP_TEXT[op] + '</span>';
  }
  function eqHTML() { return '<span class="feq">=</span>'; }

  function renderFormula() {
    const ov = state.formulaOverride;
    els.formula.className = 'formula';
    if (ov) {
      if (ov.type === 'merging') {
        els.formula.classList.add('is-busy');
        els.formula.innerHTML = tokenHTML(ov.a, 'a') + opHTML(ov.op, true) + tokenHTML(ov.b, 'b') + eqHTML() + '<span class="ftoken ftoken--empty">?</span>';
        return;
      }
      if (ov.type === 'error') {
        const txt = E.formatValue(ov.result);
        els.formula.classList.add('is-error');
        els.formula.innerHTML = tokenHTML(ov.a, 'a') + opHTML(ov.op, false) + tokenHTML(ov.b, 'b') + eqHTML() +
          '<span class="ftoken ftoken--error' + (txt.length > 4 ? ' is-long' : '') + '">' + escapeHTML(txt) + '</span>';
        return;
      }
      if (ov.type === 'win') {
        els.formula.innerHTML = '<div class="formula-win"><span class="formula-win-expr">' + escapeHTML(ov.text) + '</span><span class="formula-win-eq">=</span><span class="formula-win-num">24</span></div>';
        return;
      }
    }

    const items = getSelectedItems();
    if (!items.length && !state.op) {
      els.formula.innerHTML = '<span class="formula-hint"><b>选牌</b><i>→</i><b>运算符</b><i>→</i><b>选牌</b></span>';
      return;
    }
    let html = '';
    html += items[0] ? tokenHTML(items[0], 'a') : '<span class="ftoken ftoken--empty">?</span>';
    html += state.op ? opHTML(state.op, true) : '<span class="fop">?</span>';
    html += items[1] ? tokenHTML(items[1], 'b') : '<span class="ftoken ftoken--empty">?</span>';
    els.formula.innerHTML = html;
  }

  function renderCardStates() {
    nodes.forEach(function (node, id) {
      const idx = state.selected.indexOf(id);
      if (idx >= 0) {
        node.setAttribute('data-slot', String(idx + 1));
        node.setAttribute('aria-pressed', 'true');
      } else {
        node.removeAttribute('data-slot');
        node.setAttribute('aria-pressed', 'false');
      }
    });
  }

  function renderOpStates() {
    els.opBtns.forEach(function (btn) {
      const on = state.op === btn.dataset.op;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function updateControls() {
    const locked = state.busy || state.modalOpen;
    nodes.forEach(function (node) { node.disabled = locked; });
    els.opBtns.forEach(function (btn) { btn.disabled = locked; });
    els.btnUndo.disabled = locked || state.history.length === 0;
    els.btnSettings.disabled = state.busy;
    els.btnHint.disabled = locked;
    els.btnAnswer.disabled = locked;
    els.btnSkip.disabled = locked;
  }

  function refreshUI() {
    renderCardStates();
    renderOpStates();
    renderFormula();
    updateControls();
    renderHud();
  }

  function clearHintDom() {
    nodes.forEach(function (n) { n.classList.remove('is-hint'); });
    els.opBtns.forEach(function (b) { b.classList.remove('is-hint'); });
  }

  function clearHint() {
    state.hint = null;
    clearHintDom();
  }

  function applyHintClasses() {
    if (!state.hint) return;
    [state.hint.aId, state.hint.bId].forEach(function (id) {
      const n = nodes.get(id);
      if (n) n.classList.add('is-hint');
    });
    const btn = els.opBtns.find(function (b) { return b.dataset.op === state.hint.op; });
    if (btn) btn.classList.add('is-hint');
  }

  /* =============================================================
   * 轻提示、弹窗、音效按钮
   * ============================================================= */
  function toast(text, tone, duration) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.dataset.tone = tone || 'neutral';
    el.textContent = text;
    els.toastWrap.appendChild(el);
    while (els.toastWrap.children.length > 2) {
      els.toastWrap.removeChild(els.toastWrap.firstElementChild);
    }
    const dur = duration || 2100;
    window.setTimeout(function () {
      el.classList.add('is-out');
      window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
    }, dur);
  }

  const modalCtx = { onClose: null, lastFocus: null, hideTimer: 0 };

  function openModal(opts) {
    if (state.modalOpen) return;
    modalCtx.lastFocus = document.activeElement;
    pauseTimer();
    state.modalOpen = true;
    els.modalCard.className = 'modal-card' + (opts.className ? ' ' + opts.className : '');
    els.modalCard.scrollTop = 0;
    els.modalContent.innerHTML = opts.html;
    modalCtx.onClose = opts.onClose || null;
    els.modalOverlay.hidden = false;
    document.documentElement.classList.add('has-modal');
    void els.modalOverlay.offsetWidth;
    els.modalOverlay.classList.add('is-open');
    $$('[data-action]', els.modalContent).forEach(function (btn) {
      btn.addEventListener('click', function () {
        SFX.unlock();
        SFX.play('click');
        closeModal(btn.dataset.action);
      });
    });
    updateControls();
    window.requestAnimationFrame(function () {
      if (!state.modalOpen) return;
      const target = $('[data-autofocus]', els.modalCard) || els.modalClose;
      if (target) {
        try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
      }
    });
  }

  function closeModal(result) {
    if (!state.modalOpen) return;
    const cb = modalCtx.onClose;
    const prevFocus = modalCtx.lastFocus;
    modalCtx.onClose = null;
    modalCtx.lastFocus = null;
    state.modalOpen = false;
    els.modalOverlay.classList.remove('is-open');
    document.documentElement.classList.remove('has-modal');
    window.clearTimeout(modalCtx.hideTimer);
    modalCtx.hideTimer = window.setTimeout(function () {
      if (!state.modalOpen) {
        els.modalOverlay.hidden = true;
        els.modalContent.innerHTML = '';
      }
    }, 230);
    if (cb) {
      cb(result || 'dismiss');
    } else {
      resumeClockIfNeeded();
      refreshUI();
    }
    if (prevFocus && prevFocus.focus && typeof prevFocus.focus === 'function') {
      try { prevFocus.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
  }

  function trapFocus(e) {
    const focusables = $$('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])', els.modalCard)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !els.modalCard.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !els.modalCard.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  const ICON_SOUND_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4l4.4 3.6V5.9L7.4 9.5H4Z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6"/><path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>';
  const ICON_SOUND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4l4.4 3.6V5.9L7.4 9.5H4Z"/><path d="m16 9.5 4.6 5M20.6 9.5 16 14.5"/></svg>';

  function updateSoundUI() {
    const on = store.sound !== false;
    SFX.enabled = on;
    els.btnSound.innerHTML = on ? ICON_SOUND_ON : ICON_SOUND_OFF;
    els.btnSound.classList.toggle('is-muted', !on);
    els.btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.btnSound.setAttribute('aria-label', on ? '关闭音效' : '开启音效');
  }

  function toggleSound() {
    store.sound = !(store.sound !== false);
    saveStore();
    updateSoundUI();
    if (store.sound) {
      SFX.unlock();
      SFX.play('click');
    }
  }

  /* =============================================================
   * 设置：牌面风格 / JQK 计值
   * ============================================================= */
  function applyFace() {
    document.body.dataset.face = state.face === 'classic' ? 'classic' : 'minimal';
  }

  /* 背景：浅色 / 深色 / 牌桌绿 */
  function normalizeTheme(value) {
    return value === 'dark' || value === 'green' ? value : 'light';
  }

  function applyTheme() {
    const theme = normalizeTheme(store.theme);
    document.body.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f8f4ef' : (theme === 'green' ? '#12301f' : '#0d0f14'));
  }

  function previewPipsHTML() {
    // 与经典牌面一致的七个黑桃位置
    const pos = [[25, 15], [75, 15], [50, 32], [25, 50], [75, 50], [25, 85], [75, 85]];
    let html = '';
    for (let i = 0; i < pos.length; i++) {
      html += '<span class="sp-pip' + (pos[i][1] > 50 ? ' is-flip' : '') +
        '" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%">♠</span>';
    }
    return html;
  }

  function buildSettingsHTML() {
    return '<div class="modal-head">' +
      '<h2 class="modal-title" id="modalTitle">设置</h2>' +
    '</div>' +
    '<div class="setting-group">' +
      '<div class="setting-label">牌面</div>' +
      '<div class="setting-options" role="group" aria-label="牌面风格">' +
        '<button class="setting-card" type="button" data-face="minimal" aria-pressed="false">' +
          '<span class="style-preview style-preview--minimal" aria-hidden="true"><span class="sp-suit">♠</span><span class="sp-rank">7</span></span>' +
          '<span class="setting-name">简约</span>' +
        '</button>' +
        '<button class="setting-card" type="button" data-face="classic" aria-pressed="true">' +
          '<span class="style-preview style-preview--classic" aria-hidden="true">' +
            '<span class="sp-corner sp-corner--tl"><span class="sp-crank">7</span><span class="sp-csuit">♠</span></span>' +
            '<span class="sp-center">' + previewPipsHTML() + '</span>' +
            '<span class="sp-corner sp-corner--br"><span class="sp-crank">7</span><span class="sp-csuit">♠</span></span>' +
          '</span>' +
          '<span class="setting-name">经典</span>' +
        '</button>' +
      '</div>' +
    '</div>' +
    '<div class="setting-group">' +
      '<div class="setting-label">背景</div>' +
      '<div class="setting-pills setting-pills--3" role="group" aria-label="背景">' +
        '<button class="setting-pill" type="button" data-theme-choice="light" aria-pressed="true">浅色</button>' +
        '<button class="setting-pill" type="button" data-theme-choice="dark" aria-pressed="false">深色</button>' +
        '<button class="setting-pill" type="button" data-theme-choice="green" aria-pressed="false">牌桌绿</button>' +
      '</div>' +
    '</div>' +
    '<div class="setting-group">' +
      '<div class="setting-label">JQK 计值</div>' +
      '<div class="setting-pills" role="group" aria-label="JQK 计值">' +
        '<button class="setting-pill" type="button" data-jqk="standard" aria-pressed="true">J=11 Q=12 K=13</button>' +
        '<button class="setting-pill" type="button" data-jqk="ten" aria-pressed="false">J=Q=K=10</button>' +
      '</div>' +
    '</div>' +
    '<p class="setting-note">提示或答案：连对清零，本题不计入历史。</p>' +
    '<div class="modal-actions"><button class="btn btn--gold" type="button" data-action="close" data-autofocus>完成</button></div>';
  }

  function syncSettingsUI() {
    document.body.dataset.jqk = state.jqk;
    if (!els.modalContent) return;
    $$('[data-face]', els.modalContent).forEach(function (btn) {
      const on = btn.dataset.face === state.face;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('[data-jqk]', els.modalContent).forEach(function (btn) {
      const on = btn.dataset.jqk === state.jqk;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('[data-theme-choice]', els.modalContent).forEach(function (btn) {
      const on = btn.dataset.themeChoice === normalizeTheme(store.theme);
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function openSettings() {
    if (state.modalOpen || state.busy) return;
    SFX.unlock();
    SFX.play('click');
    const originalJqk = state.jqk;
    openModal({
      html: buildSettingsHTML(),
      className: 'is-settings',
      onClose: function () {
        if (state.jqk !== originalJqk) {
          const hadStreak = state.streak > 0;
          state.streak = 0;
          state.assisted = null;
          startNewHand({ reason: 'rule' });
          toast('已重新发牌' + (hadStreak ? '，连对清零' : ''), 'gold', 1600);
        } else {
          resumeClockIfNeeded();
          refreshUI();
        }
      }
    });
    syncSettingsUI();

    $$('[data-face]', els.modalContent).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = btn.dataset.face === 'classic' ? 'classic' : 'minimal';
        if (next === state.face) return;
        SFX.unlock();
        SFX.play('click');
        state.face = next;
        store.face = next;
        saveStore();
        applyFace();
        syncSettingsUI();
      });
    });
    $$('[data-jqk]', els.modalContent).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = E.normalizeJqk(btn.dataset.jqk);
        if (next === state.jqk) return;
        SFX.unlock();
        SFX.play('click');
        state.jqk = next;
        store.jqk = next;
        saveStore();
        syncSettingsUI();
        renderHud();
      });
    });
    $$('[data-theme-choice]', els.modalContent).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = normalizeTheme(btn.dataset.themeChoice);
        if (next === normalizeTheme(store.theme)) return;
        SFX.unlock();
        SFX.play('click');
        store.theme = next;
        saveStore();
        applyTheme();
        syncSettingsUI();
        drawChart(false);
      });
    });
  }

  /* =============================================================
   * 历史面板：折线图 / 摘要 / 最近 50 道
   * ============================================================= */
  const chartState = { points: [], width: 0, height: 0, animId: 0, tipTimer: 0 };

  function setupChartCanvas() {
    const canvas = els.chartCanvas;
    const w = Math.round(els.chartWrap.clientWidth || 0);
    const h = Math.round(els.chartWrap.clientHeight || 0);
    if (!w || !h) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    chartState.width = w;
    chartState.height = h;
    return { ctx: ctx, w: w, h: h };
  }

  function chartFont(size, weight) {
    return (weight || 600) + ' ' + size + 'px "Bahnschrift", "DIN Alternate", "Segoe UI", sans-serif';
  }

  function niceStep(raw) {
    const steps = [0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120];
    for (let i = 0; i < steps.length; i++) {
      if (raw <= steps[i]) return steps[i];
    }
    return steps[steps.length - 1];
  }

  function hideChartTip() {
    window.clearTimeout(chartState.tipTimer);
    chartState.tipTimer = 0;
    els.chartTip.classList.remove('is-visible');
  }

  function showChartTip(clientX, sticky) {
    const pts = chartState.points;
    if (!pts.length) return;
    const rect = els.chartCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    let best = pts[0];
    let dist = Math.abs(best.x - x);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.abs(pts[i].x - x);
      if (d < dist) { dist = d; best = pts[i]; }
    }
    if (dist > 36) { hideChartTip(); return; }
    els.chartTip.textContent = '第 ' + (best.index + 1) + ' 次 · ' + formatTime(best.ms);
    els.chartTip.style.left = clamp(best.x, 50, chartState.width - 50) + 'px';
    els.chartTip.style.top = Math.max(28, best.y - 12) + 'px';
    els.chartTip.classList.add('is-visible');
    window.clearTimeout(chartState.tipTimer);
    chartState.tipTimer = 0;
    if (sticky) {
      chartState.tipTimer = window.setTimeout(function () {
        els.chartTip.classList.remove('is-visible');
        chartState.tipTimer = 0;
      }, 1800);
    }
  }

  function drawChart(animate) {
    window.cancelAnimationFrame(chartState.animId);
    chartState.animId = 0;
    chartState.points = [];
    hideChartTip();

    const data = store.history.slice(-MAX_HISTORY);
    const hasData = data.length > 0;
    els.chartEmpty.hidden = hasData;
    if (!hasData) {
      els.chartMeta.textContent = '';
      if (state.historyOpen) setupChartCanvas();
      return;
    }

    const vals = data.map(function (d) { return d.ms / 1000; });
    const minVal = Math.min.apply(null, vals);
    const maxVal = Math.max.apply(null, vals);
    let sum = 0;
    for (let i = 0; i < vals.length; i++) sum += vals[i];
    const avgSec = sum / vals.length;
    els.chartMeta.textContent = (vals.length > 1 ? '平均 ' + formatTime(avgSec * 1000) + ' · ' : '') +
      '最佳 ' + formatTime(minVal * 1000);
    // 面板收起时只更新标题数据，不测量画布
    if (!state.historyOpen) return;

    const cv = setupChartCanvas();
    if (!cv) return;
    const ctx = cv.ctx;
    const w = cv.w;
    const h = cv.h;
    const theme = normalizeTheme(store.theme);
    const C = theme === 'light' ? {
      grid: 'rgba(25, 36, 56, 0.08)',
      axis: 'rgba(86, 98, 120, 0.95)',
      line: '#f04358',
      dotFill: '#ffffff',
      dotStroke: 'rgba(231, 58, 79, 0.85)',
      lastFill: '#ff5262',
      lastStroke: '#ffd9dd'
    } : theme === 'green' ? {
      grid: 'rgba(255, 255, 255, 0.065)',
      axis: 'rgba(178, 208, 192, 0.85)',
      line: '#3fd79e',
      dotFill: '#12241d',
      dotStroke: 'rgba(120, 236, 190, 0.95)',
      lastFill: '#3fd79e',
      lastStroke: '#d6fff0'
    } : {
      grid: 'rgba(255, 255, 255, 0.06)',
      axis: 'rgba(143, 155, 176, 0.82)',
      line: '#ff5262',
      dotFill: '#141923',
      dotStroke: 'rgba(255, 122, 134, 0.95)',
      lastFill: '#ff5262',
      lastStroke: '#ffd2d6'
    };
    const narrow = w < 420;
    const pad = { top: 16, right: narrow ? 14 : 22, bottom: narrow ? 18 : 20, left: narrow ? 38 : 46 };
    const graphW = Math.max(10, w - pad.left - pad.right);
    const graphH = Math.max(10, h - pad.top - pad.bottom);
    const span = Math.max(maxVal - minVal, 0.4);
    const step = niceStep(span / 3);
    const floor = Math.max(0, Math.floor((minVal - step * 0.35) / step) * step);
    const top = Math.max(Math.ceil((maxVal + step * 0.3) / step) * step, floor + step * 2);
    const xAt = function (i) {
      return pad.left + (vals.length === 1 ? graphW / 2 : (i / (vals.length - 1)) * graphW);
    };
    const yAt = function (sec) {
      return pad.top + graphH - ((sec - floor) / (top - floor)) * graphH;
    };

    // 网格与 Y 轴刻度
    ctx.lineWidth = 1;
    ctx.font = chartFont(narrow ? 9.5 : 10.5, 600);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let v = floor; v <= top + 1e-6; v += step) {
      const gy = Math.round(yAt(v)) + 0.5;
      ctx.strokeStyle = C.grid;
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(pad.left + graphW, gy);
      ctx.stroke();
      ctx.fillStyle = C.axis;
      ctx.fillText((step < 1 ? v.toFixed(1) : String(Math.round(v))) + 's', pad.left - 7, gy);
    }

    const pts = data.map(function (d, i) {
      return { x: xAt(i), y: yAt(d.ms / 1000), ms: d.ms, index: i };
    });
    chartState.points = pts;
    function paint(progress) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w * progress + 1, h);
      ctx.clip();

      // 简化折线：直线连接，无面积/均线/光晕
      if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const isLast = i === pts.length - 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, isLast ? 3.6 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = isLast ? C.lastFill : C.dotFill;
        ctx.strokeStyle = isLast ? C.lastStroke : C.dotStroke;
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (animate && !prefersReduced() && pts.length) {
      const start = performance.now();
      const dur = 460;
      const tick = function (now) {
        const t = Math.min(1, (now - start) / dur);
        paint(1 - Math.pow(1 - t, 3));
        if (t < 1) {
          chartState.animId = window.requestAnimationFrame(tick);
        } else {
          chartState.animId = 0;
          paint(1);
        }
      };
      chartState.animId = window.requestAnimationFrame(tick);
    } else {
      paint(1);
    }
  }

  function historyCardsHTML(cards) {
    let html = '';
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const suit = SUIT_INFO[c.suit];
      const label = E.RANK_LABELS[c.rank];
      if (!suit || !label) continue;
      html += '<span class="hcard' + (suit.red ? ' is-red' : '') + '">' +
        '<span class="hcard-rank">' + label + '</span>' +
        '<span class="hcard-suit">' + suit.glyph + '</span>' +
      '</span>';
    }
    return html;
  }

  function buildHistoryItemHTML(item) {
    const hasCards = item.cards && item.cards.length === 4;
    const cardsHTML = hasCards ? historyCardsHTML(item.cards) : '<span class="history-legacy">早期记录</span>';
    const time = formatTime(item.ms);
    if (hasCards && item.expr) {
      const rule = item.jqk === 'ten' ? 'JQK=10' : 'J=11 Q=12 K=13';
      return '<li class="history-item">' +
        '<button class="history-item-btn" type="button" aria-expanded="false" title="查看解法">' +
          '<span class="history-cards">' + cardsHTML + '</span>' +
          '<span class="history-item-time">' + time + '</span>' +
          '<span class="history-item-caret" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg></span>' +
        '</button>' +
        '<div class="history-item-detail">' +
          '<span class="history-item-expr">' + escapeHTML(item.expr) + ' <b>= 24</b></span>' +
          '<span class="history-item-rule">' + rule + '</span>' +
        '</div>' +
      '</li>';
    }
    return '<li class="history-item is-plain">' +
      '<div class="history-item-btn">' +
        '<span class="history-cards">' + cardsHTML + '</span>' +
        '<span class="history-item-time">' + time + '</span>' +
      '</div>' +
    '</li>';
  }

  function renderHistory() {
    const items = store.history.slice().reverse();
    if (els.historyList) {
      els.historyList.innerHTML = items.map(buildHistoryItemHTML).join('');
      els.historyList.hidden = items.length === 0;
    }
    if (els.historyEmpty) els.historyEmpty.hidden = items.length > 0;
    renderSummary();
  }

  function syncHistoryUI() {
    const open = state.historyOpen;
    document.body.classList.toggle('history-open', open);
    if (els.btnHistory) {
      els.btnHistory.classList.toggle('is-active', open);
      els.btnHistory.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (els.historyPanel) els.historyPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  function openHistory() {
    if (state.historyOpen || state.modalOpen) return;
    state.historyOpen = true;
    syncHistoryUI();
    renderHistory();
    window.requestAnimationFrame(function () {
      if (!state.historyOpen) return;
      drawChart(true);
      if (!state.busy) relayoutActive(false);
    });
  }

  function closeHistory() {
    if (!state.historyOpen) return;
    const hadFocus = els.historyPanel.contains(document.activeElement);
    state.historyOpen = false;
    hideChartTip();
    syncHistoryUI();
    window.requestAnimationFrame(function () {
      if (state.historyOpen || state.busy) return;
      relayoutActive(false);
    });
    if (hadFocus && els.btnHistory) {
      try { els.btnHistory.focus({ preventScroll: true }); } catch (e) { els.btnHistory.focus(); }
    }
  }

  function toggleHistory() {
    SFX.unlock();
    SFX.play('click');
    if (state.historyOpen) closeHistory();
    else openHistory();
  }

  /* =============================================================
   * 发牌流程
   * ============================================================= */
  function buildHandCards(hand, token) {
    // 清除旧牌与特效
    $$('.pcard', els.cardsLayer).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    nodes.clear();
    els.fxLayer.innerHTML = '';

    const slots = computeSlots(state.active.length);
    applyMetrics(slots);
    state.active.forEach(function (item, i) {
      const node = createCardEl(item);
      applyVars(node, slots[i]);
      els.cardsLayer.appendChild(node);
      nodes.set(item.id, node);
      animateDealIn(node, i, slots[i]);
      SFX.play('deal', i);
    });

    const unlockDelay = prefersReduced() ? 25 : (3 * 44 + 310);
    later(function () {
      if (token !== state.transitionToken) return;
      state.busy = false;
      relayoutActive(false);
      startTimer();
      refreshUI();
    }, unlockDelay);
  }

  function startNewHand() {
    cancelAllTimers();
    const token = ++state.transitionToken;
    pauseTimer();
    state.busy = true;
    state.busyLabel = '发牌中…';
    state.selected = [];
    state.op = null;
    state.history = [];
    state.hint = null;
    state.note = null;
    state.formulaOverride = null;
    state.assisted = null;
    state.handTimeMs = 0;
    state.handStart = null;
    clearHintDom();

    const prevKey = state.hand ? state.hand.key : '';
    const hand = E.generateHand({ prevKey: prevKey, jqk: state.jqk });
    state.hand = hand;
    state.active = hand.cards.map(function (c) {
      return {
        id: 'i' + (++state.uid),
        kind: 'paper',
        card: c,
        value: E.frac(c.value, 1),
        label: c.label,
        ast: null,
        depth: 0
      };
    });
    refreshUI();

    const oldNodes = Array.from(nodes.values());
    if (!oldNodes.length) {
      buildHandCards(hand, token);
      return;
    }
    if (prefersReduced()) {
      buildHandCards(hand, token);
      return;
    }
    oldNodes.forEach(function (node, i) {
      node.disabled = true;
      const inner = node.querySelector('.pcard-in');
      if (inner) {
        inner.animate([
          { opacity: 1, transform: 'scale(1) translateY(0)' },
          { opacity: 0, transform: 'scale(.82) translateY(-18px)' }
        ], { duration: 165, delay: Math.min(i, 3) * 16, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' });
      }
    });
    later(function () { buildHandCards(hand, token); }, 195);
  }

  /* =============================================================
   * 胜利、失败与合并
   * ============================================================= */
  function burstSparks(centerX, centerY) {
    if (prefersReduced()) return;
    const palette = store.theme === 'green'
      ? ['#ffd45e', '#ffeaa8', '#3fd79e', '#9ff3d1', '#ffb347', '#d6fff0']
      : ['#ffd45e', '#ffeaa8', '#ff5262', '#ff99a3', '#ffb347', '#ffd9dd'];
    const glyphs = ['♠', '♥', '♣', '♦'];
    const count = 22;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'spark';
      const color = palette[i % palette.length];
      if (i % 3 === 0) {
        el.textContent = glyphs[(i / 3 | 0) % 4];
        el.style.fontSize = (13 + Math.random() * 9).toFixed(1) + 'px';
        el.style.color = color;
      } else {
        const size = 5 + Math.random() * 4;
        el.style.width = size.toFixed(1) + 'px';
        el.style.height = size.toFixed(1) + 'px';
        el.style.borderRadius = i % 2 ? '50%' : '2px';
        el.style.background = color;
        el.style.boxShadow = '0 0 10px ' + color;
        el.style.color = color;
      }
      els.fxLayer.appendChild(el);
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 62 + Math.random() * 95;
      const dx = Math.cos(angle) * dist * 1.25;
      const dy = Math.sin(angle) * dist * 0.62 - 14;
      const rot = Math.random() * 360 - 180;
      const anim = el.animate([
        {
          transform: 'translate3d(' + centerX + 'px,' + centerY + 'px,0) translate(-50%,-50%) scale(.25) rotate(0deg)',
          opacity: 0
        },
        {
          transform: 'translate3d(' + (centerX + dx * 0.58) + 'px,' + (centerY + dy * 0.58 - 14) + 'px,0) translate(-50%,-50%) scale(1.08) rotate(' + (rot * 0.55).toFixed(1) + 'deg)',
          opacity: 1,
          offset: 0.38
        },
        {
          transform: 'translate3d(' + (centerX + dx) + 'px,' + (centerY + dy + 46) + 'px,0) translate(-50%,-50%) scale(.58) rotate(' + rot.toFixed(1) + 'deg)',
          opacity: 0
        }
      ], { duration: 600 + Math.random() * 300, easing: 'cubic-bezier(.15,.75,.3,1)' });
      anim.onfinish = (function (spark) { return function () { if (spark.parentNode) spark.parentNode.removeChild(spark); }; })(el);
    }
    const ring = document.createElement('span');
    ring.className = 'burst-ring';
    els.fxLayer.appendChild(ring);
    const ringAnim = ring.animate([
      { transform: 'translate(' + centerX + 'px,' + centerY + 'px) translate(-50%,-50%) scale(.25)', opacity: 0.9 },
      { transform: 'translate(' + centerX + 'px,' + centerY + 'px) translate(-50%,-50%) scale(2.25)', opacity: 0 }
    ], { duration: 580, easing: 'cubic-bezier(.1,.7,.2,1)' });
    ringAnim.onfinish = function () { if (ring.parentNode) ring.parentNode.removeChild(ring); };
  }

  function playWinEffects(cx, cy) {
    SFX.play('win');
    if (prefersReduced()) return;
    els.shell.classList.remove('is-win');
    void els.shell.offsetWidth;
    els.shell.classList.add('is-win');
    window.setTimeout(function () { els.shell.classList.remove('is-win'); }, 1000);
    burstSparks(cx, cy);
  }

  function handleWinReveal(merged, mergedNode, slot) {
    const R = prefersReduced();
    const expr = E.formatAst(merged.ast);
    state.formulaOverride = { type: 'win', text: expr };
    state.busy = true;
    state.busyLabel = '';
    mergedNode.classList.add('is-winner');
    const cx = slot.x + slot.cw / 2;
    const cy = slot.y + slot.ch / 2;

    const solveTime = state.handTimeMs;
    if (state.assisted) {
      // 用过提示 / 答案：连对清零，本题不计入累计解出与历史
      state.streak = 0;
      toast('已用' + (state.assisted === 'answer' ? '答案' : '提示') + '，本题不计入历史', 'gold', 1800);
      renderHud();
      if (state.historyOpen) renderHistory();
    } else {
      state.streak += 1;
      store.totalSolved += 1;
      if (state.streak > store.maxStreak) store.maxStreak = state.streak;
      let newBest = false;
      if (store.best[state.jqk] === null || solveTime < store.best[state.jqk]) {
        store.best[state.jqk] = solveTime;
        newBest = true;
      }
      const cards = state.hand && state.hand.cards ? state.hand.cards.map(function (c) {
        return { rank: c.rank, suit: c.suit };
      }) : null;
      const entry = { ms: solveTime, jqk: state.jqk };
      if (cards && cards.length === 4) {
        entry.cards = cards;
        entry.expr = expr;
      }
      store.history.push(entry);
      if (store.history.length > MAX_HISTORY) store.history.splice(0, store.history.length - MAX_HISTORY);
      saveStore();
      renderHud();
      if (state.historyOpen) {
        renderHistory();
        drawChart(true);
      } else {
        drawChart(false);
      }
      toast(newBest ? '新纪录 ' + formatTime(solveTime) : '解出 24！', newBest ? 'gold' : 'success', newBest ? 1800 : 1100);
    }
    playWinEffects(cx, cy);
    refreshUI();
    later(function () { startNewHand({ reason: 'solved' }); }, R ? 1050 : 1080);
  }

  function commitMerge(A, B, op, result, idxA, idxB) {
    const R = prefersReduced();
    const oldActive = state.active.slice();
    const oldSlots = computeSlots(oldActive.length);
    const slotA = oldSlots[idxA];
    const slotB = oldSlots[idxB];
    const cw = slotA.cw;
    const ch = slotA.ch;
    const nodeA = nodes.get(A.id);
    const nodeB = nodes.get(B.id);
    const ghostA = makeGhost(nodeA, slotA);
    const ghostB = makeGhost(nodeB, slotB);
    if (nodeA) { nodeA.remove(); nodes.delete(A.id); }
    if (nodeB) { nodeB.remove(); nodes.delete(B.id); }

    state.history.push({ active: oldActive });
    const merged = {
      id: 'i' + (++state.uid),
      kind: 'merged',
      value: result,
      ast: E.makeNode(op, A, B),
      depth: Math.max(A.depth || 0, B.depth || 0) + 1
    };
    const newActive = oldActive.filter(function (x) { return x !== A && x !== B; });
    newActive.splice(Math.min(idxA, idxB), 0, merged);
    state.active = newActive;
    state.selected = [];
    state.op = null;
    state.hint = null;
    state.note = null;
    state.formulaOverride = { type: 'merging', a: A, b: B, op: op };
    state.busy = true;
    state.busyLabel = '合并中…';
    pauseTimer();

    const newSlots = computeSlots(newActive.length);
    applyMetrics(newSlots);
    const targetMap = new Map();
    newActive.forEach(function (it, i) { targetMap.set(it.id, newSlots[i]); });
    newActive.forEach(function (it) {
      if (it.id === merged.id) return;
      const n = nodes.get(it.id);
      if (n) applyVars(n, targetMap.get(it.id));
    });

    const W = els.table.clientWidth || 900;
    const H = els.table.clientHeight || 272;
    const centerSlot = {
      x: Math.round((W - cw) / 2),
      y: Math.round((H - ch) / 2) - 2,
      rot: 0,
      cw: cw,
      ch: ch
    };
    const mergedNode = createCardEl(merged);
    mergedNode.classList.add('is-unborn', 'is-new');
    applyVars(mergedNode, centerSlot);
    els.cardsLayer.appendChild(mergedNode);
    nodes.set(merged.id, mergedNode);

    animateGhostMerge(ghostA, slotA, centerSlot.x, centerSlot.y, 0.22);
    animateGhostMerge(ghostB, slotB, centerSlot.x, centerSlot.y, 0.22);
    SFX.play('merge');
    refreshUI();

    later(function () {
      if (ghostA && ghostA.parentNode) ghostA.parentNode.removeChild(ghostA);
      if (ghostB && ghostB.parentNode) ghostB.parentNode.removeChild(ghostB);
      mergedNode.classList.remove('is-unborn');
      applyVars(mergedNode, targetMap.get(merged.id));
      SFX.play('pop');
      state.formulaOverride = null;
      if (newActive.length === 1) {
        handleWinReveal(merged, mergedNode, targetMap.get(merged.id));
      } else {
        state.busyLabel = '继续选牌';
        refreshUI();
        later(function () {
          state.busy = false;
          state.busyLabel = '';
          mergedNode.classList.remove('is-new');
          resumeClockIfNeeded();
          refreshUI();
        }, R ? 5 : 160);
      }
    }, R ? 5 : 170);
  }

  function rejectFinal(A, B, op, result, idxA, idxB) {
    const R = prefersReduced();
    const slots = computeSlots(state.active.length);
    const slotA = slots[idxA];
    const slotB = slots[idxB];
    const cw = slotA.cw;
    const ch = slotA.ch;
    const nodeA = nodes.get(A.id);
    const nodeB = nodes.get(B.id);
    const ghostA = makeGhost(nodeA, slotA);
    const ghostB = makeGhost(nodeB, slotB);
    if (nodeA) { nodeA.disabled = true; nodeA.style.visibility = 'hidden'; }
    if (nodeB) { nodeB.disabled = true; nodeB.style.visibility = 'hidden'; }

    state.busy = true;
    state.busyLabel = '';
    pauseTimer();
    state.hint = null;
    state.note = null;
    clearHintDom();
    state.formulaOverride = { type: 'error', a: A, b: B, op: op, result: result };
    refreshUI();

    const W = els.table.clientWidth || 900;
    const H = els.table.clientHeight || 272;
    const cx = Math.round((W - cw) / 2);
    const cy = Math.round((H - ch) / 2) - 2;
    animateGhostMerge(ghostA, slotA, cx, cy, 0.3);
    animateGhostMerge(ghostB, slotB, cx, cy, 0.3);
    SFX.play('merge');

    later(function () {
      const badge = document.createElement('span');
      badge.className = 'fx-badge';
      badge.innerHTML = '= ' + escapeHTML(E.formatValue(result)) + ' <i>≠ 24</i>';
      els.fxLayer.appendChild(badge);
      if (R) {
        badge.style.transform = 'translate(-50%,-50%)';
      } else {
        badge.animate([
          { transform: 'translate(-50%,-50%) scale(.55)', opacity: 0 },
          { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: 0.3 },
          { transform: 'translate(-54%,-50%) scale(1)', opacity: 1, offset: 0.45 },
          { transform: 'translate(-46%,-50%) scale(1)', opacity: 1, offset: 0.6 },
          { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.75 },
          { transform: 'translate(-50%,-62%) scale(.9)', opacity: 0 }
        ], { duration: 600, easing: 'ease-out', fill: 'forwards' });
      }
      SFX.play('error');
      els.formula.classList.remove('is-shake');
      void els.formula.offsetWidth;
      els.formula.classList.add('is-shake');
      toast(E.formatValue(result) + ' ≠ 24', 'error', 1600);

      later(function () {
        [ghostA, ghostB].forEach(function (g) {
          if (!g) return;
          if (!R) g.animate([{ opacity: 0.3 }, { opacity: 0 }], { duration: 130, fill: 'forwards' });
          window.setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, R ? 0 : 170);
        });
        if (!R) badge.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
        window.setTimeout(function () { if (badge.parentNode) badge.parentNode.removeChild(badge); }, R ? 10 : 170);
        [nodeA, nodeB].forEach(function (n) {
          if (!n) return;
          n.removeAttribute('data-slot');
          n.style.visibility = '';
          const inner = n.querySelector('.pcard-in');
          if (inner && !R) {
            inner.animate([
              { opacity: 0, transform: 'scale(.86)' },
              { opacity: 1, transform: 'scale(1.025)', offset: 0.65 },
              { opacity: 1, transform: 'scale(1)' }
            ], { duration: 270, easing: 'ease-out' });
          }
        });
        state.busy = false;
        state.selected = [];
        state.op = null;
        state.formulaOverride = null;
        state.note = null;
        resumeClockIfNeeded();
        refreshUI();
      }, R ? 15 : 310);
    }, R ? 5 : 175);
  }

  function failDivZero() {
    state.op = null;
    state.note = { text: '不能除以 0', tone: 'red' };
    const btn = els.opBtns.find(function (b) { return b.dataset.op === '÷'; });
    if (btn) {
      btn.classList.remove('is-shake');
      void btn.offsetWidth;
      btn.classList.add('is-shake');
      window.setTimeout(function () { btn.classList.remove('is-shake'); }, 450);
    }
    const btns = els.opBtns;
    btns.forEach(function (b) {
      if (b.dataset.op === '÷') b.blur();
    });
    SFX.play('error');
    toast('不能除以 0', 'error', 1500);
    refreshUI();
  }

  function tryMerge() {
    const ids = state.selected.slice();
    if (ids.length !== 2 || !state.op) {
      state.selected = [];
      state.op = null;
      refreshUI();
      return;
    }
    const idxA = state.active.findIndex(function (x) { return x.id === ids[0]; });
    const idxB = state.active.findIndex(function (x) { return x.id === ids[1]; });
    if (idxA < 0 || idxB < 0 || idxA === idxB) {
      state.selected = [];
      state.op = null;
      refreshUI();
      return;
    }
    const A = state.active[idxA];
    const B = state.active[idxB];
    const op = state.op;
    const result = E.applyOp(A.value, op, B.value);
    if (!result) {
      failDivZero();
      return;
    }
    if (state.active.length === 2 && !E.isTarget(result)) {
      rejectFinal(A, B, op, result, idxA, idxB);
      return;
    }
    commitMerge(A, B, op, result, idxA, idxB);
  }

  /* =============================================================
   * 玩家操作
   * ============================================================= */
  function handleCardClick(id) {
    if (state.busy || state.modalOpen) return;
    SFX.unlock();
    clearHint();
    state.note = null;
    const item = state.active.find(function (x) { return x.id === id; });
    if (!item) return;
    const pos = state.active.indexOf(item);
    const sel = state.selected;
    const existing = sel.indexOf(id);
    if (existing !== -1) {
      sel.splice(existing, 1);
      SFX.play('deselect');
      refreshUI();
      return;
    }
    if (sel.length === 0) {
      sel.push(id);
      SFX.play('select', pos);
      refreshUI();
      return;
    }
    if (sel.length === 1) {
      sel.push(id);
      SFX.play('select', pos);
      if (state.op) tryMerge();
      else refreshUI();
      return;
    }
    sel[1] = id;
    SFX.play('select', pos);
    refreshUI();
  }

  function handleOpClick(op) {
    if (state.busy || state.modalOpen) return;
    SFX.unlock();
    clearHint();
    state.note = null;
    if (state.op === op && state.selected.length === 0) {
      state.op = null;
      SFX.play('deselect');
      refreshUI();
      return;
    }
    state.op = op;
    SFX.play('op');
    if (state.selected.length === 2) tryMerge();
    else refreshUI();
  }

  function handleUndo() {
    if (state.busy || state.modalOpen || !state.history.length) return;
    SFX.unlock();
    const snapshot = state.history.pop();
    clearHint();
    state.note = null;
    state.selected = [];
    state.op = null;
    state.formulaOverride = null;
    state.busyLabel = '';

    const prevActive = state.active;
    const nextActive = snapshot.active;
    const nextIds = new Set(nextActive.map(function (x) { return x.id; }));
    const R = prefersReduced();

    prevActive.forEach(function (it) {
      if (nextIds.has(it.id)) return;
      const node = nodes.get(it.id);
      if (!node) return;
      nodes.delete(it.id);
      node.disabled = true;
      node.classList.add('is-leaving');
      const inner = node.querySelector('.pcard-in');
      if (inner && !R) {
        inner.animate([
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(.55) translateY(6px)' }
        ], { duration: 190, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' });
      }
      window.setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, R ? 0 : 215);
    });

    state.active = nextActive;
    const slots = computeSlots(nextActive.length);
    applyMetrics(slots);
    nextActive.forEach(function (item, i) {
      const slot = slots[i];
      let node = nodes.get(item.id);
      if (!node) {
        node = createCardEl(item);
        applyVars(node, slot);
        els.cardsLayer.appendChild(node);
        nodes.set(item.id, node);
        const inner = node.querySelector('.pcard-in');
        if (inner && !R) {
          inner.animate([
            { opacity: 0, transform: 'scale(.58)' },
            { opacity: 1, transform: 'scale(1.045)', offset: 0.72 },
            { opacity: 1, transform: 'scale(1)' }
          ], { duration: 330, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' });
        }
      } else {
        applyVars(node, slot);
      }
    });

    SFX.play('undo');
    refreshUI();
  }

  function handleHint() {
    if (state.busy || state.modalOpen) return;
    SFX.unlock();
    state.note = null;
    const currentKey = state.active.map(function (x) { return x.id; }).join('|');
    if (state.hint && state.hint.key === currentKey) {
      SFX.play('click');
      return;
    }
    clearHint();
    state.selected = [];
    state.op = null;

    const sol = E.findSolution(state.active);
    if (!sol || !sol.steps.length) {
      state.note = { text: '凑不出 24，撤回一步', tone: 'red' };
      const btn = els.btnUndo;
      btn.classList.remove('is-alert');
      void btn.offsetWidth;
      btn.classList.add('is-alert');
      window.setTimeout(function () { btn.classList.remove('is-alert'); }, 1600);
      SFX.play('error');
      refreshUI();
      return;
    }

    const first = sol.steps[0];
    const firstAssist = !state.assisted;
    state.hint = { aId: first.aId, bId: first.bId, op: first.op, key: currentKey };
    if (state.assisted !== 'answer') state.assisted = 'hint';
    const broke = state.streak > 0;
    state.streak = 0;
    SFX.play('hint');
    refreshUI();
    applyHintClasses();
    if (firstAssist) {
      toast(broke ? '已用提示，连对清零，本题不计入历史' : '已用提示，本题不计入历史', 'gold', 1800);
    }
  }

  function handleSkip() {
    if (state.busy || state.modalOpen) return;
    SFX.unlock();
    clearHint();
    state.note = null;
    const had = state.streak > 0;
    state.streak = 0;
    if (had) toast('已换一题，连对清零', 'gold', 1600);
    SFX.play('skip');
    startNewHand();
  }

  /* =============================================================
   * 规则与答案弹窗
   * ============================================================= */
  function buildRulesHTML() {
    return '<div class="modal-head">' +
      '<h2 class="modal-title" id="modalTitle">玩法规则</h2>' +
    '</div>' +
    '<p class="modal-lead">四张牌各用一次，用 <b>+ − × ÷</b> 算出 <b>24</b>。A=1，J/Q/K 计值在设置里切换。</p>' +
    '<div class="rule-example"><span>(7 − 3) × (8 − 2)</span><i>=</i><b>24</b></div>' +
    '<div class="rule-steps">' +
      '<div class="rule-step"><span class="rule-step-no">1</span><div>选第一张牌，再选运算符和第二张牌，<b>合成新牌</b>。</div></div>' +
      '<div class="rule-step"><span class="rule-step-no">2</span><div>重复，直到只剩一张；等于 <b>24</b> 即过关。</div></div>' +
      '<div class="rule-step"><span class="rule-step-no">3</span><div>结果不是 24 会自动还原，随时可<b>撤回</b>。</div></div>' +
    '</div>' +
    '<p class="rule-note"><b>提示</b>或<b>答案</b>会清零连对，本题不计入历史；换一题也会清零连对。</p>' +
    '<div class="rule-keys">' +
      '<span><kbd>1</kbd>–<kbd>4</kbd> 选牌</span>' +
      '<span><kbd>+</kbd><kbd>−</kbd><kbd>×</kbd><kbd>÷</kbd> 运算</span>' +
      '<span><kbd>Z</kbd> 撤回</span>' +
      '<span><kbd>H</kbd> 提示</span>' +
      '<span><kbd>N</kbd> 换题</span>' +
      '<span><kbd>Esc</kbd> 取消</span>' +
    '</div>' +
    '<div class="modal-actions"><button class="btn btn--gold" type="button" data-action="close" data-autofocus>知道了</button></div>';
  }

  function handleRules() {
    if (state.modalOpen || state.busy) return;
    SFX.unlock();
    SFX.play('click');
    openModal({
      html: buildRulesHTML(),
      className: 'is-wide is-rules',
      onClose: function () {
        resumeClockIfNeeded();
        refreshUI();
      }
    });
  }

  function buildAnswerHTML(hand) {
    const sol = hand.solution;
    const cardsHTML = hand.cards.map(function (c) {
      return '<span class="mini-card' + (c.red ? ' is-red' : '') + '"><span>' + c.label + '</span><span>' + c.glyph + '</span></span>';
    }).join('');
    const stepsHTML = sol.steps.map(function (s, i) {
      return '<div class="answer-step"><span class="step-index">' + (i + 1) + '</span><span class="step-formula">' +
        '<b>' + escapeHTML(E.formatValue(s.a)) + '</b><i>' + E.OP_TEXT[s.op] + '</i><b>' + escapeHTML(E.formatValue(s.b)) + '</b>' +
        '<em>=</em><strong>' + escapeHTML(E.formatValue(s.result)) + '</strong></span></div>';
    }).join('');
    return '<div class="modal-head">' +
      '<h2 class="modal-title" id="modalTitle">参考答案</h2>' +
    '</div>' +
    '<div class="answer-cards">' + cardsHTML + '</div>' +
    (state.jqk === 'ten' ? '<p class="answer-rule">J、Q、K 都按 10 计</p>' : '') +
    '<div class="answer-box"><div class="answer-expr">' + escapeHTML(sol.text) + ' <i>=</i> <b>24</b></div></div>' +
    '<div class="answer-steps">' + stepsHTML + '</div>' +
    '<p class="answer-note">已看答案：连对清零，本题不计入历史。</p>' +
    '<div class="modal-actions modal-actions--split">' +
      '<button class="btn btn--ghost" type="button" data-action="stay" data-autofocus>我再想想</button>' +
      '<button class="btn btn--gold" type="button" data-action="skip">换一题</button>' +
    '</div>';
  }

  function handleAnswer() {
    if (state.busy || state.modalOpen || !state.hand) return;
    SFX.unlock();
    SFX.play('click');
    clearHint();
    state.selected = [];
    state.op = null;
    state.note = null;
    state.formulaOverride = null;
    state.assisted = 'answer';
    state.streak = 0;
    state.note = { text: '已看答案，连对清零，本题不计入历史', tone: 'gold' };
    refreshUI();
    const hand = state.hand;
    openModal({
      html: buildAnswerHTML(hand),
      className: '',
      onClose: function (res) {
        if (res === 'skip') {
          state.streak = 0;
          SFX.play('skip');
          startNewHand({ reason: 'skip' });
        } else {
          resumeClockIfNeeded();
          refreshUI();
        }
      }
    });
  }

  /* =============================================================
   * 键盘与窗口事件
   * ============================================================= */
  function handleKeyDown(e) {
    const key = e.key;
    if (state.modalOpen) {
      if (key === 'Escape') {
        e.preventDefault();
        closeModal('dismiss');
      } else if (key === 'Tab') {
        trapFocus(e);
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === 'Escape') {
      if (state.historyOpen) {
        e.preventDefault();
        closeHistory();
        return;
      }
      if (state.busy) return;
      if (state.selected.length || state.op || state.hint || state.note) {
        e.preventDefault();
        clearHint();
        state.selected = [];
        state.op = null;
        state.note = null;
        SFX.play('deselect');
        refreshUI();
      }
      return;
    }
    if (key === ' ' || key === 'Spacebar' || key === 'Enter') return;

    if (key >= '1' && key <= '4') {
      if (state.busy) return;
      const item = state.active[Number(key) - 1];
      if (item) {
        e.preventDefault();
        handleCardClick(item.id);
      }
      return;
    }
    let opKey = null;
    if (key === '+' || key === '=') opKey = '+';
    else if (key === '-' || key === '_') opKey = '-';
    else if (key === '*' || key === 'x' || key === 'X') opKey = '×';
    else if (key === '/') opKey = '÷';
    if (opKey) {
      e.preventDefault();
      handleOpClick(opKey);
      return;
    }
    const lower = key.toLowerCase();
    if (lower === 'z') {
      e.preventDefault();
      handleUndo();
    } else if (lower === 'h') {
      e.preventDefault();
      handleHint();
    } else if (lower === 'n') {
      e.preventDefault();
      handleSkip();
    } else if (lower === 'm') {
      e.preventDefault();
      toggleSound();
    }
  }

  let resizeFrame = 0;
  function onResize() {
    if (resizeFrame) return;
    resizeFrame = window.requestAnimationFrame(function () {
      resizeFrame = 0;
      if (!state.busy) relayoutActive(false);
      drawChart(false);
    });
  }

  function unlockAudio() {
    SFX.unlock();
  }

  /* =============================================================
   * 启动
   * ============================================================= */
  function bindEvents() {
    els.btnSettings.addEventListener('click', openSettings);
    els.btnRules.addEventListener('click', handleRules);
    els.btnSound.addEventListener('click', toggleSound);
    els.btnUndo.addEventListener('click', handleUndo);
    els.btnHint.addEventListener('click', handleHint);
    els.btnAnswer.addEventListener('click', handleAnswer);
    els.btnSkip.addEventListener('click', handleSkip);
    els.opBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { handleOpClick(btn.dataset.op); });
    });
    els.cardsLayer.addEventListener('click', function (e) {
      const card = e.target.closest ? e.target.closest('.pcard') : null;
      if (!card || !els.cardsLayer.contains(card)) return;
      if (card.dataset.id) handleCardClick(card.dataset.id);
    });
    els.modalClose.addEventListener('click', function () {
      SFX.unlock();
      SFX.play('click');
      closeModal('dismiss');
    });
    els.modalOverlay.addEventListener('pointerdown', function (e) {
      if (e.target === els.modalOverlay) {
        SFX.unlock();
        SFX.play('click');
        closeModal('dismiss');
      }
    });
    els.btnHistory.addEventListener('click', toggleHistory);
    els.historyClose.addEventListener('click', function () {
      SFX.unlock();
      SFX.play('click');
      closeHistory();
    });
    els.historyScrim.addEventListener('click', function () { closeHistory(); });
    els.historyList.addEventListener('click', function (e) {
      const btn = e.target.closest ? e.target.closest('button.history-item-btn') : null;
      if (!btn || !els.historyList.contains(btn)) return;
      const item = btn.parentNode;
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      SFX.unlock();
      SFX.play('click');
    });
    els.chartCanvas.addEventListener('pointermove', function (e) {
      showChartTip(e.clientX, e.pointerType === 'touch' || e.pointerType === 'pen');
    });
    els.chartCanvas.addEventListener('pointerdown', function (e) {
      SFX.unlock();
      showChartTip(e.clientX, e.pointerType === 'touch' || e.pointerType === 'pen');
    });
    els.chartCanvas.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch') hideChartTip();
    });
    els.chartCanvas.addEventListener('pointercancel', function (e) {
      if (e.pointerType !== 'touch') hideChartTip();
    });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('pointerdown', unlockAudio, { passive: true });
    document.addEventListener('keydown', unlockAudio);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { drawChart(false); }).catch(function () {});
    }
  }

  function boot() {
    updateSoundUI();
    applyTheme();
    applyFace();
    syncSettingsUI();
    syncHistoryUI();
    bindEvents();
    renderHud();
    refreshUI();
    startNewHand({ reason: 'init' });
    drawChart(false);
    window.requestAnimationFrame(uiLoop);
  }

  boot();
})();
