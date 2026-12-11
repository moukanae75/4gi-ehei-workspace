import { escapeHtml, resourceFileUrl } from './api.js';

const ORDERED_DAYS = [
  { key: 'Lundi', ar: 'الإثنين' },
  { key: 'Mardi', ar: 'الثلاثاء' },
  { key: 'Mercredi', ar: 'الأربعاء' },
  { key: 'Jeudi', ar: 'الخميس' },
  { key: 'Vendredi', ar: 'الجمعة' },
  { key: 'Samedi', ar: 'السبت' },
];

function extractSlotsForDay(timetable, dayKey) {
  const days = timetable?.days || timetable?.schedule || timetable?.week || {};
  if (Array.isArray(days)) {
    const found = days.find(
      (d) => String(d.day || d.name || d.day_fr || '').toLowerCase() === dayKey.toLowerCase()
    );
    return found?.slots || found?.classes || found?.sessions || [];
  }
  const entry = days[dayKey] || days[dayKey.toLowerCase()] || [];
  return Array.isArray(entry) ? entry : entry.slots || entry.classes || [];
}

function matchesPeriod(slot, periodFilter) {
  if (periodFilter === 'ALL') return true;
  const text = `${slot.date_range || ''} ${slot.period || ''} ${slot.dates || ''} ${slot.note || ''}`;
  if (!text.trim() || text.includes('Toute la période')) return true;
  if (periodFilter === 'P1') {
    return text.includes('05/10') || text.includes('16/11') || text.includes('30/10');
  }
  if (periodFilter === 'P2') {
    return text.includes('23/11') || text.includes('04/01') || text.includes('30/10');
  }
  return true;
}

function resolveSlotForPeriod(slot, periodFilter) {
  if (Array.isArray(slot.alternating_sessions) && slot.alternating_sessions.length > 0 && periodFilter !== 'ALL') {
    const match = slot.alternating_sessions.find((alt) => matchesPeriod(alt, periodFilter));
    if (match) {
      return { ...slot, ...match };
    }
  }
  return slot;
}

export function renderTimetable(container, ctx) {
  const { timetable = {}, onOpenModule, onOpenLightbox, onNavigate } = ctx;
  let periodFilter = 'ALL';

  const imgPath = timetable.image_path || 'emploi-du-temp.jpeg';
  const recs =
    timetable.study_recommendations ||
    timetable.recommendations ||
    timetable.recommended_blocks ||
    [
      {
        slot_ar: 'الإثنين 18:30 - 20:30',
        focus_ar: 'مراجعة نشطة + بطاقات التذكر (BD NoSQL / البرمجة المتوازية)',
        module_id: 's1-bd-nosql',
      },
      {
        slot_ar: 'الثلاثاء 14:30 - 17:30',
        focus_ar: 'مختبر الأكواد (C# .NET / Java Spring / SQL)',
        action_view: 'dojo',
      },
      {
        slot_ar: 'الأربعاء 09:00 - 12:30',
        focus_ar: 'تحضير TP الشبكات والأمن + مراجعة ADO.NET',
        module_id: 's1-reseaux-sec',
      },
      {
        slot_ar: 'السبت 14:30 - 17:30',
        focus_ar: 'تثبيت مفاهيم Symfony 7 وذكاء اصطناعي + مفكك المصطلحات الفرنسية',
        action_view: 'glossary',
      },
      {
        slot_ar: 'الأحد 10:00 - 13:00',
        focus_ar: 'محاكاة امتحان زمنية شاملة لـ Usine Logicielle & DevOps',
        module_id: 's1-devops-usine',
      },
    ];

  const draw = () => {
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🗓️ استعمال الزمان الأسبوعي — 4GI Groupe F (2026-2027)</h2>
          <p class="section-subtitle">${escapeHtml(timetable.subtitle || 'البرنامج الرسمي للأسدوس الأول + خطة المراجعة والأشغال التطبيقية')}</p>
        </div>
        <div class="pill-group">
          <button id="tt-view-original-img" class="btn-primary btn-sm" type="button">
            🖼️ عرض الصورة الأصلية (emploi-du-temp.jpeg)
          </button>
        </div>
      </div>

      <div class="glass-card" style="margin-bottom:20px;">
        <div class="section-header" style="margin-bottom:14px;">
          <div>
            <strong>تبديل الفترة الزمنية (التناوب الدراسي):</strong>
            <span class="section-subtitle">يُظهر الحصص المتبدلة بين الفترتين (مثلاً الإثنين 10:30-12:30 و 13:30-15:30)</span>
          </div>
          <div class="pill-group" id="tt-period-pills">
            <button class="pill-btn ${periodFilter === 'ALL' ? 'active' : ''}" data-period="ALL" type="button">الكل (عرض شامل)</button>
            <button class="pill-btn ${periodFilter === 'P1' ? 'active' : ''}" data-period="P1" type="button" dir="ltr">05/10 - 16/11</button>
            <button class="pill-btn ${periodFilter === 'P2' ? 'active' : ''}" data-period="P2" type="button" dir="ltr">23/11 - 04/01</button>
          </div>
        </div>

        <div class="timetable-grid">
          ${ORDERED_DAYS.map((day) => {
            const rawSlots = extractSlotsForDay(timetable, day.key);
            const slots = rawSlots
              .filter((s) => matchesPeriod(s, periodFilter))
              .map((s) => resolveSlotForPeriod(s, periodFilter));
            return `
              <div class="glass-card day-column" style="padding:14px;">
                <div class="day-header">
                  <span>${escapeHtml(day.ar)}</span>
                  <span class="section-subtitle" dir="ltr">${escapeHtml(day.key)}</span>
                </div>
                ${
                  slots.length === 0
                    ? `<div class="section-subtitle" style="padding:12px 0;">لا توجد حصص مطابقة لهذه الفترة</div>`
                    : slots
                        .map((slot) => {
                          const modId = slot.module_id || '';
                          const title = slot.subject_ar || slot.subject_fr || slot.title || slot.subject || slot.course || '';
                          const prof = slot.instructor || slot.professor || slot.teacher || '';
                          const room = slot.room || slot.salle || '';
                          const time = slot.slot || slot.time || slot.hours || '';
                          const period = slot.date_range || slot.period || slot.dates || '';
                          return `
                            <div class="slot-card ${modId ? 'clickable' : ''}" data-module-id="${escapeHtml(modId)}">
                              <span class="slot-time" dir="ltr">${escapeHtml(time)}</span>
                              <strong style="font-size:0.92rem;">${escapeHtml(title)}</strong>
                              ${prof ? `<span class="section-subtitle" style="font-size:0.78rem;">👨‍🏫 ${escapeHtml(prof)}</span>` : ''}
                              ${room ? `<span class="section-subtitle" style="font-size:0.78rem;">📍 ${escapeHtml(room)}</span>` : ''}
                              ${period ? `<span class="slot-period" dir="ltr">${escapeHtml(period)}</span>` : ''}
                            </div>
                          `;
                        })
                        .join('')
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Recommended Revision & Lab Blocks -->
      <div class="glass-card">
        <div class="section-header" style="margin-bottom:12px;">
          <div>
            <h3 class="section-title" style="font-size:1.1rem;">🚀 حصص المراجعة والأشغال التطبيقية المقترحة</h3>
            <p class="section-subtitle">توصيات أسبوعية مبرمجة في أوقات الفراغ لترسيخ المفاهيم والتحضير للامتحانات</p>
          </div>
        </div>
        <div class="modules-grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr));">
          ${recs
            .map((r) => {
              const slotLabel = [r.day_ar, r.time_window].filter(Boolean).join(' · ') || r.slot_ar || r.slot || r.day || '';
              const desc = r.title_ar || r.focus_ar || r.recommendation_ar || r.description || '';
              const subDesc = r.description_ar || '';
              const modId = r.module_id || '';
              const actionView = r.action_view || '';
              return `
                <div class="slot-card" style="border-right-color:var(--success);justify-content:space-between;gap:8px;">
                  <div>
                    <div class="slot-time">${escapeHtml(slotLabel)}</div>
                    <div style="font-weight:700;margin-top:4px;">${escapeHtml(desc)}</div>
                    ${subDesc ? `<div class="section-subtitle" style="margin-top:4px;">${escapeHtml(subDesc)}</div>` : ''}
                  </div>
                  ${
                    modId
                      ? `<button class="btn-glass btn-sm tt-open-mod" data-module-id="${escapeHtml(modId)}" type="button">فتح المادة ←</button>`
                      : actionView
                        ? `<button class="btn-glass btn-sm tt-open-view" data-view="${escapeHtml(actionView)}" type="button">فتح الأداة ←</button>`
                        : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelector('#tt-view-original-img')?.addEventListener('click', () => {
      onOpenLightbox(resourceFileUrl(imgPath), 'النسخة الأصلية لاستعمال الزمان — 4GI Groupe F');
    });

    container.querySelectorAll('#tt-period-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        periodFilter = btn.dataset.period;
        draw();
      });
    });

    container.querySelectorAll('.slot-card.clickable[data-module-id], .tt-open-mod[data-module-id]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.moduleId) onOpenModule(el.dataset.moduleId);
      });
    });

    container.querySelectorAll('.tt-open-view[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => onNavigate(btn.dataset.view));
    });
  };

  draw();
}
