import React, { useState, useEffect } from 'react';
import { Check, Flame } from 'lucide-react';
import { computeStreak, getDateForDay } from '../utils/trackerStats.js';

const HABIT_COLUMNS = [
  { key: 'book_reading', label: 'Book reading', sub: '30 min' },
  { key: 'meditation', label: 'Meditation', sub: '30 min' },
  { key: 'money_manifestation', label: 'Money manifestation', sub: '' },
  { key: 'wake_5am', label: '5 AM get-up', sub: '' },
  { key: 'exercise_15m', label: 'Exercise', sub: '15 min' },
];

export default function HabitsTab({
  data,
  selectedDay,
  onUpdateCycle,
  onUpdateHabit,
  onUpdateReflection,
}) {
  const { cycle, habitDays, weeklyReflections } = data;
  const [notesDraft, setNotesDraft] = useState({});
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [refDraft, setRefDraft] = useState({ went_well: '', will_improve: '' });

  useEffect(() => {
    const map = {};
    for (const d of habitDays) map[d.day_number] = d.notes_win || '';
    setNotesDraft(map);
  }, [habitDays]);

  useEffect(() => {
    const found = weeklyReflections.find((r) => r.week_number === selectedWeek) || {};
    setRefDraft({
      went_well: found.went_well || '',
      will_improve: found.will_improve || '',
    });
  }, [selectedWeek, weeklyReflections]);

  const handleStartDateChange = (val) => {
    let endVal = cycle.end_date;
    if (val) {
      const parsed = new Date(`${val}T00:00:00Z`);
      if (!Number.isNaN(parsed.getTime())) {
        endVal = new Date(parsed.getTime() + 30 * 86400000).toISOString().slice(0, 10);
      }
    }
    onUpdateCycle({ start_date: val, end_date: endVal });
  };

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">01 | DAILY HABIT TRACKER</h2>
            <p className="section-desc">
              Tick the box for each day you complete the habit.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              Start date:
              <input
                type="date"
                className="field-input"
                style={{ width: 'auto' }}
                value={cycle.start_date || ''}
                onChange={(e) => handleStartDateChange(e.target.value)}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
              End date:
              <input
                type="date"
                className="field-input"
                style={{ width: 'auto' }}
                value={cycle.end_date || ''}
                onChange={(e) => onUpdateCycle({ end_date: e.target.value })}
              />
            </label>
          </div>
        </div>

        {/* Streaks Summary */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          {HABIT_COLUMNS.map((col) => {
            const count = habitDays.filter((d) => Boolean(d[col.key])).length;
            const streak = computeStreak(habitDays, col.key);
            return (
              <div
                key={col.key}
                style={{
                  flex: '1 1 160px',
                  padding: '9px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--slate-200)',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy-900)' }}>
                    {col.label}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--slate-500)' }}>
                    {count}/31 days ({Math.round((count / 31) * 100)}%)
                  </div>
                </div>
                <span className="pill teal" title="Best streak">
                  <Flame size={12} style={{ marginRight: 3 }} /> {streak}d
                </span>
              </div>
            );
          })}
        </div>

        {/* 31-Day Table */}
        <div className="table-scroll">
          <table className="tracker-table">
            <thead>
              <tr>
                <th className="center" style={{ width: 72 }}>Day</th>
                {HABIT_COLUMNS.map((col) => (
                  <th key={col.key} className="center" style={{ minWidth: 118 }}>
                    <div>{col.label}</div>
                    {col.sub && <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>{col.sub}</div>}
                  </th>
                ))}
                <th>Notes / small win</th>
              </tr>
            </thead>
            <tbody>
              {habitDays.map((row) => {
                const isToday = row.day_number === selectedDay;
                const isWeekStart = row.day_number > 1 && (row.day_number - 1) % 7 === 0;
                const dateLabel = getDateForDay(cycle.start_date, row.day_number);

                return (
                  <tr
                    key={row.day_number}
                    className={`${isToday ? 'today-row' : ''} ${isWeekStart ? 'week-divider' : ''}`}
                  >
                    <td className="center">
                      <span className="day-badge">{row.day_number}</span>
                      {dateLabel && <span className="date-sub">{dateLabel}</span>}
                    </td>

                    {HABIT_COLUMNS.map((col) => {
                      const checked = Boolean(row[col.key]);
                      return (
                        <td key={col.key} className="center">
                          <button
                            type="button"
                            className={`check-cell-btn ${checked ? 'checked' : ''}`}
                            onClick={() => onUpdateHabit(row.day_number, { [col.key]: !checked })}
                            aria-label={`Day ${row.day_number} ${col.label}`}
                          >
                            <Check size={16} />
                          </button>
                        </td>
                      );
                    })}

                    <td>
                      <input
                        className="cell-input notes"
                        placeholder="Small win or reflection..."
                        value={notesDraft[row.day_number] ?? ''}
                        onChange={(e) =>
                          setNotesDraft((prev) => ({ ...prev, [row.day_number]: e.target.value }))
                        }
                        onBlur={(e) => {
                          if (e.target.value !== (row.notes_win || '')) {
                            onUpdateHabit(row.day_number, { notes_win: e.target.value });
                          }
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className="center">Total</td>
                {HABIT_COLUMNS.map((col) => {
                  const count = habitDays.filter((d) => Boolean(d[col.key])).length;
                  return (
                    <td key={col.key} className="center">
                      {count} / 31
                    </td>
                  );
                })}
                <td>
                  {habitDays.filter((d) => (d.notes_win || '').trim().length > 0).length} days noted
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Weekly Reflection (Weeks 1-5) */}
      <div className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title" style={{ fontSize: '1.08rem' }}>
              Weekly reflection
            </h3>
            <p className="section-desc">
              Review each week of your 31-day cycle
            </p>
          </div>

          <div className="subtabs">
            {[
              { w: 1, label: 'Week 1 (1–7)' },
              { w: 2, label: 'Week 2 (8–14)' },
              { w: 3, label: 'Week 3 (15–21)' },
              { w: 4, label: 'Week 4 (22–28)' },
              { w: 5, label: 'Week 5 (29–31)' },
            ].map((item) => (
              <button
                key={item.w}
                type="button"
                className={`subtab ${selectedWeek === item.w ? 'active' : ''}`}
                onClick={() => setSelectedWeek(item.w)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="two-col">
          <div>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.86rem', marginBottom: 6, color: 'var(--navy-900)' }}>
              What went well?
            </label>
            <textarea
              rows={3}
              className="field-textarea"
              placeholder="Write wins, habits that clicked, momentum..."
              value={refDraft.went_well}
              onChange={(e) => setRefDraft((p) => ({ ...p, went_well: e.target.value }))}
              onBlur={(e) => onUpdateReflection(selectedWeek, { went_well: e.target.value })}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.86rem', marginBottom: 6, color: 'var(--navy-900)' }}>
              What will I improve?
            </label>
            <textarea
              rows={3}
              className="field-textarea"
              placeholder="One adjustment for next week..."
              value={refDraft.will_improve}
              onChange={(e) => setRefDraft((p) => ({ ...p, will_improve: e.target.value }))}
              onBlur={(e) => onUpdateReflection(selectedWeek, { will_improve: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
