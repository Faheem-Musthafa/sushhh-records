/* Sushhh! Records: site behaviour
   - hush tile: a bar-style waveform that follows the cursor, with a hush/loud fader
   - optional generative drone (Web Audio) that drives the waveform
   - records shelf: filters, drag-to-scroll, tilt, per-record accent colour
   - video player (YouTube, privacy-enhanced embeds) and a floating "latest" dock
*/
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------ data */
  // Credits and dates come from the label's YouTube uploads (@sushhhrecords).
  // `no` is only used to order the shelf; it is not shown on the page.
  const RELEASES = [
    {
      id: 'ssh001', no: 1, title: 'Manushyan', ml: 'മനുഷ്യൻ', kind: 'Single',
      from: 'Patriot', types: ['movies', 'collaborations'], date: '2026-04-30', dur: '3:42',
      c: '#D7262E', on: '#ffffff', tags: ['Movie', 'Collab'],
      videos: [{ label: 'Lyric video', id: 'QtktZMi5GCI' }, { label: 'Video song', id: 'HLbxeXqlT5w' }],
      credits: [
        ['Music', 'Sushin Shyam'],
        ['Voices', 'Mammootty, Shakthisree Gopalan'],
        ['Lyrics & monologue', 'Vinayak Sasikumar'],
        ['Produced by', 'Sushin Shyam, Nivin Raphael'],
        ['Guitars', 'Kiran Manoharan, Gichu Joy']
      ]
    },
    {
      id: 'ssh002', no: 2, title: 'Patriot', sub: 'Title Track', kind: 'Single',
      from: 'Patriot', types: ['movies', 'collaborations'], date: '2026-05-06', dur: '2:31',
      c: '#FF6A2B', on: '#0b0b0a', tags: ['Movie', 'Collab'],
      videos: [{ label: 'Video', id: 'W0SBlf_nyc0' }],
      credits: [
        ['Music', 'Sushin Shyam'],
        ['Co-produced by', 'allanfromtheotherside'],
        ['Veena', 'Haritha Raj'],
        ['Guitar & banjo', 'Rony George'],
        ['Drums', 'Rahul Muralidharan'],
        ['Brass', 'Jason Zac'],
        ['Mixed by', 'Manu Francis'],
        ['Mastered by', 'pixlpxl']
      ]
    },
    {
      id: 'ssh003', no: 3, title: 'Innalekal', ml: 'ഇന്നലെകൾ', kind: 'Single',
      from: 'Patriot', types: ['movies'], date: '2026-05-08', dur: '2:10',
      c: '#7FA3BC', on: '#0b0b0a', tags: ['Movie'],
      videos: [{ label: 'Video song', id: 'IH4VgYeAL1c' }],
      credits: [
        ['Music', 'Sushin Shyam'],
        ['Voice', 'Job Kurian'],
        ['Lyrics', 'Vinayak Sasikumar']
      ]
    },
    {
      id: 'ssh004', no: 4, title: 'Patriot', sub: 'Original Score', kind: 'Score',
      from: 'Patriot', types: ['movies'], date: '2026-06-07', dur: '1:42:28',
      c: '#CDB98F', on: '#0b0b0a', tags: ['Movie', 'Score'],
      videos: [{ label: 'Full score', id: 'soUXOPHoCNk' }],
      credits: [
        ['Original score', 'Sushin Shyam'],
        ['Music producers', 'Sushin Shyam, Gichu Joy, Nivin Raphael']
      ]
    },
    {
      id: 'ssh005', no: 5, title: 'Patriot', sub: 'Original Soundtrack', kind: 'Soundtrack',
      from: 'Patriot', types: ['movies'], date: '2026-06-10', dur: '9:44',
      c: '#F2C300', on: '#0b0b0a', tags: ['Movie', 'Jukebox'],
      videos: [{ label: 'Audio jukebox', id: 'tozSS4X7z8c' }],
      tracks: ['Kaattu Thottapol', 'Manushyan', 'Innalekal'],
      credits: [
        ['Music', 'Sushin Shyam'],
        ['Kaattu Thottapol', 'iSai, Kapil Kapilan · lyrics Anvar Ali']
      ]
    },
    {
      id: 'ssh006', no: 6, title: 'Thaakkol', ml: 'താക്കോൽ', kind: 'Song teaser',
      from: 'Balan', types: ['movies'], date: '2026-06-11', dur: '2:36',
      c: '#A6CF5E', on: '#0b0b0a', tags: ['Movie', 'Teaser'],
      videos: [{ label: 'Song teaser', id: '3UlTHzCm7Wc' }],
      credits: [
        ['Film', 'Balan, dir. Chidambaram'],
        ['Music', 'Sushin Shyam'],
        ['Lyrics', 'Anvar Ali'],
        ['Voice', 'Nila Raj']
      ]
    },
    {
      id: 'ssh007', no: 7, title: 'Untitled', kind: 'Original',
      from: null, types: ['originals'], date: null, dur: '',
      c: '#8d8981', on: '#0b0b0a', tags: ['Original'], videos: [], soon: true
    }
  ];
  const byId = Object.fromEntries(RELEASES.map(r => [r.id, r]));

  const DEFAULT = { c: '#F2C300', on: '#0b0b0a' };
  let accentHex = DEFAULT.c;
  let playerOpen = false;
  function setAccent(c = DEFAULT.c, on = DEFAULT.on) {
    accentHex = c;
    root.style.setProperty('--accent', c);
    root.style.setProperty('--on-accent', on);
  }

  const thumb = (id, q = 'maxresdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
  // maxresdefault doesn't exist for every upload; fall back to hqdefault.
  function guardThumb(img) {
    const swap = () => { if (img.src.includes('maxresdefault')) img.src = img.src.replace('maxresdefault', 'hqdefault'); };
    img.addEventListener('error', swap);
    img.addEventListener('load', () => { if (img.naturalWidth > 0 && img.naturalWidth <= 120) swap(); });
    if (img.complete && img.naturalWidth > 0 && img.naturalWidth <= 120) swap();
  }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = d => { const [y, m, dd] = d.split('-'); return `${Number(dd)} ${MONTHS[Number(m) - 1]} ${y}`; };
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* ----------------------------------------------------------------- toast */
  const toastEl = $('#toast');
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2800);
  }

  /* ---------------------------------------------------------------- loader */
  const loader = $('#loader');
  function ready() {
    body.classList.add('is-ready');
    setTimeout(() => loader && loader.classList.add('is-gone'), 1000);
  }
  if (reduce) ready();
  else {
    const minTime = new Promise(r => setTimeout(r, 1100));
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([Promise.all([minTime, fonts]), new Promise(r => setTimeout(r, 2800))]).then(ready);
    loader && loader.addEventListener('click', ready);
  }

  /* ------------------------------------------------------------------- nav */
  const nav = $('#nav');
  const menu = $('#menu');
  const menuBtn = $('#menuToggle');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('is-hidden', menu.hidden && y > lastY && y > 240);
    lastY = y;
  }, { passive: true });

  function setMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    body.classList.toggle('no-scroll', open);
  }
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ----------------------------------------------------------------- sound */
  // A slow generative drone (Dm9, B-flat maj7, C9, Am7) with tape hiss and delay.
  // Nothing plays until the visitor asks for it. The hush fader sets its volume.
  const Sound = {
    on: false, level: 0, vol: .6, ctx: null, master: null, analyser: null, voices: [], timer: 0,
    gain() { return .36 * this.vol; },
    build() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = this.ctx = new AC();
      const master = this.master = ctx.createGain();
      master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      const analyser = this.analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = .85;
      master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 950; filter.Q.value = .7;
      const lfo = ctx.createOscillator(); lfo.frequency.value = .055;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 520;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();

      const delay = ctx.createDelay(2); delay.delayTime.value = .43;
      const fb = ctx.createGain(); fb.gain.value = .38;
      const wet = ctx.createGain(); wet.gain.value = .32;
      filter.connect(master); filter.connect(delay);
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);

      const chords = [
        [73.42, 146.83, 220.00, 261.63, 329.63, 349.23],  // Dm9
        [58.27, 116.54, 174.61, 220.00, 293.66, 349.23],  // B-flat maj7
        [65.41, 130.81, 196.00, 233.08, 293.66, 329.63],  // C9
        [55.00, 110.00, 164.81, 196.00, 261.63, 329.63]   // Am7
      ];
      chords[0].forEach((f, i) => {
        const g = ctx.createGain();
        const base = i === 0 ? .16 : .042;
        g.gain.value = base;
        const types = i === 0 ? ['sine'] : ['sawtooth', 'triangle'];
        const oscs = types.map((type, k) => {
          const o = ctx.createOscillator();
          o.type = type; o.frequency.value = f;
          o.detune.value = (k ? 6 : -6) + (Math.random() * 4 - 2);
          o.connect(g); o.start();
          return o;
        });
        const trem = ctx.createOscillator(); trem.frequency.value = .08 + Math.random() * .2;
        const tg = ctx.createGain(); tg.gain.value = base * .45;
        trem.connect(tg); tg.connect(g.gain); trem.start();
        g.connect(filter);
        this.voices.push(oscs);
      });

      const len = ctx.sampleRate * 2;
      const nb = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = nb.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4200;
      const ng = ctx.createGain(); ng.gain.value = .011;
      noise.connect(hp); hp.connect(ng); ng.connect(master); noise.start();

      let ci = 0;
      this.timer = setInterval(() => {
        if (!this.on) return;
        ci = (ci + 1) % chords.length;
        const now = ctx.currentTime;
        chords[ci].forEach((f, i) => this.voices[i].forEach(o => o.frequency.setTargetAtTime(f, now, 1.4)));
      }, 9000);
      return true;
    },
    start() {
      if (!this.ctx && !this.build()) { toast('Your browser cannot make sound here.'); return; }
      this.ctx.resume();
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.gain(), now, 1.1);
      this.on = true;
      this.ui();
    },
    stop() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0, now, .3);
      this.on = false;
      this.ui();
      setTimeout(() => { if (!this.on && this.ctx) this.ctx.suspend(); }, 2000);
    },
    setVol(v) {
      this.vol = v;
      if (this.on && this.ctx) this.master.gain.setTargetAtTime(this.gain(), this.ctx.currentTime, .08);
    },
    toggle() { this.on ? this.stop() : this.start(); },
    ui() {
      const b = $('#soundToggle');
      b.setAttribute('aria-pressed', String(this.on));
      $('.sound__label', b).textContent = this.on ? 'Sound on' : 'Sound off';
    }
  };
  $('#soundToggle').addEventListener('click', () => Sound.toggle());

  /* ------------------------------------------------------------- hush tile */
  // Rounded bars, like a player's scrubber. Move to make noise; the fader sets the level.
  (() => {
    const tile = $('#hush');
    const cv = $('#wave');
    const ctx = cv.getContext('2d');
    const range = $('#hushRange');
    const buf = new Uint8Array(1024);
    let W = 0, H = 0, dpr = 1, N = 0, amp = new Float32Array(1);
    let mx = -1e5, energy = 0, t = 0, last = performance.now(), lastMove = -1e5, loud = .6;
    let running = false, raf = 0;

    function setLoud(v) {
      loud = v;
      range.style.setProperty('--v', (v * 100).toFixed(0) + '%');
      Sound.setVol(v);
    }
    range.addEventListener('input', () => setLoud(range.value / 100));
    setLoud(range.value / 100);

    function resize() {
      const r = tile.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.width = Math.round(r.width * dpr);
      H = cv.height = Math.round(r.height * dpr);
      N = Math.max(24, Math.round(r.width / 11));
      amp = new Float32Array(N);
    }

    function frame(now) {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      if (!reduce) t += .016 * dt;
      energy *= Math.pow(.96, dt);
      // attract mode: with nobody touching it, the wave performs on its own
      if (!reduce && now - lastMove > 2600) {
        const swell = .5 + .3 * Math.sin(t * .9) + .12 * Math.sin(t * 2.4);
        energy += (Math.max(energy, swell) - energy) * Math.min(1, .04 * dt);
        mx = (W / dpr) * (.5 + .38 * Math.sin(t * .4));
      }
      Sound.level += ((Sound.on ? 1 : 0) - Sound.level) * Math.min(1, .03 * dt);

      let audio = null, rms = 0;
      if (Sound.analyser && Sound.level > .01) {
        Sound.analyser.getByteTimeDomainData(buf);
        audio = buf;
        let s = 0;
        for (let i = 0; i < buf.length; i += 4) { const v = (buf[i] - 128) / 128; s += v * v; }
        rms = Math.sqrt(s / (buf.length / 4));
      }

      ctx.clearRect(0, 0, W, H);
      const cy = H * .56, maxA = H * .2, pitch = W / N, bw = Math.max(3 * dpr, pitch * .4);
      const mxd = mx * dpr, sig = W * .14;
      const idle = reduce ? .5 : .55 + .25 * Math.sin(t * .6);
      const k = Math.min(1, .3 * dt);
      ctx.lineCap = 'round';
      ctx.lineWidth = bw;

      for (let i = 0; i < N; i++) {
        const u = (i + .5) / N;
        const x = (i + .5) * pitch;
        const env = Math.pow(Math.sin(Math.PI * (.03 + .94 * u)), .5);
        const n = Math.abs(
          Math.sin(u * 29 + t * 1.3) * Math.sin(u * 7.1 - t * .8) +
          .45 * Math.sin(u * 97 + t * 2.6) +
          .2 * Math.sin(u * 233 - t * 4.2)
        );
        const d = x - mxd;
        const near = Math.exp(-(d * d) / (2 * sig * sig));
        let a = n * (.11 * idle + energy * near * .95 + energy * .12);
        if (audio) {
          const j = Math.floor(Math.abs(u - .5) * 2 * (audio.length - 1));
          a += (Math.abs(audio[j] - 128) / 128 * 2.6 + rms * 1.4 * n) * Sound.level;
        }
        a = Math.min(a, 1.15) * env * loud;
        amp[i] += (a - amp[i]) * k;
        const h = amp[i] * maxA;
        ctx.strokeStyle = near * (energy + rms * 3) > .3 ? accentHex : 'rgba(239,236,230,.88)';
        ctx.beginPath();
        ctx.moveTo(x, cy - h);
        ctx.lineTo(x, cy + h);
        ctx.stroke();
      }
      if (running) raf = requestAnimationFrame(frame);
    }
    const start = () => { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    let px = null, py = null;
    tile.addEventListener('pointermove', e => {
      const r = tile.getBoundingClientRect();
      mx = e.clientX - r.left;
      lastMove = performance.now();
      if (px !== null && !reduce) {
        const sp = Math.hypot(e.clientX - px, e.clientY - py);
        energy = Math.min(1.35, energy + Math.min(sp, 90) * .0045);
      }
      px = e.clientX; py = e.clientY;
    });
    tile.addEventListener('pointerleave', () => { px = py = null; });
    tile.addEventListener('pointerdown', () => { lastMove = performance.now(); energy = Math.min(1.35, energy + .5); });

    new IntersectionObserver(([en]) => en.isIntersecting ? start() : stop()).observe(tile);
    addEventListener('resize', resize);
    resize();
    if (document.fonts) document.fonts.ready.then(resize);
  })();

  /* ---------------------------------------------------------------- shelf */
  const shelf = $('#shelf');
  const catalogue = $('.records__panel');

  function renderShelf() {
    const items = [...RELEASES].sort((a, b) => b.no - a.no);
    shelf.innerHTML = items.map(r => {
      const label = r.soon ? 'Untitled original, nothing released yet' : `Play ${r.title}${r.sub ? ' ' + r.sub : ''}`;
      const sleeve = r.soon
        ? `<span class="card__sleeve"><svg viewBox="0 0 77 102" aria-hidden="true"><use href="#mark"/></svg><b>Test pressing</b><small>Nothing out yet</small></span>`
        : `<span class="card__sleeve"><img src="${thumb(r.videos[0].id)}" alt="" loading="lazy" decoding="async" draggable="false"></span>`;
      const meta = r.soon ? 'Originals' : [r.from ? `From ${r.from}` : '', fmtDate(r.date)].filter(Boolean).join(' · ');
      return `
      <li class="card${r.soon ? ' card--soon' : ''}" data-id="${r.id}" data-types="${r.types.join(' ')}" style="--c:${r.c};--on:${r.on}">
        <button class="card__btn" type="button" data-play="${r.id}" aria-label="${esc(label)}">
          <span class="card__art">
            <span class="card__disc" aria-hidden="true"><span class="card__label"><svg viewBox="0 0 77 102"><use href="#mark"/></svg></span></span>
            ${sleeve}
            <span class="card__play" aria-hidden="true">&#9654;</span>
          </span>
          <span class="card__title">${esc(r.title)}${r.sub ? `<span class="sub">${esc(r.sub)}</span>` : ''}${r.ml ? `<span class="ml" lang="ml">${r.ml}</span>` : ''}</span>
          <span class="card__meta">${esc(meta)}</span>
          <span class="card__tags">${r.tags.map(t => `<i>${esc(t)}</i>`).join('')}</span>
        </button>
      </li>`;
    }).join('');
    $$('img', shelf).forEach(guardThumb);
  }
  renderShelf();

  // filters
  const countEl = $('#catCount');
  const emptyEl = $('#catEmpty');
  $$('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    let n = 0;
    $$('.card', shelf).forEach(li => {
      const show = f === 'all' || li.dataset.types.split(' ').includes(f);
      li.hidden = !show;
      if (show) n++;
    });
    countEl.textContent = String(n).padStart(2, '0');
    emptyEl.hidden = n > 0;
    shelf.scrollTo({ left: 0, behavior: reduce ? 'auto' : 'smooth' });
    updateArrows();
  }));

  // arrows
  const prev = $('#shelfPrev'), next = $('#shelfNext');
  function updateArrows() {
    const max = shelf.scrollWidth - shelf.clientWidth - 2;
    prev.disabled = shelf.scrollLeft <= 2;
    next.disabled = shelf.scrollLeft >= max;
  }
  const step = () => (($('.card:not([hidden])', shelf) || { offsetWidth: 280 }).offsetWidth + 20) * 2;
  prev.addEventListener('click', () => shelf.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => shelf.scrollBy({ left: step(), behavior: 'smooth' }));
  shelf.addEventListener('scroll', updateArrows, { passive: true });
  addEventListener('resize', updateArrows);
  updateArrows();

  // drag to scroll with a mouse; swallow the click that ends a drag
  let dragging = false, dsx = 0, dsl = 0, moved = 0;
  shelf.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragging = true; dsx = e.clientX; dsl = shelf.scrollLeft; moved = 0;
  });
  addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - dsx;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) { shelf.classList.add('is-drag'); shelf.scrollLeft = dsl - dx; }
  });
  addEventListener('pointerup', () => { dragging = false; shelf.classList.remove('is-drag'); });
  shelf.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);

  // tilt on hover
  if (finePointer && !reduce) {
    shelf.addEventListener('pointermove', e => {
      if (dragging) return;
      const art = e.target.closest('.card__art');
      if (!art) return;
      const r = art.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      art.classList.add('is-tilting');
      art.style.setProperty('--ry', (px * 9).toFixed(2) + 'deg');
      art.style.setProperty('--rx', (-py * 9).toFixed(2) + 'deg');
    });
    shelf.addEventListener('pointerout', e => {
      const art = e.target.closest('.card__art');
      if (!art || art.contains(e.relatedTarget)) return;
      art.classList.remove('is-tilting');
      art.style.setProperty('--ry', '0deg');
      art.style.setProperty('--rx', '0deg');
    });
  }

  // the page takes on the colour of whatever record you point at
  let accentTimer;
  shelf.addEventListener('pointerover', e => {
    const li = e.target.closest('.card');
    if (!li) return;
    clearTimeout(accentTimer);
    const r = byId[li.dataset.id];
    setAccent(r.c, r.on);
  });
  shelf.addEventListener('pointerleave', () => { accentTimer = setTimeout(() => { if (!playerOpen) setAccent(); }, 900); });
  shelf.addEventListener('focusin', e => {
    const li = e.target.closest('.card');
    if (li) { const r = byId[li.dataset.id]; setAccent(r.c, r.on); }
  });
  shelf.addEventListener('focusout', () => { if (!playerOpen) setAccent(); });

  /* ---------------------------------------------------------------- player */
  const player = $('#player');
  const screen = $('#playerScreen');
  const tabs = $('#playerTabs');
  const tracksEl = $('#playerTracks');
  let lastFocus = null, current = null, soundWasOn = false;
  const embeddable = location.protocol === 'http:' || location.protocol === 'https:';

  function loadVideo(r, i) {
    const v = r.videos[i];
    const watch = `https://www.youtube.com/watch?v=${v.id}`;
    screen.style.backgroundImage = `url(${thumb(v.id, 'hqdefault')})`;
    if (embeddable) {
      screen.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1"
        title="${esc(r.title)}: ${esc(v.label)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    } else {
      // YouTube refuses embeds on file:// pages, so link out instead
      screen.innerHTML = `<div class="player__fallback"><p>Serve the site over http(s) to play videos here.</p>
        <a class="btn btn--ghost" href="${watch}" target="_blank" rel="noopener">Watch on YouTube ↗</a></div>`;
    }
    $('#playerYT').href = watch;
    $$('button', tabs).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  }

  function openPlayer(id) {
    const r = byId[id];
    if (!r) return;
    if (r.soon) { toast('Nothing out here yet. Shhh.'); return; }
    current = r;
    lastFocus = document.activeElement;
    soundWasOn = Sound.on;
    if (Sound.on) Sound.stop();
    setAccent(r.c, r.on);
    dock.classList.remove('is-on');

    $('#playerNo').textContent = r.kind;
    $('#playerTitle').innerHTML = `${esc(r.title)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}${r.ml ? `<span class="ml" lang="ml">${r.ml}</span>` : ''}`;
    $('#playerFrom').textContent = [r.from ? `From ${r.from}` : '', r.date ? fmtDate(r.date) : '', r.dur].filter(Boolean).join(' · ');
    tabs.innerHTML = r.videos.length > 1
      ? r.videos.map((v, i) => `<button type="button" data-v="${i}">${esc(v.label)}</button>`).join('')
      : '';
    tracksEl.hidden = !r.tracks;
    tracksEl.innerHTML = r.tracks ? r.tracks.map(t => `<li>${esc(t)}</li>`).join('') : '';
    $('#playerCredits').innerHTML = (r.credits || []).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    loadVideo(r, 0);

    player.hidden = false;
    playerOpen = true;
    body.classList.add('no-scroll');
    requestAnimationFrame(() => requestAnimationFrame(() => player.classList.add('is-open')));
    $('#playerClose').focus({ preventScroll: true });
  }

  function closePlayer() {
    if (!playerOpen) return;
    playerOpen = false;
    player.classList.remove('is-open');
    body.classList.remove('no-scroll');
    setTimeout(() => { if (!playerOpen) { player.hidden = true; screen.innerHTML = ''; } }, 450);
    setAccent();
    updateDock();
    if (soundWasOn) Sound.start();
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  tabs.addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (b && current) loadVideo(current, Number(b.dataset.v));
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-play]');
    if (t) openPlayer(t.dataset.play);
  });
  $('#playerClose').addEventListener('click', closePlayer);
  player.addEventListener('click', e => { if (e.target === player) closePlayer(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (playerOpen) closePlayer(); else if (!menu.hidden) setMenu(false); }
    if (e.key === 'Tab' && playerOpen) {
      const f = $$('button, a[href], iframe', player).filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------------------------------------------ dock */
  const dock = $('#dock');
  const hero = $('#top');
  function updateDock() {
    dock.classList.toggle('is-on', !playerOpen && scrollY > hero.offsetHeight * .75);
  }
  addEventListener('scroll', updateDock, { passive: true });
  updateDock();

  /* ---------------------------------------------------------------- reveal */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -5% 0px' });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* ---------------------------------------------------------- quiet list */
  // Front-end only: connect this form to your mailing-list provider.
  const form = $('#quietForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#quietEmail');
    const msg = $('#quietMsg');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
      msg.textContent = 'That email doesn’t look right.';
      input.focus();
      return;
    }
    msg.textContent = 'You’re on the quiet list. Shhh.';
    input.value = '';
  });

  /* ------------------------------------------------------- misc thumbnails */
  $$('img[data-yt]').forEach(guardThumb);
})();
