import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDatabase } from '../server/db.js';
import { createApp } from '../server/app.js';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, db, baseUrl };
}

async function apiJson(baseUrl, path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

test('full 31-day tracker lifecycle across all 7 PDF sections', async (t) => {
  const { server, db, baseUrl } = await startTestServer();
  t.after(() => {
    server.close();
    db.close();
  });

  // 1. Seeded cycle & full payload check
  const cyclesRes = await apiJson(baseUrl, '/api/cycles');
  assert.equal(cyclesRes.status, 200);
  assert.equal(cyclesRes.body.cycles.length, 1);
  const cycleId = cyclesRes.body.cycles[0].id;

  const fullRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/full`);
  assert.equal(fullRes.status, 200);
  assert.equal(fullRes.body.timetableSlots.length, 11);
  assert.equal(fullRes.body.habitDays.length, 31);
  assert.equal(fullRes.body.weeklyReflections.length, 5);
  assert.equal(fullRes.body.learningContentDays.length, 31);
  assert.equal(fullRes.body.weeklyContentChecklist.length, 5);
  assert.equal(fullRes.body.waterMoneyDays.length, 31);
  assert.equal(fullRes.body.affirmationDays.length, 31);
  assert.equal(fullRes.body.actionPlan.phases.length, 4);

  // 2. Timetable check & reset
  const firstSlotId = fullRes.body.timetableSlots[0].id;
  const checkRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/timetable/check`, {
    method: 'PATCH',
    body: JSON.stringify({ day_number: 1, slot_id: firstSlotId, completed: true, shifted_note: 'Did 5:15 AM' }),
  });
  assert.equal(checkRes.status, 200);
  assert.equal(checkRes.body.check.completed, 1);
  assert.equal(checkRes.body.check.shifted_note, 'Did 5:15 AM');

  // 3. Habit tracker & weekly reflection (Page 2)
  const habitRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/habits/3`, {
    method: 'PATCH',
    body: JSON.stringify({ book_reading: true, wake_5am: true, notes_win: 'Finished chapter 1' }),
  });
  assert.equal(habitRes.status, 200);
  assert.equal(habitRes.body.habitDay.book_reading, 1);
  assert.equal(habitRes.body.habitDay.wake_5am, 1);
  assert.equal(habitRes.body.habitDay.notes_win, 'Finished chapter 1');

  const refRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/reflections/1`, {
    method: 'PATCH',
    body: JSON.stringify({ went_well: 'Woke up at 5 AM 5 days', will_improve: 'Earlier wind-down' }),
  });
  assert.equal(refRes.status, 200);
  assert.equal(refRes.body.reflection.went_well, 'Woke up at 5 AM 5 days');

  // 4. Learning, Content & Social Media + Weekly Content Checklist (Page 3)
  const learnRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/learning/5`, {
    method: 'PATCH',
    body: JSON.stringify({
      video_editing_course: true,
      content_creation: true,
      youtube_minutes: 45,
      chatgpt_minutes: 25,
      gemini_minutes: 20,
      notes_content: 'AI reel script',
    }),
  });
  assert.equal(learnRes.status, 200);
  assert.equal(learnRes.body.learningDay.video_editing_course, 1);
  assert.equal(learnRes.body.learningDay.gemini_minutes, 20);

  const wcRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/weekly-content/2`, {
    method: 'PATCH',
    body: JSON.stringify({ youtube_ai_1: true, instagram_ai_2: true, shop_job_1: true, clothes_1: true }),
  });
  assert.equal(wcRes.status, 200);
  assert.equal(wcRes.body.weeklyContent.youtube_ai_1, 1);
  assert.equal(wcRes.body.weeklyContent.clothes_1, 1);

  // 5. Water, Daily Money & Monthly Investments (Page 4)
  const wmRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/water-money/1`, {
    method: 'PATCH',
    body: JSON.stringify({ water_1: true, water_2: true, income: 5000, expense: 1200, saved: 2000, invested: 1000 }),
  });
  assert.equal(wmRes.status, 200);
  assert.equal(wmRes.body.waterMoneyDay.water_1, 1);
  assert.equal(wmRes.body.waterMoneyDay.saved, 2000);

  const invAdd = await apiJson(baseUrl, `/api/cycles/${cycleId}/investments`, {
    method: 'POST',
    body: JSON.stringify({
      month_label: 'Dec 2026',
      opening_value: 10000,
      amount_invested: 5000,
      investment_fund: 'Nifty 50 Index',
      closing_value: 15800,
      review_date: '2026-12-31',
    }),
  });
  assert.equal(invAdd.status, 201);
  const invId = invAdd.body.investment.id;
  assert.equal(invAdd.body.investment.investment_fund, 'Nifty 50 Index');

  const invDel = await apiJson(baseUrl, `/api/cycles/${cycleId}/investments/${invId}`, {
    method: 'DELETE',
  });
  assert.equal(invDel.status, 200);

  // 6. Hindi Action Plan (Page 5)
  const apItem = await apiJson(baseUrl, `/api/cycles/${cycleId}/action-plan/item`, {
    method: 'PATCH',
    body: JSON.stringify({ item_key: 'w1_1', completed: true }),
  });
  assert.equal(apItem.status, 200);
  assert.equal(apItem.body.completed, true);

  const reviewRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/action-plan/review`, {
    method: 'PATCH',
    body: JSON.stringify({ best_habit_1: 'सुबह 5 बजे उठना', q1_habit: 'Exercise' }),
  });
  assert.equal(reviewRes.status, 200);
  assert.equal(reviewRes.body.review.best_habit_1, 'सुबह 5 बजे उठना');

  // 7. 369 Manifestation (Pages 6 & 7)
  const affRes = await apiJson(baseUrl, `/api/cycles/${cycleId}/affirmations/17`, {
    method: 'PATCH',
    body: JSON.stringify({
      morning_entries: ['A1', 'A2', 'A3'],
      afternoon_entries: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'],
      night_entries: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'],
      real_action: 'Recorded 1 YouTube AI video',
    }),
  });
  assert.equal(affRes.status, 200);
  assert.equal(affRes.body.affirmationDay.morning_entries.length, 3);
  assert.equal(affRes.body.affirmationDay.afternoon_entries.length, 6);
  assert.equal(affRes.body.affirmationDay.night_entries.length, 9);
  assert.equal(affRes.body.affirmationDay.real_action, 'Recorded 1 YouTube AI video');

  // 8. Create second cycle & verify isolation
  const newCycle = await apiJson(baseUrl, '/api/cycles', {
    method: 'POST',
    body: JSON.stringify({ title: 'Cycle 2', start_date: '2027-01-01', currency: '$' }),
  });
  assert.equal(newCycle.status, 201);
  assert.equal(newCycle.body.data.cycle.currency, '$');
  assert.equal(newCycle.body.data.habitDays.length, 31);
});
