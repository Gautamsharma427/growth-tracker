import React, { useState, useEffect } from 'react';
import { Check, Edit3, RotateCcw, Plus, Trash2, Save, ExternalLink } from 'lucide-react';
import { getDateForDay } from '../utils/trackerStats.js';

const SECTION_LABELS = {
  timetable: 'Timetable',
  habits: '01 | Habits',
  learning: '02 | Learning & Content',
  water_money: '03 | Water & Money',
  affirmations: '04 | 369 Manifestation',
};

export default function TimetableTab({
  data,
  selectedDay,
  onSelectDay,
  onNavigate,
  onToggleTimetableCheck,
  onSaveTimetableSlots,
  onResetTimetableSlots,
}) {
  const { cycle, timetableSlots, timetableChecks } = data;
  const [editing, setEditing] = useState(false);
  const [draftSlots, setDraftSlots] = useState(timetableSlots);
  const [noteDrafts, setNoteDrafts] = useState({});

  useEffect(() => {
    setDraftSlots(timetableSlots);
  }, [timetableSlots]);

  useEffect(() => {
    const map = {};
    for (const slot of timetableSlots) {
      const found = timetableChecks.find(
        (c) => c.day_number === selectedDay && c.slot_id === slot.id
      );
      map[slot.id] = found?.shifted_note || '';
    }
    setNoteDrafts(map);
  }, [selectedDay, timetableSlots, timetableChecks]);

  const getCheck = (slotId) =>
    timetableChecks.find((c) => c.day_number === selectedDay && c.slot_id === slotId);

  const completedCount = timetableSlots.filter((s) => Boolean(getCheck(s.id)?.completed)).length;

  const handleSaveEdit = async () => {
    await onSaveTimetableSlots(draftSlots);
    setEditing(false);
  };

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">DAILY TIME TABLE</h2>
            <p className="section-desc">
              <strong>Morning:</strong> Exercise is scheduled from 5:00–5:30 AM. Daytime is reserved for your job. Evening tasks fit into your available 5:00–10:00 PM window.
            </p>
          </div>

          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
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
                    Check-off Day {d} {dt ? `(${dt})` : ''}
                  </option>
                );
              })}
            </select>

            <span className={`pill ${completedCount === timetableSlots.length ? 'done' : 'teal'}`}>
              {completedCount}/{timetableSlots.length} done
            </span>

            {!editing ? (
              <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
                <Edit3 size={14} /> Customize Slots
              </button>
            ) : (
              <>
                <button className="btn btn-teal btn-sm" onClick={handleSaveEdit}>
                  <Save size={14} /> Save Schedule
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setDraftSlots(timetableSlots);
                    setEditing(false);
                  }}
                >
                  Cancel
                </button>
              </>
            )}

            <button
              className="btn btn-outline btn-sm"
              onClick={() => onResetTimetableSlots()}
              title="Restore exact timetable rows from the PDF"
            >
              <RotateCcw size={14} /> Reset PDF Defaults
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tracker-table">
            <thead>
              <tr>
                {!editing && <th className="center" style={{ width: 64 }}>Day {selectedDay}</th>}
                <th style={{ width: 150 }}>Time</th>
                <th style={{ width: 220 }}>Activity</th>
                <th>Daily target / instructions</th>
                {!editing ? (
                  <>
                    <th style={{ width: 210 }}>Flexible shift / day note</th>
                    <th className="center no-print" style={{ width: 120 }}>Open Tracker</th>
                  </>
                ) : (
                  <>
                    <th style={{ width: 150 }}>Linked Tab</th>
                    <th className="center" style={{ width: 60 }}>Del</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {(editing ? draftSlots : timetableSlots).map((slot, idx) => {
                const check = getCheck(slot.id);
                const isDone = Boolean(check?.completed);

                if (editing) {
                  return (
                    <tr key={slot.id || `new-${idx}`}>
                      <td>
                        <input
                          className="field-input"
                          value={slot.time_range}
                          onChange={(e) => {
                            const next = [...draftSlots];
                            next[idx] = { ...slot, time_range: e.target.value };
                            setDraftSlots(next);
                          }}
                        />
                      </td>
                      <td>
                        <input
                          className="field-input"
                          value={slot.activity}
                          onChange={(e) => {
                            const next = [...draftSlots];
                            next[idx] = { ...slot, activity: e.target.value };
                            setDraftSlots(next);
                          }}
                        />
                      </td>
                      <td>
                        <input
                          className="field-input"
                          value={slot.instructions}
                          onChange={(e) => {
                            const next = [...draftSlots];
                            next[idx] = { ...slot, instructions: e.target.value };
                            setDraftSlots(next);
                          }}
                        />
                      </td>
                      <td>
                        <select
                          className="field-input"
                          value={slot.linked_section || 'timetable'}
                          onChange={(e) => {
                            const next = [...draftSlots];
                            next[idx] = { ...slot, linked_section: e.target.value };
                            setDraftSlots(next);
                          }}
                        >
                          {Object.entries(SECTION_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="center">
                        <button
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setDraftSlots(draftSlots.filter((_, i) => i !== idx))}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={slot.id} className={isDone ? 'today-row' : ''}>
                    <td className="center">
                      <button
                        type="button"
                        className={`check-cell-btn ${isDone ? 'checked' : ''}`}
                        onClick={() =>
                          onToggleTimetableCheck({
                            day_number: selectedDay,
                            slot_id: slot.id,
                            completed: !isDone,
                          })
                        }
                      >
                        <Check size={16} />
                      </button>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--navy-900)', whiteSpace: 'nowrap' }}>
                      {slot.time_range}
                    </td>
                    <td style={{ fontWeight: 600 }}>{slot.activity}</td>
                    <td style={{ color: 'var(--slate-700)' }}>{slot.instructions}</td>
                    <td>
                      <input
                        className="cell-input"
                        placeholder="Shifted time / micro-version..."
                        value={noteDrafts[slot.id] ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [slot.id]: e.target.value }))
                        }
                        onBlur={(e) =>
                          onToggleTimetableCheck({
                            day_number: selectedDay,
                            slot_id: slot.id,
                            shifted_note: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="center no-print">
                      {slot.linked_section && slot.linked_section !== 'timetable' ? (
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => onNavigate(slot.linked_section)}
                        >
                          {SECTION_LABELS[slot.linked_section]} <ExternalLink size={12} />
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: 'var(--slate-500)' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {editing && (
          <div style={{ marginTop: 12 }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() =>
                setDraftSlots([
                  ...draftSlots,
                  {
                    time_range: '',
                    activity: '',
                    instructions: '',
                    linked_section: 'timetable',
                  },
                ])
              }
            >
              <Plus size={14} /> Add Time Slot
            </button>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <div className="callout">
            <strong>Weekly content targets:</strong> YouTube AI — 3 times • Instagram AI — 3 times • Shop/job-related Instagram — 2 times • Clothes-related Instagram — 1 time.
          </div>
          <div className="callout gold">
            <strong>Flexible rule:</strong> Shift tasks when needed. If work runs late, complete a smaller useful version rather than abandoning the day. Protect enough sleep for a sustainable 5 AM wake-up.
          </div>
        </div>
      </div>
    </div>
  );
}
