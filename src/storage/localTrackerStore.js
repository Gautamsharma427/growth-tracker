import {
  DEFAULT_TIMETABLE_SLOTS,
  ACTION_PLAN_PHASES,
  ACTION_PLAN_QUESTIONS,
} from '../utils/defaults.js';

const STORAGE_KEY = 'personal_growth_tracker_31_v1';

function toBoolInt(val) {
  return val ? 1 : 0;
}

function toNumber(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function cloneArray(arr, expectedLen) {
  if (!Array.isArray(arr)) return Array.from({ length: expectedLen }, () => '');
  return Array.from({ length: expectedLen }, (_, i) =>
    typeof arr[i] === 'string' ? arr[i] : ''
  );
}

function buildSeedCycle(id, { title, start_date = '', end_date = '', currency = '₹', default_affirmation = '' }, nextSlotIdRef, nextInvIdRef) {
  const cycle = {
    id,
    title,
    start_date,
    end_date,
    currency,
    default_affirmation,
    is_active: 1,
    created_at: new Date().toISOString(),
  };

  const timetableSlots = DEFAULT_TIMETABLE_SLOTS.map((slot) => ({
    id: nextSlotIdRef.current++,
    cycle_id: id,
    sort_order: slot.sort_order,
    time_range: slot.time_range,
    activity: slot.activity,
    instructions: slot.instructions,
    linked_section: slot.linked_section,
  }));

  const habitDays = Array.from({ length: 31 }, (_, i) => ({
    cycle_id: id,
    day_number: i + 1,
    book_reading: 0,
    meditation: 0,
    money_manifestation: 0,
    wake_5am: 0,
    exercise_15m: 0,
    notes_win: '',
  }));

  const weeklyReflections = Array.from({ length: 5 }, (_, i) => ({
    cycle_id: id,
    week_number: i + 1,
    went_well: '',
    will_improve: '',
  }));

  const learningContentDays = Array.from({ length: 31 }, (_, i) => ({
    cycle_id: id,
    day_number: i + 1,
    video_editing_course: 0,
    content_creation: 0,
    youtube_minutes: 0,
    facebook_minutes: 0,
    instagram_minutes: 0,
    chatgpt_minutes: 0,
    gemini_minutes: 0,
    notes_content: '',
  }));

  const weeklyContentChecklist = Array.from({ length: 5 }, (_, i) => ({
    cycle_id: id,
    week_number: i + 1,
    youtube_ai_1: 0,
    youtube_ai_2: 0,
    youtube_ai_3: 0,
    instagram_ai_1: 0,
    instagram_ai_2: 0,
    instagram_ai_3: 0,
    shop_job_1: 0,
    shop_job_2: 0,
    clothes_1: 0,
  }));

  const waterMoneyDays = Array.from({ length: 31 }, (_, i) => ({
    cycle_id: id,
    day_number: i + 1,
    water_1: 0,
    water_2: 0,
    water_3: 0,
    water_4: 0,
    water_5: 0,
    water_6: 0,
    income: 0,
    expense: 0,
    saved: 0,
    invested: 0,
    notes: '',
  }));

  const monthlyInvestments = [
    {
      id: nextInvIdRef.current++,
      cycle_id: id,
      month_label: start_date ? start_date.slice(0, 7) : 'Month 1',
      opening_value: 0,
      amount_invested: 0,
      investment_fund: '',
      closing_value: 0,
      review_date: '',
      sort_order: 1,
    },
  ];

  const actionProgress = {};
  for (const phase of ACTION_PLAN_PHASES) {
    for (const item of phase.items) {
      actionProgress[item.key] = false;
    }
  }

  const review = {
    cycle_id: id,
    best_habit_1: '',
    best_habit_2: '',
    best_habit_3: '',
    improve_area_1: '',
    improve_area_2: '',
    improve_area_3: '',
    next_31_goals: '',
    q1_habit: '',
    q2_learning: '',
    q3_improve: '',
  };

  const affirmationDays = Array.from({ length: 31 }, (_, i) => ({
    cycle_id: id,
    day_number: i + 1,
    affirmation_text: '',
    morning_entries: ['', '', ''],
    afternoon_entries: ['', '', '', '', '', ''],
    night_entries: ['', '', '', '', '', '', '', '', ''],
    real_action: '',
  }));

  return {
    cycle,
    timetableSlots,
    timetableChecks: [],
    habitDays,
    weeklyReflections,
    learningContentDays,
    weeklyContentChecklist,
    waterMoneyDays,
    monthlyInvestments,
    actionProgress,
    review,
    affirmationDays,
  };
}

function hydrateFullData(record) {
  return {
    cycle: record.cycle,
    timetableSlots: record.timetableSlots,
    timetableChecks: record.timetableChecks,
    habitDays: record.habitDays,
    weeklyReflections: record.weeklyReflections,
    learningContentDays: record.learningContentDays,
    weeklyContentChecklist: record.weeklyContentChecklist,
    waterMoneyDays: record.waterMoneyDays,
    monthlyInvestments: record.monthlyInvestments,
    actionPlan: {
      phases: ACTION_PLAN_PHASES,
      questions: ACTION_PLAN_QUESTIONS,
      progress: record.actionProgress,
      review: record.review,
    },
    affirmationDays: record.affirmationDays,
  };
}

export function createLocalTrackerStore(storageBackend = globalThis.localStorage) {
  function createInitialState() {
    const today = new Date();
    const startStr = today.toISOString().slice(0, 10);
    const endDate = new Date(today.getTime() + 30 * 86400000);
    const endStr = endDate.toISOString().slice(0, 10);

    const nextSlotIdRef = { current: 1 };
    const nextInvIdRef = { current: 1 };
    const first = buildSeedCycle(
      1,
      {
        title: 'Cycle 1 — 31-Day Growth Sprint',
        start_date: startStr,
        end_date: endStr,
        currency: '₹',
        default_affirmation:
          'I am disciplined, focused, and growing stronger and wealthier every single day.',
      },
      nextSlotIdRef,
      nextInvIdRef
    );

    return {
      nextCycleId: 2,
      nextSlotId: nextSlotIdRef.current,
      nextInvId: nextInvIdRef.current,
      records: [first],
    };
  }

  function loadState() {
    try {
      const raw = storageBackend.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.records) && parsed.records.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fall through to seed
    }
    const seeded = createInitialState();
    saveState(seeded);
    return seeded;
  }

  function saveState(state) {
    storageBackend.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function findRecord(state, cycleId) {
    const id = Number(cycleId);
    const record = state.records.find((r) => r.cycle.id === id);
    if (!record) throw new Error('Cycle not found');
    return record;
  }

  return {
    async getCycles() {
      const state = loadState();
      return { cycles: state.records.map((r) => r.cycle) };
    },

    async createCycle(payload = {}) {
      const state = loadState();
      const start_date = String(payload.start_date || new Date().toISOString().slice(0, 10));
      let end_date = String(payload.end_date || '');
      if (!end_date && start_date) {
        const parsed = new Date(`${start_date}T00:00:00Z`);
        if (!Number.isNaN(parsed.getTime())) {
          end_date = new Date(parsed.getTime() + 30 * 86400000).toISOString().slice(0, 10);
        }
      }

      for (const r of state.records) {
        r.cycle.is_active = 0;
      }

      const nextSlotIdRef = { current: state.nextSlotId };
      const nextInvIdRef = { current: state.nextInvId };
      const created = buildSeedCycle(
        state.nextCycleId++,
        {
          title: String(payload.title || '').trim() || `Cycle ${state.records.length + 1} — 31 Days`,
          start_date,
          end_date,
          currency: String(payload.currency || '₹').slice(0, 4),
          default_affirmation: String(payload.default_affirmation || ''),
        },
        nextSlotIdRef,
        nextInvIdRef
      );
      state.nextSlotId = nextSlotIdRef.current;
      state.nextInvId = nextInvIdRef.current;
      state.records.push(created);
      saveState(state);
      return { data: hydrateFullData(created) };
    },

    async updateCycle(cycleId, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      if (payload.is_active) {
        for (const r of state.records) r.cycle.is_active = 0;
      }
      const c = rec.cycle;
      rec.cycle = {
        ...c,
        title: payload.title !== undefined ? String(payload.title) : c.title,
        start_date: payload.start_date !== undefined ? String(payload.start_date) : c.start_date,
        end_date: payload.end_date !== undefined ? String(payload.end_date) : c.end_date,
        currency: payload.currency !== undefined ? String(payload.currency).slice(0, 4) : c.currency,
        default_affirmation:
          payload.default_affirmation !== undefined
            ? String(payload.default_affirmation)
            : c.default_affirmation,
        is_active: payload.is_active !== undefined ? toBoolInt(payload.is_active) : c.is_active,
      };
      saveState(state);
      return { cycle: rec.cycle };
    },

    async deleteCycle(cycleId) {
      const state = loadState();
      if (state.records.length <= 1) {
        throw new Error('Cannot delete the only remaining cycle');
      }
      const id = Number(cycleId);
      const next = state.records.filter((r) => r.cycle.id !== id);
      if (next.length === state.records.length) {
        throw new Error('Cycle not found');
      }
      state.records = next;
      if (!state.records.some((r) => r.cycle.is_active)) {
        state.records[0].cycle.is_active = 1;
      }
      saveState(state);
      return { ok: true };
    },

    async getCycleFull(cycleId) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      return hydrateFullData(rec);
    },

    async exportCycle(cycleId) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      return hydrateFullData(rec);
    },

    async importCycle(rawData) {
      if (!rawData || typeof rawData !== 'object' || !rawData.cycle) {
        throw new Error('Invalid tracker backup file');
      }
      const state = loadState();
      for (const r of state.records) r.cycle.is_active = 0;

      const newId = state.nextCycleId++;
      const nextSlotIdRef = { current: state.nextSlotId };
      const nextInvIdRef = { current: state.nextInvId };
      const base = buildSeedCycle(
        newId,
        {
          title: String(rawData.cycle.title || `Imported Cycle ${newId}`),
          start_date: String(rawData.cycle.start_date || ''),
          end_date: String(rawData.cycle.end_date || ''),
          currency: String(rawData.cycle.currency || '₹').slice(0, 4),
          default_affirmation: String(rawData.cycle.default_affirmation || ''),
        },
        nextSlotIdRef,
        nextInvIdRef
      );

      const slotIdMap = new Map();
      if (Array.isArray(rawData.timetableSlots) && rawData.timetableSlots.length > 0) {
        base.timetableSlots = rawData.timetableSlots.map((s, idx) => {
          const newSlotId = nextSlotIdRef.current++;
          if (s.id !== undefined) slotIdMap.set(s.id, newSlotId);
          return {
            id: newSlotId,
            cycle_id: newId,
            sort_order: idx + 1,
            time_range: String(s.time_range || ''),
            activity: String(s.activity || ''),
            instructions: String(s.instructions || ''),
            linked_section: String(s.linked_section || 'timetable'),
          };
        });
      }

      if (Array.isArray(rawData.timetableChecks)) {
        base.timetableChecks = rawData.timetableChecks
          .map((c) => {
            const mappedSlotId = slotIdMap.get(c.slot_id);
            if (!mappedSlotId) return null;
            return {
              cycle_id: newId,
              day_number: Number(c.day_number),
              slot_id: mappedSlotId,
              completed: toBoolInt(c.completed),
              shifted_note: String(c.shifted_note || ''),
            };
          })
          .filter(Boolean);
      }

      if (Array.isArray(rawData.habitDays)) {
        for (const h of rawData.habitDays) {
          const target = base.habitDays.find((d) => d.day_number === Number(h.day_number));
          if (target) {
            target.book_reading = toBoolInt(h.book_reading);
            target.meditation = toBoolInt(h.meditation);
            target.money_manifestation = toBoolInt(h.money_manifestation);
            target.wake_5am = toBoolInt(h.wake_5am);
            target.exercise_15m = toBoolInt(h.exercise_15m);
            target.notes_win = String(h.notes_win || '');
          }
        }
      }

      if (Array.isArray(rawData.weeklyReflections)) {
        for (const r of rawData.weeklyReflections) {
          const target = base.weeklyReflections.find((w) => w.week_number === Number(r.week_number));
          if (target) {
            target.went_well = String(r.went_well || '');
            target.will_improve = String(r.will_improve || '');
          }
        }
      }

      if (Array.isArray(rawData.learningContentDays)) {
        for (const l of rawData.learningContentDays) {
          const target = base.learningContentDays.find((d) => d.day_number === Number(l.day_number));
          if (target) {
            target.video_editing_course = toBoolInt(l.video_editing_course);
            target.content_creation = toBoolInt(l.content_creation);
            target.youtube_minutes = Math.max(0, Math.round(toNumber(l.youtube_minutes)));
            target.facebook_minutes = Math.max(0, Math.round(toNumber(l.facebook_minutes)));
            target.instagram_minutes = Math.max(0, Math.round(toNumber(l.instagram_minutes)));
            target.chatgpt_minutes = Math.max(0, Math.round(toNumber(l.chatgpt_minutes)));
            target.gemini_minutes = Math.max(0, Math.round(toNumber(l.gemini_minutes)));
            target.notes_content = String(l.notes_content || '');
          }
        }
      }

      if (Array.isArray(rawData.weeklyContentChecklist)) {
        for (const wc of rawData.weeklyContentChecklist) {
          const target = base.weeklyContentChecklist.find((w) => w.week_number === Number(wc.week_number));
          if (target) {
            target.youtube_ai_1 = toBoolInt(wc.youtube_ai_1);
            target.youtube_ai_2 = toBoolInt(wc.youtube_ai_2);
            target.youtube_ai_3 = toBoolInt(wc.youtube_ai_3);
            target.instagram_ai_1 = toBoolInt(wc.instagram_ai_1);
            target.instagram_ai_2 = toBoolInt(wc.instagram_ai_2);
            target.instagram_ai_3 = toBoolInt(wc.instagram_ai_3);
            target.shop_job_1 = toBoolInt(wc.shop_job_1);
            target.shop_job_2 = toBoolInt(wc.shop_job_2);
            target.clothes_1 = toBoolInt(wc.clothes_1);
          }
        }
      }

      if (Array.isArray(rawData.waterMoneyDays)) {
        for (const wm of rawData.waterMoneyDays) {
          const target = base.waterMoneyDays.find((d) => d.day_number === Number(wm.day_number));
          if (target) {
            target.water_1 = toBoolInt(wm.water_1);
            target.water_2 = toBoolInt(wm.water_2);
            target.water_3 = toBoolInt(wm.water_3);
            target.water_4 = toBoolInt(wm.water_4);
            target.water_5 = toBoolInt(wm.water_5);
            target.water_6 = toBoolInt(wm.water_6);
            target.income = Math.max(0, toNumber(wm.income));
            target.expense = Math.max(0, toNumber(wm.expense));
            target.saved = Math.max(0, toNumber(wm.saved));
            target.invested = Math.max(0, toNumber(wm.invested));
            target.notes = String(wm.notes || '');
          }
        }
      }

      if (Array.isArray(rawData.monthlyInvestments)) {
        base.monthlyInvestments = rawData.monthlyInvestments.map((inv, idx) => ({
          id: nextInvIdRef.current++,
          cycle_id: newId,
          month_label: String(inv.month_label || ''),
          opening_value: toNumber(inv.opening_value),
          amount_invested: toNumber(inv.amount_invested),
          investment_fund: String(inv.investment_fund || ''),
          closing_value: toNumber(inv.closing_value),
          review_date: String(inv.review_date || ''),
          sort_order: idx + 1,
        }));
      }

      if (rawData.actionPlan?.progress) {
        base.actionProgress = { ...base.actionProgress, ...rawData.actionPlan.progress };
      }
      if (rawData.actionPlan?.review) {
        base.review = { ...base.review, ...rawData.actionPlan.review, cycle_id: newId };
      }

      if (Array.isArray(rawData.affirmationDays)) {
        for (const aff of rawData.affirmationDays) {
          const target = base.affirmationDays.find((d) => d.day_number === Number(aff.day_number));
          if (target) {
            target.affirmation_text = String(aff.affirmation_text || '');
            target.morning_entries = cloneArray(aff.morning_entries, 3);
            target.afternoon_entries = cloneArray(aff.afternoon_entries, 6);
            target.night_entries = cloneArray(aff.night_entries, 9);
            target.real_action = String(aff.real_action || '');
          }
        }
      }

      state.nextSlotId = nextSlotIdRef.current;
      state.nextInvId = nextInvIdRef.current;
      state.records.push(base);
      saveState(state);
      return { data: hydrateFullData(base) };
    },

    async saveTimetableSlots(cycleId, slots) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const nextSlots = (Array.isArray(slots) ? slots : []).map((slot, idx) => ({
        id: slot.id ? Number(slot.id) : state.nextSlotId++,
        cycle_id: rec.cycle.id,
        sort_order: idx + 1,
        time_range: String(slot.time_range || ''),
        activity: String(slot.activity || ''),
        instructions: String(slot.instructions || ''),
        linked_section: String(slot.linked_section || 'timetable'),
      }));
      const validIds = new Set(nextSlots.map((s) => s.id));
      rec.timetableSlots = nextSlots;
      rec.timetableChecks = rec.timetableChecks.filter((c) => validIds.has(c.slot_id));
      saveState(state);
      return { timetableSlots: rec.timetableSlots };
    },

    async resetTimetableSlots(cycleId) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      rec.timetableSlots = DEFAULT_TIMETABLE_SLOTS.map((slot) => ({
        id: state.nextSlotId++,
        cycle_id: rec.cycle.id,
        sort_order: slot.sort_order,
        time_range: slot.time_range,
        activity: slot.activity,
        instructions: slot.instructions,
        linked_section: slot.linked_section,
      }));
      rec.timetableChecks = [];
      saveState(state);
      return { timetableSlots: rec.timetableSlots };
    },

    async updateTimetableCheck(cycleId, payload) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const dayNumber = Number(payload?.day_number);
      const slotId = Number(payload?.slot_id);
      if (!(dayNumber >= 1 && dayNumber <= 31) || !slotId) {
        throw new Error('Valid day_number (1-31) and slot_id required');
      }
      const existing = rec.timetableChecks.find(
        (c) => c.day_number === dayNumber && c.slot_id === slotId
      );
      if (existing) {
        if (payload.completed !== undefined) existing.completed = toBoolInt(payload.completed);
        if (payload.shifted_note !== undefined) existing.shifted_note = String(payload.shifted_note);
        saveState(state);
        return { check: existing };
      }
      const check = {
        cycle_id: rec.cycle.id,
        day_number: dayNumber,
        slot_id: slotId,
        completed: payload.completed !== undefined ? toBoolInt(payload.completed) : 0,
        shifted_note: payload.shifted_note !== undefined ? String(payload.shifted_note) : '',
      };
      rec.timetableChecks.push(check);
      saveState(state);
      return { check };
    },

    async updateHabitDay(cycleId, day, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const dayNum = Number(day);
      const row = rec.habitDays.find((d) => d.day_number === dayNum);
      if (!row) throw new Error('Habit day not found');

      if (payload.book_reading !== undefined) row.book_reading = toBoolInt(payload.book_reading);
      if (payload.meditation !== undefined) row.meditation = toBoolInt(payload.meditation);
      if (payload.money_manifestation !== undefined)
        row.money_manifestation = toBoolInt(payload.money_manifestation);
      if (payload.wake_5am !== undefined) row.wake_5am = toBoolInt(payload.wake_5am);
      if (payload.exercise_15m !== undefined) row.exercise_15m = toBoolInt(payload.exercise_15m);
      if (payload.notes_win !== undefined) row.notes_win = String(payload.notes_win);

      saveState(state);
      return { habitDay: row };
    },

    async updateWeeklyReflection(cycleId, week, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const weekNum = Number(week);
      const row = rec.weeklyReflections.find((r) => r.week_number === weekNum);
      if (!row) throw new Error('Reflection not found');

      if (payload.went_well !== undefined) row.went_well = String(payload.went_well);
      if (payload.will_improve !== undefined) row.will_improve = String(payload.will_improve);

      saveState(state);
      return { reflection: row };
    },

    async updateLearningDay(cycleId, day, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const dayNum = Number(day);
      const row = rec.learningContentDays.find((d) => d.day_number === dayNum);
      if (!row) throw new Error('Learning day not found');

      if (payload.video_editing_course !== undefined)
        row.video_editing_course = toBoolInt(payload.video_editing_course);
      if (payload.content_creation !== undefined)
        row.content_creation = toBoolInt(payload.content_creation);
      if (payload.youtube_minutes !== undefined)
        row.youtube_minutes = Math.max(0, Math.round(toNumber(payload.youtube_minutes)));
      if (payload.facebook_minutes !== undefined)
        row.facebook_minutes = Math.max(0, Math.round(toNumber(payload.facebook_minutes)));
      if (payload.instagram_minutes !== undefined)
        row.instagram_minutes = Math.max(0, Math.round(toNumber(payload.instagram_minutes)));
      if (payload.chatgpt_minutes !== undefined)
        row.chatgpt_minutes = Math.max(0, Math.round(toNumber(payload.chatgpt_minutes)));
      if (payload.gemini_minutes !== undefined)
        row.gemini_minutes = Math.max(0, Math.round(toNumber(payload.gemini_minutes)));
      if (payload.notes_content !== undefined) row.notes_content = String(payload.notes_content);

      saveState(state);
      return { learningDay: row };
    },

    async updateWeeklyContent(cycleId, week, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const weekNum = Number(week);
      const row = rec.weeklyContentChecklist.find((w) => w.week_number === weekNum);
      if (!row) throw new Error('Weekly content row not found');

      for (const key of [
        'youtube_ai_1',
        'youtube_ai_2',
        'youtube_ai_3',
        'instagram_ai_1',
        'instagram_ai_2',
        'instagram_ai_3',
        'shop_job_1',
        'shop_job_2',
        'clothes_1',
      ]) {
        if (payload[key] !== undefined) row[key] = toBoolInt(payload[key]);
      }

      saveState(state);
      return { weeklyContent: row };
    },

    async updateWaterMoneyDay(cycleId, day, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const dayNum = Number(day);
      const row = rec.waterMoneyDays.find((d) => d.day_number === dayNum);
      if (!row) throw new Error('Water/money day not found');

      for (const key of ['water_1', 'water_2', 'water_3', 'water_4', 'water_5', 'water_6']) {
        if (payload[key] !== undefined) row[key] = toBoolInt(payload[key]);
      }
      if (payload.income !== undefined) row.income = Math.max(0, toNumber(payload.income));
      if (payload.expense !== undefined) row.expense = Math.max(0, toNumber(payload.expense));
      if (payload.saved !== undefined) row.saved = Math.max(0, toNumber(payload.saved));
      if (payload.invested !== undefined) row.invested = Math.max(0, toNumber(payload.invested));
      if (payload.notes !== undefined) row.notes = String(payload.notes);

      saveState(state);
      return { waterMoneyDay: row };
    },

    async addInvestment(cycleId, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const maxOrder = rec.monthlyInvestments.reduce((m, i) => Math.max(m, i.sort_order || 0), 0);
      const investment = {
        id: state.nextInvId++,
        cycle_id: rec.cycle.id,
        month_label: String(payload.month_label || ''),
        opening_value: toNumber(payload.opening_value, 0),
        amount_invested: toNumber(payload.amount_invested, 0),
        investment_fund: String(payload.investment_fund || ''),
        closing_value: toNumber(payload.closing_value, 0),
        review_date: String(payload.review_date || ''),
        sort_order: maxOrder + 1,
      };
      rec.monthlyInvestments.push(investment);
      saveState(state);
      return { investment };
    },

    async updateInvestment(cycleId, invId, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const row = rec.monthlyInvestments.find((i) => i.id === Number(invId));
      if (!row) throw new Error('Investment row not found');

      if (payload.month_label !== undefined) row.month_label = String(payload.month_label);
      if (payload.opening_value !== undefined) row.opening_value = toNumber(payload.opening_value);
      if (payload.amount_invested !== undefined)
        row.amount_invested = toNumber(payload.amount_invested);
      if (payload.investment_fund !== undefined)
        row.investment_fund = String(payload.investment_fund);
      if (payload.closing_value !== undefined) row.closing_value = toNumber(payload.closing_value);
      if (payload.review_date !== undefined) row.review_date = String(payload.review_date);

      saveState(state);
      return { investment: row };
    },

    async deleteInvestment(cycleId, invId) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const next = rec.monthlyInvestments.filter((i) => i.id !== Number(invId));
      if (next.length === rec.monthlyInvestments.length) {
        throw new Error('Investment row not found');
      }
      rec.monthlyInvestments = next;
      saveState(state);
      return { ok: true };
    },

    async toggleActionPlanItem(cycleId, item_key, completed) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      if (!item_key) throw new Error('item_key required');
      rec.actionProgress[String(item_key)] = Boolean(completed);
      saveState(state);
      return { item_key: String(item_key), completed: Boolean(completed) };
    },

    async updateMonthEndReview(cycleId, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      for (const key of [
        'best_habit_1',
        'best_habit_2',
        'best_habit_3',
        'improve_area_1',
        'improve_area_2',
        'improve_area_3',
        'next_31_goals',
        'q1_habit',
        'q2_learning',
        'q3_improve',
      ]) {
        if (payload[key] !== undefined) rec.review[key] = String(payload[key]);
      }
      saveState(state);
      return { review: rec.review };
    },

    async updateAffirmationDay(cycleId, day, payload = {}) {
      const state = loadState();
      const rec = findRecord(state, cycleId);
      const dayNum = Number(day);
      const row = rec.affirmationDays.find((d) => d.day_number === dayNum);
      if (!row) throw new Error('Affirmation day not found');

      if (payload.affirmation_text !== undefined)
        row.affirmation_text = String(payload.affirmation_text);
      if (payload.morning_entries !== undefined)
        row.morning_entries = cloneArray(payload.morning_entries, 3);
      if (payload.afternoon_entries !== undefined)
        row.afternoon_entries = cloneArray(payload.afternoon_entries, 6);
      if (payload.night_entries !== undefined)
        row.night_entries = cloneArray(payload.night_entries, 9);
      if (payload.real_action !== undefined) row.real_action = String(payload.real_action);

      saveState(state);
      return { affirmationDay: row };
    },
  };
}
