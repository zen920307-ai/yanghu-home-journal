(function () {
  let expanded = -1,
    search = '',
    filter = 'all';
  const money = (n) => Math.round(Number(n) * 100) / 100;
  const sum = (vs) => money(vs.reduce((a, b) => a + b, 0));
  const weights = (id) => Object.entries(ROOM_WEIGHTS[id]);
  window.roomShare = (id, room) => {
    const entries = weights(id);
    return (ROOM_WEIGHTS[id][room] || 0) / entries.reduce((s, [, w]) => s + w, 0);
  };
  window.allocCents = (value, id, room) => {
    const entries = weights(id),
      den = entries.reduce((s, [, w]) => s + w, 0),
      c = Math.round(Math.abs(value) * 100);
    let cuts = entries.map(([r, w]) => ({ r, n: Math.floor((c * w) / den), rem: (c * w) % den }));
    let left = c - cuts.reduce((n, a) => n + a.n, 0);
    cuts.sort((a, b) => b.rem - a.rem || a.r.localeCompare(b.r));
    for (let i = 0; i < left; i++) cuts[i].n++;
    return (cuts.find((q) => q.r === room)?.n || 0) * Math.sign(value);
  };
  const paidPart = (e, r) =>
    e.room ? (e.room === r ? Math.round(e.amount * 100) : 0) : allocCents(e.amount, e.item, r);
  window.roomPaid = (r, id) =>
    db.entries.filter((e) => !id || e.item === id).reduce((n, e) => n + paidPart(e, r), 0) / 100;
  const roomName = (r) => ROOMS.find((x) => x.id === r)?.name || '';
  const itemPaid = (i) => entrySum(i.id);
  function groupRows() {
    const q = search.trim().toLowerCase();
    let found = 0;
    const html = BUDGET_GROUPS.map((g, gi) => {
      const arr = g.items.filter(
        (i) =>
          (!q || (i.name + g.name + i.basis).toLowerCase().includes(q)) &&
          (filter === 'all' ||
            (filter === 'spent'
              ? db.entries.some((e) => e.item === i.id)
              : itemPaid(i) > planOf(i.id))),
      );
      if (!arr.length) return '';
      found += arr.length;
      let open = expanded === gi || !!q || filter !== 'all';
      const paid = sum(g.items.map(itemPaid)),
        plan = sum(g.items.map((i) => planOf(i.id)));
      return `<article class="ledger-group"><button class="group-head" data-group="${gi}" aria-expanded="${open}"><span class="group-glyph">${ic(['note', 'space', 'floor', 'home', 'steps', 'pano', 'budget'][gi % 7], 18)}</span><div><b>${g.name}</b><small>${g.items.length} 项 · 已付 ${yuan(paid)}</small></div><div class="group-plan">${yuan(plan)}<small>计划额</small></div>${ic('down', 16)}</button>${open ? `<div class="item-list">${arr.map((i) => `<button class="budget-item" data-item="${i.id}"><div><b>${i.name}</b><small>参考 ${yuan(i.low)} – ${yuan(i.high)}</small></div><span>${yuan(planOf(i.id))}<small class="${itemPaid(i) > planOf(i.id) ? 'over' : ''}">已付 ${yuan(itemPaid(i))}</small></span>${ic('chev', 14)}</button>`).join('')}</div>` : ''}</article>`;
    }).join('');
    return found ? html : '<div class="empty">没有符合条件的项目。试试其他关键词或筛选条件。</div>';
  }
  window.budgetView = () => {
    const actual = entrySum(),
      allocated = sum(items.map((i) => planOf(i.id)));
    return (
      sectionHead('BUDGET LEDGER', '预算账本', `${BUDGET_GROUPS.length} 类 · ${items.length} 项`) +
      `<article class="budget-banner"><div><small>全屋预算上限</small><div class="budget-big">${yuan(db.cap)} <button class="icon-btn" data-ledger="cap" aria-label="修改总预算">${ic('edit', 16)}</button></div></div><div class="sumstats"><div><small>累计实付</small><b>${yuan(actual)}</b></div><div><small>${db.cap - actual >= 0 ? '剩余额度' : '超出额度'}</small><b>${yuan(Math.abs(db.cap - actual))}</b></div></div><button class="primary" data-act="record">${ic('plus', 17)} 记一笔</button></article><div class="budget-reconcile"><span>分项计划合计 <b>${yuan(allocated)}</b>${allocated !== db.cap ? ` · ${allocated < db.cap ? '待分配' : '超出上限'} ${yuan(Math.abs(db.cap - allocated))}` : ''}</span><button class="text-btn" data-ledger="basis">估算口径</button></div><div class="budget-tools"><label class="search-box">${ic('search', 18)}<input id="budget-search" value="${escapeText(search)}" placeholder="搜索项目，如柔光砖、投影机" type="search"></label><select id="budget-filter" aria-label="项目筛选">${options(
        [
          ['all', '全部项目'],
          ['spent', '已有付款'],
          ['over', '已超分项预算'],
        ],
        filter,
      )}</select></div><div id="group-list">${groupRows()}</div>`
    );
  };
  window.jumpBudget = (index) => {
    expanded = index;
    search = '';
    filter = 'all';
    go('budget');
    requestAnimationFrame(() =>
      document.querySelector('[data-group="' + index + '"]')?.scrollIntoView({ block: 'center' }),
    );
  };
  window.bindBudget = () => {
    el('budget-search').oninput = (e) => {
      search = e.target.value;
      el('group-list').innerHTML = groupRows();
    };
    el('budget-filter').onchange = (e) => {
      filter = e.target.value;
      el('group-list').innerHTML = groupRows();
    };
  };
  function changeCap() {
    sheet(
      '调整全屋预算',
      `<form id="cap-form"><label>总预算（元）<input name="amt" type="number" inputmode="decimal" min="0.01" max="999999999" step=".01" required value="${db.cap}"></label><p class="fine">各分项计划可在项目明细中单独修改。</p><button class="primary wide">保存总预算</button></form>`,
    );
    el('cap-form').onsubmit = async (e) => {
      e.preventDefault();
      if (await commit((d) => (d.cap = money(e.target.amt.value)))) {
        shut();
        render();
        tell('总预算已更新');
      }
    };
  }
  function basis() {
    sheet(
      '预算估算口径',
      `<p>乾道湘江湾 232㎡，全屋 50 万控制预算。按图示干区约 190㎡ 连续铺柔光砖，含三卫、江景窗暂列金、家具电器和机动金。双机位电脑按自带。参考区间为方案估算，待复尺询价。共用项目按涉及房间的图示面积分摊。</p>`,
    );
  }
  function entriesForItem(id) {
    const arr = db.entries.filter((e) => e.item === id).sort((a, b) => b.date.localeCompare(a.date));
    return arr.length
      ? arr
          .map(
            (e) =>
              `<div class="entry-row"><div><b>${escapeText(e.note || (e.amount < 0 ? '退款' : '付款'))}</b><small>${escapeText(e.date)} · ${e.room ? roomName(e.room) : '按项目分摊'}</small></div><strong>${yuan(e.amount)}</strong><button class="icon-btn" aria-label="修改此笔记录" data-entry="${escapeText(e.id)}">${ic('edit', 16)}</button></div>`,
          )
          .join('')
      : '<p class="empty compact">首次付款后，这里会按日期列出每一笔记录。</p>';
  }
  window.itemDetail = (id) => {
    const i = itemMap[id];
    sheet(
      i.name,
      `<div class="detail-kicker">${BUDGET_GROUPS[i.group].name}</div><div class="sheet-amounts"><div><small>计划预算</small><b>${yuan(planOf(id))}</b></div><div><small>累计实付</small><b>${yuan(entrySum(id))}</b></div></div><p class="range">整项参考 ${yuan(i.low)} – ${yuan(i.high)}</p><p>${i.basis}</p><div class="sheet-actions"><button class="primary" data-additem="${id}">${ic('plus', 16)} 新增付款</button><button class="secondary" data-changeplan="${id}">调整分项计划</button></div><div class="section-heading sm"><h3>付款明细</h3><span>${db.entries.filter((e) => e.item === id).length} 笔</span></div>${entriesForItem(id)}`,
    );
  };
  function changePlan(id) {
    sheet(
      '调整分项计划',
      `<form id="plan-form"><p>${itemMap[id].name}</p><label>计划金额（元）<input name="amt" type="number" inputmode="decimal" min="0" max="999999999" step=".01" required value="${planOf(id)}"></label><button class="primary wide">保存分项计划</button></form>`,
    );
    el('plan-form').onsubmit = async (e) => {
      e.preventDefault();
      if (await commit((d) => (d.plans[id] = money(e.target.amt.value)))) {
        render();
        itemDetail(id);
        tell('计划已更新');
      }
    };
  }
  window.expenseForm = (itemId = items[0].id, existing = null, preRoom = '') => {
    const old = existing ? db.entries.find((e) => e.id === existing) : null;
    if (old) itemId = old.item;
    const chooser = BUDGET_GROUPS.map(
      (g) =>
        `<optgroup label="${g.name}">${options(
          g.items.map((i) => [i.id, i.name]),
          itemId,
        )}</optgroup>`,
    ).join('');
    sheet(
      old ? '编辑付款记录' : '记一笔',
      `<form id="entry-form"><label>装修项目<select name="project">${chooser}</select></label><div class="form-line"><label>记录方式<select name="kind">${options([['pay', '追加付款'], ['refund', '记录退款'], ...(!old ? [['total', '填写累计实付']] : [])], old?.amount < 0 ? 'refund' : 'pay')}</select></label><label>日期<input name="date" type="date" required value="${old?.date || day()}"></label></div><label id="amount-label"><span>本次金额（元）</span><input name="amt" type="number" min=".01" max="999999999" step=".01" inputmode="decimal" placeholder="0.00" required value="${old ? Math.abs(old.amount) : ''}"></label><p class="fine" id="live-math"></p><label>归属空间<select name="room"></select></label><label>备注<input name="note" maxlength="240" placeholder="例如：首购、补购、尾款或商家名称" value="${escapeText(old?.note || '')}"></label><button class="primary wide">保存记录</button>${old ? '<button id="delete-entry" type="button" class="danger-btn">删除这笔记录</button>' : ''}</form>`,
    );
    const form = el('entry-form'),
      roomSelect = form.elements.room;
    function setSpaces(chosen) {
      const ids = Object.keys(ROOM_WEIGHTS[form.project.value]);
      roomSelect.innerHTML = options(
        [
          ['', ids.length === 1 ? '按项目归入' + roomName(ids[0]) : '按项目默认比例分摊'],
          ...ids.map((r) => [r, roomName(r)]),
        ],
        chosen,
      );
    }
    function math() {
      const id = form.project.value,
        current = entrySum(id) - (old && old.item === id ? old.amount : 0),
        mode = form.kind.value,
        n = money(form.amt.value || 0);
      el('amount-label').firstElementChild.textContent =
        mode === 'total' ? '该项目累计实付（元）' : '本次金额（元）';
      form.amt.min = mode === 'total' ? '0' : '.01';
      const result = mode === 'total' ? n : current + (mode === 'refund' ? -n : n);
      el('live-math').textContent =
        `目前累计 ${yuan(current)}，${mode === 'total' ? '将添加差额记录 ' + yuan(n - current) : '本次保存后 ' + yuan(money(result))}。`;
    }
    setSpaces(old?.room || preRoom);
    math();
    form.project.onchange = () => {
      setSpaces('');
      math();
    };
    form.kind.onchange = math;
    form.amt.oninput = math;
    form.onsubmit = async (e) => {
      e.preventDefault();
      const id = form.project.value,
        kind = form.kind.value,
        amount = money(form.amt.value),
        note = form.note.value.trim(),
        date = form.date.value,
        r = roomSelect.value;
      if (kind === 'total' && amount === entrySum(id)) {
        tell('累计金额相同，无需添加记录。');
        return;
      }
      if (form.dataset.saving === '1') return;
      form.dataset.saving = '1';
      const saveButton = form.querySelector('button.primary');
      saveButton.disabled = true;
      const entryId = old?.id || makeId();
      if (
        await commit((d) => {
          let delta = amount;
          if (kind === 'refund') delta = -amount;
          if (kind === 'total')
            delta = money(
              amount - d.entries.filter((x) => x.item === id).reduce((s, x) => s + x.amount, 0),
            );
          if (!delta) return;
          const rec = {
            id: entryId,
            item: id,
            amount: delta,
            date,
            note: note || (kind === 'total' ? '累计金额调整' : kind === 'refund' ? '退款' : '付款'),
            room: r,
          };
          if (old) {
            const ix = d.entries.findIndex((x) => x.id === old.id);
            if (ix < 0) throw Error();
            d.entries[ix] = rec;
          } else d.entries.push(rec);
        })
      ) {
        shut();
        render();
        tell('已保存 · ' + itemMap[id].name);
      } else {
        form.dataset.saving = '';
        saveButton.disabled = false;
      }
    };
    if (old)
      el('delete-entry').onclick = () => {
        sheet(
          '删除这笔记录？',
          `<p>${itemMap[old.item].name} · ${old.date} · ${yuan(old.amount)}</p><div class="sheet-actions"><button class="secondary" id="keep-entry">保留记录</button><button class="primary" id="remove-entry">确认删除</button></div>`,
        );
        el('keep-entry').onclick = () => expenseForm(old.item, old.id);
        el('remove-entry').onclick = async () => {
          if (await commit((d) => (d.entries = d.entries.filter((x) => x.id !== old.id)))) {
            render();
            itemDetail(old.item);
            tell('记录已删除');
          }
        };
      };
  };
  window.roomLedger = (r) => {
    const relevant = items.filter((i) => roomShare(i.id, r) > 0),
      planned = sum(relevant.map((i) => allocCents(planOf(i.id), i.id, r) / 100));
    sheet(
      roomName(r) + ' · 房间账本',
      `<div class="sheet-amounts"><div><small>房间计划</small><b>${yuan(planned)}</b></div><div><small>房间已付</small><b>${yuan(roomPaid(r))}</b></div></div><p class="fine">整屋共用项目按预计用量分摊，指定房间的付款记入该房间。下列区间均为本房间份额。</p><button class="primary small" data-tour="${r}">${ic('pano', 16)} 查看${roomName(r)}全景</button>${BUDGET_GROUPS.map(
        (g, gi) => {
          const subset = relevant.filter((i) => i.group === gi);
          return subset.length
            ? `<div class="room-category"><h3>${g.name}</h3>${subset
                .map(
                  (i) =>
                    `<details class="room-budget-row"><summary><div><b>${i.name}</b><small>${roomShare(i.id, r) === 1 ? '本房间专属' : '共用分摊 ' + Number((roomShare(i.id, r) * 100).toFixed(2)) + '%'} · 已付 ${yuan(roomPaid(r, i.id))}</small></div><strong>${yuan(allocCents(planOf(i.id), i.id, r) / 100)}</strong>${ic('down', 15)}</summary><div class="room-budget-more">本房间参考 ${yuan(allocCents(i.low, i.id, r) / 100)} – ${yuan(allocCents(i.high, i.id, r) / 100)}<p>${i.basis}</p>${db.entries
                      .filter((e) => e.item === i.id && paidPart(e, r) !== 0)
                      .map(
                        (e) =>
                          `<p>${escapeText(e.date)} · ${escapeText(e.note)} · ${yuan(paidPart(e, r) / 100)}</p>`,
                      )
                      .join(
                        '',
                      )}<button class="secondary" data-roomadd="${i.id}" data-forroom="${r}">为${roomName(r)}记一笔</button></div></details>`,
                )
                .join('')}</div>`
            : '';
        },
      ).join('')}`,
    );
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset;
    if (a.group !== undefined) {
      expanded = expanded === +a.group ? -1 : +a.group;
      el('group-list').innerHTML = groupRows();
    }
    if (a.item) itemDetail(a.item);
    if (a.changeplan) changePlan(a.changeplan);
    if (a.additem) expenseForm(a.additem);
    if (a.entry) expenseForm(null, a.entry);
    if (a.roomadd) expenseForm(a.roomadd, null, a.forroom);
    if (a.ledger === 'cap') changeCap();
    if (a.ledger === 'basis') basis();
  });
})();
