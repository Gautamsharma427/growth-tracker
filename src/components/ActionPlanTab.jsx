import React, { useState, useEffect } from 'react';
import { Check, Languages } from 'lucide-react';

export default function ActionPlanTab({
  data,
  onToggleActionItem,
  onUpdateMonthEndReview,
}) {
  const { phases, questions, progress, review } = data.actionPlan;
  const [showEnglish, setShowEnglish] = useState(false);
  const [reviewDraft, setReviewDraft] = useState(review || {});

  useEffect(() => {
    setReviewDraft(review || {});
  }, [review]);

  const totalItems = phases.reduce((acc, p) => acc + p.items.length, 0);
  const doneItems = phases.reduce(
    (acc, p) => acc + p.items.filter((i) => Boolean(progress[i.key])).length,
    0
  );

  const handleField = (key, val) => {
    setReviewDraft((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="hindi-plan-frame hindi">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <span className={`pill ${doneItems === totalItems ? 'done' : 'teal'}`}>
          {doneItems} / {totalItems} चरण पूरे (Milestones completed)
        </span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setShowEnglish((s) => !s)}
        >
          <Languages size={14} /> {showEnglish ? 'Hide English Subtitles' : 'Show English Translation'}
        </button>
      </div>

      <div className="hindi-plan-header">
        <h2 className="hindi-plan-title">३१ दिनों की कार्ययोजना</h2>
        <p className="hindi-plan-subtitle">
          लक्ष्य: नियमित आदतें, बेहतर कौशल और उपयोगी सामग्री बनाना
        </p>
        {showEnglish && (
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--slate-500)' }}>
            31-Day Action Plan — Goal: Build consistent habits, stronger skills, and useful content
          </p>
        )}
      </div>

      {phases.map((phase) => {
        const phaseDone = phase.items.filter((i) => Boolean(progress[i.key])).length;
        return (
          <div key={phase.id} className="hindi-phase-card">
            <div className="hindi-phase-heading">
              <div>
                <div>{phase.titleHi}</div>
                {showEnglish && (
                  <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--slate-700)', marginTop: 2 }}>
                    {phase.titleEn}
                  </div>
                )}
              </div>
              <span className={`pill ${phaseDone === phase.items.length ? 'done' : ''}`}>
                {phaseDone}/{phase.items.length}
              </span>
            </div>

            <ul className="hindi-phase-list">
              {phase.items.map((item) => {
                const checked = Boolean(progress[item.key]);
                return (
                  <li key={item.key} className={`hindi-phase-item ${checked ? 'done' : ''}`}>
                    <button
                      type="button"
                      className={`check-cell-btn ${checked ? 'checked' : ''}`}
                      style={{ flexShrink: 0, marginTop: 2 }}
                      onClick={() => onToggleActionItem(item.key, !checked)}
                    >
                      <Check size={15} />
                    </button>
                    <div className="hindi-item-text" style={{ fontSize: '0.96rem', lineHeight: 1.55 }}>
                      <div>{item.hi}</div>
                      {showEnglish && (
                        <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>{item.en}</div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {/* Interactive Phase 4 Worksheets (Top 3 habits, 3 improvements, next 31-day goals) */}
      <div className="card" style={{ background: '#f8fafc', marginTop: 18 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '1.02rem', color: 'var(--navy-900)' }}>
          समीक्षा वर्कशीट (Phase 4 Written Reflection & Next 31-Day Goals)
        </h3>
        <div className="two-col">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--teal-700)', marginBottom: 8 }}>
              मेरी सबसे अच्छी तीन आदतें (Top 3 Best Habits)
            </div>
            {['best_habit_1', 'best_habit_2', 'best_habit_3'].map((k, idx) => (
              <input
                key={k}
                className="field-input"
                style={{ marginBottom: 8 }}
                placeholder={`${idx + 1}. अच्छी आदत...`}
                value={reviewDraft[k] || ''}
                onChange={(e) => handleField(k, e.target.value)}
                onBlur={(e) => onUpdateMonthEndReview({ [k]: e.target.value })}
              />
            ))}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--navy-900)', marginBottom: 8 }}>
              सुधार की जरूरत वाले तीन क्षेत्र (3 Areas to Improve)
            </div>
            {['improve_area_1', 'improve_area_2', 'improve_area_3'].map((k, idx) => (
              <input
                key={k}
                className="field-input"
                style={{ marginBottom: 8 }}
                placeholder={`${idx + 1}. सुधार का क्षेत्र...`}
                value={reviewDraft[k] || ''}
                onChange={(e) => handleField(k, e.target.value)}
                onBlur={(e) => onUpdateMonthEndReview({ [k]: e.target.value })}
              />
            ))}
          </div>
        </div>

        <div style={{ marginTop: 8 }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '0.86rem', marginBottom: 6, color: 'var(--navy-900)' }}>
            अगले ३१ दिनों के छोटे, मापने योग्य लक्ष्य (Measurable Goals for Next 31 Days)
          </label>
          <textarea
            rows={2}
            className="field-textarea"
            placeholder="उदाहरण: रोज़ 5 AM उठना, 12 AI रील्स, 10% अधिक बचत..."
            value={reviewDraft.next_31_goals || ''}
            onChange={(e) => handleField('next_31_goals', e.target.value)}
            onBlur={(e) => onUpdateMonthEndReview({ next_31_goals: e.target.value })}
          />
        </div>
      </div>

      {/* Month-end questions */}
      <div style={{ marginTop: 20 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '1.08rem', color: 'var(--navy-900)' }}>
          महीने के अंत में स्वयं से पूछें:
          {showEnglish && (
            <span style={{ marginLeft: 8, fontSize: '0.84rem', fontWeight: 500, color: 'var(--slate-500)' }}>
              (Ask yourself at the end of the month:)
            </span>
          )}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {questions.map((q) => (
            <div key={q.key} style={{ padding: '12px 14px', borderRadius: 10, border: '1px solid var(--slate-200)', background: '#fff' }}>
              <label style={{ display: 'block', fontWeight: 700, fontSize: '0.94rem', color: 'var(--slate-900)', marginBottom: 6 }}>
                {q.numHi} {q.hi}
                {showEnglish && (
                  <span style={{ display: 'block', fontWeight: 500, fontSize: '0.8rem', color: 'var(--slate-500)', marginTop: 2 }}>
                    {q.en}
                  </span>
                )}
              </label>
              <textarea
                rows={2}
                className="field-textarea"
                placeholder="अपना उत्तर यहां लिखें..."
                value={reviewDraft[q.key] || ''}
                onChange={(e) => handleField(q.key, e.target.value)}
                onBlur={(e) => onUpdateMonthEndReview({ [q.key]: e.target.value })}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="hindi-footer-reminder">
        याद रखें: एक दिन छूटने पर हार न मानें। अगले दिन फिर से शुरुआत करें।
        {showEnglish && (
          <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--slate-500)', marginTop: 4 }}>
            Remember: Do not give up if you miss a day. Start again the very next day.
          </div>
        )}
      </div>
    </div>
  );
}
