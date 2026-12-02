/* Podcast de Fern: lista desde podcast/episodes.json, un único <audio>
   nativo persistente fuera de las vistas (no se corta al navegar),
   mini flotante + hoja completa, progreso/velocidad en localStorage
   (claves fern-podcast-*, entran en la sincronización) y Media Session
   para controles del sistema / segundo plano.
   Contrato de episodios: [{id,title,subject,subjectLabel,duration,
   audio,cover,description}] con duration en segundos y rutas relativas. */
(function () {
  'use strict';

  var audio = document.getElementById('podcast-audio');
  var listEl = document.getElementById('podcast-list');
  var viewEl = document.getElementById('v-podcast');
  if (!audio || !listEl || !viewEl) return;

  var SEEN_KEY = 'fern-podcast-visto-v1';
  var PROGRESS_KEY = 'fern-podcast-progress-v1';
  var RATE_KEY = 'fern-podcast-rate-v1';
  var RATES = [0.75, 1, 1.25, 1.5, 2];

  var STR = {
    th: {
      nav: 'พอดแคสต์', title: 'พอดแคสต์',
      subtitle: 'ฟังทุกวิชาแบบเข้าใจง่าย ฟังต่อได้แม้สลับไปหน้าอื่น',
      homeTitle: 'พอดแคสต์ Fern',
      homeSub: 'ฟังบทเรียนเป็นเสียง ฟังต่อได้ทุกหน้าในแอป',
      homeSubShort: 'ฟังต่อได้ทุกหน้าในแอป',
      sheetKicker: 'พอดแคสต์ Fern', speed: 'ความเร็ว', newBadge: 'ใหม่',
      loading: 'กำลังโหลดตอน…',
      emptyTitle: 'ยังไม่มีตอนให้ฟัง',
      emptyText: 'พอดแคสต์กำลังเตรียมอยู่ กลับมาฟังได้เร็ว ๆ นี้',
      play: 'เล่น', pause: 'หยุดชั่วคราว',
      openPlayer: 'เปิดเครื่องเล่น', closePlayer: 'ปิดเครื่องเล่น',
      minimize: 'ย่อเครื่องเล่น',
      prev: 'ตอนก่อนหน้า', next: 'ตอนถัดไป',
      back15: 'ถอยหลัง 15 วินาที', fwd15: 'ไปข้างหน้า 15 วินาที',
      seek: 'ตำแหน่งการเล่น',
      resumeFrom: 'ฟังต่อจาก', left: 'เหลือ', done: 'ฟังจบแล้ว',
      nowPlaying: 'กำลังฟัง',
      errorPlay: 'เล่นตอนนี้ไม่ได้ ลองอีกครั้ง',
      episodes: function (n) { return n + ' ตอน'; }
    },
    en: {
      nav: 'Podcast', title: 'Podcast',
      subtitle: 'Every subject explained simply. Keep listening while you move around the app.',
      homeTitle: 'Fern Podcast',
      homeSub: 'Listen to lessons as audio, on every screen of the app',
      homeSubShort: 'listen on every screen',
      sheetKicker: 'Fern Podcast', speed: 'Speed', newBadge: 'New',
      loading: 'Loading episodes…',
      emptyTitle: 'No episodes yet',
      emptyText: 'The podcast is being prepared. Come back soon to listen.',
      play: 'Play', pause: 'Pause',
      openPlayer: 'Open player', closePlayer: 'Close player',
      minimize: 'Minimize player',
      prev: 'Previous episode', next: 'Next episode',
      back15: 'Back 15 seconds', fwd15: 'Forward 15 seconds',
      seek: 'Seek',
      resumeFrom: 'Resume from', left: 'left', done: 'Finished',
      nowPlaying: 'Now playing',
      errorPlay: 'This episode could not play. Try again.',
      episodes: function (n) { return n + (n === 1 ? ' episode' : ' episodes'); }
    }
  };

  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'th'; }
  function t(key) { return STR[lang()][key]; }

  var HEADPHONES = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/></svg>';
  var ICON_PLAY = '<svg class="icon-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var ICON_PAUSE = '<svg class="icon-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';

  function $(id) { return document.getElementById(id); }
  var mini = $('podcast-mini'), miniBar = $('podcast-mini-bar');
  var miniCover = $('podcast-mini-cover'), miniTitle = $('podcast-mini-title');
  var miniSub = $('podcast-mini-sub'), miniOpen = $('podcast-mini-open');
  var miniToggle = $('podcast-mini-toggle'), miniClose = $('podcast-mini-close');
  var sheet = $('podcast-sheet'), sheetCover = $('podcast-sheet-cover');
  var sheetTitle = $('podcast-sheet-title'), sheetSub = $('podcast-sheet-sub');
  var sheetDesc = $('podcast-sheet-desc'), sheetToggle = $('podcast-sheet-toggle');
  var seek = $('podcast-seek'), timeNow = $('podcast-time-now'), timeLeft = $('podcast-time-left');
  var statusEl = $('podcast-status');

  /* ---------- almacenamiento ---------- */
  function storageGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* sin almacenamiento: la app sigue */ }
  }
  function readProgress() {
    try {
      var raw = storageGet(PROGRESS_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (e) { return {}; }
  }
  var progress = readProgress();
  function record(id) {
    var rec = progress[id];
    return rec && typeof rec === 'object' ? rec : {};
  }
  function saveProgress() { storageSet(PROGRESS_KEY, JSON.stringify(progress)); }

  var rate = parseFloat(storageGet(RATE_KEY));
  if (RATES.indexOf(rate) === -1) rate = 1;
  audio.playbackRate = rate;
  audio.defaultPlaybackRate = rate;

  /* ---------- estado ---------- */
  var episodes = [];
  var current = null;
  var currentIndex = -1;
  var miniDismissed = false;
  var scrubbing = false;
  var pendingSeek = null;
  var uiEpisodeId = null;
  var lastSaveAt = 0;
  var lastPositionStateAt = 0;
  var cardRefs = {};

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var mm = h > 0 && m < 10 ? '0' + m : String(m);
    var ss = s < 10 ? '0' + s : String(s);
    return (h > 0 ? h + ':' : '') + mm + ':' + ss;
  }
  function durationOf(ep) {
    if (ep && current && ep.id === current.id && isFinite(audio.duration) && audio.duration > 0) {
      return audio.duration;
    }
    return (ep && ep.duration) || record(ep && ep.id).d || 0;
  }
  function isNearEnd(pos, dur) {
    return dur > 0 && pos >= dur * 0.9 && dur - pos <= 20;
  }

  /* ---------- badge «nuevo» de la sección ---------- */
  function refreshBadges() {
    var seen = storageGet(SEEN_KEY) === '1';
    var badges = document.querySelectorAll('[data-podcast-badge]');
    for (var i = 0; i < badges.length; i++) {
      badges[i].hidden = seen;
      badges[i].textContent = t('newBadge');
    }
  }
  function markSeen() {
    if (storageGet(SEEN_KEY) !== '1') storageSet(SEEN_KEY, '1');
    refreshBadges();
  }
  var navButtons = document.querySelectorAll('[data-go="podcast"]');
  for (var n = 0; n < navButtons.length; n++) {
    navButtons[n].addEventListener('click', markSeen);
  }
  var homeCard = $('podcast-home-card');
  if (homeCard) homeCard.addEventListener('click', markSeen);
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (viewEl.classList.contains('on')) markSeen();
    }).observe(viewEl, { attributes: true, attributeFilter: ['class'] });
  }

  /* Mascota de la cabecera, la misma de las demás vistas (sin tocarla). */
  var mascotSlot = $('podcast-mascot');
  if (mascotSlot && typeof window.mascotArt === 'function') {
    mascotSlot.innerHTML = window.mascotArt(100, 'guide');
  }

  /* ---------- textos según idioma ---------- */
  function localizeStatic() {
    var nodes = document.querySelectorAll('[data-podcast-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-podcast-i18n');
      if (STR[lang()][key]) nodes[i].textContent = t(key);
    }
    miniOpen.setAttribute('aria-label', t('openPlayer'));
    miniClose.setAttribute('aria-label', t('closePlayer'));
    $('podcast-sheet-min').setAttribute('aria-label', t('minimize'));
    $('podcast-sheet-close').setAttribute('aria-label', t('closePlayer'));
    $('podcast-prev').setAttribute('aria-label', t('prev'));
    $('podcast-next').setAttribute('aria-label', t('next'));
    $('podcast-back15').setAttribute('aria-label', t('back15'));
    $('podcast-fwd15').setAttribute('aria-label', t('fwd15'));
    seek.setAttribute('aria-label', t('seek'));
    var speedGroup = $('podcast-speed-btns');
    if (speedGroup) speedGroup.setAttribute('aria-label', t('speed'));
    refreshBadges();
    updateHomeSub();
  }
  function updateHomeSub() {
    var sub = $('podcast-home-sub');
    if (!sub) return;
    sub.textContent = episodes.length
      ? t('episodes')(episodes.length) + ' · ' + t('homeSubShort')
      : t('homeSub');
  }
  if (window.MutationObserver) {
    new MutationObserver(function () {
      localizeStatic();
      renderList();
      updatePlayerUI();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  /* ---------- lista de episodios ---------- */
  function normalizeEpisode(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.id == null || !raw.title || !raw.audio) return null;
    var dur = Number(raw.duration);
    return {
      id: String(raw.id),
      title: String(raw.title),
      subject: raw.subject ? String(raw.subject) : '',
      subjectLabel: raw.subjectLabel ? String(raw.subjectLabel) : (raw.subject ? String(raw.subject) : ''),
      duration: isFinite(dur) && dur > 0 ? dur : 0,
      audio: String(raw.audio),
      cover: raw.cover ? String(raw.cover) : '',
      description: raw.description ? String(raw.description) : ''
    };
  }

  function coverInto(container, ep) {
    container.innerHTML = HEADPHONES;
    if (ep && ep.cover) {
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', function () { img.remove(); });
      img.src = ep.cover;
      container.appendChild(img);
    }
  }

  function stateText(ep) {
    var rec = record(ep.id);
    var dur = durationOf(ep);
    var isCurrent = current && current.id === ep.id;
    var pos = isCurrent ? (audio.currentTime || 0) : (rec.t || 0);
    if (rec.done && !(isCurrent && !audio.paused && !isNearEnd(pos, dur))) {
      return { text: t('done'), done: true, pos: dur || pos, dur: dur };
    }
    if (pos > 5) {
      var text = t('resumeFrom') + ' ' + fmt(pos);
      if (dur > pos) text += ' · ' + t('left') + ' ' + fmt(dur - pos);
      return { text: text, done: false, pos: pos, dur: dur };
    }
    if (isCurrent && !audio.paused) {
      return { text: t('nowPlaying'), done: false, pos: pos, dur: dur };
    }
    return { text: '', done: false, pos: pos, dur: dur };
  }

  function updateCard(ep) {
    var refs = cardRefs[ep.id];
    if (!refs) return;
    var isCurrent = current && current.id === ep.id;
    var playing = isCurrent && !audio.paused;
    refs.article.classList.toggle('is-current', !!isCurrent);
    refs.button.classList.toggle('is-playing', !!playing);
    refs.button.setAttribute('aria-label', (playing ? t('pause') : t('play')) + ': ' + ep.title);
    if (refs.badge) refs.badge.hidden = !!record(ep.id).played;
    var st = stateText(ep);
    refs.state.textContent = st.text;
    refs.state.hidden = !st.text;
    refs.state.classList.toggle('is-done', st.done);
    var pct = st.dur > 0 ? Math.min(100, Math.max(0, (st.pos / st.dur) * 100)) : 0;
    refs.barWrap.hidden = !(pct > 0);
    refs.bar.style.width = pct + '%';
  }
  function updateAllCards() {
    episodes.forEach(updateCard);
  }

  function renderList() {
    var activeId = null;
    if (document.activeElement && listEl.contains(document.activeElement)) {
      var card = document.activeElement.closest ? document.activeElement.closest('.podcast-ep') : null;
      if (card) activeId = card.getAttribute('data-episode-id');
    }
    listEl.innerHTML = '';
    cardRefs = {};
    listEl.setAttribute('aria-busy', 'false');
    if (!episodes.length) {
      var empty = document.createElement('div');
      empty.className = 'podcast-empty';
      var icon = document.createElement('span');
      icon.className = 'podcast-empty-icon';
      icon.innerHTML = HEADPHONES;
      var h = document.createElement('h3');
      h.textContent = t('emptyTitle');
      var p = document.createElement('p');
      p.textContent = t('emptyText');
      empty.appendChild(icon);
      empty.appendChild(h);
      empty.appendChild(p);
      listEl.appendChild(empty);
      return;
    }
    episodes.forEach(function (ep) {
      var article = document.createElement('article');
      article.className = 'podcast-ep';
      article.setAttribute('data-episode-id', ep.id);

      var cover = document.createElement('span');
      cover.className = 'podcast-ep-cover';
      cover.setAttribute('aria-hidden', 'true');
      coverInto(cover, ep);

      var body = document.createElement('div');
      body.className = 'podcast-ep-body';
      var meta = document.createElement('span');
      meta.className = 'podcast-ep-meta';
      var metaText = document.createElement('span');
      metaText.textContent = [ep.subjectLabel, ep.duration ? fmt(ep.duration) : '']
        .filter(Boolean).join(' · ');
      meta.appendChild(metaText);
      var badge = document.createElement('span');
      badge.className = 'podcast-badge';
      badge.textContent = t('newBadge');
      meta.appendChild(badge);
      var title = document.createElement('h3');
      title.textContent = ep.title;
      body.appendChild(meta);
      body.appendChild(title);
      if (ep.description) {
        var desc = document.createElement('p');
        desc.className = 'podcast-ep-desc';
        desc.textContent = ep.description;
        body.appendChild(desc);
      }
      var state = document.createElement('p');
      state.className = 'podcast-ep-state';
      var barWrap = document.createElement('span');
      barWrap.className = 'podcast-ep-bar';
      barWrap.setAttribute('aria-hidden', 'true');
      var bar = document.createElement('i');
      barWrap.appendChild(bar);
      body.appendChild(state);
      body.appendChild(barWrap);

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'podcast-ep-play';
      button.innerHTML = ICON_PLAY + ICON_PAUSE;
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        toggleEpisode(ep);
      });
      article.addEventListener('click', function () { toggleEpisode(ep); });

      article.appendChild(cover);
      article.appendChild(body);
      article.appendChild(button);
      listEl.appendChild(article);
      cardRefs[ep.id] = {
        article: article, button: button, state: state,
        barWrap: barWrap, bar: bar, badge: badge
      };
      updateCard(ep);
    });
    if (activeId && cardRefs[activeId]) cardRefs[activeId].button.focus();
  }

  function renderLoading() {
    listEl.setAttribute('aria-busy', 'true');
    listEl.innerHTML = '';
    var empty = document.createElement('div');
    empty.className = 'podcast-empty';
    var icon = document.createElement('span');
    icon.className = 'podcast-empty-icon';
    icon.innerHTML = HEADPHONES;
    var p = document.createElement('p');
    p.textContent = t('loading');
    empty.appendChild(icon);
    empty.appendChild(p);
    listEl.appendChild(empty);
  }

  function loadEpisodes() {
    renderLoading();
    return fetch('podcast/episodes.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('episodes-unavailable');
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error('episodes-invalid');
        episodes = data.map(normalizeEpisode).filter(Boolean);
      })
      .catch(function () {
        /* Aún no hay episodios (o falló la carga): estado vacío elegante,
           sin errores no controlados en consola. */
        episodes = [];
      })
      .then(function () {
        renderList();
        updateHomeSub();
        updatePlayerUI();
      });
  }

  /* ---------- progreso ---------- */
  function savePosition() {
    if (!current) return;
    var dur = durationOf(current);
    var pos = audio.currentTime || 0;
    var prev = record(current.id);
    progress[current.id] = {
      t: Math.round(pos * 10) / 10,
      d: dur ? Math.round(dur * 10) / 10 : (prev.d || 0),
      played: !!prev.played,
      done: dur > 0 ? isNearEnd(pos, dur) : !!prev.done,
      updated: Date.now()
    };
    saveProgress();
    lastSaveAt = Date.now();
  }
  function markPlayed() {
    if (!current) return;
    var prev = record(current.id);
    if (!prev.played) {
      progress[current.id] = {
        t: prev.t || 0, d: prev.d || durationOf(current),
        played: true, done: !!prev.done, updated: Date.now()
      };
      saveProgress();
    }
  }

  /* ---------- reproductor ---------- */
  function announce(text) {
    if (statusEl) statusEl.textContent = text;
  }
  function playAudio() {
    var promise;
    try { promise = audio.play(); } catch (e) { promise = null; }
    if (promise && promise.catch) {
      promise.catch(function (err) {
        if (err && err.name === 'AbortError') return;
        announce(t('errorPlay'));
        updatePlayerUI();
      });
    }
  }
  function toggleCurrent() {
    if (!current) return;
    if (audio.paused) {
      if (audio.ended) audio.currentTime = 0;
      miniDismissed = false;
      playAudio();
    } else {
      audio.pause();
    }
  }
  function toggleEpisode(ep) {
    if (current && current.id === ep.id) {
      toggleCurrent();
    } else {
      loadEpisode(ep, true);
    }
  }
  function loadEpisode(ep, autoplay) {
    savePosition();
    current = ep;
    currentIndex = episodes.indexOf(ep);
    miniDismissed = false;
    var rec = record(ep.id);
    var dur = ep.duration || rec.d || 0;
    var start = rec.t || 0;
    if (rec.done || (dur > 0 && start >= dur - 2)) start = 0;
    pendingSeek = start > 0 ? start : null;
    audio.src = ep.audio;
    audio.playbackRate = rate;
    audio.defaultPlaybackRate = rate;
    if (pendingSeek !== null) {
      try { audio.currentTime = pendingSeek; } catch (e) { /* se aplica en loadedmetadata */ }
    }
    setMediaMetadata();
    updatePlayerUI();
    updateAllCards();
    if (autoplay) playAudio();
  }
  function step(dir, autoplay) {
    var target = episodes[currentIndex + dir];
    if (!target) return;
    loadEpisode(target, autoplay != null ? autoplay : !audio.paused);
  }
  function skipBy(seconds) {
    if (!current) return;
    var dur = durationOf(current);
    var next = (audio.currentTime || 0) + seconds;
    if (next < 0) next = 0;
    if (dur > 0 && next > dur) next = dur;
    audio.currentTime = next;
    updateTimes();
  }
  function setRate(next) {
    if (RATES.indexOf(next) === -1) return;
    rate = next;
    audio.playbackRate = rate;
    audio.defaultPlaybackRate = rate;
    storageSet(RATE_KEY, String(rate));
    updateSpeedButtons();
    updatePositionState(true);
  }
  function updateSpeedButtons() {
    var buttons = document.querySelectorAll('#podcast-speed-btns button[data-rate]');
    for (var i = 0; i < buttons.length; i++) {
      var value = parseFloat(buttons[i].getAttribute('data-rate'));
      buttons[i].setAttribute('aria-pressed', String(value === rate));
      buttons[i].setAttribute('aria-label', t('speed') + ' ' + buttons[i].textContent);
    }
  }
  function dismissPlayer() {
    if (current) {
      audio.pause();
      savePosition();
    }
    miniDismissed = true;
    if (sheet.open) sheet.close();
    updatePlayerUI();
    updateAllCards();
  }

  function updateTimes() {
    var dur = current ? durationOf(current) : 0;
    var now = scrubbing ? Number(seek.value) : (audio.currentTime || 0);
    if (!isFinite(now) || now < 0) now = 0;
    seek.max = dur > 0 ? String(Math.floor(dur)) : '0';
    if (!scrubbing) seek.value = String(Math.floor(now));
    var pct = dur > 0 ? Math.min(100, Math.max(0, (now / dur) * 100)) : 0;
    seek.style.setProperty('--seek-fill', pct + '%');
    timeNow.textContent = fmt(now);
    timeLeft.textContent = '-' + fmt(Math.max(0, dur - now));
    miniBar.style.width = pct + '%';
    if (current) {
      miniSub.textContent = [current.subjectLabel,
        dur > 0 ? fmt(now) + ' / ' + fmt(dur) : '']
        .filter(Boolean).join(' · ');
    }
  }

  function updatePlayerUI() {
    var playing = !!current && !audio.paused;
    [miniToggle, sheetToggle].forEach(function (btn) {
      btn.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-label',
        (playing ? t('pause') : t('play')) + (current ? ': ' + current.title : ''));
    });
    if (current && uiEpisodeId !== current.id) {
      uiEpisodeId = current.id;
      miniTitle.textContent = current.title;
      sheetTitle.textContent = current.title;
      sheetSub.textContent = current.subjectLabel;
      sheetDesc.textContent = current.description;
      coverInto(miniCover, current);
      coverInto(sheetCover, current);
    }
    $('podcast-prev').disabled = currentIndex <= 0;
    $('podcast-next').disabled = currentIndex < 0 || currentIndex >= episodes.length - 1;
    updateSpeedButtons();
    updateTimes();
    var showMini = !!current && !miniDismissed && !sheet.open;
    mini.hidden = !showMini;
    document.body.classList.toggle('podcast-mini-on', showMini);
  }

  /* ---------- hoja completa ---------- */
  function openSheet() {
    if (!current || sheet.open) return;
    updatePlayerUI();
    if (typeof sheet.showModal === 'function') sheet.showModal();
    else sheet.setAttribute('open', '');
    updatePlayerUI();
    var inner = sheet.querySelector('.podcast-sheet-inner');
    if (inner) inner.focus();
  }
  function closeSheet(refocus) {
    if (sheet.open) sheet.close();
    else sheet.removeAttribute('open');
    updatePlayerUI();
    if (refocus) miniOpen.focus();
  }
  miniOpen.addEventListener('click', openSheet);
  miniToggle.addEventListener('click', toggleCurrent);
  miniClose.addEventListener('click', dismissPlayer);
  sheetToggle.addEventListener('click', toggleCurrent);
  $('podcast-sheet-min').addEventListener('click', function () { closeSheet(true); });
  $('podcast-sheet-close').addEventListener('click', dismissPlayer);
  $('podcast-prev').addEventListener('click', function () { step(-1); });
  $('podcast-next').addEventListener('click', function () { step(1); });
  $('podcast-back15').addEventListener('click', function () { skipBy(-15); });
  $('podcast-fwd15').addEventListener('click', function () { skipBy(15); });
  sheet.addEventListener('close', updatePlayerUI);
  sheet.addEventListener('click', function (event) {
    if (event.target === sheet) closeSheet(false);
  });
  var speedButtons = document.querySelectorAll('#podcast-speed-btns button[data-rate]');
  for (var s = 0; s < speedButtons.length; s++) {
    speedButtons[s].addEventListener('click', function () {
      setRate(parseFloat(this.getAttribute('data-rate')));
    });
  }
  seek.addEventListener('input', function () {
    scrubbing = true;
    updateTimes();
  });
  seek.addEventListener('change', function () {
    if (current) audio.currentTime = Number(seek.value);
    scrubbing = false;
    updateTimes();
  });

  /* ---------- eventos del audio ---------- */
  audio.addEventListener('play', function () {
    miniDismissed = false;
    markPlayed();
    setPlaybackState('playing');
    announce(t('nowPlaying') + ': ' + (current ? current.title : ''));
    updatePlayerUI();
    updateAllCards();
  });
  audio.addEventListener('pause', function () {
    savePosition();
    setPlaybackState('paused');
    updatePlayerUI();
    updateAllCards();
  });
  audio.addEventListener('timeupdate', function () {
    updateTimes();
    updatePositionState(false);
    if (Date.now() - lastSaveAt >= 5000) {
      savePosition();
      if (current) updateCard(current);
    }
  });
  audio.addEventListener('loadedmetadata', function () {
    if (pendingSeek !== null && Math.abs((audio.currentTime || 0) - pendingSeek) > 1.5) {
      try { audio.currentTime = pendingSeek; } catch (e) { /* reintento no necesario */ }
    }
    pendingSeek = null;
    updatePlayerUI();
    if (current) updateCard(current);
    updatePositionState(true);
  });
  audio.addEventListener('durationchange', function () {
    updateTimes();
    if (current) updateCard(current);
  });
  audio.addEventListener('seeked', function () {
    savePosition();
    updateTimes();
    updatePositionState(true);
    if (current) updateCard(current);
  });
  audio.addEventListener('ratechange', function () {
    if (RATES.indexOf(audio.playbackRate) !== -1 && audio.playbackRate !== rate) {
      rate = audio.playbackRate;
      storageSet(RATE_KEY, String(rate));
    }
    updateSpeedButtons();
    updatePositionState(true);
  });
  audio.addEventListener('ended', function () {
    if (current) {
      var dur = durationOf(current);
      progress[current.id] = {
        t: dur, d: dur, played: true, done: true, updated: Date.now()
      };
      saveProgress();
      updateCard(current);
    }
    setPlaybackState('paused');
    if (episodes[currentIndex + 1]) {
      loadEpisode(episodes[currentIndex + 1], true);
    } else {
      updatePlayerUI();
      updateAllCards();
    }
  });
  audio.addEventListener('error', function () {
    if (current && audio.error) {
      announce(t('errorPlay'));
      updatePlayerUI();
    }
  }, true);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') savePosition();
  });
  window.addEventListener('pagehide', savePosition);

  /* ---------- Media Session (controles del sistema) ---------- */
  function setPlaybackState(state) {
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = state; } catch (e) { /* opcional */ }
    }
  }
  function artworkType(src) {
    if (/\.webp($|\?)/i.test(src)) return 'image/webp';
    if (/\.png($|\?)/i.test(src)) return 'image/png';
    if (/\.jpe?g($|\?)/i.test(src)) return 'image/jpeg';
    return 'image/webp';
  }
  function setMediaMetadata() {
    if (!current || !('mediaSession' in navigator) || !window.MediaMetadata) return;
    var artworkSrc = current.cover || 'assets/icons/app-icon-512.png';
    var absolute;
    try { absolute = new URL(artworkSrc, window.location.href).href; }
    catch (e) { absolute = artworkSrc; }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: current.title,
        artist: 'Fern Podcast',
        album: current.subjectLabel || 'Fern Podcast',
        artwork: [{ src: absolute, sizes: '512x512', type: artworkType(artworkSrc) }]
      });
    } catch (e) { /* metadatos opcionales */ }
  }
  function updatePositionState(force) {
    if (!current || !('mediaSession' in navigator) ||
        typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (!force && Date.now() - lastPositionStateAt < 1000) return;
    var dur = durationOf(current);
    if (!(dur > 0) || !isFinite(dur)) return;
    lastPositionStateAt = Date.now();
    try {
      navigator.mediaSession.setPositionState({
        duration: dur,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(Math.max(0, audio.currentTime || 0), dur)
      });
    } catch (e) { /* opcional */ }
  }
  if ('mediaSession' in navigator &&
      typeof navigator.mediaSession.setActionHandler === 'function') {
    var handlers = {
      play: function () {
        if (!current) return;
        if (audio.ended) audio.currentTime = 0;
        miniDismissed = false;
        playAudio();
      },
      pause: function () { audio.pause(); },
      stop: function () { dismissPlayer(); },
      seekbackward: function (details) {
        skipBy(-((details && details.seekOffset) || 15));
      },
      seekforward: function (details) {
        skipBy((details && details.seekOffset) || 15);
      },
      seekto: function (details) {
        if (!current || !details || details.seekTime == null) return;
        if (details.fastSeek && typeof audio.fastSeek === 'function') {
          try { audio.fastSeek(details.seekTime); return; } catch (e) { /* sigue normal */ }
        }
        audio.currentTime = details.seekTime;
      },
      previoustrack: function () { step(-1, true); },
      nexttrack: function () { step(1, true); }
    };
    Object.keys(handlers).forEach(function (action) {
      try { navigator.mediaSession.setActionHandler(action, handlers[action]); }
      catch (e) { /* acción no soportada en este navegador */ }
    });
  }

  /* ---------- arranque ---------- */
  localizeStatic();
  refreshBadges();
  if (viewEl.classList.contains('on')) markSeen();
  updatePlayerUI();
  loadEpisodes();

  window.FernPodcast = {
    refresh: loadEpisodes,
    episodes: function () { return episodes.slice(); },
    current: function () { return current; }
  };
})();
