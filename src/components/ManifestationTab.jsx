import React, { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, Wand2 } from 'lucide-react';
import { countAffirmationDayProgress, getDateForDay } from '../utils/trackerStats.js';

export default function ManifestationTab({
  data,
  selectedDay,
  onSelectDay,
  onUpdateCycle,
  onUpdateAffirmationDay,
}) {
  const { cycle, affirmationDays } = data;
  const [viewMode, setViewMode] = useState('focus'); // 'focus' | 'page6' | 'page7' | 'all'
  const [globalAffirmation, setGlobalAffirmation] = useState(cycle.default_affirmation || '');
  const [dayDrafts, setDayDrafts] = useState({});

  useEffect(() => {
    setGlobalAffirmation(cycle.default_affirmation || '');
  }, [cycle.default_affirmation]);

  useEffect(() => {
    const map = {};
    for (const d of affirmationDays) {
      map[d.day_number] = {
        affirmation_text: d.affirmation_text || '',
        morning_entries: [...d.morning_entries],
        afternoon_entries: [...d.afternoon_entries],
        night_entries: [...d.night_entries],
        real_action: d.real_action || '',
      };
    }
    setDayDrafts(map);
  }, [affirmationDays]);

  const updateEntry = (dayNum, periodKey, index, val, saveNow = false) => {
    setDayDrafts((prev) => {
      const current = prev[dayNum];
      const nextArr = [...current[periodKey]];
      nextArr[index] = val;
      const updatedDay = { ...current, [periodKey]: nextArr };
      if (saveNow) {
        onUpdateAffirmationDay(dayNum, { [periodKey]: nextArr });
      }
      return { ...prev, [dayNum]: updatedDay };
    });
  };

  const stampNextLine = (dayNum, periodKey) => {
    const current = dayDrafts[dayNum];
    if (!current) return;
    const targetPhrase = (current.affirmation_text || globalAffirmation || '').trim();
    if (!targetPhrase) return;
    const arr = [...current[periodKey]];
    const emptyIdx = arr.findIndex((s) => s.trim() === '');
    if (emptyIdx === -1) return;
    arr[emptyIdx] = targetPhrase;
    setDayDrafts((prev) => ({
      ...prev,
      [dayNum]: { ...current, [periodKey]: arr },
    }));
    onUpdateAffirmationDay(dayNum, { [periodKey]: arr });
  };

  const visibleDays = affirmationDays.filter((d) => {
    if (viewMode === 'focus') return d.day_number === selectedDay;
    if (viewMode === 'page6') return d.day_number >= 1 && d.day_number <= 16;
    if (viewMode === 'page7') return d.day_number >= 17 && d.day_number <= 31;
    return true;
  });

  const focusDay = dayDrafts[selectedDay];
  const focusProgress = countAffirmationDayProgress(focusDay);

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">04 | 369 MANIFESTATION / AFFIRMATION WRITING TRACKER</h2>
            <p className="section-desc">
              Choose one positive, clear affirmation. Write the same sentence <strong>3 times in the morning</strong>, <strong>6 times in the afternoon</strong> and <strong>9 times at night</strong>. Pair the practice with one real action toward your goal every day.
            </p>
          </div>

          <div className="subtabs no-print">
            {[
              { id: 'focus', label: `Focus Day ${selectedDay}` },
              { id: 'page6', label: 'Days 1–16 (Page 6)' },
              { id: 'page7', label: 'Days 17–31 (Page 7)' },
              { id: 'all', label: 'All 31 Days' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`subtab ${viewMode === t.id ? 'active' : ''}`}
                onClick={() => setViewMode(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Core Affirmation Input */}
        <div style={{ padding: 14, borderRadius: 10, background: 'var(--gold-100)', border: '1px solid #ecd69c', marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem', color: '#713f12', marginBottom: 6 }}>
            <Sparkles size={15} /> Your Cycle Affirmation (Positive & Clear)
          </label>
          <input
            className="field-input"
            placeholder="e.g. I am disciplined, calm, and building steady wealth and meaningful work every day."
            value={globalAffirmation}
            onChange={(e) => setGlobalAffirmation(e.target.value)}
            onBlur={(e) => onUpdateCycle({ default_affirmation: e.target.value })}
          />
        </div>

        {/* Focus Day Mode */}
        {viewMode === 'focus' && focusDay && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <select
                  className="field-input"
                  style={{ width: 'auto' }}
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
                <span className={`pill ${focusProgress.total === 18 ? 'done' : 'teal'}`}>
                  {focusProgress.total} / 18 lines written
                </span>
              </div>

              <div style={{ flex: '1 1 280px' }}>
                <input
                  className="field-input"
                  placeholder="One real action toward your goal today..."
                  value={focusDay.real_action}
                  onChange={(e) =>
                    setDayDrafts((prev) => ({
                      ...prev,
                      [selectedDay]: { ...prev[selectedDay], real_action: e.target.value },
                    }))
                  }
                  onBlur={(e) =>
                    onUpdateAffirmationDay(selectedDay, { real_action: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="aff-grid-369">
              {[
                { key: 'morning_entries', title: 'MORNING', sub: 'Write affirmation 3 times', count: 3, done: focusProgress.morning },
                { key: 'afternoon_entries', title: 'AFTERNOON', sub: 'Write affirmation 6 times', count: 6, done: focusProgress.afternoon },
                { key: 'night_entries', title: 'NIGHT', sub: 'Write affirmation 9 times', count: 9, done: focusProgress.night },
              ].map((block) => (
                <div key={block.key} className="aff-slot-card">
                  <div className="aff-slot-title">
                    <div>
                      <div>{block.title}</div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--slate-500)' }}>{block.sub}</div>
                    </div>
                    <span className={`pill ${block.done === block.count ? 'done' : ''}`}>
                      {block.done}/{block.count}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {focusDay[block.key].map((line, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--slate-500)', width: 16 }}>
                          {idx + 1}.
                        </span>
                        <input
                          className="field-input"
                          style={{ padding: '6px 9px', fontSize: '0.83rem' }}
                          placeholder={`Line ${idx + 1} of ${block.count}...`}
                          value={line}
                          onChange={(e) => updateEntry(selectedDay, block.key, idx, e.target.value, false)}
                          onBlur={() =>
                            onUpdateAffirmationDay(selectedDay, {
                              [block.key]: dayDrafts[selectedDay][block.key],
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>

                  {block.done < block.count && (focusDay.affirmation_text || globalAffirmation).trim() && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ marginTop: 10, width: '100%' }}
                      onClick={() => stampNextLine(selectedDay, block.key)}
                    >
                      <Wand2 size={13} /> Write Next Line ({block.done + 1}/{block.count})
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full / Page 6 / Page 7 Table Mode */}
        {viewMode !== 'focus' && (
          <div className="table-scroll">
            <table className="tracker-table">
              <thead>
                <tr>
                  <th className="center" style={{ width: 72 }}>Day</th>
                  <th style={{ minWidth: 240 }}>
                    <div>MORNING</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>Write affirmation 3 times</div>
                  </th>
                  <th style={{ minWidth: 260 }}>
                    <div>AFTERNOON</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>Write affirmation 6 times</div>
                  </th>
                  <th style={{ minWidth: 280 }}>
                    <div>NIGHT</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>Write affirmation 9 times</div>
                  </th>
                  <th style={{ minWidth: 200 }}>Real action toward goal</th>
                </tr>
              </thead>
              <tbody>
                {visibleDays.map((row) => {
                  const d = dayDrafts[row.day_number];
                  if (!d) return null;
                  const prog = countAffirmationDayProgress(d);
                  const dateLabel = getDateForDay(cycle.start_date, row.day_number);
                  const isToday = row.day_number === selectedDay;

                  return (
                    <tr key={row.day_number} className={isToday ? 'today-row' : ''}>
                      <td className="center" style={{ verticalAlign: 'top', paddingTop: 10 }}>
                        <span className="day-badge">{row.day_number}</span>
                        {dateLabel && <span className="date-sub">{dateLabel}</span>}
                        <div style={{ marginTop: 6 }}>
                          <span className={`pill ${prog.total === 18 ? 'done' : ''}`}>
                            {prog.total}/18
                          </span>
                        </div>
                      </td>

                      {[
                        { key: 'morning_entries', count: 3 },
                        { key: 'afternoon_entries', count: 6 },
                        { key: 'night_entries', count: 9 },
                      ].map((col) => (
                        <td key={col.key} style={{ verticalAlign: 'top', padding: 8 }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {d[col.key].map((val, idx) => (
                              <input
                                key={idx}
                                className="cell-input"
                                style={{
                                  border: '1px solid var(--slate-200)',
                                  padding: '4px 7px',
                                  fontSize: '0.78rem',
                                  background: val.trim() ? '#f0fdf4' : '#fff',
                                }}
                                placeholder={`${idx + 1}.`}
                                value={val}
                                onChange={(e) =>
                                  updateEntry(row.day_number, col.key, idx, e.target.value, false)
                                }
                                onBlur={() =>
                                  onUpdateAffirmationDay(row.day_number, {
                                    [col.key]: dayDrafts[row.day_number][col.key],
                                  })
                                }
                              />
                            ))}
                          </div>
                        </td>
                      ))}

                      <td style={{ verticalAlign: 'top', paddingTop: 8 }}>
                        <textarea
                          rows={3}
                          className="field-textarea"
                          style={{ fontSize: '0.8rem' }}
                          placeholder="1 real action taken today..."
                          value={d.real_action}
                          onChange={(e) =>
                            setDayDrafts((prev) => ({
                              ...prev,
                              [row.day_number]: { ...prev[row.day_number], real_action: e.target.value },
                            }))
                          }
                          onBlur={(e) =>
                            onUpdateAffirmationDay(row.day_number, { real_action: e.target.value })
                          }
                        />
                        {prog.total === 18 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--success)', fontSize: '0.76rem', fontWeight: 700, marginTop: 6 }}>
                            <CheckCircle2 size={14} /> 369 Complete
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
