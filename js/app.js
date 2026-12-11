/**
 * SMZ Coaches V2 — App Entry Point
 *
 * Wires together: Router → State → Page Renderers
 * This file should remain thin. Logic belongs in its own module.
 */

// ── Utility: escape HTML to prevent XSS ───────────────────────────
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Render the navigation ──────────────────────────────────────────
function renderNav(route) {
  const favCount = State.getFavoriteIds().size;
  const tabs = [
    { hash: '#home',      label: 'Home',                      screen: 'home',      short: 'Home',     icon: 'home'    },
    { hash: '#games',     label: 'Games',                     screen: 'games',     short: 'Games',    icon: 'games'   },
    { hash: '#programs',  label: 'Programs',                  screen: 'programs',  short: 'Programs', icon: 'programs' },
    { hash: '#cards',     label: 'Power Cards',               screen: 'cards',     short: 'Cards',    icon: 'card'    },
    { hash: '#crystals',  label: 'Power Crystals',             screen: 'crystals',  short: 'Crystals', icon: 'crystal' },
    { hash: '#cardvault', label: 'Card Vault',                 screen: 'cardvault', short: 'Vault',    icon: 'vault'   },
    { hash: '#favorites', label: `★ Favorites (${favCount})`, screen: 'favorites', short: 'Favorites', icon: 'star'   },
  ];

  const activeScreen = (route.screen === 'detail' || route.screen === 'hud') ? 'games' : route.screen;

  return `
    <nav class="nav">
      <a class="nav-logo" href="#home" aria-label="Super Moverz Home">
        <img class="nav-logo-shield" src="img/smz_emblem_sm.png" alt="" />
        <span class="nav-logo-word"><span class="nav-logo-super">SUPER</span> <span class="nav-logo-moverz">MOVERZ</span></span>
      </a>
      <div class="nav-tabs" role="navigation" aria-label="Main navigation">
        ${tabs.map(t => `
          <a href="${t.hash}"
             class="nav-tab ${activeScreen === t.screen ? 'active' : ''}"
             aria-current="${activeScreen === t.screen ? 'page' : 'false'}">
            ${t.label}
          </a>
        `).join('')}
      </div>
    </nav>

    <!-- Phone-only bottom tab bar (shown under 720px wide) -->
    <nav class="tabbar" aria-label="Main navigation">
      ${tabs.map(t => `
        <a href="${t.hash}"
           class="tabbar-item ${activeScreen === t.screen ? 'active' : ''}"
           aria-current="${activeScreen === t.screen ? 'page' : 'false'}">
          ${TABBAR_ICONS[t.icon]}
          <span>${t.short}</span>
          ${t.icon === 'star' && favCount ? `<i class="tabbar-count">${favCount}</i>` : ''}
        </a>
      `).join('')}
    </nav>
  `;
}

// Line icons for the phone tab bar
const TABBAR_ICONS = {
  home:    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
  games:   '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  programs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18c3-1 4-5 8-5s5 4 8 3"/><circle cx="4" cy="18" r="1.6"/><circle cx="12" cy="13" r="1.6"/><circle cx="20" cy="16" r="1.6"/><path d="M12 9V4l4 1.6-4 1.6"/></svg>',
  card:    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8M12 11l1.5 3h-3z"/></svg>',
  crystal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l-1.5 6L12 21M15 3l1.5 6L12 21"/></svg>',
  vault:   '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5V7M15.5 12H17M12 15.5V17M8.5 12H7"/></svg>',
  star:    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
};

// ── Render the current page based on route ─────────────────────────
function renderPage(route) {
  switch (route.screen) {
    case 'home':      return renderHome();
    case 'games':     return renderLibrary();
    case 'favorites': return renderFavorites();
    case 'cards':     return renderCards();
    case 'crystals':  return renderCrystals();
    case 'cardvault': return renderCardVault();
    case 'programs':  return renderPrograms();
    case 'detail':    return ''; // async — renderDetail writes directly to #main-content
    case 'hud':       return ''; // async — renderHud writes directly to #main-content
    default:          return renderHome();
  }
}

// ── Loading Screen ─────────────────────────────────────────────────
function showLoadingScreen() {
  const existing = document.getElementById('smz-loader');
  if (existing) existing.remove();

  const loader = document.createElement('div');
  loader.className = 'loader-screen';
  loader.id = 'smz-loader';
  loader.innerHTML = `
    <div class="loader-scene">
      <div class="loader-card" id="loader-card">
        <div class="loader-card-face loader-card-front"></div>
        <div class="loader-card-face loader-card-back"></div>
        <div class="loader-card-edge loader-card-edge-left"></div>
        <div class="loader-card-edge loader-card-edge-right"></div>
        <div class="loader-card-sheen"></div>
      </div>
    </div>
    <div class="loader-text" id="loader-text">POWER CARDS</div>
    <button class="loader-skip" id="loader-skip">TAP TO ENTER</button>
  `;

  document.body.appendChild(loader);

  const card = document.getElementById('loader-card');
  const frontFace = card.querySelector('.loader-card-front');
  const backFace = card.querySelector('.loader-card-back');
  const sheen = card.querySelector('.loader-card-sheen');

  // Cycle the front face through the 5 tier cards so the loading screen
  // shows off the collection instead of one static design. This only
  // ever touches backgroundImage -- never the opacity/rotation that
  // drag-to-flip owns -- so it can run continuously (even mid-drag, or
  // while the back is the one showing) without fighting interaction.
  const LOADER_FRONTS = (typeof CARD_ASSETS !== 'undefined' && CARD_ASSETS.loaderShowcase) || [];
  let frontCycleIndex = 0;
  function applyFrontImage(i) {
    if (!LOADER_FRONTS.length) return;
    frontFace.style.backgroundImage = 'url("' + LOADER_FRONTS[i % LOADER_FRONTS.length] + '")';
  }
  applyFrontImage(frontCycleIndex);

  // currentRotation is a REAL rotateY angle applied straight to the
  // card, so dragging gets true perspective foreshortening for free.
  // Which face is opaque is driven separately (by angle), never by
  // backface-visibility, so there's nothing here for Safari to get
  // wrong.
  let currentRotation = -180; // front showing, matches end of cardReveal
  let isDragging = false;
  let startX = 0;
  let startRotation = 0;
  let floatTimeout = null;

  function isFrontShowing(rotation) {
    const mod = ((rotation % 360) + 360) % 360;
    return mod > 90 && mod < 270;
  }

  // Keeps face opacity in sync with whatever angle the card is
  // currently at (auto-spin or manual drag -- both funnel through
  // here), and advances to the next showcase card at the exact
  // instant the front swings back into view, never mid-turn.
  let wasFrontShowing = true;
  function syncFacesToRotation() {
    const showFront = isFrontShowing(currentRotation);
    frontFace.style.opacity = showFront ? '1' : '0';
    backFace.style.opacity = showFront ? '0' : '1';
    if (showFront && !wasFrontShowing) {
      frontCycleIndex++;
      applyFrontImage(frontCycleIndex);
    }
    wasFrontShowing = showFront;
  }

  // Auto-spin (rAF-driven, same direct-transform approach dragging
  // already uses): hold still on the front for a beat, then spin on to
  // the next front-facing rest angle at a constant rate, then hold
  // again -- runs forever once started; simply no-ops while a drag is
  // in progress rather than stopping/restarting, so handing control
  // back after a release is instant.
  const HOLD_MS = 2200;             // how long each card lingers front-and-center
  const SPIN_MS_PER_REV = 4200;     // unchanged spin speed: one full 360 at this rate
  let autoSpinHandle = null;
  let spinPhase = 'hold';           // 'hold' | 'spin'
  let phaseStartTime = null;
  let spinStartRotation = 0;
  let spinTargetRotation = 0;

  // Front rest angles are every 360deg starting at -180 (i.e. R = 180 -
  // 360n). Returns the next one strictly below `current`, since
  // rotation only ever decreases here.
  function nextFrontRestAngle(current) {
    // Must be STRICTLY less than current -- Math.ceil alone returns
    // `current` right back when it's already exactly on a rest angle
    // (true every time this runs, since spins only ever start there),
    // which collapsed the spin to a zero-length no-op.
    const n = Math.floor((180 - current) / 360) + 1;
    return 180 - 360 * n;
  }

  function beginHold() {
    spinPhase = 'hold';
    phaseStartTime = null;
  }
  function beginSpin() {
    spinPhase = 'spin';
    phaseStartTime = null;
    spinStartRotation = currentRotation;
    spinTargetRotation = nextFrontRestAngle(currentRotation);
  }

  function autoSpinTick(now) {
    if (isDragging) {
      phaseStartTime = null; // avoid a time-delta jump once dragging ends
      autoSpinHandle = requestAnimationFrame(autoSpinTick);
      return;
    }
    if (phaseStartTime == null) phaseStartTime = now;
    const elapsed = now - phaseStartTime;

    if (spinPhase === 'hold') {
      if (elapsed >= HOLD_MS) beginSpin();
    } else {
      const totalDeg = spinStartRotation - spinTargetRotation; // always positive
      const durationMs = (totalDeg / 360) * SPIN_MS_PER_REV;
      const progress = Math.min(elapsed / durationMs, 1);
      currentRotation = spinStartRotation - totalDeg * progress;
      card.style.transform = `rotateY(${currentRotation}deg)`;
      syncFacesToRotation();
      if (progress >= 1) {
        currentRotation = spinTargetRotation; // land exactly, no float drift
        card.style.transform = `rotateY(${currentRotation}deg)`;
        syncFacesToRotation();
        beginHold();
      }
    }
    autoSpinHandle = requestAnimationFrame(autoSpinTick);
  }
  function startAutoSpin() {
    if (autoSpinHandle == null) autoSpinHandle = requestAnimationFrame(autoSpinTick);
  }
  function stopAutoSpin() {
    if (autoSpinHandle != null) { cancelAnimationFrame(autoSpinHandle); autoSpinHandle = null; }
  }

  // After the reveal animation completes, hand off from the one-shot
  // CSS reveal to the continuous auto-spin loop.
  floatTimeout = setTimeout(() => {
    if (!isDragging) {
      currentRotation = -180; // front is showing after the reveal
      card.style.animation = 'none';
      frontFace.style.animation = 'none';
      backFace.style.animation = 'none';
      card.style.transform = `rotateY(${currentRotation}deg)`;
      frontFace.style.opacity = '1';
      backFace.style.opacity = '0';
      wasFrontShowing = true;
      beginHold();
    }
    startAutoSpin();
  }, 9500);

  // ── Drag to rotate ──────────────────────────────────────────────
  function getClientX(e) {
    return e.touches ? e.touches[0].clientX : e.clientX;
  }

  function onDragStart(e) {
    isDragging = true;
    startX = getClientX(e);
    startRotation = currentRotation;
    card.classList.remove('floating', 'floating-back');
    card.classList.add('dragging');

    // Freeze whatever is currently showing (whether mid-reveal-animation
    // or already floating) as explicit inline values, then kill the
    // animations so dragging takes over cleanly with no jump.
    const frontOpacity = getComputedStyle(frontFace).opacity;
    const backOpacity = getComputedStyle(backFace).opacity;
    card.style.animation = 'none';
    frontFace.style.animation = 'none';
    backFace.style.animation = 'none';
    sheen.style.animation = 'none';
    sheen.style.opacity = '0';
    card.style.transform = `rotateY(${currentRotation}deg)`;
    frontFace.style.opacity = frontOpacity;
    backFace.style.opacity = backOpacity;

    e.preventDefault();
  }

  function onDragMove(e) {
    if (!isDragging) return;
    const deltaX = getClientX(e) - startX;
    currentRotation = startRotation - deltaX * 0.5;
    card.style.transform = `rotateY(${currentRotation}deg)`;

    syncFacesToRotation();

    e.preventDefault();
  }

  function onDragEnd() {
    if (!isDragging) return;
    isDragging = false;
    card.classList.remove('dragging');

    // Snap to the nearest face — always take the shortest path from
    // wherever the drag currently is. (The old version re-derived a
    // "base" from scratch each time, which after a couple of drags
    // could land a full 360deg away from the current angle, making it
    // visibly spin all the way around again before landing.)
    const mod = ((currentRotation % 360) + 360) % 360;
    const snapToFront = mod > 90 && mod < 270;
    const targetMod = snapToFront ? 180 : 0;
    let delta = targetMod - mod;
    if (delta > 180) delta -= 360;
    if (delta <= -180) delta += 360;
    const targetRotation = currentRotation + delta;

    card.style.transition = 'transform 0.4s cubic-bezier(0.23, 1, 0.32, 1)';
    frontFace.style.transition = 'opacity 0.15s ease';
    backFace.style.transition = 'opacity 0.15s ease';
    card.style.transform = `rotateY(${targetRotation}deg)`;
    frontFace.style.opacity = snapToFront ? '1' : '0';
    backFace.style.opacity = snapToFront ? '0' : '1';
    currentRotation = targetRotation;

    wasFrontShowing = snapToFront;

    setTimeout(() => {
      card.style.transition = '';
      frontFace.style.transition = '';
      backFace.style.transition = '';
      // Auto-spin kept running the whole time (it no-ops during a
      // drag); once the release settles, pick the phase back up here.
      if (snapToFront) beginHold(); else beginSpin();
    }, 420);
  }

  // Mouse events
  card.addEventListener('mousedown', onDragStart);
  window.addEventListener('mousemove', onDragMove);
  window.addEventListener('mouseup', onDragEnd);

  // Touch events
  card.addEventListener('touchstart', onDragStart, { passive: false });
  window.addEventListener('touchmove', onDragMove, { passive: false });
  window.addEventListener('touchend', onDragEnd);

  // ── Dismiss ─────────────────────────────────────────────────────
  function dismiss() {
    clearTimeout(floatTimeout);
    stopAutoSpin();
    window.removeEventListener('mousemove', onDragMove);
    window.removeEventListener('mouseup', onDragEnd);
    window.removeEventListener('touchmove', onDragMove);
    window.removeEventListener('touchend', onDragEnd);
    loader.classList.add('fade-out');
    setTimeout(() => loader.remove(), 800);
  }

  document.getElementById('loader-skip').addEventListener('click', e => {
    e.stopPropagation();
    dismiss();
  });
}

// ── Main render function ───────────────────────────────────────────
function render(route) {
  const app = document.getElementById('app');
  if (!app) return;

  // Power Crystals paints this same backdrop itself inside its own
  // full-bleed iframe, so the shell's copy is switched off there to avoid
  // showing it twice. Card Vault keeps the shell's copy showing too — the
  // doubled-up look there was requested on purpose.
  document.body.classList.toggle('app-bg-off', route.screen === 'crystals');

  app.innerHTML = `
    ${renderNav(route)}
    <main class="page" id="main-content">
      ${renderPage(route)}
    </main>
  `;

  // Attach event delegation after every render
  attachEvents();

  // Attach search input handler if on library screen
  attachSearchHandler();

  // Games page: load the spotlight card's equipment list
  if (route.screen === 'games' && typeof gsLoadEquipment === 'function') gsLoadEquipment();

  // Attach cards events if on cards screen
  if (route.screen === 'cards') {
    attachCardsEvents();
  }

  // Show loading screen when entering cards for the first time
  if (route.screen === 'cards' && !window._cardsLoadShown) {
    window._cardsLoadShown = true;
    showLoadingScreen();
  }

  // Trigger async detail render if on detail screen
  if (route.screen === 'detail' && route.id) {
    renderDetail(route.id);
  }

  // Field HUD (live game screen)
  if (route.screen === 'hud' && typeof renderHud === 'function') {
    renderHud(route.id);
  }

  // Scroll to top on route change
  window.scrollTo(0, 0);
}

// ── Event delegation ───────────────────────────────────────────────
function attachEvents() {
  const app = document.getElementById('app');
  if (!app) return;

  app.addEventListener('click', handleClick, { once: true });
}

function handleClick(e) {
  // Re-attach after each click (once:true removes it automatically)
  const app = document.getElementById('app');
  if (app) app.addEventListener('click', handleClick, { once: true });

  // Favorite button
  const favBtn = e.target.closest('[data-fav]');
  if (favBtn) {
    e.stopPropagation();
    const id = favBtn.dataset.fav;
    State.toggleFavorite(id);
    render(State.getRoute());
    return;
  }

  // Games page: crystal buttons, shelf cards and card flips
  const gsEl = e.target.closest('[data-gs]');
  if (gsEl && typeof handleGameSelect === 'function') {
    handleGameSelect(gsEl);
    return;
  }

  // Game card or open button → navigate to detail
  const gameEl = e.target.closest('[data-game]');
  if (gameEl) {
    const id = gameEl.dataset.game;
    Router.navigate(`#game/${id}`);
    return;
  }

  // Stat card nav buttons
  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    Router.navigate(`#${navBtn.dataset.nav}`);
    return;
  }

  // Filter buttons
  const filterBtn = e.target.closest('[data-filter]');
  if (filterBtn) {
    const key   = filterBtn.dataset.filter;
    const value = filterBtn.dataset.value || '';

    if (key === 'clear') {
      State.clearFilters();
      State.setQuery('');
    } else if (key === 'favOnly') {
      State.setFilter('favOnly', value || null);
    } else {
      State.setFilter(key, value || null);
    }
    render(State.getRoute());

    // Restore search input focus if search was active
    const searchInput = document.getElementById('lib-search');
    if (searchInput) searchInput.focus();
    return;
  }
}

// ── Search input handler ───────────────────────────────────────────
function attachSearchHandler() {
  const input = document.getElementById('lib-search');
  if (!input) return;

  input.addEventListener('input', e => {
    State.setQuery(e.target.value);
    render(State.getRoute());

    // Restore focus and cursor position after re-render
    const newInput = document.getElementById('lib-search');
    if (newInput) {
      newInput.focus();
      newInput.setSelectionRange(newInput.value.length, newInput.value.length);
    }
  });
}

// ── Bootstrap ──────────────────────────────────────────────────────
async function init() {
  // Load the game index first so the library has data
  await Data.loadIndex();

  // Update state and re-render on every route change
  Router.onChange(route => {
    State.setRoute(route);
    render(route);
  });

  // Start the router (fires initial render)
  Router.init();
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);

// Programs page asks for the whole screen while the season recap is open
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.smz !== 'recap') return;
  document.body.classList.toggle('recap-open', !!e.data.open);
});
window.addEventListener('hashchange', () => document.body.classList.remove('recap-open'));
