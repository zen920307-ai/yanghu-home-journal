(function () {
  const roomViews = {
    living: [
      ['折线沙发与短花槽', 2.06],
      ['投影与壁炉', -2.15],
      ['圆桌与岛台', 0.68],
    ],
    dining: [
      ['圆桌与岛台', 1.03, -0.18],
      ['餐边柜', 1.36],
    ],
    study: [
      ['双工位与客厅', -2.25, -0.18],
      ['主卧侧定制柜', 2.9],
    ],
    child: [
      ['床头与衣柜', 0.68],
      ['书桌与收纳', 1.66, -0.48],
    ],
    master: [
      ['床头与吊灯', 2.3],
      ['梳妆台', -2.9, -0.34],
    ],
    parents: [
      ['床边起居', -2.33, -0.15],
      ['套卫入口', -1.08],
    ],
    ensuite: [
      ['独立淋浴区', -0.91, -0.13],
      ['干区与入口', 1.49],
    ],
    lobby: [
      ['背墙整排柜', 0.48, -0.19],
      ['电梯门', -0.76],
    ],
  };
  window.openTour = (id) => {
    if (!window.PANO_TILESET?.[id]) {
      const r = ROOMS.find((v) => v.id === id);
      const ready = ROOMS.filter((v) => PANO_TILESET[v.id]);
      sheet(
        r.name + ' · 高清全景',
        '<p>这个空间的高清设计成片正在生成。</p>' +
          ready
            .map(
              (v) => '<button class="secondary" data-tour="' + v.id + '">' + v.name + '全景</button>',
            )
            .join(' '),
      );
      return;
    }

    if (el('sheet').open) shut();
    const tour = el('tour'),
      prior = document.activeElement;
    if (!tour.hidden) return;
    tour.hidden = false;
    tour.innerHTML = `<canvas id="sphere" tabindex="0" aria-label="360 度全景，单指拖动或使用方向键环顾"></canvas><div class="tour-header"><div><div class="en">PANORAMIC VIEW</div><h2 id="tour-name"></h2></div><button class="icon-btn" id="tour-close" aria-label="退出全景">${ic('close')}</button></div><div class="tour-looks" id="tour-looks"></div><div class="tour-status" id="tour-status"></div><div class="tour-foot"><div><small>单指拖动 · 360° 环顾</small><select id="tour-room" aria-label="切换房间">${options(
      ROOMS.filter((r) => PANO_TILESET[r.id]).map((r) => [r.id, r.name]),
      id,
    )}</select></div><div class="tour-tool"><button class="icon-btn" id="turn-left" aria-label="向左转">${ic('chev', 17).replace('<svg ', '<svg class="rotate-first" ')}</button><button class="icon-btn" id="turn-right" aria-label="向右转">${ic('chev', 17)}</button><button class="icon-btn" id="turn-reset" aria-label="回到初始视角">${ic('restore', 17)}</button></div></div>`;
    let viewer,
      ended = false,
      hadNative = false,
      active = id,
      sequence = 0;
    const oldURL = new URL(location.href),
      fromShare = oldURL.searchParams.has('tour');
    const cleanURL = new URL(location.href);
    cleanURL.searchParams.delete('tour');
    if (fromShare) history.replaceState(null, '', cleanURL);
    const tourURL = new URL(location.href);
    tourURL.searchParams.set('tour', id);
    history.pushState({ journalTour: true }, '', tourURL);
    function onBack() {
      close(true);
    }
    window.addEventListener('popstate', onBack);
    function close(fromBack = false) {
      if (ended) return;
      ended = true;
      window.removeEventListener('popstate', onBack);
      if (fromBack !== true && history.state?.journalTour) history.back();
      if (document.fullscreenElement === tour) document.exitFullscreen?.().catch(() => {});
      viewer?.dispose();
      document.removeEventListener('keydown', key);
      document.removeEventListener('fullscreenchange', fs);
      tour.hidden = true;
      tour.replaceChildren();
      el('top').inert = false;
      el('bottom').inert = false;
      el('main').inert = false;
      prior?.focus?.({ preventScroll: true });
    }
    function fs() {
      if (document.fullscreenElement === tour) hadNative = true;
      else if (hadNative) close();
    }
    function key(e) {
      if (document.querySelector('#choice-panel[open]')) return;
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.target.tagName === 'SELECT') return;
      const d = {
        ArrowLeft: [-0.16, 0],
        ArrowRight: [0.16, 0],
        ArrowUp: [0, 0.13],
        ArrowDown: [0, -0.13],
      }[e.key];
      if (d) {
        e.preventDefault();
        viewer?.turn(...d);
      }
      if (e.key === 'Tab') {
        const arr = Array.from(tour.querySelectorAll('button,select,[tabindex]'));
        if (
          (e.shiftKey && document.activeElement === arr[0]) ||
          (!e.shiftKey && document.activeElement === arr.at(-1))
        ) {
          e.preventDefault();
          (e.shiftKey ? arr.at(-1) : arr[0]).focus();
        }
      }
    }
    el('tour-close').onclick = close;
    ['main', 'top', 'bottom'].forEach((k) => (el(k).inert = true));
    document.addEventListener('keydown', key);
    document.addEventListener('fullscreenchange', fs);
    tour.requestFullscreen?.().catch(() => {});
    el('tour-close').focus();
    function renderer(cpu = false) {
      let canvas = el('sphere');
      if (viewer) {
        viewer.dispose();
        const replacement = canvas.cloneNode(false);
        canvas.replaceWith(replacement);
        canvas = replacement;
      }
      viewer = createTiledViewer(canvas, cpu);
      if (!cpu)
        canvas.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault();
            if (!ended && canvas.isConnected) {
              setTimeout(() => {
                if (!ended) {
                  renderer(true);
                  switchRoom(active, true);
                }
              }, 0);
            }
          },
          { once: true },
        );
    }
    function retryLine(message) {
      const status = el('tour-status');
      status.innerHTML = '';
      const t = document.createElement('span');
      t.textContent = message;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '重新载入';
      button.onclick = () => switchRoom(active);
      status.append(t, button);
    }
    try {
      renderer();
    } catch {
      try {
        const canvas = el('sphere'),
          neo = canvas.cloneNode(false);
        canvas.replaceWith(neo);
        renderer(true);
      } catch {
        el('tour-status').textContent = '此设备未启用画布绘制。';
        return;
      }
    }
    async function switchRoom(r, recovered = false) {
      const seq = ++sequence;
      active = r;
      const url = new URL(location.href);
      url.searchParams.set('tour', r);
      history.replaceState({ journalTour: true }, '', url);
      const name = ROOMS.find((x) => x.id === r).name;
      const title = el('tour-name');
      const status = el('tour-status');
      title.textContent = name + ' · 360°';
      tour.style.backgroundImage = "url('" + assetURL('thumb-' + r + '.webp') + "')";
      el('sphere').style.opacity = '0';
      const looks = el('tour-looks');
      looks.replaceChildren();
      if (viewer.lookAt) {
        for (const [text, y, p = -0.07] of roomViews[r] || []) {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = text;
          b.onclick = () => viewer.lookAt(y, p);
          looks.append(b);
        }
      }
      status.textContent = '正在进入' + name + '…';
      try {
        await viewer.load(r, (quality) => {
          if (ended || seq !== sequence) return;
          el('sphere').style.opacity = '1';
          if (quality === 'ready') {
            status.replaceChildren();
            return;
          }
          if (quality === 'preview') status.textContent = '正在载入高清细节…';
          else retryLine('已显示此房间预览');
        });
      } catch (err) {
        if (ended || seq !== sequence) return;
        if (!recovered && err.message === 'texture allocation') {
          renderer(true);
          switchRoom(r, true);
          return;
        }
        retryLine('暂未取得' + name + '的全景');
      }
    }

    el('tour-room').onchange = (e) => switchRoom(e.target.value);
    el('turn-left').onclick = () => viewer.turn(-0.3, 0);
    el('turn-right').onclick = () => viewer.turn(0.3, 0);
    el('turn-reset').onclick = () => viewer.reset(active);
    switchRoom(id);
  };
})();
