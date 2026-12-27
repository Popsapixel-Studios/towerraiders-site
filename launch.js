/* Tower Raiders Resurrected - the free demo, launchable from any page.
 *
 * Include it once, anywhere on the page:
 *     <script src="/launch.js" defer></script>
 *
 * It adds the floating PLAY THE DEMO button, opens demo/game.html in a hidden
 * frame with a progress read-out inside the button while its art arrives, and then
 * shows the game full screen over the page. Nothing here reaches into the game. Any link on the page pointing at
 * #playdemo or /#playdemo, and anything carrying data-play-demo, launches it
 * in place instead of navigating.
 */
(function () {
  'use strict';

  var GAME = '/demo/game.html';

  var CSS = [
    /* Centred, not tucked in a corner: bottom-right is where chat widgets and
       cookie notices live and people have learned to ignore it. */
    '.trr-float{position:fixed;left:50%;transform:translateX(-50%);bottom:22px;z-index:60;',
    '  margin-bottom:env(safe-area-inset-bottom,0px);',
    '  transition:opacity .28s ease,transform .28s ease}',
    '.trr-float button{position:relative;overflow:hidden;display:flex;align-items:center;gap:16px;',
    '  font:700 29px/1.15 "Chakra Petch",sans-serif;letter-spacing:.03em;text-align:left;',
    '  padding:15px 46px;border-radius:999px;cursor:pointer;',
    '  background:#345BF8;color:#fff;border:1px solid #6E92FF;',
    '  box-shadow:0 10px 30px rgba(0,0,0,.55)}',
    '.trr-float button:hover{background:#2A4BE0}',
    /* A neon glow that breathes. It is a blurred halo on a layer behind the
       button, and only its opacity animates, so the browser composites it
       rather than repainting a box-shadow 60 times a second. */
    '.trr-float button{z-index:1}',
    '.trr-float::before{content:"";position:absolute;inset:3px;border-radius:999px;',
    '  box-shadow:0 0 26px 7px rgba(92,132,255,.95);opacity:.22;pointer-events:none;',
    '  animation:trr-glow 2.2s ease-in-out infinite}',
    '@keyframes trr-glow{0%,100%{opacity:.20}50%{opacity:.92}}',
    '.trr-float.trr-gone::before{animation:none}',
    '@media (prefers-reduced-motion:reduce){.trr-float::before{animation:none;opacity:.35}}',
    '.trr-float button:disabled{cursor:default}',
    '.trr-float .trr-sub,.trr-float .trr-top{display:block;text-align:center;',
    '  font:italic 600 26px/1.3 Archivo,sans-serif;letter-spacing:0;color:#F6F8FF}',
    '.trr-float .trr-top{margin-bottom:1px}',
    '.trr-float .trr-sub{margin-top:1px}',
    '.trr-float .trr-label{display:block;text-align:center}',
    '.trr-float .trr-arrow{font-size:32px;line-height:1}',
    /* The pill has no straight edge to hang a progress bar on, so the fill
       sweeps across the whole button instead, behind the label. */
    '.trr-float button > span{position:relative;z-index:1}',
    '.trr-float .trr-fill{position:absolute;left:0;top:0;bottom:0;width:0;z-index:0;',
    '  background:rgba(255,255,255,.26);transition:width .2s}',
    '.trr-float.trr-gone{opacity:0;transform:translate(-50%,14px);pointer-events:none}',
    /* Three sizes. This button is the page's most important control, so it is big
       on a desktop. A portrait phone gives it the full width already, where side
       padding only squeezes the type, so that is cut back and the type grows instead.
       A phone held sideways is barely 390px tall, so there it steps back down rather
       than taking a third of the screen. */
    '@media (max-width:620px){.trr-float{right:14px;left:14px;bottom:14px;transform:none}',
    '  .trr-float button{width:100%;justify-content:center;',
    '    font-size:24px;padding:12px 14px;gap:13px}',
    '  .trr-float .trr-arrow{font-size:26px}',
    '  .trr-float .trr-sub,.trr-float .trr-top{font-size:21px}}',
    '@media (max-width:620px){.trr-float.trr-gone{transform:translateY(14px)}}',
    /* Wide screens: the content column is capped at 1060px, so there is a gutter
       either side. Past 1670px that gutter is wide enough to hold the button, so it
       moves there -- vertically centred, over the background art, never covering the
       page. Its width is whatever the gutter can spare (to a 480px cap) and the type
       is set in cqw so it tracks the button's own width, not the viewport's. Below
       1670px the gutter is too narrow to be legible, so it stays bottom-centred. */
    '@media (min-width:1670px){',
    '  .trr-float{left:auto;right:24px;top:50%;bottom:auto;',
    '    transform:translateY(-50%);container-type:inline-size;',
    '    width:min(480px,calc((100vw - 1060px)/2 - 48px))}',
    '  .trr-float.trr-gone{transform:translate(14px,-50%)}',
    '  .trr-float button{width:100%;justify-content:center;',
    '    font-size:6.05cqw;padding:3.1cqw 4cqw;gap:3.3cqw}',
    '  .trr-float .trr-arrow{font-size:6.7cqw}',
    '  .trr-float .trr-sub,.trr-float .trr-top{font-size:5.4cqw}}',
    '@media (min-width:621px) and (max-height:500px){',
    '  .trr-float button{font-size:22px;padding:11px 34px;gap:12px}',
    '  .trr-float .trr-arrow{font-size:24px}',
    '  .trr-float .trr-sub,.trr-float .trr-top{font-size:20px}}',
    '#trr-stage{position:fixed;inset:0;background:#000;display:none;z-index:70}',
    '#trr-stage iframe{width:100%;height:100%;border:0;display:block}',
    '#trr-fs{position:fixed;top:0;left:50%;transform:translate(-50%,-100%);z-index:72;',
    '  font:14px "Chakra Petch",sans-serif;color:#EDF2FF;background:rgba(14,19,34,.92);',
    '  border:1px solid #3A4766;border-top:0;border-radius:0 0 8px 8px;padding:6px 16px;',
    '  cursor:pointer;transition:transform .25s;display:none}',
    '#trr-fs.trr-show{transform:translate(-50%,0)}',
    '#trr-edge{position:fixed;top:0;left:30%;right:30%;height:5px;z-index:71;display:none}',
    '.trr-note{position:fixed;left:50%;top:18px;transform:translate(-50%,-140%);z-index:65;',
    '  max-width:min(560px,calc(100vw - 28px));box-sizing:border-box;',
    '  font:400 14px/1.45 Archivo,sans-serif;color:#EDF2FF;',
    '  background:#13203F;border:1px solid #6E92FF;border-radius:4px;padding:13px 18px;',
    '  box-shadow:0 12px 34px rgba(0,0,0,.6);transition:transform .35s ease,opacity .35s ease;opacity:0}',
    '.trr-note b{font-family:"Chakra Petch",sans-serif;letter-spacing:.02em}',
    '.trr-note.trr-in{transform:translate(-50%,0);opacity:1}'
  ].join('');

  var TOP = 'no account, no installer';
  var LABEL = 'PLAY THE FREE DEMO';
  var SUB = 'on your PC or your phone';

  /* Shared with the game. The channel carries three messages:
       {type:'ping'}            - is a demo running in this browser?
       {type:'here'}            - the game's reply
       {type:'unlock', code}    - a confirmed subscriber just landed
     BroadcastChannel never echoes to its own sender, so the page asking
     never answers itself. */
  var CHANNEL = 'trr';

  var wrap, btn, label, sub, top, fill, stage, edge, fsBtn, started = false;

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
      '<span><span class="trr-top">' + TOP + '</span>' +
      '<span class="trr-label">' + LABEL + '</span>' +
      '<span class="trr-sub">' + SUB + '</span></span>' +
      '<i class="trr-fill"></i>';
    wrap.appendChild(btn);
    document.body.appendChild(wrap);

    label = btn.querySelector('.trr-label');
    top = btn.querySelector('.trr-top');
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

  /* Landscape only. A browser will hold the orientation only while the page is full
     screen, and only some will (Android yes, iPhone never), so this asks each time the
     page goes full screen and takes no for an answer; the game's own turn-sideways card
     covers the rest. */
  function lockLandscape() {
    try {
      var o = screen.orientation;
      if (o && o.lock && isFull()) { var p = o.lock('landscape'); if (p && p.catch) p.catch(function () {}); }
    } catch (e) {}
  }

  function show(pct) {
    fill.style.width = pct + '%';
    sub.textContent = pct + '%';
  }

  /* The demo is a SPLIT build: game.html is about 2 MB and its art is some 700
     files in demo/assets/, so the browser and the host cache each picture on its own
     and an update re-sends only what changed. It is opened in place -- a page made
     from a blob has no folder to find assets/... in -- and kept laid out but
     invisible while the art arrives (display:none would boot the game in a 0x0
     window, and the title planet is built from that size). The bar follows the
     game's own count of images loaded, window.TRR_BOOT, which boot.js keeps; same
     origin, so it can be read. It gives up after about a minute with no progress. */
  function loadGame() {
    return new Promise(function (resolve, reject) {
      var f = document.createElement('iframe');
      f.title = 'Tower Raiders Resurrected - Free Demo';
      f.allow = 'fullscreen; autoplay';
      /* A FRESH COPY EVERY TIME. Cloudflare sits in front of this site and keeps the game
         page for up to four hours, so after a publish players went on getting the old
         game -- Jason's phone did, the morning after the mobile build. The query makes
         each load ask past that copy. The page is 2.3 MB; the art in demo/assets/ is
         unaffected and stays cached. */
      f.src = GAME + '?t=' + Date.now();
      stage.appendChild(f);
      stage.style.visibility = 'hidden';
      stage.style.display = 'block';
      var last = -1, still = 0;
      var t = setInterval(function () {
        var b = null;
        try { b = f.contentWindow && f.contentWindow.TRR_BOOT; } catch (e) {}
        if (b && b.got !== last) { last = b.got; still = 0; }
        else if (++still > 400) {
          clearInterval(t); f.remove();
          stage.style.display = 'none'; stage.style.visibility = '';
          reject(new Error(b ? 'stalled' : 'no game')); return;
        }
        if (!b) return;
        show(Math.min(99, Math.floor(b.got / b.total * 100)));
        if (b.got >= b.total) { clearInterval(t); show(100); resolve(f); }
      }, 150);
    });
  }

  function launch(f) {
    stage.style.visibility = '';
    stage.style.display = 'block';
    edge.style.display = 'block';
    fsBtn.style.display = 'block';
    wrap.classList.add('trr-gone');
    document.documentElement.style.overflow = 'hidden';
    f.focus();
    document.title = 'Tower Raiders Resurrected - Free Demo';
  }

  async function start() {
    if (started) return;
    started = true;
    goFull();                              // needs the click, so it goes first
    btn.disabled = true;
    top.style.visibility = 'hidden';     /* the pitch is done; it is loading now */
    label.textContent = 'LOADING';
    sub.textContent = 'starting';
    try {
      launch(await loadGame());
    } catch (e) {
      started = false;
      btn.disabled = false;
      top.style.visibility = '';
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

  /* A confirmed subscriber comes back from Kit at /?confirmed=1. This URL carries
     NO unlock: Kit cannot merge the code into a redirect, so anything this link
     could grant would be granted to anyone who shared it. The code from the email
     stays the only key. All this does is wake a demo that is already running into
     its code-entry state and tell the player where to type. A browser cannot raise
     another tab to the front, so when a game is already open the honest move is to
     say so. */
  function returnFromConfirm() {
    if (!/[?&]confirmed=1\b/.test(location.search)) return;

    var bc = null, alive = false;
    try { bc = new BroadcastChannel(CHANNEL); } catch (e) {}
    if (bc) {
      bc.onmessage = function (e) { if (e.data && e.data.type === 'here') alive = true; };
      bc.postMessage({ type: 'confirmed' });
      bc.postMessage({ type: 'ping' });
    }
    setTimeout(function () { notice(alive); }, 450);

    /* Keep the address bar clean so a reload does not replay this. */
    if (history.replaceState)
      history.replaceState(null, '', location.pathname + location.hash);
  }

  function notice(gameIsOpen) {
    var n = el('div', null, 'trr-note');
    n.innerHTML = gameIsOpen
      ? '<b>Confirmed, Commander.</b> Your demo is still open in another tab &mdash; ' +
        'switch back to it and enter the code from the email.'
      : '<b>Confirmed, Commander.</b> Start the demo below, then enter the code from the email.';
    document.body.appendChild(n);
    requestAnimationFrame(function () { n.classList.add('trr-in'); });
    setTimeout(function () { n.classList.remove('trr-in'); }, 12000);
  }

  function wire() {
    build();
    returnFromConfirm();
    fsBtn.addEventListener('click', function () {
      goFull();
      fsBtn.classList.remove('trr-show');
      var f = stage.querySelector('iframe');
      if (f) f.focus();
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        if (isFull()) { fsBtn.classList.remove('trr-show'); lockLandscape(); } else peek();
      });
    });
    edge.addEventListener('mouseenter', peek);  // the iframe swallows mouse moves; this strip does not
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
