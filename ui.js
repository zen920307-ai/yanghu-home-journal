(function () {
  const paths = {
    brand: '<path d="M3 20V8l9-5 9 5v12M3 10l9-5 9 5M7 19v-7l5-3 5 3v7M10 20v-5l2-1 2 1v5"/>',
    home: '<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',
    steps:
      '<path d="M6 4v16M10 6h10M10 12h7M10 18h10"/><circle cx="6" cy="6" r="1.4"/><circle cx="6" cy="12" r="1.4"/><circle cx="6" cy="18" r="1.4"/>',
    budget:
      '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h3m3 0h2M8 16h3m3 0h2"/>',
    space: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
    backup: '<path d="M4 7h16v13H4zM3 3h18v4H3zM10 11h4"/>',
    pano: '<path d="M4 8a10 5 0 1 1-1 8m0-5v5h5"/><path d="m10 9 5 3-5 3z"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    down: '<path d="m5 9 7 7 7-7"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    edit: '<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    frame: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
    note: '<path d="M4 3h16v13l-5 5H4zM15 21v-5h5M8 8h8M8 12h6"/>',
    pin: '<path d="M12 21s7-7 7-12A7 7 0 0 0 5 9c0 5 7 12 7 12Z"/><circle cx="12" cy="9" r="2"/>',
    floor: '<path d="M3 3h18v18H3zM3 13h8V3m0 10v8m0-13h10"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="m8.5 7 3.5 5 3.5-5M8.5 12h7m-7 3h7M12 12v6"/>',
    restore: '<path d="M4 5v5h5M4 10a8 8 0 1 1 1 8"/>',
    pluslist: '<path d="M4 6h16M4 12h8M4 18h6M17 13v7m-3.5-3.5h7"/>',
    camera: '<path d="M3 6h4l2-3h6l2 3h4v14H3z"/><circle cx="12" cy="13" r="4"/>',
  };
  window.ic = (k, s = 20) =>
    `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[k] || ''}</svg>`;
  window.escapeText = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const revision = document.querySelector('meta[name="journal-release"]')?.content;
  window.assetURL = (n) =>
    window.INLINE_ASSETS?.[n] || 'assets/' + n + (revision ? '?v=' + encodeURIComponent(revision) : '');
  window.yuan = (n) => '¥' + Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  window.el = (id) => document.getElementById(id);
  window.tell = (msg) => {
    el('toast').textContent = msg;
    el('toast').classList.add('show');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => el('toast').classList.remove('show'), 3000);
  };
  window.day = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  window.sheet = (title, html) => {
    el('sheet-title').textContent = title;
    el('sheet-body').innerHTML = html;
    window.enhanceChoices?.();
    if (!el('sheet').open) el('sheet').showModal();
    el('sheet').scrollTop = 0;
    el('sheet-body').scrollTop = 0;
  };
  window.shut = () => el('sheet').close();
  el('sheet-close').innerHTML = ic('close');
  el('sheet-close').onclick = shut;
  el('sheet').addEventListener('click', (e) => {
    if (e.target === el('sheet')) {
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        shut();
    }
  });
  window.download = (name, content, type) => {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([content], { type }));
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  window.options = (arr, v) =>
    arr
      .map(
        ([key, name]) =>
          `<option value="${escapeText(key)}" ${key === v ? 'selected' : ''}>${escapeText(name)}</option>`,
      )
      .join('');
  window.makeId = () =>
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  window.stageCount = STAGES.reduce((n, s) => n + s.tasks.length, 0);
  window.items = BUDGET_GROUPS.flatMap((g, i) => g.items.map((it) => ({ ...it, group: i })));
  window.itemMap = Object.fromEntries(items.map((i) => [i.id, i]));
  window.STORE_KEY = 'xiangjiang-bay-232-v1';
  window.blank = () => ({ v: 1, cap: 500000, plans: {}, tasks: {}, notes: {}, entries: [] });
  const knownTasks = new Set(STAGES.flatMap((s) => s.tasks.map((t) => t.id))),
    knownRooms = new Set(ROOMS.map((r) => r.id));
  const record = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const amount = (n, negative = false) =>
    typeof n === 'number' &&
    Number.isFinite(n) &&
    Math.abs(n) < 1e10 &&
    (negative || n >= 0) &&
    Math.abs(n * 100 - Math.round(n * 100)) < 0.0001;
  window.validData = (d) => {
    if (
      !record(d) ||
      d.v !== 1 ||
      !amount(d.cap) ||
      d.cap <= 0 ||
      !record(d.plans) ||
      !record(d.tasks) ||
      !record(d.notes) ||
      !Array.isArray(d.entries)
    )
      return false;
    if (
      !Object.entries(d.plans).every(([k, v]) => Object.hasOwn(itemMap, k) && amount(v)) ||
      !Object.entries(d.tasks).every(([k, v]) => knownTasks.has(k) && typeof v === 'boolean')
    )
      return false;
    if (
      !Object.entries(d.notes).every(
        ([k, v]) =>
          (knownTasks.has(k) || knownRooms.has(k)) && typeof v === 'string' && v.length <= 12000,
      )
    )
      return false;
    const ids = new Set();
    return d.entries.every((e) => {
      if (
        !record(e) ||
        typeof e.id !== 'string' ||
        ids.has(e.id) ||
        !Object.hasOwn(itemMap, e.item) ||
        !amount(e.amount, true) ||
        !e.amount ||
        typeof e.date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
        typeof e.note !== 'string' ||
        e.note.length > 2000 ||
        (e.room && !Object.hasOwn(ROOM_WEIGHTS[e.item], e.room))
      )
        return false;
      ids.add(e.id);
      return true;
    });
  };
  window.db = blank();
  try {
    const data = localStorage.getItem(STORE_KEY);
    if (data) {
      const d = JSON.parse(data);
      if (validData(d)) window.db = d;
      else throw Error();
    }
  } catch {
    setTimeout(() => tell('本机记录暂时无法读取，可从备份恢复。'), 600);
  }
  window.withLedgerLock = async (fn) => {
    if (!navigator.locks?.request) return fn();
    try {
      return await navigator.locks.request(STORE_KEY, fn);
    } catch (err) {
      if (err.name === 'SecurityError' || err.name === 'NotSupportedError') return fn();
      throw err;
    }
  };
  window.commit = async (fn) =>
    withLedgerLock(() => {
      try {
        let latest = localStorage.getItem(STORE_KEY);
        let draft = latest ? JSON.parse(latest) : JSON.parse(JSON.stringify(db));
        if (!validData(draft)) throw Error();
        fn(draft);
        if (!validData(draft)) throw Error();
        localStorage.setItem(STORE_KEY, JSON.stringify(draft));
        window.db = draft;
        return true;
      } catch {
        tell('保存失败，请检查浏览器存储空间并保留当前输入。');
        return false;
      }
    });
  window.entrySum = (id) =>
    Math.round(
      db.entries
        .filter((x) => !id || x.item === id)
        .reduce((n, e) => n + Math.round(e.amount * 100), 0),
    ) / 100;
  window.planOf = (id) => db.plans[id] ?? itemMap[id].plan;
  window.doneCount = () => Object.values(db.tasks).filter(Boolean).length;
  window.nextStage = () => {
    const i = STAGES.findIndex((s) => s.tasks.some((t) => !db.tasks[t.id]));
    return i < 0 ? STAGES.length - 1 : i;
  };
  window.noteEditor = (id, title) => {
    sheet(
      title,
      `<form id="note-form"><label>现场记录<textarea name="note" rows="6" maxlength="12000" placeholder="记下尺寸、商家、待确认的问题……">${escapeText(db.notes[id])}</textarea></label><button class="primary wide">保存记录</button></form>`,
    );
    el('note-form').onsubmit = async (e) => {
      e.preventDefault();
      const value = e.target.note.value.trim();
      if (
        await commit((d) => {
          if (value) d.notes[id] = value;
          else delete d.notes[id];
        })
      ) {
        shut();
        render();
        tell('记录已保存');
      }
    };
  };
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
})();
