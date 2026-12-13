import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { getDateForDay } from '../utils/trackerStats.js';

const MINUTE_COLUMNS = [
  { key: 'youtube_minutes', label: 'YouTube', sub: 'minutes' },
  { key: 'facebook_minutes', label: 'Facebook', sub: 'minutes' },
  { key: 'instagram_minutes', label: 'Instagram', sub: 'minutes' },
  { key: 'chatgpt_minutes', label: 'ChatGPT', sub: 'minutes' },
  { key: 'gemini_minutes', label: 'Gemini', sub: 'minutes' },
];

export default function LearningContentTab({
  data,
  selectedDay,
  onUpdateLearning,
  onToggleWeeklyContent,
}) {
  const { cycle, learningContentDays, weeklyContentChecklist } = data;
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    const map = {};
    for (const row of learningContentDays) {
      map[row.day_number] = {
        youtube_minutes: row.youtube_minutes || '',
        facebook_minutes: row.facebook_minutes || '',
        instagram_minutes: row.instagram_minutes || '',
        chatgpt_minutes: row.chatgpt_minutes || '',
        gemini_minutes: row.gemini_minutes || '',
        notes_content: row.notes_content || '',
      };
    }
    setDrafts(map);
  }, [learningContentDays]);

  const totals = learningContentDays.reduce(
    (acc, r) => {
      acc.video += r.video_editing_course ? 1 : 0;
      acc.content += r.content_creation ? 1 : 0;
      acc.youtube += Number(r.youtube_minutes || 0);
      acc.facebook += Number(r.facebook_minutes || 0);
      acc.instagram += Number(r.instagram_minutes || 0);
      acc.chatgpt += Number(r.chatgpt_minutes || 0);
      acc.gemini += Number(r.gemini_minutes || 0);
      return acc;
    },
    { video: 0, content: 0, youtube: 0, facebook: 0, instagram: 0, chatgpt: 0, gemini: 0 }
  );

  const handleFieldChange = (dayNum, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [dayNum]: {
        ...(prev[dayNum] || {}),
        [field]: value,
      },
    }));
  };

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">02 | LEARNING, CONTENT & SOCIAL MEDIA TRACKER</h2>
            <p className="section-desc">
              Tick learning and content tasks when completed. Enter actual minutes spent on each platform.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="pill teal">Course days: {totals.video}/31</span>
            <span className="pill teal">Content days: {totals.content}/31</span>
            <span className="pill">
              AI tools: {totals.chatgpt + totals.gemini}m • Social: {totals.youtube + totals.facebook + totals.instagram}m
            </span>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tracker-table">
            <thead>
              <tr>
                <th className="center" style={{ width: 68 }}>Day</th>
                <th className="center" style={{ width: 120 }}>
                  <div>Video editing</div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>course (1h)</div>
                </th>
                <th className="center" style={{ width: 105 }}>
                  <div>Content</div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>creation</div>
                </th>
                {MINUTE_COLUMNS.map((col) => (
                  <th key={col.key} className="center" style={{ width: 92 }}>
                    <div>{col.label}</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 500, color: 'var(--slate-500)' }}>{col.sub}</div>
                  </th>
                ))}
                <th>Notes / content made</th>
              </tr>
            </thead>
            <tbody>
              {learningContentDays.map((row) => {
                const isToday = row.day_number === selectedDay;
                const isWeekStart = row.day_number > 1 && (row.day_number - 1) % 7 === 0;
                const dateLabel = getDateForDay(cycle.start_date, row.day_number);
                const d = drafts[row.day_number] || {};

                return (
                  <tr
                    key={row.day_number}
                    className={`${isToday ? 'today-row' : ''} ${isWeekStart ? 'week-divider' : ''}`}
                  >
                    <td className="center">
                      <span className="day-badge">{row.day_number}</span>
                      {dateLabel && <span className="date-sub">{dateLabel}</span>}
                    </td>

                    <td className="center">
                      <button
                        type="button"
                        className={`check-cell-btn ${row.video_editing_course ? 'checked' : ''}`}
                        onClick={() =>
                          onUpdateLearning(row.day_number, {
                            video_editing_course: !row.video_editing_course,
                          })
                        }
                      >
                        <Check size={16} />
                      </button>
                    </td>

                    <td className="center">
                      <button
                        type="button"
                        className={`check-cell-btn ${row.content_creation ? 'checked' : ''}`}
                        onClick={() =>
                          onUpdateLearning(row.day_number, {
                            content_creation: !row.content_creation,
                          })
                        }
                      >
                        <Check size={16} />
                      </button>
                    </td>

                    {MINUTE_COLUMNS.map((col) => (
                      <td key={col.key}>
                        <input
                          type="number"
                          min="0"
                          className="cell-input num"
                          placeholder="0"
                          value={d[col.key] ?? ''}
                          onChange={(e) => handleFieldChange(row.day_number, col.key, e.target.value)}
                          onBlur={(e) => {
                            const num = Math.max(0, Math.round(Number(e.target.value || 0)));
                            if (num !== Number(row[col.key] || 0)) {
                              onUpdateLearning(row.day_number, { [col.key]: num });
                            }
                          }}
                        />
                      </td>
                    ))}

                    <td>
                      <input
                        className="cell-input notes"
                        placeholder="Topic, reel, video note..."
                        value={d.notes_content ?? ''}
                        onChange={(e) => handleFieldChange(row.day_number, 'notes_content', e.target.value)}
                        onBlur={(e) => {
                          if (e.target.value !== (row.notes_content || '')) {
                            onUpdateLearning(row.day_number, { notes_content: e.target.value });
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
                <td className="center">{totals.video} / 31</td>
                <td className="center">{totals.content} / 31</td>
                <td className="center">{totals.youtube}m</td>
                <td className="center">{totals.facebook}m</td>
                <td className="center">{totals.instagram}m</td>
                <td className="center">{totals.chatgpt}m</td>
                <td className="center">{totals.gemini}m</td>
                <td>
                  Total minutes: {totals.youtube + totals.facebook + totals.instagram + totals.chatgpt + totals.gemini}m
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Weekly Content Checklist */}
      <div className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title" style={{ fontSize: '1.15rem' }}>
              Weekly content checklist
            </h3>
            <p className="section-desc">
              Tick each content slot as you publish throughout Weeks 1–5
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tracker-table">
            <thead>
              <tr>
                <th className="center" style={{ width: 120 }}>Week</th>
                <th className="center">YouTube AI (3)</th>
                <th className="center">Instagram AI (3)</th>
                <th className="center">Shop/job posts (2)</th>
                <th className="center">Clothes post (1)</th>
              </tr>
            </thead>
            <tbody>
              {weeklyContentChecklist.map((w) => (
                <tr key={w.week_number}>
                  <td className="center" style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
                    Week {w.week_number}
                  </td>

                  <td className="center">
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      {['youtube_ai_1', 'youtube_ai_2', 'youtube_ai_3'].map((k, idx) => (
                        <button
                          key={k}
                          type="button"
                          className={`check-cell-btn ${w[k] ? 'checked' : ''}`}
                          onClick={() => onToggleWeeklyContent(w.week_number, { [k]: !w[k] })}
                          title={`Week ${w.week_number} YouTube AI #${idx + 1}`}
                        >
                          <Check size={15} />
                        </button>
                      ))}
                    </div>
                  </td>

                  <td className="center">
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      {['instagram_ai_1', 'instagram_ai_2', 'instagram_ai_3'].map((k, idx) => (
                        <button
                          key={k}
                          type="button"
                          className={`check-cell-btn ${w[k] ? 'checked' : ''}`}
                          onClick={() => onToggleWeeklyContent(w.week_number, { [k]: !w[k] })}
                          title={`Week ${w.week_number} Instagram AI #${idx + 1}`}
                        >
                          <Check size={15} />
                        </button>
                      ))}
                    </div>
                  </td>

                  <td className="center">
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      {['shop_job_1', 'shop_job_2'].map((k, idx) => (
                        <button
                          key={k}
                          type="button"
                          className={`check-cell-btn ${w[k] ? 'checked' : ''}`}
                          onClick={() => onToggleWeeklyContent(w.week_number, { [k]: !w[k] })}
                          title={`Week ${w.week_number} Shop/Job #${idx + 1}`}
                        >
                          <Check size={15} />
                        </button>
                      ))}
                    </div>
                  </td>

                  <td className="center">
                    <div style={{ display: 'inline-flex', gap: 8 }}>
                      <button
                        type="button"
                        className={`check-cell-btn ${w.clothes_1 ? 'checked' : ''}`}
                        onClick={() => onToggleWeeklyContent(w.week_number, { clothes_1: !w.clothes_1 })}
                        title={`Week ${w.week_number} Clothes Post`}
                      >
                        <Check size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="callout teal" style={{ marginTop: 14 }}>
          <strong>Tip:</strong> Turn one AI topic into a YouTube video and a shorter Instagram Reel to save planning time.
        </div>
      </div>
    </div>
  );
}
