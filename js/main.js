(() => {
  /* sprite vẽ sẵn: tuyết/băng chỉ vẽ một lần rồi drawImage (rẻ hơn nhiều so với shadowBlur mỗi khung hình) */
  const mkSprite = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; };
  window.__spr = {
    dot: (rgb) => mkSprite(48, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(' + rgb + ',1)'); r.addColorStop(0.28, 'rgba(' + rgb + ',.85)'); r.addColorStop(0.5, 'rgba(160,205,255,.28)'); r.addColorStop(1, 'rgba(160,205,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }),
    crystal: (col) => mkSprite(96, (g, s) => {
      const R = s * 0.36; g.translate(s / 2, s / 2); g.strokeStyle = col; g.lineWidth = 3.2; g.lineCap = 'round'; g.shadowColor = 'rgba(150,205,255,.95)'; g.shadowBlur = 10;
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3, x = Math.cos(a) * R, y = Math.sin(a) * R; g.moveTo(-x, -y); g.lineTo(x, y);
        for (const k of [-1, 1]) { const bx = Math.cos(a) * R * 0.62 * k, by = Math.sin(a) * R * 0.62 * k; for (const t of [-0.5, 0.5]) { const b = a + t; g.moveTo(bx, by); g.lineTo(bx + Math.cos(b) * R * 0.3 * k, by + Math.sin(b) * R * 0.3 * k); } }
      }
      g.stroke();
    }),
  };
})();

(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let topbar = null, sky = null, layers = [], ticking = false;
  let rvObserver = null;
  const onScroll = () => {
    const y = window.scrollY;
    if (topbar) topbar.classList.toggle('is-solid', y > 40);
    if (sky && !reduceM && y < sky.offsetHeight * 1.3) layers.forEach((l) => { l.style.translate = '0 ' + (y * parseFloat(l.dataset.p)).toFixed(1) + 'px'; });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* chỉ tải PDF khi mở mục "Xem bản PDF" */
  const bindPdf = (d) => d.addEventListener('toggle', () => {
    const box = d.querySelector('[data-pdf]');
    if (!d.open || !box || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const src = box.dataset.pdf;
    const obj = document.createElement('object');
    obj.type = 'application/pdf';
    obj.data = src + '#toolbar=1&navpanes=0&view=FitH';
    obj.setAttribute('aria-label', box.dataset.title || 'Báo cáo PDF');
    obj.innerHTML = '<div class="pdf__fb"><p>Trình duyệt không hiển thị được PDF ngay trên trang.</p><a class="pill" href="' + src + '" target="_blank" rel="noopener">Mở bản PDF</a></div>';
    box.appendChild(obj);
    const ph = box.querySelector('.pdf__ph'); if (ph) ph.remove();
  });


  /* ===== tàu hỏa: chọn toa để mở bài ===== */
  const initTrain = () => {
    const train = document.getElementById('train');
    if (!train) return;
    const toas = [...train.querySelectorAll('.toa')];
    const panels = toas.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    train.classList.add('is-arriving'); setTimeout(() => train.classList.remove('is-arriving'), 1900);
    let cur = -1;
    const select = (i, opts = {}) => {
      if (i < 0 || i >= toas.length) return;
      toas.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; panels[k] && panels[k].classList.toggle('is-active', on); });
      if (cur !== i) { train.classList.remove('is-chuff'); void train.offsetWidth; train.classList.add('is-chuff'); setTimeout(() => train.classList.remove('is-chuff'), 1800); }
      cur = i;
      const no = document.getElementById('toaNo'); if (no) no.textContent = String(i + 1);
      toas[i].scrollIntoView({ behavior: reduceM ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
      if (opts.scroll) { const r = document.querySelector('.rail'); if (r) window.scrollTo({ top: r.getBoundingClientRect().top + scrollY - 70, behavior: reduceM ? 'auto' : 'smooth' }); }
      try { history.replaceState(history.state, '', '#bai-' + (i + 1)); } catch (e) {}
    };
    toas.forEach((t, i) => {
      t.addEventListener('click', () => select(i, { scroll: true }));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return; e.preventDefault(); const k = Math.max(0, Math.min(toas.length - 1, i + d)); select(k); toas[k].focus();
      });
    });
    const pv = document.getElementById('toaPrev'), nx = document.getElementById('toaNext');
    if (pv) pv.addEventListener('click', () => select(Math.max(0, cur - 1)));
    if (nx) nx.addEventListener('click', () => select(Math.min(toas.length - 1, cur + 1)));
    /* nút Toa trước / Toa sau trong từng bài */
    document.querySelectorAll('.bai-panel a[href^="#bai-"]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); select(parseInt(a.getAttribute('href').slice(5), 10) - 1, { scroll: true });
    }));
    const m = /^#bai-(\d)$/.exec(location.hash);
    select(m ? parseInt(m[1], 10) - 1 : 0);
  };


  /* ===== hộp quà và thư đỏ: bấm để mở ===== */
  const initGifts = () => {
    document.querySelectorAll('.gbox').forEach((box) => {
      const btn = box.querySelector('.gbox__btn'), card = box.querySelector('.gbox__card');
      if (!btn || !card) return;
      card.setAttribute('aria-hidden', 'true');
      btn.addEventListener('click', () => {
        const open = box.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open)); card.setAttribute('aria-hidden', String(!open));
        if (open && window.__burst) { const r = btn.getBoundingClientRect(); window.__burst(r.left + r.width / 2, r.top + 6); }
      });
    });

    document.querySelectorAll('.bletter').forEach((bl) => {
      const seal = bl.querySelector('.bletter__seal'), wrap = bl.querySelector('.bletter__wrap');
      if (!seal || !wrap) return;
      wrap.setAttribute('aria-hidden', 'true');
      const open = () => {
        if (bl.classList.contains('is-open')) return;
        bl.classList.add('is-open'); seal.setAttribute('aria-expanded', 'true'); wrap.setAttribute('aria-hidden', 'false');
        if (window.__burst) { const r = seal.getBoundingClientRect(); window.__burst(r.left + r.width / 2, r.top + 8); setTimeout(() => window.__burst(r.left + r.width / 2, r.top - 60), 450); }
        setTimeout(() => bl.classList.add('is-done'), 1800);
      };
      seal.addEventListener('click', open);
      ['bletter__back', 'bletter__front', 'bletter__flap', 'bletter__addr'].forEach((c) => { const e = bl.querySelector('.' + c); if (e) e.addEventListener('click', open); });
    });
    const letter = document.getElementById('letter');
    if (letter) {
      const seal = letter.querySelector('.letter__seal'), paper = document.getElementById('letter-paper');
      paper.setAttribute('aria-hidden', 'true');
      const open = () => {
        if (letter.classList.contains('is-open')) return;
        letter.classList.add('is-open'); seal.setAttribute('aria-expanded', 'true'); paper.setAttribute('aria-hidden', 'false');
        if (window.__burst) { const r = seal.getBoundingClientRect(); window.__burst(r.left + r.width / 2, r.top + 10); setTimeout(() => window.__burst(r.left + r.width / 2, r.top - 80), 450); }
      };
      seal.addEventListener('click', open);
      letter.querySelector('.letter__back').addEventListener('click', open);
      letter.querySelector('.letter__front').addEventListener('click', open);
      letter.querySelector('.letter__flap').addEventListener('click', open);
    }
  };

  /* khởi tạo phần riêng của từng trang (chạy lại sau mỗi lần chuyển trang mà không tải lại web) */
  const initPage = () => {
    topbar = document.getElementById('top');
    const rv = document.querySelectorAll('.rv');
    if (rvObserver) rvObserver.disconnect();
    if (!('IntersectionObserver' in window) || reduceM) rv.forEach((e) => e.classList.add('is-in'));
    else {
      rvObserver = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); rvObserver.unobserve(en.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
      rv.forEach((e) => rvObserver.observe(e));
    }
    sky = document.querySelector('[data-sky]');
    layers = sky ? [...sky.querySelectorAll('[data-p]')] : [];
    document.querySelectorAll('details.pdf').forEach(bindPdf);
    initTrain();
    initGifts();
    onScroll();
  };
  initPage();

  /* ===== chuyển trang không tải lại: nhạc nền chạy liền mạch ===== */
  const KEEP = ['music', 'snow', 'snowb', 'fx', 'gate'];
  const cache = new Map();
  const norm = (u) => u.origin + u.pathname + u.search;
  const getPage = (u) => {
    const k = norm(u);
    if (!cache.has(k)) cache.set(k, fetch(k, { credentials: 'same-origin' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch((e) => { cache.delete(k); throw e; }));
    return cache.get(k);
  };
  const isPage = (a) => {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || location.protocol === 'file:') return null;
    if (!/(^|\/)(index|gioi-thieu|du-an|tong-ket)\.html$|\/$/.test(u.pathname)) return null;
    return u;
  };
  const swap = async (u, push) => {
    let html;
    try { html = await getPage(u); } catch (e) { location.href = u.href; return; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const ids = (n) => n.id && KEEP.includes(n.id);
    [...document.body.children].forEach((n) => { if (ids(n) || n.tagName === 'SCRIPT' || n.classList.contains('cur')) return; n.remove(); });
    const anchor = document.getElementById('music');
    [...doc.body.children].forEach((n) => { if (ids(n) || n.tagName === 'SCRIPT') return; document.body.insertBefore(document.importNode(n, true), anchor); });
    document.title = doc.title;
    if (push) history.pushState({}, '', u.href);
    const t = u.hash && document.getElementById(decodeURIComponent(u.hash.slice(1)));
    window.scrollTo({ top: t ? t.getBoundingClientRect().top + scrollY - 80 : 0, behavior: 'instant' });
    initPage();
    document.dispatchEvent(new Event('pagechange'));
  };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    const u = isPage(a);
    if (!u) return;
    if (u.pathname === location.pathname && u.search === location.search) return;   // cùng trang: để trình duyệt tự cuộn tới mục
    e.preventDefault();
    swap(u, true);
  });
  addEventListener('popstate', () => swap(new URL(location.href), false));
  const warm = (e) => { const u = isPage(e.target.closest && e.target.closest('a[href]')); if (u && u.pathname !== location.pathname) getPage(u).catch(() => {}); };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('touchstart', warm, { passive: true });
  if (location.protocol !== 'file:') (window.requestIdleCallback || setTimeout)(() => ['index.html', 'gioi-thieu.html', 'du-an.html', 'tong-ket.html'].forEach((f) => { const u = new URL(f, location.href); if (u.pathname !== location.pathname) getPage(u).catch(() => {}); }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== tuyết rơi (lớp trước) ===== */
  const cv = document.getElementById('snow');
  if (cv) {
    const ctx = cv.getContext('2d');
    const K = reduce ? 0.5 : 1;                 // giảm chuyển động: tuyết ít hơn và rơi chậm hơn nhưng vẫn rơi
    const spr = window.__spr.dot('255,255,255');
    let w = 0, h = 0, flakes = [], raf = 0;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = innerWidth; h = innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(120, Math.max(40, w / 12)) * (reduce ? 0.6 : 1));
      flakes = Array.from({ length: n }, () => mk(true));
    };
    const mk = (anywhere) => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : -10,
      r: 1 + Math.random() * 3, v: 0.5 + Math.random() * 1.3,
      s: Math.random() * Math.PI * 2, sw: 0.3 + Math.random() * 0.9,
      a: 0.55 + Math.random() * 0.45,
    });
    const tick = () => {
      raf = requestAnimationFrame(tick);
      ctx.clearRect(0, 0, w, h);
      if (document.documentElement.classList.contains('no-snow')) return;
      for (const f of flakes) {
        f.s += 0.012 * K; f.y += f.v * K; f.x += Math.sin(f.s) * f.sw * K;
        if (f.y > h + 8 || f.x < -12 || f.x > w + 12) Object.assign(f, mk(false), { x: Math.random() * w });
        const d = f.r * 4.2;
        ctx.globalAlpha = f.a;
        ctx.drawImage(spr, f.x - d / 2, f.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };
    size(); tick();
    addEventListener('resize', size);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) tick(); });
  }

  /* ===== nhạc nền Giáng sinh (YouTube nhúng, nhớ vị trí khi chuyển trang) ===== */
  const VID = 'cTCAR86p5fM';
  const box = document.getElementById('music');
  if (!box) return;
  const btn = document.getElementById('mplay');
  const min = document.getElementById('mmin');
  const label = document.getElementById('mlabel');
  const use = btn.querySelector('use');
  let player = null, ready = false;
  let want = localStorage.getItem('xm') !== 'off';        // người dùng muốn nghe nhạc
  let saved = 0; try { saved = parseFloat(localStorage.getItem('xmt')) || 0; } catch (e) {}

  const setUI = (playing) => {
    box.classList.toggle('is-on', playing);
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Tạm dừng nhạc' : 'Bật nhạc Giáng sinh');
    use.setAttribute('href', playing ? '#x-pause' : '#x-play');
    label.textContent = playing ? 'Đang phát nhạc' : 'Nhạc Giáng sinh';
  };
  const collapsed = localStorage.getItem('xmmin');
  const smallScreen = matchMedia('(max-width: 40rem)').matches;
  const setMin = (v) => { box.classList.toggle('is-min', v); min.setAttribute('aria-expanded', String(!v)); min.textContent = v ? '+' : '–'; min.setAttribute('aria-label', v ? 'Mở rộng trình phát' : 'Thu nhỏ trình phát'); localStorage.setItem('xmmin', v ? '1' : '0'); };
  setMin(collapsed === null ? smallScreen : collapsed === '1');
  setUI(false);

  /* không phát được (mở trực tiếp file, bị chặn nhúng…) → hiện hướng dẫn + nút nghe trên YouTube */
  const fail = () => {
    box.classList.add('is-err'); box.classList.remove('is-min');
    document.getElementById('merr').hidden = false;
    label.textContent = 'Nhạc Giáng sinh';
    btn.setAttribute('aria-label', 'Nghe nhạc Giáng sinh trên YouTube');
    use.setAttribute('href', '#x-play');
  };
  const yt = 'https://www.youtube.com/watch?v=' + VID;
  const play = () => { if (ready) { try { player.playVideo(); } catch (e) {} } };
  btn.addEventListener('click', () => {
    if (box.classList.contains('is-err')) { window.open(yt, '_blank', 'noopener'); return; }
    if (!ready) { want = true; localStorage.setItem('xm', 'on'); return; }
    const st = player.getPlayerState();
    if (st === 1 || st === 3) { want = false; localStorage.setItem('xm', 'off'); player.pauseVideo(); }
    else { want = true; localStorage.setItem('xm', 'on'); play(); }
  });
  min.addEventListener('click', () => setMin(!box.classList.contains('is-min')));

  /* lần chạm đầu tiên trên trang: nếu đang muốn nghe thì bật luôn */
  const first = () => { if (want) play(); ['pointerdown', 'keydown', 'touchstart'].forEach((e) => removeEventListener(e, first)); };
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => addEventListener(e, first, { passive: true }));

  const keep = () => { if (ready && player.getCurrentTime) { try { localStorage.setItem('xmt', String(player.getCurrentTime())); } catch (e) {} } };
  setInterval(keep, 1000);
  addEventListener('pagehide', keep);

  /* cổng chào: một lần chạm mở quà để nhạc có tiếng phát ngay (trình duyệt không cho tự phát có tiếng khi chưa chạm) */
  const enter = (withMusic) => {
    try { sessionStorage.setItem('xmenter', '1'); } catch (e) {}
    if (withMusic) { want = true; localStorage.setItem('xm', 'on'); play(); }
    else { want = false; localStorage.setItem('xm', 'off'); }
  };
  const gate = document.getElementById('gate');
  const buildGate = () => {
    gate.hidden = false;
    document.documentElement.classList.add('is-gated');
    const reduceG = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const leave = (delay) => { setTimeout(() => { gate.classList.add('is-out'); document.documentElement.classList.remove('is-gated'); setTimeout(() => gate.remove(), 800); }, delay); };
    document.getElementById('gatego').addEventListener('click', () => { enter(true); gate.classList.add('is-open'); leave(reduceG ? 80 : 1700); });
    document.getElementById('gateskip').addEventListener('click', () => { enter(false); leave(0); });
    document.getElementById('gatego').focus({ preventScroll: true });
  };
  const alreadyIn = (() => { try { return sessionStorage.getItem('xmenter') === '1'; } catch (e) { return false; } })();
  if (gate && location.protocol !== 'file:' && !alreadyIn && localStorage.getItem('xm') !== 'off') buildGate(); else if (gate) gate.remove();

  if (location.protocol === 'file:') { fail(); return; }
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('ytp', {
      width: '100%', height: '100%', videoId: VID,
      playerVars: { origin: location.origin, playsinline: 1, rel: 0, modestbranding: 1, loop: 1, playlist: VID, start: Math.floor(saved) },
      events: {
        onError: fail,
        onReady: () => { ready = true; try { player.setVolume(60); } catch (e) {} if (want) play(); },
        onStateChange: (e) => {
          const playing = e.data === 1;
          setUI(playing);
          if (e.data === 2 && !document.hidden) { want = false; localStorage.setItem('xm', 'off'); }  // bấm tạm dừng ngay trên player
          if (playing) { want = true; localStorage.setItem('xm', 'on'); }
        },
      },
    });
  };
  /* tải thư viện YouTube sau khi trang đã hiện xong để không tranh băng thông với ảnh, phông chữ */
  const loadYT = () => { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; document.head.appendChild(s); };
  const later = () => (window.requestIdleCallback ? requestIdleCallback(loadYT, { timeout: 2500 }) : setTimeout(loadYT, 1200));
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
})();

/* ===== con trỏ bông tuyết + click giật nhẹ, rắc tuyết ===== */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;

  /* bông tuyết đi theo chuột (chỉ trên máy có chuột) */
  let cur = null;
  if (fine) {
    cur = document.createElement('div');
    cur.className = 'cur';
    cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<svg viewBox="0 0 32 32"><g fill="none" stroke-linecap="round"><g stroke="#0a1a38" stroke-width="5.6"><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13"/><path d="M12.6 5.4L16 8.8l3.4-3.4M12.6 26.6L16 23.2l3.4 3.4M4.2 13.2l4.6 1.2-1.2 4.6M27.8 13.2l-4.6 1.2 1.2 4.6M4.2 18.8l4.6-1.2-1.2-4.6M27.8 18.8l-4.6-1.2 1.2-4.6"/></g><g stroke="#fff" stroke-width="2.6"><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13"/><path d="M12.6 5.4L16 8.8l3.4-3.4M12.6 26.6L16 23.2l3.4 3.4M4.2 13.2l4.6 1.2-1.2 4.6M27.8 13.2l-4.6 1.2 1.2 4.6M4.2 18.8l4.6-1.2-1.2-4.6M27.8 18.8l-4.6-1.2 1.2-4.6"/></g></g><circle cx="16" cy="16" r="3" fill="#8fd3ff" stroke="#0a1a38" stroke-width="1.4"/></svg>';
    document.body.appendChild(cur);
    let shown = false;
    const hide = () => { cur.classList.remove('is-on'); shown = false; };
    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const over = e.target && e.target.closest ? e.target : null;
      if (over && over.closest('iframe, object, embed')) { hide(); root.classList.remove('has-cur'); return; }
      if (!shown) { cur.classList.add('is-on'); root.classList.add('has-cur'); shown = true; }
      cur.style.transform = 'translate3d(' + (e.clientX - 16) + 'px,' + (e.clientY - 16) + 'px,0)';
      cur.classList.toggle('is-link', !!(over && over.closest('a, button, summary, [role="button"]')));
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', hide);
    document.addEventListener('mouseover', (e) => { if (e.target && e.target.closest && e.target.closest('iframe, object, embed')) { hide(); root.classList.remove('has-cur'); } });
    addEventListener('blur', hide);
  }

  /* hiệu ứng rắc tuyết khi click/chạm */
  const fx = document.createElement('canvas');
  fx.id = 'fx'; fx.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fx);
  const c = fx.getContext('2d');
  let W = 0, H = 0, parts = [], run = false;
  const resize = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; fx.width = W * d; fx.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  resize(); addEventListener('resize', resize);

  const dotS = window.__spr.dot('255,255,255'), iceS = window.__spr.crystal('#ffffff');
  const loop = () => {
    c.clearRect(0, 0, W, H);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.vy += 0.16; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      c.globalAlpha = Math.min(1, p.life / 28);
      if (p.kind === 0) { const d = p.r * 4.2; c.drawImage(dotS, p.x - d / 2, p.y - d / 2, d, d); }
      else { const d = p.r * 5.5; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.drawImage(iceS, -d / 2, -d / 2, d, d); c.restore(); }
    }
    c.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(loop); else { run = false; c.clearRect(0, 0, W, H); }
  };
  const burst = (x, y) => {
    const n = reduce ? 6 : 22;
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4, sp = 2 + Math.random() * 4.2;
      parts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1, r: 1.6 + Math.random() * 3.4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25, life: 55 + Math.random() * 40, kind: Math.random() < 0.45 ? 1 : 0 });
    }
    if (!run) { run = true; requestAnimationFrame(loop); }
  };
  window.__burst = burst;
  addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    burst(e.clientX, e.clientY);
    if (cur && !reduce) { cur.classList.remove('is-down'); void cur.offsetWidth; cur.classList.add('is-down'); }
  }, { passive: true });
})();


/* ===== lớp sau: bông tuyết lớn mờ + tinh thể băng rơi chậm (tạo chiều sâu) ===== */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.id = 'snowb'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const c = cv.getContext('2d');
  const soft = window.__spr.dot('210,230,255'), ice = window.__spr.crystal('#d9ecff');
  let w = 0, h = 0, items = [], raf = 0;
  const mk = (any) => {
    const crystal = Math.random() < 0.38;
    return { x: Math.random() * w, y: any ? Math.random() * h : -20, crystal,
      r: crystal ? 6 + Math.random() * 12 : 3 + Math.random() * 7,
      v: 0.22 + Math.random() * 0.55, s: Math.random() * 6.28, sw: 0.15 + Math.random() * 0.5,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.012, a: crystal ? 0.4 + Math.random() * 0.4 : 0.18 + Math.random() * 0.3 };
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight; cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round(Math.min(40, Math.max(14, w / 38)) * (RM ? 0.6 : 1));
    items = Array.from({ length: n }, () => mk(true));
  };
  const tick = () => {
    raf = requestAnimationFrame(tick);
    c.clearRect(0, 0, w, h);
    if (document.documentElement.classList.contains('no-snow')) return;
    const K = RM ? 0.5 : 1;
    for (const p of items) {
      p.s += 0.006 * K; p.y += p.v * K; p.x += Math.sin(p.s) * p.sw * K; p.rot += p.vr * K;
      if (p.y > h + 24 || p.x < -30 || p.x > w + 30) Object.assign(p, mk(false));
      c.globalAlpha = p.a;
      if (p.crystal) {
        const d = p.r * 2.6; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.drawImage(ice, -d / 2, -d / 2, d, d); c.restore();
      } else { const d = p.r * 4.4; c.drawImage(soft, p.x - d / 2, p.y - d / 2, d, d); }
    }
    c.globalAlpha = 1;
  };
  size(); tick();
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) tick(); });
})();

/* ===== nút bật/tắt tuyết ===== */
(() => {
  const root = document.documentElement;
  if (localStorage.getItem('snowoff') === '1') root.classList.add('no-snow');
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'snowbtn';
  const paint = () => { const off = root.classList.contains('no-snow'); b.setAttribute('aria-pressed', String(!off)); b.setAttribute('aria-label', off ? 'Bật tuyết rơi' : 'Tắt tuyết rơi'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#x-flake"/></svg><span>Tuyết ' + (off ? 'tắt' : 'bật') + '</span>'; };
  b.addEventListener('click', () => { root.classList.toggle('no-snow'); localStorage.setItem('snowoff', root.classList.contains('no-snow') ? '1' : '0'); paint(); });
  paint();
  document.body.appendChild(b);
})();
