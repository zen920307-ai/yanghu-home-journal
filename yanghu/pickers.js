(function () {
  const installed = new WeakMap();
  let openPicker = null;
  function caption(s) {
    if (s.id === 'tour-room' || s.id === 'room-select') return '切换空间';
    if (s.id === 'budget-filter') return '筛选预算项目';
    return (
      { project: '选择装修项目', kind: '选择记录方式', room: '选择归属空间' }[s.name] ||
      s.getAttribute('aria-label') ||
      '选择选项'
    );
  }
  function sync(s) {
    const b = installed.get(s);
    if (!b) return;
    const value = s.selectedOptions[0]?.textContent || '请选择';
    b.querySelector('span').textContent = value;
    b.setAttribute('aria-label', caption(s) + '，当前' + value);
    b.disabled = s.disabled;
  }
  function close() {
    if (openPicker?.open) openPicker.close();
  }
  function show(s, trigger) {
    if (openPicker?.open) close();
    const d = document.createElement('dialog');
    d.id = 'choice-panel';
    d.className = 'choice-panel';
    d.setAttribute('aria-labelledby', 'choice-title');
    openPicker = d;
    const host = document.fullscreenElement || document.body;
    host.append(d);
    const opts = Array.from(s.options),
      roomMode = ['tour-room', 'room-select'].includes(s.id),
      long = opts.length > 20;
    d.innerHTML = `<div class="choice-inner"><div class="sheet-head"><div><span class="en">${roomMode ? 'ROOM DIRECTORY' : 'SELECTION'}</span><h2 id="choice-title">${caption(s)}</h2></div><button type="button" class="icon-btn choice-close" aria-label="关闭选择">${ic('close', 18)}</button></div>${long ? `<div class="choice-search"><label class="search-box">${ic('search', 17)}<input type="search" placeholder="按名称或分类搜索" aria-label="搜索选项"></label></div>` : ''}<div class="choice-choices" role="listbox" aria-label="${caption(s)}"></div></div>`;
    const list = d.querySelector('[role=listbox]');
    function renderChoices(q = '') {
      const query = q.toLowerCase().trim();
      let group = null,
        out = '';
      for (const [index, o] of opts.entries()) {
        const groupName = o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement.label : '';
        if (!(o.textContent + ' ' + groupName).toLowerCase().includes(query)) continue;
        if (groupName && group !== groupName) {
          out += `<div class="choice-group" role="presentation">${escapeText(groupName)}</div>`;
          group = groupName;
        }
        const sel = o.value === s.value;
        out += `<button type="button" class="choice-option ${sel ? 'selected' : ''}" role="option" aria-selected="${sel}" data-index="${index}" ${o.disabled ? 'disabled' : ''}>${roomMode ? `<span class="choice-room-icon">${window.PANO_TILESET?.[o.value] ? '<img src="' + assetURL('thumb-' + o.value + '.webp') + '" loading="lazy" decoding="async" alt="">' : ic('floor', 18)}</span>` : ''}<span>${escapeText(o.textContent)}</span><i>${sel ? ic('check', 17) : ''}</i></button>`;
      }
      list.classList.toggle('room-choices', roomMode);
      list.innerHTML = out || '<p class="empty">没有匹配的选项</p>';
    }
    renderChoices();
    function pick(index) {
      const o = opts[index];
      if (!o || o.disabled) return;
      s.value = o.value;
      sync(s);
      d.close();
      s.dispatchEvent(new Event('input', { bubbles: true }));
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }
    list.onclick = (e) => {
      const b = e.target.closest('[data-index]');
      if (b) pick(+b.dataset.index);
    };
    d.querySelector('.choice-close').onclick = close;
    const query = d.querySelector('input');
    if (query) query.oninput = (e) => renderChoices(e.target.value);
    d.onclose = () => {
      trigger.setAttribute('aria-expanded', 'false');
      d.remove();
      if (openPicker === d) openPicker = null;
      trigger.focus({ preventScroll: true });
    };
    d.addEventListener('click', (e) => {
      if (e.target === d) {
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          close();
      }
    });
    d.onkeydown = (e) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || e.target === query) return;
      const ls = Array.from(list.querySelectorAll('button'));
      if (!ls.length) return;
      const index = ls.indexOf(document.activeElement),
        next =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? ls.length - 1
              : (index + (e.key === 'ArrowDown' ? 1 : -1) + ls.length) % ls.length;
      e.preventDefault();
      ls[next].focus();
    };
    trigger.setAttribute('aria-expanded', 'true');
    d.showModal();
    d.querySelector('.choice-close').focus({ preventScroll: true });
    if (!roomMode && s.selectedIndex > 5)
      list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }
  function upgrade(s) {
    if (installed.has(s)) {
      sync(s);
      return;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'picker-trigger';
    if (s.id === 'budget-filter') b.classList.add('filter-trigger');
    b.setAttribute('aria-haspopup', 'listbox');
    b.setAttribute('aria-expanded', 'false');
    b.innerHTML = `<span></span>${ic('down', 16)}`;
    installed.set(s, b);
    s.classList.add('native-data-select');
    s.tabIndex = -1;
    s.setAttribute('aria-hidden', 'true');
    s.insertAdjacentElement('afterend', b);
    b.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      show(s, b);
    };
    s.addEventListener('change', () => sync(s));
    sync(s);
  }
  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'SELECT') upgrade(node);
    else node.querySelectorAll?.('select').forEach(upgrade);
  }
  window.enhanceChoices = () => scan(document.body);
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.target.nodeName === 'SELECT') sync(r.target);
      for (const n of r.addedNodes) scan(n);
    }
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
})();
