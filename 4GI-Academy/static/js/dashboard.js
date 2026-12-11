import { escapeHtml } from './api.js';

const DAY_NAMES_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const DAY_NAMES_AR = {
  Lundi: 'الإثنين',
  Mardi: 'الثلاثاء',
  Mercredi: 'الأربعاء',
  Jeudi: 'الخميس',
  Vendredi: 'الجمعة',
  Samedi: 'السبت',
  Dimanche: 'الأحد',
};

function normalizeDaySlots(timetable, targetDay) {
  if (!timetable) return [];
  const days = timetable.days || timetable.schedule || timetable.week || {};
  if (Array.isArray(days)) {
    const found = days.find(
      (d) =>
        String(d.day || d.name || d.day_fr || '').toLowerCase() === targetDay.toLowerCase()
    );
    return found?.slots || found?.classes || found?.sessions || [];
  }
  const direct = days[targetDay] || days[targetDay.toLowerCase()] || [];
  return Array.isArray(direct) ? direct : direct.slots || direct.classes || [];
}

function normalizeRecommendations(timetable) {
  const recs =
    timetable?.study_recommendations ||
    timetable?.recommendations ||
    timetable?.recommended_blocks ||
    [];
  if (Array.isArray(recs) && recs.length > 0) return recs;
  return [
    {
      slot_ar: 'الإثنين مساءً (18:30 - 20:30)',
      focus_ar: 'مراجعة البرمجة المتوازية وقواعد البيانات NoSQL + بطاقات التذكر',
      mode: 'active_recall',
      module_id: 's1-bd-nosql',
    },
    {
      slot_ar: 'الثلاثاء بعد الزوال (14:30 - 17:30)',
      focus_ar: 'تطبيقات مختبر الكود (.NET / Java / SQL3) ومفكك المصطلحات',
      mode: 'dojo',
      module_id: 's1-dotnet-ado',
    },
    {
      slot_ar: 'الأربعاء صباحاً (09:00 - 12:00)',
      focus_ar: 'تمارين الشبكات والأمن السيبراني والتحضير لحصة .NET المسائية',
      mode: 'tutor',
      module_id: 's1-reseaux-sec',
    },
    {
      slot_ar: 'الأحد (10:00 - 13:00)',
      focus_ar: 'محاكي الامتحان التجريبي الشامل (DevOps / IA / Symfony)',
      mode: 'exam',
      module_id: 's1-devops-usine',
    },
  ];
}

export function renderDashboard(container, ctx) {
  const { modules = [], timetable = {}, stats = {}, onOpenModule, onNavigate } = ctx;
  let semesterFilter = ctx.semesterFilter || 'ALL';

  const todayIdx = new Date().getDay();
  const todayFr = DAY_NAMES_FR[todayIdx];
  const todayClasses = normalizeDaySlots(timetable, todayFr);
  const recommendations = normalizeRecommendations(timetable);

  const totalSteps = modules.reduce((acc, m) => acc + Number(m.steps_total ?? m.step_count ?? 0), 0);
  const masteredSteps = modules.reduce((acc, m) => acc + Number(m.steps_mastered ?? m.mastered_count ?? 0), 0);
  const totalResources = modules.reduce((acc, m) => {
    const rc = m.resource_counts || m.resources || {};
    return (
      acc +
      Number(rc.documents || 0) +
      Number(rc.images || 0) +
      Number(rc.audio || 0) +
      Number(rc.code_data || rc.code || 0)
    );
  }, 0);

  const streakDays = Number(stats.streak_days ?? stats.streak ?? 0);
  const totalMinutes = Number(stats.total_minutes ?? stats.study_minutes ?? 0);
  const overallReadiness = totalSteps > 0 ? Math.round((masteredSteps / totalSteps) * 100) : 0;

  const draw = () => {
    const filteredModules = modules.filter((m) => {
      if (semesterFilter === 'ALL') return true;
      return String(m.semester || '').toUpperCase() === semesterFilter;
    });

    const lowestReadiness = [...modules]
      .sort((a, b) => Number(a.readiness_pct ?? a.readiness ?? 0) - Number(b.readiness_pct ?? b.readiness ?? 0))
      .slice(0, 3);

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">👋 مرحباً بك في أكاديمية 4GI — لوحة القيادة</h2>
          <p class="section-subtitle">منهجية التعلم التفاعلي من 6 مراحل · المدرسة العليا للهندسة المعلوماتية (EHEI Oujda)</p>
        </div>
        <div class="pill-group">
          <button class="btn-glass btn-sm" id="dash-open-timetable" type="button">🗓️ استعمال الزمان الكامل</button>
          <button class="btn-primary btn-sm" id="dash-open-dojo" type="button">💻 مختبر الكود</button>
        </div>
      </div>

      <!-- KPI Stats -->
      <div class="stats-grid">
        <div class="glass-card stat-card">
          <span class="section-subtitle">📚 الجاهزية الإجمالية</span>
          <div class="stat-value">${overallReadiness}%</div>
          <span class="section-subtitle">${masteredSteps} / ${totalSteps} خطوة متقنة</span>
        </div>
        <div class="glass-card stat-card">
          <span class="section-subtitle">🔥 سلسلة الدراسة</span>
          <div class="stat-value">${streakDays}</div>
          <span class="section-subtitle">أيام متواصلة</span>
        </div>
        <div class="glass-card stat-card">
          <span class="section-subtitle">⏱️ وقت التركيز المسجل</span>
          <div class="stat-value">${totalMinutes}د</div>
          <span class="section-subtitle">جلسات بومودورو</span>
        </div>
        <div class="glass-card stat-card">
          <span class="section-subtitle">🗂️ الموارد المتعددة الوسائط</span>
          <div class="stat-value">${totalResources}</div>
          <span class="section-subtitle">ملفات، صور، صوتيات، أكواد</span>
        </div>
      </div>

      <!-- Today Classes & Smart Recommendations -->
      <div class="dashboard-top-grid">
        <div class="glass-card">
          <div class="section-header" style="margin-bottom:12px;">
            <div>
              <h3 style="font-size:1.08rem;font-weight:800;">📅 حصص اليوم (${escapeHtml(DAY_NAMES_AR[todayFr] || todayFr)} — <span dir="ltr">${escapeHtml(todayFr)}</span>)</h3>
              <p class="section-subtitle">انقر على الحصة لفتح فضاء المادة ومراجعة ملخصاتها</p>
            </div>
          </div>
          ${
            todayClasses.length === 0
              ? `<div class="slot-card" style="border-right-color:var(--success);">
                   <strong>لا توجد حصص حضورية مبرمجة اليوم!</strong>
                   <span class="section-subtitle">يوم مثالي لحل تمارين مختبر التطوير (Tech Dojo) ومحاكي الامتحانات.</span>
                 </div>`
              : `<div style="display:flex;flex-direction:column;gap:10px;">
                  ${todayClasses
                    .map((slot) => {
                      const modId = slot.module_id || '';
                      const title = slot.subject_ar || slot.subject_fr || slot.title || slot.subject || slot.course || '';
                      const prof = slot.instructor || slot.professor || slot.teacher || '';
                      const room = slot.room || slot.salle || '';
                      const time = slot.slot || slot.time || slot.hours || '';
                      const period = slot.date_range || slot.period || slot.dates || '';
                      return `
                        <div class="slot-card ${modId ? 'clickable' : ''}" data-module-id="${escapeHtml(modId)}">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span class="slot-time" dir="ltr">${escapeHtml(time)}</span>
                            ${period ? `<span class="slot-period" dir="ltr">${escapeHtml(period)}</span>` : ''}
                          </div>
                          <strong>${escapeHtml(title)}</strong>
                          <span class="section-subtitle">${escapeHtml([prof, room].filter(Boolean).join(' · '))}</span>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <div class="glass-card">
          <div class="section-header" style="margin-bottom:12px;">
            <div>
              <h3 style="font-size:1.08rem;font-weight:800;">🧠 توصيات المراجعة الذكية</h3>
              <p class="section-subtitle">توزيع ذكي للأوقات الحرة حسب أولوية المواد</p>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${recommendations
              .slice(0, 4)
              .map((rec) => {
                const slotText = [rec.day_ar, rec.time_window].filter(Boolean).join(' · ') || rec.slot_ar || rec.slot || rec.day || '';
                const focusText = rec.title_ar || rec.focus_ar || rec.description_ar || rec.recommendation_ar || rec.description || '';
                const modId = rec.module_id || '';
                return `
                  <div class="slot-card ${modId ? 'clickable' : ''}" style="border-right-color:var(--accent-secondary);" data-module-id="${escapeHtml(modId)}">
                    <span class="slot-time">${escapeHtml(slotText)}</span>
                    <strong>${escapeHtml(focusText)}</strong>
                    ${rec.description_ar && rec.title_ar ? `<span class="section-subtitle">${escapeHtml(rec.description_ar)}</span>` : ''}
                  </div>
                `;
              })
              .join('')}
            ${
              lowestReadiness.length
                ? `<div style="margin-top:4px;font-size:0.82rem;color:var(--text-muted);">
                     أولوية المراجعة المقترحة:
                     ${lowestReadiness
                       .map(
                         (m) =>
                           `<button class="pill-btn dash-priority-btn" data-module-id="${escapeHtml(m.id || m.module_id)}" style="margin:2px;padding:3px 10px;font-size:0.76rem;" type="button">${escapeHtml(m.title_ar || m.name_ar || m.title_fr || m.id)} (${Math.round(Number(m.readiness_pct ?? m.readiness ?? 0))}%)</button>`
                       )
                       .join('')}
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>

      <!-- Modules Section -->
      <div class="section-header">
        <div>
          <h3 class="section-title">🎓 جميع المواد الهندسية (${filteredModules.length} / ${modules.length})</h3>
          <p class="section-subtitle">اختر أي مادة للدخول إلى التعلّم المتدرج، الموارد، الملخص، الامتحان، والبطاقات الذكية</p>
        </div>
        <div class="pill-group" id="dash-sem-filters">
          <button class="pill-btn ${semesterFilter === 'ALL' ? 'active' : ''}" data-sem="ALL" type="button">الكل (${modules.length})</button>
          <button class="pill-btn ${semesterFilter === 'S1' ? 'active' : ''}" data-sem="S1" type="button">الفصل S1</button>
          <button class="pill-btn ${semesterFilter === 'S2' ? 'active' : ''}" data-sem="S2" type="button">الفصل S2</button>
        </div>
      </div>

      <div class="modules-grid">
        ${filteredModules
          .map((m) => {
            const id = m.id || m.module_id;
            const sem = String(m.semester || 'S1').toUpperCase();
            const titleAr = m.title_ar || m.name_ar || m.title_fr || id;
            const titleFr = m.title_fr || m.name_fr || '';
            const prof = m.instructor || m.professor || m.teacher || '';
            const readiness = Math.min(100, Math.max(0, Math.round(Number(m.readiness_pct ?? m.readiness ?? 0))));
            const stepCount = Number(m.steps_total ?? m.step_count ?? m.steps_count ?? 0);
            const mastered = Number(m.steps_mastered ?? m.mastered_count ?? 0);
            const rc = m.resource_counts || m.resources || {};
            const docsCount = Number(rc.documents || 0);
            const imgCount = Number(rc.images || 0);
            const audioCount = Number(rc.audio || 0);
            const codeCount = Number(rc.code_data || rc.code || 0);

            return `
              <article class="glass-card module-card" data-open-module="${escapeHtml(id)}" tabindex="0">
                <div class="module-card-top">
                  <span class="sem-badge ${sem === 'S2' ? 'sem-s2' : 'sem-s1'}">${escapeHtml(sem)}</span>
                  <span class="section-subtitle" style="font-family:'Fira Code',monospace;">${readiness}%</span>
                </div>
                <div>
                  <h4 style="font-size:1.05rem;font-weight:800;margin-bottom:2px;">${escapeHtml(titleAr)}</h4>
                  ${titleFr ? `<div class="section-subtitle" dir="ltr" style="text-align:right;font-size:0.8rem;">${escapeHtml(titleFr)}</div>` : ''}
                  ${prof ? `<div class="section-subtitle" style="font-size:0.8rem;margin-top:4px;">👨‍🏫 ${escapeHtml(prof)}</div>` : ''}
                </div>
                <div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${readiness}%;"></div>
                  </div>
                  <div class="section-subtitle" style="font-size:0.76rem;margin-top:5px;">
                    ${mastered} / ${stepCount} خطوة منجزة
                  </div>
                </div>
                <div class="resource-badges">
                  <span class="res-badge">📄 ${docsCount}</span>
                  <span class="res-badge">🖼️ ${imgCount}</span>
                  <span class="res-badge">🎧 ${audioCount}</span>
                  <span class="res-badge">💻 ${codeCount}</span>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;

    container.querySelector('#dash-open-timetable')?.addEventListener('click', () => onNavigate('timetable'));
    container.querySelector('#dash-open-dojo')?.addEventListener('click', () => onNavigate('dojo'));

    container.querySelectorAll('#dash-sem-filters .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        semesterFilter = btn.dataset.sem;
        ctx.semesterFilter = semesterFilter;
        draw();
      });
    });

    container.querySelectorAll('[data-open-module]').forEach((card) => {
      const handler = () => onOpenModule(card.dataset.openModule);
      card.addEventListener('click', handler);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handler();
        }
      });
    });

    container.querySelectorAll('.slot-card.clickable[data-module-id], .dash-priority-btn[data-module-id]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.moduleId) onOpenModule(el.dataset.moduleId);
      });
    });
  };

  draw();
}
