(function () {
  window.createTiledViewer = (canvas, forceCPU = false) => {
    const gl =
      !forceCPU &&
      canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
    const ctx = gl ? null : canvas.getContext('2d', { alpha: false });
    if (!gl && !ctx) throw Error('no canvas');
    let program,
      buffer,
      uniforms = {},
      raf = 0,
      disposed = false,
      seq = 0,
      current,
      preview,
      yaw = 0,
      pitch = 0,
      callback = null,
      phase = '',
      drag = null,
      busyUntil = 0,
      settle = 0,
      queue = [],
      downloading = 0,
      wants = new Set(),
      stamp = 0,
      statusPause = 0;
    const pending = new Set(),
      cache = new Map(),
      failed = new Set(),
      inflight = new Map();
    if (gl) {
      const shaders = [];
      function sh(type, code) {
        const s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error('shader');
        shaders.push(s);
        return s;
      }
      program = gl.createProgram();
      gl.attachShader(
        program,
        sh(
          gl.VERTEX_SHADER,
          'attribute vec2 p;varying vec2 pos;void main(){pos=p;gl_Position=vec4(p,0.,1.);}',
        ),
      );
      gl.attachShader(
        program,
        sh(
          gl.FRAGMENT_SHADER,
          `precision highp float;varying vec2 pos;uniform vec4 view;uniform vec4 bounds;uniform sampler2D photo;void main(){vec3 d=vec3(pos.x*view.x,pos.y*view.y,1.);float y=d.y*cos(view.w)+sin(view.w);float z=cos(view.w)-d.y*sin(view.w);float u=fract(.5+(atan(d.x,z)+view.z)/6.28318530718);float v=.5-asin(clamp(y/length(d),-1.,1.))/3.14159265359;vec2 uv=(vec2(u,v)-bounds.xy)/bounds.zw;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;gl_FragColor=texture2D(photo,uv);}`,
        ),
      );
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('program');
      gl.useProgram(program);
      shaders.forEach((s) => gl.deleteShader(s));
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const at = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      uniforms.view = gl.getUniformLocation(program, 'view');
      uniforms.bounds = gl.getUniformLocation(program, 'bounds');
    }
    function phaseTo(p) {
      if (phase === p) return;
      phase = p;
      callback?.(p);
    }
    function getImage(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        let done = false;
        const timer = setTimeout(() => finish(Error('timeout')), 18000);
        function finish(err) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          pending.delete(abort);
          img.onload = img.onerror = null;
          if (err) reject(err);
          else resolve(img);
        }
        function abort() {
          finish(Error('cancelled'));
          img.removeAttribute('src');
        }
        pending.add(abort);
        img.onload = () => (img.naturalWidth ? finish() : finish(Error('empty')));
        img.onerror = () => finish(Error('image'));
        img.src = url;
      });
    }
    function clearRoom() {
      for (const cancel of [...pending]) cancel();
      pending.clear();
      if (gl) {
        for (const v of cache.values()) gl.deleteTexture(v.image);
        if (preview) gl.deleteTexture(preview.image);
      }
      cache.clear();
      inflight.clear();
      failed.clear();
      queue = [];
      downloading = 0;
      preview = null;
      wants = new Set();
      clearTimeout(statusPause);
    }
    function pixels(img) {
      if (gl) {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        if (gl.getError() !== gl.NO_ERROR) {
          gl.deleteTexture(t);
          throw Error('texture allocation');
        }
        return t;
      }
      const tmp = document.createElement('canvas');
      tmp.width = img.width;
      tmp.height = img.height;
      const c = tmp.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const data = c.getImageData(0, 0, img.width, img.height);
      tmp.width = tmp.height = 1;
      return data;
    }
    function uv(dx, dy, cos, sin) {
      const u = (0.5 + (Math.atan2(dx, cos - dy * sin) + yaw) / (2 * Math.PI)) % 1;
      return [
        (u + 1) % 1,
        Math.max(
          0,
          Math.min(0.9999999, 0.5 - Math.asin((dy * cos + sin) / Math.hypot(dx, dy, 1)) / Math.PI),
        ),
      ];
    }
    function draw() {
      if (!disposed && !raf) raf = requestAnimationFrame(render);
    }
    function getVisible(fx, fy) {
      const seen = new Set(),
        cy = Math.cos(pitch),
        sy = Math.sin(pitch);
      function sample(x, y) {
        const [u, v] = uv(x * fx, y * fy, cy, sy);
        seen.add(Math.floor(u * current.cols) + '-' + Math.floor(v * current.rows));
      }
      sample(0, 0);
      for (let j = 0; j <= 12; j++)
        for (let i = 0; i <= 18; i++) sample((i / 18) * 2 - 1, (j / 12) * 2 - 1);
      return seen;
    }
    function memoryTrim() {
      if (cache.size <= 18) return;
      const candidates = [...cache]
        .filter(([k]) => !wants.has(k))
        .sort((a, b) => a[1].used - b[1].used);
      for (const [key, v] of candidates) {
        if (cache.size <= 16) break;
        if (gl) gl.deleteTexture(v.image);
        cache.delete(key);
      }
    }
    function schedule() {
      queue = [...wants].filter((k) => !cache.has(k) && !failed.has(k) && !inflight.has(k));
      while (downloading < 3 && queue.length) {
        const key = queue.shift(),
          token = seq;
        inflight.set(key, token);
        downloading++;
        (async () => {
          const url = assetURL('tiles/' + current.id + '/' + key + '.webp');
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const img = await getImage(
                attempt && !url.startsWith('data:')
                  ? url + (url.includes('?') ? '&r=' : '?r=') + Date.now()
                  : url,
              );
              if (disposed || token !== seq) return;
              const [x, y] = key.split('-').map(Number);
              cache.set(key, {
                image: pixels(img),
                bounds: [x / current.cols, y / current.rows, 1 / current.cols, 1 / current.rows],
                used: ++stamp,
              });
              break;
            } catch {
              if (disposed || token !== seq) return;
              if (attempt === 1) failed.add(key);
            }
          }
        })().finally(() => {
          if (token === seq && !disposed) {
            inflight.delete(key);
            downloading--;
            draw();
          }
        });
      }
    }
    function render() {
      raf = 0;
      if (disposed || !preview) return;
      const rect = canvas.getBoundingClientRect(),
        a = Math.max(0.03, rect.width / Math.max(1, rect.height)),
        f = Math.tan(((a < 1 ? 84 : 64) * Math.PI) / 360),
        moving = Date.now() < busyUntil;
      const scale = gl
        ? Math.min(devicePixelRatio || 1, 2.5)
        : Math.min(moving ? 0.65 : 1.35, (moving ? 650 : 1500) / Math.max(rect.width, rect.height));
      const w = Math.max(1, Math.round(rect.width * scale)),
        h = Math.max(1, Math.round(rect.height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      wants = getVisible(a * f, f);
      if (gl) {
        gl.viewport(0, 0, w, h);
        gl.uniform4f(uniforms.view, a * f, f, yaw, pitch);
        function layer(image, b) {
          gl.bindTexture(gl.TEXTURE_2D, image);
          gl.uniform4f(uniforms.bounds, ...b);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
        layer(preview.image, [0, 0, 1, 1]);
        for (const key of wants) {
          const tile = cache.get(key);
          if (tile) {
            tile.used = ++stamp;
            layer(tile.image, tile.bounds);
          }
        }
      } else {
        const out = ctx.createImageData(w, h),
          cos = Math.cos(pitch),
          sin = Math.sin(pitch);
        for (let y = 0; y < h; y++) {
          const dy = (1 - (2 * (y + 0.5)) / h) * f;
          for (let x = 0; x < w; x++) {
            const [u, v] = uv(((2 * (x + 0.5)) / w - 1) * a * f, dy, cos, sin);
            const tx = Math.floor(u * current.cols),
              ty = Math.floor(v * current.rows),
              tile = cache.get(tx + '-' + ty);
            const im = tile?.image || preview.image,
              uu = tile ? u * current.cols - tx : u,
              vv = tile ? v * current.rows - ty : v;
            const i =
                (Math.min(im.height - 1, Math.floor(vv * im.height)) * im.width +
                  Math.min(im.width - 1, Math.floor(uu * im.width))) *
                4,
              j = (y * w + x) * 4;
            out.data[j] = im.data[i];
            out.data[j + 1] = im.data[i + 1];
            out.data[j + 2] = im.data[i + 2];
            out.data[j + 3] = 255;
          }
        }
        ctx.putImageData(out, 0, 0);
      }
      memoryTrim();
      schedule();
      const all = [...wants].every((k) => cache.has(k));
      if (all) {
        clearTimeout(statusPause);
        phaseTo('ready');
      } else if ([...wants].some((k) => failed.has(k))) {
        phaseTo('preview-only');
      } else if (phase === 'ready') {
        clearTimeout(statusPause);
        statusPause = setTimeout(() => {
          if (!disposed && [...wants].some((k) => !cache.has(k))) phaseTo('preview');
        }, 450);
      }
    }
    function turn(x, y) {
      yaw = (yaw + x) % (2 * Math.PI);
      pitch = Math.max(-1.51, Math.min(1.51, pitch + y));
      busyUntil = Date.now() + 110;
      clearTimeout(settle);
      settle = setTimeout(draw, 120);
      draw();
    }
    function reset(id) {
      const p = PANO_TILESET[id];
      yaw = p.yaw;
      pitch = p.pitch ?? -0.05;
      draw();
    }
    async function load(id, onReady) {
      const token = ++seq;
      clearRoom();
      callback = onReady;
      phase = '';
      current = { ...PANO_TILESET[id], id };
      reset(id);
      const url = assetURL('lo-' + id + '.webp');
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const img = await getImage(
            attempt && !url.startsWith('data:')
              ? url + (url.includes('?') ? '&r=' : '?r=') + Date.now()
              : url,
          );
          if (token !== seq || disposed) return false;
          preview = { image: pixels(img) };
          phaseTo('preview');
          render();
          return true;
        } catch (e) {
          if (token !== seq || disposed) return false;
          if (attempt || e.message === 'texture allocation') throw e;
        }
      }
    }
    canvas.onpointerdown = (e) => {
      if (drag) return;
      drag = [e.pointerId, e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!drag || drag[0] !== e.pointerId) return;
      const k = 1.45 / Math.max(240, canvas.clientHeight);
      turn((drag[1] - e.clientX) * k, (e.clientY - drag[2]) * k);
      drag = [e.pointerId, e.clientX, e.clientY];
    };
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => (drag = null);
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return {
      load,
      turn,
      reset,
      lookAt(y, p) {
        yaw = y;
        pitch = p;
        draw();
      },
      dispose() {
        disposed = true;
        seq++;
        clearRoom();
        observer.disconnect();
        cancelAnimationFrame(raf);
        clearTimeout(settle);
        if (gl) {
          gl.deleteProgram(program);
          gl.deleteBuffer(buffer);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
      },
    };
  };
})();
