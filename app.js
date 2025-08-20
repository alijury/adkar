"use strict";

/* Module: Utilities */
const Util = (() => {
  const escapeHTML = (s) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const escReg = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const $ = (sel, root = document) => root.querySelector(sel);
  const $all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const formatCount = (n) => Intl.NumberFormat('ar-SA').format(n);
  const vibrate = (ms=60) => { if (navigator.vibrate) navigator.vibrate(ms); };
  const toast = (msg) => {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 1400);
  };
  const setTitle = (suffix) => {
    document.title = suffix ? `أذكار المسلم — ${suffix}` : "أذكار المسلم";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute("content", "أذكار المسلم: أذكار الصباح والمساء والنوم والاستيقاظ وبعد الصلاة والوضوء والأذان والسفر ودخول/خروج المنزل والمسجد. يعمل دون إنترنت.");
    }
  };
  const highlight = (text, query) => {
    if (!query) return escapeHTML(text);
    const safeQ = escReg(query.trim());
    if (!safeQ) return escapeHTML(text);
    const re = new RegExp(`(${safeQ})`, 'ig');
    return escapeHTML(text).replace(re, '<mark>$1</mark>');
  };
  return { escapeHTML, escReg, $, $all, formatCount, vibrate, toast, setTitle, highlight };
})();

/* Module: Storage */
const Store = (() => {
  const KEYS = {
    fav: 'adhkar:favorites',
    cnt: 'adhkar:counters',
    theme: 'adhkar:theme',
    font: 'adhkar:font',
    notif: 'adhkar:notifs'
  };
  const getJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const setJSON = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  let favorites = new Set(getJSON(KEYS.fav, []));
  let counters = getJSON(KEYS.cnt, {});
  let theme = localStorage.getItem(KEYS.theme) || 'system';
  let font = localStorage.getItem(KEYS.font) || 'md';
  let notif = getJSON(KEYS.notif, { enabled:false, morning:"06:00", evening:"18:00" });

  const saveFav = () => setJSON(KEYS.fav, [...favorites]);
  const saveCnt = () => setJSON(KEYS.cnt, counters);
  const saveTheme = (v) => { theme = v; localStorage.setItem(KEYS.theme, v); };
  const saveFont = (v) => { font = v; localStorage.setItem(KEYS.font, v); };
  const saveNotif = (obj) => { notif = obj; setJSON(KEYS.notif, obj); };

  return {
    favorites, counters, theme, font, notif,
    addFav(id){ favorites.add(id); saveFav(); },
    delFav(id){ favorites.delete(id); saveFav(); },
    isFav(id){ return favorites.has(id); },
    getCount(id){ return counters[id]; },
    setCount(id, n){ counters[id] = n; saveCnt(); },
    resetCount(id){ delete counters[id]; saveCnt(); },
    saveTheme, saveFont, saveNotif,
    KEYS
  };
})();

/* Module: Data Loader */
const Data = (()=>{
  let catalog = null; // full JSON
  const fetchData = async () => {
    const res = await fetch('adhkar.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    catalog = await res.json();
    return catalog;
  };
  const getCategories = () => catalog?.categories || [];
  const getCategoryById = (id) => getCategories().find(c=>c.id===id);
  return { fetchData, getCategories, getCategoryById, get data(){return catalog;} };
})();

/* Module: Audio per-card */
const AudioCtrl = (()=>{
  const players = new Map(); // id -> {audio, ui}
  const create = (id, url, ui) => {
    if (!url) return;
    const audio = new Audio(url);
    audio.preload = "none";
    audio.addEventListener('timeupdate', ()=> {
      const p = audio.currentTime / (audio.duration || 1);
      ui.bar.style.width = `${(p*100)|0}%`;
    });
    audio.addEventListener('ended', ()=> {
      ui.play.textContent = '▶';
      ui.bar.style.width = '0%';
    });
    players.set(id, { audio, ui });
  };
  const destroy = (id) => {
    const p = players.get(id); if (!p) return;
    p.audio.pause();
    players.delete(id);
  };
  const playToggle = (id) => {
    const cur = players.get(id); if (!cur) return;
    // pause others
    players.forEach((p, pid) => { if (pid!==id) { p.audio.pause(); p.ui.play.textContent='▶'; } });
    if (cur.audio.paused) {
      cur.audio.play().then(()=> { cur.ui.play.textContent='⏸'; }).catch(()=>{});
    } else { cur.audio.pause(); cur.ui.play.textContent='▶'; }
  };
  const setSpeed = (id, rate) => {
    const cur = players.get(id); if (!cur) return;
    cur.audio.playbackRate = rate;
  };
  return { create, destroy, playToggle, setSpeed };
})();

/* Module: UI + Rendering + Interaction */
const App = (()=>{
  let state = {
    view: 'home', // home | category | favorites | settings
    currentCat: null,
    searchQuery: ''
  };

  const el = {
    views: Util.$('#views'),
    homeView: Util.$('#homeView'),
    categoryView: Util.$('#categoryView'),
    favoritesView: Util.$('#favoritesView'),
    settingsView: Util.$('#settingsView'),
    categoryGrid: Util.$('#categoryGrid'),
    homeError: Util.$('#homeError'),
    retryBtn: Util.$('#retryBtn'),
    backHome: Util.$('#backHome'),
    categoryTitle: Util.$('#categoryTitle'),
    adhkarList: Util.$('#adhkarList'),
    favoritesList: Util.$('#favoritesList'),
    noFavorites: Util.$('#noFavorites'),
    searchInput: Util.$('#searchInput'),
    searchClear: Util.$('#searchClear'),
    searchResults: Util.$('#searchResults'),
    bottomNav: Util.$('.bottom-nav'),
    themeToggle: Util.$('#themeToggle'),
    fontBtns: Util.$all('.size-btn'),
    themeSelect: Util.$('#themeSelect'),
    fontSelect: Util.$('#fontSelect'),
    notifEnable: Util.$('#notifEnable'),
    notifMorning: Util.$('#notifMorning'),
    notifEvening: Util.$('#notifEvening'),
    saveNotif: Util.$('#saveNotif'),
    notifStatus: Util.$('#notifStatus'),
    notifHelp: Util.$('#notifHelp'),
    liveRegion: Util.$('#liveRegion'),
  };

  function applyTheme() {
    const mode = Store.theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark':'light') : Store.theme;
    document.documentElement.setAttribute('data-theme', mode);
    // header icon
    const icon = Util.$('.icon-theme');
    icon.innerHTML = mode==='dark'
      ? '<path fill="currentColor" d="M12 3a9 9 0 0 0 0 18c4.97 0 9-4.03 9-9 0-4.41-3.2-8.07-7.41-8.86A7 7 0 0 1 12 3z"/>'
      : '<path fill="currentColor" d="M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.8L6.76 4.84zM1 13h3v-2H1v2zm10 10h2v-3h-2v3zm7.66-19.37l-1.41-1.41-1.8 1.79 1.41 1.41 1.8-1.79zM17.24 19.16l1.8 1.79 1.41-1.41-1.79-1.8-1.42 1.42zM20 11v2h3v-2h-3zM4.22 18.36l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8zM12 4a8 8 0 100 16 8 8 0 000-16z"/>';
  }
  function applyFont(size) {
    document.body.dataset.font = size;
    el.fontBtns.forEach(b=>b.classList.toggle('is-active', b.dataset.size===size));
  }

  function switchView(view) {
    state.view = view;
    Util.$all('.view').forEach(v => {
      if (v.id === `${view}View`) {
        v.hidden = false; v.classList.add('is-active');
        Util.setTitle(v.dataset.title);
      } else {
        v.hidden = true; v.classList.remove('is-active');
      }
    });
    Util.$all('.nav-btn', el.bottomNav).forEach(btn => btn.classList.toggle('is-active', btn.dataset.nav === (view==='category'?'home':view)));
    if (view === 'favorites') renderFavorites();
  }

  function renderCategories() {
    const cats = Data.getCategories();
    el.categoryGrid.innerHTML = '';
    cats.forEach(cat => {
      const card = document.createElement('button');
      card.className = 'card cat-card';
      card.setAttribute('aria-label', `فتح ${cat.name}`);
      card.innerHTML = `
        <div class="title">${Util.escapeHTML(cat.name)}</div>
        <div class="count">${cat.items.length} ذكر</div>
      `;
      card.addEventListener('click', () => openCategory(cat.id));
      el.categoryGrid.appendChild(card);
    });
  }

  function openCategory(catId) {
    const cat = Data.getCategoryById(catId);
    if (!cat) return;
    state.currentCat = catId;
    el.categoryTitle.textContent = cat.name;
    el.adhkarList.innerHTML = '';
    cat.items.forEach(item => el.adhkarList.appendChild(renderDhikrCard(item)));
    switchView('category');
    // Update title
    Util.setTitle(cat.name);
  }

  function renderDhikrCard(item) {
    const curCount = Store.getCount(item.id) ?? item.repeat;
    const card = document.createElement('article');
    card.className = 'card dhikr';
    card.id = `d_${item.id}`;
    card.innerHTML = `
      <div class="title">${Util.escapeHTML(item.title)}</div>
      <div class="text">${Util.escapeHTML(item.text)}</div>
      <div class="source">المصدر: ${Util.escapeHTML(item.source)}</div>
      ${item.virtue ? `<div class="virtue">${Util.escapeHTML(item.virtue)}</div>` : ``}
      <div class="controls" role="group" aria-label="التحكم">
        <div class="counter" aria-label="عدّاد التكرار" data-id="${item.id}" data-default="${item.repeat}">
          <button class="minus" aria-label="إنقاص">−</button>
          <span class="num" aria-live="polite">${Util.formatCount(curCount)}</span>
          <button class="plus" aria-label="زيادة">+</button>
          <button class="reset" aria-label="إعادة التعيين" title="إعادة">⟲</button>
        </div>
        ${item.audio ? `
        <div class="audio" data-id="${item.id}">
          <button class="play" aria-label="تشغيل/إيقاف">▶</button>
          <div class="progress" aria-label="التقدّم"><div class="bar"></div></div>
          <select class="speed" aria-label="السرعة">
            <option value="0.75">0.75x</option>
            <option value="1" selected>1x</option>
            <option value="1.25">1.25x</option>
          </select>
        </div>` : ``}
        <div class="actions">
          <button class="action-btn copy" aria-label="نسخ الذكر">نسخ</button>
          <button class="action-btn share" aria-label="مشاركة الذكر">مشاركة</button>
          <button class="action-btn fav ${Store.isFav(item.id)?'is-fav':''}" aria-label="إضافة للمفضلة">${Store.isFav(item.id)?'♥':'♡'}</button>
        </div>
      </div>
    `;
    // Counter events
    const ctr = card.querySelector('.counter');
    const num = ctr.querySelector('.num');
    let count = curCount;

    const updateNum = () => { num.textContent = Util.formatCount(count); };
    const announceDone = () => {
      Util.vibrate(70);
      card.classList.add('blink'); setTimeout(()=>card.classList.remove('blink'), 800);
      el.liveRegion.textContent = `أكملت "${item.title}"`;
    };

    ctr.querySelector('.minus').addEventListener('click', () => {
      if (count > 0) {
        count -= 1; updateNum();
        Store.setCount(item.id, count);
        if (count === 0) announceDone();
      }
    });
    ctr.querySelector('.plus').addEventListener('click', () => {
      count += 1; updateNum(); Store.setCount(item.id, count);
    });
    ctr.querySelector('.reset').addEventListener('click', () => {
      count = parseInt(ctr.dataset.default,10) || 1; updateNum();
      Store.setCount(item.id, count);
    });

    // Audio
    if (item.audio) {
      const au = card.querySelector('.audio');
      const playBtn = au.querySelector('.play');
      const bar = au.querySelector('.bar');
      const speed = au.querySelector('.speed');
      AudioCtrl.create(item.id, item.audio, { play: playBtn, bar });
      playBtn.addEventListener('click', () => AudioCtrl.playToggle(item.id));
      speed.addEventListener('change', (e)=> AudioCtrl.setSpeed(item.id, parseFloat(e.target.value)));
    }

    // Copy / Share / Fav
    card.querySelector('.copy').addEventListener('click', async ()=> {
      const payload = `${item.title}\n\n${item.text}\n\n[المصدر: ${item.source}]`;
      try {
        await navigator.clipboard.writeText(payload);
        Util.toast('تم النسخ ✅');
      } catch { Util.toast('تعذر النسخ'); }
    });
    card.querySelector('.share').addEventListener('click', async ()=> {
      const payload = { title: item.title, text: `${item.text}\n\nالمصدر: ${item.source}` };
      if (navigator.share) {
        try { await navigator.share(payload); } catch {}
      } else {
        try { await navigator.clipboard.writeText(`${payload.title}\n\n${payload.text}`); Util.toast('لا يدعم المشاركة، تم نسخ النص'); }
        catch { Util.toast('تعذر المشاركة'); }
      }
    });
    const favBtn = card.querySelector('.fav');
    favBtn.addEventListener('click', ()=> {
      if (Store.isFav(item.id)) { Store.delFav(item.id); favBtn.classList.remove('is-fav'); favBtn.textContent = '♡'; }
      else { Store.addFav(item.id); favBtn.classList.add('is-fav'); favBtn.textContent = '♥'; }
      if (state.view==='favorites') renderFavorites();
    });

    return card;
  }

  function renderFavorites() {
    const items = [];
    Data.getCategories().forEach(c => c.items.forEach(i => { if (Store.isFav(i.id)) items.push(i); }));
    el.favoritesList.innerHTML = '';
    if (!items.length) {
      el.noFavorites.hidden = false;
      return;
    }
    el.noFavorites.hidden = true;
    items.forEach(i => el.favoritesList.appendChild(renderDhikrCard(i)));
  }

  // Search
  function doSearch(q) {
    state.searchQuery = q.trim();
    const wrap = el.searchResults;
    if (!state.searchQuery) { wrap.hidden = true; wrap.innerHTML = ''; return; }
    const results = [];
    const cats = Data.getCategories();
    const qlow = state.searchQuery.toLowerCase();
    cats.forEach(cat => {
      cat.items.forEach(item => {
        const hay = [item.title, item.text, (item.tags||[]).join(' ')].join(' ').toLowerCase();
        if (hay.includes(qlow)) results.push({ cat, item });
      });
    });

    wrap.innerHTML = '';
    if (!results.length) {
      wrap.hidden = false;
      wrap.innerHTML = `<div class="search-item muted">لا توجد نتائج</div>`;
      return;
    }
    // Grouped simple list
    let lastCat = '';
    results.slice(0, 50).forEach(({cat,item}, idx) => {
      if (cat.name !== lastCat) {
        wrap.insertAdjacentHTML('beforeend', `<div class="search-group">${Util.escapeHTML(cat.name)}</div>`);
        lastCat = cat.name;
      }
      const node = document.createElement('div');
      node.className = 'search-item';
      node.innerHTML = `
        <div class="title">${Util.highlight(item.title, state.searchQuery)}</div>
        <div class="muted">${Util.highlight(item.text.slice(0, 120)+"...", state.searchQuery)}</div>
      `;
      node.addEventListener('click', () => {
        wrap.hidden = true;
        el.searchInput.blur();
        openCategory(cat.id);
        // scroll to item
        setTimeout(()=> {
          const target = document.getElementById(`d_${item.id}`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      });
      wrap.appendChild(node);
    });
    wrap.hidden = false;
  }

  // Nav
  function bindNav() {
    el.bottomNav.addEventListener('click', (e)=>{
      const btn = e.target.closest('.nav-btn'); if (!btn) return;
      const tab = btn.dataset.nav;
      if (tab === 'home') { switchView('home'); }
      if (tab === 'favorites') { switchView('favorites'); }
      if (tab === 'settings') { switchView('settings'); }
    });
    el.backHome.addEventListener('click', ()=> switchView('home'));
  }

  function bindHeader() {
    el.searchInput.addEventListener('input', (e)=> doSearch(e.target.value));
    el.searchInput.addEventListener('focus', (e)=> doSearch(e.target.value));
    el.searchClear.addEventListener('click', ()=>{
      el.searchInput.value = '';
      doSearch('');
      el.searchInput.focus();
    });
    document.addEventListener('keydown', (e)=> {
      if (e.key === 'Escape') { doSearch(''); }
    });

    // Theme toggle quick
    el.themeToggle.addEventListener('click', ()=>{
      const next = (Store.theme === 'dark') ? 'light' : (Store.theme === 'light' ? 'system' : 'dark');
      Store.saveTheme(next); applyTheme();
      Util.toast(`المظهر: ${next==='system'?'النظام':next==='dark'?'داكن':'فاتح'}`);
      el.themeSelect.value = next;
    });

    // Font buttons
    el.fontBtns.forEach(b => b.addEventListener('click', ()=>{
      Store.saveFont(b.dataset.size); applyFont(Store.font);
    }));
  }

  // Settings bind
  function bindSettings() {
    // Reflect saved
    el.themeSelect.value = Store.theme;
    el.fontSelect.value = Store.font;
    el.notifEnable.checked = !!Store.notif.enabled;
    el.notifMorning.value = Store.notif.morning || '06:00';
    el.notifEvening.value = Store.notif.evening || '18:00';
    applyTheme(); applyFont(Store.font);

    el.themeSelect.addEventListener('change', (e)=> { Store.saveTheme(e.target.value); applyTheme(); });
    el.fontSelect.addEventListener('change', (e)=> { Store.saveFont(e.target.value); applyFont(Store.font); });

    el.saveNotif.addEventListener('click', async ()=>{
      const cfg = { enabled: el.notifEnable.checked, morning: el.notifMorning.value, evening: el.notifEvening.value };
      if (cfg.enabled) {
        if (!('Notification' in window)) {
          el.notifStatus.textContent = 'المتصفح لا يدعم الإشعارات.'; el.notifHelp.hidden = false; return;
        }
        let perm = Notification.permission;
        if (perm !== 'granted') perm = await Notification.requestPermission();
        if (perm !== 'granted') { el.notifHelp.hidden = false; el.notifStatus.textContent = 'لم يتم منح الإذن.'; return; }
        el.notifHelp.hidden = true;
        Notifier.schedule(cfg);
        el.notifStatus.textContent = 'تم حفظ إعدادات التذكير.';
      } else {
        Notifier.clear();
        el.notifStatus.textContent = 'تم إيقاف التذكيرات.';
      }
      Store.saveNotif(cfg);
    });
  }

  function initThemeFont() { applyTheme(); applyFont(Store.font); }

  async function init() {
    bindNav(); bindHeader(); bindSettings(); initThemeFont();
    // Load JSON
    try {
      await Data.fetchData();
      renderCategories();
      el.homeError.hidden = true;
      if (Store.notif.enabled) Notifier.schedule(Store.notif);
    } catch (e) {
      console.error(e);
      el.homeError.hidden = false;
      el.retryBtn.addEventListener('click', ()=> location.reload());
    }

    // PWA SW
    if ('serviceWorker' in navigator) {
      try { await navigator.serviceWorker.register('service-worker.js'); } catch {}
    }
  }

  return { init, openCategory, switchView };
})();

/* Module: Notifier (best-effort while app is open) */
const Notifier = (()=> {
  let timers = [];
  const parseToMs = (hhmm) => {
    const [h,m] = hhmm.split(':').map(Number);
    const now = new Date(); const t = new Date();
    t.setHours(h, m, 0, 0);
    if (t.getTime() <= now.getTime()) t.setDate(t.getDate()+1);
    return t.getTime() - now.getTime();
  };
  const once = (label) => {
    try {
      if (Notification.permission === 'granted') {
        new Notification('تذكير الأذكار', { body: `حان وقت أذكار ${label}.`, icon: 'favicon.svg' });
      } else {
        // fallback
        Util.toast(`تذكير: أذكار ${label}`);
      }
    } catch { Util.toast(`تذكير: أذكار ${label}`); }
  };
  const schedule = (cfg) => {
    clear();
    if (!cfg.enabled) return;
    timers.push(setTimeout(()=>{ once('الصباح'); schedule(cfg); }, parseToMs(cfg.morning)));
    timers.push(setTimeout(()=>{ once('المساء'); schedule(cfg); }, parseToMs(cfg.evening)));
  };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  return { schedule, clear };
})();

/* Boot */
window.addEventListener('DOMContentLoaded', App.init);