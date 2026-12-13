import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_TIMETABLE_SLOTS, ACTION_PLAN_PHASES } from './defaults.js';

export function createDatabase(dbPath) {
  const dir = path.dirname(dbPath);
  if (dbPath !== ':memory:' && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS cycles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT '₹',
      default_affirmation TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS timetable_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL,
      time_range TEXT NOT NULL,
      activity TEXT NOT NULL,
      instructions TEXT NOT NULL,
      linked_section TEXT NOT NULL DEFAULT 'timetable'
    );

    CREATE TABLE IF NOT EXISTS timetable_checks (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL CHECK(day_number BETWEEN 1 AND 31),
      slot_id INTEGER NOT NULL REFERENCES timetable_slots(id) ON DELETE CASCADE,
      completed INTEGER NOT NULL DEFAULT 0,
      shifted_note TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (cycle_id, day_number, slot_id)
    );

    CREATE TABLE IF NOT EXISTS habit_days (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL CHECK(day_number BETWEEN 1 AND 31),
      book_reading INTEGER NOT NULL DEFAULT 0,
      meditation INTEGER NOT NULL DEFAULT 0,
      money_manifestation INTEGER NOT NULL DEFAULT 0,
      wake_5am INTEGER NOT NULL DEFAULT 0,
      exercise_15m INTEGER NOT NULL DEFAULT 0,
      notes_win TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (cycle_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS weekly_reflections (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      week_number INTEGER NOT NULL CHECK(week_number BETWEEN 1 AND 5),
      went_well TEXT NOT NULL DEFAULT '',
      will_improve TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (cycle_id, week_number)
    );

    CREATE TABLE IF NOT EXISTS learning_content_days (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL CHECK(day_number BETWEEN 1 AND 31),
      video_editing_course INTEGER NOT NULL DEFAULT 0,
      content_creation INTEGER NOT NULL DEFAULT 0,
      youtube_minutes INTEGER NOT NULL DEFAULT 0,
      facebook_minutes INTEGER NOT NULL DEFAULT 0,
      instagram_minutes INTEGER NOT NULL DEFAULT 0,
      chatgpt_minutes INTEGER NOT NULL DEFAULT 0,
      gemini_minutes INTEGER NOT NULL DEFAULT 0,
      notes_content TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (cycle_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS weekly_content_checklist (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      week_number INTEGER NOT NULL CHECK(week_number BETWEEN 1 AND 5),
      youtube_ai_1 INTEGER NOT NULL DEFAULT 0,
      youtube_ai_2 INTEGER NOT NULL DEFAULT 0,
      youtube_ai_3 INTEGER NOT NULL DEFAULT 0,
      instagram_ai_1 INTEGER NOT NULL DEFAULT 0,
      instagram_ai_2 INTEGER NOT NULL DEFAULT 0,
      instagram_ai_3 INTEGER NOT NULL DEFAULT 0,
      shop_job_1 INTEGER NOT NULL DEFAULT 0,
      shop_job_2 INTEGER NOT NULL DEFAULT 0,
      clothes_1 INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (cycle_id, week_number)
    );

    CREATE TABLE IF NOT EXISTS water_money_days (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL CHECK(day_number BETWEEN 1 AND 31),
      water_1 INTEGER NOT NULL DEFAULT 0,
      water_2 INTEGER NOT NULL DEFAULT 0,
      water_3 INTEGER NOT NULL DEFAULT 0,
      water_4 INTEGER NOT NULL DEFAULT 0,
      water_5 INTEGER NOT NULL DEFAULT 0,
      water_6 INTEGER NOT NULL DEFAULT 0,
      income REAL NOT NULL DEFAULT 0,
      expense REAL NOT NULL DEFAULT 0,
      saved REAL NOT NULL DEFAULT 0,
      invested REAL NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (cycle_id, day_number)
    );

    CREATE TABLE IF NOT EXISTS monthly_investments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      month_label TEXT NOT NULL DEFAULT '',
      opening_value REAL NOT NULL DEFAULT 0,
      amount_invested REAL NOT NULL DEFAULT 0,
      investment_fund TEXT NOT NULL DEFAULT '',
      closing_value REAL NOT NULL DEFAULT 0,
      review_date TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS action_plan_progress (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      item_key TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (cycle_id, item_key)
    );

    CREATE TABLE IF NOT EXISTS month_end_review (
      cycle_id INTEGER PRIMARY KEY REFERENCES cycles(id) ON DELETE CASCADE,
      best_habit_1 TEXT NOT NULL DEFAULT '',
      best_habit_2 TEXT NOT NULL DEFAULT '',
      best_habit_3 TEXT NOT NULL DEFAULT '',
      improve_area_1 TEXT NOT NULL DEFAULT '',
      improve_area_2 TEXT NOT NULL DEFAULT '',
      improve_area_3 TEXT NOT NULL DEFAULT '',
      next_31_goals TEXT NOT NULL DEFAULT '',
      q1_habit TEXT NOT NULL DEFAULT '',
      q2_learning TEXT NOT NULL DEFAULT '',
      q3_improve TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS affirmation_days (
      cycle_id INTEGER NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
      day_number INTEGER NOT NULL CHECK(day_number BETWEEN 1 AND 31),
      affirmation_text TEXT NOT NULL DEFAULT '',
      morning_entries TEXT NOT NULL DEFAULT '["","",""]',
      afternoon_entries TEXT NOT NULL DEFAULT '["","","","","",""]',
      night_entries TEXT NOT NULL DEFAULT '["","","","","","","","",""]',
      real_action TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (cycle_id, day_number)
    );
  `);

  const existingCount = db.prepare('SELECT COUNT(*) AS cnt FROM cycles').get().cnt;
  if (existingCount === 0) {
    const today = new Date();
    const startStr = today.toISOString().slice(0, 10);
    const endDate = new Date(today.getTime() + 30 * 86400000);
    const endStr = endDate.toISOString().slice(0, 10);
    seedCycle(db, {
      title: 'Cycle 1 — 31-Day Growth Sprint',
      start_date: startStr,
      end_date: endStr,
      currency: '₹',
      default_affirmation: 'I am disciplined, focused, and growing stronger and wealthier every single day.',
    });
  }

  return db;
}

export function seedCycle(db, { title, start_date = '', end_date = '', currency = '₹', default_affirmation = '' }) {
  db.exec('BEGIN;');
  try {
    db.prepare('UPDATE cycles SET is_active = 0').run();
    const info = db
      .prepare(
        `INSERT INTO cycles (title, start_date, end_date, currency, default_affirmation, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`
      )
      .run(title, start_date, end_date, currency, default_affirmation);
    const cycleId = Number(info.lastInsertRowid);

    const insertSlot = db.prepare(
      `INSERT INTO timetable_slots (cycle_id, sort_order, time_range, activity, instructions, linked_section)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const slot of DEFAULT_TIMETABLE_SLOTS) {
      insertSlot.run(cycleId, slot.sort_order, slot.time_range, slot.activity, slot.instructions, slot.linked_section);
    }

    const insertHabit = db.prepare('INSERT INTO habit_days (cycle_id, day_number) VALUES (?, ?)');
    const insertLearning = db.prepare('INSERT INTO learning_content_days (cycle_id, day_number) VALUES (?, ?)');
    const insertWaterMoney = db.prepare('INSERT INTO water_money_days (cycle_id, day_number) VALUES (?, ?)');
    const insertAffirmation = db.prepare('INSERT INTO affirmation_days (cycle_id, day_number) VALUES (?, ?)');

    for (let day = 1; day <= 31; day += 1) {
      insertHabit.run(cycleId, day);
      insertLearning.run(cycleId, day);
      insertWaterMoney.run(cycleId, day);
      insertAffirmation.run(cycleId, day);
    }

    const insertReflection = db.prepare('INSERT INTO weekly_reflections (cycle_id, week_number) VALUES (?, ?)');
    const insertWeeklyContent = db.prepare('INSERT INTO weekly_content_checklist (cycle_id, week_number) VALUES (?, ?)');
    for (let week = 1; week <= 5; week += 1) {
      insertReflection.run(cycleId, week);
      insertWeeklyContent.run(cycleId, week);
    }

    db.prepare(
      `INSERT INTO monthly_investments (cycle_id, month_label, opening_value, amount_invested, investment_fund, closing_value, review_date, sort_order)
       VALUES (?, ?, 0, 0, '', 0, '', 1)`
    ).run(cycleId, start_date ? start_date.slice(0, 7) : 'Month 1');

    const insertActionItem = db.prepare('INSERT INTO action_plan_progress (cycle_id, item_key, completed) VALUES (?, ?, 0)');
    for (const phase of ACTION_PLAN_PHASES) {
      for (const item of phase.items) {
        insertActionItem.run(cycleId, item.key);
      }
    }

    db.prepare('INSERT INTO month_end_review (cycle_id) VALUES (?)').run(cycleId);

    db.exec('COMMIT;');
    return cycleId;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
