import React from 'react';
import {
  Check,
  Droplets,
  Flame,
  Sparkles,
  BookOpen,
  TrendingUp,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  computeSummaryStats,
  countAffirmationDayProgress,
  countWaterGlasses,
  formatCurrency,
  getDateForDay,
  getWeekForDay,
} from '../utils/trackerStats.js';

export default function OverviewTab({
  data,
  selectedDay,
  onSelectDay,
  onNavigate,
  onUpdateHabit,
  onUpdateWaterMoney,
  onToggleWeeklyContent,
}) {
  const { cycle, habitDays, waterMoneyDays, learningContentDays, weeklyContentChecklist, affirmationDays, timetableSlots, timetableChecks } = data;
  const currency = cycle.currency || '₹';
  const stats = computeSummaryStats(data);

  const habitRow = habitDays.find((d) => d.day_number === selectedDay) || {};
  const waterRow = waterMoneyDays.find((d) => d.day_number === selectedDay) || {};
  const learningRow = learningContentDays.find((d) => d.day_number === selectedDay) || {};
  const affRow = affirmationDays.find((d) => d.day_number === selectedDay);
  const affProgress = countAffirmationDayProgress(affRow);

  const currentWeek = getWeekForDay(selectedDay);
  const weekChecklist = weeklyContentChecklist.find((w) => w.week_number === currentWeek) || {};

  const dayDate = getDateForDay(cycle.start_date, selectedDay);

  const dayHabits = [
    { key: 'wake_5am', label: '5 AM get-up' },
    { key: 'exercise_15m', label: 'Exercise (15 min)' },
    { key: 'book_reading', label: 'Book reading (30 min)' },
    { key: 'meditation', label: 'Meditation (30 min)' },
    { key: 'money_manifestation', label: 'Money manifestation' },
  ];

  const dayHabitDone = dayHabits.filter((h) => Boolean(habitRow[h.key])).length;
  const waterCount = countWaterGlasses(waterRow);

  const timetableDoneCount = timetableSlots.filter((slot) =>
    timetableChecks.some((c) => c.day_number === selectedDay && c.slot_id === slot.id && c.completed)
  ).length;

  const overallHabitPct = Math.round((stats.totalHabitChecks / stats.maxHabitChecks) * 100);
  const ytAiDone = (weekChecklist.youtube_ai_1 ? 1 : 0) + (weekChecklist.youtube_ai_2 ? 1 : 0) + (weekChecklist.youtube_ai_3 ? 1 : 0);
  const igAiDone = (weekChecklist.instagram_ai_1 ? 1 : 0) + (weekChecklist.instagram_ai_2 ? 1 : 0) + (weekChecklist.instagram_ai_3 ? 1 : 0);
  const shopDone = (weekChecklist.shop_job_1 ? 1 : 0) + (weekChecklist.shop_job_2 ? 1 : 0);
  const clothesDone = weekChecklist.clothes_1 ? 1 : 0;

  return (
    <div>
      {/* Day Selector Banner */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--teal-700)', letterSpacing: '0.05em' }}>
            Daily Command Center • Week {currentWeek} of 5
          </div>
          <h2 className="section-title" style={{ marginTop: 2 }}>
            Day {selectedDay} of 31 {dayDate ? `(${dayDate})` : ''}
          </h2>
          <p className="section-desc">
            5:00–5:30 AM Morning Exercise • Job Hours • 5:00–10:00 PM Evening Growth Window
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <label htmlFor="overview-day-select" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--slate-700)' }}>
            Active Day:
          </label>
          <select
            id="overview-day-select"
            className="field-input"
            style={{ width: 'auto', minWidth: 130 }}
            value={selectedDay}
            onChange={(e) => onSelectDay(Number(e.target.value))}
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
              const dt = getDateForDay(cycle.start_date, d);
              return (
                <option key={d} value={d}>
                  Day {d} {dt ? `(${dt})` : ''}
                </option>
              );
            })}
          </select>
          <button className="btn btn-primary" onClick={() => onNavigate('timetable')}>
            <Clock size={15} /> Open Timetable
          </button>
        </div>
      </div>

      {/* 31-Day KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">31-Day Habit Consistency</div>
          <div className="kpi-value">{overallHabitPct}%</div>
          <div className="kpi-sub">
            {stats.totalHabitChecks} / {stats.maxHabitChecks} habit ticks completed
          </div>
          <div className="progress-bar-wrap">
            <div className="progress-bar-fill" style={{ width: `${overallHabitPct}%` }} />
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Learning & Creation</div>
          <div className="kpi-value">
            {stats.learningTotals.videoCourseDays}d / {stats.learningTotals.contentDays}d
          </div>
          <div className="kpi-sub">
            AI mins (ChatGPT+Gemini): {stats.learningTotals.chatgpt + stats.learningTotals.gemini}m • Social: {stats.learningTotals.youtube + stats.learningTotals.facebook + stats.learningTotals.instagram}m
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">31-Day Cashflow & Savings</div>
          <div className="kpi-value">{formatCurrency(stats.moneyTotals.saved + stats.moneyTotals.invested, currency)}</div>
          <div className="kpi-sub">
            Income {formatCurrency(stats.moneyTotals.income, currency)} • Expense {formatCurrency(stats.moneyTotals.expense, currency)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">369 Manifestation</div>
          <div className="kpi-value">{stats.completed369Days} / 31 days</div>
          <div className="kpi-sub">
            {stats.total369Lines} / {31 * 18} total affirmation lines written
          </div>
        </div>
      </div>

      {/* Interactive Day Focus Grid */}
      <div className="two-col">
        {/* Today's 5 Core Habits */}
        <div className="card">
          <div className="section-header">
            <div>
              <h3 className="section-title" style={{ fontSize: '1.08rem' }}>
                Day {selectedDay} Daily Habits ({dayHabitDone}/5)
              </h3>
              <p className="section-desc">Quick check-off synced with Page 2 (Daily Habit Tracker)</p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('habits')}>
              Full 31-Day Table <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {dayHabits.map((h) => {
              const checked = Boolean(habitRow[h.key]);
              return (
                <button
                  key={h.key}
                  type="button"
                  onClick={() => onUpdateHabit(selectedDay, { [h.key]: !checked })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: `1px solid ${checked ? 'var(--teal-700)' : 'var(--slate-200)'}`,
                    background: checked ? 'var(--teal-100)' : '#fff',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: checked ? '#134e4a' : 'var(--slate-900)',
                  }}
                >
                  <span>{h.label}</span>
                  <span className={`check-cell-btn ${checked ? 'checked' : ''}`}>
                    <Check size={16} />
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--slate-500)' }}>
            <span>Timetable blocks done today: <strong>{timetableDoneCount}/{timetableSlots.length}</strong></span>
            <span>{learningRow.video_editing_course ? 'Video course ✓' : 'Video course pending'}</span>
          </div>
        </div>

        {/* Water & Money + 369 Quick Status */}
        <div className="card">
          <div className="section-header">
            <div>
              <h3 className="section-title" style={{ fontSize: '1.08rem' }}>
                Day {selectedDay} Water, Money & 369 Focus
              </h3>
              <p className="section-desc">Tap glasses or jump straight into logging</p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('water_money')}>
              Money & Water <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--navy-900)' }}>
                Daily Water ({waterCount} / 6 glasses)
              </span>
              <span className={`pill ${waterCount === 6 ? 'done' : ''}`}>
                {waterCount === 6 ? 'Hydrated ✓' : `${6 - waterCount} left`}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[1, 2, 3, 4, 5, 6].map((idx) => {
                const field = `water_${idx}`;
                const filled = Boolean(waterRow[field]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onUpdateWaterMoney(selectedDay, { [field]: !filled })}
                    className={`water-btn ${filled ? 'filled' : ''}`}
                    style={{ flex: 1, height: 38 }}
                    title={`Glass ${idx}`}
                  >
                    <Droplets size={16} />
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 14 }}>
            <div style={{ padding: '10px 12px', background: 'var(--slate-100)', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', fontWeight: 600 }}>Day {selectedDay} Income</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--success)' }}>
                {formatCurrency(waterRow.income, currency)}
              </div>
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--slate-100)', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', fontWeight: 600 }}>Day {selectedDay} Expense</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--danger)' }}>
                {formatCurrency(waterRow.expense, currency)}
              </div>
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--slate-100)', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', fontWeight: 600 }}>Day {selectedDay} Saved</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--navy-900)' }}>
                {formatCurrency(waterRow.saved, currency)}
              </div>
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--slate-100)', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)', fontWeight: 600 }}>Day {selectedDay} Invested</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--teal-700)' }}>
                {formatCurrency(waterRow.invested, currency)}
              </div>
            </div>
          </div>

          <div style={{ padding: '12px', borderRadius: 10, border: '1px solid var(--slate-200)', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--navy-900)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={15} color="var(--gold-500)" /> Day {selectedDay} 369 Manifestation
              </div>
              <div style={{ fontSize: '0.79rem', color: 'var(--slate-500)', marginTop: 3 }}>
                Morning {affProgress.morning}/3 • Afternoon {affProgress.afternoon}/6 • Night {affProgress.night}/9
              </div>
            </div>
            <button className="btn btn-teal btn-sm" onClick={() => onNavigate('affirmations')}>
              Write 369
            </button>
          </div>
        </div>
      </div>

      {/* Week Content Rotation Snapshot */}
      <div className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title" style={{ fontSize: '1.08rem' }}>
              Week {currentWeek} Content Rotation Targets (Page 1 & Page 3)
            </h3>
            <p className="section-desc">
              YouTube AI — 3 times • Instagram AI — 3 times • Shop/job-related Instagram — 2 times • Clothes-related Instagram — 1 time
            </p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('learning')}>
            Learning & Content <ArrowRight size={14} />
          </button>
        </div>

        <div className="kpi-grid" style={{ marginBottom: 0 }}>
          {[
            {
              title: 'YouTube AI (3)',
              done: ytAiDone,
              total: 3,
              keys: ['youtube_ai_1', 'youtube_ai_2', 'youtube_ai_3'],
            },
            {
              title: 'Instagram AI (3)',
              done: igAiDone,
              total: 3,
              keys: ['instagram_ai_1', 'instagram_ai_2', 'instagram_ai_3'],
            },
            {
              title: 'Shop / Job Posts (2)',
              done: shopDone,
              total: 2,
              keys: ['shop_job_1', 'shop_job_2'],
            },
            {
              title: 'Clothes Post (1)',
              done: clothesDone,
              total: 1,
              keys: ['clothes_1'],
            },
          ].map((item) => (
            <div key={item.title} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--slate-200)', background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--navy-900)' }}>{item.title}</span>
                <span className={`pill ${item.done === item.total ? 'done' : ''}`}>
                  {item.done}/{item.total}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {item.keys.map((k, i) => {
                  const checked = Boolean(weekChecklist[k]);
                  return (
                    <button
                      key={k}
                      type="button"
                      className={`check-cell-btn ${checked ? 'checked' : ''}`}
                      onClick={() => onToggleWeeklyContent(currentWeek, { [k]: !checked })}
                      title={`${item.title} #${i + 1}`}
                    >
                      <Check size={15} />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Jump Cards */}
      <div className="callout teal" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <strong>Flexible rule:</strong> Shift tasks when needed. If work runs late, complete a smaller useful version rather than abandoning the day. Protect enough sleep for a sustainable 5 AM wake-up.
        </div>
        <button className="btn btn-teal btn-sm" onClick={() => onNavigate('action_plan')}>
          <BookOpen size={14} /> View ३१ दिनों की कार्ययोजना (Hindi Action Plan)
        </button>
      </div>
    </div>
  );
}
