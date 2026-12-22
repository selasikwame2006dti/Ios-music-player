(function () {
  'use strict';
  var TA = window.__TAURI__ || {};
  var TE = TA.event, TW = TA.window;
  var win = TW && TW.getCurrentWindow ? TW.getCurrentWindow() : null;
  var $ = function (id) { return document.getElementById(id); };
  var mini = $('mini'), art = $('miniArt'), artImg = $('miniArtImg'), artPh = $('miniArtPh');
  var titleEl = $('miniTitle'), artistEl = $('miniArtist'), timeEl = $('miniTime');
  var progress = $('miniProgress'), fill = $('miniFill'), playBtn = $('miniPlay');
  var state = { title: 'Tunebox', artist: 'Not playing', album: '', playing: false, radio: false, position: 0, duration: 0, art: '', artKey: '', tint: '245, 158, 11' };
  var lastArtKey = null, lastTint = '', baseAt = 0, basePos = 0, clockTimer = null;
  var playIcon = '<svg class="ic-play" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.1v13.8a1 1 0 0 0 1.5.8l10.8-6.9a1 1 0 0 0 0-1.6L9.5 4.3A1 1 0 0 0 8 5.1"/></svg>';
  var pauseIcon = '<svg class="ic-pause" viewBox="0 0 24 24"><rect fill="currentColor" x="6" y="5" width="4" height="14" rx="1"/><rect fill="currentColor" x="14" y="5" width="4" height="14" rx="1"/></svg>';

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    var m = Math.floor(s / 60), sec = s % 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function send(action, extra) {
    if (!TE || !TE.emitTo) return;
    var payload = { action: action };
    if (extra) Object.keys(extra).forEach(function (k) { payload[k] = extra[k]; });
    try { var p = TE.emitTo('main', 'tb-widget:cmd', payload); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ }
  }
  function currentPos() {
    if (!state.playing || state.radio || !state.duration) return state.position;
    var p = basePos + (Date.now() - baseAt) / 1000;
    return Math.max(0, Math.min(state.duration, p));
  }
  function paintProgress() {
    if (state.radio) {
      progress.classList.add('live');
      progress.setAttribute('aria-valuenow', '100');
      fill.style.width = '100%';
      timeEl.textContent = 'LIVE';
      return;
    }
    progress.classList.remove('live');
    var dur = state.duration || 0, pos = currentPos();
    var pct = dur > 0 ? Math.max(0, Math.min(100, pos / dur * 100)) : 0;
    fill.style.width = pct.toFixed(2) + '%';
    progress.setAttribute('aria-valuenow', String(Math.round(pct)));
    timeEl.textContent = dur > 0 ? fmt(pos) + ' / ' + fmt(dur) : '0:00';
  }
  function paintArt() {
    if (lastArtKey === state.artKey) return;
    lastArtKey = state.artKey;
    if (state.art) {
      artImg.hidden = false;
      artPh.hidden = true;
      artImg.onerror = function () {
        artImg.hidden = true; artPh.hidden = false;
        artPh.textContent = (state.title || '♪').trim().charAt(0).toUpperCase() || '♪';
      };
      artImg.src = state.art;
    } else {
      artImg.hidden = true;
      artImg.removeAttribute('src');
      artPh.hidden = false;
      artPh.textContent = (state.title || '♪').trim().charAt(0).toUpperCase() || '♪';
    }
  }
  function apply(s) {
    if (!s || typeof s !== 'object') return;
    state = {
      title: String(s.title || 'Tunebox'),
      artist: String(s.artist || (s.album ? s.album : '')),
      album: String(s.album || ''),
      playing: !!s.playing,
      radio: !!s.radio,
      position: +s.position || 0,
      duration: +s.duration || 0,
      art: s.art || '',
      artKey: String(s.artKey || ''),
      tint: String(s.tint || '245, 158, 11')
    };
    basePos = state.position;
    baseAt = Date.now();
    titleEl.textContent = state.title;
    titleEl.title = state.title + (state.album && state.album !== state.title ? ' — ' + state.album : '');
    artistEl.textContent = state.artist || state.album || '';
    artistEl.title = artistEl.textContent;
    playBtn.classList.toggle('playing', state.playing);
    playBtn.title = state.playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', playBtn.title);
    if (state.tint && state.tint !== lastTint) {
      lastTint = state.tint;
      document.documentElement.style.setProperty('--tint', state.tint);
    }
    paintArt();
    paintProgress();
  }

  playBtn.addEventListener('click', function () { send('toggle'); });
  $('miniNext').addEventListener('click', function () { send('next'); });
  $('miniPrev').addEventListener('click', function () { send('prev'); });
  $('miniOpen').addEventListener('click', function () { send('restore'); });
  $('miniClose').addEventListener('click', function () { send('hide'); });

  function seekFromEvent(e) {
    if (state.radio || !state.duration) return;
    var r = progress.getBoundingClientRect();
    if (!r.width) return;
    var frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    basePos = frac * state.duration;
    baseAt = Date.now();
    state.position = basePos;
    paintProgress();
    send('seek', { fraction: frac, time: basePos });
  }
  progress.addEventListener('click', seekFromEvent);
  progress.addEventListener('keydown', function (e) {
    if (state.radio || !state.duration) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      var step = (e.key === 'ArrowRight' ? 1 : -1) * Math.min(10, state.duration * 0.1);
      var pos = Math.max(0, Math.min(state.duration, currentPos() + step));
      basePos = pos; baseAt = Date.now(); state.position = pos; paintProgress();
      send('seek', { time: pos, fraction: pos / state.duration });
    }
  });

  // Drag the widget from any non-button area (the art, title, or empty space).
  function dragStart(e) {
    if (e.button !== 0 || e.target.closest('button, .mini-progress')) return;
    if (win && win.startDragging) { try { win.startDragging().catch(function () {}); } catch (err) { /* ignore */ } }
  }
  mini.addEventListener('mousedown', dragStart);
  mini.addEventListener('dblclick', function (e) {
    if (e.target.closest('button, .mini-progress')) return;
    send('restore');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); send('toggle'); }
    else if (e.key === 'Escape') send('hide');
  });

  // Keep the progress bar moving smoothly between state updates from the main window.
  clockTimer = setInterval(paintProgress, 250);

  if (TE && TE.listen) {
    try {
      var lp = TE.listen('tb-widget:state', function (ev) { apply(ev && ev.payload); });
      if (lp && lp.catch) lp.catch(function () {});
    } catch (e) { /* ignore */ }
    var ready = function () {
      try { var p = TE.emitTo('main', 'tb-widget:ready', {}); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ }
    };
    ready();
    setTimeout(ready, 500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ready(); });
  }
})();
