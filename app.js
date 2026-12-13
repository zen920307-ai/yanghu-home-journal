window.showHDPlan = (mode, room) => {
  const controls = [
    ['all', '全户'],
    ['west', '主卧'],
    ['center', '餐厨'],
    ['east', '客厅'],
  ];
  const views = { west: '190 786 423 413', center: '399 377 775 473', east: '561 789 620 430' };
  sheet(
    mode === 'source' ? '户型原图' : '高清平面图',
    '<div class="hd-controls segments">' +
      controls
        .map(
          ([id, name]) =>
            '<button data-region="' +
            id +
            '" class="' +
            (id === 'all' ? 'on' : '') +
            '">' +
            name +
            '</button>',
        )
        .join('') +
      '</div><div class="sheet-plan">' +
      floorPlan(room, mode, true) +
      '</div><p class="fine">选择区域可查看墙线和门窗细节，点击房间可查看该房间的全部价格。</p>',
  );
  const svg = document.querySelector('.sheet-plan svg'),
    full = svg.getAttribute('viewBox');
  document.querySelector('.hd-controls').onclick = (e) => {
    const b = e.target.closest('[data-region]');
    if (!b) return;
    svg.setAttribute('viewBox', views[b.dataset.region] || full);
    document.querySelectorAll('.hd-controls button').forEach((n) => n.classList.toggle('on', n === b));
  };
};

(function () {
  const nav = [
    ['home', '总览', '居所总览'],
    ['steps', '流程', '装修流程'],
    ['budget', '预算', '预算账本'],
    ['space', '户型', '户型设计'],
  ];
  let page = 'home',
    openStage = nextStage(),
    planMode = 'design';
  window.currentRoom = 'living';
  const go = (get) => {
    const v = nav.some((n) => n[0] === get) ? get : 'home';
    if (location.hash.slice(1) !== v) location.hash = v;
    else {
      page = v;
      render();
      window.scrollTo(0, 0);
    }
  };
  window.go = go;
  function navigation() {
    const n = (compact) =>
      nav
        .map(
          ([k, short, label]) =>
            `<button data-page="${k}" class="nav-link ${page === k ? 'active' : ''}" ${page === k ? 'aria-current="page"' : ''}>${ic(k, compact ? 21 : 17)}<span>${compact ? short : label}</span></button>`,
        )
        .join('');
    el('top').innerHTML =
      `<div class="mast"><button class="wordmark" data-page="home" aria-label="居所手记首页"><span class="mark">${ic('brand', 29)}</span><span><b>居所手记</b><small>RESIDENCE JOURNAL</small></span></button><nav class="desktop-nav" aria-label="主导航">${n(false)}</nav><button class="archive" data-act="backup">${ic('backup', 18)}<span>记录备份</span></button></div>`;
    el('bottom').innerHTML = n(true);
  }
  function head(eng, title, meta = '') {
    return `<div class="pagehead"><div><div class="en">${eng}</div><h1>${title}</h1></div>${meta ? `<span class="head-meta">${meta}</span>` : ''}</div>`;
  }
  function bar(value) {
    return `<div class="bar"><i style="width:${Math.max(0, Math.min(100, value))}%"></i></div>`;
  }
  window.progressBar = bar;
  window.sectionHead = head;
  function dashboard() {
    const paid = entrySum(),
      done = doneCount(),
      next = nextStage(),
      stage = STAGES[next],
      task = stage.tasks.find((t) => !db.tasks[t.id]),
      pct = Math.round((100 * done) / stageCount);
    return `<section class="hero" style="background-image:url('${assetURL('living-cover.webp')}')"><div class="hero-shade"></div><div class="hero-copy"><div class="hero-kicker"><i></i> XIANGJIANG BAY</div><h1>乾道湘江湾</h1><div class="hero-meta">Lucien 和拯的家 <i></i> 232 m²</div></div><div class="hero-foot"><button class="glass" data-photo>看完整设计图</button><button class="glass" data-tour="living">${ic('pano', 19)} 客厅全景 <b>360°</b></button></div></section>
<div class="bay-tools"><button class="primary" data-page="budget">预算表 · ${yuan(db.cap)}</button><button class="secondary" data-model>旋转 3D 户型</button></div><div class="quick">${BUDGET_GROUPS.slice(
      0,
      3,
    )
      .map(
        (g, i) =>
          `<button data-quick="${i}">${g.name}<b>${yuan(g.items.reduce((n, it) => n + planOf(it.id), 0))}</b></button>`,
      )
      .join(
        '',
      )}</div><div class="section-heading"><h2>装修总览</h2><span class="en">PROJECT OVERVIEW</span></div>
<div class="dash-grid"><article class="panel next-panel"><div class="panel-title"><span class="tile-icon">${ic('steps')}</span><h3>装修进度</h3><button class="link-btn" data-page="steps">全部流程 ${ic('chev', 14)}</button></div><div class="stage-line"><h2>${task ? stage.name : '已完成入住清单'}</h2><div class="stage-count">${pct}<small>%</small></div></div>${bar(pct)}<div class="pair micro"><span>已完成 ${done} / ${stageCount} 项</span><span>共 ${STAGES.length} 个阶段</span></div><div class="next-task"><span class="task-symbol">${ic(task ? 'note' : 'check', 18)}</span><div><small>${task ? '下一件事' : '流程已完成'}</small><b>${task ? task.title : '随时回看验收与保修记录'}</b></div><button class="icon-btn" data-page="steps" aria-label="查看当前任务">${ic('chev', 16)}</button></div></article>
<article class="panel balance"><div class="panel-title"><span class="tile-icon">${ic('budget')}</span><h3>全屋预算</h3><button class="link-btn" data-page="budget">查看账本 ${ic('chev', 14)}</button></div><div class="balance-amount">${yuan(db.cap)}</div><div class="pair micro"><span>已支出 <strong>${yuan(paid)}</strong></span><span>${db.cap - paid >= 0 ? '可用' : '超出'} <strong>${yuan(Math.abs(db.cap - paid))}</strong></span></div>${bar((paid / db.cap) * 100)}<button class="record-btn" data-act="record">${ic('plus', 16)} 记一笔支出</button></article></div>
<div class="section-heading"><h2>空间档案</h2><span class="en">SPATIAL ARCHIVE</span></div><div class="archive-grid"><button class="room-cover" data-page="space"><div class="mini-plan">${floorPlan('living', 'design', false)}</div><div><h3>全屋户型</h3><small>${ROOMS.length} 个空间 · 点击查看分项预算</small></div>${ic('chev', 18)}</button><button class="room-cover" data-tour="master"><img src="${assetURL('master-cover.webp')}" alt="奶白主卧与床头灯带"><div><h3>主卧全景</h3><small>床头整板 · 隐藏灯带</small></div>${ic('pano', 22)}</button></div>`;
  }
  function steps() {
    const total = doneCount();
    return (
      head('RENOVATION GUIDE', '装修流程', `${total} / ${stageCount} 项已完成`) +
      `<section class="intro-band"><div><b>${total === stageCount ? '全部任务已完成' : '当前阶段 · ' + STAGES[nextStage()].name}</b><p>${STAGES[nextStage()].summary}</p></div><span class="large-num">${Math.round((total / stageCount) * 100)}<small>%</small></span></section><div class="stage-list">${STAGES.map(
        (s, i) => {
          const count = s.tasks.filter((t) => db.tasks[t.id]).length;
          return `<article class="stage ${openStage === i ? 'expanded' : ''}"><button class="stage-head" data-stage="${i}" aria-expanded="${openStage === i}"><span class="stage-marker ${count === s.tasks.length ? 'finished' : ''}">${count === s.tasks.length ? ic('check', 16) : String(i + 1).padStart(2, '0')}</span><b>${s.name}</b><small>${count} / ${s.tasks.length}</small>${ic('down', 16)}</button>${openStage === i ? `<div class="stage-body"><p class="stage-summary">${s.summary}</p>${s.tasks.map((t) => `<div class="task-row"><button class="check ${db.tasks[t.id] ? 'done' : ''}" data-task="${t.id}" aria-pressed="${!!db.tasks[t.id]}" aria-label="${db.tasks[t.id] ? '取消完成' : '完成'}${t.title}">${db.tasks[t.id] ? ic('check', 16) : ''}</button><div class="task-copy"><b>${t.title}</b><p>${t.detail}</p>${db.notes[t.id] ? `<blockquote>${escapeText(db.notes[t.id])}</blockquote>` : ''}<button class="text-btn" data-note="${t.id}">${ic('edit', 14)}${db.notes[t.id] ? '编辑记录' : '写现场记录'}</button></div></div>`).join('')}</div>` : ''}</article>`;
        },
      ).join('')}</div>`
    );
  }
  function roomDetails() {
    const r = ROOMS.find((x) => x.id === currentRoom),
      rows = items.filter((x) => roomShare(x.id, r.id) > 0),
      sum = (fn) => rows.reduce((n, i) => n + allocCents(fn(i), i.id, r.id), 0) / 100;
    return `<div class="room-head"><div><span class="en">ROOM DOSSIER</span><h2>${r.name}</h2></div></div><button class="room-photo" data-tour="${r.id}" aria-label="查看${r.name}全景">${window.PANO_TILESET?.[r.id] ? `<img src="${assetURL('photo-' + r.id + '.webp')}" alt="${r.name}室内设计图" loading="lazy">` : ''}<span>${ic('pano', 17)} 360° 全景</span></button><h3 class="room-theme">${r.theme}</h3><p>${r.desc}</p><div class="spec"><b>材料</b><span>${r.material}</span><b>照明</b><span>${r.lighting}</span><b>复尺</b><span>${r.verify}</span></div><div class="room-cost"><span>房间计划预算<strong>${yuan(sum((i) => planOf(i.id)))}</strong></span><span>已支出<strong>${yuan(roomPaid(r.id))}</strong></span></div><button class="record-btn" data-roomcost="${r.id}">${ic('budget', 16)} 查看 ${rows.length} 项预算与付款</button><button class="text-btn" data-note="${r.id}">${ic('edit', 14)} ${db.notes[r.id] ? '编辑空间笔记' : '写空间笔记'}</button>${db.notes[r.id] ? `<blockquote>${escapeText(db.notes[r.id])}</blockquote>` : ''}`;
  }
  function space() {
    return (
      head('SPATIAL DESIGN', '户型设计', '乾道湘江湾 · 232 m²') +
      `<div class="space-grid"><article class="panel plan-panel"><div class="plan-top"><h3><button data-model class="text-btn">旋转 3D</button></h3><div class="segments">${[
        ['design', '高清重绘'],
        ['source', '原图对照'],
      ]
        .map(
          ([v, n]) =>
            `<button data-planmode="${v}" class="${v === planMode ? 'on' : ''}">${n}</button>`,
        )
        .join(
          '',
        )}</div></div><div class="drawing" id="drawing">${floorPlan(currentRoom, planMode, true)}</div><div class="plan-caption"><span>${ic('pin', 15)} 点房间看方案与预算</span><button class="text-btn" data-act="largeplan">${ic('frame', 15)} 高清查看</button></div><label class="select-line">选择空间<select id="room-select">${options(
        ROOMS.map((r) => [r.id, r.name]),
        currentRoom,
      )}</select></label><p class="fine">图左实墙设电视，图右、下两侧面江。全景为氛围示意，空间定位以平面和 3D 为准。拆改与外窗需复核结构图和物业条件。</p></article><article class="panel room-panel" id="room-details">${roomDetails()}</article></div>
<a class="text-btn" href="bay.svg" target="_blank">查看带尺寸的完整平面图</a>`
    );
  }
  function setRoom(id, scroll = true) {
    window.currentRoom = id;
    render();
    if (scroll && matchMedia('(max-width:760px)').matches)
      el('room-details')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function backup() {
    sheet(
      '记录备份',
      `<p class="sheet-intro"><a href="yanghu/index.html#budget">打开洋湖央玺旧账本</a> · 湘江湾记录保存在当前浏览器。换手机或换浏览器时，先导出备份，再在新设备导入。</p><div class="summary-rows"><div><span>已完成任务</span><b>${doneCount()} 项</b></div><div><span>付款与退款</span><b>${db.entries.length} 笔</b></div><div><span>现场与空间笔记</span><b>${Object.keys(db.notes).length} 条</b></div></div><div class="button-stack"><button class="primary" id="export-json">导出完整备份</button><button class="secondary" id="import-json">从备份恢复</button></div>`,
    );
    el('export-json').onclick = () =>
      download(
        '乾道湘江湾装修手记-' + day() + '.json',
        JSON.stringify({ project: 'xiangjiang-232', data: db }, null, 2),
        'application/json',
      );
    el('import-json').onclick = () => el('restore-file').click();
  }
  el('restore-file').onchange = async (e) => {
    let f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const v = JSON.parse(await f.text());
      if (v.project !== 'xiangjiang-232' || !validData(v.data)) throw Error();
      sheet(
        '恢复这份备份？',
        `<p>备份含 ${v.data.entries.length} 笔付款记录和 ${Object.keys(v.data.notes).length} 条笔记。恢复将覆盖当前浏览器的装修记录。</p><div class="button-stack"><button class="primary" id="restore-confirm">确认恢复</button><button class="secondary" id="restore-cancel">保留当前记录</button></div>`,
      );
      el('restore-cancel').onclick = shut;
      el('restore-confirm').onclick = async () => {
        try {
          await withLedgerLock(() => localStorage.setItem(STORE_KEY, JSON.stringify(v.data)));
          window.db = v.data;
          shut();
          render();
          tell('备份已恢复');
        } catch {
          tell('存储空间不足，未能恢复');
        }
      };
    } catch {
      tell('文件格式不匹配，请选择本项目导出的完整备份。');
    }
  };
  window.render = () => {
    navigation();
    el('main').innerHTML =
      page === 'home'
        ? dashboard()
        : page === 'steps'
          ? steps()
          : page === 'budget'
            ? budgetView()
            : space();
    if (page === 'budget') bindBudget();
    if (page === 'space') el('room-select').onchange = (e) => setRoom(e.target.value, false);
  };
  function route() {
    page = nav.some((n) => n[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'home';
    if (page === 'steps') openStage = nextStage();
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', (e) => {
    if (e.key === STORE_KEY && e.newValue) {
      try {
        const d = JSON.parse(e.newValue);
        if (validData(d)) {
          window.db = d;
          render();
        }
      } catch {}
    }
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button,[data-room]');
    if (!b) return;
    const a = b.dataset;
    if (a.page) go(a.page);
    if (a.stage !== undefined) {
      openStage = openStage === +a.stage ? -1 : +a.stage;
      render();
    }
    if (a.task && (await commit((d) => (d.tasks[a.task] = !d.tasks[a.task])))) render();
    if (a.note) {
      const r = ROOMS.find((x) => x.id === a.note),
        t = STAGES.flatMap((s) => s.tasks).find((t) => t.id === a.note);
      noteEditor(a.note, r ? r.name + ' · 空间笔记' : t.title);
    }
    if (a.room) {
      if (el('sheet').open) shut();
      setRoom(a.room, false);
      roomLedger(a.room);
    }
    if (a.planmode) {
      planMode = a.planmode;
      render();
    }
    if (a.tour) openTour(a.tour);
    if (a.roomcost) roomLedger(a.roomcost);
    if (a.act === 'record') expenseForm();
    if (a.act === 'backup') backup();
    if (a.act === 'largeplan') showHDPlan(planMode, currentRoom);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('.hit-zone') && ['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });
  route();
  const direct = new URL(location.href).searchParams.get('tour');
  if (direct && ROOMS.some((r) => r.id === direct)) {
    window.currentRoom = direct;
    requestAnimationFrame(() => openTour(direct));
  }
})();
