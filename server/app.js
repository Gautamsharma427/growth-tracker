import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { seedCycle } from './db.js';
import { DEFAULT_TIMETABLE_SLOTS, ACTION_PLAN_PHASES, ACTION_PLAN_QUESTIONS } from './defaults.js';

function toBoolInt(val) {
  return val ? 1 : 0;
}

function toNumber(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function safeJsonArray(raw, expectedLen) {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const out = Array.from({ length: expectedLen }, (_, i) =>
        typeof parsed[i] === 'string' ? parsed[i] : ''
      );
      return out;
    }
  } catch {
    // fallback below
  }
  return Array.from({ length: expectedLen }, () => '');
}

function getCycleFullData(db, cycleId) {
  const cycle = db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycleId);
  if (!cycle) return null;

  const timetableSlots = db
    .prepare('SELECT * FROM timetable_slots WHERE cycle_id = ? ORDER BY sort_order ASC, id ASC')
    .all(cycleId);

  const timetableChecks = db
    .prepare('SELECT * FROM timetable_checks WHERE cycle_id = ?')
    .all(cycleId);

  const habitDays = db
    .prepare('SELECT * FROM habit_days WHERE cycle_id = ? ORDER BY day_number ASC')
    .all(cycleId);

  const weeklyReflections = db
    .prepare('SELECT * FROM weekly_reflections WHERE cycle_id = ? ORDER BY week_number ASC')
    .all(cycleId);

  const learningContentDays = db
    .prepare('SELECT * FROM learning_content_days WHERE cycle_id = ? ORDER BY day_number ASC')
    .all(cycleId);

  const weeklyContentChecklist = db
    .prepare('SELECT * FROM weekly_content_checklist WHERE cycle_id = ? ORDER BY week_number ASC')
    .all(cycleId);

  const waterMoneyDays = db
    .prepare('SELECT * FROM water_money_days WHERE cycle_id = ? ORDER BY day_number ASC')
    .all(cycleId);

  const monthlyInvestments = db
    .prepare('SELECT * FROM monthly_investments WHERE cycle_id = ? ORDER BY sort_order ASC, id ASC')
    .all(cycleId);

  const actionPlanProgressRows = db
    .prepare('SELECT item_key, completed FROM action_plan_progress WHERE cycle_id = ?')
    .all(cycleId);
  const actionPlanProgress = Object.fromEntries(
    actionPlanProgressRows.map((r) => [r.item_key, Boolean(r.completed)])
  );

  const monthEndReview = db
    .prepare('SELECT * FROM month_end_review WHERE cycle_id = ?')
    .get(cycleId);

  const affirmationRows = db
    .prepare('SELECT * FROM affirmation_days WHERE cycle_id = ? ORDER BY day_number ASC')
    .all(cycleId);

  const affirmationDays = affirmationRows.map((row) => ({
    cycle_id: row.cycle_id,
    day_number: row.day_number,
    affirmation_text: row.affirmation_text,
    morning_entries: safeJsonArray(row.morning_entries, 3),
    afternoon_entries: safeJsonArray(row.afternoon_entries, 6),
    night_entries: safeJsonArray(row.night_entries, 9),
    real_action: row.real_action,
  }));

  return {
    cycle,
    timetableSlots,
    timetableChecks,
    habitDays,
    weeklyReflections,
    learningContentDays,
    weeklyContentChecklist,
    waterMoneyDays,
    monthlyInvestments,
    actionPlan: {
      phases: ACTION_PLAN_PHASES,
      questions: ACTION_PLAN_QUESTIONS,
      progress: actionPlanProgress,
      review: monthEndReview || {},
    },
    affirmationDays,
  };
}

export function createApp(db, { staticDir = null } = {}) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/cycles', (_req, res) => {
    const cycles = db.prepare('SELECT * FROM cycles ORDER BY id ASC').all();
    res.json({ cycles });
  });

  app.post('/api/cycles', (req, res) => {
    const {
      title = `Cycle — ${new Date().toISOString().slice(0, 10)}`,
      start_date = new Date().toISOString().slice(0, 10),
      end_date = '',
      currency = '₹',
      default_affirmation = '',
    } = req.body || {};

    let computedEndDate = end_date;
    if (!computedEndDate && start_date) {
      const parsed = new Date(`${start_date}T00:00:00Z`);
      if (!Number.isNaN(parsed.getTime())) {
        computedEndDate = new Date(parsed.getTime() + 30 * 86400000).toISOString().slice(0, 10);
      }
    }

    const cycleId = seedCycle(db, {
      title: String(title).trim() || 'New 31-Day Cycle',
      start_date: String(start_date),
      end_date: String(computedEndDate),
      currency: String(currency || '₹').slice(0, 4),
      default_affirmation: String(default_affirmation || ''),
    });

    res.status(201).json({ data: getCycleFullData(db, cycleId) });
  });

  app.patch('/api/cycles/:id', (req, res) => {
    const cycleId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycleId);
    if (!existing) return res.status(404).json({ error: 'Cycle not found' });

    const { title, start_date, end_date, currency, default_affirmation, is_active } = req.body || {};

    if (is_active) {
      db.prepare('UPDATE cycles SET is_active = 0').run();
    }

    db.prepare(
      `UPDATE cycles
       SET title = ?, start_date = ?, end_date = ?, currency = ?, default_affirmation = ?, is_active = ?
       WHERE id = ?`
    ).run(
      title !== undefined ? String(title) : existing.title,
      start_date !== undefined ? String(start_date) : existing.start_date,
      end_date !== undefined ? String(end_date) : existing.end_date,
      currency !== undefined ? String(currency).slice(0, 4) : existing.currency,
      default_affirmation !== undefined ? String(default_affirmation) : existing.default_affirmation,
      is_active !== undefined ? toBoolInt(is_active) : existing.is_active,
      cycleId
    );

    const updated = db.prepare('SELECT * FROM cycles WHERE id = ?').get(cycleId);
    res.json({ cycle: updated });
  });

  app.delete('/api/cycles/:id', (req, res) => {
    const cycleId = Number(req.params.id);
    const count = db.prepare('SELECT COUNT(*) AS cnt FROM cycles').get().cnt;
    if (count <= 1) {
      return res.status(400).json({ error: 'Cannot delete the only remaining cycle' });
    }
    const info = db.prepare('DELETE FROM cycles WHERE id = ?').run(cycleId);
    if (info.changes === 0) return res.status(404).json({ error: 'Cycle not found' });

    const hasActive = db.prepare('SELECT id FROM cycles WHERE is_active = 1').get();
    if (!hasActive) {
      const first = db.prepare('SELECT id FROM cycles ORDER BY id ASC LIMIT 1').get();
      if (first) db.prepare('UPDATE cycles SET is_active = 1 WHERE id = ?').run(first.id);
    }

    res.json({ ok: true });
  });

  app.get('/api/cycles/:id/full', (req, res) => {
    const cycleId = Number(req.params.id);
    const data = getCycleFullData(db, cycleId);
    if (!data) return res.status(404).json({ error: 'Cycle not found' });
    res.json(data);
  });

  app.get('/api/cycles/:id/export', (req, res) => {
    const cycleId = Number(req.params.id);
    const data = getCycleFullData(db, cycleId);
    if (!data) return res.status(404).json({ error: 'Cycle not found' });
    res.setHeader('Content-Disposition', `attachment; filename="tracker-cycle-${cycleId}.json"`);
    res.json(data);
  });

  app.put('/api/cycles/:id/timetable/slots', (req, res) => {
    const cycleId = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM cycles WHERE id = ?').get(cycleId);
    if (!existing) return res.status(404).json({ error: 'Cycle not found' });

    const slots = Array.isArray(req.body?.slots) ? req.body.slots : null;
    if (!slots) return res.status(400).json({ error: 'slots array required' });

    db.exec('BEGIN;');
    try {
      const updateStmt = db.prepare(
        `UPDATE timetable_slots
         SET sort_order = ?, time_range = ?, activity = ?, instructions = ?, linked_section = ?
         WHERE id = ? AND cycle_id = ?`
      );
      const insertStmt = db.prepare(
        `INSERT INTO timetable_slots (cycle_id, sort_order, time_range, activity, instructions, linked_section)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      const keepIds = [];
      slots.forEach((slot, idx) => {
        const order = idx + 1;
        if (slot.id) {
          updateStmt.run(
            order,
            String(slot.time_range || ''),
            String(slot.activity || ''),
            String(slot.instructions || ''),
            String(slot.linked_section || 'timetable'),
            Number(slot.id),
            cycleId
          );
          keepIds.push(Number(slot.id));
        } else {
          const info = insertStmt.run(
            cycleId,
            order,
            String(slot.time_range || ''),
            String(slot.activity || ''),
            String(slot.instructions || ''),
            String(slot.linked_section || 'timetable')
          );
          keepIds.push(Number(info.lastInsertRowid));
        }
      });

      const currentRows = db.prepare('SELECT id FROM timetable_slots WHERE cycle_id = ?').all(cycleId);
      const delStmt = db.prepare('DELETE FROM timetable_slots WHERE id = ? AND cycle_id = ?');
      for (const r of currentRows) {
        if (!keepIds.includes(r.id)) delStmt.run(r.id, cycleId);
      }

      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    const timetableSlots = db
      .prepare('SELECT * FROM timetable_slots WHERE cycle_id = ? ORDER BY sort_order ASC, id ASC')
      .all(cycleId);
    res.json({ timetableSlots });
  });

  app.post('/api/cycles/:id/timetable/reset', (req, res) => {
    const cycleId = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM cycles WHERE id = ?').get(cycleId);
    if (!existing) return res.status(404).json({ error: 'Cycle not found' });

    db.exec('BEGIN;');
    try {
      db.prepare('DELETE FROM timetable_slots WHERE cycle_id = ?').run(cycleId);
      const insertSlot = db.prepare(
        `INSERT INTO timetable_slots (cycle_id, sort_order, time_range, activity, instructions, linked_section)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const slot of DEFAULT_TIMETABLE_SLOTS) {
        insertSlot.run(cycleId, slot.sort_order, slot.time_range, slot.activity, slot.instructions, slot.linked_section);
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    const timetableSlots = db
      .prepare('SELECT * FROM timetable_slots WHERE cycle_id = ? ORDER BY sort_order ASC, id ASC')
      .all(cycleId);
    res.json({ timetableSlots });
  });

  app.patch('/api/cycles/:id/timetable/check', (req, res) => {
    const cycleId = Number(req.params.id);
    const dayNumber = Number(req.body?.day_number);
    const slotId = Number(req.body?.slot_id);
    if (!(dayNumber >= 1 && dayNumber <= 31) || !slotId) {
      return res.status(400).json({ error: 'Valid day_number (1-31) and slot_id required' });
    }

    const existing = db
      .prepare('SELECT * FROM timetable_checks WHERE cycle_id = ? AND day_number = ? AND slot_id = ?')
      .get(cycleId, dayNumber, slotId);

    const completed =
      req.body.completed !== undefined
        ? toBoolInt(req.body.completed)
        : existing
        ? existing.completed
        : 0;
    const shiftedNote =
      req.body.shifted_note !== undefined
        ? String(req.body.shifted_note)
        : existing
        ? existing.shifted_note
        : '';

    db.prepare(
      `INSERT INTO timetable_checks (cycle_id, day_number, slot_id, completed, shifted_note)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(cycle_id, day_number, slot_id)
       DO UPDATE SET completed = excluded.completed, shifted_note = excluded.shifted_note`
    ).run(cycleId, dayNumber, slotId, completed, shiftedNote);

    const check = db
      .prepare('SELECT * FROM timetable_checks WHERE cycle_id = ? AND day_number = ? AND slot_id = ?')
      .get(cycleId, dayNumber, slotId);
    res.json({ check });
  });

  app.patch('/api/cycles/:id/habits/:day', (req, res) => {
    const cycleId = Number(req.params.id);
    const day = Number(req.params.day);
    if (!(day >= 1 && day <= 31)) return res.status(400).json({ error: 'Day must be 1..31' });

    const existing = db
      .prepare('SELECT * FROM habit_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    if (!existing) return res.status(404).json({ error: 'Habit day not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE habit_days
       SET book_reading = ?, meditation = ?, money_manifestation = ?, wake_5am = ?, exercise_15m = ?, notes_win = ?
       WHERE cycle_id = ? AND day_number = ?`
    ).run(
      b.book_reading !== undefined ? toBoolInt(b.book_reading) : existing.book_reading,
      b.meditation !== undefined ? toBoolInt(b.meditation) : existing.meditation,
      b.money_manifestation !== undefined ? toBoolInt(b.money_manifestation) : existing.money_manifestation,
      b.wake_5am !== undefined ? toBoolInt(b.wake_5am) : existing.wake_5am,
      b.exercise_15m !== undefined ? toBoolInt(b.exercise_15m) : existing.exercise_15m,
      b.notes_win !== undefined ? String(b.notes_win) : existing.notes_win,
      cycleId,
      day
    );

    const row = db
      .prepare('SELECT * FROM habit_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    res.json({ habitDay: row });
  });

  app.patch('/api/cycles/:id/reflections/:week', (req, res) => {
    const cycleId = Number(req.params.id);
    const week = Number(req.params.week);
    if (!(week >= 1 && week <= 5)) return res.status(400).json({ error: 'Week must be 1..5' });

    const existing = db
      .prepare('SELECT * FROM weekly_reflections WHERE cycle_id = ? AND week_number = ?')
      .get(cycleId, week);
    if (!existing) return res.status(404).json({ error: 'Reflection not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE weekly_reflections SET went_well = ?, will_improve = ? WHERE cycle_id = ? AND week_number = ?`
    ).run(
      b.went_well !== undefined ? String(b.went_well) : existing.went_well,
      b.will_improve !== undefined ? String(b.will_improve) : existing.will_improve,
      cycleId,
      week
    );

    const row = db
      .prepare('SELECT * FROM weekly_reflections WHERE cycle_id = ? AND week_number = ?')
      .get(cycleId, week);
    res.json({ reflection: row });
  });

  app.patch('/api/cycles/:id/learning/:day', (req, res) => {
    const cycleId = Number(req.params.id);
    const day = Number(req.params.day);
    if (!(day >= 1 && day <= 31)) return res.status(400).json({ error: 'Day must be 1..31' });

    const existing = db
      .prepare('SELECT * FROM learning_content_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    if (!existing) return res.status(404).json({ error: 'Learning day not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE learning_content_days
       SET video_editing_course = ?, content_creation = ?, youtube_minutes = ?, facebook_minutes = ?,
           instagram_minutes = ?, chatgpt_minutes = ?, gemini_minutes = ?, notes_content = ?
       WHERE cycle_id = ? AND day_number = ?`
    ).run(
      b.video_editing_course !== undefined ? toBoolInt(b.video_editing_course) : existing.video_editing_course,
      b.content_creation !== undefined ? toBoolInt(b.content_creation) : existing.content_creation,
      b.youtube_minutes !== undefined ? Math.max(0, Math.round(toNumber(b.youtube_minutes))) : existing.youtube_minutes,
      b.facebook_minutes !== undefined ? Math.max(0, Math.round(toNumber(b.facebook_minutes))) : existing.facebook_minutes,
      b.instagram_minutes !== undefined ? Math.max(0, Math.round(toNumber(b.instagram_minutes))) : existing.instagram_minutes,
      b.chatgpt_minutes !== undefined ? Math.max(0, Math.round(toNumber(b.chatgpt_minutes))) : existing.chatgpt_minutes,
      b.gemini_minutes !== undefined ? Math.max(0, Math.round(toNumber(b.gemini_minutes))) : existing.gemini_minutes,
      b.notes_content !== undefined ? String(b.notes_content) : existing.notes_content,
      cycleId,
      day
    );

    const row = db
      .prepare('SELECT * FROM learning_content_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    res.json({ learningDay: row });
  });

  app.patch('/api/cycles/:id/weekly-content/:week', (req, res) => {
    const cycleId = Number(req.params.id);
    const week = Number(req.params.week);
    if (!(week >= 1 && week <= 5)) return res.status(400).json({ error: 'Week must be 1..5' });

    const existing = db
      .prepare('SELECT * FROM weekly_content_checklist WHERE cycle_id = ? AND week_number = ?')
      .get(cycleId, week);
    if (!existing) return res.status(404).json({ error: 'Weekly content row not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE weekly_content_checklist
       SET youtube_ai_1 = ?, youtube_ai_2 = ?, youtube_ai_3 = ?,
           instagram_ai_1 = ?, instagram_ai_2 = ?, instagram_ai_3 = ?,
           shop_job_1 = ?, shop_job_2 = ?, clothes_1 = ?
       WHERE cycle_id = ? AND week_number = ?`
    ).run(
      b.youtube_ai_1 !== undefined ? toBoolInt(b.youtube_ai_1) : existing.youtube_ai_1,
      b.youtube_ai_2 !== undefined ? toBoolInt(b.youtube_ai_2) : existing.youtube_ai_2,
      b.youtube_ai_3 !== undefined ? toBoolInt(b.youtube_ai_3) : existing.youtube_ai_3,
      b.instagram_ai_1 !== undefined ? toBoolInt(b.instagram_ai_1) : existing.instagram_ai_1,
      b.instagram_ai_2 !== undefined ? toBoolInt(b.instagram_ai_2) : existing.instagram_ai_2,
      b.instagram_ai_3 !== undefined ? toBoolInt(b.instagram_ai_3) : existing.instagram_ai_3,
      b.shop_job_1 !== undefined ? toBoolInt(b.shop_job_1) : existing.shop_job_1,
      b.shop_job_2 !== undefined ? toBoolInt(b.shop_job_2) : existing.shop_job_2,
      b.clothes_1 !== undefined ? toBoolInt(b.clothes_1) : existing.clothes_1,
      cycleId,
      week
    );

    const row = db
      .prepare('SELECT * FROM weekly_content_checklist WHERE cycle_id = ? AND week_number = ?')
      .get(cycleId, week);
    res.json({ weeklyContent: row });
  });

  app.patch('/api/cycles/:id/water-money/:day', (req, res) => {
    const cycleId = Number(req.params.id);
    const day = Number(req.params.day);
    if (!(day >= 1 && day <= 31)) return res.status(400).json({ error: 'Day must be 1..31' });

    const existing = db
      .prepare('SELECT * FROM water_money_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    if (!existing) return res.status(404).json({ error: 'Water/money day not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE water_money_days
       SET water_1 = ?, water_2 = ?, water_3 = ?, water_4 = ?, water_5 = ?, water_6 = ?,
           income = ?, expense = ?, saved = ?, invested = ?, notes = ?
       WHERE cycle_id = ? AND day_number = ?`
    ).run(
      b.water_1 !== undefined ? toBoolInt(b.water_1) : existing.water_1,
      b.water_2 !== undefined ? toBoolInt(b.water_2) : existing.water_2,
      b.water_3 !== undefined ? toBoolInt(b.water_3) : existing.water_3,
      b.water_4 !== undefined ? toBoolInt(b.water_4) : existing.water_4,
      b.water_5 !== undefined ? toBoolInt(b.water_5) : existing.water_5,
      b.water_6 !== undefined ? toBoolInt(b.water_6) : existing.water_6,
      b.income !== undefined ? Math.max(0, toNumber(b.income)) : existing.income,
      b.expense !== undefined ? Math.max(0, toNumber(b.expense)) : existing.expense,
      b.saved !== undefined ? Math.max(0, toNumber(b.saved)) : existing.saved,
      b.invested !== undefined ? Math.max(0, toNumber(b.invested)) : existing.invested,
      b.notes !== undefined ? String(b.notes) : existing.notes,
      cycleId,
      day
    );

    const row = db
      .prepare('SELECT * FROM water_money_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    res.json({ waterMoneyDay: row });
  });

  app.post('/api/cycles/:id/investments', (req, res) => {
    const cycleId = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM cycles WHERE id = ?').get(cycleId);
    if (!existing) return res.status(404).json({ error: 'Cycle not found' });

    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM monthly_investments WHERE cycle_id = ?')
      .get(cycleId).m;

    const b = req.body || {};
    const info = db
      .prepare(
        `INSERT INTO monthly_investments
         (cycle_id, month_label, opening_value, amount_invested, investment_fund, closing_value, review_date, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        cycleId,
        String(b.month_label || ''),
        toNumber(b.opening_value, 0),
        toNumber(b.amount_invested, 0),
        String(b.investment_fund || ''),
        toNumber(b.closing_value, 0),
        String(b.review_date || ''),
        maxOrder + 1
      );

    const row = db
      .prepare('SELECT * FROM monthly_investments WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    res.status(201).json({ investment: row });
  });

  app.patch('/api/cycles/:id/investments/:invId', (req, res) => {
    const cycleId = Number(req.params.id);
    const invId = Number(req.params.invId);
    const existing = db
      .prepare('SELECT * FROM monthly_investments WHERE id = ? AND cycle_id = ?')
      .get(invId, cycleId);
    if (!existing) return res.status(404).json({ error: 'Investment row not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE monthly_investments
       SET month_label = ?, opening_value = ?, amount_invested = ?, investment_fund = ?, closing_value = ?, review_date = ?
       WHERE id = ? AND cycle_id = ?`
    ).run(
      b.month_label !== undefined ? String(b.month_label) : existing.month_label,
      b.opening_value !== undefined ? toNumber(b.opening_value) : existing.opening_value,
      b.amount_invested !== undefined ? toNumber(b.amount_invested) : existing.amount_invested,
      b.investment_fund !== undefined ? String(b.investment_fund) : existing.investment_fund,
      b.closing_value !== undefined ? toNumber(b.closing_value) : existing.closing_value,
      b.review_date !== undefined ? String(b.review_date) : existing.review_date,
      invId,
      cycleId
    );

    const row = db.prepare('SELECT * FROM monthly_investments WHERE id = ?').get(invId);
    res.json({ investment: row });
  });

  app.delete('/api/cycles/:id/investments/:invId', (req, res) => {
    const cycleId = Number(req.params.id);
    const invId = Number(req.params.invId);
    const info = db
      .prepare('DELETE FROM monthly_investments WHERE id = ? AND cycle_id = ?')
      .run(invId, cycleId);
    if (info.changes === 0) return res.status(404).json({ error: 'Investment row not found' });
    res.json({ ok: true });
  });

  app.patch('/api/cycles/:id/action-plan/item', (req, res) => {
    const cycleId = Number(req.params.id);
    const { item_key, completed } = req.body || {};
    if (!item_key) return res.status(400).json({ error: 'item_key required' });

    db.prepare(
      `INSERT INTO action_plan_progress (cycle_id, item_key, completed)
       VALUES (?, ?, ?)
       ON CONFLICT(cycle_id, item_key) DO UPDATE SET completed = excluded.completed`
    ).run(cycleId, String(item_key), toBoolInt(completed));

    res.json({ item_key: String(item_key), completed: Boolean(completed) });
  });

  app.patch('/api/cycles/:id/action-plan/review', (req, res) => {
    const cycleId = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM month_end_review WHERE cycle_id = ?').get(cycleId);
    if (!existing) return res.status(404).json({ error: 'Review record not found' });

    const b = req.body || {};
    db.prepare(
      `UPDATE month_end_review
       SET best_habit_1 = ?, best_habit_2 = ?, best_habit_3 = ?,
           improve_area_1 = ?, improve_area_2 = ?, improve_area_3 = ?,
           next_31_goals = ?, q1_habit = ?, q2_learning = ?, q3_improve = ?
       WHERE cycle_id = ?`
    ).run(
      b.best_habit_1 !== undefined ? String(b.best_habit_1) : existing.best_habit_1,
      b.best_habit_2 !== undefined ? String(b.best_habit_2) : existing.best_habit_2,
      b.best_habit_3 !== undefined ? String(b.best_habit_3) : existing.best_habit_3,
      b.improve_area_1 !== undefined ? String(b.improve_area_1) : existing.improve_area_1,
      b.improve_area_2 !== undefined ? String(b.improve_area_2) : existing.improve_area_2,
      b.improve_area_3 !== undefined ? String(b.improve_area_3) : existing.improve_area_3,
      b.next_31_goals !== undefined ? String(b.next_31_goals) : existing.next_31_goals,
      b.q1_habit !== undefined ? String(b.q1_habit) : existing.q1_habit,
      b.q2_learning !== undefined ? String(b.q2_learning) : existing.q2_learning,
      b.q3_improve !== undefined ? String(b.q3_improve) : existing.q3_improve,
      cycleId
    );

    const review = db.prepare('SELECT * FROM month_end_review WHERE cycle_id = ?').get(cycleId);
    res.json({ review });
  });

  app.patch('/api/cycles/:id/affirmations/:day', (req, res) => {
    const cycleId = Number(req.params.id);
    const day = Number(req.params.day);
    if (!(day >= 1 && day <= 31)) return res.status(400).json({ error: 'Day must be 1..31' });

    const existing = db
      .prepare('SELECT * FROM affirmation_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    if (!existing) return res.status(404).json({ error: 'Affirmation day not found' });

    const b = req.body || {};
    const morningArr =
      b.morning_entries !== undefined
        ? Array.from({ length: 3 }, (_, i) => String(b.morning_entries[i] ?? ''))
        : safeJsonArray(existing.morning_entries, 3);
    const afternoonArr =
      b.afternoon_entries !== undefined
        ? Array.from({ length: 6 }, (_, i) => String(b.afternoon_entries[i] ?? ''))
        : safeJsonArray(existing.afternoon_entries, 6);
    const nightArr =
      b.night_entries !== undefined
        ? Array.from({ length: 9 }, (_, i) => String(b.night_entries[i] ?? ''))
        : safeJsonArray(existing.night_entries, 9);

    db.prepare(
      `UPDATE affirmation_days
       SET affirmation_text = ?, morning_entries = ?, afternoon_entries = ?, night_entries = ?, real_action = ?
       WHERE cycle_id = ? AND day_number = ?`
    ).run(
      b.affirmation_text !== undefined ? String(b.affirmation_text) : existing.affirmation_text,
      JSON.stringify(morningArr),
      JSON.stringify(afternoonArr),
      JSON.stringify(nightArr),
      b.real_action !== undefined ? String(b.real_action) : existing.real_action,
      cycleId,
      day
    );

    const row = db
      .prepare('SELECT * FROM affirmation_days WHERE cycle_id = ? AND day_number = ?')
      .get(cycleId, day);
    res.json({
      affirmationDay: {
        cycle_id: row.cycle_id,
        day_number: row.day_number,
        affirmation_text: row.affirmation_text,
        morning_entries: safeJsonArray(row.morning_entries, 3),
        afternoon_entries: safeJsonArray(row.afternoon_entries, 6),
        night_entries: safeJsonArray(row.night_entries, 9),
        real_action: row.real_action,
      },
    });
  });

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  return app;
}
