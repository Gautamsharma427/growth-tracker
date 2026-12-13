import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Clock,
  CheckSquare,
  Tv,
  Wallet,
  BookOpen,
  Sparkles,
  Plus,
  Download,
  Upload,
  Printer,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { api } from './api.js';
import { computeDefaultDay } from './utils/trackerStats.js';
import OverviewTab from './components/OverviewTab.jsx';
import TimetableTab from './components/TimetableTab.jsx';
import HabitsTab from './components/HabitsTab.jsx';
import LearningContentTab from './components/LearningContentTab.jsx';
import WaterMoneyTab from './components/WaterMoneyTab.jsx';
import ActionPlanTab from './components/ActionPlanTab.jsx';
import ManifestationTab from './components/ManifestationTab.jsx';

const TABS = [
  { id: 'overview', label: 'Today & Overview', icon: LayoutDashboard },
  { id: 'timetable', label: 'Daily Time Table', icon: Clock },
  { id: 'habits', label: '01 | Daily Habits', icon: CheckSquare },
  { id: 'learning', label: '02 | Learning & Content', icon: Tv },
  { id: 'water_money', label: '03 | Water & Money', icon: Wallet },
  { id: 'action_plan', label: '३१ दिन कार्ययोजना', icon: BookOpen },
  { id: 'affirmations', label: '04 | 369 Manifestation', icon: Sparkles },
];

export default function App() {
  const [cycles, setCycles] = useState([]);
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedDay, setSelectedDay] = useState(1);
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewCycleModal, setShowNewCycleModal] = useState(false);
  const [newCycleForm, setNewCycleForm] = useState({
    title: '',
    start_date: new Date().toISOString().slice(0, 10),
    currency: '₹',
    default_affirmation: '',
  });

  const loadCycle = useCallback(async (cycleId) => {
    const full = await api.getCycleFull(cycleId);
    setData(full);
    setSelectedDay(computeDefaultDay(full.cycle.start_date));
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const { cycles: list } = await api.getCycles();
      setCycles(list);
      const active = list.find((c) => c.is_active) || list[0];
      if (active) {
        await loadCycle(active.id);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadCycle]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const withSave = async (fn) => {
    setSaveState('saving');
    setErrorMsg('');
    try {
      const res = await fn();
      setSaveState('saved');
      return res;
    } catch (err) {
      setSaveState('error');
      setErrorMsg(err.message || 'Save failed');
      throw err;
    }
  };

  const handleSwitchCycle = async (cycleId) => {
    setLoading(true);
    try {
      await api.updateCycle(cycleId, { is_active: true });
      const { cycles: list } = await api.getCycles();
      setCycles(list);
      await loadCycle(cycleId);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCycle = async (e) => {
    e.preventDefault();
    const res = await withSave(() => api.createCycle(newCycleForm));
    const { cycles: list } = await api.getCycles();
    setCycles(list);
    setData(res.data);
    setSelectedDay(computeDefaultDay(res.data.cycle.start_date));
    setShowNewCycleModal(false);
    setNewCycleForm({
      title: '',
      start_date: new Date().toISOString().slice(0, 10),
      currency: res.data.cycle.currency || '₹',
      default_affirmation: '',
    });
  };

  const handleDeleteCycle = async () => {
    if (!data || cycles.length <= 1) return;
    if (!window.confirm(`Delete "${data.cycle.title}" and all its logged data?`)) return;
    await withSave(() => api.deleteCycle(data.cycle.id));
    await bootstrap();
  };

  const handleExportJson = async () => {
    if (!data) return;
    const exported = await api.exportCycle(data.cycle.id);
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tracker-cycle-${data.cycle.id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await withSave(() => api.importCycle(parsed));
      const { cycles: list } = await api.getCycles();
      setCycles(list);
      setData(res.data);
      setSelectedDay(computeDefaultDay(res.data.cycle.start_date));
    } catch (err) {
      setErrorMsg(err.message || 'Could not import backup JSON');
    }
  };

  const handleUpdateCycle = async (payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({ ...prev, cycle: { ...prev.cycle, ...payload } }));
    const res = await withSave(() => api.updateCycle(cycleId, payload));
    setData((prev) => ({ ...prev, cycle: res.cycle }));
    setCycles((prev) => prev.map((c) => (c.id === cycleId ? res.cycle : c)));
  };

  const handleToggleTimetableCheck = async (payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => {
      const idx = prev.timetableChecks.findIndex(
        (c) => c.day_number === payload.day_number && c.slot_id === payload.slot_id
      );
      const next = [...prev.timetableChecks];
      if (idx >= 0) {
        next[idx] = { ...next[idx], ...payload };
      } else {
        next.push({ cycle_id: cycleId, completed: 0, shifted_note: '', ...payload });
      }
      return { ...prev, timetableChecks: next };
    });
    const res = await withSave(() => api.updateTimetableCheck(cycleId, payload));
    setData((prev) => {
      const idx = prev.timetableChecks.findIndex(
        (c) => c.day_number === payload.day_number && c.slot_id === payload.slot_id
      );
      const next = [...prev.timetableChecks];
      if (idx >= 0) next[idx] = res.check;
      else next.push(res.check);
      return { ...prev, timetableChecks: next };
    });
  };

  const handleSaveTimetableSlots = async (slots) => {
    const cycleId = data.cycle.id;
    const res = await withSave(() => api.saveTimetableSlots(cycleId, slots));
    setData((prev) => ({ ...prev, timetableSlots: res.timetableSlots }));
  };

  const handleResetTimetableSlots = async () => {
    const cycleId = data.cycle.id;
    const res = await withSave(() => api.resetTimetableSlots(cycleId));
    setData((prev) => ({ ...prev, timetableSlots: res.timetableSlots }));
  };

  const handleUpdateHabit = async (day, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      habitDays: prev.habitDays.map((d) => (d.day_number === day ? { ...d, ...payload } : d)),
    }));
    const res = await withSave(() => api.updateHabitDay(cycleId, day, payload));
    setData((prev) => ({
      ...prev,
      habitDays: prev.habitDays.map((d) => (d.day_number === day ? res.habitDay : d)),
    }));
  };

  const handleUpdateReflection = async (week, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      weeklyReflections: prev.weeklyReflections.map((r) =>
        r.week_number === week ? { ...r, ...payload } : r
      ),
    }));
    const res = await withSave(() => api.updateWeeklyReflection(cycleId, week, payload));
    setData((prev) => ({
      ...prev,
      weeklyReflections: prev.weeklyReflections.map((r) =>
        r.week_number === week ? res.reflection : r
      ),
    }));
  };

  const handleUpdateLearning = async (day, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      learningContentDays: prev.learningContentDays.map((d) =>
        d.day_number === day ? { ...d, ...payload } : d
      ),
    }));
    const res = await withSave(() => api.updateLearningDay(cycleId, day, payload));
    setData((prev) => ({
      ...prev,
      learningContentDays: prev.learningContentDays.map((d) =>
        d.day_number === day ? res.learningDay : d
      ),
    }));
  };

  const handleToggleWeeklyContent = async (week, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      weeklyContentChecklist: prev.weeklyContentChecklist.map((w) =>
        w.week_number === week ? { ...w, ...payload } : w
      ),
    }));
    const res = await withSave(() => api.updateWeeklyContent(cycleId, week, payload));
    setData((prev) => ({
      ...prev,
      weeklyContentChecklist: prev.weeklyContentChecklist.map((w) =>
        w.week_number === week ? res.weeklyContent : w
      ),
    }));
  };

  const handleUpdateWaterMoney = async (day, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      waterMoneyDays: prev.waterMoneyDays.map((d) =>
        d.day_number === day ? { ...d, ...payload } : d
      ),
    }));
    const res = await withSave(() => api.updateWaterMoneyDay(cycleId, day, payload));
    setData((prev) => ({
      ...prev,
      waterMoneyDays: prev.waterMoneyDays.map((d) =>
        d.day_number === day ? res.waterMoneyDay : d
      ),
    }));
  };

  const handleAddInvestment = async (payload) => {
    const cycleId = data.cycle.id;
    const res = await withSave(() => api.addInvestment(cycleId, payload));
    setData((prev) => ({
      ...prev,
      monthlyInvestments: [...prev.monthlyInvestments, res.investment],
    }));
  };

  const handleUpdateInvestment = async (invId, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      monthlyInvestments: prev.monthlyInvestments.map((i) =>
        i.id === invId ? { ...i, ...payload } : i
      ),
    }));
    const res = await withSave(() => api.updateInvestment(cycleId, invId, payload));
    setData((prev) => ({
      ...prev,
      monthlyInvestments: prev.monthlyInvestments.map((i) =>
        i.id === invId ? res.investment : i
      ),
    }));
  };

  const handleDeleteInvestment = async (invId) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      monthlyInvestments: prev.monthlyInvestments.filter((i) => i.id !== invId),
    }));
    await withSave(() => api.deleteInvestment(cycleId, invId));
  };

  const handleToggleActionItem = async (itemKey, completed) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      actionPlan: {
        ...prev.actionPlan,
        progress: { ...prev.actionPlan.progress, [itemKey]: completed },
      },
    }));
    await withSave(() => api.toggleActionPlanItem(cycleId, itemKey, completed));
  };

  const handleUpdateMonthEndReview = async (payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      actionPlan: {
        ...prev.actionPlan,
        review: { ...prev.actionPlan.review, ...payload },
      },
    }));
    const res = await withSave(() => api.updateMonthEndReview(cycleId, payload));
    setData((prev) => ({
      ...prev,
      actionPlan: { ...prev.actionPlan, review: res.review },
    }));
  };

  const handleUpdateAffirmationDay = async (day, payload) => {
    const cycleId = data.cycle.id;
    setData((prev) => ({
      ...prev,
      affirmationDays: prev.affirmationDays.map((d) =>
        d.day_number === day ? { ...d, ...payload } : d
      ),
    }));
    const res = await withSave(() => api.updateAffirmationDay(cycleId, day, payload));
    setData((prev) => ({
      ...prev,
      affirmationDays: prev.affirmationDays.map((d) =>
        d.day_number === day ? res.affirmationDay : d
      ),
    }));
  };

  if (loading || !data) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--navy-900)', fontWeight: 700, gap: 10 }}>
        <Loader2 className="spin" size={22} /> Loading 31-Day Personal Growth Tracker...
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-top">
          <div>
            <h1 className="brand-title">31-DAY PERSONAL GROWTH TRACKER</h1>
            <p className="brand-subtitle">
              Daily timetable • habit building • learning • money management
            </p>
          </div>

          <div className="topbar-controls">
            <span className={`save-badge ${saveState}`}>
              {saveState === 'saving' && <Loader2 size={13} />}
              {saveState === 'saved' && <CheckCircle2 size={13} />}
              {saveState === 'error' && <AlertCircle size={13} />}
              {saveState === 'saving' ? 'Saving...' : saveState === 'error' ? 'Error' : 'Saved'}
            </span>

            <select
              className="cycle-select"
              value={data.cycle.id}
              onChange={(e) => handleSwitchCycle(Number(e.target.value))}
              aria-label="Select 31-day cycle"
            >
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              className="currency-select"
              value={data.cycle.currency || '₹'}
              onChange={(e) => handleUpdateCycle({ currency: e.target.value })}
              aria-label="Currency symbol"
              title="Currency symbol"
            >
              <option value="₹">₹ INR</option>
              <option value="$">$ USD</option>
              <option value="€">€ EUR</option>
              <option value="£">£ GBP</option>
            </select>

            <button
              type="button"
              className="btn btn-ghost-light btn-sm"
              onClick={() => setShowNewCycleModal(true)}
            >
              <Plus size={14} /> New 31-Day Cycle
            </button>

            <button
              type="button"
              className="btn btn-ghost-light btn-sm"
              onClick={handleExportJson}
              title="Download JSON backup"
            >
              <Download size={14} /> Export
            </button>

            <label
              className="btn btn-ghost-light btn-sm"
              style={{ cursor: 'pointer' }}
              title="Import JSON backup"
            >
              <Upload size={14} /> Import
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                style={{ display: 'none' }}
              />
            </label>

            <button
              type="button"
              className="btn btn-ghost-light btn-sm"
              onClick={() => window.print()}
              title="Print current tracker view"
            >
              <Printer size={14} />
            </button>

            {cycles.length > 1 && (
              <button
                type="button"
                className="btn btn-ghost-light btn-sm"
                onClick={handleDeleteCycle}
                title="Delete current cycle"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Tracker sections">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                className={`nav-tab ${activeTab === t.id ? 'active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                <Icon size={15} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="main-content">
        {errorMsg && (
          <div className="callout" style={{ borderLeftColor: 'var(--danger)', background: 'var(--danger-bg)', color: 'var(--danger)', marginBottom: 14 }}>
            {errorMsg}
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            data={data}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onNavigate={setActiveTab}
            onUpdateHabit={handleUpdateHabit}
            onUpdateWaterMoney={handleUpdateWaterMoney}
            onToggleWeeklyContent={handleToggleWeeklyContent}
          />
        )}

        {activeTab === 'timetable' && (
          <TimetableTab
            data={data}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onNavigate={setActiveTab}
            onToggleTimetableCheck={handleToggleTimetableCheck}
            onSaveTimetableSlots={handleSaveTimetableSlots}
            onResetTimetableSlots={handleResetTimetableSlots}
          />
        )}

        {activeTab === 'habits' && (
          <HabitsTab
            data={data}
            selectedDay={selectedDay}
            onUpdateCycle={handleUpdateCycle}
            onUpdateHabit={handleUpdateHabit}
            onUpdateReflection={handleUpdateReflection}
          />
        )}

        {activeTab === 'learning' && (
          <LearningContentTab
            data={data}
            selectedDay={selectedDay}
            onUpdateLearning={handleUpdateLearning}
            onToggleWeeklyContent={handleToggleWeeklyContent}
          />
        )}

        {activeTab === 'water_money' && (
          <WaterMoneyTab
            data={data}
            selectedDay={selectedDay}
            onUpdateWaterMoney={handleUpdateWaterMoney}
            onAddInvestment={handleAddInvestment}
            onUpdateInvestment={handleUpdateInvestment}
            onDeleteInvestment={handleDeleteInvestment}
          />
        )}

        {activeTab === 'action_plan' && (
          <ActionPlanTab
            data={data}
            onToggleActionItem={handleToggleActionItem}
            onUpdateMonthEndReview={handleUpdateMonthEndReview}
          />
        )}

        {activeTab === 'affirmations' && (
          <ManifestationTab
            data={data}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onUpdateCycle={handleUpdateCycle}
            onUpdateAffirmationDay={handleUpdateAffirmationDay}
          />
        )}
      </main>

      {showNewCycleModal && (
        <div className="modal-backdrop" onClick={() => setShowNewCycleModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 6px', color: 'var(--navy-900)' }}>Start a New 31-Day Cycle</h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--slate-500)' }}>
              Creates a fresh 31-day tracker with default timetable, habits, content checklist, water/money sheet, Hindi action plan, and 369 tracker.
            </p>
            <form onSubmit={handleCreateCycle} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                  Cycle Title
                </label>
                <input
                  required
                  className="field-input"
                  placeholder={`Cycle ${cycles.length + 1} — Next 31 Days`}
                  value={newCycleForm.title}
                  onChange={(e) => setNewCycleForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    className="field-input"
                    value={newCycleForm.start_date}
                    onChange={(e) => setNewCycleForm((p) => ({ ...p, start_date: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                    Currency
                  </label>
                  <select
                    className="field-input"
                    value={newCycleForm.currency}
                    onChange={(e) => setNewCycleForm((p) => ({ ...p, currency: e.target.value }))}
                  >
                    <option value="₹">₹ INR</option>
                    <option value="$">$ USD</option>
                    <option value="€">€ EUR</option>
                    <option value="£">£ GBP</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
                  369 Cycle Affirmation (optional)
                </label>
                <input
                  className="field-input"
                  placeholder="Positive, clear affirmation..."
                  value={newCycleForm.default_affirmation}
                  onChange={(e) =>
                    setNewCycleForm((p) => ({ ...p, default_affirmation: e.target.value }))
                  }
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowNewCycleModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-teal">
                  Create 31-Day Cycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
