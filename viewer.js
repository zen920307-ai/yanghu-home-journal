document.addEventListener('click', async (event) => {
  const b = event.target.closest('button');
  if (!b) return;
  if (b.hasAttribute('data-quick')) jumpBudget(Number(b.dataset.quick));
  if (!b.hasAttribute('data-model') || el('doll')) return;
  const view = document.createElement('section');
  view.id = 'doll';
  view.innerHTML =
    '<header><strong>湘江湾 · 全屋 3D</strong><button data-close>关闭 ×</button></header><p>单指旋转 · 点房间选中 · ＋ / − 调整距离</p><div class="scene"></div><p id="place">正在载入户型…</p><footer><button data-reset>俯视</button><button data-plus>＋</button><button data-minus>−</button><button data-switch>全屋</button><button data-open>看全景</button></footer>';
  document.body.append(view);
  const close = () => {
    view.dispose?.();
    view.remove();
    document.removeEventListener('keydown', key);
  };
  const key = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', key);
  view.querySelector('[data-close]').onclick = close;
  view.querySelector('[data-open]').onclick = () => {
    close();
    openTour(view.dataset.id || 'living');
  };
  try {
    const mod = await import('./model.js?v=bay232v3');
    if (view.isConnected) mod.start(view);
  } catch (e) {
    console.error(e);
    if (view.isConnected) el('place').textContent = '此设备未能载入 3D，可直接打开全景。';
  }
});

if (
  new URLSearchParams(location.search).get('view') === '3d' &&
  !new URLSearchParams(location.search).has('tour')
)
  document.querySelector('[data-model]')?.click();
document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-photo]')) return;
  const gallery = document.createElement('dialog');
  gallery.id = 'full-design';
  gallery.setAttribute('aria-label', '客厅望向餐厨 · 完整设计图');
  gallery.innerHTML =
    '<img alt="客厅左侧电视与壁炉，右侧皮沙发和江景窗，前方为圆桌和开放厨房"><button class="glass">关闭 ×</button>';
  gallery.querySelector('img').src = assetURL('living-cover.webp');
  gallery.onclick = () => gallery.close();
  gallery.onclose = () => gallery.remove();
  document.body.append(gallery);
  gallery.showModal();
});
