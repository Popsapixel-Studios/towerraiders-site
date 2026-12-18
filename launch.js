/* Tower Raiders Resurrected - the free demo, launchable from any page.
 *
 * Include it once, anywhere on the page:
 *     <script src="/launch.js" defer></script>
 *
 * It adds the floating PLAY THE DEMO button, downloads demo/game.html with a
 * progress read-out inside the button, and opens the game full screen over the
 * page. Nothing here reaches into the game. Any link on the page pointing at
 * #playdemo or /#playdemo, and anything carrying data-play-demo, launches it
 * in place instead of navigating.
 */
(function () {
  'use strict';

  var GAME = '/demo/game.html';

  /* demo/game.html's size ON DISK. The server sends it compressed, so
     Content-Length is the smaller compressed size while the reader below counts
     bytes AFTER decompression -- which is how an earlier bar read 138 percent.
     Update this number whenever game.html changes; if it is ever stale, the
     clamp below still holds the bar at 99 until the last byte has arrived. */
  var GAME_BYTES = 36624454;

  var CSS = [
    '.trr-float{position:fixed;right:22px;bottom:22px;z-index:60;',
    '  margin-bottom:env(safe-area-inset-bottom,0px);',
    '  transition:opacity .28s ease,transform .28s ease}',
    '.trr-float button{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;',
    '  font:700 15px/1.15 "Chakra Petch",sans-serif;letter-spacing:.03em;text-align:left;',
    '  padding:14px 20px;border-radius:3px;cursor:pointer;',
    '  background:#345BF8;color:#fff;border:1px solid #6E92FF;',
    '  box-shadow:0 10px 30px rgba(0,0,0,.55)}',
    '.trr-float button:hover{background:#2A4BE0}',
    '.trr-float button:disabled{cursor:default}',
    '.trr-float .trr-sub{display:block;font:400 11px/1.3 Archivo,sans-serif;',
    '  letter-spacing:0;color:#C6D6FF;margin-top:2px}',
    '.trr-float .trr-arrow{font-size:17px;line-height:1}',
    '.trr-float .trr-fill{position:absolute;left:0;bottom:0;height:3px;width:0;',
    '  background:#BFD2FF;transition:width .2s}',
    '.trr-float.trr-gone{opacity:0;transform:translateY(14px);pointer-events:none}',
    '@media (max-width:620px){.trr-float{right:14px;left:14px;bottom:14px}',
    '  .trr-float button{width:100%;justify-content:center}}',
    '#trr-stage{position:fixed;inset:0;background:#000;display:none;z-index:70}',
    '#trr-stage iframe{width:100%;height:100%;border:0;display:block}',
    '#trr-fs{position:fixed;top:0;left:50%;transform:translate(-50%,-100%);z-index:72;',
    '  font:14px "Chakra Petch",sans-serif;color:#EDF2FF;background:rgba(14,19,34,.92);',
    '  border:1px solid #3A4766;border-top:0;border-radius:0 0 8px 8px;padding:6px 16px;',
    '  cursor:pointer;transition:transform .25s;display:none}',
    '#trr-fs.trr-show{transform:translate(-50%,0)}',
    '#trr-edge{position:fixed;top:0;left:30%;right:30%;height:5px;z-index:71;display:none}'
  ].join('');

  var LABEL = 'PLAY THE DEMO';
  var SUB = 'free, in your browser';
  var SUB_TOUCH = 'free &mdash; best on a computer';

  var wrap, btn, label, sub, fill, stage, edge, fsBtn, started = false;

  function el(tag, id, cls) {
    var n = document.createElement(tag);
    if (id) n.id = id;
    if (cls) n.className = cls;
    return n;
  }

  function build() {
    var style = el('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    wrap = el('div', 'trr-float', 'trr-float');
    btn = el('button');
    btn.type = 'button';
    btn.innerHTML =
      '<span class="trr-arrow">&#9658;</span>' +
      '<span><span class="trr-label">' + LABEL + '</span>' +
      '<span class="trr-sub">' + SUB + '</span></span>' +
      '<i class="trr-fill"></i>';
    wrap.appendChild(btn);
    document.body.appendChild(wrap);

    label = btn.querySelector('.trr-label');
    sub = btn.querySelector('.trr-sub');
    fill = btn.querySelector('.trr-fill');

    stage = el('div', 'trr-stage');
    edge = el('div', 'trr-edge');
    fsBtn = el('button', 'trr-fs');
    fsBtn.type = 'button';
    fsBtn.textContent = 'Full screen';
    document.body.appendChild(stage);
    document.body.appendChild(edge);
    document.body.appendChild(fsBtn);

    /* A phone can play it, but it is a mouse-and-keyboard game and saying so up
       front beats a bad first two minutes. */
    if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches)
      sub.innerHTML = SUB_TOUCH;

    /* Arrived from the free-mission email: ?unlock=CODE. The GAME checks the code
       against the one it made in this browser (it reads this page's address once it
       is running); here the button only says why the visitor is here. */
    /* A code is the demo's own nine letters and digits. Anything else -- Kit leaving
       {{ subscriber.unlock_code }} unfilled, say -- is taken off the address before the
       game can read it, because the game would call it a code from another browser. */
    var uq = new URLSearchParams(location.search), uc = String(uq.get('unlock') || '').trim();
    if (uq.has('unlock') && !/^[A-Za-z0-9]{6,12}$/.test(uc)) {
      uq.delete('unlock');
      var us = uq.toString();
      try { history.replaceState(null, '', location.pathname + (us ? '?' + us : '') + location.hash); } catch (e) {}
    }
    if (/[?&]unlock=/.test(location.search)) {
      label.textContent = 'UNLOCK YOUR FREE MISSION';
      sub.textContent = 'press to play \u2014 Mission 04 unlocks';
    }

    btn.addEventListener('click', start);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href$="#playdemo"],[data-play-demo]');
      if (!a) return;
      e.preventDefault();
      start();
    });
  }

  function isFull() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function goFull() {
    var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
    if (f && !isFull()) {
      try { var p = f.call(d); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
  }

  function show(pct) {
    fill.style.width = pct + '%';
    sub.textContent = 'loading ' + pct + '%';
  }

  async function fetchWithProgress() {
    var r = await fetch(GAME, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var enc = (r.headers.get('Content-Encoding') || '').toLowerCase(),
        len = +r.headers.get('Content-Length') || 0,
        total = GAME_BYTES || ((!enc || enc === 'identity') ? len : 0);
    if (!r.body || !r.body.getReader) { show(100); return await r.blob(); }
    var rd = r.body.getReader(), parts = [], got = 0;
    for (;;) {
      var c = await rd.read();
      if (c.done) break;
      parts.push(c.value);
      got += c.value.length;
      if (total) show(Math.min(99, Math.floor(got / total * 100)));   // 100 only when done
      else sub.textContent = 'loading ' + (got / 1048576).toFixed(0) + ' MB';
    }
    show(100);
    return new Blob(parts, { type: 'text/html' });
  }

  function launch(blob) {
    var f = document.createElement('iframe');
    f.title = 'Tower Raiders Resurrected - Free Demo';
    f.allow = 'fullscreen; autoplay';
    f.src = URL.createObjectURL(blob);
    stage.appendChild(f);
    stage.style.display = 'block';
    edge.style.display = 'block';
    fsBtn.style.display = 'block';
    wrap.classList.add('trr-gone');
    document.documentElement.style.overflow = 'hidden';
    f.addEventListener('load', function () { f.focus(); });
    document.title = 'Tower Raiders Resurrected - Free Demo';
  }

  async function start() {
    if (started) return;
    started = true;
    goFull();                              // needs the click, so it goes first
    btn.disabled = true;
    label.textContent = 'LOADING';
    sub.textContent = 'starting';
    try {
      launch(await fetchWithProgress());
    } catch (e) {
      started = false;
      btn.disabled = false;
      label.textContent = 'TRY AGAIN';
      sub.textContent = 'the demo could not be loaded';
      fill.style.width = '0';
    }
  }

  /* Out of full screen (Esc), a small tab at the top edge puts it back. It slides
     away after a few seconds so it never sits on the game, and comes back when the
     pointer touches the middle of the top edge. */
  var hideT = 0;
  function peek() {
    if (stage.style.display !== 'block' || isFull()) return;
    fsBtn.classList.add('trr-show');
    clearTimeout(hideT);
    hideT = setTimeout(function () { fsBtn.classList.remove('trr-show'); }, 3000);
  }

  function wire() {
    build();
    fsBtn.addEventListener('click', function () {
      goFull();
      fsBtn.classList.remove('trr-show');
      var f = stage.querySelector('iframe');
      if (f) f.focus();
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        if (isFull()) fsBtn.classList.remove('trr-show'); else peek();
      });
    });
    edge.addEventListener('mouseenter', peek);  // the iframe swallows mouse moves; this strip does not
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
