/* fern-push.js — notificaciones push (Web Push + VAPID) para Fern (v8.7.0).
 *
 * Web Push puro: no usa Firebase Cloud Messaging ni la consola de Firebase.
 * El navegador se suscribe con la clave pública VAPID de abajo; la suscripción
 * se guarda en el documento del usuario en Firestore (users/{uid}, campo
 * `push`) a través de window.FernSync.savePushSubscription. El envío se hace
 * desde fuera de la app con ~/workspace/fern-push/send-push.mjs, que necesita
 * la clave privada VAPID (NO está en este repo) y leer Firestore con una
 * cuenta de servicio de Firebase (la crea el dueño en consola).
 *
 * La tarjeta de permiso aparece SOLO después de iniciar sesión, una vez por
 * semana como mucho, y nunca bloquea el estudio. En iPhone el push solo
 * funciona si la app está instalada en la pantalla de inicio (iOS 16.4+):
 * si no lo está, la tarjeta explica cómo instalarla en vez de pedir permiso.
 */
(function () {
  'use strict';

  // Clave pública VAPID (la privada NO está en el repo).
  var VAPID_PUBLIC_KEY = 'BPc5DbcmI8LAbwUeiAXV5MNB0ZSi21vd-jpyDhJAByGnOCidLHDT6ob-54AKfyfAmtFo84uhfes5eGYAxxZYl-c';
  var ASKED_KEY = 'fern-push-asked'; // marca de tiempo de la última vez que se preguntó
  var REASK_MS = 7 * 24 * 3600 * 1000; // volver a preguntar pasados 7 días
  var ASK_DELAY_MS = 8000; // esperar 8 s tras el inicio de sesión antes de mostrar la tarjeta

  // Textos en tailandés (la app es en tailandés).
  var TXT = {
    title: 'รับการแจ้งเตือนทบทวนทุกวันไหม?',
    body: 'Fern จะเตือนให้ทบทวนบทเรียนทุกวัน จะได้เป็นตำรวจที่เก่งที่สุด!',
    accept: 'เปิดการแจ้งเตือน',
    decline: 'ไม่ตอนนี้',
    iosTitle: 'ติดตั้งแอปที่หน้าจอโฮมก่อนนะ',
    iosBody: 'บน iPhone การแจ้งเตือนใช้ได้เฉพาะตอนติดตั้งแอปไว้ที่หน้าจอโฮมแล้ว แตะปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” จากนั้นเปิดแอปจากหน้าจอโฮมอีกครั้ง',
    iosOk: 'เข้าใจแล้ว',
    denied: 'เปิดการแจ้งเตือนไม่ได้ — อนุญาตได้ในการตั้งค่าเบราว์เซอร์',
    rowTitle: 'การแจ้งเตือน',
    rowOn: 'เปิดอยู่ — Fern จะเตือนให้ทบทวนทุกวัน',
    rowOff: 'ยังไม่เปิด',
    rowDenied: 'ปิดโดยเบราว์เซอร์',
    rowEnable: 'เปิด',
    rowDisable: 'ปิด'
  };

  function supported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }

  function isIOS() {
    return (/iPad|iPhone|iPod/.test(navigator.userAgent)) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isStandalone() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function isAcademyPage() {
    return location.pathname.indexOf('/fern-academia/') !== -1;
  }

  function urlBase64ToUint8Array(base64String) {
    var padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    var rawData = window.atob(base64);
    var outputArray = new Uint8Array(rawData.length);
    for (var i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  function lastAsked() {
    try { return Number(localStorage.getItem(ASKED_KEY)) || 0; } catch (e) { return 0; }
  }

  function markAsked() {
    try { localStorage.setItem(ASKED_KEY, String(Date.now())); } catch (e) { /* sin almacenamiento */ }
  }

  function cardEl() {
    return document.getElementById('fern-push-card');
  }

  function hideCard() {
    var el = cardEl();
    if (el) el.remove();
  }

  function showCard(mode) {
    hideCard();
    var el = document.createElement('div');
    el.id = 'fern-push-card';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', TXT.title);
    var isInstall = mode === 'ios-install';
    el.innerHTML =
      '<div class="fern-push-inner">' +
        '<div class="fern-push-ic" aria-hidden="true">🔔</div>' +
        '<p class="fern-push-title">' + (isInstall ? TXT.iosTitle : TXT.title) + '</p>' +
        '<p class="fern-push-body">' + (isInstall ? TXT.iosBody : TXT.body) + '</p>' +
        '<div class="fern-push-actions">' +
          (isInstall
            ? '<button type="button" class="fern-push-btn fern-push-primary" data-act="ok">' + TXT.iosOk + '</button>'
            : '<button type="button" class="fern-push-btn fern-push-primary" data-act="accept">' + TXT.accept + '</button>' +
              '<button type="button" class="fern-push-btn" data-act="decline">' + TXT.decline + '</button>') +
        '</div>' +
      '</div>';
    var style = document.createElement('style');
    style.textContent =
      '#fern-push-card{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:9999;}' +
      '#fern-push-card .fern-push-inner{background:#123527;border:1px solid rgba(201,239,185,.35);border-radius:16px;padding:16px;box-shadow:0 8px 30px rgba(0,0,0,.5);color:#f3eedc;max-width:480px;margin:0 auto;}' +
      '#fern-push-card .fern-push-ic{font-size:26px;line-height:1;margin-bottom:8px;}' +
      '#fern-push-card .fern-push-title{font-weight:700;font-size:17px;margin:0 0 6px;}' +
      '#fern-push-card .fern-push-body{font-size:14px;line-height:1.5;color:#b2c3b7;margin:0 0 12px;}' +
      '#fern-push-card .fern-push-actions{display:flex;gap:8px;}' +
      '#fern-push-card .fern-push-btn{flex:1;border:1px solid rgba(201,239,185,.4);background:transparent;color:#f3eedc;border-radius:10px;padding:10px 12px;font-size:15px;cursor:pointer;}' +
      '#fern-push-card .fern-push-btn.fern-push-primary{background:#c9efb9;color:#10281d;border-color:#c9efb9;font-weight:700;}';
    el.appendChild(style);
    el.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'accept') { markAsked(); hideCard(); enablePush(); }
      else { markAsked(); hideCard(); }
    });
    document.body.appendChild(el);
  }

  function showToast(text) {
    var el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:9999;background:#123527;border:1px solid rgba(201,239,185,.35);color:#f3eedc;border-radius:12px;padding:12px 16px;font-size:14px;text-align:center;max-width:480px;margin:0 auto;box-shadow:0 8px 30px rgba(0,0,0,.5);';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 5000);
  }

  async function subscribeAndSave() {
    if (!supported()) return false;
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
      }
      var json = sub.toJSON();
      if (!window.FernSync || !window.FernSync.savePushSubscription) return false;
      var ok = await window.FernSync.savePushSubscription({
        endpoint: json.endpoint || '',
        p256dh: (json.keys && json.keys.p256dh) || '',
        auth: (json.keys && json.keys.auth) || '',
        ua: (navigator.userAgent || '').slice(0, 200)
      });
      return !!ok;
    } catch (e) { return false; }
  }

  async function enablePush() {
    if (!supported()) return false;
    if (isIOS() && !isStandalone()) { showCard('ios-install'); return false; }
    var perm = Notification.permission;
    if (perm === 'denied') { showToast(TXT.denied); return false; }
    if (perm !== 'granted') {
      try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
    }
    if (perm !== 'granted') { showToast(TXT.denied); refreshRow(); return false; }
    var ok = await subscribeAndSave();
    refreshRow();
    return ok;
  }

  async function disablePush() {
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch (e) { /* seguir: limpiar en Firestore igual */ }
    try {
      if (window.FernSync && window.FernSync.savePushSubscription) {
        await window.FernSync.savePushSubscription(null);
      }
    } catch (e) { /* nada */ }
    refreshRow();
  }

  function permissionState() {
    try { return Notification.permission; } catch (e) { return 'default'; }
  }

  // Fila de estado en la sección de cuenta del perfil (si está visible).
  function refreshRow() {
    var group = document.querySelector('.account-group');
    if (!group) return;
    var old = document.getElementById('push-row');
    if (old) old.remove();
    var info = window.FernSync ? window.FernSync.getSyncInfo() : { user: null };
    if (!info.user) return;
    var row = document.createElement('div');
    row.className = 'menu-row account-info';
    row.id = 'push-row';
    var state = '';
    var btn = '';
    if (!supported()) {
      state = 'ไม่รองรับในเบราว์เซอร์นี้';
    } else if (permissionState() === 'granted') {
      state = TXT.rowOn;
      btn = '<button type="button" class="btn acct-link-btn" id="push-toggle">' + TXT.rowDisable + '</button>';
    } else if (permissionState() === 'denied') {
      state = TXT.rowDenied;
    } else {
      state = TXT.rowOff;
      btn = '<button type="button" class="btn acct-link-btn" id="push-toggle">' + TXT.rowEnable + '</button>';
    }
    row.innerHTML =
      '<span class="menu-ic" aria-hidden="true">🔔</span>' +
      '<span class="menu-txt"><strong>' + TXT.rowTitle + '</strong><small id="push-status">' + state + '</small></span>' +
      btn;
    group.appendChild(row);
    var toggle = document.getElementById('push-toggle');
    if (toggle) {
      toggle.onclick = function () {
        if (permissionState() === 'granted') disablePush();
        else enablePush();
      };
    }
  }

  // La tarjeta aparece solo tras iniciar sesión, en la app principal.
  function maybeAsk() {
    if (isAcademyPage()) return;
    if (!supported()) return;
    var info = window.FernSync ? window.FernSync.getSyncInfo() : { user: null };
    if (!info.user) return;
    if (isIOS() && !isStandalone()) {
      // iPhone sin instalar: solo la guía de instalación, como mucho 1 vez por semana.
      if (Date.now() - lastAsked() < REASK_MS) return;
      setTimeout(function () {
        if (cardEl()) return;
        showCard('ios-install');
      }, ASK_DELAY_MS);
      return;
    }
    if (permissionState() !== 'default') {
      // Ya concedido o denegado: asegurar la suscripción guardada, sin tarjeta.
      if (permissionState() === 'granted') subscribeAndSave().then(refreshRow);
      else refreshRow();
      return;
    }
    if (Date.now() - lastAsked() < REASK_MS) return;
    setTimeout(function () {
      if (cardEl()) return;
      if (permissionState() !== 'default') return;
      showCard('ask');
    }, ASK_DELAY_MS);
  }

  window.addEventListener('fern-auth', function (event) {
    var d = (event && event.detail) || {};
    if (d.kind === 'auth') {
      if (d.user) maybeAsk();
      refreshRow();
    }
  });

  window.FernPush = {
    maybeAsk: maybeAsk,
    enable: enablePush,
    disable: disablePush,
    refreshRow: refreshRow,
    showCard: showCard,
    supported: supported
  };
})();
