/*
 * Tunebox — a local-files music player that runs in the browser.
 * Classic script (no modules) so it also works when opened straight from disk (file://).
 */
(function () {
  'use strict';

  var AUDIO_EXT = ['mp3', 'm4a', 'm4b', 'aac', 'mp4', 'wav', 'aif', 'aiff', 'flac', 'ogg', 'oga', 'opus', 'webm', 'caf'];
  var IMG_EXT = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  var PALETTE = [
    ['#ff8a4c', '#e8366b'], ['#5b8cff', '#8e4dff'], ['#22c1a1', '#2a7bd6'], ['#f7b733', '#fc4a1a'],
    ['#ec6ead', '#7650c9'], ['#43cea2', '#185a9d'], ['#ff6e7f', '#bf5ae0'], ['#c79a5b', '#7a4b2a']
  ];
  var IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // iPhone/iPad: stop Safari zooming in on its own (when typing, and after turning the phone).
  // iOS still lets people pinch to zoom with this setting, so it doesn't take that away.
  if (IS_IOS) {
    var vpMeta = document.querySelector('meta[name="viewport"]');
    var VP = 'width=device-width, initial-scale=1, viewport-fit=cover';
    if (vpMeta) vpMeta.setAttribute('content', VP + ', maximum-scale=1');
    var resetZoom = function () {
      if (!vpMeta) return;
      vpMeta.setAttribute('content', VP + ', maximum-scale=1, minimum-scale=1');
      setTimeout(function () { vpMeta.setAttribute('content', VP + ', maximum-scale=1'); }, 300);
    };
    window.addEventListener('orientationchange', resetZoom);
    if (window.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', resetZoom);
  }
  var IS_ANDROID = /Android/i.test(navigator.userAgent);
  var IS_PHONE = IS_IOS || IS_ANDROID;
  // True inside the Tauri desktop/Android shell (the website stays a normal PWA).
  var IS_TAURI = !!(window.__TAURI_INTERNALS__ || window.__TAURI__);
  // iPhone and the native Android app can only pick songs, not folders.
  var PICK_SONGS_ONLY = IS_IOS || (IS_ANDROID && IS_TAURI);

  // Where the hosted site points people to get a native build. The release
  // workflow uploads these exact file names, so the links stay stable.
  var RELEASES = 'https://github.com/selasikwame2006dti/Ios-music-player/releases/latest/download/';
  var ICON_ANDROID = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 9h12v10a2 2 0 0 1-2 2h-1v2a1.2 1.2 0 0 1-2.4 0v-2H9.4v2A1.2 1.2 0 0 1 7 23v-2H6a2 2 0 0 1-2-2V9m-1 0a1.2 1.2 0 0 1 2.4 0v6a1.2 1.2 0 0 1-2.4 0V9m14 0a1.2 1.2 0 0 1 2.4 0v6a1.2 1.2 0 0 1-2.4 0V9M8.4 3.2 7.5 1.6a.5.5 0 0 1 .9-.5l.9 1.6a6 6 0 0 1 5.4 0l.9-1.6a.5.5 0 1 1 .9.5l-.9 1.6A5 5 0 0 1 18 7H6a5 5 0 0 1 2.4-3.8M9 5.4a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4m6 0a.7.7 0 1 0 0-1.4.7.7 0 0 0 0 1.4"/></svg>';
  var ICON_APPLE = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.9-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.9-3-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.8 1.1 9 .7 1.1 1.6 2.3 2.8 2.2 1.1 0 1.5-.7 2.9-.7s1.7.7 2.9.7 1.9-1.1 2.7-2.1c.8-1.2 1.1-2.3 1.2-2.4-.1 0-2.2-.9-2.2-3.4M14.1 5.6c.6-.8 1-1.8.9-2.9-.9 0-2 .6-2.6 1.4-.6.7-1.1 1.8-.9 2.8 1 .1 2-.5 2.6-1.3"/></svg>';
  var ICON_LINUX = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2c-2.2 0-3.4 1.9-3.3 4.2 0 .6-.1 1.2-.1 1.7-.6 1-1.6 1.8-2.2 3-.8 1.6-.6 2.7-1.1 4-.3.9-.9 1.5-.9 2.2 0 .8 1.2 1.3 1.8 2.1.5.7.6 1.6 1.6 2.1 1.3.6 3.4.3 4.2.3s2.9.3 4.2-.3c1-.5 1.1-1.4 1.6-2.1.6-.8 1.8-1.3 1.8-2.1 0-.7-.6-1.3-.9-2.2-.5-1.3-.3-2.4-1.1-4-.6-1.2-1.6-2-2.2-3 0-.5-.1-1.1-.1-1.7C15.4 3.9 14.2 2 12 2m-1.5 3.2c.4 0 .7.4.7.9s-.3.9-.7.9-.7-.4-.7-.9.3-.9.7-.9m3 0c.4 0 .7.4.7.9s-.3.9-.7.9-.7-.4-.7-.9.3-.9.7-.9M12 7.6c.9 0 2 .5 2 1s-.9.8-2 .8-2-.3-2-.8.9-1 2-1m-1.6 9.1c-.6 0-1.1-.5-1.4-1.1-.2-.4.1-.6.5-.5.4.1.7.4 1.4.4s1-.3 1.4-.4c.4-.1.7.1.5.5-.3.6-.8 1.1-1.4 1.1l-1 .2z"/></svg>';
  var ICON_WINDOWS = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 5.2 10.4 4v7.4H3V5.2m8.6-1.4L21 2.3v9.1h-9.4V3.8M3 12.6h7.4V20L3 18.8v-6.2m8.6 0H21v9.1l-9.4-1.5v-7.6"/></svg>';

  // Native builds we publish, with the file name each one lands on.
  var BUILDS = [
    { key: 'android', name: 'Android', note: 'APK for phones &amp; tablets', icon: ICON_ANDROID, file: 'Tunebox-android.apk' },
    { key: 'mac', name: 'macOS', note: 'Apple silicon &amp; Intel', icon: ICON_APPLE, file: 'Tunebox-macos-universal.dmg' },
    { key: 'windows', name: 'Windows', note: 'Installer for Windows 10/11', icon: ICON_WINDOWS, file: 'Tunebox-windows-x64-setup.exe' },
    { key: 'linux', name: 'Linux', note: 'AppImage for most distros', icon: ICON_LINUX, file: 'Tunebox-linux-x86_64.AppImage' }
  ];

  // Which build suits the browser we're running in ('' when we can't tell).
  function deviceBuild() {
    var ua = navigator.userAgent;
    if (/Android/i.test(ua)) return 'android';
    if (/CrOS/i.test(ua)) return 'android';
    if (/Windows/i.test(ua)) return 'windows';
    if (!IS_IOS && /Mac OS X|Macintosh/i.test(ua)) return 'mac';
    if (/Linux|X11/i.test(ua)) return 'linux';
    return '';
  }

  var ICON_NOTE = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.1v13.8a1 1 0 0 0 1.5.8l10.8-6.9a1 1 0 0 0 0-1.6L9.5 4.3A1 1 0 0 0 8 5.1"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24"><rect fill="currentColor" x="6" y="5" width="4" height="14" rx="1"/><rect fill="currentColor" x="14" y="5" width="4" height="14" rx="1"/></svg>';
  var ICON_SHUFFLE = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4zm.3 9.4-1.4 1.4 3.1 3.1-2 2.1H20v-5.5l-2 2z"/></svg>';

  function $(id) { return document.getElementById(id); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* ------------------------------ state ------------------------------ */

  var state = {
    tracks: [],
    byId: new Map(),
    byPath: new Map(),
    folderImages: new Map(),   // dir path -> { file, score }
    folders: [],
    view: 'songs',             // songs | albums | artists | queue | album | artist
    parentView: 'songs',
    detail: null,              // album key or artist name for detail views
    filter: '',
    sort: { key: 'default', dir: 1 },
    list: null,                // cached ids for the current list view
    albums: null,              // cached album groups
    queue: [],
    originalQueue: [],
    qIndex: -1,
    shuffle: false,
    repeat: 'off',             // off | all | one
    current: null,
    selectedId: null,
    stage: false,              // Now Playing stage shown in the centre
    inspTab: 'queue',          // queue | lyrics
    lrcFiles: new Map(),       // "folder/name" (lower case, no extension) -> .lrc File
    lyrics: null               // { lines: [{t, text}], synced: bool } for the current track
  };
  var nextId = 1;

  var settings = loadSettings();
  // live radio (see the Radio section); defined early because the player checks it everywhere
  var radio = { on: false, station: null, list: [], idx: -1, song: null, el: null, fx: null, plain: null, src: null, meta: null, genre: 'foryou', results: [], loading: false, q: '' };
  state.shuffle = !!settings.shuffle;
  state.repeat = settings.repeat || 'off';

  function loadSettings() {
    try { return JSON.parse(localStorage.getItem('tunebox.settings') || '{}'); } catch (e) { return {}; }
  }
  function saveSettings() {
    settings.shuffle = state.shuffle;
    settings.repeat = state.repeat;
    settings.volume = vol;
    settings.muted = muted;
    try { localStorage.setItem('tunebox.settings', JSON.stringify(settings)); } catch (e) { storageFull(); }
  }

  /* ------------------------------ helpers ------------------------------ */

  function extOf(name) {
    var i = name.lastIndexOf('.');
    return i < 0 ? '' : name.slice(i + 1).toLowerCase();
  }

  // Some Android file providers hand over files without an extension. Fall back
  // to the MIME type the picker reported for them.
  function extFromMime(type) {
    var map = {
      'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a',
      'audio/aac': 'aac', 'audio/flac': 'flac', 'audio/x-flac': 'flac', 'audio/wav': 'wav',
      'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/aiff': 'aiff', 'audio/x-aiff': 'aiff',
      'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/webm': 'webm'
    };
    return map[String(type || '').split(';')[0].trim().toLowerCase()] || '';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtTime(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    s = Math.floor(s);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  }
  function fmtLong(s) {
    var m = Math.round(s / 60);
    if (m < 1) return 'under a minute';
    if (m < 60) return m + ' min';
    return Math.floor(m / 60) + ' hr ' + (m % 60) + ' min';
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function hashIdx(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h) % PALETTE.length;
  }
  function hexRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function initials(s) {
    var w = s.replace(/^the\s+/i, '').split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase();
  }
  // one shared collator: building one per comparison made sorting big libraries ~20× slower
  var collator = window.Intl && Intl.Collator ? new Intl.Collator(undefined, { sensitivity: 'base', numeric: true }) : null;
  function cmpStr(a, b) {
    return collator ? collator.compare(a, b) : a.localeCompare(b);
  }
  function sortName(s) { return s.replace(/^the\s+/i, ''); }
  function shuffleArr(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function throttle(fn, ms) {
    var t = null, pending = false;
    return function () {
      if (t) { pending = true; return; }
      fn();
      t = setTimeout(function () { t = null; if (pending) { pending = false; fn(); } }, ms);
    };
  }
  function debounce(fn, ms) {
    var t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  var toastTimer;
  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 3200);
  }
  function setStatus(msg) { $('scanStatus').textContent = msg || ''; }
  // Background work (reading tags, saving songs) gives way to the music and the screen:
  // on phones it runs slower while a song plays, and pauses while the app is in the background.
  function sleepMs(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function breathe() {
    var playing = typeof audio !== 'undefined' && audio && !audio.paused;
    var ms = IS_PHONE ? (playing ? 60 : 12) : (playing ? 8 : 0);
    if (document.hidden) ms = Math.max(ms, IS_PHONE ? 400 : 50);
    if (window.requestIdleCallback && !document.hidden) {
      return new Promise(function (r) { setTimeout(function () { requestIdleCallback(function () { r(); }, { timeout: 300 }); }, ms); });
    }
    return sleepMs(ms);
  }

  /* ------------------------------ library ------------------------------ */

  function cleanFileTitle(name) {
    var base = name.replace(/\.[^.]+$/, '');
    return base.replace(/^\d{1,2}[-.]\d{1,3}[\s._-]+/, '').replace(/^\d{1,3}[\s._-]+(?=\D)/, '').replace(/_/g, ' ').trim() || base;
  }

  function makeTrack(file, path, ext) {
    var parts = path.split('/');
    var name = parts[parts.length - 1];
    var dir = parts.slice(0, -1).join('/');
    var title = cleanFileTitle(name);
    var artist = parts.length >= 3 ? parts[parts.length - 3] : '';
    var album = parts.length >= 2 ? parts[parts.length - 2] : '';
    // "Artist - Title.mp3" beats guessing the artist from folder names
    if (title.indexOf(' - ') > 0) {
      artist = title.slice(0, title.indexOf(' - ')).trim();
      title = title.slice(title.indexOf(' - ') + 3).trim();
    }
    var tn = /^(\d{1,3})[\s._-]/.exec(name);
    return {
      id: nextId++,
      file: file,
      path: path,
      dir: dir,
      ext: ext,
      title: title,
      artist: artist || 'Unknown Artist',
      album: album || 'Unknown Album',
      albumArtist: '',
      track: tn ? parseInt(tn[1], 10) : 0,
      disc: 0,
      year: 0,
      genre: '',
      bpm: 0,
      duration: 0,
      tagged: false,
      broken: false,
      albumKey: ''
    };
  }

  function computeAlbumKey(t) {
    t.albumKey = t.album.toLowerCase() + '\u0001' + (t.albumArtist ? t.albumArtist.toLowerCase() : t.dir);
  }

  function imageScore(name) {
    var n = name.toLowerCase();
    if (/^(cover|folder|front)\./.test(n)) return 3;
    if (/^albumart.*large/.test(n)) return 2;
    if (/(cover|front|folder|albumart)/.test(n)) return 1;
    return 0;
  }

  // match a picked file to a song that's waiting to be reconnected, by its last folders + file name
  var offlineIdx = null;
  function pathTail(p, k) { var a = p.toLowerCase().split('/'); return a.length > k ? a.slice(-k).join('/') : null; }
  function matchOffline(e) {
    if (offlineIdx === null) {
      offlineIdx = { 3: new Map(), 2: new Map() };
      state.tracks.forEach(function (t) {
        if (!t.offline) return;
        [3, 2].forEach(function (k) {
          var key = pathTail(t.path, k);
          if (!key) return;
          offlineIdx[k].set(key, offlineIdx[k].has(key) ? null : t); // null = ambiguous, don't guess
        });
      });
    }
    for (var k = 3; k >= 2; k--) {
      var key = pathTail(e.path, k), t = key && offlineIdx[k].get(key);
      if (t && t.offline) return t;
    }
    return null;
  }
  function ingest(entries, rootName, opts) {
    opts = opts || {};
    var added = [], skippedDrm = 0, relinked = [];
    offlineIdx = null;
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var fname = e.file.name;
      if (fname.charAt(0) === '.') continue; // macOS "._" resource files etc.
      var ext = extOf(fname);
      if (AUDIO_EXT.indexOf(ext) < 0 && IMG_EXT.indexOf(ext) < 0 && ext !== 'm4p' && ext !== 'lrc') {
        var mimeExt = extFromMime(e.file.type);
        if (mimeExt) ext = mimeExt;
      }
      var dir = e.path.slice(0, Math.max(0, e.path.lastIndexOf('/')));
      if (IMG_EXT.indexOf(ext) >= 0) {
        var sc = imageScore(fname), prev = state.folderImages.get(dir);
        if (!prev || sc > prev.score) state.folderImages.set(dir, { file: e.file, score: sc });
        continue;
      }
      if (ext === 'lrc') { state.lrcFiles.set(e.path.replace(/\.[^.\/]+$/, '').toLowerCase(), e.file); continue; }
      if (ext === 'm4p') { skippedDrm++; continue; }
      if (AUDIO_EXT.indexOf(ext) < 0) continue;
      var have = state.byPath.get(e.path) || matchOffline(e);
      if (have) {
        if (have.path !== e.path) state.byPath.set(e.path, have); // same song, picked through another folder
        // same song seen again (drive plugged back in, or a fresh scan): point it at the new file
        if (have.file !== e.file) { have.file = e.file; have.usingCopy = false; }
        if (have.offline) { have.offline = false; relinked.push(have); }
        have.broken = false;
        if (opts.seen) opts.seen.add(e.path);
        continue;
      }
      if (opts.seen) opts.seen.add(e.path);
      var t = makeTrack(e.file, e.path, ext);
      computeAlbumKey(t);
      state.tracks.push(t);
      state.byId.set(t.id, t);
      state.byPath.set(t.path, t);
      added.push(t);
    }
    if (rootName && state.folders.indexOf(rootName) < 0) state.folders.push(rootName);
    if (relinked.length) {
      // covers looked up while the drive was away came back empty; look again
      relinked.forEach(function (t) { if (coverSync.get(t.albumKey) === null) { coverCache.delete(t.albumKey); coverSync.delete(t.albumKey); } });
    }
    if (opts.root && opts.seen) dropMissing(opts.root, opts.seen);
    if (relinked.length) refreshFolderStates();
    invalidate();
    renderAll();
    if (skippedDrm && !opts.silent) toast(plural(skippedDrm, 'copy-protected iTunes file') + ' (.m4p) skipped — browsers can’t play those.', 5000);
    if (!added.length && !skippedDrm && !opts.quiet && !opts.silent && !relinked.length) toast(opts.rescan ? 'No new songs.' : 'No playable music found there.');
    if (added.length) {
      if (!opts.silent) toast((opts.rescan || opts.quiet ? 'Found ' + plural(added.length, 'new song') : 'Added ' + plural(added.length, 'song')) + '.');
      loadMetaCache().then(function () {
        var need = applyCache(added);
        invalidate();
        renderAll(true);
        if (need.length) scanTags(need);
        else { setStatus(plural(state.tracks.length, 'song')); startDurations(); scheduleAnalysis(3000); }
        maybeRestoreLast();
        djFill();
      });
    }
    return { added: added, relinked: relinked, drm: skippedDrm };
  }

  function clearLibrary() {
    stop();
    showStage(false);
    state.lrcFiles = new Map();
    state.lyrics = null;
    state.tracks = [];
    state.byId = new Map();
    state.byPath = new Map();
    state.folderImages = new Map();
    state.folders = [];
    state.queue = [];
    state.originalQueue = [];
    state.qIndex = -1;
    state.current = null;
    coverCache.forEach(function (p) { p.then(function (c) { if (c) URL.revokeObjectURL(c.url); }); });
    coverCache = new Map();
    coverSync = new Map();
    tagQueue = [];
    durQueue = [];
    idbSet('handles', []);
    $('reopenBanner').hidden = true;
    invalidate();
    setView('songs');
    updateNowPlaying();
  }

  /* --------------------------- tags & durations --------------------------- */

  var tagQueue = [], tagRunning = 0, tagDone = 0, tagTotal = 0;
  var refreshSoon = throttle(function () { invalidate(); renderAll(true); }, IS_PHONE ? 4000 : 1500); // redrawing the whole library is heavy on phones

  function scanTags(tracks) {
    tagQueue = tagQueue.concat(tracks);
    tagTotal += tracks.length;
    for (var i = tagRunning; i < (IS_PHONE ? 1 : 3); i++) tagWorker();
  }

  async function tagWorker() {
    tagRunning++;
    while (tagQueue.length) {
      var t = tagQueue.shift();
      if (t.offline) { tagDone++; continue; }
      await breathe();
      var m = await Meta.read(t.file, t.ext, false);
      if (m.duration && !t.duration) t.duration = m.duration;
      if (m.title) t.title = m.title;
      if (m.artist) t.artist = m.artist;
      if (m.album) t.album = m.album;
      if (m.albumArtist) t.albumArtist = m.albumArtist;
      if (m.track) t.track = m.track;
      if (m.disc) t.disc = m.disc;
      if (m.year) t.year = m.year;
      if (m.genre) t.genre = m.genre;
      if (m.bpm) t.bpm = m.bpm;
      if (typeof m.rg === 'number') t.rg = m.rg;
      applyEdit(t);
      t.tagged = true;
      computeAlbumKey(t);
      markMetaDirty(t);
      tagDone++;
      if (tagDone % 25 === 0 || !tagQueue.length) setStatus('Reading song info… ' + tagDone + ' / ' + tagTotal);
      refreshSoon();
      if (t === state.current) updateNowPlaying();
    }
    tagRunning--;
    if (!tagRunning) {
      setStatus(plural(state.tracks.length, 'song'));
      tagDone = tagTotal = 0;
      scheduleAnalysis(3000);
      invalidate();
      renderAll(true);
      startDurations();
    }
  }

  // Durations need the browser to open each file, so do them one at a time in the background.
  var durQueue = [], durRunning = false;
  var probe = new Audio();
  probe.preload = 'metadata';
  probe.muted = true;
  var rowsSoon = throttle(function () { renderRows(); updateHeroMeta(); }, 1000);

  function startDurations() {
    durQueue = state.tracks.filter(function (t) { return !t.duration && !t.broken && !t.offline; });
    if (!durRunning) durWorker();
  }
  async function durWorker() {
    durRunning = true;
    while (durQueue.length) {
      if (IS_PHONE && !audio.paused) { await sleepMs(4000); continue; }
      var t = durQueue.shift();
      if (t.duration || t.offline) continue;
      await breathe();
      t.duration = await probeDuration(t.file);
      if (t.duration) markMetaDirty(t);
      rowsSoon();
    }
    durRunning = false;
  }
  function probeDuration(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file), done = false;
      function finish(d) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        probe.onloadedmetadata = probe.onerror = null;
        probe.removeAttribute('src');
        probe.load();
        URL.revokeObjectURL(url);
        resolve(isFinite(d) && d > 0 ? d : 0);
      }
      var timer = setTimeout(function () { finish(0); }, 8000);
      probe.onloadedmetadata = function () { finish(probe.duration); };
      probe.onerror = function () { finish(0); };
      probe.src = url;
    });
  }

  /* ------------------------------ covers ------------------------------ */
  // Covers are cached per album, shrunk to ~400px (keeps memory low on big libraries),
  // and sampled for a colour that tints the UI.

  var coverCache = new Map(); // albumKey -> Promise<{url, rgb}|null>
  var coverSync = new Map();  // albumKey -> {url, rgb} | null   (once resolved)
  var coverActive = 0, coverWaiting = [];
  var COVER_LIMIT = 120;
  function evictCover(key) {
    var c = coverSync.get(key);
    coverSync.delete(key);
    coverCache.delete(key);
    if (c && c.url) { try { URL.revokeObjectURL(c.url); } catch (e) { /* ignore */ } }
  }
  function trimCovers() {
    while (coverSync.size > COVER_LIMIT) evictCover(coverSync.keys().next().value);
  }

  function limited(fn) {
    return new Promise(function (resolve) {
      function run() {
        coverActive++;
        fn().then(done, function () { done(null); });
        function done(v) {
          coverActive--;
          resolve(v);
          var nx = coverWaiting.pop(); // newest first: whatever is on screen now
          if (nx) nx();
        }
      }
      if (coverActive < (IS_PHONE ? 1 : 2)) run(); else coverWaiting.push(run);
    });
  }

  function getCover(t) {
    if (!t) return Promise.resolve(null);
    var key = t.albumKey;
    if (coverCache.has(key)) return coverCache.get(key);
    if (t.offline && !(typeof coverEdits === 'object' && coverEdits && coverEdits[key])) return Promise.resolve(null);
    var p = limited(function () {
      if (typeof coverEdits === 'object' && coverEdits && coverEdits[key]) return processCover(coverEdits[key]);
      return Meta.read(t.file, t.ext, true).then(function (m) {
        if (m.cover) return processCover(m.cover);
        var img = state.folderImages.get(t.dir);
        return img ? processCover(img.file) : null;
      }).then(function (c) {
        // tags present but image unreadable → try folder image
        if (!c && state.folderImages.get(t.dir)) return processCover(state.folderImages.get(t.dir).file);
        return c;
      });
    }).then(function (c) { coverSync.set(key, c || null); trimCovers(); return c || null; });
    coverCache.set(key, p);
    return p;
  }

  function processCover(blob) {
    return new Promise(function (resolve) {
      var src = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        var s = Math.min(1, 400 / Math.max(w, h, 1));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * s));
        c.height = Math.max(1, Math.round(h * s));
        var ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        var rgb = null;
        try { rgb = pickColor(ctx.getImageData(0, 0, c.width, c.height).data); } catch (e) { /* ignore */ }
        URL.revokeObjectURL(src);
        if (s === 1 && blob.size < 200000) { resolve({ url: URL.createObjectURL(blob), rgb: rgb }); return; }
        if (!c.toBlob) { resolve({ url: c.toDataURL('image/jpeg', 0.86), rgb: rgb }); return; }
        c.toBlob(function (b) { resolve({ url: URL.createObjectURL(b || blob), rgb: rgb }); }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(src); resolve(null); };
      img.src = src;
    });
  }

  // Weighted average favouring saturated, mid-bright pixels → a "vibrant" colour.
  function pickColor(d) {
    var r = 0, g = 0, b = 0, wsum = 0;
    for (var i = 0; i < d.length; i += 4 * 9) {
      var R = d[i], G = d[i + 1], B = d[i + 2];
      var mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      var v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
      var w = sat * sat * (v > 0.15 ? 1 : 0.1) * (v < 0.97 ? 1 : 0.3) + 0.02;
      r += R * w; g += G * w; b += B * w; wsum += w;
    }
    if (!wsum) return null;
    return normalise([r / wsum, g / wsum, b / wsum]);
  }

  // Keep tints readable: clamp lightness and boost saturation a little.
  function normalise(rgb) {
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    s = Math.min(1, s * 1.25);
    l = Math.max(0.32, Math.min(0.6, l));
    return hsl(h, s, l);
  }
  function hsl(h, s, l) {
    function f(n) {
      var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    }
    return [f(0), f(8), f(4)];
  }
  function shiftHue(rgb, deg) {
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return hsl((h + deg / 360 + 1) % 1, s, l);
  }

  function fallbackColors(name) {
    var p = PALETTE[hashIdx(name || '?')];
    return [hexRgb(p[0]), hexRgb(p[1])];
  }
  function placeholderStyle(name) {
    var p = PALETTE[hashIdx(name || '?')];
    return 'background-image:linear-gradient(135deg,' + p[0] + ',' + p[1] + ')';
  }
  // HTML for a cover box. `known` is the resolved cover (or undefined if still loading).
  function coverInner(known, name, text) {
    if (known && known.url) return '<img alt="" src="' + known.url + '">';
    if (known === undefined) return '';
    return '<div class="ph" style="' + placeholderStyle(name) + '">' + (text ? '<b>' + esc(text) + '</b>' : ICON_NOTE) + '</div>';
  }
  // Fill a cover element now (if known) and again when it loads.
  function paintCover(el, t, name, text) {
    var known = coverSync.has(t.albumKey) ? coverSync.get(t.albumKey) : undefined;
    var html = coverInner(known, name, text);
    if (el.__html !== html) { el.innerHTML = html; el.__html = html; } // no flicker if unchanged
    if (known === undefined) {
      getCover(t).then(function (c) {
        if (el.getAttribute('data-k') && el.getAttribute('data-k') !== t.albumKey) return;
        var h = coverInner(c, name, text);
        if (el.__html !== h) { el.innerHTML = h; el.__html = h; }
      });
    }
  }

  function setTint(rgb, rgb2) {
    var root = document.documentElement.style;
    var b = rgb2 || shiftHue(rgb, 40);
    root.setProperty('--tint', rgb.join(', '));
    root.setProperty('--tint2', b.join(', '));
    // a deep, dark third colour for the centre of the ambient glow
    root.setProperty('--tint3', b.map(function (c) { return Math.round(c * 0.3); }).join(', '));
  }
  var DEFAULT_TINT = [245, 158, 11];
  function tintForTrack(t, cb) {
    if (settings.accent && settings.accent !== 'art' && ACCENTS[settings.accent]) { cb(ACCENTS[settings.accent][0], ACCENTS[settings.accent][1]); return; }
    if (!t) { cb(DEFAULT_TINT, [59, 130, 246]); return; }
    getCover(t).then(function (c) {
      if (c && c.rgb) cb(c.rgb, shiftHue(c.rgb, 40));
      else { var f = fallbackColors(t.album); cb(f[0], f[1]); }
    });
  }
  function applyViewTint() {
    var t = null;
    if (state.stage) {
      t = state.current;
    } else if (state.view === 'album') {
      var al = currentAlbum();
      t = al ? al.tracks[0] : null;
    } else if (state.view === 'artist') {
      var ids = getList();
      t = ids.length ? state.byId.get(ids[0]) : null;
    } else {
      t = state.current;
    }
    var view = state.view, detail = state.detail;
    tintForTrack(t, function (a, b) {
      if (state.view === view && state.detail === detail) setTint(a, b);
    });
  }

  /* ------------------------------ lists ------------------------------ */

  function invalidate() { state.list = null; state.albums = null; }

  function matches(t, terms) {
    if (!terms.length) return true;
    var hay = (t.title + '\n' + t.artist + '\n' + t.album + '\n' + t.albumArtist).toLowerCase();
    for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
    return true;
  }
  function terms() {
    return state.filter.toLowerCase().split(/\s+/).filter(Boolean);
  }
  function artistOf(t) { return t.albumArtist || t.artist; }

  function byAlbumOrder(a, b) {
    return (a.disc || 1) - (b.disc || 1) || (a.track || 999) - (b.track || 999) || cmpStr(a.title, b.title);
  }
  function defaultOrder(a, b) {
    return cmpStr(sortName(artistOf(a)), sortName(artistOf(b))) || cmpStr(a.album, b.album) || byAlbumOrder(a, b);
  }

  function getList() {
    if (state.list) return state.list;
    var ts;
    if (state.view === 'queue') {
      ts = state.queue.slice(Math.max(0, state.qIndex)).map(function (id) { return state.byId.get(id); }).filter(Boolean);
      state.list = ts.map(function (t) { return t.id; });
      return state.list;
    }
    var tm = terms();
    if (state.view === 'playlist') {
      var plIds = playlistIds(state.detail);
      if (state.sort.key === 'default') {
        state.list = plIds.filter(function (id) { var x = state.byId.get(id); return x && matches(x, tm); });
        return state.list;
      }
      var plSet = new Set(plIds);
    }
    ts = state.tracks.filter(function (t) {
      if (state.view === 'playlist' && !plSet.has(t.id)) return false;
      if (state.view === 'album' && t.albumKey !== state.detail) return false;
      if (state.view === 'artist' && artistOf(t) !== state.detail && t.artist !== state.detail) return false;
      if (state.view === 'favorites' && !isFav(t)) return false;
      return matches(t, tm);
    });

    var k = state.sort.key, d = state.sort.dir, cmp;
    if (k === 'default') {
      cmp = state.view === 'album' ? byAlbumOrder
          : state.view === 'artist' ? function (a, b) { return (b.year - a.year) || cmpStr(a.album, b.album) || byAlbumOrder(a, b); }
          : defaultOrder;
    } else if (k === 'duration') {
      cmp = function (a, b) { return d * (a.duration - b.duration) || defaultOrder(a, b); };
    } else if (k === 'num') {
      cmp = function (a, b) { return d * byAlbumOrder(a, b); };
    } else {
      cmp = function (a, b) { return d * cmpStr(a[k], b[k]) || defaultOrder(a, b); };
    }
    ts.sort(cmp);
    state.list = ts.map(function (t) { return t.id; });
    return state.list;
  }

  function getAlbums() {
    if (state.albums) return state.albums;
    var map = new Map();
    state.tracks.forEach(function (t) {
      var a = map.get(t.albumKey);
      if (!a) {
        a = { key: t.albumKey, name: t.album, artists: new Set(), albumArtist: t.albumArtist, tracks: [], year: 0, duration: 0 };
        map.set(t.albumKey, a);
      }
      a.tracks.push(t);
      a.artists.add(t.artist);
      if (t.year && !a.year) a.year = t.year;
    });
    var out = [];
    map.forEach(function (a) {
      a.artist = a.albumArtist || (a.artists.size === 1 ? a.tracks[0].artist : 'Various Artists');
      a.tracks.sort(byAlbumOrder);
      out.push(a);
    });
    out.sort(function (x, y) { return cmpStr(sortName(x.artist), sortName(y.artist)) || (x.year - y.year) || cmpStr(x.name, y.name); });
    state.albums = out;
    return out;
  }
  function currentAlbum() {
    if (state.view !== 'album') return null;
    var all = getAlbums();
    for (var i = 0; i < all.length; i++) if (all[i].key === state.detail) return all[i];
    return null;
  }

  var artistsCache = null;
  function getArtists() {
    if (artistsCache && artistsCache.n === state.tracks.length && artistsCache.albums === state.albums) return artistsCache.list;
    var map = new Map();
    state.tracks.forEach(function (t) {
      var n = artistOf(t);
      var a = map.get(n);
      if (!a) { a = { name: n, songs: 0, albums: new Set(), first: t }; map.set(n, a); }
      a.songs++;
      a.albums.add(t.albumKey);
    });
    var out = [];
    map.forEach(function (a) { out.push(a); });
    out.sort(function (x, y) { return cmpStr(sortName(x.name), sortName(y.name)); });
    artistsCache = { n: state.tracks.length, albums: getAlbums(), list: out };
    return out;
  }

  /* ------------------------------ rendering ------------------------------ */

  var VIEW_TITLES = { songs: 'Songs', albums: 'Albums', artists: 'Artists', queue: 'Up Next', favorites: 'Favourites', settings: 'Settings', stats: 'Listening Stats', playlists: 'Playlists', connect: 'Connect devices', remote: 'Remote', radio: 'Radio' };
  var scroller = $('scroller');

  function isListView(v) { return v === 'songs' || v === 'queue' || v === 'album' || v === 'artist' || v === 'favorites' || v === 'playlist'; }
  var DETAIL_VIEWS = { album: 1, artist: 1, playlist: 1 };
  var PAGE_VIEWS = { settings: 1, stats: 1, playlists: 1, connect: 1, remote: 1, radio: 1 };
  function rowH() { return state.view === 'album' ? 48 : 56; }

  function setView(view, detail) {
    if (view === 'playing') { showStage(true); return; }
    if (view === 'album-current') { goToCurrentAlbum(); return; }
    if (DETAIL_VIEWS[view] && !DETAIL_VIEWS[state.view]) state.parentView = state.view;
    if (view === 'album' && state.view === 'artist') state.parentView = 'artist:' + state.detail;
    if (!DETAIL_VIEWS[view]) state.parentView = view;
    closeMenu();
    state.view = view;
    state.detail = detail === undefined ? null : detail;
    state.sort = { key: 'default', dir: 1 };
    state.selectedId = null;
    invalidate();
    state.stage = false;
    scroller.scrollTop = 0;
    renderAll();
    showStage(false);
    renderPlaylistNav();
  }

  function updateNavActive() {
    var view = state.view;
    var navView = view === 'album' ? 'albums' : view === 'artist' ? 'artists' : view === 'playlist' ? 'playlists' : view;
    if (view === 'album' && state.parentView.indexOf('artist') === 0) navView = 'artists';
    if (state.stage) navView = 'playing';
    $$('.nav-item[data-view], .tabbar [data-view]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-view') === navView); });
  }

  function showStage(on) {
    state.stage = !!on && (!!state.current || radio.on);
    $('npStage').hidden = !state.stage;
    document.body.classList.toggle('stage-on', state.stage);
    if (!state.stage) restoreLyrics();
    else { lyricIdx = -1; updateLyricHighlight(); lyricLoop(); }
    if (typeof seekLoop === 'function') setTimeout(function () { seekLoop(true); }, 30);
    updateNavActive();
    applyViewTint();
    if (!state.stage) renderRows();
  }

  function goBack() {
    var p = state.parentView || 'songs';
    if (p.indexOf('artist:') === 0) setView('artist', p.slice(7));
    else setView(p);
  }

  function renderAll(soft) {
    var has = state.tracks.length > 0;
    var isSet = !!PAGE_VIEWS[state.view];
    $('npStage').hidden = !state.stage;
    $('noFolders').hidden = state.folders.length > 0 || has;
    $('settingsView').hidden = state.view !== 'settings';
    $('statsView').hidden = state.view !== 'stats';
    $('playlistGrid').hidden = state.view !== 'playlists';
    $('connectView').hidden = state.view !== 'connect';
    $('remoteView').hidden = state.view !== 'remote';
    $('radioView').hidden = state.view !== 'radio';
    document.body.classList.toggle('view-remote', state.view === 'remote');
    if (state.view !== 'remote') { var rv = $('remoteView'); if (rv.firstChild) rv.innerHTML = ''; }
    $('empty').hidden = has || isSet;
    $('hero').hidden = !has && !isSet;
    $('btnClear').hidden = !has;
    $('countSongs').textContent = has ? state.tracks.length : '';
    $('countAlbums').textContent = has ? getAlbums().length : '';
    $('countArtists').textContent = has ? getArtists().length : '';
    renderFolderList();

    var v = state.view;
    $('songList').hidden = !has || !isListView(v);
    $('songList').classList.toggle('compact', v === 'album');
    $('albumGrid').hidden = !has || v !== 'albums';
    $('artistGrid').hidden = !has || v !== 'artists';
    $('btnBack').hidden = !DETAIL_VIEWS[v];
    $('search').disabled = $('search2').disabled = v === 'queue';
    $('countFavs').textContent = has && favCount() ? favCount() : '';

    if (!has && !isSet) {
      $('topTitle').textContent = VIEW_TITLES[v] || '';
      $('noResults').hidden = true;
      return;
    }
    renderHero(soft);
    if (isSet) {
      if (v === 'settings' && !soft) { renderSettings(); updateStorageText(); }
      if (v === 'stats' && !soft) renderStats();
      if (v === 'playlists') renderPlaylists();
      if (v === 'connect') renderConnect();
      if (v === 'remote') renderRemote();
      if (v === 'radio' && !soft) openRadio();
      $('noResults').hidden = true;
      return;
    }
    if (isListView(v)) { renderHead(); renderRows(); }
    else if (v === 'albums') { if (!soft || !$('albumGrid').childElementCount) renderAlbums(); }
    else if (v === 'artists') { if (!soft || !$('artistGrid').childElementCount) renderArtists(); }
    updateNoResults();
  }

  function heroActions(extra) {
    return '<div class="hero-actions">' +
      '<button class="play-btn" data-cmd="play-view" title="Play">' + ICON_PLAY + '</button>' +
      '<button class="btn ghost" data-cmd="shuffle-view">' + ICON_SHUFFLE + 'Shuffle</button>' +
      '<button class="btn ghost dj-hero" data-cmd="dj-start"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg>DJ</button>' +
      (extra || '') +
    '</div>';
  }

  var heroKey = '';
  function renderHero(soft) {
    var v = state.view, hero = $('hero'), html, title;
    var key = v + '|' + state.detail + '|' + state.filter;
    if (v === 'album') {
      var al = currentAlbum();
      if (!al) { setView('albums'); return; }
      title = al.name;
      html = '<div class="hero-art cover" id="heroArt" data-k="' + esc(al.key) + '"></div>' +
        '<div class="hero-text"><div class="eyebrow">Album</div><h1>' + esc(al.name) + '</h1>' +
        '<div class="hero-meta" id="heroMeta"></div>' + heroActions('<button class="btn ghost" data-cmd="edit-album">Edit album</button>') + '</div>';
    } else if (v === 'playlist') {
      var smart = state.detail && state.detail.indexOf('smart:') === 0;
      title = playlistName(state.detail);
      html = '<div class="hero-art cover" id="heroArt"></div>' +
        '<div class="hero-text"><div class="eyebrow">' + (smart ? 'Smart playlist' : 'Playlist') + '</div><h1>' + esc(title) + '</h1>' +
        '<div class="hero-meta" id="heroMeta"></div>' +
        heroActions(smart ? '' : '<button class="btn ghost" data-cmd="pl-rename">Rename</button><button class="btn ghost" data-cmd="pl-delete">Delete</button>') + '</div>';
    } else if (v === 'artist') {
      title = state.detail;
      html = '<div class="hero-art cover round" id="heroArt"></div>' +
        '<div class="hero-text"><div class="eyebrow">Artist</div><h1>' + esc(state.detail) + '</h1>' +
        '<div class="hero-meta" id="heroMeta"></div>' + heroActions() + '</div>';
    } else {
      title = VIEW_TITLES[v];
      html = '<div class="hero-text"><h1>' + title + '</h1><div class="hero-meta" id="heroMeta"></div>' +
        (v === 'songs' || v === 'favorites' ? heroActions() : '') +
        (v === 'playlists' ? '<div class="hero-actions"><button class="btn primary" data-cmd="new-playlist">+ New playlist</button><button class="btn ghost" data-cmd="sync">Send to another device</button></div>' : '') +
        (v === 'stats' ? '<div class="hero-actions"><button class="btn ghost" data-view="playlist" data-detail="smart:most">Most Played</button><button class="btn ghost" data-view="playlist" data-detail="smart:recent">Recently Played</button></div>' : '') +
        '</div>';
    }
    $('topTitle').textContent = title;
    if (!(soft && heroKey === key)) {
      hero.innerHTML = html;
      heroKey = key;
      var art = $('heroArt');
      if (art && v === 'album') { var a = currentAlbum(); paintCover(art, a.tracks[0], a.name); }
      if (art && v === 'playlist') {
        var pids = getList(), pf = pids.length ? state.byId.get(pids[0]) : null;
        if (pf) paintCover(art, pf, pf.album); else art.innerHTML = coverInner(null, title);
      }
      if (art && v === 'artist') {
        var ids = getList(), first = ids.length ? state.byId.get(ids[0]) : null;
        if (first) paintCover(art, first, state.detail, initials(state.detail));
      }
    }
    updateHeroMeta();
  }

  function updateHeroMeta() {
    var el = $('heroMeta');
    if (!el) return;
    var v = state.view, txt = '';
    if (isListView(v)) {
      var ids = getList(), total = 0;
      for (var i = 0; i < ids.length; i++) total += state.byId.get(ids[i]).duration || 0;
      var songs = plural(ids.length, 'song') + (total ? ', ' + fmtLong(total) : '');
      if (v === 'album') {
        var al = currentAlbum();
        txt = al ? '<a data-artist="' + esc(al.artist) + '">' + esc(al.artist) + '</a>' + (al.year ? ' · ' + al.year : '') + ' · ' + songs : songs;
      } else if (v === 'artist') {
        var albums = new Set();
        ids.forEach(function (id) { albums.add(state.byId.get(id).albumKey); });
        txt = plural(albums.size, 'album') + ' · ' + songs;
      } else if (v === 'playlist') {
        var sm = state.detail && state.detail.indexOf('smart:') === 0 ? SMART[state.detail.slice(6)] : null;
        txt = (sm ? sm.desc + ' · ' : '') + (ids.length ? songs : (sm ? 'Nothing here yet — keep listening.' : 'Empty — right-click any song and choose Add to playlist.'));
      } else if (v === 'favorites' && !ids.length && !state.filter) {
        txt = 'No favourites yet. Tap the heart on the Now Playing panel (or press L) to add one.';
      } else if (v === 'queue') {
        txt = ids.length ? 'Playing from your queue · ' + songs : 'Nothing queued. Play a song to get started.';
      } else {
        txt = (state.filter ? 'Matching “' + esc(state.filter) + '” · ' : '') + songs;
      }
    } else if (v === 'albums') {
      txt = plural(getAlbums().length, 'album');
    } else if (v === 'artists') {
      txt = plural(getArtists().length, 'artist');
    } else if (v === 'playlists') {
      txt = plural(playlists.length, 'playlist') + ' · plus 4 smart playlists that update themselves';
    } else if (v === 'stats') {
      txt = 'Everything is counted on this device only.';
    } else if (v === 'radio') {
      txt = 'Live stations from around the world, free. Tap ♥ on a song you like to find it later. Needs internet.';
    } else if (v === 'connect') {
      txt = 'Use your phone as a remote, send songs, keep playlists in sync, or let friends add songs. Works over Wi-Fi, a phone hotspot, or the internet.';
    }
    el.innerHTML = txt;
  }

  function updateNoResults() {
    var v = state.view, none = false;
    if (state.filter && v !== 'queue') {
      if (isListView(v)) none = !getList().length;
      else if (v === 'albums') none = !$('albumGrid').childElementCount;
      else if (v === 'artists') none = !$('artistGrid').childElementCount;
    }
    $('noResults').hidden = !none;
  }

  function renderHead() {
    Array.prototype.forEach.call($('slHead').children, function (c) {
      var k = c.getAttribute('data-sort');
      c.classList.toggle('sorted', state.sort.key === k);
      c.classList.toggle('desc', state.sort.key === k && state.sort.dir < 0);
    });
  }

  var loadVisibleCovers = debounce(function () {
    if ($('songList').hidden || state.view === 'album') return;
    var ids = getList(), range = visibleRange(ids.length), need = false;
    for (var i = range[0]; i < range[1]; i++) {
      var t = state.byId.get(ids[i]);
      if (!coverSync.has(t.albumKey)) { need = true; getCover(t).then(coversArrived); }
    }
    return need;
  }, 120);
  var coversArrived = throttle(function () { renderRows(true); }, 250);

  function visibleRange(n) {
    var spacer = $('slSpacer'), h = rowH();
    var top = scroller.scrollTop - spacer.offsetTop;
    var viewH = scroller.clientHeight || 700;
    var start = Math.max(0, Math.floor(top / h) - 6);
    var end = Math.min(n, Math.ceil((top + viewH) / h) + 6);
    return [start, Math.max(start, end)];
  }

  function renderRows(fromCovers) {
    if ($('songList').hidden) return;
    var ids = getList(), h = rowH();
    var spacer = $('slSpacer');
    spacer.style.height = (ids.length * h) + 'px';
    var range = visibleRange(ids.length);
    var albumView = state.view === 'album';
    var al = albumView ? currentAlbum() : null;
    var cur = state.current ? state.current.id : -1;
    var html = '';
    for (var i = range[0]; i < range[1]; i++) {
      var t = state.byId.get(ids[i]);
      var cls = 'row' + (t.id === cur ? ' playing' : '') + (t.id === state.selectedId ? ' sel' : '') + (t.broken ? ' broken' : '') + (t.offline ? ' offline' : '');
      var num = t.id === cur ? '<span class="eq"><i></i><i></i><i></i></span>'
              : '<span class="n">' + (albumView ? (t.track || '') : i + 1) + '</span>';
      var thumb = albumView ? '' :
        '<div class="thumb cover">' + coverInner(coverSync.has(t.albumKey) ? coverSync.get(t.albumKey) : undefined, t.album) + '</div>';
      var sub = albumView ? (al && t.artist !== al.artist ? esc(t.artist) : '') : esc(t.artist);
      html += '<div class="' + cls + '" data-i="' + i + '" style="top:' + (i * h) + 'px;height:' + h + 'px">' +
        '<div class="c-num">' + num + '<button class="rp" data-act="play" title="Play">' + ICON_PLAY + '</button></div>' +
        '<div class="c-title" title="' + esc(t.path) + '">' + thumb +
          '<div class="tt"><div class="t1">' + esc(t.title) + (isFav(t) ? HEART_SMALL : '') + '</div>' + (sub ? '<div class="t2">' + sub + '</div>' : '') + '</div></div>' +
        '<div class="c-album">' + esc(t.album) + '</div>' +
        '<div class="c-time"><span class="tm">' + (t.duration ? fmtTime(t.duration) : '') + '</span><button class="rm" data-act="more" title="More"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4m6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4m6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4"/></svg></button></div>' +
      '</div>';
    }
    spacer.innerHTML = html;
    if (!fromCovers) loadVisibleCovers();
  }

  var coverObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      coverObserver.unobserve(en.target);
      var fn = en.target.__paint;
      if (fn) fn();
    });
  }, { root: scroller, rootMargin: '400px' }) : null;

  function lazyCover(el, paint) {
    if (coverObserver) { el.__paint = paint; coverObserver.observe(el); } else paint();
  }

  function cardHtml(i, name, sub, cls) {
    return '<div class="card" data-i="' + i + '">' +
      '<div class="art-wrap"><div class="art cover ' + (cls || '') + '" data-i="' + i + '"></div>' +
      '<button class="play-btn quick" data-act="play" title="Play">' + ICON_PLAY + '</button></div>' +
      '<div class="ct" title="' + esc(name) + '">' + esc(name) + '</div>' +
      '<div class="ca">' + sub + '</div></div>';
  }

  var shownAlbums = [], shownArtists = [];

  function renderAlbums() {
    var tm = terms();
    shownAlbums = getAlbums().filter(function (a) {
      if (!tm.length) return true;
      var hay = (a.name + '\n' + a.artist).toLowerCase();
      return tm.every(function (x) { return hay.indexOf(x) >= 0; });
    });
    var grid = $('albumGrid');
    grid.innerHTML = shownAlbums.map(function (a, i) {
      return cardHtml(i, a.name, esc(a.artist) + (a.year ? ' · ' + a.year : ''));
    }).join('');
    Array.prototype.forEach.call(grid.querySelectorAll('.art'), function (el) {
      var a = shownAlbums[+el.getAttribute('data-i')];
      lazyCover(el, function () { paintCover(el, a.tracks[0], a.name); });
    });
  }

  function renderArtists() {
    var tm = terms();
    shownArtists = getArtists().filter(function (a) {
      var n = a.name.toLowerCase();
      return tm.every(function (x) { return n.indexOf(x) >= 0; });
    });
    var grid = $('artistGrid');
    grid.innerHTML = shownArtists.map(function (a, i) {
      return cardHtml(i, a.name, plural(a.albums.size, 'album') + ' · ' + plural(a.songs, 'song'));
    }).join('');
    Array.prototype.forEach.call(grid.querySelectorAll('.art'), function (el) {
      var a = shownArtists[+el.getAttribute('data-i')];
      lazyCover(el, function () { paintCover(el, a.first, a.name, initials(a.name)); });
    });
  }

  function albumIds(a) { return a.tracks.map(function (t) { return t.id; }); }
  function artistIds(name) {
    return state.tracks.filter(function (t) { return artistOf(t) === name || t.artist === name; })
      .sort(function (a, b) { return (b.year - a.year) || cmpStr(a.album, b.album) || byAlbumOrder(a, b); })
      .map(function (t) { return t.id; });
  }

  /* ------------------------------ player ------------------------------ */
  // Two "decks" so one song can fade into the next (crossfade / DJ mode).
  // `audio` always points at the deck that is currently playing.

  var decks = [new Audio(), new Audio()];
  var active = 0;
  var audio = decks[0];
  var deckUrls = [null, null];
  var vol = typeof settings.volume === 'number' ? settings.volume : 0.8;
  var muted = !!settings.muted;
  var errorStreak = 0, seeking = false, pendingSeek = 0, lastGood = { id: -1, time: 0 }; // last position that played fine
  var fade = null;          // crossfade in progress: { from, fromIdx, timer, iv }
  decks.forEach(function (d) { d.preload = 'auto'; });

  function applyVolumeToDecks() {
    var f = typeof sleepFactor === 'number' ? sleepFactor : 1;
    if (typeof applySoundProfile === 'function' && enh) applyLoudnessSoon();
    if (masterGain) {
      decks.forEach(function (d) { d.volume = 1; d.muted = false; });
      masterGain.gain.setTargetAtTime(muted ? 0 : vol * f, ac.currentTime, 0.05);
      if (typeof radioSyncVolume === 'function') radioSyncVolume();
      return;
    }
    decks.forEach(function (d) { if (!fade || d !== fade.from) d.volume = vol * f; d.muted = muted; });
    if (typeof radioSyncVolume === 'function') radioSyncVolume();
  }
  function setVolume(v) { vol = Math.max(0, Math.min(1, v)); muted = false; applyVolumeToDecks(); updateVolume(); saveSettings(); }
  function setMuted(m) { muted = !!m; applyVolumeToDecks(); updateVolume(); saveSettings(); }
  applyVolumeToDecks();

  function speed() { return settings.speed || 1; }
  function applyRate() {
    var r = speed(), keep = settings.preservePitch !== false;
    decks.forEach(function (d) {
      d.defaultPlaybackRate = r;
      d.playbackRate = r;
      d.preservesPitch = keep; d.webkitPreservesPitch = keep; d.mozPreservesPitch = keep;
    });
  }
  applyRate();

  // smooth gain changes on one deck (needs Web Audio; otherwise falls back to element volume)
  // We track each deck's level ourselves: reading gain.value right after scheduling a change
  // returns the old value, which made the incoming song fade *down* to silence (the "next song
  // plays but you can't hear it" bug).
  var deckLevel = [1, 1];
  function rampDeck(idx, target, secs, curve) {
    if (!deckGains) return;
    var g = deckGains[idx].gain, now = ac.currentTime, from = deckLevel[idx];
    deckLevel[idx] = target;
    g.cancelScheduledValues(now);
    if (!secs || from === target) { g.setValueAtTime(target, now); return; }
    if (curve && g.setValueCurveAtTime) {
      var n = 64, arr = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var x = i / (n - 1);
        // equal-power curves keep the loudness steady through the blend
        arr[i] = target > from ? from + (target - from) * Math.sin(x * Math.PI / 2)
                               : target + (from - target) * Math.cos(x * Math.PI / 2);
      }
      try { g.setValueCurveAtTime(arr, now, secs); return; } catch (e) { g.cancelScheduledValues(now); }
    }
    g.setValueAtTime(from, now);
    g.linearRampToValueAtTime(target, now + secs);
  }
  // safety net: whenever the active deck is playing and no blend is running, it must be audible
  function ensureAudible() {
    if (!deckGains || fade || pauseTimer) return;
    if (deckLevel[active] < 1 || deckGains[active].gain.value < 0.5) rampDeck(active, 1, 0.15);
  }

  function cancelFade() {
    if (!fade) return;
    clearTimeout(fade.timer);
    clearInterval(fade.iv);
    fade.from.pause();
    if (deckGains) rampDeck(fade.fromIdx, 1, 0);
    fade = null;
    applyVolumeToDecks();
  }

  function setDeckSource(idx, t) {
    if (deckUrls[idx]) URL.revokeObjectURL(deckUrls[idx]);
    deckUrls[idx] = URL.createObjectURL(t.file);
    decks[idx].src = deckUrls[idx];
    decks[idx].defaultPlaybackRate = speed();
    setTrim(idx, t);
  }

  function notifyTrack(t) {
    if (!settings.notify || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    var opts = { body: t.artist + ' — ' + t.album, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'tunebox-now', silent: true, renotify: false };
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(t.title, opts); }).catch(function () {});
    } else {
      try { new Notification(t.title, opts); } catch (e) { /* not allowed here */ }
    }
  }
  function trackStarted(t, prev) {
    notifyTrack(t);
    if (prev && prev !== t) finishStats(prev);
    beginStats(t);
    state.current = t;
    updateNowPlaying();
    loadLyrics(t);
    if (state.view === 'queue') { invalidate(); updateHeroMeta(); }
    renderRows();
    djFill();
    saveLast();
    ensurePeaks(t, IS_PHONE ? 2500 : 600);
    seekLoop(true);
    setTimeout(prefetchQueueLyrics, 6000);
  }

  function loadTrack(t, autoplay, startAt) {
    if (!t) return;
    if (radio.on && autoplay) stopRadio();
    if (t.offline) {
      var root = rootOf(t), path = t.path;
      if (t.offline === 'removed') {
        var nr = nextIndex();
        if (nr >= 0 && nr !== state.qIndex) {
          toast('Songs from “' + root + '” need the folder picked again — playing what’s available.', 3000);
          state.qIndex = nr;
          loadTrack(state.byId.get(state.queue[nr]), autoplay);
          return;
        }
        toast('Pick the “' + root + '” folder again to play these songs.', 2600);
        $('dirInput').click();
        return;
      }
      if (t.offline === 'locked') {
        unlockFolder(root).then(function (ok) { var nt = ok && state.byPath.get(path); if (nt && !nt.offline) loadTrack(nt, autoplay, startAt); });
        return;
      }
      toast('“' + root + '” isn’t connected — skipping its songs.', 2200);
      var ni = nextIndex();
      if (ni >= 0 && ni !== state.qIndex) { state.qIndex = ni; loadTrack(state.byId.get(state.queue[ni]), autoplay); }
      return;
    }
    cancelFade();
    resetGapless();
    var prev = state.current;
    pendingSeek = startAt || 0;
    setDeckSource(active, t);
    if (deckGains) rampDeck(active, 1, 0);
    trackStarted(t, prev);
    if (autoplay) play();
  }

  // Fade the current song out while the next one fades in.
  function crossfadeTo(i, secs) {
    var t = state.byId.get(state.queue[i]);
    if (!t || t.offline) return false;
    cancelFade();
    var fromIdx = active, toIdx = 1 - active, from = decks[fromIdx], to = decks[toIdx];
    var prev = state.current;
    if (preloaded && preloaded.deck === toIdx && preloaded.id === t.id) setTrim(toIdx, t);
    else setDeckSource(toIdx, t);
    resetGapless();
    to.volume = masterGain ? 1 : 0;
    to.muted = muted;
    active = toIdx;
    audio = to;
    state.qIndex = i;
    pendingSeek = 0;
    if (deckGains) { rampDeck(toIdx, 0, 0); }
    var p = to.play();
    if (p && p.catch) p.catch(function () { /* ignore */ });
    if (deckGains) {
      rampDeck(fromIdx, 0, secs, true);
      rampDeck(toIdx, 1, secs, true);
    }
    fade = { from: from, fromIdx: fromIdx, iv: null, timer: null };
    if (!deckGains) { // element-volume fallback (Safari without Web Audio)
      var t0 = Date.now();
      fade.iv = setInterval(function () {
        var x = Math.min(1, (Date.now() - t0) / (secs * 1000));
        var sf = typeof sleepFactor === 'number' ? sleepFactor : 1;
        from.volume = vol * sf * Math.cos(x * Math.PI / 2);
        to.volume = vol * sf * Math.sin(x * Math.PI / 2);
        if (x >= 1) clearInterval(fade.iv);
      }, 60);
    }
    fade.timer = setTimeout(function () {
      from.pause();
      if (deckGains) rampDeck(fromIdx, 1, 0);
      clearInterval(fade && fade.iv);
      fade = null;
      applyVolumeToDecks();
    }, secs * 1000 + 150);
    trackStarted(t, prev);
    setPlayingClass();
    return true;
  }

  function canCrossfade() { return !!deckGains || !IS_IOS; }
  function crossfadeSecs() {
    var x = typeof settings.crossfade === 'number' ? settings.crossfade : 0;
    if (settings.dj && x < 1) x = 6; // the DJ always blends
    return canCrossfade() ? x : 0;
  }

  function play() {
    if (radio.on) stopRadio();
    if (!state.current) {
      if (settings.dj) { startDj(); return; }
      var ids = isListView(state.view) && getList().length ? getList() : defaultIds();
      if (ids.length) playIds(ids, state.shuffle ? Math.floor(Math.random() * ids.length) : 0);
      return;
    }
    ensureAudioGraph();
    if (ac && outputChanged) restartOutput();
    else if (ac && ac.state === 'suspended') ac.resume();
    if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
    if (deckGains && settings.softPause !== false && audio.paused) { rampDeck(active, 0, 0); rampDeck(active, 1, 0.25); }
    var p = audio.play();
    if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') toast('Press play to start.'); });
  }
  var pauseTimer = null;
  function pause() {
    if (radio.on) { radioPause(); return; }
    cancelFade();
    if (deckGains && settings.softPause !== false && !audio.paused) {
      rampDeck(active, 0, 0.2);
      clearTimeout(pauseTimer);
      var d = audio;
      var di = active;
      pauseTimer = setTimeout(function () { pauseTimer = null; d.pause(); rampDeck(di, 1, 0); }, 220);
      document.body.classList.remove('is-playing');
      return;
    }
    audio.pause();
  }
  function toggle() {
    if (radio.on) { radioToggle(); return; }
    if (audio.paused || !document.body.classList.contains('is-playing')) play(); else pause();
  }
  function stop() {
    cancelFade();
    decks.forEach(function (d, i) {
      d.pause();
      d.removeAttribute('src');
      d.load();
      if (deckUrls[i]) { URL.revokeObjectURL(deckUrls[i]); deckUrls[i] = null; }
    });
  }

  function defaultIds() {
    return state.tracks.slice().sort(defaultOrder).map(function (t) { return t.id; });
  }

  function playIds(ids, index, forceShuffle) {
    if (!ids.length) return;
    if (settings.dj) { // DJ keeps your pick and builds the rest of the queue itself
      state.queue = [ids[index]];
      state.originalQueue = state.queue.slice();
      state.qIndex = 0;
      loadTrack(state.byId.get(ids[index]), true);
      return;
    }
    if (forceShuffle && !state.shuffle) { state.shuffle = true; updateModes(); saveSettings(); }
    state.originalQueue = ids.slice();
    state.queue = ids.slice();
    state.qIndex = index;
    if (state.shuffle) applyShuffle();
    loadTrack(state.byId.get(state.queue[state.qIndex]), true);
  }

  function applyShuffle() {
    var cur = state.queue[state.qIndex];
    var rest = state.queue.filter(function (id, i) { return i !== state.qIndex; });
    shuffleArr(rest);
    state.queue = cur !== undefined ? [cur].concat(rest) : rest;
    state.qIndex = cur !== undefined ? 0 : -1;
  }
  function unshuffle() {
    var cur = state.queue[state.qIndex];
    state.queue = state.originalQueue.slice();
    state.qIndex = Math.max(0, state.queue.indexOf(cur));
  }

  function playableAt(i) { var t = state.byId.get(state.queue[i]); return !!t && !t.offline; }
  function nextIndex() {
    djFill();
    var i = state.qIndex + 1;
    while (i < state.queue.length && !playableAt(i)) i++;
    if (i < state.queue.length) return i;
    if (state.repeat === 'all' && state.queue.length) {
      if (state.shuffle) shuffleArr(state.queue);
      for (var j = 0; j < state.queue.length; j++) if (playableAt(j)) return j;
    }
    return -1;
  }

  function next(auto) {
    if (radio.on) { if (!auto) radioStep(1); return; }
    if (!state.queue.length) return;
    if (auto && state.repeat === 'one') { audio.currentTime = 0; play(); return; }
    var i = nextIndex();
    if (i < 0) {
      if (auto) { audio.pause(); audio.currentTime = 0; }
      return;
    }
    if (!auto && settings.smoothSkip !== false && crossfadeSecs() > 0 && !audio.paused) {
      if (crossfadeTo(i, 1.2)) return;
    }
    state.qIndex = i;
    loadTrack(state.byId.get(state.queue[i]), true);
  }

  function prev() {
    if (radio.on) { radioStep(-1); return; }
    if (!state.current) return;
    if (audio.currentTime > 3 || (state.qIndex <= 0 && state.repeat !== 'all')) { audio.currentTime = 0; return; }
    var i = state.qIndex - 1;
    if (i < 0) i = state.queue.length - 1;
    state.qIndex = i;
    loadTrack(state.byId.get(state.queue[i]), !audio.paused);
  }

  function setPlayingClass() {
    var on = radio.on ? radioPlaying() : !audio.paused;
    document.body.classList.toggle('is-playing', on);
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = on ? 'playing' : 'paused'; } catch (e) { /* ignore */ }
      if (on) registerMediaSession();
    }
    syncWidget(true);
    startViz();
  }

  function maybeAutoCrossfade() {
    var xf = crossfadeSecs();
    if (!xf || fade || seeking || state.repeat === 'one' || audio.paused || (sleep && sleep.mode === 'song')) return;
    var d = audio.duration;
    if (!d || !isFinite(d) || d < xf * 2 + 4) return;
    var left = (d - audio.currentTime) / (audio.playbackRate || 1);
    if (left > xf) return;
    var i = nextIndex();
    if (i >= 0) crossfadeTo(i, Math.max(1, left));
  }

  // events from both decks; ignore anything from the deck that is fading out
  decks.forEach(function (d) {
    d.addEventListener('play', function () { if (this === audio) setPlayingClass(); });
    d.addEventListener('pause', function () { if (this === audio) setPlayingClass(); });
    d.addEventListener('playing', function () {
      if (this !== audio) return;
      errorStreak = 0;
      registerMediaSession();
      if (ac && ac.state === 'suspended') ac.resume();
      ensureAudible();
    });
    d.addEventListener('ended', function () {
      if (this !== audio) return;
      if (sleep && sleep.mode === 'song') { finishSleep(); return; }
      next(true);
    });
    d.addEventListener('loadedmetadata', function () {
      if (this !== audio) return;
      if (pendingSeek && pendingSeek < audio.duration) audio.currentTime = pendingSeek;
      pendingSeek = 0;
      var t = state.current;
      if (t && !t.duration && isFinite(audio.duration)) { t.duration = audio.duration; markMetaDirty(t); renderRows(); }
      updateTime();
    });
    d.addEventListener('timeupdate', function () {
      if (this !== audio) return;
      if (audio.currentTime > 0 && state.current) lastGood = { id: state.current.id, time: audio.currentTime };
      updateTime(); updateLyricHighlight(); sampleStats(); listenTick(); ensureAudible(); maybeAutoCrossfade(); saveLastSoon();
    });
    d.addEventListener('seeked', function () { if (this === audio) { lyricIdx = -1; updateLyricHighlight(); } });
    ['play', 'pause', 'seeked', 'ratechange', 'loadedmetadata'].forEach(function (ev) { d.addEventListener(ev, function () { if (this === audio) lastPosState = 0; }); });
    d.addEventListener('error', function () {
      if (this !== audio) return;
      var t = state.current;
      if (!t || !audio.getAttribute('src')) return;
      var dk = this;
      checkSourceGone(t).then(function (gone) {
        if (dk !== audio || state.current !== t) return;
        if (gone === 'copy') return; // already switched to the saved copy (one error can be reported twice)
        if (gone) { renderRows(); next(false); return; }
        cantPlay(t);
      });
    });
  });
  function cantPlay(t) {
      t.broken = true;
      renderRows();
      errorStreak++;
      toast('Can’t play “' + t.title + '” in this browser' + (t.ext === 'aiff' || t.ext === 'aif' || t.ext === 'caf' ? ' (try Safari for AIFF/ALAC).' : '.'));
      if (errorStreak < 5) next(false); else { errorStreak = 0; pause(); }
  }

  /* ---------------- listening stats (used by the DJ) ---------------- */
  var stats = {};
  try { stats = JSON.parse(localStorage.getItem('tunebox.stats') || '{}') || {}; } catch (e) { stats = {}; }
  var history = [];
  try { history = JSON.parse(localStorage.getItem('tunebox.history') || '[]') || []; } catch (e) { history = []; }
  var cur = { t: null, maxPos: 0, eSum: 0, eN: 0, lastSample: 0 };
  function stat(t) { return stats[t.path] || (stats[t.path] = { p: 0, s: 0 }); }
  function beginStats(t) {
    cur = { t: t, maxPos: 0, eSum: 0, eN: 0, lastSample: 0 };
    history.push(t.path);
    if (history.length > 300) history = history.slice(-300);
  }
  function sampleStats() {
    if (!cur.t || cur.t !== state.current) return;
    cur.maxPos = Math.max(cur.maxPos, audio.currentTime);
    var now = Date.now();
    if (analyser && now - cur.lastSample > 2000) {
      cur.lastSample = now;
      analyser.getByteFrequencyData(freq);
      var sum = 0;
      for (var i = 0; i < freq.length; i++) sum += freq[i];
      cur.eSum += sum / freq.length / 255;
      cur.eN++;
    }
  }
  function finishStats(t) {
    if (!cur.t || cur.t !== t) return;
    var s = stat(t), d = t.duration || audio.duration || 0;
    if (d && cur.maxPos < Math.min(30, d * 0.35)) s.s = (s.s || 0) + 1;      // skipped early
    else if (!d || cur.maxPos > d * 0.5) s.p = (s.p || 0) + 1;               // properly played
    if (cur.eN >= 3) s.e = Math.round((s.e ? (s.e + cur.eSum / cur.eN) / 2 : cur.eSum / cur.eN) * 1000) / 1000;
    s.l = Date.now();
    saveStatsSoon();
  }
  var saveStatsSoon = debounce(function () {
    try {
      localStorage.setItem('tunebox.stats', JSON.stringify(stats));
      localStorage.setItem('tunebox.history', JSON.stringify(history));
    } catch (e) { storageFull(); }
  }, 2000);
  window.addEventListener('pagehide', function () { if (state.current) finishStats(state.current); saveStatsSoon(); });

  /* ---------------- Tunebox DJ (smart, no AI model needed) ---------------- */
  // Scores every song against what's playing: genre, artist, era, tempo, energy, your favourites,
  // what you play through vs. skip, and what was played recently. Then picks with a little randomness.
  function djPick() {
    var ref = state.byId.get(state.queue[state.queue.length - 1]) || state.current;
    if (!state.tracks.length) return null;
    var variety = typeof settings.djVariety === 'number' ? settings.djVariety : 0.5;
    var queued = new Set(state.queue.slice(Math.max(0, state.qIndex)));
    var recentN = Math.min(250, Math.floor(state.tracks.length * 0.6));
    var recent = new Set(history.slice(-recentN));
    state.queue.slice(Math.max(0, state.queue.length - recentN)).forEach(function (id) { var t = state.byId.get(id); if (t) recent.add(t.path); });
    var lastArtists = state.queue.slice(-2).map(function (id) { var t = state.byId.get(id); return t ? artistOf(t).toLowerCase() : ''; });
    var best = [];
    for (var i = 0; i < state.tracks.length; i++) {
      var c = state.tracks[i];
      if (c.broken || c.offline || queued.has(c.id)) continue;
      var sc = Math.random() * (1 + variety * 4);
      if (recent.has(c.path)) sc -= 40;
      if (ref) {
        var ca = artistOf(c).toLowerCase(), ra = artistOf(ref).toLowerCase();
        if (c.genre && ref.genre) sc += c.genre.toLowerCase() === ref.genre.toLowerCase() ? 4 * (1.2 - variety) : -1 * (1 - variety);
        if (lastArtists.indexOf(ca) >= 0 && settings.djArtistGap !== false) sc -= 8;
        else if (ca === ra) sc += 1.5 * (1 - variety);
        if (c.year && ref.year) sc += 2.5 * Math.exp(-Math.abs(c.year - ref.year) / 6);
        if (c.bpm > 0 && ref.bpm > 0) sc += 2.5 * Math.exp(-Math.abs(c.bpm - ref.bpm) / 10);
        var se = stats[c.path], re = stats[ref.path];
        if (se && re && se.e && re.e) sc += 2.5 * (1 - Math.min(1, Math.abs(se.e - re.e) * 4));
      }
      var st = stats[c.path];
      if (st) {
        sc += Math.min(2.5, Math.log(1 + (st.p || 0)) * 0.8);
        sc -= Math.min(5, (st.s || 0) * 1.3);
      } else {
        sc += variety * 1.5; // a nudge towards songs you haven't heard yet
      }
      if (settings.djFavs !== false && favs[c.path]) sc += 2;
      if (best.length < 12 || sc > best[best.length - 1].sc) {
        best.push({ t: c, sc: sc });
        best.sort(function (a, b) { return b.sc - a.sc; });
        if (best.length > 12) best.pop();
      }
    }
    if (!best.length) return null;
    // weighted pick among the best few, so the DJ doesn't become predictable
    var top = best.slice(0, 6), wsum = 0;
    top.forEach(function (b) { b.w = Math.exp((b.sc - top[0].sc) / 2); wsum += b.w; });
    var r = Math.random() * wsum;
    for (var k = 0; k < top.length; k++) { r -= top[k].w; if (r <= 0) return top[k].t.id; }
    return top[0].t.id;
  }
  function djFill() {
    if (!settings.dj || !state.tracks.length) return;
    var added = false;
    while (state.queue.length - Math.max(0, state.qIndex) - 1 < 6) {
      var id = djPick();
      if (id == null) break;
      state.queue.push(id);
      added = true;
    }
    if (added) { state.originalQueue = state.queue.slice(); updateUpNext(); }
  }
  function startDj(seed) {
    if (!state.tracks.length) { toast('Add some music first.'); return; }
    settings.dj = true;
    saveSettings();
    if (state.shuffle) { state.shuffle = false; updateModes(); }
    var s = seed || state.current;
    if (!s) {
      var favList = state.tracks.filter(isFav);
      var pool = favList.length ? favList : state.tracks;
      s = pool[Math.floor(Math.random() * pool.length)];
    }
    state.queue = [s.id];
    state.qIndex = 0;
    if (state.current === s) djFill();
    else loadTrack(s, true);
    if (audio.paused) play();
    updateDjUi();
    toast('Tunebox DJ is on — sit back.', 2200);
  }
  function stopDj() {
    settings.dj = false;
    saveSettings();
    updateDjUi();
    toast('DJ off', 1200);
  }
  function toggleDj() { if (settings.dj) stopDj(); else startDj(); }
  function updateDjUi() {
    $$('[data-cmd="dj"]').forEach(function (b) { b.classList.toggle('on', !!settings.dj); });
    document.body.classList.toggle('dj-on', !!settings.dj);
    $$('.dj-state').forEach(function (el) { el.textContent = settings.dj ? 'On' : 'Off'; });
    if (state.view === 'settings') renderSettings();
    updateUpNext();
  }

  var lastPosState = 0;
  function updateTime() {
    var d = audio.duration || (state.current && state.current.duration) || 0;
    if (!seeking) {
      var p = d ? audio.currentTime / d : 0;
      $$('.seek-range').forEach(function (r) {
        r.value = Math.round(p * 1000);
        r.style.setProperty('--p', (p * 100).toFixed(2) + '%');
      });
      $$('.t-cur').forEach(function (el) { el.textContent = fmtTime(audio.currentTime); });
    }
    $$('.t-dur').forEach(function (el) { el.textContent = fmtTime(d); });
    var nowMs = Date.now();
    if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && d && isFinite(d) && (nowMs - lastPosState > 4000 || seeking)) {
      lastPosState = nowMs;
      try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(audio.currentTime, d), playbackRate: audio.playbackRate }); } catch (e) { /* ignore */ }
    }
    syncWidget();
  }

  function updateVolume() {
    var v = muted ? 0 : vol;
    $$('.vol-range').forEach(function (r) {
      r.value = v;
      r.style.setProperty('--p', (v * 100) + '%');
    });
    $('volPct').textContent = Math.round(v * 100) + '%';
    $$('.mute-btn').forEach(function (b) { b.classList.toggle('muted', muted || vol === 0); });
  }

  var LOSSLESS = { flac: 1, wav: 1, aif: 1, aiff: 1, caf: 1 };
  function updateNowPlaying() {
    if (radio.on) { paintRadio(); return; }
    var t = state.current;
    var sub = t ? t.artist + ' — ' + t.album : 'Pick a song to start';
    $('npTitle').textContent = $('stTitle').textContent = t ? t.title : 'Not playing';
    $('npvTitle').textContent = t ? t.title : '';
    $('npvSub').textContent = t ? t.artist + ' — ' + t.album : '';
    $('npSub').textContent = $('stSub').textContent = sub;
    $('stFormat').textContent = t ? t.ext.toUpperCase() + (LOSSLESS[t.ext] ? ' · LOSSLESS' : '') : '';
    document.title = t ? t.title + ' · ' + t.artist : 'Tunebox';
    updateFavButtons();
    updateUpNext();

    var arts = [$('npArt'), $('stArt'), $('npvArt')];
    arts.forEach(function (el) { el.setAttribute('data-k', t ? t.albumKey : ''); });
    if (!t) { arts.forEach(function (el) { el.innerHTML = ''; }); updateTime(); syncWidget(true); return; }
    arts.forEach(function (el) { paintCover(el, t, t.album); });

    var ms = 'mediaSession' in navigator ? navigator.mediaSession : null;
    var appArt = [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }];
    if (ms && window.MediaMetadata) { try { ms.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: appArt }); } catch (e) { /* ignore */ } }
    getCover(t).then(function (c) { return c ? coverForSession(c.url) : null; }).then(function (art) {
      if (state.current !== t || !ms || !window.MediaMetadata || !art) return;
      try { ms.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: [{ src: art, sizes: '512x512', type: 'image/jpeg' }] }); } catch (e) { /* ignore */ }
    });
    if (!(state.view === 'album' || state.view === 'artist')) applyViewTint();
    syncWidget(true);
  }

  // lock screens and notification shades can't always read blob: links, so hand them a small JPEG
  function coverForSession(url, size) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        try {
          var cv = document.createElement('canvas'), max = size || 512, n = Math.min(max, Math.max(img.naturalWidth, 96));
          cv.width = cv.height = n;
          cv.getContext('2d').drawImage(img, 0, 0, n, n);
          res(cv.toDataURL('image/jpeg', 0.85));
        } catch (e) { res(url); }
      };
      img.onerror = function () { res(null); };
      img.src = url;
    });
  }

  function updateUpNext() {
    var nx = state.qIndex + 1 < state.queue.length ? state.byId.get(state.queue[state.qIndex + 1]) : null;
    $('npvNext').innerHTML = nx ? 'Up next: <b>' + esc(nx.title) + '</b> · ' + esc(nx.artist) : '';
    var list = $('queueList');
    if (!state.queue.length || state.qIndex < 0) {
      list.innerHTML = '<div class="insp-empty">' + (state.tracks.length ? 'Play a song to fill your queue.' : 'Add some music to get started.') + '</div>';
      return;
    }
    var html = '<div class="insp-label">' + (settings.dj ? '✦ DJ picks · ' : 'Playing Next · ') + plural(state.queue.length - state.qIndex, 'Track') + '</div>';
    var end = Math.min(state.queue.length, state.qIndex + 120);
    for (var i = state.qIndex; i < end; i++) {
      var q = state.byId.get(state.queue[i]);
      if (!q) continue;
      var isCur = i === state.qIndex;
      html += '<button class="qrow' + (isCur ? ' playing' : '') + '" data-q="' + i + '">' +
        '<div class="thumb cover">' + coverInner(coverSync.has(q.albumKey) ? coverSync.get(q.albumKey) : undefined, q.album) +
          (isCur ? '<div class="on-art"><span class="eq"><i></i><i></i><i></i></span></div>' : '') + '</div>' +
        '<div class="tt"><div class="t1">' + esc(q.title) + '</div><div class="t2">' + esc(q.artist) + '</div></div>' +
        '<span class="qt">' + (q.duration ? fmtTime(q.duration) : '') + '</span></button>';
      if (!coverSync.has(q.albumKey) && i < state.qIndex + 20) getCover(q).then(upNextSoon);
    }
    if (end < state.queue.length) html += '<div class="insp-empty">+ ' + plural(state.queue.length - end, 'more song') + '</div>';
    list.innerHTML = html;
  }
  var upNextSoon = throttle(function () { updateUpNext(); }, 400);

  /* ---------------- favourites ---------------- */
  var favs = {};
  try { (JSON.parse(localStorage.getItem('tunebox.favs') || '[]') || []).forEach(function (p) { favs[p] = 1; }); } catch (e) { /* ignore */ }
  var HEART_SMALL = '<svg class="heart" viewBox="0 0 24 24"><path fill="currentColor" d="m12 21.4-1.5-1.3C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.5 11.5z"/></svg>';
  function isFav(t) { return !!favs[t.path] || !!(favKeys && favKeys.size && favKeys.has(trackKey(t))); }
  function favCount() {
    var n = 0;
    for (var i = 0; i < state.tracks.length; i++) if (favs[state.tracks[i].path]) n++;
    return n;
  }
  function updateFavButtons() {
    var on = !!(state.current && isFav(state.current));
    $$('[data-cmd="fav"]').forEach(function (b) { b.classList.toggle('on', on); });
  }
  function toggleFav() {
    if (radio.on) { likeRadioSong(); return; }
    var t = state.current;
    if (!t) return;
    if (typeof toggleFavFor === 'function') { toggleFavFor(t); return; }
    if (favs[t.path]) delete favs[t.path]; else favs[t.path] = 1;
    lsSet('tunebox.favs', Object.keys(favs));
    updateFavButtons();
    $('countFavs').textContent = favCount() || '';
    if (state.view === 'favorites') { invalidate(); renderAll(); } else renderRows();
    toast(favs[t.path] ? 'Added to Favourites' : 'Removed from Favourites', 1400);
  }

  /* ---------------- equalizer + visualizer (Web Audio) ---------------- */
  // Built on first play (browsers require a click first). Skipped on iPhone/iPad, where routing
  // audio through Web Audio can stop playback when the screen locks.
  var ac = null, eqNodes = null, analyser = null, freq = null, deckGains = null, trims = null, masterGain = null, leveller = null, levelMakeup = null;
  var preampNode = null, dryNode = null, wetNode = null, limiter = null, convNode = null, eqOut = null, convOn = false;
  var EQ_BANDS = [
    { f: 32, type: 'lowshelf', label: '32' },
    { f: 64, type: 'peaking', label: '64' },
    { f: 125, type: 'peaking', label: '125' },
    { f: 250, type: 'peaking', label: '250' },
    { f: 500, type: 'peaking', label: '500' },
    { f: 1000, type: 'peaking', label: '1K' },
    { f: 2000, type: 'peaking', label: '2K' },
    { f: 4000, type: 'peaking', label: '4K' },
    { f: 8000, type: 'peaking', label: '8K' },
    { f: 16000, type: 'highshelf', label: '16K' }
  ];
  var EQ_PRESETS = {
    flat:      { name: 'Flat',           v: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    bass:      { name: 'Bass Boost',     v: [9, 8, 6, 3, 0, -1, 0, 0, 1, 1] },
    warm:      { name: 'Warm Vinyl',     v: [4, 4, 3, 1, 0, 0, -1, -2, -3, -4] },
    vocal:     { name: 'Vocal',          v: [-3, -2, -1, 1, 4, 5, 4, 2, 0, -1] },
    rock:      { name: 'Rock',           v: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5] },
    hiphop:    { name: 'Hip-Hop',        v: [7, 6, 3, 1, -1, -1, 1, 0, 2, 3] },
    edm:       { name: 'Electronic',     v: [6, 5, 2, 0, -2, 1, 0, 2, 5, 6] },
    party:     { name: 'Loudness',       v: [6, 5, 3, 0, -1, 0, 2, 4, 5, 5] },
    night:     { name: 'Late Night',     v: [-4, -3, -1, 0, 2, 2, 1, 0, -2, -4] },
    bright:    { name: 'Bright',         v: [-2, -1, 0, 0, 0, 1, 3, 5, 6, 7] },
    laptop:    { name: 'Laptop Speakers', v: [-6, -2, 3, 4, 3, 2, 2, 3, 2, 1] },
    classical: { name: 'Classical',      v: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4] }
  };
  var VIBES = {
    normal:    { name: 'Normal',          speed: 1,    pitch: true,  reverb: 0 },
    slowed:    { name: 'Slowed + Reverb', speed: 0.85, pitch: false, reverb: 0.4 },
    chill:     { name: 'Chill',           speed: 0.93, pitch: false, reverb: 0.2 },
    spedup:    { name: 'Sped Up',         speed: 1.15, pitch: false, reverb: 0 },
    nightcore: { name: 'Nightcore',       speed: 1.25, pitch: false, reverb: 0.05 },
    hall:      { name: 'Concert Hall',    speed: 1,    pitch: true,  reverb: 0.35 }
  };
  var eq = settings.eq && settings.eq.length === EQ_BANDS.length ? settings.eq : EQ_PRESETS.flat.v.slice();

  function makeImpulse(secs, decay) {
    var rate = ac.sampleRate, len = Math.floor(rate * secs), buf = ac.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  // decks -> volume boost -> 10-band EQ -> (dry + reverb) -> limiter -> visualizer -> speakers
  function ensureAudioGraph() {
    if (ac || IS_IOS || settings.webAudio === false) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      try { ac = new AC({ latencyHint: 'playback' }); } catch (e0) { ac = new AC(); }
      preampNode = ac.createGain();
      trims = [];
      deckGains = decks.map(function (d, i) {
        var src = ac.createMediaElementSource(d), tr = ac.createGain(), g = ac.createGain();
        src.connect(tr);
        tr.connect(g);
        g.connect(preampNode);
        trims[i] = tr;
        return g;
      });
      eqNodes = EQ_BANDS.map(function (b) {
        var n = ac.createBiquadFilter();
        n.type = b.type;
        n.frequency.value = b.f;
        if (b.type === 'peaking') n.Q.value = 1.4;
        return n;
      });
      // optional "smooth out loudness" gentle compression between the boost and the EQ.
      // A WaveShaper curve is used instead of DynamicsCompressorNode because browsers add a
      // hidden, automatic make-up gain to that node, which made profiles louder even at flat EQ.
      leveller = ac.createWaveShaper();
      leveller.curve = compCurve(-18, 2.5, 12);
      leveller.oversample = 'none';
      levelMakeup = ac.createGain();
      levelMakeup.gain.value = 1;
      leveller.connect(levelMakeup);
      levelMakeup.connect(eqNodes[0]);
      var node = eqNodes[0];
      eqNodes.slice(1).forEach(function (n) { node.connect(n); node = n; });
      routeLeveller();
      dryNode = ac.createGain();
      wetNode = ac.createGain();
      // the reverb is heavy work, so it's only wired in while it's actually turned up
      convNode = ac.createConvolver();
      convNode.buffer = makeImpulse(2.8, 2.4);
      // sound profile: richer bass, mids and highs (after the EQ, before the reverb and limiter)
      node = buildEnhancer(ac, node);
      eqOut = node;
      node.connect(dryNode);
      convNode.connect(wetNode);
      // a soft limiter catches peaks, so big EQ boosts get loud without crackling.
      // It has a fixed, explicit curve: unity gain below -1 dBFS and a soft ceiling at -0.15 dBFS.
      limiter = ac.createWaveShaper();
      limiter.curve = limiterCurve();
      limiter.oversample = '2x';
      dryNode.connect(limiter);
      wetNode.connect(limiter);
      analyser = ac.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      freq = new Uint8Array(analyser.frequencyBinCount);
      masterGain = ac.createGain();
      limiter.connect(analyser);
      analyser.connect(masterGain);
      masterGain.connect(ac.destination);
      // keep audio flowing in the background: if the system pauses the audio engine, wake it again
      ac.onstatechange = function () { if (ac.state !== 'running' && !audio.paused) ac.resume(); };
      watchOutput();
      applyEq();
      applyFx();
      applyVolumeToDecks();
      if (state.current) setTrim(active, state.current);
      if (settings.sinkId && ac.setSinkId) ac.setSinkId(settings.sinkId).catch(function () {});
    } catch (e) {
      ac = null; eqNodes = null; analyser = null; deckGains = null; trims = null; masterGain = null;
    }
  }
  // When headphones/Bluetooth connect or disconnect, phones move the sound to another output.
  // Restarting the audio engine there stops it from stuttering on the new output.
  var outputChanged = false, outputWatched = false, lastDeviceChange = 0;
  function watchOutput() {
    if (outputWatched || !navigator.mediaDevices || !navigator.mediaDevices.addEventListener) return;
    outputWatched = true;
    navigator.mediaDevices.addEventListener('devicechange', function () {
      outputChanged = true;
      lastDeviceChange = Date.now();
      setTimeout(function () { if (!audio.paused) restartOutput(); }, 600);
    });
  }
  function restartOutput() {
    outputChanged = false;
    if (!ac) return Promise.resolve();
    return ac.suspend().catch(function () {}).then(function () {
      return new Promise(function (r) { setTimeout(r, 120); });
    }).then(function () { return ac.resume(); }).catch(function () {});
  }
  // a stutter check: if the audio clock falls behind real time, the output is struggling
  var clockCheck = { at: 0, t: 0, bad: 0, fixes: [] };
  setInterval(function () {
    // only right after headphones/Bluetooth change: under heavy load a restart would only add glitches
    if (!ac || audio.paused || ac.state !== 'running' || Date.now() - lastDeviceChange > 90000) { clockCheck.at = 0; return; }
    var now = performance.now() / 1000, t = ac.currentTime;
    if (clockCheck.at) {
      var real = now - clockCheck.at, got = t - clockCheck.t;
      if (real > 0.5 && got < real * 0.85) clockCheck.bad++; else clockCheck.bad = 0;
      if (clockCheck.bad >= 2) {
        clockCheck.bad = 0;
        clockCheck.fixes = clockCheck.fixes.filter(function (x) { return now - x < 120; });
        clockCheck.fixes.push(now);
        restartOutput();
        if (clockCheck.fixes.length === 3) toast('Sound keeps stuttering on this device. If it continues, turn off Settings → App → Sound effects engine.', 6000);
      }
    }
    clockCheck.at = now;
    clockCheck.t = t;
  }, 1000);

  /* ---------------- sound profiles ----------------
     Built on how good small-speaker audio is done:
     1. Loudness at low volume (equal-loudness / ISO 226): as you turn the volume down your ears
        lose the bass first, so bass (and a little treble) is added back gradually — none at full
        volume, capped so it never gets boomy.
     2. Bass protection at high volume: a limiter on the bass band only (what laptop/phone
        "smart amps" do), so loud bass doesn't distort small speakers — the rest stays untouched.
     3. Virtual bass done gently: only the bass band is used, the overtones it makes follow the
        bass's own loudness (|x| rectifier — no hard clipping, so every bass note keeps its
        level), and they're filtered to a clean band.
     4. Do no harm: profiles are light; "Off" bypasses everything. */
  var SOUND_PROFILES = {
    rich:       { name: 'Rich',            desc: 'Fuller bass and warmth, clear highs — great on earbuds, headphones and speakers.', hp: 15, low: [90, 3], mid: [250, 1], pres: [3200, 0.8], air: [11000, 1.5], vb: 0.3, vb2: 0.4, vbBand: [100, 450], ex: 0.04, width: 1.12, comp: 0.25, gain: 0, lowThr: -14, small: false },
    laptop:     { name: 'Laptop speakers', desc: 'Light touch for built-in speakers: deeper-sounding bass, kept clean when loud, and fuller sound when quiet.', hp: 40, low: [120, 0], mid: [300, -0.5], pres: [3000, 1], air: [10000, 1], vb: 0.3, vb2: 0.25, vbBand: [110, 500], ex: 0.03, width: 1.1, comp: 0.15, gain: 0, lowThr: -20, small: true },
    phone:      { name: 'Phone speaker',   desc: 'For the phone’s own speaker: bass you can actually hear on it, clear voices, no distortion when loud.', hp: 60, low: [200, 1.5], mid: [400, 1.5], pres: [2500, 0.5], air: [9000, 1], vb: 0.9, vb2: 1.0, vbBand: [200, 900], ex: 0.03, width: 1.0, comp: 0.3, gain: 0, lowThr: -16, small: true },
    headphones: { name: 'Headphones',      desc: 'Tight, punchy bass and detail, without widening.', hp: 10, low: [80, 2.5], mid: [250, 0.5], pres: [3500, 0.5], air: [12000, 1.5], vb: 0.05, vb2: 0, vbBand: [100, 400], ex: 0.03, width: 1.0, comp: 0.15, gain: 0, lowThr: -6, small: false },
    bass:       { name: 'Bass boost',      desc: 'Heavy, full low end.', hp: 15, low: [90, 6], mid: [250, 1], pres: [3000, 0.5], air: [11000, 1], vb: 0.5, vb2: 0.5, vbBand: [100, 450], ex: 0.03, width: 1.1, comp: 0.3, gain: 0, lowThr: -8, small: false },
    vocal:      { name: 'Vocal',           desc: 'Clear voices and lyrics — good for podcasts and soft songs.', hp: 70, low: [120, -1], mid: [1500, 2], pres: [3000, 2.5], air: [10000, 1.5], vb: 0.1, vb2: 0, vbBand: [120, 500], ex: 0.05, width: 1.05, comp: 0.3, gain: 0, lowThr: -12, small: false },
    off:        { name: 'Off',             desc: 'No extra processing — the song exactly as it was mixed.', off: true, hp: 10, low: [100, 0], mid: [1200, 0], pres: [3200, 0], air: [11000, 0], vb: 0, vbBand: [100, 450], ex: 0, width: 1, comp: 0, gain: 0, lowThr: 0, small: false }
  };
  var enh = null;
  var curveCache = {};
  // Soft-knee compression curve with unity gain below the threshold (no hidden make-up gain).
  // thrDb is the threshold in dBFS, ratio the compression ratio, kneeDb the knee width in dB.
  function compCurve(thrDb, ratio, kneeDb) {
    var key = thrDb + '|' + ratio + '|' + kneeDb;
    if (curveCache[key]) return curveCache[key];
    var n = 4096, c = new Float32Array(n), r = Math.max(1, ratio), k = Math.max(0, kneeDb || 0);
    for (var i = 0; i < n; i++) {
      var x = i * 2 / (n - 1) - 1, a = Math.abs(x), y;
      if (a < 1e-7) y = a;
      else {
        var L = 20 * Math.log10(a), gr = 0;
        if (L > thrDb + k / 2) gr = (L - thrDb) * (1 - 1 / r);
        else if (k > 0 && L > thrDb - k / 2) gr = (1 - 1 / r) * Math.pow(L - thrDb + k / 2, 2) / (2 * k);
        y = a * Math.pow(10, -gr / 20);
      }
      c[i] = x < 0 ? -y : y;
    }
    curveCache[key] = c;
    return c;
  }
  // Final safety limiter: perfectly clean (unity) below -1 dBFS, smoothly rounded above it.
  function limiterCurve() {
    if (curveCache.limiter) return curveCache.limiter;
    var n = 8192, c = new Float32Array(n), T = Math.pow(10, -1 / 20), head = 1 - T - 0.015;
    for (var i = 0; i < n; i++) {
      var x = i * 2 / (n - 1) - 1, a = Math.abs(x), y;
      if (a <= T) y = a;
      else { var u = (a - T) / (1 - T); y = T + head * Math.tanh(1.2 * u) / Math.tanh(1.2); }
      c[i] = x < 0 ? -y : y;
    }
    curveCache.limiter = c;
    return c;
  }
  function rectifierCurve() { var n = 4096, c = new Float32Array(n); for (var i = 0; i < n; i++) c[i] = Math.abs(i * 2 / n - 1); return c; }
  function softCurve(drive) { var n = 2048, c = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = Math.tanh(drive * x) / Math.tanh(drive); } return c; }
  function buildEnhancer(c, input) {
    var bq = function (type, f, q) { var b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
    var g = function (v) { var x = c.createGain(); x.gain.value = v; return x; };
    var e = {};
    // (2) bass protection: split at 150 Hz (Linkwitz-Riley, sums flat), limit only the lows
    e.xLo1 = bq('lowpass', 150, 0.7071); e.xLo2 = bq('lowpass', 150, 0.7071);
    e.xHi1 = bq('highpass', 150, 0.7071); e.xHi2 = bq('highpass', 150, 0.7071);
    e.lowLim = c.createWaveShaper(); e.lowLim.curve = compCurve(0, 1, 0); e.lowLim.oversample = 'none';
    e.split = g(1);
    input.connect(e.xLo1); e.xLo1.connect(e.xLo2); e.xLo2.connect(e.lowLim); e.lowLim.connect(e.split);
    // The waveshaper is instantaneous, so the highs line up with the lows without a delay.
    e.hiDelay = c.createDelay(0.05); e.hiDelay.delayTime.value = 0;
    input.connect(e.xHi1); e.xHi1.connect(e.xHi2); e.xHi2.connect(e.hiDelay); e.hiDelay.connect(e.split);
    // tone: profile shape + (1) loudness at low volume
    e.hp = bq('highpass', 15, 0.7);
    e.low = bq('lowshelf', 100); e.mid = bq('peaking', 1200, 0.8); e.pres = bq('peaking', 3200, 1.0); e.air = bq('highshelf', 11000);
    e.lcLow = bq('lowshelf', 110); e.lcHigh = bq('highshelf', 9000);
    e.sum = g(1);
    e.split.connect(e.hp); e.hp.connect(e.low); e.low.connect(e.mid); e.mid.connect(e.pres); e.pres.connect(e.air); e.air.connect(e.lcLow); e.lcLow.connect(e.lcHigh); e.lcHigh.connect(e.sum);
    // (3) virtual bass: band-limited lows -> rectifier (overtones follow the bass level) -> clean band
    e.vbIn1 = bq('lowpass', 120, 0.7071); e.vbIn2 = bq('lowpass', 120, 0.7071);
    e.vbShape = c.createWaveShaper(); e.vbShape.curve = rectifierCurve(); e.vbShape.oversample = '4x';
    e.vbHp1 = bq('highpass', 100, 0.7071); e.vbHp2 = bq('highpass', 100, 0.7071);
    e.vbLp = bq('lowpass', 450, 0.7071);
    e.vbGain = g(0);
    e.split.connect(e.vbIn1); e.vbIn1.connect(e.vbIn2); e.vbIn2.connect(e.vbShape); e.vbShape.connect(e.vbHp1); e.vbHp1.connect(e.vbHp2); e.vbHp2.connect(e.vbLp); e.vbLp.connect(e.vbGain); e.vbGain.connect(e.sum);
    // rectifying again gives overtones at 4x the note — that's what lets the deepest notes (30–60 Hz) be heard too
    e.vb2Pre = bq('highpass', 50, 0.7071);
    e.vb2Shape = c.createWaveShaper(); e.vb2Shape.curve = rectifierCurve(); e.vb2Shape.oversample = '4x';
    e.vb2Hp = bq('highpass', 100, 0.7071); e.vb2Lp = bq('lowpass', 450, 0.7071);
    e.vb2Gain = g(0);
    e.vbShape.connect(e.vb2Pre); e.vb2Pre.connect(e.vb2Shape); e.vb2Shape.connect(e.vb2Hp); e.vb2Hp.connect(e.vb2Lp); e.vb2Lp.connect(e.vb2Gain); e.vb2Gain.connect(e.sum);
    // a light exciter for air
    e.exIn = bq('highpass', 4000, 0.7);
    e.exShape = c.createWaveShaper(); e.exShape.curve = softCurve(2); e.exShape.oversample = '2x';
    e.exGain = g(0);
    e.split.connect(e.exIn); e.exIn.connect(e.exShape); e.exShape.connect(e.exGain); e.exGain.connect(e.sum);
    // stereo width (mid/side)
    e.sp = c.createChannelSplitter(2); e.mg = c.createChannelMerger(2);
    e.ll = g(1); e.rr = g(1); e.lr = g(0); e.rl = g(0);
    e.sum.connect(e.sp);
    e.sp.connect(e.ll, 0); e.sp.connect(e.rl, 0); e.sp.connect(e.rr, 1); e.sp.connect(e.lr, 1);
    e.ll.connect(e.mg, 0, 0); e.lr.connect(e.mg, 0, 0); e.rr.connect(e.mg, 0, 1); e.rl.connect(e.mg, 0, 1);
    // gentle parallel compression for density (fixed curve, no hidden make-up gain)
    e.out = g(1); e.dry = g(1);
    e.comp = c.createWaveShaper(); e.comp.curve = compCurve(-30, 3, 12); e.comp.oversample = 'none';
    e.compGain = g(0);
    e.dryDelay = c.createDelay(0.05); e.dryDelay.delayTime.value = 0; // instantaneous curve, no delay needed
    e.mg.connect(e.dryDelay); e.dryDelay.connect(e.dry); e.dry.connect(e.out);
    e.mg.connect(e.comp); e.comp.connect(e.compGain); e.compGain.connect(e.out);
    e.makeup = g(1);
    e.out.connect(e.makeup);
    e.ctx = c;
    e.makeup.__enh = e;
    if (c === ac) { enh = e; applySoundProfile(true); }
    return e.makeup;
  }
  var outputLabel = '';
  var applyLoudnessSoon = throttle(function () { applySoundProfile(); }, 120);
  // "Auto" picks a profile from what's playing the sound
  function autoProfile() {
    var lab = (settings.sinkId ? settings.sinkLabel : outputLabel) || '';
    var k = lab ? devKind(lab) : '';
    if (k === 'headphones') return 'headphones';
    if (k === 'speaker' || k === 'tv') return 'rich';
    // Bluetooth adds a lot of delay: on a phone or Mac that means earbuds or a BT speaker, not the built-in one
    var lat = ac && typeof ac.outputLatency === 'number' ? ac.outputLatency : 0;
    if (lat > 0.1) return 'rich';
    if (IS_PHONE) return 'phone';
    if (k === 'laptop' || /macbook/i.test(lab) || /Macintosh/.test(navigator.userAgent)) return 'laptop';
    return 'rich';
  }
  function soundProfileName() { var p = settings.soundProfile || 'auto'; return p === 'auto' ? autoProfile() : (SOUND_PROFILES[p] ? p : 'rich'); }
  function loudnessOn() { return settings.loudnessComp !== false; }
  function applySoundProfile(now, e) {
    e = e || enh;
    if (!e) return;
    var c = e.ctx, P = SOUND_PROFILES[soundProfileName()] || SOUND_PROFILES.rich, t = c.currentTime, tc = now ? 0.001 : 0.12;
    var set = function (param, v) { param.setTargetAtTime(v, t, tc); };
    // (1) loudness at low volume, from the volume you've set (0 dB = full volume)
    var v = Math.max(0.01, muted ? 1 : vol), att = -20 * Math.log10(v), useLC = loudnessOn() && !P.off;
    var lcBass = useLC ? Math.min(P.small ? 6 : 9, att * 0.33) : 0;
    var lcTreb = useLC ? Math.min(3, att * 0.1) : 0;
    // near full volume on small speakers, ease the bass off a little (they distort first)
    var hot = P.small && v > 0.85 ? (v - 0.85) / 0.15 * 2 : 0;
    set(e.hp.frequency, P.hp);
    set(e.low.frequency, P.low[0]); set(e.low.gain, P.low[1] - hot);
    set(e.mid.frequency, P.mid[0]); set(e.mid.gain, P.mid[1]);
    set(e.pres.frequency, P.pres[0]); set(e.pres.gain, P.pres[1]);
    set(e.air.frequency, P.air[0]); set(e.air.gain, P.air[1]);
    set(e.lcLow.gain, P.small ? Math.min(2, lcBass * 0.35) : lcBass); // small speakers get the rest as overtones
    set(e.lcHigh.gain, lcTreb);
    var lcKey = P.off ? 'off' : (P.lowThr + '|6');
    if (e._lowCurveKey !== lcKey) { e._lowCurveKey = lcKey; e.lowLim.curve = P.off ? compCurve(0, 1, 0) : compCurve(P.lowThr, 6, 6); }
    var vbBoost = P.small ? 1 + Math.min(0.4, att * 0.02) : 1;
    set(e.vbGain.gain, P.vb * vbBoost);
    set(e.vb2Gain.gain, P.vb * vbBoost * (P.vb2 || 0));
    set(e.vbHp1.frequency, P.vbBand[0]); set(e.vbHp2.frequency, P.vbBand[0]); set(e.vbLp.frequency, P.vbBand[1]);
    set(e.vb2Hp.frequency, P.vbBand[0]); set(e.vb2Lp.frequency, P.vbBand[1]);
    set(e.exGain.gain, P.ex);
    var a = (1 + P.width) / 2, b = (1 - P.width) / 2;
    set(e.ll.gain, a); set(e.rr.gain, a); set(e.lr.gain, b); set(e.rl.gain, b);
    set(e.compGain.gain, P.comp * 0.5);
    set(e.dry.gain, 1 - P.comp * 0.5);
    set(e.makeup.gain, Math.pow(10, P.gain / 20));
    if (e === enh) {
      $$('.sp-chip').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-sp') === (settings.soundProfile || 'auto')); });
      $$('.sp-desc').forEach(function (x) { x.textContent = soundProfileDesc(); });
    }
  }
  function soundProfileDesc() {
    var n = soundProfileName(), P = SOUND_PROFILES[n];
    if (IS_IOS) return 'Sound profiles aren’t available on iPhone and iPad — Safari doesn’t allow sound processing there.';
    if (settings.webAudio === false) return 'Turn on Settings → App → Sound effects engine to use sound profiles.';
    return ((settings.soundProfile || 'auto') === 'auto' ? 'Auto chose “' + P.name + '” for what’s playing the sound. ' : '') + P.desc;
  }
  function soundProfileChips() {
    var cur = settings.soundProfile || 'auto';
    return '<div class="vibe-chips sp-chips">' + [['auto', 'Auto']].concat(Object.keys(SOUND_PROFILES).map(function (k) { return [k, SOUND_PROFILES[k].name]; })).map(function (o) {
      return '<button class="sp-chip' + (o[0] === cur ? ' on' : '') + '" data-sp="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  setInterval(function () { if (enh && (settings.soundProfile || 'auto') === 'auto' && !audio.paused) applySoundProfile(); }, 5000);
  function renderSoundProfileBox() { var b = $('spChips'); if (b) b.innerHTML = soundProfileChips(); $$('.sp-desc').forEach(function (x) { x.textContent = soundProfileDesc(); }); }
  function setSoundProfile(name) {
    settings.soundProfile = name;
    saveSettings();
    ensureAudioGraph();
    applySoundProfile();
    toast('Sound: ' + (name === 'auto' ? 'Auto (' + SOUND_PROFILES[soundProfileName()].name + ')' : SOUND_PROFILES[name].name), 1400);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sp]');
    if (b && !b.closest('#tour')) setSoundProfile(b.getAttribute('data-sp'));
  });
  // Auto follows the output: switching to headphones or speakers changes the profile
  function refreshOutputLabel() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then(function (l) {
      var d = l.filter(function (x) { return x.kind === 'audiooutput' && x.deviceId === 'default' && x.label; })[0];
      outputLabel = d ? d.label.replace(/^Default\s*-\s*/i, '') : '';
      if ((settings.soundProfile || 'auto') === 'auto') applySoundProfile();
    }).catch(function () {});
  }
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', function () { setTimeout(refreshOutputLabel, 500); });
  refreshOutputLabel();
  renderSoundProfileBox();

  function routeLeveller() {
    if (!preampNode || !leveller) return;
    try { preampNode.disconnect(); } catch (e) { /* ignore */ }
    preampNode.connect(settings.compress ? leveller : eqNodes[0]);
  }
  function applyEq() {
    if (!eqNodes) return;
    for (var i = 0; i < eqNodes.length; i++) eqNodes[i].gain.setTargetAtTime(eq[i], ac.currentTime, 0.05);
  }
  // Boosts make the signal hotter; leave a little automatic headroom so presets don't distort.
  function autoPreampDb() {
    var mx = 0;
    for (var i = 0; i < eq.length; i++) if (eq[i] > mx) mx = eq[i];
    return -Math.min(9, mx * 0.5);
  }
  function applyFx() {
    applyRate();
    if (!ac) return;
    var pre = (typeof settings.preamp === 'number' ? settings.preamp : 0) + autoPreampDb();
    preampNode.gain.setTargetAtTime(Math.pow(10, pre / 20), ac.currentTime, 0.05);
    var r = settings.reverb || 0;
    if (r > 0 && !convOn) { eqOut.connect(convNode); convOn = true; }
    else if (r <= 0 && convOn) { try { eqOut.disconnect(convNode); } catch (e) { /* ignore */ } convOn = false; }
    wetNode.gain.setTargetAtTime(r * 1.2, ac.currentTime, 0.08);
    dryNode.gain.setTargetAtTime(1 - r * 0.35, ac.currentTime, 0.08);
  }
  function buildEqBands() {
    $('eqBands').innerHTML = EQ_BANDS.map(function (b, i) {
      return '<div class="eq-band"><b id="eqv' + i + '">0</b>' +
        '<div class="eq-slot"><input type="range" class="mac-slider" data-band="' + i + '" min="-15" max="15" step="1" value="0" aria-label="' + b.label + ' Hz"></div>' +
        '<span>' + b.label + '</span></div>';
    }).join('');
    $('eqPresets').innerHTML = Object.keys(EQ_PRESETS).map(function (k) {
      return '<button data-eq="' + k + '">' + EQ_PRESETS[k].name + '</button>';
    }).join('');
    $('vibes').innerHTML = Object.keys(VIBES).map(function (k) {
      return '<button data-vibe="' + k + '">' + VIBES[k].name + '</button>';
    }).join('');
  }
  function eqPresetKey() {
    var key = '';
    Object.keys(EQ_PRESETS).forEach(function (k) { if (EQ_PRESETS[k].v.join() === eq.join()) key = k; });
    return key;
  }
  function vibeKey() {
    var key = '';
    Object.keys(VIBES).forEach(function (k) {
      var v = VIBES[k];
      if (Math.abs(speed() - v.speed) < 0.001 && (settings.preservePitch !== false) === v.pitch && Math.abs((settings.reverb || 0) - v.reverb) < 0.001) key = k;
    });
    return key;
  }
  function setFill(r, min, max) { r.style.setProperty('--p', ((r.value - min) / (max - min) * 100) + '%'); }
  function renderEq() {
    $$('#eqBands input').forEach(function (r, i) {
      r.value = eq[i];
      setFill(r, -15, 15);
      $('eqv' + i).textContent = (eq[i] > 0 ? '+' : '') + eq[i];
    });
    var key = eqPresetKey(), vk = vibeKey();
    $$('#eqPresets button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-eq') === key); });
    $$('#vibes button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-vibe') === vk); });
    $('eqMiniSum').textContent = (key ? EQ_PRESETS[key].name : 'Custom') + (vk && vk !== 'normal' ? ' · ' + VIBES[vk].name : '');
    var pre = $('eqPreamp'); pre.value = settings.preamp || 0; setFill(pre, -12, 12);
    $('eqPreampVal').textContent = (pre.value > 0 ? '+' : '') + pre.value + ' dB';
    var sp = $('fxSpeed'); sp.value = speed(); setFill(sp, 0.5, 1.5);
    $('fxSpeedVal').textContent = speed().toFixed(2) + '×';
    var rv = $('fxReverb'); rv.value = settings.reverb || 0; setFill(rv, 0, 0.8);
    $('fxReverbVal').textContent = Math.round((settings.reverb || 0) * 100) + '%';
    var trim = autoPreampDb();
    $('eqNote').textContent = IS_IOS ? 'On iPhone / iPad only speed works — the browser there doesn’t allow EQ or reverb.' : (trim < -0.05 ? 'Auto headroom ' + trim.toFixed(1) + ' dB keeps boosted presets from clipping.' : '');
  }
  var saveEqSoon = debounce(function () { saveSettings(); }, 220);
  function setEq(vals, lazy) {
    eq = vals.slice();
    settings.eq = eq;
    if (lazy) saveEqSoon(); else saveSettings();
    applyEq();
    renderEq();
    if (state.view === 'settings') renderSettings();
  }
  function setVibe(k) {
    var v = VIBES[k];
    settings.speed = v.speed;
    settings.preservePitch = v.pitch;
    settings.reverb = v.reverb;
    saveSettings();
    applyFx();
    renderEq();
    if (state.view === 'settings') renderSettings();
    if (k !== 'normal') toast(v.name + ' on', 1300);
  }
  var eqPanelMin = false;
  function setEqMinimized(on) {
    eqPanelMin = !!on;
    var p = $('eqPanel');
    p.classList.toggle('eq-minimized', eqPanelMin);
    var b = $('eqMin');
    if (b) {
      b.title = eqPanelMin ? 'Expand equalizer' : 'Minimise equalizer';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-expanded', eqPanelMin ? 'false' : 'true');
    }
  }
  function toggleEqPanel(force) {
    var p = $('eqPanel');
    var show = typeof force === 'boolean' ? force : p.hidden;
    p.hidden = !show;
    if (show) { ensureAudioGraph(); renderEq(); }
    setEqMinimized(false);
    $('btnEq').classList.toggle('on', show);
  }

  var viz = $('viz'), vctx = viz.getContext('2d');
  var BARS = 32, barH = new Float32Array(BARS), vizRunning = false, vizFrame = 0, vizPhase = 0;
  function vizVisible() { return viz.offsetParent !== null && !document.hidden; }
  var vizGrad = null, vizGradAt = 0;
  function startViz() {
    if (vizRunning) return;
    vizRunning = true;
    requestAnimationFrame(drawViz);
  }
  function drawViz() {
    vizFrame++;
    var playing = !audio.paused;
    if (!vizVisible()) { vizRunning = false; return; }
    if (vizFrame % 2 === 0) { // ~30 fps is plenty and halves the work on older Macs
      var w = viz.width, h = viz.height, gap = 6;
      var bw = (w - gap * (BARS - 1)) / BARS;
      vctx.clearRect(0, 0, w, h);
      if (vizFrame - vizGradAt > 60 || !vizGrad) {
        var cs = getComputedStyle(document.documentElement);
        vizGrad = vctx.createLinearGradient(0, 0, w, 0);
        vizGrad.addColorStop(0, 'rgb(' + cs.getPropertyValue('--tint').trim() + ')');
        vizGrad.addColorStop(1, 'rgb(' + cs.getPropertyValue('--tint2').trim() + ')');
        vizGradAt = vizFrame;
      }
      vctx.fillStyle = vizGrad;
      if (analyser && playing) analyser.getByteFrequencyData(freq);
      vizPhase += playing ? 0.12 : 0;
      var settled = true;
      for (var i = 0; i < BARS; i++) {
        var target = 6;
        if (playing) {
          var centre = 1 - Math.abs((i - BARS / 2) / (BARS / 2)) * 0.5;
          if (analyser) {
            var bin = Math.min(freq.length - 1, Math.floor(i / BARS * 30) + 1);
            target = Math.max(6, (freq[bin] / 255) * h * centre + (Math.sin(vizPhase + i * 0.45) * 0.5 + 0.5) * 8);
          } else {
            target = Math.max(6, (Math.sin(vizPhase + i * 0.5) * 0.5 + 0.5) * h * 0.6 * centre);
          }
        }
        barH[i] += (target - barH[i]) * 0.25;
        if (Math.abs(barH[i] - target) > 0.5) settled = false;
        var bh = Math.min(h, barH[i]);
        vctx.fillRect(i * (bw + gap), (h - bh) / 2, bw, bh);
      }
      if (!playing && settled) { vizRunning = false; return; } // stop the loop while paused
    }
    requestAnimationFrame(drawViz);
  }
  document.addEventListener('visibilitychange', function () {
    if (ac && ac.state !== 'running' && !audio.paused) ac.resume();
    if (!document.hidden) startViz();
  });

  /* ---------------- theme ---------------- */
  function applyTheme() {
    if (settings.theme) document.documentElement.setAttribute('data-theme', settings.theme);
    else document.documentElement.removeAttribute('data-theme');
  }
  function toggleTheme() {
    var cur = settings.theme || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    settings.theme = cur === 'light' ? 'dark' : 'light';
    saveSettings();
    applyTheme();
    toast(settings.theme === 'light' ? 'Light mode' : 'Dark mode', 1200);
  }
  applyTheme();

  function updateModes() {
    $$('[data-cmd="shuffle"]').forEach(function (b) { b.classList.toggle('on', state.shuffle); });
    $$('[data-cmd="repeat"]').forEach(function (b) {
      b.classList.toggle('on', state.repeat !== 'off');
      b.classList.toggle('one', state.repeat === 'one');
      b.title = 'Repeat: ' + state.repeat + ' (R)';
    });
    updateUpNext();
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    if (state.queue.length) { if (state.shuffle) applyShuffle(); else unshuffle(); }
    if (state.view === 'queue') { invalidate(); renderAll(); }
    updateModes();
    saveSettings();
    toast(state.shuffle ? 'Shuffle on' : 'Shuffle off', 1200);
  }
  function cycleRepeat() {
    state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
    updateModes();
    saveSettings();
    toast({ off: 'Repeat off', all: 'Repeat all', one: 'Repeat this song' }[state.repeat], 1200);
  }

  /* ---------------- Now Playing screen ---------------- */

  function openNowPlaying() { showStage(true); }
  function closeNowPlaying() { if (state.stage) showStage(false); }

  /* ---------------- lyrics (.lrc next to the song, or embedded in its tags) ---------------- */
  function readText(file) {
    if (file.text) return file.text();
    return new Promise(function (res) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { res(''); };
      fr.readAsText(file);
    });
  }
  // Lyrics: plain text, synced .lrc lines, or "enhanced" .lrc with a time for every word
  // ([00:12.30]<00:12.30>Hello <00:12.80>world). When a file only has line times, each word's
  // timing is estimated from the line's length so the words still light up as they're sung.
  function parseLyrics(text) {
    var lines = [], plain = [], offset = 0;
    var om = /\[offset:\s*([+-]?\d+)\s*\]/i.exec(text);
    if (om) offset = parseInt(om[1], 10) / 1000;
    var tsRe = /\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g;
    text.replace(/\r/g, '').split('\n').forEach(function (l) {
      l = l.trim();
      var m = /^((?:\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\])+)(.*)$/.exec(l);
      if (m) {
        var body = m[2].trim(), tm;
        tsRe.lastIndex = 0;
        while ((tm = tsRe.exec(m[1]))) lines.push({ t: Math.max(0, parseInt(tm[1], 10) * 60 + parseFloat(tm[2].replace(':', '.')) - offset), raw: body });
      } else if (!/^\[[a-z]+:.*\]$/i.test(l)) {
        plain.push(l);           // skip [ar:…] style header tags
      }
    });
    if (!lines.length) {
      while (plain.length && !plain[0]) plain.shift();
      return plain.length ? { lines: plain.map(function (x) { return { t: 0, text: x, words: null }; }), synced: false } : null;
    }
    lines.sort(function (a, b) { return a.t - b.t; });
    // a line lasts until the next time stamp (an empty timed line marks the end of singing)
    lines.forEach(function (ln, i) { ln.end = i + 1 < lines.length ? lines[i + 1].t : ln.t + 6; });
    var out = [];
    lines.forEach(function (ln) {
      var words = [], wr = /<(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)>([^<]*)/g, wm, exact = false;
      if (/<\d{1,3}:\d{1,2}/.test(ln.raw)) {
        while ((wm = wr.exec(ln.raw))) {
          var wt = parseInt(wm[1], 10) * 60 + parseFloat(wm[2].replace(':', '.')) - offset;
          if (wm[3]) words.push({ t: wt, w: wm[3] }); else if (words.length) words[words.length - 1].stop = wt;
        }
        exact = words.length > 0;
      }
      var txt = exact ? words.map(function (w) { return w.w; }).join('').replace(/\s+/g, ' ').trim() : ln.raw.replace(/<[^>]*>/g, '').trim();
      if (!txt) return;
      if (exact) {
        words.forEach(function (w, i) { w.d = Math.max(0.08, (w.stop || (i + 1 < words.length ? words[i + 1].t : ln.end)) - w.t); });
        words = words.filter(function (w) { return w.w.trim(); });
      } else {
        words = estimateWords(txt, ln.t, ln.end);
      }
      out.push({ t: ln.t, end: ln.end, text: txt, words: words, exact: exact });
    });
    return out.length ? { lines: out, synced: true } : null;
  }
  function estimateWords(txt, t0, t1) {
    var parts = txt.split(/\s+/).filter(Boolean);
    var span = Math.max(0.6, t1 - t0);
    // most singers finish a line before the next starts; long gaps are held notes or breaks
    var sung = Math.min(span * 0.88, parts.length * 0.7 + 0.8);
    var weights = parts.map(function (w) { return w.replace(/[^\wÀ-￿]/g, '').length + 2; });
    var total = weights.reduce(function (a, b) { return a + b; }, 0), at = t0;
    return parts.map(function (w, i) {
      var d = sung * weights[i] / total, o = { t: at, d: d, w: w };
      at += d;
      return o;
    });
  }
  function loadLyrics(t) {
    state.lyrics = null;
    lyricIdx = -1;
    renderLyrics();
    var key = t.path.replace(/\.[^.\/]+$/, '').toLowerCase();
    var lrc = state.lrcFiles.get(key);
    var p = lrc ? readText(lrc) : t.offline ? Promise.resolve('') : Meta.read(t.file, t.ext, true).then(function (m) { return m.lyrics; });
    p.then(function (txt) {
      if (state.current !== t) return;
      state.lyrics = txt ? parseLyrics(txt) : null;
      renderLyrics();
      if (!state.lyrics || !state.lyrics.synced) noLocalLyrics(t);
    }).catch(function () { if (state.current === t) noLocalLyrics(t); });
  }

  var lyricIdx = -1, askedLyricsThisVisit = false;
  function wordsOn() { return settings.lyricWords !== false; }
  function lineHtml(l, i, cls) {
    var inner;
    if (l.words && wordsOn()) {
      inner = l.words.map(function (w, j) { return '<span class="lw" data-w="' + j + '">' + esc(w.w.trim()) + '</span>'; }).join(' ');
    } else inner = esc(l.text);
    return '<div class="' + cls + '" data-li="' + i + '">' + inner + '</div>';
  }
  // the same lyrics are shown in up to three places: the side panel, the live line in
  // full screen, and the big full-screen lyrics view
  function lyricBoxes() { return [$('lyricsView'), $('npvLyrics')]; }
  function renderLyrics() {
    var L = state.lyrics;
    var has = !!(L && L.lines.length);
    $('npStage').classList.toggle('has-lyrics', has);
    $('npStage').classList.toggle('lyrics-synced-on', has && L.synced);
    $('lyrExpand').hidden = !has || state.inspTab !== 'lyrics';
    // ask once whether to look up timed lyrics online (sends only song names to LRCLIB)
    $('npvAsk').hidden = !(state.current && settings.lyricsOnline === undefined && !askedLyricsThisVisit && navigator.onLine !== false && !(has && L.synced));
    lyricBoxes().forEach(function (v, n) {
      var big = n === 1;
      if (!state.current) { v.innerHTML = '<div class="insp-empty">Play a song to see its lyrics.</div>'; return; }
      if (!has) {
        v.className = big ? 'npv-lyrics' : 'lyrics-box';
        v.innerHTML = '<div class="insp-empty">No lyrics for this song.' +
          '<div class="lyr-find"><button class="btn small primary" data-lyr="online">Find lyrics online</button>' + (lyricsOnlineAuto() ? '' : '<button class="btn small" data-lyr="always">Always look online</button>') + '</div>' +
          '<small>Sends only the song’s title, artist and length to lrclib.net. Or put a <code>.lrc</code> file with the same name next to the song.</small></div>';
        return;
      }
      v.className = (big ? 'npv-lyrics' : 'lyrics-box') + (L.synced ? ' lyrics-synced' : ' lyrics-plain');
      v.innerHTML = (big ? '<div class="lyr-pad"></div>' : '') + L.lines.map(function (l, i) {
        return l.text ? lineHtml(l, i, 'lyric-line') : '<div class="lyric-gap"></div>';
      }).join('') + (big ? '<div class="lyr-pad end"></div>' : '') +
        (L.synced ? '' : '<div class="lyr-note">These lyrics aren’t timed, so they scroll with the song. <button class="link-btn" data-lyr="online">Find timed lyrics online</button></div>') +
        (L.online ? '<div class="lyr-note">Lyrics from LRCLIB</div>' : '');
    });
    renderLiveLine(-1);
    lyricIdx = -1;
    lastWordKey = '';
    updateLyricHighlight();
    lyricLoop();
  }
  // the live line in full screen: the line being sung now, with the next one underneath
  function renderLiveLine(idx) {
    var box = $('npvLive'), L = state.lyrics;
    if (!L || !L.lines.length) { box.innerHTML = ''; return; }
    if (!L.synced) { box.innerHTML = ''; box.setAttribute('data-idx', 'plain'); return; }
    var cur = idx >= 0 ? L.lines[idx] : null, nx = L.lines[idx + 1];
    var t = audio.currentTime;
    var resting = !cur || (t > cur.end - 0.05 && nx && nx.t - t > 3);
    box.innerHTML = (resting
      ? '<div class="live-cur rest"><span class="dots"><i></i><i></i><i></i></span></div>'
      : lineHtml(cur, idx, 'live-cur')) +
      (nx ? '<div class="live-next">' + esc(nx.text) + '</div>' : '<div class="live-next"></div>');
    box.setAttribute('data-idx', idx + (resting ? 'r' : ''));
  }
  function currentLineIndex(t) {
    var L = state.lyrics, lo = 0, hi = L.lines.length - 1, idx = -1;
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (L.lines[mid].t <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1; }
    return idx;
  }
  var lastWordKey = '', userScrolledAt = 0;
  function updateLyricHighlight() {
    var L = state.lyrics;
    if (!L) return;
    var boxes = lyricBoxes();
    if (!L.synced) { scrollPlain(boxes); return; }
    var t = audio.currentTime + 0.12, idx = currentLineIndex(t);
    var live = $('npvLive'), cur = idx >= 0 ? L.lines[idx] : null, nx = L.lines[idx + 1];
    var resting = !cur || (t > cur.end - 0.05 && nx && nx.t - t > 3);
    if (live.getAttribute('data-idx') !== idx + (resting ? 'r' : '')) renderLiveLine(idx);
    if (idx !== lyricIdx) {
      boxes.forEach(function (v) {
        if (!boxShown(v)) { v.__stale = true; return; }
        v.__stale = false;
        Array.prototype.slice.call(v.querySelectorAll('.lyric-line.active')).forEach(function (el) { el.classList.remove('active', 'near'); });
        Array.prototype.slice.call(v.querySelectorAll('.lyric-line.past')).forEach(function (el) { if (+el.getAttribute('data-li') >= idx) el.classList.remove('past'); });
        if (idx >= 0) {
          var el = v.querySelector('.lyric-line[data-li="' + idx + '"]');
          if (el) {
            el.classList.add('active');
            for (var p = el.previousElementSibling; p && !p.classList.contains('past'); p = p.previousElementSibling) p.classList.add('past');
            scrollToLine(v, el, v.id === 'npvLyrics' ? 0.38 : 0.42);
          }
        }
      });
      lyricIdx = idx;
      lastWordKey = '';
    }
    paintWords(boxes.concat([live]).filter(boxShown), cur, t);
  }
  function paintWords(boxes, cur, t) {
    if (!cur || !cur.words || !wordsOn()) return;
    var wi = -1, prog = 0;
    for (var i = 0; i < cur.words.length; i++) {
      var w = cur.words[i];
      if (t >= w.t) { wi = i; prog = Math.min(1, (t - w.t) / w.d); } else break;
    }
    var key = lyricIdx + ':' + wi + ':' + (prog >= 1 ? 1 : 0);
    var changed = key !== lastWordKey;
    lastWordKey = key;
    boxes.forEach(function (v) {
      var line = v.id === 'npvLive' ? v.querySelector('.live-cur') : v.querySelector('.lyric-line.active');
      if (!line) return;
      var spans = line.__spans || (line.__spans = line.querySelectorAll('.lw'));
      if (changed || line.__wi === undefined) {
        for (var j = 0; j < spans.length; j++) {
          spans[j].classList.toggle('sung', j < wi || (j === wi && prog >= 1));
          spans[j].classList.toggle('now', j === wi && prog < 1);
          if (j !== wi) spans[j].style.removeProperty('--p');
        }
        line.__wi = wi;
      }
      if (wi >= 0 && prog < 1 && spans[wi]) spans[wi].style.setProperty('--p', (prog * 100).toFixed(1) + '%');
    });
  }
  function scrollToLine(v, el, at) {
    if (v.hidden || !v.offsetParent || Date.now() - userScrolledAt < 3500) return;
    var top = el.offsetTop - v.clientHeight * at + el.clientHeight / 2;
    try { v.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { v.scrollTop = Math.max(0, top); }
  }
  // untimed lyrics drift down the page as the song plays
  function scrollPlain(boxes) {
    var d = audio.duration;
    if (!d || audio.paused || Date.now() - userScrolledAt < 5000) return;
    boxes.forEach(function (v) {
      if (v.hidden || !v.offsetParent) return;
      var max = v.scrollHeight - v.clientHeight;
      if (max > 0) v.scrollTop = max * Math.min(1, Math.max(0, (audio.currentTime - 8) / (d - 20)));
    });
  }
  // smooth word fill while lyrics are on screen and music is playing
  var lyricRaf = 0;
  function lyricsVisible() {
    if (!state.lyrics || !state.lyrics.synced) return false;
    return (state.stage && (state.lyricsMode || $('npStage').classList.contains('has-lyrics'))) || (!$('lyricsView').hidden && !!$('lyricsView').offsetParent);
  }
  // ~30 updates a second is plenty for smooth word fill, and half the work of every frame
  var lyricLast = 0;
  function lyricLoop() {
    if (lyricRaf || audio.paused || !lyricsVisible() || !wordsOn()) return;
    lyricRaf = requestAnimationFrame(function step(now) {
      if (now - lyricLast >= (IS_PHONE ? 40 : 30)) { lyricLast = now; updateLyricHighlight(); }
      if (!audio.paused && lyricsVisible() && !document.hidden) lyricRaf = requestAnimationFrame(step);
      else lyricRaf = 0;
    });
  }
  function boxShown(v) { return !v.hidden && !!v.offsetParent; }
  decks.forEach(function (d) { d.addEventListener('play', function () { if (this === audio) lyricLoop(); }); });
  ['wheel', 'touchmove'].forEach(function (ev) {
    lyricBoxes().forEach(function (v) { v.addEventListener(ev, function () { userScrolledAt = Date.now(); }, { passive: true }); });
  });
  // big lyrics view on the full-screen player
  function setLyricsMode(on) {
    state.lyricsMode = !!on && !!state.current;
    $('npStage').classList.toggle('lyrics-mode', state.lyricsMode);
    $$('[data-cmd="np-lyrics"]').forEach(function (b) { b.classList.toggle('on', state.lyricsMode); });
    if (state.lyricsMode) {
      userScrolledAt = 0;
      lyricIdx = -1;
      updateLyricHighlight();
      if (!state.lyrics || !state.lyrics.synced) $('npvLyrics').scrollTop = 0;
      lyricLoop();
    }
  }

  /* ---------------- window presets, drawers, inspector ---------------- */
  var shell = $('shell');
  if (IS_IOS) document.documentElement.classList.add('ios-limited');
  function updateWidthClasses() {
    var w = window.innerWidth;
    shell.classList.toggle('w-split', w < 1100);
    shell.classList.toggle('w-compact', w <= 720);
    if (isListView(state.view)) renderRowsOnScroll();
  }
  function applySidebar() {
    var on = !!settings.sidebarCollapsed;
    shell.classList.toggle('sb-collapsed', on);
    var b = $('btnSidebar');
    if (b) {
      b.title = on ? 'Show sidebar' : 'Hide sidebar';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-expanded', on ? 'false' : 'true');
    }
  }
  function setSidebarCollapsed(on) {
    settings.sidebarCollapsed = !!on;
    saveSettings();
    applySidebar();
    if (isListView(state.view)) renderRowsOnScroll();
  }
  function closeDrawers() { /* no drawers in this layout */ }
  function toggleInspector() { setInspTab(state.inspTab === 'queue' ? 'lyrics' : 'queue'); }
  function applyInspectorSetting() { /* the Now Playing panel is always shown on wide windows */ }
  function restoreLyrics() { setLyricsMode(false); }
  function toggleNpLyrics() {
    if (!state.stage) { showStage(true); setLyricsMode(true); return; }
    setLyricsMode(!state.lyricsMode);
  }
  function setInspTab(tab) {
    state.inspTab = tab;
    $('tabQueue').classList.toggle('on', tab === 'queue');
    $('tabLyrics').classList.toggle('on', tab === 'lyrics');
    $('queueView').hidden = tab !== 'queue';
    $('lyricsView').hidden = tab !== 'lyrics';
    $('lyrExpand').hidden = tab !== 'lyrics' || !state.lyrics;
    $('seeAllQueue').hidden = tab === 'lyrics';
    if (tab === 'lyrics') { userScrolledAt = 0; lyricIdx = -1; updateLyricHighlight(); lyricLoop(); }
  }
  function showInspector(tab) { setInspTab(tab); }

  // Remember the last song + position so the next visit can resume.
  function saveLast() {
    if (!state.current) return;
    try {
      localStorage.setItem('tunebox.last', JSON.stringify({
        path: state.current.path,
        time: audio.currentTime || 0,
        queue: state.queue.map(function (id) { var t = state.byId.get(id); return t ? t.path : ''; }).slice(0, 1000)
      }));
    } catch (e) { storageFull(); }
  }
  var saveLastSoon = throttle(saveLast, 5000);
  window.addEventListener('pagehide', saveLast);

  var restored = false;
  function maybeRestoreLast() {
    if (restored || state.current) return;
    var last;
    try { last = JSON.parse(localStorage.getItem('tunebox.last') || 'null'); } catch (e) { last = null; }
    if (!last || !state.byPath.has(last.path)) return;
    restored = true;
    var ids = (last.queue || []).map(function (p) { var t = state.byPath.get(p); return t ? t.id : null; }).filter(function (x) { return x !== null; });
    var t = state.byPath.get(last.path);
    if (ids.indexOf(t.id) < 0) ids = defaultIds();
    state.queue = ids;
    state.originalQueue = ids.slice();
    state.qIndex = ids.indexOf(t.id);
    loadTrack(t, false, last.time);
  }

  // Remote controls (lock screen, headphones, car): iOS only honours handlers set after playback
  // starts, so this is called again on every 'playing' event. On iOS we also skip the ±10 s seek
  // handlers, because Safari maps those onto the previous/next buttons of some headsets.
  function mediaPrev() {
    if (radio.on) { radioStep(-1); return; }
    if (!state.current) return;
    var i = state.qIndex - 1;
    if (i < 0 && state.repeat === 'all' && state.queue.length) i = state.queue.length - 1;
    if (i >= 0 && state.queue[i] != null && state.byId.get(state.queue[i])) {
      state.qIndex = i;
      loadTrack(state.byId.get(state.queue[i]), !audio.paused);
      return;
    }
    audio.currentTime = 0; lastPosState = 0; updateTime();
  }
  function registerMediaSession() {
    if (!('mediaSession' in navigator)) return;
    var ms = navigator.mediaSession;
    var handlers = {
      play: function () { if (radio.on) radioPlay(); else play(); },
      pause: pause,
      previoustrack: mediaPrev,
      nexttrack: function () { next(false); },
      seekto: function (d) { if (d && typeof d.seekTime === 'number') { if (d.fastSeek && audio.fastSeek) audio.fastSeek(d.seekTime); else audio.currentTime = d.seekTime; lastPosState = 0; updateTime(); } },
      stop: function () { pause(); }
    };
    if (!IS_IOS) {
      handlers.seekbackward = function (d) { audio.currentTime = Math.max(0, audio.currentTime - ((d && d.seekOffset) || 10)); lastPosState = 0; updateTime(); };
      handlers.seekforward = function (d) { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + ((d && d.seekOffset) || 10)); lastPosState = 0; updateTime(); };
    }
    Object.keys(handlers).forEach(function (k) {
      try { ms.setActionHandler(k, handlers[k]); } catch (e) { /* unsupported action */ }
    });
    if (IS_IOS) {
      ['seekbackward', 'seekforward'].forEach(function (k) { try { ms.setActionHandler(k, null); } catch (e) { /* unsupported */ } });
    }
  }
  registerMediaSession();

  /* ------------------------------ opening files ------------------------------ */

  var hasFSA = typeof window.showDirectoryPicker === 'function';

  async function openFolder() {
    if (PICK_SONGS_ONLY) { $('fileInput').click(); return; } // iPhone / native Android: pick songs
    if (IS_ANDROID && !window.showDirectoryPicker) { $('dirInput').click(); return; } // Android browser: pick a whole folder
    if (!hasFSA) { $('dirInput').click(); return; }
    var handle;
    try {
      handle = await window.showDirectoryPicker({ id: 'tunebox-music', startIn: 'music' });
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      try { handle = await window.showDirectoryPicker(); } catch (e2) {
        if (e2 && e2.name === 'AbortError') return;
        $('dirInput').click();
        return;
      }
    }
    await rememberHandle(handle);
    await scanHandle(handle);
  }

  async function scanHandle(handle, opts) {
    var out = [];
    opts = opts || {};
    if (!opts.quiet) setStatus('Looking for music…');
    var complete = true;
    // songs appear in batches while the folder is still being read: the first ones almost at once
    var pending = [], shown = 0, lastFlush = performance.now(), addedTotal = 0, drm = 0, relinkedTotal = 0;
    var flush = function () {
      if (!pending.length) return;
      var batch = pending;
      pending = [];
      var res = ingest(batch, handle.name, { silent: true });
      addedTotal += res.added.length;
      relinkedTotal += res.relinked.length;
      drm += res.drm;
      shown += batch.length;
      lastFlush = performance.now();
      if (!opts.quiet) setStatus('Loading music… ' + plural(state.tracks.length, 'song'));
    };
    var onFile = function (en) {
      out.push(en);
      pending.push(en);
      if (pending.length >= (shown ? 400 : 40) || performance.now() - lastFlush > 350) flush();
    };
    try {
      await walkHandle(handle, handle.name, out, onFile);
    } catch (e) {
      complete = false;
      if (!out.length) {
        // the folder is gone for now — usually a USB stick, SD card or external drive that's unplugged
        setStatus('');
        var cur = folderStatus.get(handle.name);
        if (cur && cur.status === 'ok' && cur.handle && cur.handle !== handle) return false; // another link to it works
        folderMissing(handle, 'missing');
        return false;
      }
      toast('Couldn’t read all of “' + handle.name + '”: ' + (e && e.message ? e.message : e));
    }
    flush();
    setStatus('');
    var wasAway = folderStatus.get(handle.name);
    folderStatus.set(handle.name, { handle: handle, status: 'ok' });
    if (complete) folderIndexGet().then(function (idx) { idx[handle.name] = []; saveFolderIndex(handle.name, out); });
    // a last pass over everything: removes songs that were deleted from the folder, and sums up
    ingest(out, handle.name, { silent: true, root: complete ? handle.name : null, seen: new Set() });
    if (!opts.quiet || addedTotal) {
      if (drm) toast(plural(drm, 'copy-protected iTunes file') + ' (.m4p) skipped — browsers can’t play those.', 5000);
      else if (addedTotal) toast((opts.rescan || opts.quiet ? 'Found ' + plural(addedTotal, 'new song') : 'Added ' + plural(addedTotal, 'song')) + '.');
      else if (!opts.quiet && !relinkedTotal) toast(opts.rescan ? 'No new songs.' : 'No playable music found there.');
    }
    if (wasAway && wasAway.status !== 'ok') toast('“' + handle.name + '” is connected again ✓', 2200);
    renderFolderList();
    return true;
  }

  // Reads a folder tree. Files in each folder are opened many at a time (one by one was the slow part),
  // and every song found is handed to onFile straight away.
  async function walkHandle(dir, prefix, out, onFile) {
    var subdirs = [], files = [];
    for await (var entry of dir.values()) {
      if (entry.name.charAt(0) === '.') continue;
      var path = prefix + '/' + entry.name;
      if (entry.kind === 'directory') {
        subdirs.push([entry, path]);
      } else {
        var ext = extOf(entry.name);
        if (AUDIO_EXT.indexOf(ext) < 0 && IMG_EXT.indexOf(ext) < 0 && ext !== 'm4p' && ext !== 'lrc') continue;
        files.push([entry, path]);
      }
    }
    var LANES = IS_PHONE ? 8 : 24;
    for (var i = 0; i < files.length; i += LANES) {
      var got = await Promise.all(files.slice(i, i + LANES).map(function (f) {
        return f[0].getFile().then(function (file) { return { file: file, path: f[1] }; }, function () { return null; });
      }));
      got.forEach(function (en) { if (!en) return; if (onFile) onFile(en); else out.push(en); });
    }
    // sub-folders a few at a time too
    for (var j = 0; j < subdirs.length; j += 4) {
      await Promise.all(subdirs.slice(j, j + 4).map(function (d) { return walkHandle(d[0], d[1], out, onFile); }));
    }
  }

  function filesFromInput(input) {
    var out = [], root = '';
    for (var i = 0; i < input.files.length; i++) {
      var f = input.files[i];
      var path = f.webkitRelativePath || f.name;
      if (!root && f.webkitRelativePath) root = path.split('/')[0];
      out.push({ file: f, path: path });
    }
    return { entries: out, root: root };
  }

  async function handleDrop(dt) {
    var roots = [];
    if (dt.items && dt.items.length && dt.items[0].webkitGetAsEntry) {
      for (var i = 0; i < dt.items.length; i++) {
        var en = dt.items[i].webkitGetAsEntry();
        if (en) roots.push(en);
      }
    }
    if (!roots.length) {
      var files = [];
      for (var j = 0; j < dt.files.length; j++) files.push({ file: dt.files[j], path: dt.files[j].name });
      ingest(files, '');
      storeFiles(files);
      return;
    }
    setStatus('Looking for music…');
    var out = [], pending = [], shown = 0, lastFlush = performance.now(), added = 0;
    var dirs = roots.filter(function (r) { return r.isDirectory; });
    var rootName = dirs.length ? dirs.map(function (d) { return d.name; }).join(', ') : '';
    var flush = function () {
      if (!pending.length) return;
      var batch = pending;
      pending = [];
      added += ingest(batch, rootName, { silent: true }).added.length;
      shown += batch.length;
      lastFlush = performance.now();
      setStatus('Loading music… ' + plural(state.tracks.length, 'song'));
    };
    var onFile = function (en) {
      out.push(en);
      pending.push(en);
      if (pending.length >= (shown ? 400 : 40) || performance.now() - lastFlush > 350) flush();
    };
    await Promise.all(roots.map(function (r) { return walkEntry(r, '', out, onFile); }));
    flush();
    setStatus('');
    toast(added ? 'Added ' + plural(added, 'song') + '.' : 'No playable music found there.');
    if (!hasFSA || IS_PHONE) storeFiles(out);
  }

  function walkEntry(entry, prefix, out, onFile) {
    var path = prefix ? prefix + '/' + entry.name : entry.name;
    if (entry.isFile) {
      var ext = extOf(entry.name);
      if (AUDIO_EXT.indexOf(ext) < 0 && IMG_EXT.indexOf(ext) < 0 && ext !== 'm4p' && ext !== 'lrc') return Promise.resolve();
      return new Promise(function (res) {
        entry.file(function (f) { var en = { file: f, path: path }; if (onFile) onFile(en); else out.push(en); res(); }, function () { res(); });
      });
    }
    if (!entry.isDirectory) return Promise.resolve();
    var reader = entry.createReader(), all = [];
    return new Promise(function (res) {
      (function readBatch() {
        reader.readEntries(function (batch) {
          if (batch.length) { all = all.concat(batch); readBatch(); return; }
          // many at a time instead of one by one
          var chunks = [];
          for (var c = 0; c < all.length; c += 16) chunks.push(all.slice(c, c + 16));
          chunks.reduce(function (p, chunk) {
            return p.then(function () { return Promise.all(chunk.map(function (child) { return walkEntry(child, path, out, onFile); })); });
          }, Promise.resolve()).then(res);
        }, function () { res(); });
      })();
    });
  }

  /* -------- remembering folders (Chrome / Edge: File System Access API) -------- */

  var dbPromise = null;
  function idbOpen() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no indexedDB')); return; }
      var r = indexedDB.open('tunebox', 2);
      r.onupgradeneeded = function () {
        var db = r.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
      };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
    dbPromise.catch(function () { dbPromise = null; });
    return dbPromise;
  }
  function idbGet(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        var q = db.transaction('kv').objectStore('kv').get(key);
        q.onsuccess = function () { resolve(q.result); };
        q.onerror = function () { resolve(undefined); };
      });
    }).catch(function () { return undefined; });
  }
  function idbSet(key, val) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, key);
        tx.oncomplete = tx.onerror = function () { resolve(); };
      });
    }).catch(function () { /* ignore */ });
  }

  async function rememberHandle(h) {
    var list = (await idbGet('handles')) || [];
    for (var i = 0; i < list.length; i++) {
      try { if (await list[i].isSameEntry(h)) return; } catch (e) { /* ignore */ }
    }
    // the same folder added again (e.g. the drive got a new letter): drop the old, dead link
    list = list.filter(function (x) { return x.name !== h.name; });
    list.push(h);
    await idbSet('handles', list);
  }

  /* ---------------- folders on drives that come and go ---------------- */
  // A folder can be unavailable because its drive is unplugged ('missing'), because the browser
  // needs permission again after a restart ('locked'), or because it was picked without a way to
  // reopen it later ('removed'). Its songs stay in the library, greyed out, from the saved song info.
  var folderStatus = new Map();
  function rootOf(t) { return t.path.split('/')[0]; }
  // the list of songs in each folder, saved as soon as the folder is read
  var folderIndex = null;
  function folderIndexGet() {
    if (folderIndex) return Promise.resolve(folderIndex);
    return idbGet('folderIndex').then(function (x) { folderIndex = x || {}; return folderIndex; }, function () { folderIndex = {}; return folderIndex; });
  }
  function saveFolderIndex(root, entries) {
    if (!root) return;
    folderIndexGet().then(function (idx) {
      var had = new Set(idx[root] || []);
      entries.forEach(function (e) { if (AUDIO_EXT.indexOf(extOf(e.path)) >= 0 && e.path.indexOf(root + '/') === 0) had.add(e.path); });
      idx[root] = Array.from(had);
      idbSet('folderIndex', idx);
    });
  }
  function refreshFolderStates() {
    var waiting = {};
    state.tracks.forEach(function (t) { if (t.offline) waiting[rootOf(t)] = 1; });
    folderStatus.forEach(function (st, name) { if (st.status !== 'ok' && !waiting[name]) st.status = 'ok'; });
    var br = $('reopenBanner').getAttribute('data-root');
    if (br && !waiting[br]) $('reopenBanner').hidden = true;
    renderFolderList();
  }
  function folderMissing(handle, why) {
    var name = handle.name || handle;
    var had = folderStatus.get(name);
    folderStatus.set(name, { handle: handle.name ? handle : (had && had.handle), status: why });
    var n = 0;
    state.tracks.forEach(function (t) { if (rootOf(t) === name && !t.offline && !t.stored) { t.offline = why; n++; } });
    if (state.folders.indexOf(name) < 0) state.folders.push(name);
    return Promise.all([loadMetaCache(), folderIndexGet()]).then(function (res) {
      var m = res[0], idx = res[1][name] || [];
      // every song we know was in the folder: saved song info, plus the folder's list of paths
      var paths = new Set(idx);
      m.forEach(function (r, path) { if (path.indexOf(name + '/') === 0) paths.add(path); });
      paths.forEach(function (path) {
        if (state.byPath.has(path)) return;
        var ext = extOf(path);
        if (AUDIO_EXT.indexOf(ext) < 0) return;
        var f, r = m.get(path);
        try { f = new File([], path.split('/').pop()); } catch (e) { f = new Blob([]); }
        var t = makeTrack(f, path, ext);
        if (r) { META_FIELDS.forEach(function (k) { if (r[k] !== undefined && r[k] !== '') t[k] = r[k]; }); t.tagged = true; }
        t.offline = why;
        computeAlbumKey(t);
        applyEdit(t);
        state.tracks.push(t);
        state.byId.set(t.id, t);
        state.byPath.set(t.path, t);
        n++;
      });
      invalidate();
      renderAll(true);
      renderFolderList();
      if (why === 'missing' && n) setStatus('“' + name + '” isn’t connected');
      return n;
    });
  }
  // songs that vanished from a folder we could fully read were deleted or moved: take them out
  function dropMissing(root, seen) {
    var gone = state.tracks.filter(function (t) { return rootOf(t) === root && !seen.has(t.path) && t !== state.current; });
    if (!gone.length) return;
    var goneIds = new Set(gone.map(function (t) { return t.id; }));
    state.tracks = state.tracks.filter(function (t) { return !goneIds.has(t.id); });
    gone.forEach(function (t) { state.byId.delete(t.id); state.byPath.delete(t.path); });
    // forget their saved song info too, so they don't come back as 'not connected' later
    gone.forEach(function (t) { if (metaCache) metaCache.delete(t.path); });
    idbOpen().then(function (db) {
      var st = db.transaction('meta', 'readwrite').objectStore('meta');
      gone.forEach(function (t) { st.delete(t.path); });
    }).catch(function () {});
    var cur = state.queue[state.qIndex];
    state.queue = state.queue.filter(function (id) { return !goneIds.has(id); });
    state.originalQueue = state.originalQueue.filter(function (id) { return !goneIds.has(id); });
    state.qIndex = Math.max(-1, state.queue.indexOf(cur));
  }
  // ask again for a folder that needs permission (must follow a click)
  async function unlockFolder(name) {
    var st = folderStatus.get(name);
    if (!st || !st.handle || !st.handle.requestPermission) return false;
    var p = 'denied';
    try { p = await st.handle.requestPermission({ mode: 'read' }); } catch (e) { /* ignore */ }
    if (p !== 'granted') { toast('Permission not given for “' + name + '”.'); return false; }
    $('reopenBanner').hidden = true;
    return scanHandle(st.handle, { quiet: true });
  }
  // a song couldn't be read: find out if its whole folder went away (drive pulled out mid-play)
  function storedCopies(paths) {
    return fdbOpen().then(function (db) {
      return Promise.all(paths.map(function (p) {
        return new Promise(function (res) {
          var rq = db.transaction('files').objectStore('files').get(p);
          rq.onsuccess = function () {
            var v = rq.result;
            if (!v) { res(null); return; }
            var f;
            try { f = new File([v.blob], v.name, { type: v.type, lastModified: v.lm }); } catch (e) { f = v.blob; f.name = v.name; }
            res({ path: p, file: f });
          };
          rq.onerror = function () { res(null); };
        });
      }));
    }).catch(function () { return []; });
  }
  // the player can report the same failure more than once: answer them all with one check
  function checkSourceGone(t) {
    if (t.__goneCheck) return t.__goneCheck;
    var p = checkSourceGoneOnce(t);
    t.__goneCheck = p;
    p.then(function () { setTimeout(function () { t.__goneCheck = null; }, 1500); });
    return p;
  }
  function checkSourceGoneOnce(t) {
    var f = t.file;
    if (!f || !f.size) return Promise.resolve(false);
    return readAB(f, 1).then(function () { return false; }, function () {
      var name = rootOf(t), st = folderStatus.get(name);
      // songs Tunebox kept a copy of switch to that copy and keep playing
      var kept = state.tracks.filter(function (x) { return x.stored && rootOf(x) === name; });
      return storedCopies(kept.map(function (x) { return x.path; })).then(function (copies) {
        var wasCopy = t.usingCopy;
        copies.forEach(function (c) { if (c) { var x = state.byPath.get(c.path); if (x && !x.usingCopy) { x.file = c.file; x.usingCopy = true; } } });
        if (t.stored && !wasCopy && copies.some(function (c) { return c && c.path === t.path; })) {
          // the player may already have reset to 0:00 — carry on from where it really was
          var pos = lastGood.id === t.id ? lastGood.time : audio.currentTime;
          loadTrack(t, true, pos);
          // the folder's songs without a copy wait for it to come back
          if (state.tracks.some(function (x) { return rootOf(x) === name && !x.stored && !x.offline; })) markGone(true);
          return 'copy';
        }
        return markGone();
      });
      function markGone(quiet) {
      var watched = !!(st && st.handle);
      folderMissing(watched ? st.handle : name, watched ? 'missing' : 'removed').then(function (n) {
        if (!watched) showPickBanner([name], n);
      });
      toast(quiet ? '“' + name + '” was disconnected — playing the copy saved on this device.'
        : watched ? '“' + name + '” was disconnected. Its songs will play again when it’s back.'
        : '“' + name + '” was disconnected. Put it back, then tap Pick folder to keep playing it.', 4500);
      return true;
      }
    });
  }
  // every few seconds, see whether an unplugged drive is back
  var driveCheckBusy = false;
  async function checkDrives() {
    if (driveCheckBusy) return;
    var away = [];
    folderStatus.forEach(function (st) { if (st.status === 'missing' && st.handle && st.handle.values) away.push(st.handle); });
    if (!away.length) return;
    driveCheckBusy = true;
    for (var i = 0; i < away.length; i++) {
      var back = false;
      try { var it = away[i].values(); await it.next(); back = true; } catch (e) { back = false; }
      if (back) await scanHandle(away[i], { quiet: true });
    }
    driveCheckBusy = false;
  }
  setInterval(checkDrives, 8000);
  window.addEventListener('focus', checkDrives);
  function renderFolderList() {
    $('folderList').innerHTML = state.folders.map(function (f) {
      var st = folderStatus.get(f), s2 = st ? st.status : 'ok';
      var label = s2 === 'missing' ? 'Not connected' : s2 === 'locked' ? 'Tap to reconnect' : s2 === 'removed' ? 'Pick again to reconnect' : '';
      return '<li title="' + esc(f) + '" class="' + (s2 !== 'ok' ? 'off ' + s2 : '') + '" data-folder="' + esc(f) + '">' + esc(f) + (label ? '<small>' + label + '</small>' : '') + '</li>';
    }).join('');
  }
  $('folderList').addEventListener('click', function (e) {
    var li = e.target.closest('[data-folder]');
    if (!li) return;
    var name = li.getAttribute('data-folder'), st = folderStatus.get(name);
    if (!st || st.status === 'ok') return;
    if (st.status === 'locked') unlockFolder(name);
    else if (st.status === 'missing') { toast('Plug in the drive with “' + name + '” — Tunebox picks it up by itself.', 3000); checkDrives(); }
    else if (st.status === 'removed') $('dirInput').click();
  });

  async function checkRemembered() {
    if (!hasFSA) return;
    var list = (await idbGet('handles')) || [];
    if (!list.length) return;
    var ready = [], needAsk = [];
    for (var i = 0; i < list.length; i++) {
      var perm = 'prompt';
      try { perm = await list[i].queryPermission({ mode: 'read' }); } catch (e) { /* ignore */ }
      (perm === 'granted' && settings.autoOpen !== false ? ready : needAsk).push(list[i]);
    }
    for (var j = 0; j < ready.length; j++) await scanHandle(ready[j]);
    needAsk.forEach(function (h) { folderMissing(h, 'locked'); });
    if (needAsk.length) {
      $('reopenText').innerHTML = 'Welcome back! Reopen <b>' + needAsk.map(function (h) { return esc(h.name); }).join('</b>, <b>') + '</b> to pick up where you left off.';
      $('reopenBanner').hidden = false;
      $('empty').querySelector('h2').textContent = 'Welcome back.';
      $('btnReopen').onclick = async function () {
        $('reopenBanner').hidden = true;
        for (var k = 0; k < needAsk.length; k++) {
          var p = 'denied';
          try { p = await needAsk[k].requestPermission({ mode: 'read' }); } catch (e) { /* ignore */ }
          if (p === 'granted') await scanHandle(needAsk[k]);
          else toast('Permission not given for “' + needAsk[k].name + '”.');
        }
      };
    }
  }

  /* ------------------------------ settings page ------------------------------ */

  var ACCENTS = {
    amber: [[245, 158, 11], [59, 130, 246]],
    coral: [[255, 106, 61], [232, 54, 107]],
    rose: [[236, 72, 153], [168, 85, 247]],
    violet: [[139, 92, 246], [236, 72, 153]],
    blue: [[59, 130, 246], [6, 182, 212]],
    green: [[16, 185, 129], [6, 182, 212]]
  };
  var DEFAULT_ON = ['viz', 'smoothSkip', 'softPause', 'preservePitch', 'djArtistGap', 'djFavs', 'autoOpen', 'webAudio', 'level', 'watchFolders', 'lyricWords', 'gapless', 'loudnessComp', 'miniWidget'];
  // these default depending on the device
  var DEVICE_DEFAULTS = { analyze: function () { return !IS_PHONE; }, keepFiles: function () { return IS_PHONE || !hasFSA; } };
  function isOn(key) {
    if (DEVICE_DEFAULTS[key] && typeof settings[key] !== 'boolean') return DEVICE_DEFAULTS[key]();
    return DEFAULT_ON.indexOf(key) >= 0 ? settings[key] !== false : !!settings[key];
  }

  function applyLook() {
    var root = document.documentElement;
    root.style.setProperty('--orb-mul', typeof settings.glow === 'number' ? settings.glow : 1);
    root.classList.toggle('reduce-motion', !!settings.reduceMotion);
    $('viz').hidden = settings.viz === false;
    applyViewTint();
  }

  function sSeg(key, opts, cur) {
    return '<div class="seg set-seg" data-set="' + key + '">' + opts.map(function (o) {
      return '<button data-val="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' class="on"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function sSwitch(key) {
    var on = isOn(key);
    return '<button class="switch' + (on ? ' on' : '') + '" data-toggle="' + key + '" role="switch" aria-checked="' + on + '" aria-label="' + key + '"><i></i></button>';
  }
  function sSlider(key, min, max, step, val, label) {
    return '<div class="set-slider"><input type="range" class="mac-slider" data-slide="' + key + '" min="' + min + '" max="' + max +
      '" step="' + step + '" value="' + val + '" style="--p:' + ((val - min) / (max - min) * 100) + '%"><b data-out="' + key + '">' + label + '</b></div>';
  }
  function sRow(title, desc, ctl, extra) {
    return '<div class="set-row' + (extra ? ' ' + extra : '') + '"><div class="set-text"><div class="set-title">' + title + '</div>' +
      (desc ? '<div class="set-desc">' + desc + '</div>' : '') + '</div><div class="set-ctl">' + ctl + '</div></div>';
  }
  function sCard(title, sub, rows) {
    return '<section class="set-card"><div class="set-card-head"><h3>' + title + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + rows + '</section>';
  }
  function sBtn(label, attr, primary) {
    return '<button class="btn small' + (primary ? ' primary' : '') + '" ' + attr + '>' + label + '</button>';
  }

  var SLIDE_LABELS = {
    glow: function (v) { return Math.round(v * 100) + '%'; },
    crossfade: function (v) { return +v ? v + ' s' : 'Off'; },
    speed: function (v) { return (+v).toFixed(2) + '×'; },
    reverb: function (v) { return Math.round(v * 100) + '%'; },
    preamp: function (v) { return (v > 0 ? '+' : '') + v + ' dB'; },
    djVariety: function (v) { return v < 0.34 ? 'Familiar' : v < 0.67 ? 'Balanced' : 'Adventurous'; }
  };

  function offlineText() {
    if (IS_TAURI) return 'Built in — Tunebox opens and plays your music without internet.';
    if (location.protocol === 'file:') return 'You opened Tunebox from a file on your Mac, so it already works without internet.';
    if (offlineReady) return 'Ready — Tunebox will open and play your music even with no internet.';
    if (!('serviceWorker' in navigator)) return 'This browser can’t store Tunebox for offline use. Try Chrome or Safari.';
    return 'Getting ready… open Tunebox once more while online and it will work offline.';
  }

  function renderSettings() {
    renderSettingsPage();
    renderLyrDl();
    if (!lyricsCache) lyricsCacheGet().then(renderLyrDl);
  }
  function renderSettingsPage() {
    var v = $('settingsView');
    if (state.view !== 'settings') return;
    var theme = settings.theme || 'auto';
    var accent = settings.accent || 'art';
    var eqName = eqPresetKey() ? EQ_PRESETS[eqPresetKey()].name : 'Custom';
    var vibe = vibeKey() ? VIBES[vibeKey()].name : 'Custom';
    var swatches = '<div class="swatches" data-set="accent">' +
      '<button data-val="art" class="sw-art' + (accent === 'art' ? ' on' : '') + '" title="From album art"></button>' +
      Object.keys(ACCENTS).map(function (k) {
        var a = ACCENTS[k];
        return '<button data-val="' + k + '"' + (accent === k ? ' class="on"' : '') + ' title="' + k + '" style="background:linear-gradient(135deg,rgb(' + a[0].join(',') + '),rgb(' + a[1].join(',') + '))"></button>';
      }).join('') + '</div>';
    var cached = metaCache ? metaCache.size : 0;

    v.innerHTML =
      sCard('Help', 'New here, or want a refresher? Tunebox can show you around.',
        sRow('Take the tour', 'A one-minute walk through Tunebox that shows you where to ' + TAP.toLowerCase() + '.', sBtn('Start tour', 'data-cmd="tour"', true)) +
        sRow('Full-screen player tour', 'What every button on the big player does.', sBtn('Start', 'data-cmd="tour-player"')) +
        (IS_PHONE ? '' : sRow('Keyboard shortcuts', 'Control Tunebox without the mouse.', sBtn('Show', 'data-cmd="shortcuts"')))) +

      sCard('Appearance', 'Make Tunebox look the way you like.',
        sRow('Theme', 'Auto follows your Mac.', sSeg('theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], theme)) +
        sRow('Accent colour', accent === 'art' ? 'Colours come from the album art.' : 'Fixed colour.', swatches) +
        sRow('Background glow', '', sSlider('glow', 0, 1.6, 0.05, typeof settings.glow === 'number' ? settings.glow : 1, SLIDE_LABELS.glow(typeof settings.glow === 'number' ? settings.glow : 1))) +
        sRow('Progress bar', seekStyle() === 'waveform' ? 'Shows the loud and quiet parts of the song.' : seekStyle() === 'wave' ? 'Ripples with the music while it plays.' : 'A simple line.',
          sSeg('seekStyle', [['waveform', 'Waveform'], ['wave', 'Wave'], ['classic', 'Classic']], seekStyle())) +
        sRow('Visualizer', 'The moving bars under the cover.', sSwitch('viz')) +
        sRow('Reduce motion', 'Fewer animations — easier on older Macs.', sSwitch('reduceMotion'))) +

      sCard('Playback', 'Fades, speed and effects.',
        sRow('Crossfade', 'Blend the end of a song into the next.' + (canCrossfade() ? '' : ' (Not available on this device.)'),
          sSlider('crossfade', 0, 12, 1, settings.crossfade || 0, SLIDE_LABELS.crossfade(settings.crossfade || 0))) +
        sRow('Smooth skips', 'Quick fade when you press next.', sSwitch('smoothSkip')) +
        sRow('Soft pause', 'Fade out/in on pause and play.', sSwitch('softPause')) +
        sRow('Gapless playback', 'No silence between songs when crossfade is off — great for live albums and mixes.', sSwitch('gapless')) +
        sRow('Play on', canSink ? (settings.sinkLabel || 'System default') : 'Use your device’s sound menu to pick a speaker.', sBtn(canSink ? 'Choose…' : 'Cast…', 'data-cmd="output"')) +
        sRow('Find missing lyrics online', 'Looks up lyrics on lrclib.net (free) when a song has none, and saves them so they work offline. Only the title, artist and length are sent.', sSwitch('lyricsOnline')) +
        '<div class="set-row" id="lyrDlRow"><div class="set-text"><div class="set-title">Lyrics for offline</div><div class="set-desc"></div></div><div class="set-ctl"></div></div>' +
        sRow('Word-by-word lyrics', 'Light up each word as it’s sung. Exact with word-timed .lrc files; otherwise Tunebox estimates it from each line.', sSwitch('lyricWords')) +
        sRow('Vibe', vibe, '<div class="vibe-chips">' + Object.keys(VIBES).map(function (k) {
          return '<button data-vibe="' + k + '"' + (vibeKey() === k ? ' class="on"' : '') + '>' + VIBES[k].name + '</button>';
        }).join('') + '</div>', 'wide') +
        sRow('Speed', '', sSlider('speed', 0.5, 1.5, 0.01, speed(), SLIDE_LABELS.speed(speed()))) +
        sRow('Keep pitch', 'Off = slowed songs sound deeper, sped-up songs higher.', sSwitch('preservePitch')) +
        sRow('Reverb', '', sSlider('reverb', 0, 0.8, 0.01, settings.reverb || 0, SLIDE_LABELS.reverb(settings.reverb || 0))) +
        sRow('Volume boost', 'Extra loudness. A limiter stops it from crackling.', sSlider('preamp', -12, 12, 1, settings.preamp || 0, SLIDE_LABELS.preamp(settings.preamp || 0)))) +

      sCard('Sound', 'Make any speaker sound richer — even small laptop speakers.',
        sRow('Sound profile', '<span class="sp-desc">' + esc(soundProfileDesc()) + '</span>', soundProfileChips(), 'wide') +
        sRow('Fuller sound at low volume', 'Your ears hear less bass when it’s quiet — this adds it back as you turn down (none at full volume).', sSwitch('loudnessComp')) +
        sRow('Equalizer', eqName + ' · 10 bands, ±15 dB', sBtn('Open equalizer', 'data-cmd="eq"', true))) +

      sCard('Tunebox DJ', 'Plays songs that go well together, forever. No internet or AI service — it learns from what you play and skip.',
        sRow('DJ', settings.dj ? 'On — it’s picking your songs.' : 'Off', sSwitch('dj')) +
        sRow('Variety', 'Familiar sticks close to what’s playing; adventurous mixes it up.',
          sSlider('djVariety', 0, 1, 0.05, typeof settings.djVariety === 'number' ? settings.djVariety : 0.5, SLIDE_LABELS.djVariety(typeof settings.djVariety === 'number' ? settings.djVariety : 0.5))) +
        sRow('No repeat artists', 'Avoid the same artist twice in a row.', sSwitch('djArtistGap')) +
        sRow('Favour favourites', 'Hearted songs come up more.', sSwitch('djFavs')) +
        sRow('Listening history', Object.keys(stats).length + ' songs learned', sBtn('Reset', 'data-action="reset-history"'))) +

      sCard('Library', plural(state.tracks.length, 'song') + ' · ' + plural(getAlbums().length, 'album') + ' · song info saved for ' + plural(cached, 'song'),
        sRow('Open library automatically', 'Load your music folder when Tunebox starts (Chrome).', sSwitch('autoOpen')) +
        sRow('Add music', PICK_SONGS_ONLY ? 'Songs from this device.' : 'Folders or single songs.', PICK_SONGS_ONLY ? sBtn('Add songs', 'data-cmd="add-files"', true) : sBtn('Add folder', 'data-cmd="open-folder"', true) + ' ' + sBtn('Add songs', 'data-cmd="add-files"')) +
        sRow('Check for new songs', hasFSA ? 'Look in your music folders for songs you’ve added.' : PICK_SONGS_ONLY ? 'Pick songs from your device — only new ones are added.' : 'Pick your music folder again — only new songs are added.', sBtn('Check now', 'data-action="rescan"')) +
        (hasFSA ? sRow('Watch folders', 'Automatically add new songs when you come back to Tunebox (and every 10 minutes).', sSwitch('watchFolders')) : '') +
        sRow('Tidy up song info', 'Clean messy names like “track01 (Official Video) [320kbps]” and join albums split across folders.', sBtn('Tidy up…', 'data-cmd="tidy"') + (tidyBackup ? ' ' + sBtn('Undo', 'data-cmd="tidy-undo"') : '')) +
        sRow('Even out volume', 'Plays quiet and loud songs at the same level (uses ReplayGain tags, or measures each song).', sSwitch('level')) +
        sRow('Smooth loudness peaks', 'Gentle compression — great for noisy places or laptop speakers.', sSwitch('compress')) +
        sRow('Analyse songs in the background', 'Measures loudness and tempo (for the DJ), a little at a time. ' + analysedCount() + ' of ' + state.tracks.length + ' done.', sSwitch('analyze')) +
        sRow('Keep picked songs on this device', 'Songs you pick (or folders you choose on a phone) stay in Tunebox after closing. ' + (storageText || ''), sSwitch('keepFiles')) +
        sRow('Saved songs', 'Remove the copies Tunebox kept (your originals stay).', sBtn('Remove', 'data-action="clear-files"')) +
        sRow('Saved song info', 'Makes big libraries load instantly. Clear it if tags look wrong.', sBtn('Clear', 'data-action="clear-cache"')) +
        sRow('Remove everything', 'Your music files are never touched.', sBtn('Clear library', 'data-action="clear"'))) +

      sCard('App', '',
        sRow('Works offline', offlineText(), '') +
        (IS_TAURI && !IS_PHONE ? sRow('Floating mini player', 'When you minimise Tunebox, a small always-on-top player appears in the corner so you can change songs and control playback.', sSwitch('miniWidget')) : '') +
        sRow('Send to another device', 'Copy playlists, favourites and your sound to your phone or PC with a QR code or link.', sBtn('Send…', 'data-cmd="sync"', true)) +
        sRow('Backup', 'Save or restore playlists, favourites, stats and edits as a file.', sBtn('Export', 'data-action="export"') + ' ' + sBtn('Import', 'data-action="import"')) +
        sRow('Song-change notifications', 'Shows the new song when Tunebox is in the background.' + (('Notification' in window) ? '' : ' (Not supported here.)'), sSwitch('notify')) +
        sRow('Sound effects engine', 'Powers the equalizer, reverb and crossfades. Turn off if music stops when your phone locks. Takes effect after reopening.' + (IS_IOS ? ' (Always off on iPhone/iPad.)' : ''), sSwitch('webAudio')) +
        sRow('Get the native app', IS_TAURI ? 'This is the native app — nothing else to install.' : 'Android, macOS, Windows or Linux. Opens like a normal app and works offline.',
          IS_TAURI ? '' : sBtn('Download', 'data-action="get-app"', true)) +
        sRow('Install app', IS_TAURI ? 'This is the native app — it already opens like a normal app.' : (isStandalone() ? 'Installed — open it from your Dock or Launchpad.' : 'Opens in its own window, like a Mac app.'),
          (IS_TAURI || isStandalone()) ? '' : sBtn('Install', 'data-action="install"', true)) +
        sRow('Keyboard shortcuts', 'Space play · ←/→ seek · Shift+←/→ skip · ↑/↓ volume · / search · S shuffle · R repeat · M mute · L favourite · E equalizer · D DJ · F now playing · I up next · T theme · , settings', '', 'wide')) +

      '<p class="set-foot">Tunebox · your music stays on your device.</p>';
  }

  function applySetting(key, val) {
    switch (key) {
      case 'lyricWords': renderLyrics(); break;
      case 'seekStyle': applySeekStyle(); break;
      case 'loudnessComp': applySoundProfile(); break;
      case 'lyricsOnline': if (val && state.current && !state.lyrics) onlineLyricsFor(state.current); if (val) setTimeout(autoLyricsDownload, 3000); break;
      case 'gapless': resetGapless(); break;
      case 'theme':
        if (val === 'auto') delete settings.theme; else settings.theme = val;
        applyTheme();
        break;
      case 'dj': if (val) startDj(); else stopDj(); return;
      case 'speed': case 'preservePitch': case 'reverb': case 'preamp': applyFx(); break;
      case 'accent': case 'glow': case 'viz': case 'reduceMotion': applyLook(); break;
      case 'level': if (state.current) setTrim(active, state.current); break;
      case 'compress': routeLeveller(); break;
      case 'analyze': if (val) scheduleAnalysis(500); break;
      case 'miniWidget': if (tbWidget && tbWidget.applySetting) tbWidget.applySetting(); break;
      case 'notify':
        if (val && 'Notification' in window && Notification.permission !== 'granted') {
          Notification.requestPermission().then(function (perm) {
            if (perm !== 'granted') { settings.notify = false; saveSettings(); renderSettings(); toast('Notifications were blocked in the browser.'); }
            else toast('You’ll see the song when it changes.', 2000);
          });
        }
        break;
    }
    saveSettings();
  }

  $('settingsView').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var segEl = b.closest('[data-set]');
    if (segEl && b.hasAttribute('data-val')) {
      var key = segEl.getAttribute('data-set'), val = b.getAttribute('data-val');
      if (key !== 'theme' && key !== 'preset') settings[key] = val;
      applySetting(key, val);
      renderSettings();
      return;
    }
    if (b.hasAttribute('data-toggle')) {
      var k = b.getAttribute('data-toggle'), on = !isOn(k);
      if (k !== 'dj') settings[k] = on;
      applySetting(k, on);
      renderSettings();
      return;
    }
    if (b.hasAttribute('data-vibe')) { setVibe(b.getAttribute('data-vibe')); return; }
    var act = b.getAttribute('data-action');
    if (act === 'reset-history') {
      if (!confirm('Forget what Tunebox DJ has learned about your listening?')) return;
      stats = {}; history = []; saveStatsSoon(); renderSettings(); toast('Listening history cleared', 1500);
    } else if (act === 'rescan') {
      rescanFolders();
    } else if (act === 'clear-cache') {
      clearMetaCache().then(function () { renderSettings(); toast('Saved song info cleared', 1500); });
    } else if (act === 'clear') {
      if (confirm('Remove all songs from Tunebox? (Your files are not touched.)')) clearLibrary();
    } else if (act === 'clear-files') {
      if (confirm('Remove the songs Tunebox saved on this device?')) clearStoredFiles().then(function () { updateStorageText(); toast('Saved songs removed', 1500); });
    } else if (act === 'export') {
      exportBackup();
    } else if (act === 'import') {
      $('importInput').click();
    } else if (act === 'install') {
      installApp();
    } else if (act === 'get-app') {
      openGetApp();
    }
  });
  $('settingsView').addEventListener('input', function (e) {
    var key = e.target.getAttribute('data-slide');
    if (!key) return;
    var r = e.target, val = +r.value;
    r.style.setProperty('--p', ((val - r.min) / (r.max - r.min) * 100) + '%');
    settings[key] = val;
    var out = $('settingsView').querySelector('[data-out="' + key + '"]');
    if (out) out.textContent = SLIDE_LABELS[key](val);
    applySetting(key, val);
  });

  /* ------------------------------ saved song info (IndexedDB) ------------------------------ */
  // Tags and durations are remembered per file, so reopening a library of thousands of songs
  // is instant — only new or changed files are read again.
  var metaCache = null, metaDirty = new Set();
  function loadMetaCache() {
    if (metaCache) return Promise.resolve(metaCache);
    return idbOpen().then(function (db) {
      return new Promise(function (res) {
        var m = new Map();
        try {
          var req = db.transaction('meta').objectStore('meta').openCursor();
          req.onsuccess = function () {
            var c = req.result;
            if (c) { m.set(c.key, c.value); c.continue(); } else res(m);
          };
          req.onerror = function () { res(m); };
        } catch (e) { res(m); }
      });
    }).catch(function () { return new Map(); }).then(function (m) { metaCache = m; return m; });
  }
  var META_FIELDS = ['title', 'artist', 'album', 'albumArtist', 'track', 'disc', 'year', 'genre', 'bpm', 'duration', 'rg', 'loud', 'bpmAuto', 'wf'];
  function applyCache(tracks) {
    var need = [];
    tracks.forEach(function (t) {
      var r = metaCache && metaCache.get(t.path);
      if (r && r.sz === t.file.size && r.mt === t.file.lastModified) {
        META_FIELDS.forEach(function (f) { if (r[f] !== undefined && r[f] !== '') t[f] = r[f]; });
        t.tagged = true;
        computeAlbumKey(t);
        applyEdit(t);
      } else {
        need.push(t);
      }
    });
    return need;
  }
  function markMetaDirty(t) { metaDirty.add(t); flushMetaSoon(); }
  var flushMetaSoon = debounce(function () {
    if (!metaDirty.size) return;
    var list = Array.from(metaDirty);
    metaDirty = new Set();
    idbOpen().then(function (db) {
      var tx = db.transaction('meta', 'readwrite'), store = tx.objectStore('meta');
      list.forEach(function (t) {
        var r = { sz: t.file.size, mt: t.file.lastModified };
        META_FIELDS.forEach(function (f) { r[f] = t[f]; });
        store.put(r, t.path);
        if (metaCache) metaCache.set(t.path, r);
      });
    }).catch(function () { /* ignore */ });
  }, 2500);
  function clearMetaCache() {
    return idbOpen().then(function (db) {
      return new Promise(function (res) {
        var tx = db.transaction('meta', 'readwrite');
        tx.objectStore('meta').clear();
        tx.oncomplete = tx.onerror = function () { res(); };
      });
    }).catch(function () {}).then(function () { metaCache = new Map(); });
  }
  async function rescanFolders(quiet) {
    if (!hasFSA) {
      if (quiet) return;
      if (PICK_SONGS_ONLY) { $('fileInput').click(); return; }
      toast('Pick the same folder again. Only new songs are added.', 3500);
      setTimeout(function () { $('dirInput').click(); }, 400);
      return;
    }
    var list = (await idbGet('handles')) || [];
    if (!list.length) { if (!quiet) openFolder(); return; }
    var before = state.tracks.length;
    for (var i = 0; i < list.length; i++) {
      var p = 'prompt';
      try { p = await list[i].queryPermission({ mode: 'read' }); } catch (e) { /* ignore */ }
      if (p !== 'granted' && !quiet) { try { p = await list[i].requestPermission({ mode: 'read' }); } catch (e) { /* ignore */ } }
      if (p === 'granted') await scanHandle(list[i], { quiet: true });
    }
    if (!quiet && state.tracks.length === before) toast('No new songs.', 1600);
  }
  // Watch folders: when you come back to Tunebox, quietly look for songs you've added since
  var lastWatch = Date.now();
  function watchFolders() {
    if (!hasFSA || !isOn('watchFolders') || document.hidden || !state.folders.length) return;
    if (Date.now() - lastWatch < 90000) return;
    lastWatch = Date.now();
    rescanFolders(true);
  }
  document.addEventListener('visibilitychange', watchFolders);
  window.addEventListener('focus', watchFolders);
  setInterval(function () { if (!document.hidden && Date.now() - lastWatch > 10 * 60000) { lastWatch = 0; watchFolders(); } }, 60000);

  /* ------------------------------ files opened from the OS ------------------------------ */
  if ('launchQueue' in window && window.launchQueue.setConsumer) {
    window.launchQueue.setConsumer(async function (params) {
      if (!params.files || !params.files.length) return;
      var entries = [];
      for (var i = 0; i < params.files.length; i++) {
        try { var f = await params.files[i].getFile(); entries.push({ file: f, path: 'Opened files/' + f.name }); } catch (e) { /* skip */ }
      }
      if (!entries.length) return;
      ingest(entries, 'Opened files');
      storeFiles(entries);
      var first = state.byPath.get(entries[0].path);
      if (first) playIds(entries.map(function (e) { var t = state.byPath.get(e.path); return t ? t.id : null; }).filter(function (x) { return x !== null; }), 0);
    });
  }
  // app shortcuts (right-click the Dock / taskbar icon, or long-press on Android)
  (function () {
    var q = location.search;
    if (/[?&]dj=1/.test(q)) setTimeout(function () { if (state.tracks.length) startDj(); else settings.dj = true; updateDjUi(); }, 1500);
    var vm = /[?&]view=(settings|playlists|stats)/.exec(q);
    if (vm) setTimeout(function () { setView(vm[1]); }, 50);
  })();

  /* ------------------------------ offline + install ------------------------------ */
  var deferredPrompt = null, offlineReady = false;
  function isStandalone() {
    if (IS_TAURI) return true;
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    $('btnInstall').hidden = false;
    if (state.view === 'settings') renderSettings();
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    $('btnInstall').hidden = true;
    toast('Tunebox installed — find it in your Dock or Launchpad.', 3500);
  });
  function installApp() {
    if (!deferredPrompt) {
      toast(IS_IOS ? 'In Safari, tap Share → Add to Home Screen.' : 'In Chrome, click the install icon at the right of the address bar.', 4000);
      return;
    }
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; $('btnInstall').hidden = true; });
  }
  $('btnInstall').addEventListener('click', installApp);

  // A packaged app has no browser chrome, so send external links to the system browser.
  if (IS_TAURI && window.__TAURI__ && window.__TAURI__.opener) {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[target="_blank"]') : null;
      if (!a || !/^https?:/i.test(a.href)) return;
      e.preventDefault();
      window.__TAURI__.opener.openUrl(a.href).catch(function () { /* leave the link alone */ });
    }, true);
  }

  /* ---------------- desktop floating mini player (Tauri desktop) ---------------- */
  var tbWidget = null;
  function syncWidget(force) { if (tbWidget) tbWidget.sync(force); }
  (function setupMiniWidget() {
    if (!IS_TAURI || IS_PHONE) return;
    var TA = window.__TAURI__ || {};
    var TW = TA.window, TWW = TA.webviewWindow, TE = TA.event;
    if (!TW || !TWW || !TWW.WebviewWindow || !TE || !TW.getCurrentWindow) return;
    var mainWin;
    try { mainWin = TW.getCurrentWindow(); } catch (e) { return; }

    var WW = 372, WH = 88;
    var widgetWin = null, created = false, failed = false, createdPromise = null;
    var visible = false, showing = false, dismissed = false;
    var lastSent = 0, art = '', artFor = '', artWant = '';

    function allowed() { return isOn('miniWidget'); }

    function ensureWidget() {
      if (widgetWin || created || failed) return;
      created = true;
      try {
        var w = new TWW.WebviewWindow('widget', {
          url: 'widget.html',
          title: 'Tunebox Mini',
          width: WW, height: WH,
          resizable: false,
          decorations: false,
          alwaysOnTop: true,
          skipTaskbar: true,
          visible: false,
          focus: false,
          shadow: false,
          maximizable: false,
          minimizable: false,
          closable: false,
          backgroundColor: '#14151d',
          dragDropEnabled: false
        });
        widgetWin = w;
        createdPromise = new Promise(function (res) {
          var done = false;
          function ok() { if (!done) { done = true; res(); } }
          function bad() {
            if (done) return;
            done = true; failed = true; created = false;
            if (widgetWin === w) widgetWin = null;
            visible = false;
            res();
          }
          try {
            var c1 = w.once('tauri://created', ok);
            if (c1 && c1.catch) c1.catch(function () {});
            var c2 = w.once('tauri://error', bad);
            if (c2 && c2.catch) c2.catch(function () {});
          } catch (e) { ok(); }
          setTimeout(ok, 1500);
        });
      } catch (e) { failed = true; created = false; widgetWin = null; }
    }
    async function readyWidget() {
      ensureWidget();
      if (createdPromise) { try { await createdPromise; } catch (e) { /* ignore */ } }
      return widgetWin;
    }

    function buildPayload() {
      var playing = document.body.classList.contains('is-playing');
      var tint = '245, 158, 11';
      try { tint = getComputedStyle(document.documentElement).getPropertyValue('--tint').trim() || tint; } catch (e) { /* ignore */ }
      if (radio.on && radio.station) {
        var s = radio.station, g = radio.song;
        var rart = (g && g.art) || s.logo || '';
        return {
          title: g ? g.title : s.name,
          artist: g ? (g.artist || s.name) : 'Live radio',
          album: s.name,
          playing: playing, radio: true,
          position: 0, duration: 0,
          art: rart, artKey: 'r|' + rart,
          tint: tint
        };
      }
      var t = state.current;
      if (!t) return { title: 'Tunebox', artist: 'Not playing', album: '', playing: false, radio: false, position: 0, duration: 0, art: '', artKey: '', tint: tint };
      var artKey = t.id + '|' + t.albumKey;
      if (artFor !== artKey) {
        artFor = artKey; art = '';
        artWant = artKey;
        var want = artKey, track = t;
        getCover(track).then(function (c) { return c ? coverForSession(c.url, 96) : null; }).then(function (src) {
          if (!src || artFor !== want) return;
          art = src;
          if (visible) sendState(true);
        }).catch(function () { /* no cover for the widget */ });
      }
      var d = audio.duration || t.duration || 0;
      return {
        title: t.title, artist: t.artist, album: t.album,
        playing: playing, radio: false,
        position: audio.currentTime || 0,
        duration: isFinite(d) ? d : 0,
        art: art, artKey: artKey,
        tint: tint
      };
    }

    function sendState(force) {
      if (!visible || !widgetWin) return;
      var now = Date.now();
      if (!force && now - lastSent < 900) return;
      lastSent = now;
      try {
        var p = TE.emitTo('widget', 'tb-widget:state', buildPayload());
        if (p && p.catch) p.catch(function () {});
      } catch (e) { /* widget went away */ }
    }

    async function placeWidget(w) {
      try {
        var mon = null;
        try { mon = await mainWin.currentMonitor(); } catch (e) { /* try fallbacks */ }
        if (!mon && TW.currentMonitor) { try { mon = await TW.currentMonitor(); } catch (e) { /* ignore */ } }
        if (!mon && TW.primaryMonitor) { try { mon = await TW.primaryMonitor(); } catch (e) { /* ignore */ } }
        if (!mon || !TW.PhysicalPosition) return;
        var sf = mon.scaleFactor || 1;
        var wa = mon.workArea || { position: mon.position, size: mon.size };
        var margin = 18;
        var x = wa.position.x + wa.size.width - Math.round((WW + margin) * sf);
        var y = wa.position.y + wa.size.height - Math.round((WH + margin) * sf);
        await w.setPosition(new TW.PhysicalPosition(Math.round(x), Math.round(y)));
      } catch (e) { /* keep the default position */ }
    }

    async function showWidget() {
      if (showing || visible || !allowed() || failed) return;
      showing = true;
      try {
        var w = await readyWidget();
        if (!w) return;
        await placeWidget(w);
        await w.show();
        visible = true;
        dismissed = false;
        sendState(true);
        setTimeout(function () { if (visible) sendState(true); }, 500);
      } catch (e) { visible = false; }
      finally { showing = false; }
    }
    async function hideWidget() {
      visible = false;
      if (!widgetWin) return;
      try { await widgetWin.hide(); } catch (e) { /* already hidden */ }
    }
    async function restoreMain() {
      dismissed = false;
      try { await mainWin.unminimize(); } catch (e) { /* ignore */ }
      try { await mainWin.show(); } catch (e) { /* ignore */ }
      try { await mainWin.setFocus(); } catch (e) { /* ignore */ }
      hideWidget();
    }
    async function checkMinimized() {
      var min = false;
      try { min = await mainWin.isMinimized(); } catch (e) { return; }
      if (min) {
        if (!dismissed && allowed() && !visible) showWidget();
      } else {
        if (dismissed) dismissed = false;
        if (visible) hideWidget();
      }
    }

    function applySetting() {
      if (!allowed()) { dismissed = true; hideWidget(); }
      else { dismissed = false; checkMinimized(); }
    }

    try {
      ensureWidget();
      var lp = TE.listen('tb-widget:cmd', function (ev) {
        var a = ev && ev.payload && ev.payload.action;
        if (a === 'toggle') toggle();
        else if (a === 'next') next(false);
        else if (a === 'prev') prev();
        else if (a === 'restore') restoreMain();
        else if (a === 'hide') { dismissed = true; hideWidget(); }
        else if (a === 'seek') {
          if (!radio.on && state.current) {
            var d = audio.duration || state.current.duration || 0;
            if (d > 0) {
              var frac = typeof ev.payload.fraction === 'number' ? ev.payload.fraction : null;
              var pos = frac !== null ? frac * d : +ev.payload.time;
              if (isFinite(pos)) { audio.currentTime = Math.max(0, Math.min(d, pos)); lastPosState = 0; updateTime(); sendState(true); }
            }
          }
        }
        else if (a === 'sync') sendState(true);
      });
      if (lp && lp.catch) lp.catch(function () {});
      var lr = TE.listen('tb-widget:ready', function () { sendState(true); });
      if (lr && lr.catch) lr.catch(function () {});
      try {
        var rr = mainWin.onResized(function () { setTimeout(checkMinimized, 150); });
        if (rr && rr.catch) rr.catch(function () {});
      } catch (e) { /* ignore */ }
      try {
        var rf = mainWin.onFocusChanged(function () { setTimeout(checkMinimized, 150); });
        if (rf && rf.catch) rf.catch(function () {});
      } catch (e) { /* ignore */ }
      try {
        // The hidden widget keeps the process alive, so remove it when the main window closes.
        var rc = mainWin.onCloseRequested(function () {
          if (widgetWin) { try { var dp = widgetWin.destroy(); if (dp && dp.catch) dp.catch(function () {}); } catch (e) { /* ignore */ } }
        });
        if (rc && rc.catch) rc.catch(function () {});
      } catch (e) { /* ignore */ }
      setInterval(checkMinimized, 700);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) checkMinimized(); });
    } catch (e) { /* widget support is optional */ }

    tbWidget = { sync: sendState, applySetting: applySetting };
  })();

  if (!IS_TAURI && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      offlineReady = !!navigator.serviceWorker.controller;
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', function () {
          if (w.state === 'activated') {
            if (!offlineReady) toast('Tunebox now works offline ✓', 3000);
            offlineReady = true;
            if (state.view === 'settings') renderSettings();
          }
        });
      });
    }).catch(function () { /* offline mode unavailable */ });
  }

  /* =====================================================================
     Extras: menus & dialogs, playlists, sleep timer, volume levelling,
     tempo detection, listening stats, editing info, sharing & sync
     ===================================================================== */

  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  var storageWarned = false;
  function storageFull() {
    if (storageWarned) return;
    storageWarned = true;
    toast('This browser’s storage is full, so playlists and favourites may stop saving. Free some space in Settings.', 6000);
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { storageFull(); return false; }
  }
  function trackKey(t) { return (t.title + '|' + artistOf(t) + '|' + t.album).toLowerCase(); }
  var keyIndex = null;
  function byKey(k) {
    if (!keyIndex || keyIndex.n !== state.tracks.length) {
      keyIndex = { n: state.tracks.length, m: new Map() };
      state.tracks.forEach(function (t) { keyIndex.m.set(trackKey(t), t); });
    }
    return keyIndex.m.get(k);
  }

  /* ---------------- dialogs ---------------- */
  var modalClose = null;
  function openModal(html, mount, cls) {
    var m = $('modal');
    m.className = 'modal glass-strong' + (cls ? ' ' + cls : '');
    m.innerHTML = html;
    $('modalBack').hidden = false;
    modalClose = null;
    m.onclick = null;
    if (mount) modalClose = mount(m) || null;
    var first = m.querySelector('input[type="text"], input:not([type]), textarea');
    if (first) setTimeout(function () { first.focus(); first.select && first.select(); }, 30);
  }
  function closeModal() {
    if ($('modalBack').hidden) return;
    $('modalBack').hidden = true;
    $('modal').innerHTML = '';
    if (typeof modalClose === 'function') modalClose();
    modalClose = null;
  }
  $('modalBack').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  $('modal').addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeModal(); });
  function askText(title, value, okLabel, cb) {
    openModal('<h3>' + esc(title) + '</h3><input class="field" type="text" id="askInput" value="' + esc(value || '') + '" maxlength="80">' +
      '<div class="modal-actions"><button class="btn" data-close>Cancel</button><button class="btn primary" id="askOk">' + esc(okLabel) + '</button></div>',
      function (m) {
        function done() { var v = m.querySelector('#askInput').value.trim(); if (!v) return; closeModal(); cb(v); }
        m.querySelector('#askOk').addEventListener('click', done);
        m.querySelector('#askInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') done(); });
      });
  }

  /* ---------------- getting the native app ---------------- */
  function openGetApp(highlight) {
    var cur = highlight || deviceBuild();
    var opts = BUILDS.map(function (b) {
      var mine = b.key === cur;
      return '<a class="getapp-opt' + (mine ? ' on' : '') + '" href="' + RELEASES + b.file + '"' +
        ' target="_blank" rel="noopener noreferrer" data-build="' + b.key + '">' +
        '<span class="getapp-ico">' + b.icon + '</span>' +
        '<span class="getapp-txt"><b>' + b.name + '</b><i>' + b.note + '</i></span>' +
        (mine ? '<span class="getapp-tag">this device</span>' : '') +
        '</a>';
    }).join('');
    openModal('<h3>Get Tunebox for your ' + (IS_PHONE ? 'phone' : 'computer') + '</h3>' +
      '<p class="modal-sub">The website works on its own, but the installed app opens like a normal app, keeps your music in one place and starts faster.</p>' +
      '<div class="getapp-list">' + opts + '</div>' +
      '<p class="getapp-note">Android downloads an APK (allow “install unknown apps” when your phone asks). The desktop builds aren’t code-signed yet, so your system may ask you to confirm before opening.</p>' +
      '<div class="modal-actions"><button class="btn" data-close>Just use the browser</button></div>',
      function (m) {
        Array.prototype.forEach.call(m.querySelectorAll('.getapp-opt'), function (a) {
          a.addEventListener('click', function () {
            toast('Downloading Tunebox for ' + a.getAttribute('data-build'), 2600);
            closeModal();
          });
        });
      }, 'wide');
  }
  // Offer the download once per device; returns true when the dialog opened.
  function maybeOfferGetApp() {
    if (IS_TAURI || IS_IOS) return false;   // already the app / no build for iPhone or iPad
    if (settings.getAppSeen) return false;
    if (/[#&?](join|sync|shared|party)=/.test(location.href)) return false;
    if (!$('modalBack').hidden || remotePeer) return false;
    settings.getAppSeen = true;
    saveSettings();
    openGetApp();
    return true;
  }
  // Run fn once the modal is out of the way (used to chain the tour after it).
  function afterModalGone(fn) {
    var tries = 0;
    var iv = setInterval(function () {
      if (!$('modalBack').hidden && ++tries < 150) return;
      clearInterval(iv);
      if ($('modalBack').hidden) fn();
    }, 400);
  }

  /* ---------------- context menu ---------------- */
  var ctxTracks = [], ctxPos = { x: 0, y: 0 };
  function closeMenu() { $('ctxMenu').hidden = true; }
  function placeMenu() {
    var m = $('ctxMenu');
    m.hidden = false;
    var w = m.offsetWidth, h = m.offsetHeight;
    var x = Math.min(ctxPos.x, window.innerWidth - w - 8), y = Math.min(ctxPos.y, window.innerHeight - h - 8);
    m.style.left = Math.max(8, x) + 'px';
    m.style.top = Math.max(8, y) + 'px';
  }
  function menuItem(act, label, icon) { return '<button data-m="' + act + '">' + (icon || '') + '<span>' + label + '</span></button>'; }
  function openTrackMenu(ids, x, y) {
    ctxTracks = ids.slice();
    ctxPos = { x: x, y: y };
    var t = state.byId.get(ids[0]);
    if (!t) return;
    var many = ids.length > 1;
    var inUserPl = state.view === 'playlist' && state.detail && state.detail.indexOf('smart:') !== 0;
    $('ctxMenu').innerHTML =
      '<div class="ctx-title">' + (many ? plural(ids.length, 'song') : esc(t.title) + '<small>' + esc(t.artist) + '</small>') + '</div>' +
      menuItem('play-next', 'Play next') +
      menuItem('add-queue', 'Add to Up Next') +
      menuItem('add-pl', 'Add to playlist…') +
      (many ? '' : menuItem('fav', isFav(t) ? 'Remove from Favourites' : 'Add to Favourites')) +
      (many ? '' : menuItem('dj', 'Start DJ from this song')) +
      '<hr>' +
      (many ? '' : menuItem('album', 'Go to album') + menuItem('artist', 'Go to artist')) +
      (many ? '' : menuItem('edit', 'Edit song info…')) +
      (inUserPl ? '<hr>' + menuItem('pl-remove', 'Remove from this playlist') : '');
    placeMenu();
  }
  function openPlaylistPicker() {
    $('ctxMenu').innerHTML = '<div class="ctx-title">Add to playlist</div>' +
      menuItem('pl-new', '+ New playlist…') +
      playlists.map(function (p) { return '<button data-m="pl-add" data-pl="' + p.id + '"><span>' + esc(p.name) + '</span></button>'; }).join('');
    placeMenu();
  }
  $('ctxMenu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]');
    if (!b) return;
    var act = b.getAttribute('data-m'), ids = ctxTracks, t = state.byId.get(ids[0]);
    if (act === 'add-pl') { openPlaylistPicker(); return; }
    closeMenu();
    if (act === 'play-next') { queueInsert(ids, true); }
    else if (act === 'add-queue') { queueInsert(ids, false); }
    else if (act === 'pl-new') { askText('New playlist', '', 'Create', function (name) { var p = createPlaylist(name); addToPlaylist(p.id, ids); }); }
    else if (act === 'pl-add') { addToPlaylist(b.getAttribute('data-pl'), ids); }
    else if (act === 'fav') { toggleFavFor(t); }
    else if (act === 'dj') { startDj(t); }
    else if (act === 'album') { setView('album', t.albumKey); }
    else if (act === 'artist') { setView('artist', artistOf(t)); }
    else if (act === 'edit') { editTracks([t]); }
    else if (act === 'pl-remove') { removeFromPlaylist(state.detail, ids); }
  });
  document.addEventListener('mousedown', function (e) { if (!$('ctxMenu').hidden && !e.target.closest('#ctxMenu')) closeMenu(); }, true);
  document.addEventListener('touchstart', function (e) { if (!$('ctxMenu').hidden && !e.target.closest('#ctxMenu')) closeMenu(); }, { passive: true, capture: true });
  scroller.addEventListener('scroll', closeMenu, { passive: true });

  function queueInsert(ids, nextUp) {
    if (!state.current) { playIds(ids, 0); return; }
    ids = ids.filter(function (id) { return id !== state.current.id; });
    if (nextUp) state.queue.splice.apply(state.queue, [state.qIndex + 1, 0].concat(ids));
    else state.queue = state.queue.concat(ids);
    state.originalQueue = state.queue.slice();
    updateUpNext();
    if (state.view === 'queue') { invalidate(); renderAll(); }
    toast(nextUp ? (ids.length > 1 ? plural(ids.length, 'song') + ' will play next' : '“' + state.byId.get(ids[0]).title + '” plays next') : 'Added to Up Next', 1600);
  }
  function toggleFavFor(t) {
    if (favs[t.path]) delete favs[t.path]; else favs[t.path] = 1;
    favKeys.delete(trackKey(t));
    if (typeof pushSyncSoon === 'function') pushSyncSoon();
    lsSet('tunebox.favs', Object.keys(favs));
    lsSet('tunebox.favKeys', Array.from(favKeys));
    updateFavButtons();
    $('countFavs').textContent = favCount() || '';
    if (state.view === 'favorites') { invalidate(); renderAll(); } else renderRows();
    toast(favs[t.path] ? 'Added to Favourites' : 'Removed from Favourites', 1300);
  }
  // favourites that arrived from another device are matched by title/artist/album
  var favKeys = new Set(lsGet('tunebox.favKeys', []));

  // right-click / "⋯" on rows
  $('slSpacer').addEventListener('contextmenu', function (e) {
    var row = e.target.closest('.row');
    if (!row) return;
    e.preventDefault();
    openTrackMenu([getList()[+row.getAttribute('data-i')]], e.clientX, e.clientY);
  });

  /* ---------------- playlists ---------------- */
  var playlists = lsGet('tunebox.playlists', []);
  var SMART = {
    recent: { name: 'Recently Played', desc: 'What you’ve listened to lately' },
    most: { name: 'Most Played', desc: 'Your all-time top songs' },
    forgotten: { name: 'Not Heard in a While', desc: 'Old favourites from more than a month ago' },
    never: { name: 'Never Played', desc: 'Songs waiting for their first listen' }
  };
  function savePlaylists() { lsSet('tunebox.playlists', playlists); if (typeof pushSyncSoon === 'function') pushSyncSoon(); renderPlaylistNav(); if (state.view === 'playlists') renderPlaylists(); }
  function getPl(id) { for (var i = 0; i < playlists.length; i++) if (playlists[i].id === id) return playlists[i]; return null; }
  function createPlaylist(name, ids) {
    var p = { id: 'pl' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), name: name, items: [], created: Date.now() };
    playlists.push(p);
    if (ids && ids.length) addToPlaylist(p.id, ids, true);
    savePlaylists();
    return p;
  }
  function addToPlaylist(id, ids, quiet) {
    var p = getPl(id);
    if (!p) return;
    var have = new Set(p.items.map(function (it) { return it.p; })), n = 0;
    ids.forEach(function (tid) {
      var t = state.byId.get(tid);
      if (t && !have.has(t.path)) { p.items.push({ p: t.path, k: trackKey(t) }); have.add(t.path); n++; }
    });
    p.updated = Date.now();
    savePlaylists();
    if (!quiet) toast(n ? 'Added ' + plural(n, 'song') + ' to “' + p.name + '”' : 'Already in “' + p.name + '”', 1800);
    if (state.view === 'playlist' && state.detail === id) { invalidate(); renderAll(); }
  }
  function removeFromPlaylist(id, ids) {
    var p = getPl(id);
    if (!p) return;
    var paths = new Set(ids.map(function (tid) { var t = state.byId.get(tid); return t ? t.path : ''; }));
    var keys = new Set(ids.map(function (tid) { var t = state.byId.get(tid); return t ? trackKey(t) : ''; }));
    p.items = p.items.filter(function (it) { return !paths.has(it.p) && !keys.has(it.k); });
    savePlaylists();
    invalidate();
    renderAll();
  }
  function resolveItem(it) { return state.byPath.get(it.p) || byKey(it.k) || null; }
  function smartIds(kind) {
    var out = [];
    if (kind === 'recent') {
      var seen = new Set();
      for (var i = history.length - 1; i >= 0 && out.length < 100; i--) {
        var t = state.byPath.get(history[i]);
        if (t && !seen.has(t.id)) { seen.add(t.id); out.push(t.id); }
      }
      return out;
    }
    var list = state.tracks.slice();
    if (kind === 'most') {
      return list.filter(function (t) { return stats[t.path] && stats[t.path].p > 0; })
        .sort(function (a, b) { return stats[b.path].p - stats[a.path].p; }).slice(0, 100).map(function (t) { return t.id; });
    }
    if (kind === 'forgotten') {
      var month = Date.now() - 30 * 864e5;
      return list.filter(function (t) { var s = stats[t.path]; return s && s.p > 0 && s.l && s.l < month; })
        .sort(function (a, b) { return stats[b.path].p - stats[a.path].p; }).slice(0, 100).map(function (t) { return t.id; });
    }
    if (kind === 'never') {
      return list.filter(function (t) { var s = stats[t.path]; return !s || !s.p; }).sort(defaultOrder).slice(0, 300).map(function (t) { return t.id; });
    }
    return out;
  }
  function playlistIds(id) {
    if (!id) return [];
    if (id.indexOf('smart:') === 0) return smartIds(id.slice(6));
    var p = getPl(id);
    if (!p) return [];
    var seen = new Set(), out = [];
    p.items.forEach(function (it) { var t = resolveItem(it); if (t && !seen.has(t.id)) { seen.add(t.id); out.push(t.id); } });
    return out;
  }
  function playlistName(id) {
    if (!id) return '';
    if (id.indexOf('smart:') === 0) return SMART[id.slice(6)] ? SMART[id.slice(6)].name : 'Playlist';
    var p = getPl(id);
    return p ? p.name : 'Playlist';
  }
  function renderPlaylistNav() {
    $('playlistNav').innerHTML = playlists.length ? playlists.map(function (p) {
      return '<button class="nav-item subtle pl-nav" data-view="playlist" data-detail="' + p.id + '">' +
        '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 5h12v2H3zm0 4h12v2H3zm0 4h8v2H3zm14-4v6.3a3 3 0 1 0 2 2.7V11h3V9z"/></svg><span>' + esc(p.name) + '</span></button>';
    }).join('') : '<div class="sb-empty">Right-click any song → Add to playlist.</div>';
    var c = $('countPlaylists'); if (c) c.textContent = playlists.length || '';
    $$('.pl-nav').forEach(function (b) { b.classList.toggle('active', state.view === 'playlist' && state.detail === b.getAttribute('data-detail')); });
  }
  var SMART_COLORS = { recent: ['#5b8cff', '#8e4dff'], most: ['#ff8a4c', '#e8366b'], forgotten: ['#22c1a1', '#2a7bd6'], never: ['#f7b733', '#fc4a1a'] };
  function renderPlaylists() {
    var html = '<div class="card new-pl" data-act="new"><div class="art-wrap"><div class="art cover"><div class="ph" style="background:var(--glass-2)"><b>+</b></div></div></div><div class="ct">New playlist</div><div class="ca">Make your own mix</div></div>';
    Object.keys(SMART).forEach(function (k) {
      var c = SMART_COLORS[k], n = smartIds(k).length;
      html += '<div class="card" data-pl="smart:' + k + '"><div class="art-wrap"><div class="art cover"><div class="ph" style="background-image:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')">' +
        '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg></div></div></div>' +
        '<div class="ct">' + SMART[k].name + '</div><div class="ca">Smart · ' + plural(n, 'song') + '</div></div>';
    });
    playlists.forEach(function (p) {
      var ids = playlistIds(p.id);
      html += '<div class="card" data-pl="' + p.id + '"><div class="art-wrap"><div class="art cover" data-first="' + (ids[0] || '') + '"></div>' +
        '<button class="play-btn quick" data-act="play" title="Play">' + ICON_PLAY + '</button></div>' +
        '<div class="ct">' + esc(p.name) + '</div><div class="ca">' + plural(ids.length, 'song') + '</div></div>';
    });
    var g = $('playlistGrid');
    g.innerHTML = html;
    Array.prototype.forEach.call(g.querySelectorAll('[data-first]'), function (el) {
      var t = state.byId.get(+el.getAttribute('data-first'));
      if (t) paintCover(el, t, t.album);
      else el.innerHTML = '<div class="ph" style="' + placeholderStyle(el.parentNode.parentNode.querySelector('.ct').textContent) + '">' + ICON_NOTE + '</div>';
    });
  }
  $('playlistGrid').addEventListener('click', function (e) {
    var c = e.target.closest('.card');
    if (!c) return;
    if (c.getAttribute('data-act') === 'new') { askText('New playlist', '', 'Create', function (name) { var p = createPlaylist(name); setView('playlist', p.id); }); return; }
    var id = c.getAttribute('data-pl');
    if (e.target.closest('[data-act="play"]')) { var ids = playlistIds(id); if (ids.length) playIds(ids, 0); return; }
    setView('playlist', id);
  });

  /* ---------------- sleep timer ---------------- */
  var sleep = null, sleepFactor = 1;
  function setSleep(v) {
    if (v === 'off') { cancelSleep(); toast('Sleep timer off', 1200); return; }
    sleep = v === 'song' ? { mode: 'song' } : { mode: 'min', end: Date.now() + v * 60000 };
    updateSleepUi();
    toast(v === 'song' ? 'Music will stop after this song' : 'Music will fade out in ' + v + ' min', 2000);
  }
  function cancelSleep() { sleep = null; sleepFactor = 1; applyVolumeToDecks(); updateSleepUi(); }
  function finishSleep() {
    sleep = null;
    cancelFade();
    audio.pause();
    sleepFactor = 1;
    applyVolumeToDecks();
    updateSleepUi();
    toast('Sleep timer — goodnight 🌙', 3000);
  }
  function sleepTick() {
    if (!sleep) return;
    if (sleep.mode === 'min') {
      var left = (sleep.end - Date.now()) / 1000;
      if (left <= 0) { finishSleep(); return; }
      var f = left < 30 ? Math.max(0, left / 30) : 1;
      if (Math.abs(f - sleepFactor) > 0.01) { sleepFactor = f; applyVolumeToDecks(); }
    } else if (sleep.mode === 'song' && audio.duration && isFinite(audio.duration)) {
      var l2 = audio.duration - audio.currentTime;
      var f2 = l2 < 8 ? Math.max(0, l2 / 8) : 1;
      if (Math.abs(f2 - sleepFactor) > 0.01) { sleepFactor = f2; applyVolumeToDecks(); }
    }
    updateSleepUi();
  }
  setInterval(sleepTick, 1000);
  function updateSleepUi() {
    var pill = $('sleepPill');
    if (!sleep) { pill.hidden = true; $$('[data-cmd="sleep"]').forEach(function (b) { b.classList.remove('on'); }); return; }
    pill.hidden = false;
    pill.textContent = sleep.mode === 'song' ? '☾ end of song' : '☾ ' + Math.max(1, Math.ceil((sleep.end - Date.now()) / 60000)) + ' min';
    $$('[data-cmd="sleep"]').forEach(function (b) { b.classList.add('on'); });
  }
  function openSleepDialog() {
    var opts = [[5, '5 minutes'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [90, '1½ hours'], ['song', 'End of this song']];
    openModal('<h3>Sleep timer</h3><p class="modal-sub">' + (sleep ? (sleep.mode === 'song' ? 'Stops after this song.' : 'Stops in ' + Math.ceil((sleep.end - Date.now()) / 60000) + ' min.') : 'Music fades out gently, then stops.') + '</p>' +
      '<div class="opt-grid">' + opts.map(function (o) { return '<button class="opt" data-sleep="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
      (sleep ? '<button class="opt danger" data-sleep="off">Turn off</button>' : '') + '</div>' +
      '<div class="modal-actions"><button class="btn" data-close>Close</button></div>',
      function (m) {
        m.onclick = function (e) {
          var b = e.target.closest('[data-sleep]');
          if (!b) return;
          var v = b.getAttribute('data-sleep');
          setSleep(v === 'song' || v === 'off' ? v : +v);
          closeModal();
        };
      });
  }

  /* ---------------- volume levelling + tempo detection ---------------- */
  // Each song is measured once (in the background, a little at a time) for loudness and tempo.
  // Loudness lets quiet and loud songs play at the same level; tempo helps the DJ match songs.
  var LEVEL_TARGET = -17; // dBFS (RMS)
  function levelGainDb(t) {
    if (!t || settings.level === false) return 0;
    if (typeof t.rg === 'number') return Math.max(-12, Math.min(9, t.rg));
    if (typeof t.loud === 'number') return Math.max(-9, Math.min(6, LEVEL_TARGET - t.loud));
    return 0;
  }
  function setTrim(idx, t) {
    if (!trims) return;
    trims[idx].gain.setTargetAtTime(Math.pow(10, levelGainDb(t) / 20), ac.currentTime, 0.05);
  }
  var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  function analysisOn() { return !!OAC && (typeof settings.analyze === 'boolean' ? settings.analyze : !IS_PHONE); }
  function needsAnalysis(t) { return !t.broken && !t.offline && !t.anaFail && (typeof t.loud !== 'number' || !t.bpm); }
  var anaBusy = false, anaCursor = 0, anaDone = 0;
  function pickToAnalyse() {
    if (state.current && needsAnalysis(state.current)) return state.current;
    for (var i = state.qIndex + 1; i < Math.min(state.queue.length, state.qIndex + 8); i++) {
      var q = state.byId.get(state.queue[i]);
      if (q && needsAnalysis(q)) return q;
    }
    for (var n = 0; n < state.tracks.length; n++) {
      var t = state.tracks[(anaCursor + n) % state.tracks.length];
      if (needsAnalysis(t)) { anaCursor = (anaCursor + n + 1) % state.tracks.length; return t; }
    }
    return null;
  }
  function decodeAB(ctx, buf) {
    return new Promise(function (res, rej) {
      var p = ctx.decodeAudioData(buf, res, rej);
      if (p && p.then) p.then(res, rej);
    });
  }
  function readAB(file, end) {
    var b = file.slice(0, end);
    if (b.arrayBuffer) return b.arrayBuffer();
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsArrayBuffer(b); });
  }
  async function analyseTrack(t) {
    var ctx = new OAC(1, 22050, 22050);
    var buf, data;
    try {
      buf = await readAB(t.file, Math.min(t.file.size, 6e6));
      data = await decodeAB(ctx, buf);
    } catch (e) {
      if (t.file.size <= 6e6 || t.file.size > 40e6) throw e;
      buf = await readAB(t.file, t.file.size); // e.g. M4A files keep their index at the end
      data = await decodeAB(new OAC(1, 22050, 22050), buf);
    }
    buf = null;
    var ch = data.getChannelData(0), sr = data.sampleRate;
    // loudness: average power of 0.4 s blocks, ignoring near-silence
    var block = Math.floor(sr * 0.4), sumP = 0, nP = 0;
    for (var b = 0; b + block <= ch.length; b += block) {
      var acc = 0;
      for (var i = b; i < b + block; i += 2) acc += ch[i] * ch[i];
      var pw = acc / (block / 2);
      if (pw > 1e-6) { sumP += pw; nP++; }
    }
    var loud = nP ? 10 * Math.log10(sumP / nP) : null;
    // tempo: onset strength from energy rises, then autocorrelation over 70–180 BPM
    var bpm = 0;
    var start = Math.floor(Math.min(ch.length * 0.2, sr * 30)), len = Math.min(ch.length - start, sr * 40);
    if (len > sr * 8) {
      var hop = 256, fps = sr / hop, frames = Math.floor(len / hop), env = new Float32Array(frames), prev = 0;
      for (var f = 0; f < frames; f++) {
        var e = 0, o = start + f * hop;
        for (var j = 0; j < hop; j++) { var s = ch[o + j]; e += s * s; }
        e = Math.log(1 + 1000 * e);
        env[f] = Math.max(0, e - prev);
        prev = e;
      }
      var mean = 0; for (f = 0; f < frames; f++) mean += env[f]; mean /= frames;
      for (f = 0; f < frames; f++) env[f] -= mean;
      var best = 0, bestLag = 0, minLag = Math.floor(60 * fps / 180), maxLag = Math.ceil(60 * fps / 70);
      for (var lag = minLag; lag <= maxLag; lag++) {
        var c = 0;
        for (f = 0; f + lag < frames; f++) c += env[f] * env[f + lag];
        c /= (frames - lag);
        // gentle preference for common tempos around 120
        var bp = 60 * fps / lag;
        c *= 1 - 0.15 * Math.abs(Math.log2(bp / 120));
        if (c > best) { best = c; bestLag = lag; }
      }
      if (bestLag) {
        bpm = 60 * fps / bestLag;
        while (bpm < 75) bpm *= 2;
        while (bpm > 165) bpm /= 2;
        bpm = Math.round(bpm);
      }
    }
    return { loud: loud, bpm: bpm };
  }
  function scheduleAnalysis(delay) {
    setTimeout(function () {
      if (anaBusy || !analysisOn() || !state.tracks.length) return;
      var t = pickToAnalyse();
      if (!t) return;
      anaBusy = true;
      analyseTrack(t).then(function (r) {
        if (typeof r.loud === 'number') t.loud = Math.round(r.loud * 10) / 10;
        else t.anaFail = true;
        if (!t.bpm && r.bpm) { t.bpm = r.bpm; t.bpmAuto = true; }
        if (!t.bpm) t.bpm = -1; // measured, no clear beat
        anaDone++;
        markMetaDirty(t);
        if (t === state.current) setTrim(active, t);
      }).catch(function () { t.anaFail = true; }).then(function () {
        anaBusy = false;
        scheduleAnalysis(document.hidden ? 1200 : 2500);
      });
    }, delay || 0);
  }
  function analysedCount() { return state.tracks.filter(function (t) { return typeof t.loud === 'number' && t.bpm; }).length; }

  /* ---------------- listening stats ---------------- */
  var daily = lsGet('tunebox.daily', {});
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var lastTick = 0;
  function listenTick() {
    var now = performance.now();
    if (lastTick && !audio.paused && state.current) {
      var dt = Math.min(2, (now - lastTick) / 1000);
      var s = stat(state.current);
      s.t = (s.t || 0) + dt;
      var k = dayKey();
      daily[k] = (daily[k] || 0) + dt;
      saveDailySoon();
      saveStatsSoon();
    }
    lastTick = now;
  }
  var saveDailySoon = debounce(function () {
    var keys = Object.keys(daily).sort();
    if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(function (k) { delete daily[k]; });
    lsSet('tunebox.daily', daily);
  }, 3000);
  function fmtDur(sec) {
    var h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? h + ' h ' + m + ' min' : m + ' min';
  }
  function renderStats() {
    var v = $('statsView');
    var totalSec = 0, plays = 0, songs = 0;
    var byArtist = {}, byGenre = {};
    Object.keys(stats).forEach(function (p) {
      var s = stats[p];
      totalSec += s.t || 0;
      plays += s.p || 0;
      if (s.p) songs++;
      var t = state.byPath.get(p);
      if (t && s.p) {
        var a = artistOf(t);
        byArtist[a] = (byArtist[a] || 0) + s.p;
        if (t.genre) byGenre[t.genre] = (byGenre[t.genre] || 0) + s.p;
      }
    });
    var days = [], maxDay = 1;
    for (var i = 13; i >= 0; i--) {
      var d = new Date(Date.now() - i * 864e5), k = dayKey(d), val = daily[k] || 0;
      days.push({ d: d, v: val });
      if (val > maxDay) maxDay = val;
    }
    var week = days.slice(7).reduce(function (a, x) { return a + x.v; }, 0);
    var top = state.tracks.filter(function (t) { return stats[t.path] && stats[t.path].p; })
      .sort(function (a, b) { return stats[b.path].p - stats[a.path].p; }).slice(0, 10);
    var topArtists = Object.keys(byArtist).sort(function (a, b) { return byArtist[b] - byArtist[a]; }).slice(0, 8);
    var topGenres = Object.keys(byGenre).sort(function (a, b) { return byGenre[b] - byGenre[a]; }).slice(0, 6);
    var maxA = topArtists.length ? byArtist[topArtists[0]] : 1, maxG = topGenres.length ? byGenre[topGenres[0]] : 1;
    var DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    v.innerHTML =
      '<div class="stat-tiles">' +
        '<div class="tile"><b>' + fmtDur(totalSec) + '</b><span>Listened in total</span></div>' +
        '<div class="tile"><b>' + fmtDur(week) + '</b><span>This week</span></div>' +
        '<div class="tile"><b>' + plays + '</b><span>Songs played through</span></div>' +
        '<div class="tile"><b>' + songs + '</b><span>Different songs</span></div>' +
      '</div>' +
      '<section class="set-card"><div class="set-card-head"><h3>Last 14 days</h3><p>Minutes listened per day</p></div>' +
        '<div class="day-bars">' + days.map(function (x) {
          return '<div class="day"><i style="height:' + Math.max(2, Math.round(x.v / maxDay * 100)) + '%" title="' + fmtDur(x.v) + '"></i><span>' + DAYS[x.d.getDay()] + '</span></div>';
        }).join('') + '</div></section>' +
      '<div class="stat-cols">' +
        '<section class="set-card"><div class="set-card-head"><h3>Top songs</h3></div>' +
          (top.length ? top.map(function (t, n) {
            return '<button class="top-row" data-tid="' + t.id + '"><em>' + (n + 1) + '</em><div class="thumb cover">' + coverInner(coverSync.has(t.albumKey) ? coverSync.get(t.albumKey) : undefined, t.album) + '</div>' +
              '<div class="tt"><div class="t1">' + esc(t.title) + '</div><div class="t2">' + esc(t.artist) + '</div></div><span class="qt">' + plural(stats[t.path].p, 'play') + '</span></button>';
          }).join('') : '<p class="insp-empty">Play some music — your favourites will show up here.</p>') +
        '</section>' +
        '<section class="set-card"><div class="set-card-head"><h3>Top artists</h3></div>' +
          (topArtists.length ? topArtists.map(function (a) {
            return '<div class="bar-row"><span>' + esc(a) + '</span><div class="bar"><i style="width:' + Math.round(byArtist[a] / maxA * 100) + '%"></i></div><em>' + byArtist[a] + '</em></div>';
          }).join('') : '<p class="insp-empty">Nothing yet.</p>') +
          (topGenres.length ? '<div class="set-card-head"><h3>Top genres</h3></div>' + topGenres.map(function (g) {
            return '<div class="bar-row"><span>' + esc(g) + '</span><div class="bar"><i style="width:' + Math.round(byGenre[g] / maxG * 100) + '%"></i></div><em>' + byGenre[g] + '</em></div>';
          }).join('') : '') +
        '</section>' +
      '</div>';
    top.forEach(function (t) { if (!coverSync.has(t.albumKey)) getCover(t).then(statsCoversSoon); });
  }
  var statsCoversSoon = throttle(function () { if (state.view === 'stats') renderStats(); }, 800);
  $('statsView').addEventListener('click', function (e) {
    var r = e.target.closest('[data-tid]');
    if (r) { var t = state.byId.get(+r.getAttribute('data-tid')); if (t) playIds([t.id], 0); }
  });

  /* ---------------- editing song info & covers ---------------- */
  // Changes are saved inside Tunebox; your music files are never modified.
  var edits = {}, coverEdits = {};
  var editsLoaded = idbGet('edits').then(function (e) { edits = e || {}; }).then(function () {
    return idbGet('coverEdits');
  }).then(function (c) { coverEdits = c || {}; }).catch(function () {});
  var EDIT_FIELDS = ['title', 'artist', 'album', 'albumArtist', 'track', 'year', 'genre'];
  function applyEdit(t) {
    var e = edits[t.path];
    if (!e) return;
    EDIT_FIELDS.forEach(function (f) { if (e[f] !== undefined && e[f] !== '') t[f] = (f === 'track' || f === 'year') ? (+e[f] || 0) : e[f]; });
    computeAlbumKey(t);
  }
  function editTracks(list, albumMode) {
    var t = list[0], single = list.length === 1 && !albumMode;
    var f = function (name, label, val, type) {
      return '<label class="fld"><span>' + label + '</span><input class="field" name="' + name + '" ' + (type ? 'type="' + type + '"' : 'type="text"') + ' value="' + esc(val == null ? '' : val) + '"></label>';
    };
    openModal('<h3>' + (single ? 'Edit song info' : 'Edit album') + '</h3>' +
      '<p class="modal-sub">' + (single ? esc(t.path) : plural(list.length, 'song')) + ' — saved in Tunebox, your file stays untouched.</p>' +
      '<div class="edit-cover"><div class="cover" id="editCover"></div><div><button class="btn small" id="pickCover">Change cover…</button><p class="modal-sub" id="coverName"></p></div></div>' +
      '<div class="fld-grid">' +
        (single ? f('title', 'Title', t.title) + f('artist', 'Artist', t.artist) : '') +
        f('album', 'Album', t.album) + f('albumArtist', 'Album artist', t.albumArtist) +
        (single ? f('track', 'Track #', t.track || '', 'number') : '') + f('year', 'Year', t.year || '', 'number') + f('genre', 'Genre', t.genre) +
      '</div>' +
      '<div class="modal-actions"><button class="link-btn" id="editReset">Reset to file’s info</button><span class="spacer"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="editSave">Save</button></div>',
      function (m) {
        var newCover = null;
        paintCover(m.querySelector('#editCover'), t, t.album);
        m.querySelector('#pickCover').addEventListener('click', function () { $('coverInput').click(); });
        coverPicked = function (file) {
          newCover = file;
          m.querySelector('#coverName').textContent = file.name;
          var url = URL.createObjectURL(file);
          m.querySelector('#editCover').innerHTML = '<img alt="" src="' + url + '">';
        };
        m.querySelector('#editSave').addEventListener('click', function () {
          var vals = {};
          Array.prototype.forEach.call(m.querySelectorAll('input[name]'), function (inp) { vals[inp.name] = inp.value.trim(); });
          var oldKeys = new Set(list.map(function (x) { return x.albumKey; }));
          list.forEach(function (x) {
            var e = edits[x.path] || {};
            Object.keys(vals).forEach(function (k) { if (vals[k] !== '' || e[k] !== undefined) e[k] = vals[k]; });
            edits[x.path] = e;
            applyEdit(x);
          });
          idbSet('edits', edits);
          var finish = function () {
            oldKeys.forEach(function (k) { coverCache.delete(k); coverSync.delete(k); });
            list.forEach(function (x) { coverCache.delete(x.albumKey); coverSync.delete(x.albumKey); });
            invalidate();
            keyIndex = null;
            renderAll();
            updateNowPlaying();
            toast('Saved', 1200);
          };
          closeModal();
          if (newCover) {
            var key = list[0].albumKey;
            coverEdits[key] = newCover;
            idbSet('coverEdits', coverEdits).then(finish);
          } else finish();
        });
        m.querySelector('#editReset').addEventListener('click', function () {
          list.forEach(function (x) { delete edits[x.path]; delete coverEdits[x.albumKey]; coverCache.delete(x.albumKey); coverSync.delete(x.albumKey); x.tagged = false; });
          idbSet('edits', edits);
          idbSet('coverEdits', coverEdits);
          closeModal();
          scanTags(list);
          toast('Restored the file’s own info', 1500);
        });
        return function () { coverPicked = null; };
      }, 'wide');
  }
  var coverPicked = null;
  $('coverInput').addEventListener('change', function () {
    if (this.files[0] && coverPicked) coverPicked(this.files[0]);
    this.value = '';
  });

  /* ---------------- keeping picked songs on phones ---------------- */
  // Phones can't remember folders, so songs added with "Choose songs" can be kept in the
  // browser's storage — then they're there every time you open Tunebox, even offline.
  function keepFilesOn() { return typeof settings.keepFiles === 'boolean' ? settings.keepFiles : (IS_PHONE || !hasFSA); }
  function fdbOpen() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('tunebox-files', 1);
      r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('files')) r.result.createObjectStore('files'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  // Songs are copied into Tunebox's storage one by one in the background (never all at once —
  // a huge single copy can use so much memory that a phone closes other apps).
  var storeQueue = [], storing = false, storeDone = 0, storeTotal = 0;
  var KEEP_RE = /\.(mp3|m4a|m4b|aac|flac|wav|aiff?|ogg|oga|opus|webm|lrc|jpe?g|png)$/i;
  function rememberPicked(root) {
    var l = lsGet('tunebox.picked', []);
    if (l.indexOf(root) < 0) { l.push(root); lsSet('tunebox.picked', l); }
  }
  // Android/Safari can't reopen a picked folder by themselves: show its songs (from the saved
  // song info) as "pick again to reconnect" until the folder is chosen once more
  function restorePickedFolders() {
    if (hasFSA && !IS_PHONE) return;
    var roots = lsGet('tunebox.picked', []);
    if (!roots.length) return;
    Promise.all(roots.map(function (r) { return folderMissing(r, 'removed'); })).then(function (counts) {
      var waiting = roots.filter(function (r, i) { return counts[i] > 0; });
      showPickBanner(waiting, counts.reduce(function (a, b) { return a + b; }, 0));
    });
  }
  function showPickBanner(waiting, n) {
      if (!waiting.length || !n) return;
      $('reopenText').innerHTML = plural(n, 'song') + ' from <b>' + waiting.map(esc).join('</b>, <b>') + '</b> need the folder picked again — your phone only lets Tunebox read it while it’s open.';
      $('reopenBanner').setAttribute('data-root', waiting[0]);
      $('btnReopen').textContent = PICK_SONGS_ONLY ? 'Add songs' : 'Pick folder';
      $('reopenBanner').hidden = false;
      $('btnReopen').onclick = function () { if (PICK_SONGS_ONLY) $('fileInput').click(); else $('dirInput').click(); };
      $('btnForget').onclick = function () {
        lsSet('tunebox.picked', lsGet('tunebox.picked', []).filter(function (r) { return waiting.indexOf(r) < 0; }));
        $('reopenBanner').hidden = true;
      };
  }
  function copyChoice(root) { var c = lsGet('tunebox.copyChoice', {}); return root ? c[root] : undefined; }
  function setCopyChoice(root, v) { if (!root) return; var c = lsGet('tunebox.copyChoice', {}); c[root] = v; lsSet('tunebox.copyChoice', c); }
  function storeFiles(entries, opts) {
    opts = opts || {};
    if (!keepFilesOn() || !entries.length) return;
    var choice = copyChoice(opts.root);
    if (choice === 'no' && !opts.confirmed) return;
    if (choice === 'fit' && !opts.confirmed) opts = { root: opts.root, confirmed: true, fit: true };
    var list = entries.filter(function (e) { return KEEP_RE.test(e.file.name) || /^audio\//i.test(e.file.type || ''); });
    if (!list.length) return;
    // asking every file for its size is slow on phones, so estimate from a sample
    var sample = list.length > 60 ? list.filter(function (e, i) { return i % Math.ceil(list.length / 40) === 0; }) : list;
    var bytes = sample.reduce(function (n, e) { return n + (e.file.size || 0); }, 0) * (list.length / sample.length);
    if (bytes > 400 * 1048576 && !opts.confirmed) { askToStore(list, bytes, opts.root); return; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    if (opts.fit) list = byPriority(list);
    storeQueue = storeQueue.concat(list);
    storeTotal += list.length;
    pumpStore(opts.fit);
  }
  // favourites first, then the songs you play most, then everything else
  function byPriority(list) {
    var score = function (e) {
      var t = state.byPath.get(e.path);
      if (!t) return 0;
      var st = stats[t.path];
      return (isFav(t) ? 1e6 : 0) + (st ? st.p * 10 - (st.s || 0) * 3 : 0);
    };
    // keep each song's .lrc and cover image next to it in the order
    return list.map(function (e) { return { e: e, s: /\.(lrc|jpe?g|png)$/i.test(e.file.name) ? 5e5 : score(e) }; })
      .sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.e; });
  }
  function fmtBytes(n) { return n > 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : Math.round(n / 1048576) + ' MB'; }
  function askToStore(list, bytes, root) {
    var est = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null);
    est.then(function (e) {
      var free = e ? Math.max(0, (e.quota || 0) - (e.usage || 0)) : Infinity;
      var fits = bytes < free * 0.8;
      var name = root ? '“' + esc(root) + '”' : 'these songs';
      openModal('<h3>' + (fits ? 'Keep these songs on this phone?' : 'Not enough space to copy them all') + '</h3>' +
        '<p class="modal-sub">' + plural(list.length, 'song') + ' in ' + name + ' (about ' + fmtBytes(bytes) + ')' +
        (isFinite(free) ? ', and about <b>' + fmtBytes(free) + '</b> free for Tunebox' : '') + '.</p>' +
        '<div class="store-opts">' +
          (fits ? '<button class="opt" data-store="yes"><b>Keep copies</b><small>Songs stay in Tunebox even if the SD card or USB drive is removed. Copied slowly in the background.</small></button>' : '') +
          '<button class="opt' + (fits ? '' : ' rec') + '" data-store="no"><b>Play from the folder' + (fits ? '' : ' (recommended)') + '</b><small>Uses no space. Your songs, playlists and stats stay in Tunebox — after you reopen the app, tap <b>Pick folder</b> once to reconnect.</small></button>' +
          (fits ? '' : '<button class="opt" data-store="fit"><b>Copy what fits</b><small>Favourites and most-played songs first, up to about ' + fmtBytes(free * 0.8) + '. The rest plays from the folder.</small></button>') +
        '</div><label class="store-remember"><input type="checkbox" id="storeRemember" checked> Remember for this folder</label>',
        function (m) {
          m.onclick = function (ev) {
            var b = ev.target.closest('[data-store]');
            if (!b) return;
            var v = b.getAttribute('data-store');
            if (m.querySelector('#storeRemember').checked) setCopyChoice(root, v);
            closeModal();
            if (v === 'yes') storeFiles(list, { root: root, confirmed: true });
            else if (v === 'fit') storeFiles(list, { root: root, confirmed: true, fit: true });
            else toast('Playing from the folder. Tap “Pick folder” after reopening to reconnect.', 3500);
          };
        }, 'wide');
    });
  }
  // Read the song into memory-backed pieces. Saving the picked File itself only stores a link
  // to the original file, which stops working when the SD card or drive is removed.
  async function fileBytes(f) {
    var parts = [], CH = 4 * 1048576;
    for (var o = 0; o < f.size; o += CH) {
      parts.push(new Blob([await f.slice(o, Math.min(f.size, o + CH)).arrayBuffer()]));
      if (IS_PHONE && o + CH < f.size) await sleepMs(4);
    }
    return new Blob(parts, { type: f.type || '' });
  }
  // Copies saved by older versions may only be links: re-save the ones we can still read,
  // and treat the rest as songs waiting for their folder
  async function verifyStoredCopies(entries) {
    var old = entries.filter(function (e) { return !e.real; });
    if (!old.length) return;
    var redo = [], lost = [];
    for (var i = 0; i < old.length; i++) {
      try { await readAB(old[i].file, 1); redo.push(old[i]); } catch (e) { lost.push(old[i]); }
      if (i % 20 === 19) await breathe();
    }
    if (lost.length) {
      var db = await fdbOpen().catch(function () { return null; });
      if (db) { var tx = db.transaction('files', 'readwrite'); lost.forEach(function (e) { tx.objectStore('files').delete(e.path); }); }
      var roots = {};
      lost.forEach(function (e) { var t = state.byPath.get(e.path); if (t) { t.stored = false; roots[rootOf(t)] = 1; } });
      Object.keys(roots).forEach(function (r) {
        rememberPicked(r);
        folderMissing(r, 'removed').then(function (n) { showPickBanner([r], n); });
      });
    }
    if (redo.length) {
      storeQueue = storeQueue.concat(redo);
      storeTotal += redo.length;
      pumpStore();
    }
  }
  async function pumpStore(fit) {
    if (storing) return;
    storing = true;
    var db;
    try { db = await fdbOpen(); } catch (e) { storing = false; return; }
    var full = false, budget = Infinity, used = 0;
    if (fit && navigator.storage && navigator.storage.estimate) {
      try { var est = await navigator.storage.estimate(); budget = Math.max(0, ((est.quota || 0) - (est.usage || 0)) * 0.8); } catch (e) { /* keep going */ }
    }
    while (storeQueue.length && !full) {
      var e = storeQueue.shift();
      used += e.file.size || 0;
      if (used > budget) { full = true; toast('Copied what fits — the other ' + plural(storeQueue.length + 1, 'song') + ' play from the folder.', 4000); break; }
      await breathe();
      if (IS_PHONE && !audio.paused) await sleepMs(120);
      var tt = state.byPath.get(e.path), data;
      try { data = await fileBytes(e.file); } catch (err) { storeDone++; continue; } // the file went away: nothing to copy
      try {
        await new Promise(function (res, rej) {
          var tx = db.transaction('files', 'readwrite');
          tx.objectStore('files').put({ blob: data, name: e.file.name, type: e.file.type, lm: e.file.lastModified, v: 2 }, tt ? tt.path : e.path);
          tx.oncomplete = function () { if (tt) tt.stored = true; res(); };
          tx.onerror = function () { rej(tx.error); };
          tx.onabort = function () { rej(tx.error); };
        });
      } catch (err) {
        if (err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message || ''))) {
          full = true;
          toast('Phone storage is full — the other ' + plural(storeQueue.length + 1, 'song') + ' play from the folder.', 4500);
        }
      }
      storeDone++;
      if (storeDone % 10 === 0 || !storeQueue.length) setStatus(storeQueue.length ? 'Saving songs on this device… ' + storeDone + ' / ' + storeTotal : '');
    }
    storeQueue = [];
    storeDone = storeTotal = 0;
    storing = false;
    if (!full) setStatus(plural(state.tracks.length, 'song'));
  }
  function loadStoredFiles(onBatch) {
    return fdbOpen().then(function (db) {
      return new Promise(function (res) {
        var out = [], batch = [];
        var req = db.transaction('files').objectStore('files').openCursor();
        req.onsuccess = function () {
          var c = req.result;
          if (!c) { if (onBatch && batch.length) onBatch(batch); res(out); return; }
          var v = c.value, f;
          try { f = new File([v.blob], v.name, { type: v.type, lastModified: v.lm }); } catch (e) { f = v.blob; f.name = v.name; }
          var en = { file: f, path: c.key, real: v.v === 2 };
          out.push(en);
          if (onBatch) { batch.push(en); if (batch.length >= (out.length <= 60 ? 40 : 300)) { onBatch(batch); batch = []; } }
          c.continue();
        };
        req.onerror = function () { res(out); };
      });
    }).catch(function () { return []; });
  }
  function clearStoredFiles() {
    return fdbOpen().then(function (db) {
      return new Promise(function (res) { var tx = db.transaction('files', 'readwrite'); tx.objectStore('files').clear(); tx.oncomplete = tx.onerror = function () { res(); }; });
    }).catch(function () {});
  }
  var storageText = '';
  function updateStorageText() {
    if (!navigator.storage || !navigator.storage.estimate) return;
    navigator.storage.estimate().then(function (e) {
      storageText = Math.round((e.usage || 0) / 1048576) + ' MB used of about ' + Math.round((e.quota || 0) / 1073741824) + ' GB available';
      if (state.view === 'settings') renderSettings();
    });
  }

  /* ---------------- share to Tunebox (Android) ---------------- */
  function receiveShared() {
    if (!/[?&]shared=1/.test(location.search)) return;
    idbGet('shared').then(function (list) {
      list = list || [];
      if (!list.length) return;
      var seenPaths = {};
      var entries = list.map(function (x) {
        var f;
        try { f = new File([x.blob], x.name, { type: x.type }); } catch (e) { f = x.blob; f.name = x.name; }
        var path = uniqueLibraryPath('Shared', safeIncomingName(x.name) || 'shared-song', seenPaths);
        seenPaths[path] = 1;
        return { file: f, path: path };
      });
      idbSet('shared', []);
      ingest(entries, 'Shared');
      storeFiles(entries);
      var ids = entries.map(function (e) { var t = state.byPath.get(e.path); return t ? t.id : null; }).filter(function (x) { return x !== null; });
      if (ids.length) playIds(ids, 0);
    });
    try { window.history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
  }

  /* ---------------- sync between devices (QR / link / backup file) ---------------- */
  function b64u(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(str) {
    var s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  async function pack(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) {
      try {
        var cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        var ab = await new Response(cs).arrayBuffer();
        return 'z' + b64u(new Uint8Array(ab));
      } catch (e) { /* fall back */ }
    }
    return 'j' + b64u(bytes);
  }
  var MAX_CODE_BYTES = 4 * 1048576;
  async function unpack(str) {
    if (typeof str !== 'string' || !str) throw new Error('bad code');
    var bytes = unb64u(str.slice(1));
    if (bytes.length > MAX_CODE_BYTES) throw new Error('code too big');
    if (str[0] === 'z') {
      if (!window.DecompressionStream) throw new Error('no decompression');
      var ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      var reader = ds.getReader(), chunks = [], total = 0;
      for (;;) {
        var step = await reader.read();
        if (step.done) break;
        total += step.value.length;
        // A crafted code must not be able to expand into hundreds of MB in memory.
        if (total > MAX_CODE_BYTES) { try { await reader.cancel(); } catch (e) { /* ignore */ } throw new Error('code too big'); }
        chunks.push(step.value);
      }
      var out = new Uint8Array(total), off = 0;
      chunks.forEach(function (c) { out.set(c, off); off += c.length; });
      bytes = out;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function syncPayload(full) {
    var favList = state.tracks.filter(isFav).map(trackKey).concat(Array.from(favKeys));
    var p = {
      v: 1,
      pl: playlists.map(function (x) { return { n: x.name, k: x.items.map(function (it) { return it.k; }) }; }),
      f: Array.from(new Set(favList)),
      eq: eq,
      s: { accent: settings.accent, theme: settings.theme, crossfade: settings.crossfade, djVariety: settings.djVariety, preamp: settings.preamp, level: settings.level }
    };
    if (full) {
      p.stats = {};
      Object.keys(stats).forEach(function (path) { var t = state.byPath.get(path); if (t) p.stats[trackKey(t)] = stats[path]; });
      p.daily = daily;
      p.edits = {};
      Object.keys(edits).forEach(function (path) { var t = state.byPath.get(path); if (t) p.edits[trackKey(t)] = edits[path]; });
    }
    return p;
  }
  function applyPayload(p, quiet) {
    if (!p || typeof p !== 'object') return;
    var nPl = 0, nFav = 0;
    (Array.isArray(p.pl) ? p.pl : []).forEach(function (x) {
      if (!x || typeof x.n !== 'string') return;
      var mine = playlists.filter(function (y) { return y.name === x.n; })[0];
      if (!mine) { mine = { id: 'pl' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), name: x.n, items: [], created: Date.now() }; playlists.push(mine); nPl++; }
      var have = new Set(mine.items.map(function (it) { return it.k; }));
      (Array.isArray(x.k) ? x.k : []).forEach(function (k) {
        if (typeof k !== 'string' || have.has(k)) return;
        var t = byKey(k);
        mine.items.push({ p: t ? t.path : '', k: k });
        have.add(k);
      });
    });
    (Array.isArray(p.f) ? p.f : []).forEach(function (k) {
      if (typeof k !== 'string') return;
      var t = byKey(k);
      if (t) { if (!favs[t.path]) { favs[t.path] = 1; nFav++; } } else if (!favKeys.has(k)) { favKeys.add(k); nFav++; }
    });
    if (Array.isArray(p.eq) && p.eq.length === EQ_BANDS.length && p.eq.every(function (v) { return typeof v === 'number' && isFinite(v); })) setEq(p.eq);
    if (p.s && typeof p.s === 'object') {
      // Only the handful of look/sound settings we actually sync — never arbitrary keys.
      var synced = {
        accent: function (v) { return typeof v === 'string'; },
        theme: function (v) { return typeof v === 'string'; },
        crossfade: function (v) { return typeof v === 'number' && isFinite(v); },
        djVariety: function (v) { return typeof v === 'number' && isFinite(v); },
        preamp: function (v) { return typeof v === 'number' && isFinite(v); },
        level: function (v) { return typeof v === 'boolean'; }
      };
      Object.keys(synced).forEach(function (k) {
        if (p.s[k] === undefined || p.s[k] === null || !synced[k](p.s[k])) return;
        settings[k] = k === 'crossfade' ? Math.max(0, Math.min(12, p.s[k])) : k === 'preamp' ? Math.max(-12, Math.min(12, p.s[k])) : k === 'djVariety' ? Math.max(0, Math.min(1, p.s[k])) : p.s[k];
      });
    }
    if (p.stats && typeof p.stats === 'object') Object.keys(p.stats).forEach(function (k) { var t = byKey(k), v = p.stats[k]; if (t && !stats[t.path] && v && typeof v === 'object') stats[t.path] = v; });
    if (p.daily && typeof p.daily === 'object') Object.keys(p.daily).forEach(function (k) { var v = +p.daily[k]; if (isFinite(v)) daily[k] = Math.max(daily[k] || 0, v); });
    if (p.edits && typeof p.edits === 'object') Object.keys(p.edits).forEach(function (k) { var t = byKey(k), v = p.edits[k]; if (t && !edits[t.path] && v && typeof v === 'object') { edits[t.path] = v; applyEdit(t); } });
    lsSet('tunebox.favs', Object.keys(favs));
    lsSet('tunebox.favKeys', Array.from(favKeys));
    lsSet('tunebox.daily', daily);
    idbSet('edits', edits);
    saveStatsSoon();
    savePlaylists();
    saveSettings();
    applyTheme();
    applyLook();
    applyFx();
    invalidate();
    renderAll();
    if (!quiet) toast('Imported ' + plural(nPl, 'playlist') + ' and ' + plural(nFav, 'favourite'), 2600);
    else if (nPl || nFav) toast('Synced ' + (nPl ? plural(nPl, 'new playlist') : plural(nFav, 'favourite')), 1600);
  }
  async function openSync() {
    var link = location.origin + location.pathname + '#sync=' + await pack(syncPayload(false));
    var qrHtml = '';
    if (window.qrcode && link.length < 2900) {
      try {
        var q = window.qrcode(0, 'L');
        q.addData(link);
        q.make();
        qrHtml = '<div class="qr">' + q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }) + '</div>';
      } catch (e) { qrHtml = ''; }
    }
    if (!qrHtml) qrHtml = '<p class="modal-sub">Too many playlists for a QR code — use <b>Copy link</b> or <b>Export backup</b> instead.</p>';
    openModal('<h3>Send to another device</h3>' +
      '<p class="modal-sub">Scan with your phone’s camera to copy your <b>playlists, favourites, equalizer and look</b>. Songs aren’t sent — add the same music on the other device and Tunebox matches them up by title and artist.</p>' +
      qrHtml +
      '<div class="modal-actions wrap">' +
        '<button class="btn" id="syncCopy">Copy link</button>' +
        (navigator.share ? '<button class="btn" id="syncShare">Share…</button>' : '') +
        '<button class="btn" id="syncExport">Export backup file</button>' +
        '<button class="btn" id="syncImport">Import backup…</button>' +
        '<span class="spacer"></span><button class="btn primary" data-close>Done</button>' +
      '</div>',
      function (m) {
        m.querySelector('#syncCopy').addEventListener('click', function () {
          (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('Link copied', 1400); }, function () { prompt('Copy this link:', link); });
        });
        var sh = m.querySelector('#syncShare');
        if (sh) sh.addEventListener('click', function () { navigator.share({ title: 'Tunebox playlists', url: link }).catch(function () {}); });
        m.querySelector('#syncExport').addEventListener('click', exportBackup);
        m.querySelector('#syncImport').addEventListener('click', function () { $('importInput').click(); });
      }, 'wide');
  }
  function exportBackup() {
    var data = JSON.stringify({ tunebox: 1, exported: new Date().toISOString(), data: syncPayload(true) }, null, 1);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = 'tunebox-backup-' + dayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Backup saved to your downloads', 1800);
  }
  $('importInput').addEventListener('change', function () {
    var f = this.files[0];
    this.value = '';
    if (!f) return;
    readText(f).then(function (txt) {
      var j = JSON.parse(txt);
      if (!j || !j.data) throw new Error('not a Tunebox backup');
      closeModal();
      applyPayload(j.data);
    }).catch(function () { toast('That file isn’t a Tunebox backup.'); });
  });
  function receiveSync() {
    var m = /#sync=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return;
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    unpack(m[1]).then(function (p) {
      openModal('<h3>Import from another device?</h3><p class="modal-sub">' + plural((p.pl || []).length, 'playlist') + ', ' + plural((p.f || []).length, 'favourite') +
        ', equalizer and look settings. Nothing is removed — this adds to what you already have.</p>' +
        '<div class="modal-actions"><button class="btn" data-close>Not now</button><button class="btn primary" id="syncOk">Import</button></div>',
        function (mm) { mm.querySelector('#syncOk').addEventListener('click', function () { closeModal(); applyPayload(p); }); });
    }).catch(function () { toast('That sync link is broken or incomplete.'); });
  }

  /* ---------------- phone "Browse" sheet ---------------- */
  function openBrowse() {
    var items = [
      ['albums', 'Albums', 'view'], ['artists', 'Artists', 'view'], ['playlists', 'Playlists', 'view'], ['favorites', 'Favourites', 'view'],
      ['queue', 'Up Next', 'view'], ['stats', 'Listening Stats', 'view'], ['eq', 'Equalizer & Vibes', 'cmd'], ['sleep', 'Sleep timer', 'cmd'],
      ['open-folder', PICK_SONGS_ONLY ? 'Add songs' : 'Add a music folder', 'cmd'], ['rescan', 'Check for new songs', 'cmd'], ['radio', 'Radio', 'view'], ['car', 'Car mode', 'cmd'], ['tour', 'Help & tour', 'cmd'], ['output', 'Play on… / Cast', 'cmd'], ['connect', 'Connect devices', 'view'], ['sync', 'Copy settings to another device', 'cmd'], ['add-files', 'Add songs', 'cmd']
    ].filter(function (it) { return !(PICK_SONGS_ONLY && it[0] === 'open-folder'); });
    openModal('<h3>Browse</h3><div class="browse-list">' + items.map(function (it) {
      return '<button ' + (it[2] === 'view' ? 'data-view="' + it[0] + '"' : 'data-cmd="' + it[0] + '"') + ' data-close>' + it[1] + '<span>›</span></button>';
    }).join('') + '</div>', null, 'sheet');
  }

  /* =====================================================================
     Connect devices: phone remote, send songs, live sync, party queue.
     Devices talk directly (WebRTC, encrypted). They only need to swap a small
     "hello" once — by scanning QR codes (works offline, e.g. over a phone hotspot)
     or through a free public relay (PeerJS) when both are online.
     ===================================================================== */

  var STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  var peers = [];          // { id, pc, dc, name, role, kind, open, remoteState, files }
  var relay = null;        // pairing relay: only devices you chose to pair may reach it
  var partyRelay = null;   // separate relay: only party guests may reach it
  var partyLink = '';
  var hostPending = null;  // our own offer for offline pairing { pc, dc, peer }
  var remotePeer = null;   // the peer we're currently remote-controlling
  var partyOn = false;
  var syncMuted = false;
  var pendingApproval = null; // incoming device waiting for "Allow"

  function defaultDeviceName() {
    if (IS_IOS) return /iPad/.test(navigator.userAgent) ? 'iPad' : 'iPhone';
    if (IS_ANDROID) return 'Android phone';
    if (/Windows/.test(navigator.userAgent)) return 'Windows PC';
    if (/Mac/.test(navigator.userAgent)) return 'Mac';
    return 'Computer';
  }
  function deviceName() { return settings.deviceName || defaultDeviceName(); }
  function randId(n) {
    var a = new Uint8Array(n || 8), s = '';
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < a.length; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'[a[i] % 32];
    return s;
  }

  /* ---------------- relay (only used to say hello, via PeerJS) ---------------- */
  function loadScript(src, test) {
    if (test()) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { test() ? res() : rej(new Error('load')); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function relayConnect() { return relayFor('pair'); }
  function partyRelayConnect() { return relayFor('party'); }
  function relayFor(role) {
    var cur = role === 'party' ? partyRelay : relay;
    if (cur && cur.ready && !cur.dead) return cur.ready;
    var r = { id: 'tunebox-' + randId(10), open: false, dead: false, peer: null, role: role };
    if (role === 'party') partyRelay = r; else relay = r;
    r.ready = loadScript('js/vendor/peerjs.js', function () { return !!window.Peer; }).then(function () {
      return new Promise(function (resolve, reject) {
        var pj = new window.Peer(r.id, { debug: 0, config: { iceServers: STUN } });
        r.peer = pj;
        var t = setTimeout(function () { r.dead = true; try { pj.destroy(); } catch (e) {} reject(new Error('timeout')); }, 8000);
        pj.on('open', function () { clearTimeout(t); r.open = true; resolve(r); });
        pj.on('error', function (e) {
          if (!r.open) { clearTimeout(t); r.dead = true; reject(e); return; }
          if (e && e.type === 'peer-unavailable') r.lastError = 'unavailable';
        });
        pj.on('disconnected', function () { if (!r.dead) { try { pj.reconnect(); } catch (e) {} } });
        pj.on('close', function () { r.dead = true; r.open = false; });
        pj.on('connection', function (conn) { onRelayConnection(conn, role); });
      });
    });
    r.ready.catch(function () { r.dead = true; });
    return r.ready;
  }
  // Someone reached one of our relays. Trust is decided here by *which* relay they
  // reached — never by a `kind` field the connecting device can write.
  function onRelayConnection(conn, role) {
    var md = conn.metadata || {};
    if (role === 'party') {
      if (!partyOn) { setTimeout(function () { try { conn.close(); } catch (e) {} }, 300); toast('Someone tried to join your party, but party mode is off.'); return; }
      conn.on('open', function () { adoptConn(conn, 'answerer', md.name, 'guest'); });
      return;
    }
    conn.on('open', function () { adoptConn(conn, 'answerer', md.name, 'device', { pending: true }); });
  }
  // turn a PeerJS connection into one of our peers (we use its data channel directly)
  function adoptConn(conn, side, name, kind, extra) {
    var peer = { id: randId(6), pc: conn.peerConnection, dc: null, name: String(name || 'Device').slice(0, 60), kind: kind, side: side, open: false, remoteState: null, incoming: null, conn: conn };
    if (extra) Object.keys(extra).forEach(function (k) { peer[k] = extra[k]; });
    peers.push(peer);
    if (peer.pc) peer.pc.addEventListener('connectionstatechange', function () { if (peer.pc.connectionState === 'failed' || peer.pc.connectionState === 'closed') dropPeer(peer); });
    attachChannel(peer, conn.dataChannel);
    if (conn.dataChannel.readyState === 'open') conn.dataChannel.onopen();
    return peer;
  }
  function relayDial(dst, name, kind, extra) {
    return relayConnect().then(function (r) {
      return new Promise(function (resolve) {
        var conn = r.peer.connect(dst, { serialization: 'raw', reliable: true, metadata: { name: kind === 'guest' ? (settings.deviceName || 'Guest') : deviceName(), kind: kind } });
        var done = false;
        var t = setTimeout(function () { if (!done) { done = true; try { conn.close(); } catch (e) {} resolve(null); } }, 10000);
        conn.on('open', function () { if (done) return; done = true; clearTimeout(t); resolve(adoptConn(conn, 'offerer', name, kind, extra)); });
        conn.on('error', function () { if (!done) { done = true; clearTimeout(t); resolve(null); } });
      });
    });
  }

  /* ---------------- WebRTC peers ---------------- */
  function newPeer(side, name, kind) {
    var pc = new RTCPeerConnection({ iceServers: navigator.onLine === false ? [] : STUN });
    var peer = { id: randId(6), pc: pc, dc: null, name: String(name || 'Device').slice(0, 60), kind: kind || 'device', side: side, open: false, remoteState: null, incoming: null };
    peers.push(peer);
    pc.onconnectionstatechange = function () {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') dropPeer(peer);
    };
    pc.ondatachannel = function (e) { attachChannel(peer, e.channel); };
    return peer;
  }
  function waitIce(pc, ms) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === 'complete') { res(); return; }
      var t = setTimeout(res, ms || 3000);
      pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
  }
  async function makeOffer(peer) {
    attachChannel(peer, peer.pc.createDataChannel('tunebox', { ordered: true }));
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    await waitIce(peer.pc, 2500);
    return peer.pc.localDescription.sdp;
  }
  async function acceptOffer(peer, sdp) {
    await peer.pc.setRemoteDescription({ type: 'offer', sdp: sdp });
    await peer.pc.setLocalDescription(await peer.pc.createAnswer());
    await waitIce(peer.pc, 2500);
    return peer.pc.localDescription.sdp;
  }
  function dropPeer(peer) {
    if (peers.indexOf(peer) < 0) return;
    peers = peers.filter(function (x) { return x !== peer; });
    try { peer.dc && peer.dc.close(); } catch (e) {}
    try { peer.pc.close(); } catch (e) {}
    try { peer.conn && peer.conn.close(); } catch (e) {}
    if (remotePeer === peer) remotePeer = null;
    if (pendingApproval === peer) pendingApproval = null;
    if (peer.open) toast(peer.name + ' disconnected', 1800);
    refreshConnectUi();
  }
  // Close only the "connecting / code" dialogs, never an unrelated dialog the person has open.
  function closeConnectModal() {
    var m = $('modal');
    if (!$('modalBack').hidden && m.querySelector('#hostCopy, #hostScanBack, #replyCopy, #partyCopy, #partyStop, #connectingMsg, #peerAllow, #peerDeny')) closeModal();
  }
  function peerConnected(peer) {
    if (hostPending && hostPending.peer !== peer) { dropPeer(hostPending.peer); hostPending = null; }
    send(peer, { t: 'hello', name: deviceName(), kind: peer.kind === 'guest' && peer.side === 'offerer' ? 'guest' : 'device', songs: state.tracks.length, party: partyOn });
    if (peer.kind !== 'guest') pushSync(peer);
    sendState(peer);
    closeConnectModal();
    if ((peer.kind === 'guest' && peer.side === 'offerer') || peer.autoRemote) { remotePeer = peer; setView('remote'); }
    toast('Connected to ' + peer.name, 2000);
    refreshConnectUi();
  }
  function denyPeer(peer) {
    peer.pending = false;
    peer.open = false;
    if (pendingApproval === peer) pendingApproval = null;
    try { peer.conn && peer.conn.close(); } catch (e) {}
    dropPeer(peer);
  }
  function approvePeer(peer) {
    peer.pending = false;
    peer.pendingAsked = false;
    if (pendingApproval === peer) pendingApproval = null;
    closeConnectModal();
    peerConnected(peer);
    // We ignored everything the other side sent while waiting, so ask for its sync now.
    if (peer.kind !== 'guest') send(peer, { t: 'sync-req' });
  }
  function promptPeerApproval(peer) {
    peer.pendingAsked = true;
    if (pendingApproval && pendingApproval !== peer) denyPeer(pendingApproval);
    pendingApproval = peer;
    var decided = false;
    function answer(allow) {
      decided = true;
      pendingApproval = null;
      closeModal();
      if (allow) approvePeer(peer); else denyPeer(peer);
    }
    openModal('<h3>Allow “' + esc(peer.name) + '” to connect?</h3>' +
      '<p class="modal-sub">It will be able to control playback here, browse your library and send songs. Only allow it if you just shared your code with it.</p>' +
      '<div class="modal-actions"><button class="btn" id="peerDeny">Don’t allow</button><span class="spacer"></span><button class="btn primary" id="peerAllow">Allow</button></div>',
      function (m) {
        m.querySelector('#peerDeny').addEventListener('click', function () { answer(false); });
        m.querySelector('#peerAllow').addEventListener('click', function () { answer(true); });
        return function () { if (!decided) { decided = true; if (pendingApproval === peer) pendingApproval = null; denyPeer(peer); } };
      });
  }
  function attachChannel(peer, dc) {
    peer.dc = dc;
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = 1 << 20;
    dc.onopen = function () {
      peer.open = true;
      if (peer.pending) {
        if (!peer.pendingAsked) promptPeerApproval(peer);
        refreshConnectUi();
        return;
      }
      peerConnected(peer);
    };
    dc.onclose = function () { dropPeer(peer); };
    dc.onmessage = function (e) { onPeerMessage(peer, e.data); };
  }
  function send(peer, obj) {
    if (peer && peer.dc && peer.dc.readyState === 'open') {
      try { peer.dc.send(JSON.stringify(obj)); } catch (e) { /* channel busy */ }
    }
  }
  function devicePeers() { return peers.filter(function (p) { return p.open && p.kind !== 'guest'; }); }

  /* ---------------- packing codes for QR ---------------- */
  // SDP is squeezed (deflate + base64url) so it fits in a QR code you can scan easily
  async function packCode(obj) { return pack(obj); }
  async function unpackCode(str) { return unpack(str); }
  function joinLink(code) { return location.origin + location.pathname + '#join=' + code; }
  function qrSvg(text, cell) {
    try {
      var q = window.qrcode(0, 'L');
      q.addData(text);
      q.make();
      return q.createSvgTag({ cellSize: cell || 4, margin: 2, scalable: true });
    } catch (e) { return ''; }
  }

  /* ---------------- pairing flows ---------------- */
  // 1) This device shows a code; the other device scans it.
  async function startHosting() {
    var online = navigator.onLine !== false;
    openModal('<h3>Connect a device</h3><p class="modal-sub">Getting a code ready…</p><div class="qr-wait"></div>', null, 'wide');
    var relayOk = false;
    if (online) { try { await relayConnect(); relayOk = true; } catch (e) { relayOk = false; } }
    if (hostPending) { dropPeer(hostPending.peer); hostPending = null; }
    var peer = newPeer('offerer', 'Device', 'device');
    var sdp = await makeOffer(peer);
    hostPending = { peer: peer };
    var code = await packCode({ v: 1, o: sdp, r: relayOk ? relay.id : '', n: deviceName() });
    var link = joinLink(code);
    var svg = qrSvg(link, 3);
    openModal('<h3>Connect a device</h3>' +
      '<p class="modal-sub">On your phone or other computer, <b>scan this code with the camera</b> (or open Tunebox there → Connect → Scan). ' +
      (relayOk ? 'Works on any network.' : 'You’re offline — that’s fine on the same Wi-Fi or hotspot; you’ll scan a code back.') + '</p>' +
      (svg ? '<div class="qr big">' + svg + '</div>' : '<p class="modal-sub">This code is too long for a QR — use Copy link.</p>') +
      '<div class="modal-actions wrap">' +
        '<button class="btn" id="hostCopy">Copy link</button>' +
        (navigator.share ? '<button class="btn" id="hostShare">Share…</button>' : '') +
        '<button class="btn" id="hostScanBack">Scan their reply</button>' +
        '<button class="btn" id="hostPaste">Paste reply</button>' +
        '<span class="spacer"></span><button class="btn" data-close>Close</button>' +
      '</div>',
      function (m) {
        m.querySelector('#hostCopy').addEventListener('click', function () { copyText(link); });
        var sh = m.querySelector('#hostShare');
        if (sh) sh.addEventListener('click', function () { navigator.share({ title: 'Connect to Tunebox', url: link }).catch(function () {}); });
        m.querySelector('#hostScanBack').addEventListener('click', function () { openScanner(); });
        m.querySelector('#hostPaste').addEventListener('click', function () { askText('Paste the reply code', '', 'Connect', handleCode); });
      }, 'wide');
  }
  // 2) This device received a code (scanned, pasted or opened as a link).
  async function handleCode(text) {
    var m = /join=([A-Za-z0-9_-]+)/.exec(text) || /reply=([A-Za-z0-9_-]+)/.exec(text) || /^([zj][A-Za-z0-9_-]{20,})$/.exec(text.trim());
    if (!m) { toast('That isn’t a Tunebox code.'); return; }
    var data;
    try { data = await unpackCode(m[1]); } catch (e) { toast('That code looks broken — try again.'); return; }
    if (data.a) { // a reply to our own offline offer
      if (!hostPending) { toast('Open “Connect a device” again, then scan the reply.'); return; }
      hostPending.peer.name = data.n || 'Device';
      hostPending.peer.pc.setRemoteDescription({ type: 'answer', sdp: data.a }).catch(function () { toast('Couldn’t connect with that reply.'); });
      return;
    }
    if (data.party) { joinParty(data); return; }
    if (!data.o) { toast('That isn’t a Tunebox code.'); return; }
    openModal('<h3>Connecting to ' + esc(data.n || 'device') + '…</h3><p class="modal-sub" id="connectingMsg">One moment.</p>', null);
    // Prefer the relay when it's reachable: no second scan needed.
    if (data.r && navigator.onLine !== false) {
      try {
        var p1 = await relayDial(data.r, data.n, 'device', { autoRemote: true });
        if (p1) { closeConnectModal(); if (hostPending) { dropPeer(hostPending.peer); hostPending = null; } return; }
      } catch (e) { /* fall back to scanning a reply */ }
    }
    // Offline: answer their offer and show a reply code for them to scan.
    var p2 = newPeer('answerer', data.n, 'device');
    p2.autoRemote = true;
    var ans = await acceptOffer(p2, data.o);
    var reply = await packCode({ v: 1, a: ans, n: deviceName() });
    var svg = qrSvg(reply, 3);
    openModal('<h3>Almost there</h3><p class="modal-sub">On <b>' + esc(data.n || 'the other device') + '</b>, tap <b>Scan their reply</b> and point it at this code. (Or copy it and paste it there.)</p>' +
      (svg ? '<div class="qr big">' + svg + '</div>' : '') +
      '<div class="modal-actions"><button class="btn" id="replyCopy">Copy reply code</button><span class="spacer"></span><button class="btn" data-close>Close</button></div>',
      function (mm) { mm.querySelector('#replyCopy').addEventListener('click', function () { copyText(reply); }); }, 'wide');
  }
  function waitOpen(peer, ms) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function check() {
        if (peer.open) { res(true); return; }
        if (Date.now() - t0 > ms || peers.indexOf(peer) < 0) { res(false); return; }
        setTimeout(check, 200);
      })();
    });
  }
  function copyText(s) {
    (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { toast('Copied', 1200); }, function () { prompt('Copy this:', s); });
  }

  /* ---------------- party mode ---------------- */
  function showPartyModal(link) {
    openModal('<h3>🎉 Party mode is on</h3><p class="modal-sub">Friends scan this to add songs to your queue from their phones — no app needed.</p>' +
      '<div class="qr big">' + qrSvg(link, 3) + '</div>' +
      '<div class="modal-actions wrap"><button class="btn" id="partyCopy">Copy link</button><button class="btn" id="partyStop">End party</button><span class="spacer"></span><button class="btn primary" data-close>Done</button></div>',
      function (m) {
        m.querySelector('#partyCopy').addEventListener('click', function () { copyText(link); });
        m.querySelector('#partyStop').addEventListener('click', function () { stopParty(); closeModal(); });
      }, 'wide');
  }
  async function startParty() {
    if (partyOn && partyLink && partyRelay && !partyRelay.dead) { showPartyModal(partyLink); return; }
    try { await partyRelayConnect(); } catch (e) { partyOn = false; partyLink = ''; refreshConnectUi(); toast('Party mode needs internet on this device (so guests can find it).', 3500); return; }
    partyOn = true;
    var code = await packCode({ v: 1, party: 1, r: partyRelay.id, n: deviceName() });
    partyLink = joinLink(code);
    showPartyModal(partyLink);
    refreshConnectUi();
  }
  function stopParty() {
    partyOn = false;
    partyLink = '';
    peers.filter(function (p) { return p.kind === 'guest'; }).forEach(function (p) { send(p, { t: 'bye' }); dropPeer(p); });
    // rotate the party address so an old link can't rejoin a later party
    if (partyRelay) {
      try { partyRelay.dead = true; partyRelay.peer && partyRelay.peer.destroy(); } catch (e) {}
      partyRelay = null;
    }
    toast('Party ended', 1400);
    refreshConnectUi();
  }
  async function joinParty(data) {
    openModal('<h3>Joining ' + esc(data.n || 'the party') + '…</h3><p class="modal-sub" id="connectingMsg">One moment.</p>', null);
    try {
      var p = await relayDial(data.r, data.n, 'guest');
      if (p) closeConnectModal();
      else { closeConnectModal(); toast('Couldn’t reach the party. Is party mode still on?', 3000); }
    } catch (e) { closeConnectModal(); toast('Joining a party needs internet.', 3000); }
  }

  /* ---------------- messages ---------------- */
  var FILE_CHUNK = 64 * 1024;
  var MAX_INCOMING_BYTES = 256 * 1048576; // per song; browsers may struggle above this anyway
  function onPeerMessage(peer, data) {
    if (peer.pending) return; // must be approved before it can do anything
    if (typeof data !== 'string') { receiveChunk(peer, data); return; }
    var msg;
    try { msg = JSON.parse(data); } catch (e) { return; }
    var trusted = peer.kind !== 'guest';
    switch (msg.t) {
      case 'hello':
        peer.name = String(msg.name || peer.name).slice(0, 60);
        peer.songs = typeof msg.songs === 'number' && isFinite(msg.songs) ? msg.songs : peer.songs;
        if (msg.kind === 'guest') peer.kind = 'guest';
        refreshConnectUi();
        break;
      case 'state':
        peer.remoteState = msg.s;
        if (remotePeer === peer && state.view === 'remote') renderRemote();
        break;
      case 'cmd':
        if (!trusted && !(settings.guestControl && ['toggle', 'next'].indexOf(msg.c) >= 0)) return;
        runRemoteCmd(msg);
        break;
      case 'lib':
        var lim = Math.floor(+msg.limit);
        if (!isFinite(lim) || lim <= 0) lim = 60;
        lim = Math.min(lim, trusted ? 200 : 60); // guests can't dump the whole library in one go
        send(peer, { t: 'libres', q: String(msg.q || ''), items: searchForRemote(String(msg.q || ''), lim) });
        break;
      case 'libres':
        if (remotePeer === peer) { peer.libResults = msg.items; renderRemoteLib(); }
        break;
      case 'play':
        if (!trusted) return;
        var tp = state.byId.get(msg.id);
        if (tp) { var all = state.tracks.slice().sort(defaultOrder).map(function (x) { return x.id; }); playIds(all, all.indexOf(tp.id)); }
        break;
      case 'addq':
        var tq = state.byId.get(msg.id);
        if (!tq) return;
        queueInsert([tq.id], !!msg.next && trusted);
        if (!trusted) toast((peer.name || 'A guest') + ' added “' + tq.title + '”', 2600);
        send(peer, { t: 'ok', msg: 'Added “' + tq.title + '” to the queue' });
        break;
      case 'ok':
        toast(msg.msg, 1800);
        break;
      case 'sync':
        if (!trusted || settings.liveSync === false) return;
        syncMuted = true;
        try { applyPayload(msg.p, true); } finally { syncMuted = false; }
        break;
      case 'sync-req':
        if (!trusted || settings.liveSync === false) return;
        pushSync(peer);
        break;
      case 'file-start':
        if (!trusted) return;
        var sz = Number(msg.size);
        if (!isFinite(sz) || sz < 0 || sz > MAX_INCOMING_BYTES) {
          peer.incoming = null;
          send(peer, { t: 'ok', msg: 'That file is too big to send (256 MB max).' });
          return;
        }
        var nm = safeIncomingName(msg.name);
        if (!nm) return;
        peer.incoming = { id: msg.id, name: nm, type: String(msg.type || ''), size: sz, got: 0, parts: [], idx: msg.idx, total: msg.total };
        updateTransfer(peer.name, nm, 0, msg.idx, msg.total, 'in');
        break;
      case 'file-end':
        finishIncoming(peer);
        break;
      case 'bye':
        dropPeer(peer);
        break;
    }
  }
  function runRemoteCmd(msg) {
    switch (msg.c) {
      case 'toggle': toggle(); break;
      case 'next': next(false); break;
      case 'prev': prev(); break;
      case 'seek': if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration, msg.v)); break;
      case 'vol': setVolume(msg.v); break;
      case 'dj': toggleDj(); break;
      case 'shuffle': toggleShuffle(); break;
      case 'fav': toggleFav(); break;
    }
    broadcastStateSoon();
  }
  function searchForRemote(q, limit) {
    var tm = q.toLowerCase().split(/\s+/).filter(Boolean);
    var out = [];
    var list = tm.length ? state.tracks : state.tracks.slice().sort(defaultOrder);
    for (var i = 0; i < list.length && out.length < limit; i++) {
      var t = list[i];
      if (tm.length && !matches(t, tm)) continue;
      out.push({ id: t.id, title: t.title, artist: t.artist, album: t.album, d: Math.round(t.duration || 0) });
    }
    return out;
  }

  /* ---------------- sharing what's playing ---------------- */
  var thumbCache = {}, thumbOrder = [], THUMB_LIMIT = 80;
  function setThumb(key, val) {
    if (thumbCache[key] === undefined) thumbOrder.push(key);
    thumbCache[key] = val;
    while (thumbOrder.length > THUMB_LIMIT) delete thumbCache[thumbOrder.shift()];
  }
  function smallCover(t) {
    if (!t) return Promise.resolve('');
    if (thumbCache[t.albumKey] !== undefined) return Promise.resolve(thumbCache[t.albumKey]);
    return getCover(t).then(function (c) {
      if (!c || !c.url) { setThumb(t.albumKey, ''); return ''; }
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () {
          var cv = document.createElement('canvas');
          cv.width = cv.height = 160;
          cv.getContext('2d').drawImage(img, 0, 0, 160, 160);
          var u = '';
          try { u = cv.toDataURL('image/jpeg', 0.72); } catch (e) { u = ''; }
          setThumb(t.albumKey, u);
          res(u);
        };
        img.onerror = function () { setThumb(t.albumKey, ''); res(''); };
        img.src = c.url;
      });
    });
  }
  function nowState() {
    var t = state.current;
    return {
      t: t ? { id: t.id, title: t.title, artist: t.artist, album: t.album } : null,
      pos: audio.currentTime || 0, dur: audio.duration || (t && t.duration) || 0,
      playing: !audio.paused, vol: muted ? 0 : vol, dj: !!settings.dj, shuffle: state.shuffle,
      fav: !!(t && isFav(t)), name: deviceName(), guestControl: isOn('guestControl'),
      next: state.queue.slice(state.qIndex + 1, state.qIndex + 6).map(function (id) { var x = state.byId.get(id); return x ? { title: x.title, artist: x.artist } : null; }).filter(Boolean)
    };
  }
  function sendState(peer) {
    var s = nowState();
    smallCover(state.current).then(function (cov) { s.cover = cov; send(peer, { t: 'state', s: s }); });
  }
  var broadcastStateSoon = throttle(function () { peers.forEach(function (p) { if (p.open) sendState(p); }); }, 700);
  setInterval(function () { if (peers.some(function (p) { return p.open; })) broadcastStateSoon(); }, 3000);
  ['play', 'pause', 'seeked', 'volumechange'].forEach(function (ev) { decks.forEach(function (d) { d.addEventListener(ev, function () { if (this === audio) broadcastStateSoon(); }); }); });

  /* ---------------- live sync (playlists, favourites, settings) ---------------- */
  function pushSync(peer) {
    if (settings.liveSync === false || syncMuted) return;
    var p = syncPayload(false);
    (peer ? [peer] : devicePeers()).forEach(function (x) { send(x, { t: 'sync', p: p }); });
  }
  var lastSyncSent = '';
  var pushSyncDeb = debounce(function () {
    var j = JSON.stringify(syncPayload(false));
    if (j === lastSyncSent) return;
    lastSyncSent = j;
    pushSync();
  }, 1500);
  function pushSyncSoon() { if (!syncMuted) pushSyncDeb(); }

  /* ---------------- sending songs ---------------- */
  var sendQueue = [], sending = false;
  function sendTracks(peer, list) {
    if (!peer || !peer.open) { toast('Connect a device first.'); return; }
    var skipped = 0;
    list.forEach(function (t) {
      var f = t.file || t;
      if (!f || (f.size && f.size > MAX_INCOMING_BYTES)) { skipped++; return; }
      sendQueue.push({ peer: peer, file: f, name: (t.file ? t.file.name : t.name) });
    });
    if (skipped) toast(plural(skipped, 'song') + ' too big to send (256 MB max).', 4000);
    if (!sendQueue.length) return;
    toast('Sending ' + plural(list.length - skipped, 'song') + ' to ' + peer.name + '…', 2000);
    pumpSend();
  }
  async function pumpSend() {
    if (sending) return;
    sending = true;
    var total = sendQueue.length, idx = 0;
    while (sendQueue.length) {
      var job = sendQueue.shift();
      idx++;
      var dc = job.peer.dc;
      if (!dc || dc.readyState !== 'open') continue;
      var id = randId(6), f = job.file;
      send(job.peer, { t: 'file-start', id: id, name: job.name, type: f.type, size: f.size, idx: idx, total: total + sendQueue.length });
      for (var off = 0; off < f.size; off += FILE_CHUNK) {
        if (dc.readyState !== 'open') break;
        if (dc.bufferedAmount > 4 * (1 << 20)) {
          await new Promise(function (res) { dc.onbufferedamountlow = function () { dc.onbufferedamountlow = null; res(); }; });
        }
        var chunk = await readAB(f.slice(off, Math.min(f.size, off + FILE_CHUNK)));
        try { dc.send(chunk); } catch (e) { await new Promise(function (r) { setTimeout(r, 50); }); off -= FILE_CHUNK; continue; }
        if ((off / FILE_CHUNK) % 32 === 0) updateTransfer(job.peer.name, job.name, off / f.size, idx, total, 'out');
      }
      send(job.peer, { t: 'file-end', id: id });
      updateTransfer(job.peer.name, job.name, 1, idx, total, 'out');
    }
    sending = false;
    toast('Sent ✓', 1500);
  }
  function receiveChunk(peer, buf) {
    var inc = peer.incoming;
    if (!inc) return;
    inc.parts.push(buf);
    inc.got += buf.byteLength;
    if (inc.got > inc.size || inc.got > MAX_INCOMING_BYTES) {
      peer.incoming = null;
      toast('A file was larger than expected and was stopped.', 3000);
      return;
    }
    if (inc.parts.length % 32 === 0) updateTransfer(peer.name, inc.name, inc.got / inc.size, inc.idx, inc.total, 'in');
  }
  var receivedBatch = [], receivedFlush = debounce(function () {
    var batch = receivedBatch;
    receivedBatch = [];
    ingest(batch, 'Received');
    storeFiles(batch);
  }, 800);
  function safeIncomingName(name) {
    name = String(name || '').split(/[\\\/]/).pop() || '';
    name = name.replace(/[\u0000-\u001f<>:"|?*]/g, '_').trim();
    if (!name || name === '.' || name === '..') return '';
    if (name.length > 180) {
      var dot = name.lastIndexOf('.');
      var ext = dot > 0 ? name.slice(dot, dot + 10) : '';
      name = name.slice(0, Math.max(1, 180 - ext.length)) + ext;
    }
    return name;
  }
  function uniqueLibraryPath(dir, name, extra) {
    function taken(p) {
      if (extra && extra[p]) return true;
      if (state.byPath.has(p)) return true;
      for (var i = 0; i < receivedBatch.length; i++) if (receivedBatch[i].path === p) return true;
      return false;
    }
    var path = dir + '/' + name;
    if (!taken(path)) return path;
    var dot = name.lastIndexOf('.');
    var base = dot > 0 ? name.slice(0, dot) : name;
    var ext = dot > 0 ? name.slice(dot) : '';
    for (var n = 2; n < 1000; n++) {
      path = dir + '/' + base + ' (' + n + ')' + ext;
      if (!taken(path)) return path;
    }
    return dir + '/' + base + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + ext;
  }
  function finishIncoming(peer) {
    var inc = peer.incoming;
    peer.incoming = null;
    if (!inc) return;
    if (inc.got < inc.size) { toast('That song didn’t finish arriving — ask them to send it again.', 3000); return; }
    var f;
    try { f = new File(inc.parts, inc.name, { type: inc.type }); } catch (e) { f = new Blob(inc.parts, { type: inc.type }); f.name = inc.name; }
    receivedBatch.push({ file: f, path: uniqueLibraryPath('Received', inc.name) });
    updateTransfer(peer.name, inc.name, 1, inc.idx, inc.total, 'in');
    receivedFlush();
  }
  var transfers = {};
  function updateTransfer(who, name, frac, idx, total, dir) {
    transfers[dir + who] = { who: who, name: name, frac: frac, idx: idx, total: total, dir: dir, at: Date.now() };
    if (state.view === 'connect') renderConnectTransfers();
  }
  function pickAndSend(peer) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.multiple = true;
    inp.accept = 'audio/*,.mp3,.m4a,.flac,.wav,.ogg,.opus,.aac,.lrc';
    inp.onchange = function () { sendTracks(peer, Array.prototype.slice.call(inp.files)); };
    inp.click();
  }

  /* ---------------- QR scanner ---------------- */
  var scanStream = null;
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'js/vendor/jsqr.js';
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  async function openScanner() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      askText('Paste the code or link', '', 'Connect', handleCode);
      return;
    }
    openModal('<h3>Scan a Tunebox code</h3><p class="modal-sub">Point your camera at the QR code on the other device.</p>' +
      '<div class="scan-box"><video id="scanVideo" playsinline muted></video><div class="scan-frame"></div></div>' +
      '<div class="modal-actions"><button class="btn" id="scanPaste">Paste instead</button><span class="spacer"></span><button class="btn" data-close>Cancel</button></div>',
      function (m) {
        m.querySelector('#scanPaste').addEventListener('click', function () { closeModal(); askText('Paste the code or link', '', 'Connect', handleCode); });
        startScan(m.querySelector('#scanVideo'));
        return stopScan;
      }, 'wide');
  }
  async function startScan(video) {
    try {
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch (e) {
      closeModal();
      toast('Camera not available — paste the code instead.', 2600);
      askText('Paste the code or link', '', 'Connect', handleCode);
      return;
    }
    video.srcObject = scanStream;
    await video.play().catch(function () {});
    var detector = null;
    if ('BarcodeDetector' in window) { try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; } }
    if (!detector) { try { await loadJsQR(); } catch (e) { /* no decoder */ } }
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    var busy = false;
    var timer = setInterval(async function () {
      if (!scanStream) { clearInterval(timer); return; }
      if (busy || video.readyState < 2) return;
      busy = true;
      try {
        var text = '';
        if (detector) {
          var codes = await detector.detect(video);
          if (codes.length) text = codes[0].rawValue;
        } else if (window.jsQR) {
          var w = video.videoWidth, h = video.videoHeight, sc = Math.min(1, 640 / Math.max(w, h));
          cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
          ctx.drawImage(video, 0, 0, cv.width, cv.height);
          var img = ctx.getImageData(0, 0, cv.width, cv.height);
          var r = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          if (r) text = r.data;
        }
        if (text) { clearInterval(timer); closeModal(); handleCode(text); }
      } catch (e) { /* keep trying */ }
      busy = false;
    }, 250);
  }
  function stopScan() {
    if (scanStream) { scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; }
  }

  /* ---------------- Connect page ---------------- */
  function refreshConnectUi() {
    var n = peers.filter(function (p) { return p.open; }).length;
    $$('.conn-count').forEach(function (el) { el.textContent = n ? n : ''; });
    document.body.classList.toggle('has-peers', n > 0);
    if (state.view === 'connect') renderConnect();
    if (state.view === 'remote' && (!remotePeer || !remotePeer.open)) setView('connect');
  }
  function renderConnect() {
    var v = $('connectView');
    var open = peers.filter(function (p) { return p.open; });
    v.innerHTML =
      '<div class="conn-actions">' +
        '<button class="conn-big" data-cc="host"><b>Show my code</b><span>Let another device connect to this one</span></button>' +
        '<button class="conn-big" data-cc="scan"><b>Scan a code</b><span>Connect to a device showing a code</span></button>' +
        '<button class="conn-big party' + (partyOn ? ' on' : '') + '" data-cc="party"><b>' + (partyOn ? '🎉 Party is on' : 'Party mode') + '</b><span>' + (partyOn ? 'Show the code again or end it' : 'Friends add songs from their phones') + '</span></button>' +
      '</div>' +
      '<section class="set-card"><div class="set-card-head"><h3>Connected</h3><p>' + (open.length ? plural(open.length, 'device') : 'Nothing connected yet') + ' · this device is “' + esc(deviceName()) + '”</p></div>' +
        open.map(function (p) {
          var guest = p.kind === 'guest', wait = p.pending;
          return '<div class="set-row"><div class="set-text"><div class="set-title">' + esc(p.name) + (guest ? ' <em class="tag">guest</em>' : '') + '</div>' +
            '<div class="set-desc">' + (wait ? 'Waiting for you to allow it' : (p.remoteState && p.remoteState.t ? 'Playing: ' + esc(p.remoteState.t.title) : (p.songs ? plural(p.songs, 'song') : 'Connected'))) + '</div></div>' +
            '<div class="set-ctl conn-btns">' +
              (wait ? sBtn('Allow', 'data-cc="allow" data-p="' + p.id + '"', true) + sBtn('Don’t allow', 'data-cc="deny" data-p="' + p.id + '"') :
                ((guest ? '' : sBtn('Control', 'data-cc="remote" data-p="' + p.id + '"', true) + sBtn('Send songs', 'data-cc="send" data-p="' + p.id + '"')) +
                sBtn('Disconnect', 'data-cc="drop" data-p="' + p.id + '"'))) +
            '</div></div>';
        }).join('') +
      '</section>' +
      '<section class="set-card"><div class="set-card-head"><h3>Transfers</h3></div><div id="connTransfers"></div></section>' +
      '<section class="set-card"><div class="set-card-head"><h3>Options</h3></div>' +
        sRow('This device’s name', esc(deviceName()), sBtn('Rename', 'data-cc="rename"')) +
        sRow('Live sync', 'Keep playlists, favourites and your sound the same on connected devices.', sSwitch('liveSync')) +
        sRow('Party guests can play / skip', 'Otherwise guests can only add songs to the queue.', sSwitch('guestControl')) +
        sRow('How it works', 'Devices connect directly and encrypted. Codes work offline over the same Wi-Fi or a phone hotspot. When online, a free relay (PeerJS) just introduces the devices — your music never goes through it.', '', 'wide') +
      '</section>';
    renderConnectTransfers();
  }
  function renderConnectTransfers() {
    var el = $('connTransfers');
    if (!el) return;
    var list = Object.keys(transfers).map(function (k) { return transfers[k]; }).filter(function (x) { return Date.now() - x.at < 10 * 60000; });
    el.innerHTML = list.length ? list.map(function (x) {
      return '<div class="bar-row"><span>' + (x.dir === 'in' ? '⬇ ' : '⬆ ') + esc(x.name) + '</span><div class="bar"><i style="width:' + Math.round(x.frac * 100) + '%"></i></div><em>' + x.idx + '/' + x.total + '</em></div>';
    }).join('') : '<p class="insp-empty">Songs you send or receive show up here.</p>';
  }
  $('connectView').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cc]');
    if (!b) {
      var tg = e.target.closest('[data-toggle]');
      if (tg) { var k = tg.getAttribute('data-toggle'); settings[k] = !isOn(k); saveSettings(); renderConnect(); if (k === 'liveSync' && settings.liveSync) pushSync(); }
      return;
    }
    var act = b.getAttribute('data-cc'), peer = peers.filter(function (x) { return x.id === b.getAttribute('data-p'); })[0];
    if (act === 'host') startHosting();
    else if (act === 'scan') openScanner();
    else if (act === 'party') startParty();
    else if (act === 'allow' && peer) approvePeer(peer);
    else if (act === 'deny' && peer) { closeConnectModal(); denyPeer(peer); }
    else if (act === 'remote' && peer) { remotePeer = peer; setView('remote'); }
    else if (act === 'send' && peer) openSendDialog(peer);
    else if (act === 'drop' && peer) { send(peer, { t: 'bye' }); dropPeer(peer); }
    else if (act === 'rename') askText('Name this device', deviceName(), 'Save', function (n) { settings.deviceName = n; saveSettings(); renderConnect(); devicePeers().forEach(function (p) { send(p, { t: 'hello', name: n, songs: state.tracks.length }); }); });
  });
  function openSendDialog(peer) {
    var cur = state.current, al = cur ? getAlbums().filter(function (a) { return a.key === cur.albumKey; })[0] : null;
    openModal('<h3>Send songs to ' + esc(peer.name) + '</h3><p class="modal-sub">Songs go straight to the other device and are saved there. Nothing goes through the internet when you’re on the same Wi-Fi or hotspot.</p>' +
      '<div class="opt-grid">' +
        (cur ? '<button class="opt" data-send="song">This song<br><small>' + esc(cur.title) + '</small></button>' : '') +
        (al ? '<button class="opt" data-send="album">This album<br><small>' + plural(al.tracks.length, 'song') + '</small></button>' : '') +
        (state.view === 'playlist' || state.view === 'album' || state.view === 'favorites' ? '<button class="opt" data-send="view">Songs on this page<br><small>' + plural(getList().length, 'song') + '</small></button>' : '') +
        '<button class="opt" data-send="favs">My favourites<br><small>' + plural(state.tracks.filter(isFav).length, 'song') + '</small></button>' +
        '<button class="opt" data-send="pick">Choose files…</button>' +
      '</div><div class="modal-actions"><button class="btn" data-close>Close</button></div>',
      function (m) {
        m.onclick = function (e) {
          var b = e.target.closest('[data-send]');
          if (!b) return;
          var k = b.getAttribute('data-send'), list = [];
          if (k === 'song') list = [cur];
          else if (k === 'album') list = al.tracks;
          else if (k === 'view') list = getList().map(function (id) { return state.byId.get(id); });
          else if (k === 'favs') list = state.tracks.filter(isFav);
          else if (k === 'pick') { closeModal(); pickAndSend(peer); return; }
          closeModal();
          if (list.length) sendTracks(peer, list.filter(Boolean));
        };
      });
  }

  /* ---------------- Remote page (control another device) ---------------- */
  var remoteSearch = '';
  function rcmd(c, v) { send(remotePeer, { t: 'cmd', c: c, v: v }); }
  function renderRemote() {
    var v = $('remoteView'), p = remotePeer;
    if (!p) return;
    var s = p.remoteState || {}, t = s.t, guest = p.kind === 'guest';
    var pct = s.dur ? (s.pos / s.dur) * 100 : 0;
    if (!v.querySelector('.remote-card')) {
      v.innerHTML = '<div class="remote-card glass">' +
          '<div class="remote-art cover" id="rArt"></div>' +
          '<div class="remote-side"><div class="eyebrow" id="rWho"></div><div class="remote-title" id="rTitle"></div><div class="remote-sub" id="rSub"></div>' +
            '<div class="remote-bar"><i id="rBar"></i></div>' +
            '<div class="buttons big" id="rBtns">' +
              '<button class="icon-btn" data-rc="prev">' + '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg></button>' +
              '<button class="play-btn" data-rc="toggle" id="rPlay"></button>' +
              '<button class="icon-btn" data-rc="next"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 18l8.5-6L6 6zm10-12v12h2V6z"/></svg></button>' +
            '</div>' +
            '<div class="remote-extra" id="rExtra"><button class="chip-btn" data-rc="dj">✦ DJ</button><button class="chip-btn" data-rc="shuffle">Shuffle</button><button class="chip-btn" data-rc="fav">♥ Like</button></div>' +
            '<div class="vol-row" id="rVolRow"><span>🔈</span><input type="range" class="range" id="rVol" min="0" max="1" step="0.01"><span>🔊</span></div>' +
          '</div></div>' +
        '<div class="remote-next" id="rNext"></div>' +
        '<section class="set-card remote-lib"><div class="set-card-head"><h3>' + (guest ? 'Add a song to the party' : 'Their library') + '</h3></div>' +
          '<label class="search remote-search"><input id="rSearch" type="search" placeholder="Search ' + esc(p.name) + '’s songs" autocomplete="off"></label>' +
          '<div id="rLib"><p class="insp-empty">Loading…</p></div></section>';
      v.querySelector('#rSearch').value = remoteSearch;
      v.querySelector('#rSearch').addEventListener('input', debounce(function () { remoteSearch = v.querySelector('#rSearch').value; send(remotePeer, { t: 'lib', q: remoteSearch }); }, 250));
      v.querySelector('#rVol').addEventListener('input', function () { rcmd('vol', +this.value); });
      send(p, { t: 'lib', q: remoteSearch });
    }
    var g = guest && !(s.guestControl);
    $('rWho').textContent = (guest ? 'Party at ' : 'Controlling ') + (s.name || p.name);
    $('rTitle').textContent = t ? t.title : 'Nothing playing';
    $('rSub').textContent = t ? t.artist + ' — ' + t.album : '';
    $('rBar').style.width = pct.toFixed(1) + '%';
    $('rPlay').innerHTML = s.playing ? ICON_PAUSE : ICON_PLAY;
    $('rArt').innerHTML = s.cover ? '<img alt="" src="' + s.cover + '">' : '<div class="ph" style="' + placeholderStyle(t ? t.album : 'x') + '">' + ICON_NOTE + '</div>';
    $('rExtra').hidden = guest;
    $('rVolRow').hidden = guest;
    $('rBtns').classList.toggle('dim', g);
    if (!guest && document.activeElement !== $('rVol')) { $('rVol').value = s.vol || 0; $('rVol').style.setProperty('--p', ((s.vol || 0) * 100) + '%'); }
    $$('#rExtra [data-rc="dj"]').forEach(function (b) { b.classList.toggle('on', !!s.dj); });
    $$('#rExtra [data-rc="shuffle"]').forEach(function (b) { b.classList.toggle('on', !!s.shuffle); });
    $$('#rExtra [data-rc="fav"]').forEach(function (b) { b.classList.toggle('on', !!s.fav); });
    $('rNext').innerHTML = s.next && s.next.length ? 'Up next: ' + s.next.map(function (x) { return '<b>' + esc(x.title) + '</b>'; }).join(' · ') : '';
  }
  function renderRemoteLib() {
    var el = $('rLib'), p = remotePeer;
    if (!el || !p) return;
    var items = p.libResults || [], guest = p.kind === 'guest';
    el.innerHTML = items.length ? items.map(function (it) {
      return '<div class="rlib-row"><div class="tt"><div class="t1">' + esc(it.title) + '</div><div class="t2">' + esc(it.artist) + ' · ' + esc(it.album) + '</div></div>' +
        (guest ? '' : '<button class="btn small" data-rplay="' + it.id + '">Play</button>') +
        '<button class="btn small' + (guest ? ' primary' : '') + '" data-rq="' + it.id + '">' + (guest ? '+ Add' : 'Queue') + '</button></div>';
    }).join('') : '<p class="insp-empty">No songs found.</p>';
  }
  $('remoteView').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rc]');
    if (b) { rcmd(b.getAttribute('data-rc')); return; }
    var pl = e.target.closest('[data-rplay]');
    if (pl) { send(remotePeer, { t: 'play', id: +pl.getAttribute('data-rplay') }); return; }
    var q = e.target.closest('[data-rq]');
    if (q) { send(remotePeer, { t: 'addq', id: +q.getAttribute('data-rq') }); q.textContent = '✓'; }
  });

  // incoming #join= links (opened from a message or scanned with the phone camera)
  function receiveJoin() {
    var m = /#join=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (!m) return;
    var code = m[1];
    try { window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    unpack(code).then(function (data) {
      if (!data || typeof data !== 'object' || data.a) { handleCode('join=' + code); return; }
      var party = !!data.party;
      openModal('<h3>' + (party ? 'Join “' + esc(data.n || 'a party') + '”?' : 'Connect to “' + esc(data.n || 'this device') + '”?') + '</h3>' +
        '<p class="modal-sub">' + (party
          ? 'The host will see your name and the songs you add. Your own library stays on this device.'
          : 'This links the two devices so they can share playback, playlists and songs. Only continue if you know who sent the link.') + '</p>' +
        '<div class="modal-actions"><button class="btn" id="joinNo">Cancel</button><span class="spacer"></span><button class="btn primary" id="joinYes">Continue</button></div>',
        function (mm) {
          mm.querySelector('#joinNo').addEventListener('click', closeModal);
          mm.querySelector('#joinYes').addEventListener('click', function () { closeModal(); handleCode('join=' + code); });
        });
    }).catch(function () { toast('That link looks broken — ask them to send it again.', 2800); });
  }


  /* =====================================================================
     Gapless playback, choosing a speaker / casting, lyrics from the internet,
     car mode, and tidying up messy song info.
     ===================================================================== */

  /* ---------------- gapless playback ----------------
     With crossfade off, the next song is loaded on the spare deck a few seconds early
     and started the instant the current one ends — no silence between tracks. */
  var preloaded = null, gaplessTimer = null;
  function peekNextIndex() {
    var i = state.qIndex + 1;
    while (i < state.queue.length && !playableAt(i)) i++;
    return i < state.queue.length ? i : -1;
  }
  function resetGapless() {
    clearTimeout(gaplessTimer);
    gaplessTimer = null;
    preloaded = null;
  }
  function gaplessTick() {
    // iPhones/iPads hand off badly between two audio elements (lock-screen controls get confused), so stay on one deck there.
    if (IS_IOS || !isOn('gapless') || crossfadeSecs() > 0 || fade || seeking || audio.paused || state.repeat === 'one' || (sleep && sleep.mode === 'song')) return;
    var d = audio.duration;
    if (!d || !isFinite(d)) return;
    var left = (d - audio.currentTime) / (audio.playbackRate || 1);
    if (left > 8) { if (preloaded) resetGapless(); return; }
    if (!preloaded) {
      djFill();
      var i = peekNextIndex();
      if (i < 0) return;
      var t = state.byId.get(state.queue[i]), idle = 1 - active;
      preloaded = { deck: idle, id: t.id };
      setDeckSource(idle, t);
      decks[idle].preload = 'auto';
      try { decks[idle].load(); } catch (e) { /* ignore */ }
    }
    if (left < 1.6 && !gaplessTimer) {
      gaplessTimer = setTimeout(function () {
        gaplessTimer = null;
        if (!preloaded || audio.paused) return;
        var i = peekNextIndex();
        if (i < 0 || state.queue[i] !== preloaded.id) { resetGapless(); return; }
        crossfadeTo(i, 0.03);
      }, Math.max(0, (left - 0.03) * 1000));
    }
  }
  decks.forEach(function (d) {
    d.addEventListener('timeupdate', function () { if (this === audio) gaplessTick(); });
    d.addEventListener('seeking', function () { if (this === audio && preloaded) resetGapless(); });
  });

  /* ---------------- speaker picker + cast / AirPlay ---------------- */
  var canSink = !!((window.AudioContext && window.AudioContext.prototype.setSinkId) || (window.HTMLMediaElement && 'setSinkId' in HTMLMediaElement.prototype));
  function applySink(id) {
    id = id || '';
    var p;
    try {
      if (ac && ac.setSinkId) p = ac.setSinkId(id);
      else p = Promise.all(decks.map(function (d) { return d.setSinkId ? d.setSinkId(id) : null; }));
    } catch (e) { return Promise.resolve(false); }
    return Promise.resolve(p).then(function () { return true; }, function () { return false; });
  }
  async function outputDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
    var list = await navigator.mediaDevices.enumerateDevices();
    // Windows lists a "communications" device too — it's the same speakers, so skip it
    return list.filter(function (d) { return d.kind === 'audiooutput' && d.deviceId !== 'communications'; });
  }
  // what kind of device is it? (for the icon)
  var DEV_ICONS = {
    laptop: 'M4 5h16a1 1 0 0 1 1 1v10H3V6a1 1 0 0 1 1-1m1 2v7h14V7zM1 17h22v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2z',
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2m0 3v14h8V5zm4 15.2a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
    headphones: 'M12 3a9 9 0 0 0-9 9v7a2 2 0 0 0 2 2h2v-8H5v-1a7 7 0 0 1 14 0v1h-2v8h2a2 2 0 0 0 2-2v-7a9 9 0 0 0-9-9',
    speaker: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2m5 2.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6m0 5.8a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9m0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5',
    tv: 'M3 4h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1m1 2v10h16V6z',
    desktop: 'M3 3h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1m1 2v10h16V5z'
  };
  function devKind(label) {
    var l = (label || '').toLowerCase();
    if (/airpods|headphone|headset|earbud|buds|earphone|beats|wh-|wf-|bose qc|quietcomfort|sony wh|hands-free|handsfree/.test(l)) return 'headphones';
    if (/hdmi|displayport|tv|television|monitor|display audio|lg |samsung (q|tu|au)/.test(l)) return 'tv';
    if (/jbl|speaker|soundlink|sonos|boom|marshall|flip|charge|soundcore|bluetooth|harman|anker|tribit|homepod/.test(l) && !/macbook|built-in|internal|realtek|laptop/.test(l)) return 'speaker';
    if (/macbook|laptop|notebook/.test(l)) return 'laptop';
    if (/imac|desktop/.test(l)) return 'desktop';
    return IS_PHONE ? 'phone' : 'laptop';
  }
  function devIcon(kind) { return '<svg viewBox="0 0 24 24"><path fill="currentColor" d="' + (DEV_ICONS[kind] || DEV_ICONS.laptop) + '"/></svg>'; }
  function thisDeviceName() { return IS_PHONE ? (IS_IOS ? 'This iPhone' : 'This phone') : /Mac/.test(navigator.userAgent) ? 'This Mac' : 'This computer'; }
  // the pill at the top right of the full-screen player: what's playing the sound right now
  function updateOutputChip() {
    var paint = function (label, kind, other) {
      $$('.out-pill').forEach(function (b) {
        b.querySelector('.out-ic').innerHTML = devIcon(kind);
        b.querySelector('.out-label').textContent = label;
        b.classList.toggle('other', !!other);
      });
    };
    if (settings.sinkId) { paint(settings.sinkLabel || 'Speaker', devKind(settings.sinkLabel), true); return; }
    paint(thisDeviceName(), IS_PHONE ? 'phone' : 'laptop', false);
    // when the computer's own default is headphones or a speaker, show that instead
    if (canSink) outputDevices().then(function (devs) {
      var d = devs.filter(function (x) { return x.deviceId === 'default' && x.label; })[0];
      if (!d || settings.sinkId) return;
      var name = d.label.replace(/^Default\s*-\s*/i, '').replace(/\s*\(.*?\)\s*$/, '');
      var kind = devKind(name);
      if (kind === 'headphones' || kind === 'speaker' || kind === 'tv') paint(name, kind, true);
    }).catch(function () {});
  }
  async function openOutput() {
    if (!canSink) { castNow(); return; }
    var devs = await outputDevices();
    var named = devs.some(function (d) { return d.label; });
    var cur = settings.sinkId || '';
    // the chosen speaker was unplugged: we're back on the default
    if (cur && named && !devs.some(function (d) { return d.deviceId === cur; })) cur = '';
    var rows = named ? devs.map(function (d) {
      var id = d.deviceId === 'default' ? '' : d.deviceId;
      var name = d.deviceId === 'default' ? 'Same as my computer (' + d.label.replace(/^Default\s*-\s*/i, '') + ')' : d.label;
      return '<button class="opt out-opt' + (id === cur ? ' on' : '') + '" data-sink="' + esc(id) + '" data-label="' + esc(d.label.replace(/^Default\s*-\s*/i, '')) + '">' +
        devIcon(d.deviceId === 'default' ? (IS_PHONE ? 'phone' : devKind(d.label.replace(/^Default\s*-\s*/i, ''))) : devKind(d.label)) + '<span>' + esc(name) + '</span>' + (id === cur ? '<em>Playing</em>' : '') + '</button>';
    }).join('') : '';
    openModal('<h3>Play on…</h3>' +
      (named
        ? '<p class="modal-sub">Pick where Tunebox plays. Your other apps keep using your normal sound settings.</p><div class="out-list" id="outList">' + rows + '</div>' +
          '<p class="modal-sub small">Bluetooth speaker or headphones not here? Connect them in your computer’s Bluetooth settings first — they show up here straight away.</p>'
        : '<p class="modal-sub">To list your speakers and headphones by name, Chrome needs you to allow <b>microphone</b> access once. Tunebox never records or listens — it only reads the names, then turns the microphone off right away.</p>' +
          '<div class="modal-actions" style="justify-content:flex-start;margin-top:0"><button class="btn primary" id="outNames">Show my speakers</button></div>') +
      '<div class="set-card-head"><h3>TV, Chromecast or AirPlay</h3></div>' +
      '<div class="modal-actions" style="justify-content:flex-start;margin-top:4px"><button class="btn" id="outCast">How to cast…</button></div>' +
      '<div class="modal-actions"><button class="btn primary" data-close>Done</button></div>',
      function (m) {
        var list = m.querySelector('#outList');
        if (list) list.onclick = function (e) {
          var b = e.target.closest('[data-sink]');
          if (!b) return;
          var id = b.getAttribute('data-sink'), label = b.getAttribute('data-label');
          ensureAudioGraph();
          applySink(id).then(function (ok) {
            if (!ok) { toast('Couldn’t switch to “' + label + '”. Is it still connected?', 3000); return; }
            settings.sinkId = id;
            settings.sinkLabel = id ? label : '';
            saveSettings();
            if ((settings.soundProfile || 'auto') === 'auto') applySoundProfile();
            updateOutputChip();
            toast(id ? 'Playing on ' + label : 'Playing on this device', 1800);
            openOutput();
          });
        };
        var nb = m.querySelector('#outNames');
        if (nb) nb.onclick = function () {
          navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
            st.getTracks().forEach(function (t) { t.stop(); });
            openOutput();
          }, function (err) {
            toast(err && err.name === 'NotFoundError'
              ? 'This computer has no microphone, so Chrome won’t share speaker names. Use your sound settings instead.'
              : 'Permission wasn’t given. You can allow it later from the lock icon next to the address bar.', 4500);
          });
        };
        m.querySelector('#outCast').onclick = castNow;
      }, 'wide');
  }
  // if the chosen speaker disappears (Bluetooth turned off), fall back to this device quietly
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', function () {
      setTimeout(updateOutputChip, 400);
      if (!settings.sinkId) return;
      outputDevices().then(function (devs) {
        if (!devs.some(function (d) { return d.label; })) return;
        if (devs.some(function (d) { return d.deviceId === settings.sinkId; })) { applySink(settings.sinkId); return; }
        toast('“' + settings.sinkLabel + '” disconnected — playing on this device.', 3000);
        applySink('');
        settings.sinkId = '';
        saveSettings();
        updateOutputChip();
      });
    });
  }
  // reconnect to the chosen speaker on start (without Web Audio, set it on the players)
  if (canSink && settings.sinkId) {
    outputDevices().then(function (devs) {
      if (devs.some(function (d) { return d.deviceId === settings.sinkId; }) && !ac) {
        decks.forEach(function (d) { if (d.setSinkId) d.setSinkId(settings.sinkId).catch(function () {}); });
      }
    });
  }
  updateOutputChip();
  function castNow() {
    if (audio.webkitShowPlaybackTargetPicker) { closeModal(); try { audio.webkitShowPlaybackTargetPicker(); return; } catch (e) { /* fall through */ } }
    var help = function () {
      var mac = /Mac/.test(navigator.platform || navigator.userAgent), chrome = /Chrome|Edg/.test(navigator.userAgent);
      openModal('<h3>Cast your music</h3><p class="modal-sub">Your songs are files on this device, so the easiest way is to send this device’s sound:</p><ul class="help-list">' +
        (chrome && !IS_PHONE ? '<li><b>Chromecast / Google TV / Nest:</b> Chrome menu <b>⋮ → Cast…</b>, then <b>Sources → Cast tab</b>, and pick your TV or speaker.</li>' : '') +
        (mac ? '<li><b>AirPlay speakers or Apple TV:</b> click <b>Control Centre → Sound</b> in the menu bar and choose the AirPlay device.</li>' : '') +
        (IS_ANDROID ? '<li><b>Android:</b> pull down Quick Settings → <b>Cast</b> (or Smart View), or connect a Bluetooth speaker.</li>' : '') +
        (IS_IOS ? '<li><b>iPhone:</b> open Control Centre, press and hold the music card, then tap the AirPlay icon.</li>' : '') +
        '<li><b>Bluetooth speakers</b> work like any headphones — connect them in your device settings' + (canSink ? ', then pick them under <b>Play on…</b>' : '') + '.</li></ul>' +
        '<div class="modal-actions"><button class="btn primary" data-close>Got it</button></div>', null, 'wide');
    };
    if (audio.remote && audio.remote.prompt) {
      audio.remote.prompt().catch(help);
      return;
    }
    help();
  }

  /* ---------------- lyrics from the internet (LRCLIB) ---------------- */
  // Only the song's title, artist, album and length are sent — never the music itself.
  var lyricsCache = null;
  function lyricsCacheGet() {
    if (lyricsCache) return Promise.resolve(lyricsCache);
    return idbGet('lyricsCache').then(function (c) { lyricsCache = c || {}; return lyricsCache; }, function () { lyricsCache = {}; return lyricsCache; });
  }
  // saved at most every 2 seconds, but always saved (a steady stream of new lyrics must not keep postponing it)
  var lyricsSaveTimer = null;
  function flushLyricsCache() { clearTimeout(lyricsSaveTimer); lyricsSaveTimer = null; if (lyricsCache) return idbSet('lyricsCache', lyricsCache); }
  function saveLyricsCache() { if (!lyricsSaveTimer) lyricsSaveTimer = setTimeout(flushLyricsCache, 2000); }
  document.addEventListener('visibilitychange', function () { if (document.hidden && lyricsSaveTimer) flushLyricsCache(); });
  window.addEventListener('pagehide', function () { if (lyricsSaveTimer) flushLyricsCache(); });
  function lyricsOnlineAuto() { return settings.lyricsOnline === true; }

  /* ---------------- lyrics saved for offline ----------------
     Lyrics found online are kept on this device, so they (and the word-by-word
     highlighting, which runs on the device) work without internet. This saves them
     ahead of time: for the whole library on request, and for the next songs in the queue. */
  var lyrDl = { running: false, stop: false, done: 0, total: 0, found: 0 };
  function lyricsSavedCount() {
    if (!lyricsCache) return 0;
    var n = 0;
    Object.keys(lyricsCache).forEach(function (k) { if (lyricsCache[k] && lyricsCache[k].txt) n++; });
    return n;
  }
  function needsLyricsLookup(t, cache) {
    if (!t || t.offline || !t.title) return false;
    var hit = cache[trackKey(t)];
    if (hit && hit.txt) return false;
    if (hit && hit.none && Date.now() - hit.at < 30 * 864e5) return false;
    var lrc = state.lrcFiles.get(t.path.replace(/\.[^.\/]+$/, '').toLowerCase());
    return !lrc; // a .lrc file next to the song always wins
  }
  function onMeteredData() {
    var c = navigator.connection;
    return !!(c && (c.saveData || c.type === 'cellular'));
  }
  async function downloadAllLyrics(quiet) {
    if (lyrDl.running) return;
    if (navigator.onLine === false) { if (!quiet) toast('Connect to the internet to download lyrics.', 2600); return; }
    var cache = await lyricsCacheGet();
    var list = state.tracks.filter(function (t) { return needsLyricsLookup(t, cache); });
    if (!list.length) { if (!quiet) toast('Lyrics are already saved for every song we could find ✓', 2400); return; }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); // ask the browser not to clear them
    lyrDl = { running: true, stop: false, done: 0, total: list.length, found: 0, quiet: quiet };
    renderLyrDl();
    for (var i = 0; i < list.length && !lyrDl.stop; i++) {
      if (navigator.onLine === false) break;
      var t = list[i], before = cache[trackKey(t)];
      await fetchOnlineLyrics(t);
      var after = cache[trackKey(t)];
      if (after && after.txt && !(before && before.txt)) lyrDl.found++;
      lyrDl.done++;
      if (lyrDl.done % 5 === 0 || lyrDl.done === lyrDl.total) renderLyrDl();
      // go easy on the free service, and on the phone
      await sleepMs(document.hidden ? 2500 : IS_PHONE ? 1200 : 700);
    }
    var finished = !lyrDl.stop && lyrDl.done === lyrDl.total;
    lyrDl.running = false;
    await flushLyricsCache();
    renderLyrDl();
    if (!quiet || lyrDl.found) toast((finished ? 'Done — ' : 'Stopped — ') + plural(lyrDl.found, 'song') + ' got lyrics saved for offline.', 3000);
    // the song playing now may have just got lyrics
    if (state.current && (!state.lyrics || !state.lyrics.synced)) noLocalLyrics(state.current);
  }
  function renderLyrDl() {
    var el = $('lyrDlRow');
    if (!el) return;
    el.querySelector('.set-desc').textContent = lyrDl.running
      ? 'Downloading… ' + lyrDl.done + ' / ' + lyrDl.total + ' songs checked, ' + plural(lyrDl.found, 'new lyric') + ' saved.'
      : plural(lyricsSavedCount(), 'song') + ' have lyrics saved on this device. They and the highlighting work offline.';
    el.querySelector('.set-ctl').innerHTML = lyrDl.running ? sBtn('Stop', 'data-cmd="lyrics-dl-stop"') : sBtn('Download for my library', 'data-cmd="lyrics-dl"', true);
  }
  // while online, quietly fetch lyrics for the next few songs too, so they're ready offline
  function prefetchQueueLyrics() {
    if (!lyricsOnlineAuto() || navigator.onLine === false || lyrDl.running) return;
    lyricsCacheGet().then(function (cache) {
      var next = state.queue.slice(state.qIndex + 1, state.qIndex + 4).map(function (id) { return state.byId.get(id); })
        .filter(function (t) { return needsLyricsLookup(t, cache); });
      (function step(i) {
        if (i >= next.length) return;
        fetchOnlineLyrics(next[i]).then(function () { setTimeout(function () { step(i + 1); }, 1500); });
      })(0);
    });
  }
  // with online lyrics on, the whole library is filled in slowly in the background (not on mobile data)
  function autoLyricsDownload() {
    if (lyricsOnlineAuto() && !onMeteredData() && state.tracks.length) downloadAllLyrics(true);
  }
  window.addEventListener('online', function () { setTimeout(autoLyricsDownload, 5000); });
  async function fetchOnlineLyrics(t) {
    var cache = await lyricsCacheGet(), key = trackKey(t);
    var hit = cache[key];
    if (hit && hit.txt) return hit.txt;
    if (hit && hit.none && Date.now() - hit.at < 7 * 864e5) return '';
    if (navigator.onLine === false) return '';
    var artist = artistOf(t), base = 'https://lrclib.net/api/';
    var q = 'artist_name=' + encodeURIComponent(artist) + '&track_name=' + encodeURIComponent(t.title);
    var j = null;
    try {
      var url = base + 'get?' + q + (t.album && t.album !== 'Unknown Album' ? '&album_name=' + encodeURIComponent(t.album) : '') + (t.duration ? '&duration=' + Math.round(t.duration) : '');
      var r = await fetch(url);
      if (r.ok) j = await r.json();
      if (!j || (!j.syncedLyrics && !j.plainLyrics)) {
        var rs = await fetch(base + 'search?' + q);
        var list = rs.ok ? await rs.json() : [];
        list = (list || []).filter(function (x) { return x.syncedLyrics || x.plainLyrics; });
        if (t.duration) list.sort(function (a, b) { return Math.abs((a.duration || 0) - t.duration) - Math.abs((b.duration || 0) - t.duration); });
        j = list.filter(function (x) { return !t.duration || !x.duration || Math.abs(x.duration - t.duration) < 8; })[0] || null;
      }
    } catch (e) { return ''; }
    var txt = j ? (j.syncedLyrics || j.plainLyrics || '') : '';
    cache[key] = txt ? { txt: txt, at: Date.now() } : { none: 1, at: Date.now() };
    saveLyricsCache();
    return txt;
  }
  function onlineLyricsFor(t, manual) {
    if (manual) { $$('[data-lyr="online"]').forEach(function (b) { b.textContent = 'Looking…'; b.disabled = true; }); }
    return fetchOnlineLyrics(t).then(function (txt) {
      if (state.current !== t || (state.lyrics && state.lyrics.synced && !state.lyrics.online)) return;
      var got = txt ? parseLyrics(txt) : null;
      // only replace lyrics the song already has with better (timed) ones
      if (!got || (state.lyrics && !got.synced)) { if (manual) { toast(txt ? 'Only untimed lyrics found online.' : 'No lyrics found online for this song.', 2200); renderLyrics(); } return; }
      state.lyrics = got;
      state.lyrics.online = true;
      renderLyrics();
    });
  }
  // called by loadLyrics when the song has no lyrics of its own
  function noLocalLyrics(t) {
    lyricsCacheGet().then(function (c) {
      var hit = c[trackKey(t)];
      if (hit && hit.txt) { onlineLyricsFor(t); return; }
      if (lyricsOnlineAuto()) onlineLyricsFor(t);
    });
  }
  $('npvAskNo').addEventListener('click', function () { askedLyricsThisVisit = true; $('npvAsk').hidden = true; });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lyr]');
    if (!b || !state.current) return;
    var act = b.getAttribute('data-lyr');
    if (act === 'online') onlineLyricsFor(state.current, true);
    else if (act === 'always') { settings.lyricsOnline = true; saveSettings(); $('npvAsk').hidden = true; onlineLyricsFor(state.current, true); setTimeout(autoLyricsDownload, 8000); }
  });

  /* ---------------- car mode ---------------- */
  var car = null, wakeLock = null;
  function keepAwake(on) {
    if (on && navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {});
    } else if (!on && wakeLock) { try { wakeLock.release(); } catch (e) { /* ignore */ } wakeLock = null; }
  }
  document.addEventListener('visibilitychange', function () { if (car && !document.hidden) keepAwake(true); });
  function openCar() {
    if (car) return;
    car = document.createElement('div');
    car.className = 'car-mode';
    car.innerHTML =
      '<div class="car-top"><button class="car-x" data-car="close" aria-label="Close car mode">✕</button><span class="car-clock" id="carClock"></span><button class="car-chip" data-car="dj">✦ DJ</button></div>' +
      '<div class="car-main"><div class="car-art cover" id="carArt"></div>' +
        '<div class="car-text"><div class="car-title" id="carTitle"></div><div class="car-sub" id="carSub"></div>' +
        '<div class="car-lyric" id="carLyric"></div><div class="car-bar"><i id="carBar"></i></div></div></div>' +
      '<div class="car-btns"><button data-car="prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg></button>' +
        '<button class="car-play" data-car="toggle" id="carPlay" aria-label="Play or pause"></button>' +
        '<button data-car="next" aria-label="Next"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 18l8.5-6L6 6zm10-12v12h2V6z"/></svg></button></div>' +
      '<div class="car-hint">Swipe left or right to skip · tap the cover to play or pause</div>';
    document.body.appendChild(car);
    document.body.classList.add('car-on');
    car.addEventListener('click', function (e) {
      var b = e.target.closest('[data-car]');
      if (e.target.closest('#carArt')) { toggle(); updateCar(); return; }
      if (!b) return;
      var a = b.getAttribute('data-car');
      if (a === 'close') closeCar();
      else if (a === 'prev') prev();
      else if (a === 'next') next(false);
      else if (a === 'toggle') toggle();
      else if (a === 'dj') toggleDj();
      setTimeout(updateCar, 50);
    });
    var sx = 0, sy = 0;
    car.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    car.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) next(false); else prev(); setTimeout(updateCar, 50); }
    });
    keepAwake(true);
    car.__iv = setInterval(updateCar, 400);
    updateCar();
  }
  function closeCar() {
    if (!car) return;
    clearInterval(car.__iv);
    car.remove();
    document.body.classList.remove('car-on');
    car = null;
    keepAwake(false);
  }
  var carKey = '';
  function updateCar() {
    if (!car) return;
    var t = state.current;
    $('carTitle').textContent = t ? t.title : 'Nothing playing';
    $('carSub').textContent = t ? artistOf(t) : 'Tap play to start';
    $('carPlay').innerHTML = audio.paused ? ICON_PLAY : ICON_PAUSE;
    var d = audio.duration || (t && t.duration) || 0;
    $('carBar').style.width = (d ? audio.currentTime / d * 100 : 0).toFixed(1) + '%';
    var d2 = new Date();
    $('carClock').textContent = d2.getHours() + ':' + ('0' + d2.getMinutes()).slice(-2);
    car.querySelector('[data-car="dj"]').classList.toggle('on', !!settings.dj);
    var L = state.lyrics, line = '';
    if (L && L.synced) { var i = currentLineIndex(audio.currentTime + 0.12); if (i >= 0 && audio.currentTime < L.lines[i].end + 0.5) line = L.lines[i].text; }
    $('carLyric').textContent = line;
    var k = t ? t.albumKey + t.id : '';
    if (k !== carKey) { carKey = k; if (t) paintCover($('carArt'), t, t.album); else $('carArt').innerHTML = ''; }
  }

  /* ---------------- tidy up song info ---------------- */
  var JUNK_RE = /\s*[\(\[](?:official\s*(?:music\s*)?(?:video|audio|lyric(?:s)?\s*video|visuali[sz]er)|lyric(?:s)?(?:\s*video)?|audio|video|hd|hq|4k|explicit|clean|\d{2,3}\s*kbps|free\s*download|visuali[sz]er)[\)\]]/gi;
  function tidyText(s) {
    if (!s) return s;
    var o = s.replace(JUNK_RE, '')
      .replace(/\b(?:www\.)?[a-z0-9-]+\.(?:com|net|org|info|io|co|ng|gh|me|cc|top|xyz)\b/gi, '')
      .replace(/\s*[-–]\s*copy(?:\s*\(\d+\))?$/i, '')
      .replace(/\s*\(\d\)$/, '')
      .replace(/\s*\b\d{2,3}\s*kbps\b/gi, '')
      .replace(/_/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s\-–|]+|[\s\-–|]+$/g, '')
      .trim();
    return o || s;
  }
  function tidyPlan() {
    var plan = [];
    state.tracks.forEach(function (t) {
      if (t.offline) return;
      var ch = {};
      var title = tidyText(t.title);
      var m = /^(\d{1,2})[\s.\-_]+(?=\D)(.+)$/.exec(title);
      if (m && (!t.track || t.track === +m[1])) { title = m[2].trim(); if (!t.track) ch.track = +m[1]; }
      // "Artist - Title" stuffed into the title tag
      if (title.indexOf(' - ') > 0 && (t.artist === 'Unknown Artist' || title.toLowerCase().indexOf(t.artist.toLowerCase() + ' - ') === 0)) {
        var a2 = title.slice(0, title.indexOf(' - ')).trim();
        if (t.artist === 'Unknown Artist') ch.artist = a2;
        title = title.slice(title.indexOf(' - ') + 3).trim();
      }
      if (title !== t.title) ch.title = title;
      var artist = tidyText(ch.artist || t.artist);
      if (artist !== t.artist) ch.artist = artist;
      var album = tidyText(t.album);
      if (album !== t.album) ch.album = album;
      if (Object.keys(ch).length) plan.push({ t: t, ch: ch });
    });
    // albums split over several folders: same album name and the same artist → one album
    var groups = new Map();
    state.tracks.forEach(function (t) {
      if (t.albumArtist || t.album === 'Unknown Album') return;
      var k = t.album.toLowerCase();
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
    });
    groups.forEach(function (list) {
      var keys = new Set(list.map(function (t) { return t.albumKey; }));
      var artists = new Set(list.map(function (t) { return artistOf(t).toLowerCase(); }));
      if (keys.size < 2 || artists.size !== 1) return;
      list.forEach(function (t) {
        var p = plan.filter(function (x) { return x.t === t; })[0];
        if (!p) { p = { t: t, ch: {} }; plan.push(p); }
        p.ch.albumArtist = artistOf(t);
        p.merge = true;
      });
    });
    return plan;
  }
  var tidyBackup = null;
  function openTidy() {
    var plan = tidyPlan();
    if (!plan.length) { toast('Your song info already looks tidy ✓', 2000); return; }
    var merges = plan.filter(function (p) { return p.merge; }).length;
    var show = plan.filter(function (p) { return p.ch.title || p.ch.artist || p.ch.album; }).slice(0, 40);
    openModal('<h3>Tidy up song info</h3><p class="modal-sub">' + plural(plan.length, 'song') + ' can be cleaned up' + (merges ? ', including ' + plural(merges, 'song') + ' from albums split across folders' : '') +
      '. Changes are saved in Tunebox — your files aren’t touched, and you can undo.</p>' +
      '<div class="tidy-list">' + show.map(function (p) {
        var f = p.ch.title ? 'title' : p.ch.artist ? 'artist' : 'album';
        return '<div class="tidy-row"><s>' + esc(p.t[f]) + '</s><b>' + esc(p.ch[f]) + '</b></div>';
      }).join('') + (plan.length > show.length ? '<div class="tidy-row more">…and ' + (plan.length - show.length) + ' more</div>' : '') + '</div>' +
      '<div class="modal-actions"><button class="btn" data-close>Cancel</button><button class="btn primary" id="tidyGo">Tidy ' + plural(plan.length, 'song') + '</button></div>',
      function (m) {
        m.querySelector('#tidyGo').addEventListener('click', function () {
          tidyBackup = {};
          plan.forEach(function (p) {
            tidyBackup[p.t.path] = { e: edits[p.t.path] ? JSON.parse(JSON.stringify(edits[p.t.path])) : null, o: { title: p.t.title, artist: p.t.artist, album: p.t.album, albumArtist: p.t.albumArtist, track: p.t.track } };
            var e = edits[p.t.path] || (edits[p.t.path] = {});
            Object.keys(p.ch).forEach(function (k) { e[k] = p.ch[k]; });
            applyEdit(p.t);
          });
          idbSet('edits', edits);
          closeModal();
          invalidate();
          renderAll();
          updateNowPlaying();
          toast('Tidied ' + plural(plan.length, 'song') + '. Undo it in Settings → Library.', 3500);
        });
      }, 'wide');
  }
  function undoTidy() {
    if (!tidyBackup) return;
    Object.keys(tidyBackup).forEach(function (path) {
      var b = tidyBackup[path], t = state.byPath.get(path);
      if (b.e) edits[path] = b.e; else delete edits[path];
      if (t) { Object.keys(b.o).forEach(function (k) { t[k] = b.o[k]; }); computeAlbumKey(t); }
    });
    idbSet('edits', edits);
    tidyBackup = null;
    toast('Tidy-up undone', 1600);
    invalidate();
    renderAll();
  }


  /* =====================================================================
     Radio: live stations from the free radio-browser.info directory.
     Shows the song that's playing when the station shares it, and keeps a
     "Heard on radio" list of songs you liked.
     ===================================================================== */
  var RADIO_API = ['https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info'];
  var RADIO_GENRES = [
    ['foryou', 'For you'], ['top', 'Top'], ['afrobeats', 'Afrobeats'], ['hip hop', 'Hip-hop'], ['drill', 'Drill'],
    ['rnb', 'R&B'], ['amapiano', 'Amapiano'], ['dancehall', 'Dancehall'], ['gospel', 'Gospel'], ['highlife', 'Highlife'],
    ['pop', 'Pop'], ['lofi', 'Lo-fi'], ['chillout', 'Chill'], ['jazz', 'Jazz'], ['news', 'News']
  ];

  function radioApi(path) {
    var i = 0;
    function tryNext() {
      if (i >= RADIO_API.length) return Promise.reject(new Error('offline'));
      var base = RADIO_API[i++], ctl = window.AbortController ? new AbortController() : null;
      var t = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
      return fetch(base + path, ctl ? { signal: ctl.signal } : {}).then(function (r) {
        clearTimeout(t);
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).catch(function () { clearTimeout(t); return tryNext(); });
    }
    return tryNext();
  }
  var canHls = !!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl');
  function playableStations(list) {
    var seen = {};
    return (list || []).filter(function (s) {
      var u = s.url_resolved || s.url || '';
      if (!/^https:/i.test(u) && location.protocol === 'https:') return false; // http streams are blocked on https pages
      if (s.hls && !canHls) return false;
      var key = (s.name || '').trim().toLowerCase();
      if (!key || seen[key]) return false;
      seen[key] = 1;
      return true;
    }).map(function (s) {
      return {
        id: s.stationuuid, name: (s.name || '').trim(), url: s.url_resolved || s.url,
        logo: /^https:/i.test(s.favicon || '') ? s.favicon : '', cc: s.countrycode || '', country: s.country || '',
        tags: (s.tags || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 3),
        codec: s.codec || '', br: s.bitrate || 0
      };
    });
  }
  function myCountry() {
    var m = /-([A-Z]{2})$/.exec(navigator.language || '');
    return m ? m[1] : '';
  }
  function loadStations(genre, q) {
    radio.loading = true;
    radio.genre = genre;
    renderRadio();
    var path;
    var base = '&order=clickcount&reverse=true&limit=80&hidebroken=true';
    if (q) path = '/json/stations/search?name=' + encodeURIComponent(q) + base;
    else if (genre === 'top') path = '/json/stations/topclick/80?hidebroken=true';
    else if (genre === 'foryou') path = myCountry() ? '/json/stations/search?countrycode=' + myCountry() + base : '/json/stations/topclick/80?hidebroken=true';
    else path = '/json/stations/search?tag=' + encodeURIComponent(genre) + base;
    var want = q + '|' + genre;
    radio.want = want;
    return radioApi(path).then(function (list) {
      if (radio.want !== want) return;
      radio.results = playableStations(list);
      if (!radio.results.length && genre === 'foryou' && !q) return loadStations('top');
    }).catch(function () {
      if (radio.want === want) radio.results = null;
    }).then(function () {
      if (radio.want !== want) return;
      radio.loading = false;
      renderRadio();
    });
  }
  function savedStations() { return lsGet('tunebox.stations', []); }
  function isSavedStation(s) { return !!s && savedStations().some(function (x) { return x.id === s.id; }); }
  function toggleSaveStation(s) {
    var list = savedStations();
    if (list.some(function (x) { return x.id === s.id; })) list = list.filter(function (x) { return x.id !== s.id; });
    else list.unshift(s);
    lsSet('tunebox.stations', list.slice(0, 100));
    toast(isSavedStation(s) ? 'Saved “' + s.name + '”' : 'Removed “' + s.name + '”', 1500);
    renderRadio();
    paintRadio();
  }

  /* ---------------- playing a station ---------------- */
  // Stations that allow it go through the sound engine (EQ, effects, visualizer);
  // the rest play on their own player, which works with any station.
  function radioEls() {
    if (!radio.plain) {
      radio.plain = new Audio();
      radio.plain.preload = 'none';
      radio.fx = new Audio();
      radio.fx.preload = 'none';
      radio.fx.crossOrigin = 'anonymous';
      [radio.plain, radio.fx].forEach(function (el) {
        el.addEventListener('playing', function () { if (el === radio.el) { radio.stalledAt = 0; setPlayingClass(); paintRadio(); } });
        el.addEventListener('pause', function () { if (el === radio.el) setPlayingClass(); });
        el.addEventListener('waiting', function () { if (el === radio.el) { radio.stalledAt = Date.now(); paintRadio(); } });
        el.addEventListener('error', function () { if (el === radio.el) radioError(el); });
      });
    }
  }
  function connectFx() {
    ensureAudioGraph();
    if (!ac || radio.fxNode) return !!radio.fxNode;
    try {
      radio.fxNode = ac.createMediaElementSource(radio.fx);
      radio.fxNode.connect(preampNode);
      return true;
    } catch (e) { return false; }
  }
  function playStation(s, list) {
    if (!s) return;
    if (list) { radio.list = list; radio.idx = list.indexOf(s); }
    radioEls();
    // stop local music
    if (!audio.paused) { cancelFade(); audio.pause(); }
    radio.on = true;
    radio.station = s;
    radio.song = null;
    radio.triedPlain = false;
    document.body.classList.add('radio-on');
    $$('.radio-live').forEach(function (x) { x.textContent = '● LIVE'; });
    var useFx = connectFx() && settings.webAudio !== false;
    startStream(useFx ? radio.fx : radio.plain);
    fetch(RADIO_API[0] + '/json/url/' + s.id).catch(function () {}); // counts the play for the directory, as its rules ask
    lsSet('tunebox.lastStation', s);
    watchNowPlaying(s);
    paintRadio();
    renderRadio();
  }
  function startStream(el) {
    [radio.plain, radio.fx].forEach(function (x) { if (x !== el) { x.pause(); x.removeAttribute('src'); try { x.load(); } catch (e) { /* ignore */ } } });
    radio.el = el;
    radioSyncVolume();
    // a fresh link each time, so it starts at "live" rather than an old buffer
    var u = radio.station.url;
    el.src = u + (u.indexOf('?') >= 0 ? '&' : '?') + '_t=' + Date.now().toString(36);
    if (ac && ac.state === 'suspended') ac.resume();
    var p = el.play();
    if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') toast('Tap play to start the radio.'); });
  }
  function radioError(el) {
    if (el === radio.fx && !radio.triedPlain) {
      radio.triedPlain = true; // this station doesn't allow effects: play it plainly
      startStream(radio.plain);
      return;
    }
    toast('“' + (radio.station ? radio.station.name : 'This station') + '” isn’t available right now. Try another one.', 3000);
    radio.el.pause();
    setPlayingClass();
    paintRadio();
  }
  function radioPlay() {
    if (!radio.station) return;
    if (!radio.el || !radio.el.getAttribute('src')) { playStation(radio.station); return; }
    // after a pause, jump back to live instead of playing an old buffer
    startStream(radio.el);
  }
  function radioPause() { if (radio.el) radio.el.pause(); setPlayingClass(); }
  function radioToggle() { if (radio.el && !radio.el.paused) radioPause(); else radioPlay(); }
  function radioStep(d) {
    var l = radio.list && radio.list.length ? radio.list : savedStations();
    if (!l.length) return;
    var i = l.findIndex ? l.findIndex(function (x) { return radio.station && x.id === radio.station.id; }) : -1;
    var n = l[(i + d + l.length) % l.length];
    playStation(n, l);
  }
  function stopRadio() {
    if (!radio.on) return;
    radio.on = false;
    if (radio.el) { radio.el.pause(); radio.el.removeAttribute('src'); try { radio.el.load(); } catch (e) { /* ignore */ } }
    stopNowPlaying();
    document.body.classList.remove('radio-on');
    $$('.radio-live').forEach(function (x) { x.textContent = ''; });
    updateNowPlaying();
    setPlayingClass();
    renderRadio();
  }
  function radioSyncVolume() {
    if (!radio.plain) return;
    var f = typeof sleepFactor === 'number' ? sleepFactor : 1;
    radio.plain.volume = Math.max(0, Math.min(1, vol * f));
    radio.plain.muted = muted;
    radio.fx.volume = 1;
  }
  function radioPlaying() { return radio.on && radio.el && !radio.el.paused; }
  // reconnect a station that stalled (weak signal, hotspot hiccup)
  setInterval(function () {
    if (radio.on && radio.stalledAt && Date.now() - radio.stalledAt > 12000 && navigator.onLine !== false) {
      radio.stalledAt = 0;
      startStream(radio.el);
    }
  }, 3000);
  window.addEventListener('online', function () { if (radio.on && radio.el && radio.stalledAt) startStream(radio.el); });

  /* ---------------- what's playing on the station ---------------- */
  function cleanStreamTitle(s) {
    s = (s || '').replace(/\s+/g, ' ').trim();
    if (!s || s.length < 3) return null;
    var st = radio.station ? radio.station.name.toLowerCase() : '';
    if (s.toLowerCase() === st || /^(advert|commercial|jingle|ad break|station id|unknown|live)/i.test(s) || /^\d+$/.test(s)) return null;
    var i = s.indexOf(' - ');
    var out = i > 0 ? { artist: s.slice(0, i).trim(), title: s.slice(i + 3).trim() } : { artist: '', title: s };
    return tidySong(out);
  }
  // stations send all sorts of filler ("Online - Live", "2 - …"): keep only real song names
  var FILLER = /^(live|online|on ?air|now playing|unknown|untitled|n\/?a|-+|radio|stream|music|non ?stop|24\/7|offline)$/i;
  function tidySong(o) {
    if (!o) return null;
    var a = (o.artist || '').trim(), t = (o.title || '').trim();
    if (/^\d+$/.test(a) || FILLER.test(a)) a = '';
    if (!t || FILLER.test(t) || (radio.station && t.toLowerCase() === radio.station.name.toLowerCase())) return null;
    if (!a && t.length < 4) return null;
    return { artist: a, title: t, art: o.art };
  }
  function setSong(song) {
    var key = song ? song.artist + '|' + song.title : '';
    var had = radio.song ? radio.song.artist + '|' + radio.song.title : '';
    if (key === had && (!song || !song.art || (radio.song && radio.song.art === song.art))) return;
    radio.song = song;
    paintRadio();
  }
  function stopNowPlaying() {
    var m = radio.meta;
    radio.meta = null;
    if (!m) return;
    if (m.es) m.es.close();
    if (m.timer) clearInterval(m.timer);
    if (m.ctl) try { m.ctl.abort(); } catch (e) { /* ignore */ }
  }
  function watchNowPlaying(s) {
    stopNowPlaying();
    var m = radio.meta = { s: s };
    var u = s.url, z = /zeno\.fm\/(?:radio\/)?([a-z0-9]+)/i.exec(u), az = /^(https:\/\/[^/]+)\/listen\/([^/]+)\//i.exec(u);
    if (z && window.EventSource) {
      // Zeno.fm (used by many African stations) announces each song as it starts
      m.es = new EventSource('https://api.zeno.fm/mounts/metadata/subscribe/' + z[1]);
      m.es.onmessage = function (e) {
        if (radio.meta !== m) return;
        try { var d = JSON.parse(e.data); if (d.streamTitle !== undefined) setSong(cleanStreamTitle(d.streamTitle)); } catch (err) { /* ignore */ }
      };
      return;
    }
    if (az) {
      // AzuraCast stations have a now-playing page with the song and its cover
      var poll = function () {
        fetch(az[1] + '/api/nowplaying/' + az[2]).then(function (r) { return r.json(); }).then(function (d) {
          if (radio.meta !== m) return;
          var sg = d && d.now_playing && d.now_playing.song;
          if (!sg) return;
          var c = sg.title ? tidySong({ artist: sg.artist, title: sg.title }) : cleanStreamTitle(sg.text);
          if (c && sg.art && /^https:/.test(sg.art) && !/default|generic/i.test(sg.art)) c.art = sg.art;
          setSong(c);
        }).catch(function () { if (radio.meta === m) { clearInterval(m.timer); icyWatch(m); } });
      };
      poll();
      m.timer = setInterval(poll, 15000);
      return;
    }
    icyWatch(m);
  }
  // Many stations put the song title inside the stream itself ("ICY" metadata). Read just
  // enough of the stream to get it (about 16 KB), every 20 seconds.
  function icyWatch(m) {
    if (!window.fetch || !window.ReadableStream) return;
    function stops() { if (m.timer) { clearInterval(m.timer); m.timer = null; } }
    var once = function () {
      if (radio.meta !== m || !radioPlaying()) return;
      if (m.ctl) { try { m.ctl.abort(); } catch (e) { /* ignore */ } } // never leave a stalled read running
      var ctl = window.AbortController ? new AbortController() : null;
      m.ctl = ctl;
      var done = false;
      var watchdog = null;
      function finish(stopWatching) {
        if (done) return;
        done = true;
        clearTimeout(watchdog);
        if (m.ctl === ctl) m.ctl = null;
        if (stopWatching) stops();
      }
      // Give up on this attempt after 15 s so slow stations can't pile up connections.
      watchdog = setTimeout(function () {
        finish(false);
        if (ctl) { try { ctl.abort(); } catch (e) { /* ignore */ } }
      }, 15000);
      fetch(m.s.url, { headers: { 'Icy-MetaData': '1' }, signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (done) return;
        var mi = parseInt(r.headers.get('icy-metaint'), 10);
        if (!mi || !r.body) { finish(true); if (ctl) { try { ctl.abort(); } catch (e) { /* ignore */ } } return; } // this station doesn't share song names
        var reader = r.body.getReader(), got = 0, buf = [];
        function pump() {
          return reader.read().then(function (x) {
            if (done) return;
            if (x.done) { finish(false); return; }
            buf.push(x.value);
            got += x.value.length;
            if (got < mi + 1) return pump();
            var all = new Uint8Array(got), o = 0;
            buf.forEach(function (b) { all.set(b, o); o += b.length; });
            var len = all[mi] * 16;
            if (got < mi + 1 + len) return pump();
            finish(false);
            if (ctl) { try { ctl.abort(); } catch (e) { /* ignore */ } }
            var text = new TextDecoder('utf-8').decode(all.subarray(mi + 1, mi + 1 + len));
            var t = /StreamTitle='(.*?)';/.exec(text);
            if (t && radio.meta === m) setSong(cleanStreamTitle(t[1]));
          });
        }
        return pump();
      }).catch(function () {
        if (done) return;
        finish(false);
        m.fails = (m.fails || 0) + 1;
        if (m.fails >= 3) stops(); // the station refuses metadata — stop asking
      });
    };
    setTimeout(once, 2500);
    m.timer = setInterval(once, 20000);
  }

  /* ---------------- showing the station in the player ---------------- */
  // the station's initials, with its logo on top when it loads
  function stationLogo(s, big) {
    return '<div class="ph radio-ph"' + (big ? ' style="font-size:44px"' : '') + '>' + esc(initials(s ? s.name : 'Radio')) + '</div>' +
      (s && s.logo ? '<img class="st-img" alt="" src="' + esc(s.logo) + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '');
  }
  function paintRadio() {
    if (!radio.on || !radio.station) return;
    var s = radio.station, g = radio.song;
    var waiting = radio.el && radio.stalledAt && !radio.el.paused;
    var title = g ? g.title : s.name;
    var sub = g ? (g.artist ? g.artist + ' · ' : '') + s.name : (waiting ? 'Connecting…' : 'Live radio' + (s.country ? ' · ' + s.country : ''));
    $('npTitle').textContent = $('stTitle').textContent = $('npvTitle').textContent = title;
    $('npSub').textContent = $('stSub').textContent = $('npvSub').textContent = sub;
    $('stFormat').textContent = 'LIVE' + (s.codec ? ' · ' + s.codec + (s.br ? ' ' + s.br + 'k' : '') : '');
    document.title = title + ' · ' + s.name;
    var art = g && g.art ? '<img alt="" src="' + esc(g.art) + '" referrerpolicy="no-referrer">' : stationLogo(s, true);
    [$('npArt'), $('stArt'), $('npvArt')].forEach(function (el) { el.setAttribute('data-k', 'radio'); if (el.__html !== art) { el.innerHTML = art; el.__html = art; } });
    $$('[data-cmd="fav"]').forEach(function (b) { b.classList.toggle('on', !!(g && isHeard(g))); });
    $('npStage').classList.remove('has-lyrics', 'lyrics-synced-on');
    if ($('npvAsk')) $('npvAsk').hidden = true;
    $('queueList').innerHTML = '<div class="insp-label">On the radio</div>' + (radio.list || []).slice(0, 12).map(function (x, i) {
      return '<button class="qrow' + (x.id === s.id ? ' playing' : '') + '" data-radio-i="' + i + '"><span class="q-n">' + (x.id === s.id ? '●' : '') + '</span><div class="tt"><div class="t1">' + esc(x.name) + '</div><div class="t2">' + esc(x.country || '') + '</div></div></button>';
    }).join('');
    $('npvNext').textContent = g ? 'On ' + s.name : '';
    if ('mediaSession' in navigator && window.MediaMetadata) {
      var artwork = (g && g.art) ? [{ src: g.art, sizes: '512x512' }] : s.logo ? [{ src: s.logo, sizes: '256x256' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }];
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: title, artist: g ? (g.artist || s.name) : 'Live radio', album: s.name, artwork: artwork }); } catch (e) { /* ignore */ }
      try { navigator.mediaSession.setPositionState && navigator.mediaSession.setPositionState(); } catch (e) { /* live: no position */ }
    }
    if (state.view === 'radio') renderOnAir();
    syncWidget(true);
  }
  $('queueList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-radio-i]');
    if (!b || !radio.on) return;
    e.stopPropagation();
    playStation(radio.list[+b.getAttribute('data-radio-i')]);
  }, true);

  /* ---------------- Heard on radio ---------------- */
  function heardList() { return lsGet('tunebox.heard', []); }
  function isHeard(g) { return heardList().some(function (x) { return x.t === g.title && x.a === g.artist; }); }
  function likeRadioSong() {
    var g = radio.song;
    if (!g) { toast('This station doesn’t share song names — try saving the station instead.', 2600); return; }
    var l = heardList();
    if (isHeard(g)) {
      l = l.filter(function (x) { return !(x.t === g.title && x.a === g.artist); });
      toast('Removed from Heard on radio', 1400);
    } else {
      l.unshift({ t: g.title, a: g.artist, s: radio.station.name, at: Date.now(), art: g.art || '' });
      toast('Saved to Heard on radio ♥', 1600);
    }
    lsSet('tunebox.heard', l.slice(0, 500));
    paintRadio();
    if (state.view === 'radio') renderRadio();
  }
  function findLinks(q) {
    var e = encodeURIComponent(q);
    return '<a class="chip-link" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + e + '">YouTube</a>' +
      '<a class="chip-link" target="_blank" rel="noopener" href="https://open.spotify.com/search/' + e + '">Spotify</a>' +
      '<a class="chip-link" target="_blank" rel="noopener" href="https://music.apple.com/search?term=' + e + '">Apple Music</a>' +
      '<a class="chip-link" target="_blank" rel="noopener" href="https://audiomack.com/search?q=' + e + '">Audiomack</a>';
  }
  function inLibrary(h) {
    var tl = h.t.toLowerCase(), al = (h.a || '').toLowerCase().split(/[,&;]| x | ft\.? | feat\.? /)[0].trim();
    return state.tracks.filter(function (t) { return !t.offline && t.title.toLowerCase() === tl && (!al || t.artist.toLowerCase().indexOf(al) >= 0); })[0];
  }

  /* ---------------- Radio page ---------------- */
  function renderOnAir() {
    var box = $('radioOnAir');
    if (!box) return;
    if (!radio.on || !radio.station) { box.innerHTML = ''; box.hidden = true; return; }
    var s = radio.station, g = radio.song, playing = radioPlaying();
    box.hidden = false;
    box.innerHTML = '<div class="onair-art cover">' + (g && g.art ? '<img alt="" src="' + esc(g.art) + '" referrerpolicy="no-referrer">' : stationLogo(s, true)) + '</div>' +
      '<div class="onair-text"><div class="onair-live"><i></i>LIVE · ' + esc(s.name) + '</div>' +
        '<div class="onair-title">' + esc(g ? g.title : s.name) + '</div>' +
        '<div class="onair-sub">' + esc(g ? (g.artist || '') : (s.country || 'Live radio') + (s.tags.length ? ' · ' + s.tags.join(', ') : '')) + '</div>' +
        '<div class="onair-btns">' +
          '<button class="icon-btn" data-rad="prev" title="Previous station"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg></button>' +
          '<button class="play-btn" data-rad="toggle">' + (playing ? ICON_PAUSE : ICON_PLAY) + '</button>' +
          '<button class="icon-btn" data-rad="next" title="Next station"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 18l8.5-6L6 6zm10-12v12h2V6z"/></svg></button>' +
          '<button class="chip-btn' + (g && isHeard(g) ? ' on' : '') + '" data-rad="like"' + (g ? '' : ' disabled title="This station doesn’t share song names"') + '>♥ Like song</button>' +
          '<button class="chip-btn' + (isSavedStation(s) ? ' on' : '') + '" data-rad="save">' + (isSavedStation(s) ? '★ Saved' : '☆ Save station') + '</button>' +
          '<button class="chip-btn" data-rad="stop">Stop</button>' +
        '</div></div>';
  }
  function stationCards(list, tag) {
    return list.map(function (s, i) {
      var on = radio.on && radio.station && radio.station.id === s.id;
      return '<button class="st-card' + (on ? ' on' : '') + '" data-st="' + tag + ':' + i + '">' +
        '<span class="st-logo cover">' + stationLogo(s) + '</span>' +
        '<span class="st-text"><b>' + esc(s.name) + '</b><small>' + esc([s.country, s.tags.slice(0, 2).join(', ')].filter(Boolean).join(' · ')) + '</small></span>' +
        (on ? '<span class="st-eq"><i></i><i></i><i></i></span>' : '') + '</button>';
    }).join('');
  }
  function renderRadio() {
    var v = $('radioView');
    if (!v || state.view !== 'radio') return;
    if (!v.querySelector('#radioOnAir')) {
      v.innerHTML = '<section class="onair glass" id="radioOnAir" hidden></section>' +
        '<label class="search radio-search"><input id="radioSearch" type="search" placeholder="Search stations — e.g. Joy FM, Capital XTRA, afrobeats" autocomplete="off"></label>' +
        '<div class="radio-genres" id="radioGenres"></div>' +
        '<div id="radioSaved"></div>' +
        '<section class="radio-sec"><div class="radio-sec-head"><h3 id="radioListTitle"></h3></div><div class="st-grid" id="radioList"></div></section>' +
        '<section class="radio-sec" id="radioHeard"></section>';
      $('radioSearch').value = radio.q;
      $('radioSearch').addEventListener('input', debounce(function () {
        radio.q = $('radioSearch').value.trim();
        loadStations(radio.genre, radio.q);
      }, 400));
    }
    renderOnAir();
    $('radioGenres').innerHTML = RADIO_GENRES.map(function (g) {
      return '<button class="chip-btn' + (!radio.q && radio.genre === g[0] ? ' on' : '') + '" data-genre="' + esc(g[0]) + '">' + g[1] + '</button>';
    }).join('');
    var saved = savedStations();
    $('radioSaved').innerHTML = saved.length ? '<section class="radio-sec"><div class="radio-sec-head"><h3>Your stations</h3></div><div class="st-grid">' + stationCards(saved, 'saved') + '</div></section>' : '';
    var gname = (RADIO_GENRES.filter(function (g) { return g[0] === radio.genre; })[0] || ['', 'Stations'])[1];
    $('radioListTitle').textContent = radio.q ? 'Results for “' + radio.q + '”' : gname === 'For you' ? (myCountry() ? 'Popular near you' : 'Popular stations') : gname + ' stations';
    var list = $('radioList');
    if (navigator.onLine === false) list.innerHTML = '<p class="insp-empty">Radio needs an internet connection. Your own music still plays offline.</p>';
    else if (radio.loading) list.innerHTML = '<p class="insp-empty">Finding stations…</p>';
    else if (radio.results === null) list.innerHTML = '<p class="insp-empty">Couldn’t reach the radio directory. Check your connection and try again.</p>';
    else if (!radio.results.length) list.innerHTML = '<p class="insp-empty">No stations found.</p>';
    else list.innerHTML = stationCards(radio.results, 'res');
    var heard = heardList();
    $('radioHeard').innerHTML = '<div class="radio-sec-head"><h3>Heard on radio</h3>' + (heard.length ? '<span>' + plural(heard.length, 'song') + '</span>' : '') + '</div>' +
      (heard.length ? heard.slice(0, 60).map(function (h, i) {
        var mine = inLibrary(h), q = (h.a ? h.a + ' ' : '') + h.t;
        return '<div class="heard-row"><div class="tt"><div class="t1">' + esc(h.t) + '</div><div class="t2">' + esc((h.a ? h.a + ' · ' : '') + 'on ' + h.s + ' · ' + new Date(h.at).toLocaleDateString()) + '</div>' +
          '<div class="heard-links">' + (mine ? '<button class="chip-link mine" data-heard-play="' + mine.id + '">▶ In your library</button>' : '') + findLinks(q) + '</div></div>' +
          '<button class="icon-btn small" data-heard-rm="' + i + '" title="Remove">✕</button></div>';
      }).join('') : '<p class="insp-empty">Tap ♥ while a station plays a song you like — it’s saved here so you can find it later.</p>');
  }
  $('radioView').addEventListener('click', function (e) {
    var g = e.target.closest('[data-genre]');
    if (g) { radio.q = ''; $('radioSearch').value = ''; loadStations(g.getAttribute('data-genre')); return; }
    var c = e.target.closest('[data-st]');
    if (c) {
      var p = c.getAttribute('data-st').split(':'), l = p[0] === 'saved' ? savedStations() : radio.results;
      playStation(l[+p[1]], l);
      return;
    }
    var r = e.target.closest('[data-rad]');
    if (r) {
      var a = r.getAttribute('data-rad');
      if (a === 'toggle') radioToggle();
      else if (a === 'prev') radioStep(-1);
      else if (a === 'next') radioStep(1);
      else if (a === 'like') likeRadioSong();
      else if (a === 'save') toggleSaveStation(radio.station);
      else if (a === 'stop') stopRadio();
      setTimeout(renderOnAir, 80);
      return;
    }
    var hp = e.target.closest('[data-heard-play]');
    if (hp) { var t = state.byId.get(+hp.getAttribute('data-heard-play')); if (t) { stopRadio(); playIds([t.id], 0); } return; }
    var hr = e.target.closest('[data-heard-rm]');
    if (hr) { var l2 = heardList(); l2.splice(+hr.getAttribute('data-heard-rm'), 1); lsSet('tunebox.heard', l2); renderRadio(); paintRadio(); }
  });
  function openRadio() {
    if (!radio.results.length && !radio.loading) loadStations(radio.genre);
    else renderRadio();
  }


  /* =====================================================================
     Progress bar styles: Waveform (the song's loud and quiet parts, like
     Audiomack/SoundCloud) and Wave (a line that ripples with the music).
     ===================================================================== */
  function seekStyle() { return settings.seekStyle || 'waveform'; }
  var seekCanvases = [];
  (function setupSeekCanvases() {
    $$('.seek-range').forEach(function (r) {
      if (r.classList.contains('mobile-seek')) return; // the phone's thin line under the mini player stays simple
      var wrap = document.createElement('span');
      wrap.className = 'seek-wrap';
      r.parentNode.insertBefore(wrap, r);
      var c = document.createElement('canvas');
      c.className = 'seek-cv';
      wrap.appendChild(c);
      wrap.appendChild(r);
      c.__range = r;
      seekCanvases.push(c);
    });
  })();
  function applySeekStyle() {
    var s = seekStyle();
    document.body.classList.toggle('seek-fancy', s !== 'classic');
    document.body.classList.toggle('seek-waveform', s === 'waveform');
    document.body.classList.toggle('seek-wave', s === 'wave');
    if (s === 'waveform' && state.current) ensurePeaks(state.current, 400);
    seekLoop(true);
  }

  /* ---------------- the song's shape ---------------- */
  var WF_N = 200;
  var peaksMem = new Map();
  function decodeWf(str) {
    try {
      var b = atob(str), a = new Float32Array(b.length);
      for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i) / 255;
      return a;
    } catch (e) { return null; }
  }
  function placeholderPeaks(t) {
    // a soft, made-up shape (the same for the same song) shown until the real one is ready
    var h = 0, s = t ? t.path : 'x';
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    var a = new Float32Array(WF_N), p1 = (h & 255) / 40, p2 = ((h >> 8) & 255) / 40;
    for (var j = 0; j < WF_N; j++) {
      var x = j / WF_N;
      a[j] = 0.32 + 0.1 * Math.sin(x * 23 + p1) + 0.07 * Math.sin(x * 61 + p2) + 0.05 * Math.sin(x * 7);
    }
    return a;
  }
  function peaksFor(t) {
    if (!t) return null;
    if (peaksMem.has(t.path)) return peaksMem.get(t.path);
    if (t.wf) { var a = decodeWf(t.wf); if (a) { peaksMem.set(t.path, a); return a; } }
    return null;
  }
  var wfBusy = false, wfMorph = { path: '', at: 0 };
  function ensurePeaks(t, delay) {
    if (!t || t.offline || peaksFor(t) || seekStyle() !== 'waveform') return;
    setTimeout(function () {
      if (state.current !== t || wfBusy || peaksFor(t)) return;
      computePeaks(t);
    }, delay);
  }
  async function computePeaks(t) {
    if (!OAC || !t.file || t.file.size > 60e6) return; // very long mixes keep the soft shape
    wfBusy = true;
    try {
      var buf = await readAB(t.file, t.file.size), ctx;
      try { ctx = new OAC(1, 1, 8000); } catch (e) { ctx = new OAC(1, 1, 22050); }
      var ab = await decodeAB(ctx, buf);
      buf = null;
      var d0 = ab.getChannelData(0), d1 = ab.numberOfChannels > 1 ? ab.getChannelData(1) : null;
      var n = d0.length, per = Math.max(1, Math.floor(n / WF_N)), out = new Float32Array(WF_N);
      for (var i = 0; i < WF_N; i++) {
        var pk = 0, sq = 0, s0 = i * per, e0 = Math.min(n, s0 + per);
        for (var k = s0; k < e0; k += 2) {
          var v = d1 ? (Math.abs(d0[k]) + Math.abs(d1[k])) / 2 : Math.abs(d0[k]);
          if (v > pk) pk = v;
          sq += v * v;
        }
        out[i] = 0.55 * pk + 0.45 * Math.sqrt(sq / Math.max(1, (e0 - s0) / 2)) * 1.6;
        if (i % 25 === 24) await sleepMs(0);
      }
      // scale so the loudest parts reach the top, and quiet parts stay visible
      var sorted = Array.prototype.slice.call(out).sort(function (a, b) { return a - b; });
      var top = sorted[Math.floor(WF_N * 0.97)] || 1, str = '';
      for (var j = 0; j < WF_N; j++) {
        var q = Math.min(1, Math.pow(out[j] / top, 0.85));
        out[j] = Math.max(0.04, q);
        str += String.fromCharCode(Math.round(out[j] * 255));
      }
      t.wf = btoa(str);
      peaksMem.set(t.path, out);
      markMetaDirty(t);
      wfMorph = { path: t.path, at: performance.now() };
      seekLoop(true);
    } catch (e) { /* can't decode this file: keep the soft shape */ }
    wfBusy = false;
  }

  /* ---------------- drawing ---------------- */
  var wave = { amp: 0, phase: 0, level: 0.5 }, levelBuf = null;
  function musicLevel() {
    if (!analyser || audio.paused) return 0.5;
    if (!levelBuf) levelBuf = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(levelBuf);
    var s = 0;
    for (var i = 1; i < 24; i++) s += levelBuf[i];
    return Math.min(1, s / (23 * 200));
  }
  function seekProgress(c) {
    var r = c.__range;
    if (seeking && document.activeElement === r) return r.value / 1000;
    var d = audio.duration || (state.current && state.current.duration) || 0;
    return d ? Math.min(1, audio.currentTime / d) : 0;
  }
  function cssColor(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  var seekColors = null, seekColorsAt = 0;
  function colors() {
    var now = performance.now();
    if (!seekColors || now - seekColorsAt > 1500) {
      seekColors = { tint: 'rgb(' + cssColor('--tint') + ')', tint2: 'rgb(' + cssColor('--tint2') + ')', dim: cssColor('--border-strong') || 'rgba(128,128,128,0.35)', text: cssColor('--text') || '#fff' };
      seekColorsAt = now;
    }
    return seekColors;
  }
  function roundBar(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
  }
  function drawWaveform(ctx, w, h, p, dpr, col) {
    var t = state.current, real = peaksFor(t), soft = placeholderPeaks(t), mix = 1;
    if (real && wfMorph.path === (t && t.path)) mix = Math.min(1, (performance.now() - wfMorph.at) / 600);
    var bw = 3 * dpr, gap = 2 * dpr, n = Math.max(8, Math.floor((w + gap) / (bw + gap)));
    var base = Math.round(h * 0.7), up = base - 1 * dpr, down = h - base - 1 * dpr;
    var off = (w - (n * (bw + gap) - gap)) / 2;
    function shape(fill, alpha) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var k = Math.min(WF_N - 1, Math.floor(i / n * WF_N));
        var v = real ? soft[k] * (1 - mix) + real[k] * mix : soft[k] * 0.9;
        var hh = Math.max(2 * dpr, v * up), x = off + i * (bw + gap);
        roundBar(ctx, x, base - hh, bw, hh, bw / 2);
        roundBar(ctx, x, base + dpr, bw, Math.max(dpr, v * down * 0.9), bw / 2); // soft reflection below
      }
      ctx.fill();
    }
    var g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, col.tint);
    g.addColorStop(1, col.tint2);
    shape(col.dim, real ? 1 : 0.8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, p * w, h);
    ctx.clip();
    shape(g, 1);
    ctx.restore();
    // fade the reflection a little
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    var fg = ctx.createLinearGradient(0, base, 0, h);
    fg.addColorStop(0, 'rgba(0,0,0,0.45)');
    fg.addColorStop(1, 'rgba(0,0,0,0.95)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, base + dpr, w, h - base);
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawWave(ctx, w, h, p, dpr, col) {
    var mid = h / 2, px = p * w, lw = 3 * dpr, len = 22 * dpr;
    ctx.lineCap = 'round';
    ctx.lineWidth = lw;
    // the part still to come: a calm straight line
    ctx.strokeStyle = col.dim;
    ctx.beginPath();
    ctx.moveTo(Math.min(w - lw, px + 6 * dpr), mid);
    ctx.lineTo(w - lw / 2, mid);
    ctx.stroke();
    // the part already played: a wave that ripples with the music
    var g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, col.tint);
    g.addColorStop(1, col.tint2);
    ctx.strokeStyle = g;
    ctx.beginPath();
    var started = false;
    for (var x = lw / 2; x <= px; x += 2 * dpr) {
      var taper = Math.min(1, x / (10 * dpr), (px - x) / (14 * dpr) + 0.15);
      var y = mid + Math.sin(x / len * Math.PI * 2 + wave.phase) * wave.amp * h * Math.max(0, taper);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    if (started) ctx.stroke();
    // the handle: a small upright bar
    ctx.fillStyle = col.text;
    ctx.beginPath();
    roundBar(ctx, Math.max(0, px - 2 * dpr), mid - h * 0.36, 4 * dpr, h * 0.72, 2 * dpr);
    ctx.fill();
  }
  function drawSeeks() {
    var style = seekStyle();
    if (style === 'classic' || radio.on) return false;
    var col = colors(), any = false;
    for (var i = 0; i < seekCanvases.length; i++) {
      var c = seekCanvases[i];
      if (!c.offsetParent) continue;
      any = true;
      var dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
      if (!w || !h) continue;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      var ctx = c.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      var p = seekProgress(c);
      if (style === 'waveform') drawWaveform(ctx, w, h, p, dpr, col);
      else drawWave(ctx, w, h, p, dpr, col);
    }
    return any;
  }
  var seekRaf = 0, seekLast = 0;
  function seekLoop(force) {
    if (seekRaf) return;
    seekRaf = requestAnimationFrame(function step(now) {
      seekRaf = 0;
      if (document.hidden) return;
      var style = seekStyle(), playing = !audio.paused && !radio.on;
      if (style === 'wave') {
        var target = playing && !settings.reduceMotion ? 0.1 + 0.16 * wave.level : 0;
        wave.level += (musicLevel() - wave.level) * 0.15;
        wave.amp += (target - wave.amp) * 0.12;
        if (playing && !settings.reduceMotion) wave.phase -= 0.12;
      }
      var morphing = performance.now() - wfMorph.at < 700;
      // ~30 frames a second while moving, and only when a bar is on screen
      if (now - seekLast >= 32 || force) { seekLast = now; force = false; if (!drawSeeks()) return; }
      if (playing || morphing || seeking || (style === 'wave' && wave.amp > 0.002)) seekRaf = requestAnimationFrame(step);
    });
  }
  ['play', 'pause', 'seeked', 'loadedmetadata'].forEach(function (ev) { decks.forEach(function (d) { d.addEventListener(ev, function () { if (this === audio) seekLoop(true); }); }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) seekLoop(true); });
  window.addEventListener('resize', function () { seekLoop(true); });
  $$('.seek-range').forEach(function (r) { r.addEventListener('input', function () { seekLoop(true); }); });


  /* =====================================================================
     Guided tour — hands-on. It spotlights one thing at a time; on "try it"
     steps you really tap the control and the tour moves on when you do, and
     the things you can customise can be changed right in the tour card.
     Offered once per device; any time again from Settings → Help.
     ===================================================================== */
  function visibleEl(sels) {
    for (var i = 0; i < sels.length; i++) {
      var list = document.querySelectorAll(sels[i]);
      for (var j = 0; j < list.length; j++) {
        var el = list[j], r = el.getBoundingClientRect();
        if (el.offsetParent !== null && r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden') return el;
      }
    }
    return null;
  }
  var TAP = IS_PHONE || (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'Tap' : 'Click';
  function hasSongs() { return state.tracks.some(function (t) { return !t.offline; }); }
  function playingNow() { return !!state.current && !audio.paused; }
  function browseOpen() { return !!document.querySelector('#modal .browse-list') && !$('modalBack').hidden; }

  // little controls shown inside the tour card; they change the setting straight away
  function tSeg(key, opts, cur) {
    return '<div class="seg tour-seg">' + opts.map(function (o) {
      return '<button data-tset="' + key + '" data-val="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' class="on"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function tSwatches() {
    var cur = settings.accent || 'art';
    return '<div class="swatches tour-sw"><button data-tset="accent" data-val="art" class="sw-art' + (cur === 'art' ? ' on' : '') + '" title="From the album art"></button>' +
      Object.keys(ACCENTS).map(function (k) {
        var a = ACCENTS[k];
        return '<button data-tset="accent" data-val="' + k + '"' + (cur === k ? ' class="on"' : '') + ' title="' + k + '" style="background:linear-gradient(135deg,rgb(' + a[0].join(',') + '),rgb(' + a[1].join(',') + '))"></button>';
      }).join('') + '</div>';
  }
  function applyTourSetting(key, val) {
    if (key === 'crossfade') { settings.crossfade = +val; saveSettings(); }
    else if (key === 'soundProfile') { setSoundProfile(val); if (tour) $('tour').querySelector('p').textContent = typeof tour.step.text === 'function' ? tour.step.text() : tour.step.text; }
    else if (key === 'lyricsOnline') { settings.lyricsOnline = val === 'on'; applySetting('lyricsOnline', settings.lyricsOnline); }
    else {
      if (key !== 'theme') settings[key] = val;
      applySetting(key, val);
    }
    if (state.view === 'settings') renderSettings();
  }

  var TOURS = {
    app: [
      { title: 'Welcome to Tunebox 👋', text: function () { return 'Tunebox plays the music saved on your ' + (IS_PHONE ? 'phone' : 'computer') + ' — no account, no uploads, and it works offline. Let’s look around: on some steps you’ll try things yourself.'; } },
      { el: ['#btnEmptyOpen', '.sidebar [data-cmd="open-folder"]'], when: function () { return !hasSongs(); }, try: true, wait: hasSongs, next: 'Skip for now',
        title: 'Add your music', text: TAP + ' the highlighted button and pick the songs where they are stored' + (IS_IOS ? ' in the Files app' : PICK_SONGS_ONLY ? ' — open Music or Download and select several at once' : '') + '. Nothing is uploaded. I’ll wait — the tour carries on when your songs appear.' },
      { el: ['#search', '#search2'], title: 'Search', text: 'Type a song, artist or album to find it straight away.' },
      { el: ['.sidebar nav', '.tabbar'], title: IS_PHONE ? 'Get around' : 'Your library', text: IS_PHONE ? 'Songs, Browse (albums, artists, playlists, EQ, Connect devices and more), the DJ, your liked songs and Radio.' : 'Songs, albums, artists, favourites, playlists and your listening stats.' },
      { el: ['#songList .row'], when: hasSongs, try: true, wait: playingNow, next: 'Skip',
        title: 'Try it: play a song', text: (IS_PHONE ? 'Tap this song' : 'Double-click this song') + ' to play it. ' + (IS_PHONE ? 'Tap ⋯' : 'Right-click it, or click ⋯,') + ' for more: play next, add to a playlist, start the DJ from it, or fix its name.' },
      { el: ['#inspector .play-btn', '#minibar .play-btn'], when: playingNow, try: true, wait: function () { return audio.paused; }, next: 'Skip',
        title: 'Try it: pause', text: TAP + ' pause. Next and previous are right beside it.' + (IS_PHONE ? '' : ' (Shortcut: Space.)') },
      { el: ['#inspector .seek-wrap', '#minibar .seek-wrap'], when: function () { return !!state.current; }, title: 'The song’s shape',
        text: 'The bar shows the loud and quiet parts of the song — ' + TAP.toLowerCase() + ' or drag anywhere on it to jump. Pick the style you like:',
        controls: function () { return tSeg('seekStyle', [['waveform', 'Waveform'], ['wave', 'Wave'], ['classic', 'Classic']], seekStyle()); } },
      { el: ['#stArt', '#npOpen'], when: function () { return !!state.current; }, try: true, wait: function () { return state.stage; }, next: 'Skip',
        title: 'Try it: the big player', text: TAP + ' here to open the full-screen player.' },
      { el: ['#npStage .out-pill'], when: function () { return state.stage; }, title: 'Where it’s playing', text: 'Shows the speaker or headphones playing the sound. ' + TAP + ' it any time to switch speakers' + (IS_PHONE ? ' or see how to cast' : '') + '.' },
      { el: ['#npStage .car-round'], when: function () { return state.stage; }, title: 'Car mode', text: 'Huge buttons for driving: swipe to skip, tap the cover to pause.' },
      { el: ['#npStage [data-cmd="np-lyrics"]'], when: function () { return state.stage; }, title: 'Lyrics',
        text: 'Lyrics show with each word lighting up as it’s sung. Most songs don’t include timed lyrics — Tunebox can find them online (only the song’s name is sent) and keep them for offline.',
        controls: function () { return tSeg('lyricsOnline', [['on', 'Find lyrics online'], ['off', 'No thanks']], settings.lyricsOnline ? 'on' : (settings.lyricsOnline === false ? 'off' : '')); } },
      { el: ['#npStage .npv-close'], when: function () { return state.stage; }, try: true, wait: function () { return !state.stage; }, next: 'Skip',
        title: 'Try it: close it', text: TAP + ' here to close the big player (or press Esc). The music keeps playing.', after: function () { if (state.stage) showStage(false); } },
      { el: ['.sidebar .dj-nav', '.tabbar .tab-dj'], title: 'Tunebox DJ ✦', text: 'An endless mix chosen from your own library. It learns from what you play and skip — no internet needed. When songs change, how long should they blend?',
        controls: function () { var x = typeof settings.crossfade === 'number' ? settings.crossfade : 0; return tSeg('crossfade', [[0, 'No fade'], [4, '4 s'], [8, '8 s'], [12, '12 s']], x); } },
      { el: ['.sidebar [data-cmd="eq"]', '#inspector [data-cmd="eq"]'], title: 'Equalizer & vibes', text: '10-band equalizer, bass boost, and vibes like Slowed + Reverb or Nightcore.' },
      { el: ['.sidebar [data-view="radio"]', '.tabbar [data-view="radio"]'], title: 'Radio', text: 'Free live stations from around the world. ♥ a song you hear and it’s saved to “Heard on radio” so you can find it later.' },
      { el: ['.sidebar [data-view="connect"]'], title: 'Connect your devices', text: 'Use your phone as a remote, send songs between devices, or let friends add songs at a party — even over a phone hotspot.' },
      // phones: everything that doesn't fit in the tabs lives in Browse — open it and look inside
      { el: ['.tabbar [data-cmd="browse"]'], when: function () { return IS_PHONE; }, try: true, wait: browseOpen, next: 'Skip',
        title: 'Try it: open Browse', text: 'Browse holds everything that doesn’t fit in the tabs at the bottom. Tap it.' },
      { el: ['#modal .browse-list [data-view="playlists"]'], when: browseOpen, title: 'Your library', text: 'Albums, artists, playlists, favourites, Up Next and your listening stats are at the top of Browse.' },
      { el: ['#modal .browse-list [data-cmd="eq"]'], when: browseOpen, title: 'Equalizer & vibes', text: '10-band equalizer, bass boost, and vibes like Slowed + Reverb or Nightcore.' },
      { el: ['#modal .browse-list [data-cmd="sleep"]'], when: browseOpen, title: 'Sleep timer', text: 'Music fades out and stops after the time you choose — or at the end of the song.' },
      { el: ['#modal .browse-list [data-cmd="rescan"]', '#modal .browse-list [data-cmd="open-folder"]'], when: browseOpen, title: 'Add & update your music', text: PICK_SONGS_ONLY ? 'Pick more songs after you copy some to your phone — only new ones are added.' : 'Add another music folder, or check for new songs after you copy some to your phone.' },
      { el: ['#modal .browse-list [data-cmd="car"]'], when: browseOpen, title: 'Car mode', text: 'Huge buttons for driving: swipe to skip, tap the cover to pause.' },
      { el: ['#modal .browse-list [data-cmd="output"]'], when: browseOpen, title: 'Play on… / Cast', text: 'How to play on a speaker or TV.' },
      { el: ['#modal .browse-list [data-view="connect"]'], when: browseOpen, title: 'Connect devices', text: 'Use your phone as a remote for your PC, send songs between devices, or let friends add songs at a party.' },
      { el: ['#modal .browse-list [data-cmd="tour"]'], when: browseOpen, title: 'Help & tour', text: 'Come back here any time to take this tour again.', after: function () { if (browseOpen()) closeModal(); } },
      { el: ['.sidebar [data-cmd="eq"]', '#inspector [data-cmd="eq"]'], when: function () { return !IS_IOS; }, title: 'Rich sound 🔊',
        text: function () { return 'Tunebox makes your speakers sound fuller — deeper bass, clearer voices, wider sound. ' + soundProfileDesc() + ' Try one while music plays:'; },
        controls: function () { var cur = settings.soundProfile || 'auto'; return '<div class="vibe-chips">' + [['auto', 'Auto'], ['rich', 'Rich'], ['laptop', 'Laptop'], ['phone', 'Phone'], ['headphones', 'Headphones'], ['bass', 'Bass'], ['vocal', 'Vocal'], ['off', 'Off']].map(function (o) { return '<button data-tset="soundProfile" data-val="' + o[0] + '"' + (o[0] === cur ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>'; } },
      { title: 'Make it yours 🎨', text: 'Light or dark?', controls: function () { return tSeg('theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], settings.theme || 'auto'); } },
      { title: 'Pick a colour', text: 'The rainbow one takes its colours from each song’s album art.', controls: tSwatches },
      { el: ['.sidebar [data-view="settings"]', '.top-settings'], title: 'Everything else is in Settings', text: 'All of this — and much more — can be changed any time in Settings. You can take this tour again from Settings → Help.' },
      { title: 'You’re all set 🎶', text: function () { return (hasSongs() ? 'Enjoy your music!' : 'Start by adding your music.') + (IS_TAURI ? ' Your music stays on this device.' : ' Tip: install Tunebox from your browser menu so it opens like a normal app.'); } }
    ],
    player: [
      { title: 'The full-screen player', text: 'Here’s what everything does on the big player.', before: function () { if (state.current || radio.on) showStage(true); } },
      { el: ['#npStage .npv-close'], title: 'Close', text: TAP + ' here (or press Esc) to go back to your library. The music keeps playing.' },
      { el: ['#npStage .out-pill'], title: 'Where it’s playing', text: 'Shows the speaker or headphones playing the sound. ' + TAP + ' it to switch speakers' + (IS_PHONE ? ' or see how to cast' : '') + '.' },
      { el: ['#npStage .car-round'], title: 'Car mode', text: 'Huge buttons for driving: swipe left or right to skip, tap the cover to pause.' },
      { el: ['#npStage .seek-wrap'], title: 'Jump around the song', text: TAP + ' or drag anywhere on the bar. Its style:', controls: function () { return tSeg('seekStyle', [['waveform', 'Waveform'], ['wave', 'Wave'], ['classic', 'Classic']], seekStyle()); } },
      { el: ['#npStage .buttons.big'], title: 'Controls', text: 'Shuffle, previous, play/pause, next and repeat.' },
      { el: ['#npvLive'], title: 'The line being sung', text: 'The current line, word by word, with the next line under it. ' + TAP + ' it for the full lyrics.' },
      { el: ['#npStage [data-cmd="np-lyrics"]'], title: 'Lyrics', text: 'Opens the full lyrics. ' + TAP + ' any line to jump to it.' },
      { el: ['#npStage .npv-actions'], title: 'More', text: 'Start the DJ, like the song, open the equalizer, set a sleep timer, and more.' },
      { title: 'That’s the player ✓', text: 'Press Esc or ' + TAP.toLowerCase() + ' the arrow at the top to close it.' }
    ]
  };

  var tour = null;
  function startTour(name) {
    if (name === 'player' && !state.current && !radio.on) { toast('Play a song first, then start the full-screen tour.', 2600); return; }
    closeModal();
    settings.tourSeen = true;
    saveSettings();
    if (name === 'app' && state.stage) showStage(false);
    if (name === 'app' && shell.classList.contains('sb-collapsed')) setSidebarCollapsed(false);
    if (name === 'app' && state.view !== 'songs' && hasSongs()) setView('songs');
    tour = { name: name, steps: TOURS[name], i: -1, dir: 1 };
    if (!$('tour')) {
      var t = document.createElement('div');
      t.id = 'tour';
      t.innerHTML = '<div class="tour-block b-top"></div><div class="tour-block b-left"></div><div class="tour-block b-right"></div><div class="tour-block b-bottom"></div>' +
        '<div class="tour-spot"><span class="tour-hand" aria-hidden="true">👆</span></div>' +
        '<div class="tour-card" role="dialog" aria-live="polite"><div class="tour-step"></div><h4></h4><p></p><div class="tour-ctl"></div>' +
        '<div class="tour-btns"><button class="link-btn tour-skip">Skip tour</button><span class="spacer"></span><button class="btn small tour-back">Back</button><button class="btn small primary tour-next">Next</button></div></div>';
      document.body.appendChild(t);
      t.querySelector('.tour-skip').onclick = function () { endTour(); };
      t.querySelector('.tour-back').onclick = function () { tourGo(-1); };
      t.querySelector('.tour-next').onclick = function () { tourGo(1); };
      $$('#tour .tour-block').forEach(function (b) { b.onclick = function () { if (tour && !tour.step.try) tourGo(1); else nudgeTour(); }; });
      t.querySelector('.tour-ctl').onclick = function (e) {
        var b = e.target.closest('[data-tset]');
        if (!b) return;
        applyTourSetting(b.getAttribute('data-tset'), b.getAttribute('data-val'));
        renderTourControls();
      };
    }
    $('tour').hidden = false;
    document.body.classList.add('touring');
    tourGo(1);
    clearInterval(tourTimer);
    tourTimer = setInterval(tourTick, 250);
  }
  var tourTimer = null;
  function nudgeTour() {
    var c = $('tour').querySelector('.tour-card');
    c.classList.remove('nudge');
    void c.offsetWidth;
    c.classList.add('nudge');
  }
  // move to the next (or previous) step that makes sense right now
  function tourGo(d) {
    if (!tour) return;
    if (tour.step && tour.step.after && d > 0) tour.step.after();
    var i = tour.i;
    for (;;) {
      i += d;
      if (i >= tour.steps.length) { endTour(true); return; }
      if (i < 0) return;
      var s = tour.steps[i];
      if (s.before) s.before();
      if (s.when && !s.when()) continue;
      if (s.el && !visibleEl(s.el)) continue;
      break;
    }
    tour.i = i;
    tour.step = tour.steps[i];
    tour.shownAt = Date.now();
    showTourStep();
  }
  function endTour(done) {
    if (!tour) return;
    clearInterval(tourTimer);
    if (browseOpen()) closeModal();
    settings.tourSeen = true;
    saveSettings();
    if (done && tour.name === 'app') toast('Take the tour again any time: Settings → Help', 2600);
    tour = null;
    $('tour').hidden = true;
    document.body.classList.remove('touring');
  }
  function renderTourControls() {
    var s = tour.step, box = $('tour').querySelector('.tour-ctl');
    box.innerHTML = s.controls ? s.controls() : '';
    box.hidden = !s.controls;
    if (s.controls) box.insertAdjacentHTML('beforeend', '<div class="tour-later">You can change this later in Settings.</div>');
  }
  function showTourStep() {
    var s = tour.step, box = $('tour');
    tour.el = s.el ? visibleEl(s.el) : null;
    if (tour.el && tour.el.scrollIntoView) {
      var rr = tour.el.getBoundingClientRect();
      if (rr.top < 60 || rr.bottom > window.innerHeight - 60) tour.el.scrollIntoView({ block: 'center' });
    }
    box.querySelector('.tour-step').innerHTML = (s.try ? 'Try it · ' : '') + 'Step ' + (tour.i + 1) +
      '<span class="tour-prog"><i style="width:' + Math.round((tour.i + 1) / tour.steps.length * 100) + '%"></i></span>';
    box.querySelector('h4').textContent = s.title;
    box.querySelector('p').textContent = typeof s.text === 'function' ? s.text() : s.text;
    renderTourControls();
    box.querySelector('.tour-back').hidden = tour.i === 0;
    box.querySelector('.tour-next').textContent = s.next || (tour.i === tour.steps.length - 1 ? 'Done' : 'Next');
    box.classList.toggle('trying', !!s.try);
    var card = box.querySelector('.tour-card');
    card.classList.remove('enter');
    void card.offsetWidth;
    card.classList.add('enter');
    placeTour();
    setTimeout(placeTour, 80);
  }
  // keeps the spotlight on its target, and moves on by itself when you've done the "try it"
  function tourTick() {
    if (!tour || !tour.step) return;
    var s = tour.step;
    if (s.wait && Date.now() - tour.shownAt > 300 && s.wait()) { setTimeout(function () { if (tour && tour.step === s) tourGo(1); }, 450); tour.shownAt = Infinity; return; }
    if (s.el && (!tour.el || !document.body.contains(tour.el) || !tour.el.offsetParent)) tour.el = visibleEl(s.el);
    placeTour();
  }
  function placeTour() {
    if (!tour) return;
    var box = $('tour'), spot = box.querySelector('.tour-spot'), card = box.querySelector('.tour-card'), el = tour.el;
    var vw = window.innerWidth, vh = window.innerHeight;
    var cs = getComputedStyle(document.documentElement);
    var sat = parseFloat(cs.getPropertyValue('--sat')) || 0, sab = parseFloat(cs.getPropertyValue('--sab')) || 0;
    var cw = Math.min(350, vw - 24);
    card.style.width = cw + 'px';
    var blocks = box.querySelectorAll('.tour-block');
    if (!el) {
      spot.hidden = true;
      box.classList.add('centered');
      blocks[0].style.cssText = 'left:0;top:0;width:100%;height:100%';
      for (var b = 1; b < 4; b++) blocks[b].style.cssText = 'display:none';
      card.style.left = Math.round((vw - cw) / 2) + 'px';
      card.style.top = Math.round(Math.max(sat + 12, (vh - card.offsetHeight) / 2)) + 'px';
      return;
    }
    box.classList.remove('centered');
    var r = el.getBoundingClientRect(), pad = 6;
    var L = r.left - pad, T = r.top - pad, W = r.width + pad * 2, H = r.height + pad * 2;
    spot.hidden = false;
    spot.style.left = L + 'px'; spot.style.top = T + 'px'; spot.style.width = W + 'px'; spot.style.height = H + 'px';
    // four click-catchers around the spotlight: on "try it" steps the highlighted control itself stays tappable
    if (tour.step.try) {
      blocks[0].style.cssText = 'left:0;top:0;width:100%;height:' + Math.max(0, T) + 'px';
      blocks[1].style.cssText = 'left:0;top:' + T + 'px;width:' + Math.max(0, L) + 'px;height:' + H + 'px';
      blocks[2].style.cssText = 'left:' + (L + W) + 'px;top:' + T + 'px;right:0;height:' + H + 'px';
      blocks[3].style.cssText = 'left:0;top:' + (T + H) + 'px;width:100%;bottom:0';
    } else {
      blocks[0].style.cssText = 'left:0;top:0;width:100%;height:100%';
      for (var k = 1; k < 4; k++) blocks[k].style.cssText = 'display:none';
    }
    var ch = card.offsetHeight, gap = 16, top;
    if (r.bottom + gap + ch < vh - sab - 8) top = r.bottom + gap;
    else if (r.top - gap - ch > sat + 8) top = r.top - gap - ch;
    else top = Math.max(sat + 8, Math.min(vh - sab - ch - 8, r.top + r.height / 2 - ch / 2));
    var left = Math.max(12, Math.min(vw - cw - 12, r.left + r.width / 2 - cw / 2));
    if (top < r.bottom && top + ch > r.top) {
      if (r.right + gap + cw < vw - 8) left = r.right + gap;
      else if (r.left - gap - cw > 8) left = r.left - gap - cw;
    }
    card.style.left = Math.round(left) + 'px';
    card.style.top = Math.round(top) + 'px';
  }
  window.addEventListener('resize', function () { if (tour) placeTour(); });
  document.addEventListener('keydown', function (e) {
    if (!tour) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); endTour(); }
    else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !tour.step.try)) { e.stopImmediatePropagation(); e.preventDefault(); tourGo(1); }
    else if (e.key === 'ArrowLeft') { e.stopImmediatePropagation(); e.preventDefault(); tourGo(-1); }
  }, true);
  // offered once on this device — as soon as it's shown, even if the app is closed straight after
  function maybeOfferTour() {
    if (settings.tourSeen || /[#&?](join|sync|shared)=/.test(location.href) || !$('modalBack').hidden || remotePeer) return;
    settings.tourSeen = true;
    saveSettings();
    openModal('<div class="welcome-art"><span class="logo"><svg viewBox="0 0 24 24" width="28" height="28"><path fill="currentColor" d="M9 18.5a3.5 3.5 0 1 1-2-3.16V5.6a1 1 0 0 1 .76-.97l11-2.75A1 1 0 0 1 20 2.85V16.5a3.5 3.5 0 1 1-2-3.16V7.28l-9 2.25z"/></svg></span></div>' +
      '<h3 class="welcome-title">Welcome to Tunebox</h3><p class="modal-sub welcome-sub">Your music, played beautifully — right from your own ' + (IS_PHONE ? 'phone' : 'computer') + '. Want a quick, hands-on tour? You’ll try things as you go and set it up the way you like.</p>' +
      '<div class="modal-actions welcome-actions"><button class="btn" id="tourLater">Not now</button><button class="btn primary" id="tourGo">Show me around</button></div>',
      function (m) {
        m.querySelector('#tourGo').onclick = function () { startTour('app'); };
        m.querySelector('#tourLater').onclick = function () { closeModal(); toast('You can take the tour any time from Settings → Help', 2600); };
      });
  }
  function showShortcuts() {
    var rows = [['Space', 'Play / pause'], ['← / →', 'Back / forward 5 seconds'], ['Shift + ← / →', 'Previous / next song'], ['↑ / ↓', 'Volume'], ['/', 'Search'], ['S', 'Shuffle'], ['R', 'Repeat'], ['M', 'Mute'], ['L', 'Like the song'], ['F', 'Full-screen player'], ['D', 'Tunebox DJ'], ['E', 'Equalizer'], ['I', 'Up Next / Lyrics'], ['C', 'Car mode'], ['T', 'Light / dark'], [',', 'Settings'], ['Esc', 'Close']];
    openModal('<h3>Keyboard shortcuts</h3><div class="keys">' + rows.map(function (r) { return '<div><kbd>' + esc(r[0]) + '</kbd><span>' + esc(r[1]) + '</span></div>'; }).join('') + '</div><div class="modal-actions"><button class="btn primary" data-close>Done</button></div>', null, 'wide');
  }


  /* ------------------------------ events ------------------------------ */

  var COMMANDS = {
    'open-folder': openFolder,
    'add-files': function () { $('fileInput').click(); },
    'rescan': function () { rescanFolders(false); },
    toggle: toggle,
    next: function () { next(false); },
    prev: prev,
    shuffle: toggleShuffle,
    repeat: cycleRepeat,
    queue: function () { if (state.view === 'queue') goBack(); else setView('queue'); },
    'play-view': function () { playIds(getList(), 0); },
    'shuffle-view': function () { var ids = getList(); playIds(ids, Math.floor(Math.random() * ids.length), true); },
    fav: toggleFav,
    fullscreen: function () { showStage(!state.stage); },
    'np-lyrics': function () { toggleNpLyrics(); },
    'lyrics-full': function () { showStage(true); setLyricsMode(true); },
    output: function () { openOutput(); },
    car: function () { openCar(); },
    tidy: function () { openTidy(); },
    tour: function () { startTour('app'); },
    'tour-player': function () { startTour('player'); },
    shortcuts: function () { showShortcuts(); },
    'lyrics-dl': function () { downloadAllLyrics(false); },
    'lyrics-dl-stop': function () { lyrDl.stop = true; },
    'tidy-undo': function () { undoTidy(); renderSettings(); },
    eq: function () { toggleEqPanel(); },
    dj: function () { toggleDj(); },
    sleep: openSleepDialog,
    sync: function () { openSync(); },
    browse: openBrowse,
    'new-playlist': function () { askText('New playlist', '', 'Create', function (name) { var p = createPlaylist(name); setView('playlist', p.id); }); },
    'pl-rename': function () { var p = getPl(state.detail); if (p) askText('Rename playlist', p.name, 'Rename', function (n) { p.name = n; savePlaylists(); renderAll(); }); },
    'pl-delete': function () { var p = getPl(state.detail); if (p && confirm('Delete the playlist “' + p.name + '”? Your songs aren’t affected.')) { playlists = playlists.filter(function (x) { return x !== p; }); savePlaylists(); setView('playlists'); } },
    'edit-album': function () { var al = currentAlbum(); if (al) editTracks(al.tracks, true); },
    'np-more': function () {
      if (!state.current) return;
      var b = document.activeElement && document.activeElement.getBoundingClientRect ? document.activeElement.getBoundingClientRect() : { left: window.innerWidth / 2, bottom: window.innerHeight / 2 };
      openTrackMenu([state.current.id], b.left, b.bottom + 4);
    },
    'dj-start': function () { toggleDj(); if (settings.dj && window.innerWidth < 1100) showStage(true); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cmd]');
    if (b && COMMANDS[b.getAttribute('data-cmd')]) { COMMANDS[b.getAttribute('data-cmd')](); return; }
    var v = e.target.closest('[data-view]');
    if (v) { setView(v.getAttribute('data-view'), v.getAttribute('data-detail') || undefined); return; }
    var ar = e.target.closest('[data-artist]');
    if (ar) setView('artist', ar.getAttribute('data-artist'));
  });

  $('btnClear').addEventListener('click', function () {
    if (confirm('Remove all songs from Tunebox? (Your files are not touched.)')) clearLibrary();
  });
  $('btnForget').addEventListener('click', function () { idbSet('handles', []); $('reopenBanner').hidden = true; });

  $('dirInput').addEventListener('change', function () {
    var r = filesFromInput(this);
    var knownBefore = new Set(r.entries.filter(function (e) { return state.byPath.has(e.path); }).map(function (e) { return e.path; }));
    var again = r.root && state.folders.indexOf(r.root) >= 0;
    var res = ingest(r.entries, r.root, { rescan: again });
    var addedSet = new Set(res.added);
    // copy only songs that are new to Tunebox — not ones that were just reconnected
    var fresh = r.entries.filter(function (e) {
      if (AUDIO_EXT.indexOf(extOf(e.path)) >= 0) return addedSet.has(state.byPath.get(e.path));
      return !knownBefore.has(e.path);
    });
    if (r.root) {
      rememberPicked(r.root);
      saveFolderIndex(r.root, r.entries);
      folderStatus.set(r.root, { status: 'ok' });
      renderFolderList();
      if ($('reopenBanner').getAttribute('data-root') === r.root) $('reopenBanner').hidden = true;
    }
    // phones can't re-open a folder later, so offer to keep the songs (unless you said no for this folder)
    if (IS_PHONE) storeFiles(fresh, { root: r.root });
    this.value = '';
  });
  $('fileInput').addEventListener('change', function () {
    var picked = filesFromInput(this).entries;
    ingest(picked, '');
    storeFiles(picked);
    this.value = '';
  });

  $('btnBack').addEventListener('click', goBack);
  function goToCurrentAlbum() { if (state.current) setView('album', state.current.albumKey); }
  $('stSub').addEventListener('click', goToCurrentAlbum);
  $('queueList').addEventListener('click', function (e) {
    var q = e.target.closest('.qrow');
    if (!q) return;
    state.qIndex = +q.getAttribute('data-q');
    loadTrack(state.byId.get(state.queue[state.qIndex]), true);
  });

  $('eqClose').addEventListener('click', function () { toggleEqPanel(false); });
  $('eqMin').addEventListener('click', function (e) { e.stopPropagation(); setEqMinimized(!eqPanelMin); });
  $('eqHead').addEventListener('click', function (e) {
    if (e.target.closest('button')) return;
    setEqMinimized(!eqPanelMin);
  });
  $('eqPresets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-eq]');
    if (b) setEq(EQ_PRESETS[b.getAttribute('data-eq')].v);
  });
  buildEqBands();
  $('eqBands').addEventListener('input', function (e) {
    var i = e.target.getAttribute('data-band');
    if (i === null) return;
    var v = eq.slice();
    v[+i] = +e.target.value;
    setEq(v, true);
  });
  $('vibes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-vibe]');
    if (b) setVibe(b.getAttribute('data-vibe'));
  });
  $('eqReset').addEventListener('click', function () {
    settings.preamp = 0;
    settings.soundProfile = 'auto';
    applySoundProfile();
    renderSoundProfileBox();
    setVibe('normal');
    setEq(EQ_PRESETS.flat.v);
  });
  [['eqPreamp', 'preamp'], ['fxSpeed', 'speed'], ['fxReverb', 'reverb']].forEach(function (pair) {
    $(pair[0]).addEventListener('input', function () {
      settings[pair[1]] = +this.value;
      saveSettings();
      applyFx();
      renderEq();
    });
  });
  $('npvLive').addEventListener('click', function () { setLyricsMode(true); });
  $('npvLyrics').addEventListener('click', function (e) {
    var l = e.target.closest('.lyric-line');
    if (!l || !state.lyrics || !state.lyrics.synced) return;
    audio.currentTime = state.lyrics.lines[+l.getAttribute('data-li')].t;
    userScrolledAt = 0;
    if (audio.paused) play();
  });
  $('lyricsView').addEventListener('click', function (e) {
    var l = e.target.closest('.lyric-line');
    if (!l || !state.lyrics || !state.lyrics.synced) return;
    audio.currentTime = state.lyrics.lines[+l.getAttribute('data-li')].t;
    if (audio.paused) play();
  });
  $('tabQueue').addEventListener('click', function () { setInspTab('queue'); });
  $('tabLyrics').addEventListener('click', function () { setInspTab('lyrics'); });
  window.addEventListener('resize', throttle(updateWidthClasses, 150));
  $('btnTheme').addEventListener('click', toggleTheme);
  $('btnSidebar').addEventListener('click', function () { setSidebarCollapsed(!shell.classList.contains('sb-collapsed')); });

  var searchTimer;
  ['search', 'search2'].forEach(function (id) { $(id).addEventListener('input', onSearch); });
  function onSearch() {
    var val = this.value;
    var other = this.id === 'search' ? $('search2') : $('search');
    other.value = val;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      state.filter = val.trim();
      invalidate();
      if (state.view === 'album' || state.view === 'artist' || state.view === 'queue') {
        if (state.filter) { setView('songs'); return; }
      }
      renderAll();
    }, 150);
  }

  $('slHead').addEventListener('click', function (e) {
    var c = e.target.closest('[data-sort]');
    if (!c || state.view === 'queue') return;
    var k = c.getAttribute('data-sort');
    if (state.sort.key === k) {
      if (state.sort.dir > 0) state.sort.dir = -1; else state.sort = { key: 'default', dir: 1 };
    } else {
      state.sort = { key: k, dir: 1 };
    }
    invalidate();
    renderHead();
    renderRows();
  });

  var scrollQueued = false, lastScrollRange = '';
  function renderRowsOnScroll() {
    if (!isListView(state.view)) return;
    var ids = getList(), range = visibleRange(ids.length);
    var key = state.view + '|' + state.detail + '|' + range[0] + '|' + range[1] + '|' + ids.length;
    if (key === lastScrollRange) return; // same rows are already on screen
    lastScrollRange = key;
    renderRows();
  }
  scroller.addEventListener('scroll', function () {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () {
      scrollQueued = false;
      $('topbar').classList.toggle('scrolled', scroller.scrollTop > 40);
      renderRowsOnScroll();
    });
  });

  function playFromRow(i) {
    if (state.view === 'queue') {
      state.qIndex = Math.max(0, state.qIndex) + i;
      loadTrack(state.byId.get(state.queue[state.qIndex]), true);
      return;
    }
    playIds(getList(), i);
  }
  var touchUI = window.matchMedia && window.matchMedia('(hover: none)').matches;
  $('slSpacer').addEventListener('click', function (e) {
    var row = e.target.closest('.row');
    if (!row) return;
    var i = +row.getAttribute('data-i');
    var more = e.target.closest('[data-act="more"]');
    if (more) { var r = more.getBoundingClientRect(); openTrackMenu([getList()[i]], r.left - 150, r.bottom + 2); return; }
    if (touchUI || e.target.closest('[data-act="play"]')) { playFromRow(i); return; }
    state.selectedId = getList()[i];
    // update classes in place (re-rendering here would swallow the double-click)
    Array.prototype.forEach.call($('slSpacer').children, function (r) { r.classList.toggle('sel', r === row); });
  });
  $('slSpacer').addEventListener('dblclick', function (e) {
    var row = e.target.closest('.row');
    if (row) playFromRow(+row.getAttribute('data-i'));
  });

  $('albumGrid').addEventListener('click', function (e) {
    var c = e.target.closest('.card');
    if (!c) return;
    var a = shownAlbums[+c.getAttribute('data-i')];
    if (!a) return;
    if (e.target.closest('[data-act="play"]')) playIds(albumIds(a), 0);
    else setView('album', a.key);
  });
  $('artistGrid').addEventListener('click', function (e) {
    var c = e.target.closest('.card');
    if (!c) return;
    var a = shownArtists[+c.getAttribute('data-i')];
    if (!a) return;
    if (e.target.closest('[data-act="play"]')) playIds(artistIds(a.name), 0);
    else setView('artist', a.name);
  });

  $$('.mute-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      if (vol === 0) setVolume(0.5); else setMuted(!muted);
    });
  });
  $$('.vol-range').forEach(function (r) {
    r.addEventListener('input', function () {
      setVolume(+this.value);
    });
  });
  $$('.seek-range').forEach(function (r) {
    r.addEventListener('input', function () {
      seeking = true;
      var d = audio.duration || 0;
      this.style.setProperty('--p', (this.value / 10) + '%');
      var txt = fmtTime(this.value / 1000 * d);
      $$('.t-cur').forEach(function (el) { el.textContent = txt; });
    });
    r.addEventListener('change', function () {
      var d = audio.duration || 0;
      if (d) audio.currentTime = this.value / 1000 * d;
      seeking = false;
    });
  });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape' && !$('modalBack').hidden) { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Escape' && !$('ctxMenu').hidden) { closeMenu(); return; }
    if (!$('modalBack').hidden) return;
    if ((tag === 'input' && e.target.type !== 'range') || tag === 'textarea' || e.target.isContentEditable) {
      if (e.key === 'Escape' && tag === 'input') { e.target.value = ''; e.target.dispatchEvent(new Event('input')); e.target.blur(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === ' ' || k === 'k') { e.preventDefault(); toggle(); }
    else if (k === 'ArrowRight' && e.shiftKey) { e.preventDefault(); next(false); }
    else if (k === 'ArrowLeft' && e.shiftKey) { e.preventDefault(); prev(); }
    else if (k === 'ArrowRight') { e.preventDefault(); audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5); }
    else if (k === 'ArrowLeft') { e.preventDefault(); audio.currentTime = Math.max(0, audio.currentTime - 5); }
    else if (k === 'ArrowUp') { e.preventDefault(); setVolume(vol + 0.05); }
    else if (k === 'ArrowDown') { e.preventDefault(); setVolume(vol - 0.05); }
    else if (k === '/') { e.preventDefault(); ($('search').offsetParent ? $('search') : $('search2')).focus(); }
    else if (k === 's' || k === 'S') toggleShuffle();
    else if (k === 'r' || k === 'R') cycleRepeat();
    else if (k === 'm' || k === 'M') setMuted(!muted);
    else if (k === 'd' || k === 'D') toggleDj();
    else if (k === 'f' || k === 'F') COMMANDS.fullscreen();
    else if (k === 'i' || k === 'I') toggleInspector();
    else if (k === ',') setView('settings');
    else if (k === 'c' || k === 'C') { if (car) closeCar(); else openCar(); }
    else if (k === 'l' || k === 'L') toggleFav();
    else if (k === 'e' || k === 'E') { if (!$('eqPanel').hidden && eqPanelMin) setEqMinimized(false); else toggleEqPanel(); }
    else if (k === 't' || k === 'T') toggleTheme();
    else if (k === 'Escape') {
      if (!$('eqPanel').hidden) toggleEqPanel(false);
      else if (car) closeCar();
      else if (state.stage && state.lyricsMode) setLyricsMode(false);
      else if (state.stage) showStage(false);
    }
    else if (k === 'Enter' && state.selectedId) {
      var i = getList().indexOf(state.selectedId);
      if (i >= 0) playFromRow(i);
    }
  });

  // Drag & drop folders or files anywhere on the window
  var overlay = $('dropOverlay');
  function hasFiles(e) {
    var types = e.dataTransfer && e.dataTransfer.types;
    return types && Array.prototype.indexOf.call(types, 'Files') >= 0;
  }
  window.addEventListener('dragenter', function (e) { if (hasFiles(e)) { e.preventDefault(); overlay.hidden = false; } });
  window.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  overlay.addEventListener('dragleave', function (e) { if (e.target === overlay) overlay.hidden = true; });
  window.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    overlay.hidden = true;
    handleDrop(e.dataTransfer);
  });

  /* ------------------------------ start ------------------------------ */

  // Android file providers often tag music as generic data, which hides files behind
  // an accept filter. Show everything in the picker; ingest filters by type and extension.
  if (IS_ANDROID) $('fileInput').removeAttribute('accept');

  if (IS_IOS || IS_ANDROID) {
    if (IS_IOS || IS_TAURI) {
      $('emptyLead').innerHTML = IS_TAURI
        ? 'Choose songs from your phone’s Music or Download folder. They play right here &mdash; nothing is uploaded, and they stay in Tunebox.'
        : 'Point Tunebox at the folder where your songs live. It plays them straight from your phone &mdash; nothing is uploaded, and it works without internet.';
      $('btnEmptyOpen').textContent = 'Choose songs';
      $('btnEmptyOpen').nextElementSibling.hidden = true;
      if (IS_TAURI) {
        $('emptyHint').textContent = 'In the picker, open Music or Download, then select your songs — you can pick several at once. They stay on this device and play offline.';
        var sbFolder = document.querySelector('.sidebar [data-cmd="open-folder"]');
        if (sbFolder) sbFolder.hidden = true;
      } else {
        $('emptyHint').textContent = 'Pick songs from the Files app — select several at once. They play right here, nothing is uploaded.';
      }
    } else if (!window.showDirectoryPicker) {
      $('emptyLead').innerHTML = 'Point Tunebox at the folder where your songs live. It plays them straight from your phone &mdash; nothing is uploaded, and it works without internet.';
      $('emptyHint').textContent = 'Choose your Music or Download folder to add everything in it, or pick single songs. Nothing is uploaded. Use “Check for new songs” later to add new ones.';
    }
  }

  updateVolume();
  updateWidthClasses();
  applySidebar();
  applyLook();
  updateDjUi();
  startViz();
  updateModes();
  updateNowPlaying();
  renderAll();
  checkRemembered();
  renderPlaylistNav();
  editsLoaded.then(function () {
    if (!state.tracks.length) return;
    state.tracks.forEach(applyEdit);
    invalidate();
    renderAll(true);
  });
  loadStoredFiles(function (batch) {
    // saved songs appear in batches while they're being read
    ingest(batch, 'Saved on this device', { silent: true });
    batch.forEach(function (e) { var t = state.byPath.get(e.path); if (t) t.stored = true; });
  }).catch(function () { return []; }).then(function (entries) {
    if (entries.length) {
      setTimeout(function () { verifyStoredCopies(entries); }, 4000);
    }
    restorePickedFolders();
    receiveShared();
    receiveSync();
  });

  receiveJoin();
  window.addEventListener('hashchange', receiveJoin);
  applySeekStyle();
  // Offer the native download first; the welcome tour follows once that's answered.
  setTimeout(function () {
    if (maybeOfferGetApp()) afterModalGone(function () { setTimeout(maybeOfferTour, 350); });
    else maybeOfferTour();
  }, 1200);

  // exposed for debugging in the console
  window.Tunebox = {
    state: state, settings: settings,
    get audio() { return audio; },
    get graph() { return !!ac; },
    get fading() { return !!fade; },
    get gain() { return deckGains ? deckGains[active].gain.value : null; },
    debugScan: function (h) { return scanHandle(h); },
    sound: { get enh() { return enh; }, get ac() { return ac; }, get limiter() { return limiter; }, profile: function () { return soundProfileName(); }, build: buildEnhancer, apply: applySoundProfile, profiles: SOUND_PROFILES, setVolume: function (v) { setVolume(v); } },
    radio: { play: function (s) { playStation(s, [s]); }, get state() { return radio; } },
    debugPlay: function (id) { var ids = state.tracks.map(function (t) { return t.id; }); playIds(ids, ids.indexOf(id)); },
    debugLyrics: function () { return fetchOnlineLyrics(state.current); },
    connect: { get peers() { return peers; }, handleCode: handleCode, startHosting: startHosting, startParty: startParty, sendTracks: sendTracks, get remote() { return remotePeer; } }
  };
})();
