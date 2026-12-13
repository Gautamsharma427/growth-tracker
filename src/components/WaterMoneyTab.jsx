import React, { useState, useEffect } from 'react';
import { Droplets, Plus, Trash2 } from 'lucide-react';
import { countWaterGlasses, formatCurrency, getDateForDay } from '../utils/trackerStats.js';

export default function WaterMoneyTab({
  data,
  selectedDay,
  onUpdateWaterMoney,
  onAddInvestment,
  onUpdateInvestment,
  onDeleteInvestment,
}) {
  const { cycle, waterMoneyDays, monthlyInvestments } = data;
  const currency = cycle.currency || '₹';

  const [dayDrafts, setDayDrafts] = useState({});
  const [invDrafts, setInvDrafts] = useState({});

  useEffect(() => {
    const map = {};
    for (const r of waterMoneyDays) {
      map[r.day_number] = {
        income: r.income ? String(r.income) : '',
        expense: r.expense ? String(r.expense) : '',
        saved: r.saved ? String(r.saved) : '',
        invested: r.invested ? String(r.invested) : '',
        notes: r.notes || '',
      };
    }
    setDayDrafts(map);
  }, [waterMoneyDays]);

  useEffect(() => {
    const map = {};
    for (const inv of monthlyInvestments) {
      map[inv.id] = {
        month_label: inv.month_label || '',
        opening_value: inv.opening_value ? String(inv.opening_value) : '',
        amount_invested: inv.amount_invested ? String(inv.amount_invested) : '',
        investment_fund: inv.investment_fund || '',
        closing_value: inv.closing_value ? String(inv.closing_value) : '',
        review_date: inv.review_date || '',
      };
    }
    setInvDrafts(map);
  }, [monthlyInvestments]);

  const totals = waterMoneyDays.reduce(
    (acc, r) => {
      acc.water += countWaterGlasses(r);
      acc.income += Number(r.income || 0);
      acc.expense += Number(r.expense || 0);
      acc.saved += Number(r.saved || 0);
      acc.invested += Number(r.invested || 0);
      return acc;
    },
    { water: 0, income: 0, expense: 0, saved: 0, invested: 0 }
  );

  const handleDayDraft = (dayNum, field, val) => {
    setDayDrafts((prev) => ({
      ...prev,
      [dayNum]: { ...(prev[dayNum] || {}), [field]: val },
    }));
  };

  const handleInvDraft = (id, field, val) => {
    setInvDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: val },
    }));
  };

  return (
    <div>
      {/* Financial & Water KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Water</div>
          <div className="kpi-value" style={{ color: 'var(--water)' }}>
            {totals.water} / {31 * 6}
          </div>
          <div className="kpi-sub">glasses across 31 days</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Income</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>
            {formatCurrency(totals.income, currency)}
          </div>
          <div className="kpi-sub">Net (Income − Expense): {formatCurrency(totals.income - totals.expense, currency)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Expense</div>
          <div className="kpi-value" style={{ color: 'var(--danger)' }}>
            {formatCurrency(totals.expense, currency)}
          </div>
          <div className="kpi-sub">Avg/day: {formatCurrency(totals.expense / 31, currency)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Saved + Invested</div>
          <div className="kpi-value" style={{ color: 'var(--teal-700)' }}>
            {formatCurrency(totals.saved + totals.invested, currency)}
          </div>
          <div className="kpi-sub">
            Saved {formatCurrency(totals.saved, currency)} • Invested {formatCurrency(totals.invested, currency)}
          </div>
        </div>
      </div>

      {/* Daily Water & Money Table */}
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">03 | WATER, DAILY MONEY & MONTHLY INVESTMENT TRACKER</h2>
            <p className="section-desc">
              <strong>DAILY WATER</strong> — tick each glass. <strong>DAILY MONEY</strong> — enter amounts in {currency}.
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tracker-table">
            <thead>
              <tr>
                <th className="center" style={{ width: 68 }}>Day</th>
                <th className="center">Water 1</th>
                <th className="center">2</th>
                <th className="center">3</th>
                <th className="center">4</th>
                <th className="center">5</th>
                <th className="center">6</th>
                <th className="center" style={{ minWidth: 96 }}>Income {currency}</th>
                <th className="center" style={{ minWidth: 96 }}>Expense {currency}</th>
                <th className="center" style={{ minWidth: 96 }}>Saved {currency}</th>
                <th className="center" style={{ minWidth: 96 }}>Invested {currency}</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {waterMoneyDays.map((row) => {
                const isToday = row.day_number === selectedDay;
                const isWeekStart = row.day_number > 1 && (row.day_number - 1) % 7 === 0;
                const dateLabel = getDateForDay(cycle.start_date, row.day_number);
                const d = dayDrafts[row.day_number] || {};

                return (
                  <tr
                    key={row.day_number}
                    className={`${isToday ? 'today-row' : ''} ${isWeekStart ? 'week-divider' : ''}`}
                  >
                    <td className="center">
                      <span className="day-badge">{row.day_number}</span>
                      {dateLabel && <span className="date-sub">{dateLabel}</span>}
                    </td>

                    {[1, 2, 3, 4, 5, 6].map((idx) => {
                      const field = `water_${idx}`;
                      const filled = Boolean(row[field]);
                      return (
                        <td key={field} className="center">
                          <button
                            type="button"
                            className={`water-btn ${filled ? 'filled' : ''}`}
                            onClick={() => onUpdateWaterMoney(row.day_number, { [field]: !filled })}
                            title={`Day ${row.day_number} Glass ${idx}`}
                          >
                            <Droplets size={14} />
                          </button>
                        </td>
                      );
                    })}

                    {['income', 'expense', 'saved', 'invested'].map((field) => (
                      <td key={field}>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="cell-input num"
                          placeholder="0"
                          value={d[field] ?? ''}
                          onChange={(e) => handleDayDraft(row.day_number, field, e.target.value)}
                          onBlur={(e) => {
                            const num = Math.max(0, Number(e.target.value || 0));
                            if (num !== Number(row[field] || 0)) {
                              onUpdateWaterMoney(row.day_number, { [field]: num });
                            }
                          }}
                        />
                      </td>
                    ))}

                    <td>
                      <input
                        className="cell-input notes"
                        placeholder="Expense/income details..."
                        value={d.notes ?? ''}
                        onChange={(e) => handleDayDraft(row.day_number, 'notes', e.target.value)}
                        onBlur={(e) => {
                          if (e.target.value !== (row.notes || '')) {
                            onUpdateWaterMoney(row.day_number, { notes: e.target.value });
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
                <td colSpan={6} className="center">
                  {totals.water} glasses ({(totals.water / 31).toFixed(1)} avg/day)
                </td>
                <td style={{ textAlign: 'right' }}>{formatCurrency(totals.income, currency)}</td>
                <td style={{ textAlign: 'right' }}>{formatCurrency(totals.expense, currency)}</td>
                <td style={{ textAlign: 'right' }}>{formatCurrency(totals.saved, currency)}</td>
                <td style={{ textAlign: 'right' }}>{formatCurrency(totals.invested, currency)}</td>
                <td>Net: {formatCurrency(totals.income - totals.expense, currency)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Monthly Investment Tracker */}
      <div className="card">
        <div className="section-header">
          <div>
            <h3 className="section-title" style={{ fontSize: '1.15rem' }}>
              MONTHLY INVESTMENT TRACKER
            </h3>
            <p className="section-desc">
              Track opening value, additions, fund names, closing value, and net gain/loss
            </p>
          </div>
          <button
            className="btn btn-teal btn-sm"
            onClick={() =>
              onAddInvestment({
                month_label: cycle.start_date ? cycle.start_date.slice(0, 7) : 'Month',
                opening_value: 0,
                amount_invested: 0,
                investment_fund: '',
                closing_value: 0,
                review_date: '',
              })
            }
          >
            <Plus size={14} /> Add Investment Row
          </button>
        </div>

        <div className="table-scroll">
          <table className="tracker-table">
            <thead>
              <tr>
                <th style={{ minWidth: 120 }}>Month</th>
                <th style={{ minWidth: 130 }}>Opening value {currency}</th>
                <th style={{ minWidth: 135 }}>Amount invested {currency}</th>
                <th style={{ minWidth: 200 }}>Investment / fund</th>
                <th style={{ minWidth: 130 }}>Closing value {currency}</th>
                <th style={{ minWidth: 130 }}>Gain / Loss</th>
                <th style={{ minWidth: 140 }}>Review date</th>
                <th className="center" style={{ width: 60 }}>Del</th>
              </tr>
            </thead>
            <tbody>
              {monthlyInvestments.map((inv) => {
                const d = invDrafts[inv.id] || {};
                const open = Number(d.opening_value || 0);
                const added = Number(d.amount_invested || 0);
                const close = Number(d.closing_value || 0);
                const gain = close - (open + added);

                return (
                  <tr key={inv.id}>
                    <td>
                      <input
                        className="cell-input"
                        placeholder="e.g. Dec 2026"
                        value={d.month_label ?? ''}
                        onChange={(e) => handleInvDraft(inv.id, 'month_label', e.target.value)}
                        onBlur={(e) => onUpdateInvestment(inv.id, { month_label: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        className="cell-input num"
                        placeholder="0"
                        value={d.opening_value ?? ''}
                        onChange={(e) => handleInvDraft(inv.id, 'opening_value', e.target.value)}
                        onBlur={(e) =>
                          onUpdateInvestment(inv.id, { opening_value: Number(e.target.value || 0) })
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        className="cell-input num"
                        placeholder="0"
                        value={d.amount_invested ?? ''}
                        onChange={(e) => handleInvDraft(inv.id, 'amount_invested', e.target.value)}
                        onBlur={(e) =>
                          onUpdateInvestment(inv.id, { amount_invested: Number(e.target.value || 0) })
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="cell-input"
                        placeholder="Index fund, SIP, Gold..."
                        value={d.investment_fund ?? ''}
                        onChange={(e) => handleInvDraft(inv.id, 'investment_fund', e.target.value)}
                        onBlur={(e) => onUpdateInvestment(inv.id, { investment_fund: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        className="cell-input num"
                        placeholder="0"
                        value={d.closing_value ?? ''}
                        onChange={(e) => handleInvDraft(inv.id, 'closing_value', e.target.value)}
                        onBlur={(e) =>
                          onUpdateInvestment(inv.id, { closing_value: Number(e.target.value || 0) })
                        }
                      />
                    </td>
                    <td
                      style={{
                        textAlign: 'right',
                        fontWeight: 700,
                        color: gain > 0 ? 'var(--success)' : gain < 0 ? 'var(--danger)' : 'var(--slate-500)',
                      }}
                    >
                      {gain >= 0 ? '+' : ''}
                      {formatCurrency(gain, currency)}
                    </td>
                    <td>
                      <input
                        type="date"
                        className="cell-input"
                        value={d.review_date ?? ''}
                        onChange={(e) => {
                          handleInvDraft(inv.id, 'review_date', e.target.value);
                          onUpdateInvestment(inv.id, { review_date: e.target.value });
                        }}
                      />
                    </td>
                    <td className="center">
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => onDeleteInvestment(inv.id)}
                        title="Remove row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="callout gold" style={{ marginTop: 14 }}>
          Record keeping only: consider essential expenses and emergency savings before investing.
        </div>
      </div>
    </div>
  );
}
