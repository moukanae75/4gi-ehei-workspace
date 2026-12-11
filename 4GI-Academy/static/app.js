import {
  api,
  bindCopyButtons,
  escapeHtml,
  formatSeconds,
  renderCodeBlock,
  resourceFileUrl,
  showToast,
} from './js/api.js';
import { renderDashboard } from './js/dashboard.js';
import { renderTimetable } from './js/timetable.js';
import { renderModuleView } from './js/module_view.js';
import { renderTechDojo } from './js/tech_dojo.js';
import { renderGlossary } from './js/glossary.js';
import { renderJournal } from './js/journal.js';

const state = {
  view: 'dashboard',
  modules: [],
  timetable: {},
  stats: {},
  activeModuleId: null,
  activeModuleTab: 'tutor',
  initialStepId: null,
  semesterFilter: 'ALL',
  theme: localStorage.getItem('4gi_theme') || 'dark',
  pomo: {
    durationSec: 25 * 60,
    remainingSec: 25 * 60,
    running: false,
    timerId: null,
  },
  lightbox: {
    scale: 1,
    rotate: 0,
  },
};

function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('4gi_theme', state.theme);
  const icon = document.getElementById('theme-icon');
  const label = document.getElementById('theme-label');
  if (icon) icon.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  if (label) label.textContent = state.theme === 'dark' ? 'فاتح' : 'داكن';
}

function updateSidebarStats() {
  const streakEl = document.getElementById('sidebar-streak');
  const minsEl = document.getElementById('sidebar-minutes');
  const streak = Number(state.stats.streak_days ?? state.stats.streak ?? 0);
  const mins = Number(state.stats.total_minutes ?? state.stats.study_minutes ?? 0);
  if (streakEl) streakEl.textContent = `${streak} أيام`;
  if (minsEl) minsEl.textContent = `${mins} د`;
}

function renderSidebarModules() {
  const list = document.getElementById('sidebar-module-list');
  if (!list) return;
  list.innerHTML = state.modules
    .map((m) => {
      const id = m.id || m.module_id;
      const sem = String(m.semester || 'S1').toUpperCase();
      const title = m.title_ar || m.name_ar || m.title_fr || id;
      const isActive = state.view === 'module' && state.activeModuleId === id;
      return `
        <button class="sidebar-mod-btn ${isActive ? 'active' : ''}" data-mod-id="${escapeHtml(id)}" type="button">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(title)}</span>
          <span class="sidebar-mod-badge">${escapeHtml(sem)}</span>
        </button>
      `;
    })
    .join('');

  list.querySelectorAll('.sidebar-mod-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModule(btn.dataset.modId, 'tutor');
      closeMobileSidebar();
    });
  });

  const activePill = document.getElementById('sidebar-active-module-pill');
  if (activePill) {
    const activeMod = state.modules.find((m) => (m.id || m.module_id) === state.activeModuleId);
    if (activeMod) {
      activePill.textContent = activeMod.semester || 'S1';
      activePill.classList.remove('hidden');
    } else {
      activePill.classList.add('hidden');
    }
  }
}

function updateNavActive() {
  document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === state.view);
  });
  renderSidebarModules();
}

function closeMobileSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.add('hidden');
}

function openMobileSidebar() {
  document.getElementById('sidebar')?.classList.add('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('hidden');
}

// Global Lightbox
function openLightbox(url, caption = '') {
  const modal = document.getElementById('global-lightbox');
  const img = document.getElementById('lightbox-img');
  const cap = document.getElementById('lightbox-caption');
  const dl = document.getElementById('lb-download');
  if (!modal || !img) return;
  state.lightbox = { scale: 1, rotate: 0 };
  img.src = url;
  img.alt = caption;
  img.style.transform = 'scale(1) rotate(0deg)';
  if (cap) cap.textContent = caption;
  if (dl) dl.href = url;
  modal.classList.remove('hidden');
}

function updateLightboxTransform() {
  const img = document.getElementById('lightbox-img');
  if (img) {
    img.style.transform = `scale(${state.lightbox.scale}) rotate(${state.lightbox.rotate}deg)`;
  }
}

function setupLightbox() {
  const modal = document.getElementById('global-lightbox');
  const close = () => modal?.classList.add('hidden');
  document.getElementById('lb-close')?.addEventListener('click', close);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.getElementById('lb-zoom-in')?.addEventListener('click', () => {
    state.lightbox.scale = Math.min(3, state.lightbox.scale + 0.25);
    updateLightboxTransform();
  });
  document.getElementById('lb-zoom-out')?.addEventListener('click', () => {
    state.lightbox.scale = Math.max(0.4, state.lightbox.scale - 0.25);
    updateLightboxTransform();
  });
  document.getElementById('lb-rotate')?.addEventListener('click', () => {
    state.lightbox.rotate = (state.lightbox.rotate + 90) % 360;
    updateLightboxTransform();
  });
  document.getElementById('lb-reset')?.addEventListener('click', () => {
    state.lightbox = { scale: 1, rotate: 0 };
    updateLightboxTransform();
  });
}

// Global Quick Preview Modal
async function openPreviewModal(relPath) {
  const modal = document.getElementById('global-preview-modal');
  const titleEl = document.getElementById('preview-modal-title');
  const rawEl = document.getElementById('preview-modal-raw');
  const bodyEl = document.getElementById('preview-modal-body');
  if (!modal || !bodyEl) return;

  const ext = String(relPath.split('.').pop() || '').toLowerCase();
  const url = resourceFileUrl(relPath);

  if (['png', 'jpg', 'jpeg', 'jfif', 'gif', 'webp', 'svg'].includes(ext)) {
    openLightbox(url, relPath);
    return;
  }

  if (titleEl) titleEl.textContent = relPath.split('/').pop() || relPath;
  if (rawEl) rawEl.href = url;
  modal.classList.remove('hidden');

  if (ext === 'pdf') {
    bodyEl.innerHTML = `<iframe class="viewer-frame" src="${escapeHtml(url)}" title="${escapeHtml(relPath)}"></iframe>`;
    return;
  }

  bodyEl.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>جاري تحميل المعاينة...</p></div>`;
  try {
    const data = await api.previewResource(relPath, 1, 25);
    if (Array.isArray(data.slides) && data.slides.length) {
      bodyEl.innerHTML = data.slides
        .map(
          (sl, i) => `
          <div class="slot-card" style="margin-bottom:10px;">
            <span class="slot-time">Slide ${sl.slide || i + 1}</span>
            <pre style="white-space:pre-wrap;font-family:inherit;direction:ltr;text-align:left;">${escapeHtml(sl.text || '')}</pre>
          </div>`
        )
        .join('');
    } else if (Array.isArray(data.pages) && data.pages.length) {
      bodyEl.innerHTML = data.pages
        .map(
          (p, i) => `
          <div class="slot-card" style="margin-bottom:10px;">
            <span class="slot-time">Page ${p.page || i + 1}</span>
            <pre style="white-space:pre-wrap;font-family:inherit;direction:ltr;text-align:left;">${escapeHtml(p.text || '')}</pre>
          </div>`
        )
        .join('');
    } else if (Array.isArray(data.paragraphs) && data.paragraphs.length) {
      bodyEl.innerHTML = `<div class="slot-card" dir="ltr" style="text-align:left;">${data.paragraphs
        .map((p) => `<p style="margin-bottom:6px;">${escapeHtml(typeof p === 'string' ? p : p.text || '')}</p>`)
        .join('')}</div>`;
    } else if (Array.isArray(data.cells) && data.cells.length) {
      bodyEl.innerHTML = data.cells
        .map((c, i) => {
          const src = Array.isArray(c.source) ? c.source.join('') : c.source || c.text || '';
          return renderCodeBlock(src, c.cell_type === 'markdown' ? 'markdown' : 'python', `Cell ${i + 1}`);
        })
        .join('');
    } else {
      bodyEl.innerHTML = renderCodeBlock(data.text || 'لا يوجد محتوى نصي', ext || 'text');
    }
    bindCopyButtons(bodyEl);
  } catch (err) {
    bodyEl.innerHTML = `<div class="slot-card">تعذرت المعاينة: ${escapeHtml(err.message)}</div>`;
  }
}

function setupPreviewModal() {
  const modal = document.getElementById('global-preview-modal');
  const close = () => modal?.classList.add('hidden');
  document.getElementById('preview-modal-close')?.addEventListener('click', close);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
}

// Global Pomodoro
function setupPomodoro() {
  const disp = document.getElementById('pomo-display');
  const toggleBtn = document.getElementById('pomo-toggle-btn');
  const resetBtn = document.getElementById('pomo-reset-btn');
  const logBtn = document.getElementById('pomo-log-btn');

  const syncDisplay = () => {
    if (disp) disp.textContent = formatSeconds(state.pomo.remainingSec);
    if (toggleBtn) toggleBtn.textContent = state.pomo.running ? '⏸' : '▶';
  };

  const logMinutes = async (mins) => {
    try {
      const res = await api.pomodoroLog(state.activeModuleId || 'general', mins);
      if (res?.stats) {
        state.stats = res.stats;
      } else {
        state.stats.total_minutes = Number(state.stats.total_minutes || 0) + mins;
      }
      updateSidebarStats();
      showToast(`🍅 تم تسجيل ${mins} دقيقة دراسة!`, 'success');
    } catch (err) {
      showToast(`تعذر تسجيل الجلسة: ${err.message}`, 'error');
    }
  };

  toggleBtn?.addEventListener('click', () => {
    if (state.pomo.running) {
      clearInterval(state.pomo.timerId);
      state.pomo.running = false;
      state.pomo.timerId = null;
    } else {
      state.pomo.running = true;
      state.pomo.timerId = setInterval(() => {
        state.pomo.remainingSec = Math.max(0, state.pomo.remainingSec - 1);
        syncDisplay();
        if (state.pomo.remainingSec === 0) {
          clearInterval(state.pomo.timerId);
          state.pomo.running = false;
          state.pomo.timerId = null;
          state.pomo.remainingSec = state.pomo.durationSec;
          syncDisplay();
          logMinutes(25);
        }
      }, 1000);
    }
    syncDisplay();
  });

  resetBtn?.addEventListener('click', () => {
    clearInterval(state.pomo.timerId);
    state.pomo.running = false;
    state.pomo.timerId = null;
    state.pomo.remainingSec = state.pomo.durationSec;
    syncDisplay();
  });

  logBtn?.addEventListener('click', () => logMinutes(5));
  syncDisplay();
}

// Global Search
function setupGlobalSearch() {
  const input = document.getElementById('global-search-input');
  const dropdown = document.getElementById('global-search-results');
  if (!input || !dropdown) return;

  let timer = null;

  const renderHits = (data) => {
    const items = [];
    for (const m of data.modules || []) {
      items.push({
        kind: 'مادة',
        title: m.title_ar || m.title_fr || m.id,
        sub: m.title_fr || '',
        action: () => openModule(m.id || m.module_id, 'tutor'),
      });
    }
    for (const s of data.steps || []) {
      items.push({
        kind: 'درس',
        title: s.title_ar || s.title_fr || s.step_id,
        sub: s.module_id || '',
        action: () => openModule(s.module_id, 'tutor', s.step_id || s.id),
      });
    }
    for (const r of data.resources || []) {
      items.push({
        kind: 'ملف',
        title: r.name || r.rel_path,
        sub: r.rel_path || '',
        action: () => openPreviewModal(r.rel_path || r.path),
      });
    }
    for (const g of data.glossary || []) {
      items.push({
        kind: 'مصطلح',
        title: `${g.fr || ''} — ${g.ar || ''}`,
        sub: g.module || '',
        action: () => navigate('glossary'),
      });
    }
    for (const d of data.dojo || data.labs || []) {
      items.push({
        kind: 'مختبر',
        title: d.title_ar || d.title_fr || d.id,
        sub: d.track_id || '',
        action: () => navigate('dojo'),
      });
    }
    for (const j of data.journal || []) {
      items.push({
        kind: 'سجل الأخطاء',
        title: j.title || '',
        sub: j.language_tag || j.module_id || '',
        action: () => navigate('journal'),
      });
    }

    if (items.length === 0) {
      dropdown.innerHTML = `<div class="section-subtitle" style="padding:10px;">لا توجد نتائج مطابقة.</div>`;
    } else {
      dropdown.innerHTML = items
        .slice(0, 15)
        .map(
          (it, idx) => `
          <button class="search-result-item" data-hit-idx="${idx}" type="button">
            <div style="min-width:0;">
              <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(it.title)}</div>
              ${it.sub ? `<div class="section-subtitle" dir="ltr" style="font-size:0.74rem;text-align:right;">${escapeHtml(it.sub)}</div>` : ''}
            </div>
            <span class="search-kind-tag">${escapeHtml(it.kind)}</span>
          </button>
        `
        )
        .join('');

      dropdown.querySelectorAll('.search-result-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hit = items[Number(btn.dataset.hitIdx)];
          dropdown.classList.add('hidden');
          if (hit) hit.action();
        });
      });
    }
    dropdown.classList.remove('hidden');
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) {
      dropdown.classList.add('hidden');
      return;
    }
    timer = setTimeout(async () => {
      try {
        const res = await api.search(q);
        renderHits(res);
      } catch {
        dropdown.classList.add('hidden');
      }
    }, 220);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      dropdown.classList.add('hidden');
    }
  });
}

async function refreshModulesList() {
  try {
    const mods = await api.modules();
    if (Array.isArray(mods)) {
      state.modules = mods;
    } else if (Array.isArray(mods?.modules)) {
      state.modules = mods.modules;
    }
    renderSidebarModules();
  } catch {
    // Keep existing list
  }
}

function openModule(moduleId, tab = 'tutor', stepId = null) {
  state.activeModuleId = moduleId;
  state.activeModuleTab = tab;
  state.initialStepId = stepId;
  navigate('module');
}

function navigate(viewName) {
  state.view = viewName;
  updateNavActive();
  const main = document.getElementById('main-view');
  if (!main) return;

  const ctx = {
    modules: state.modules,
    timetable: state.timetable,
    stats: state.stats,
    activeModuleId: state.activeModuleId,
    activeTab: state.activeModuleTab,
    initialStepId: state.initialStepId,
    semesterFilter: state.semesterFilter,
    onNavigate: navigate,
    onOpenModule: openModule,
    onTabChange: (tab) => {
      state.activeModuleTab = tab;
    },
    onOpenLightbox: openLightbox,
    onOpenPreviewModal: openPreviewModal,
    refreshModules: refreshModulesList,
  };

  if (viewName === 'dashboard') {
    renderDashboard(main, ctx);
  } else if (viewName === 'timetable') {
    renderTimetable(main, ctx);
  } else if (viewName === 'module') {
    renderModuleView(main, ctx);
    state.initialStepId = null;
  } else if (viewName === 'dojo') {
    renderTechDojo(main, ctx);
  } else if (viewName === 'glossary') {
    renderGlossary(main, ctx);
  } else if (viewName === 'journal') {
    renderJournal(main, ctx);
  }
}

async function init() {
  applyTheme(state.theme);
  setupLightbox();
  setupPreviewModal();
  setupPomodoro();
  setupGlobalSearch();

  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('open-sidebar-btn')?.addEventListener('click', openMobileSidebar);
  document.getElementById('close-sidebar-btn')?.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

  document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.view);
      closeMobileSidebar();
    });
  });

  try {
    const boot = await api.bootstrap();
    state.modules = Array.isArray(boot.modules) ? boot.modules : [];
    state.timetable = boot.timetable || {};
    state.stats = boot.stats || {};
    if (!state.activeModuleId && state.modules.length > 0) {
      state.activeModuleId = state.modules[0].id || state.modules[0].module_id;
    }
    updateSidebarStats();
    renderSidebarModules();
    navigate('dashboard');
  } catch (err) {
    const main = document.getElementById('main-view');
    if (main) {
      main.innerHTML = `
        <div class="glass-card" style="text-align:center;padding:32px;">
          <h3 style="color:var(--danger);margin-bottom:8px;">⚠️ تعذر الاتصال بخادم الأكاديمية</h3>
          <p class="section-subtitle">${escapeHtml(err.message)}</p>
          <button class="btn-primary" style="margin-top:14px;" onclick="location.reload()" type="button">إعادة المحاولة</button>
        </div>
      `;
    }
  }
}

init();
