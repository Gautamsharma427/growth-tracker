import test from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTrackerStore } from '../src/storage/localTrackerStore.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, val) {
      map.set(key, String(val));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

test('localStorage tracker store supports full 31-day lifecycle and backup import/export', async () => {
  const storage = createMemoryStorage();
  const store = createLocalTrackerStore(storage);

  // 1. Seeded cycle & full payload check
  const { cycles } = await store.getCycles();
  assert.equal(cycles.length, 1);
  const cycleId = cycles[0].id;

  const full = await store.getCycleFull(cycleId);
  assert.equal(full.timetableSlots.length, 11);
  assert.equal(full.habitDays.length, 31);
  assert.equal(full.weeklyReflections.length, 5);
  assert.equal(full.learningContentDays.length, 31);
  assert.equal(full.weeklyContentChecklist.length, 5);
  assert.equal(full.waterMoneyDays.length, 31);
  assert.equal(full.affirmationDays.length, 31);
  assert.equal(full.actionPlan.phases.length, 4);

  // 2. Timetable check & reset
  const firstSlotId = full.timetableSlots[0].id;
  const checkRes = await store.updateTimetableCheck(cycleId, {
    day_number: 1,
    slot_id: firstSlotId,
    completed: true,
    shifted_note: 'Did 5:15 AM',
  });
  assert.equal(checkRes.check.completed, 1);
  assert.equal(checkRes.check.shifted_note, 'Did 5:15 AM');

  // 3. Habit tracker & weekly reflection (Page 2)
  const habitRes = await store.updateHabitDay(cycleId, 3, {
    book_reading: true,
    wake_5am: true,
    notes_win: 'Finished chapter 1',
  });
  assert.equal(habitRes.habitDay.book_reading, 1);
  assert.equal(habitRes.habitDay.wake_5am, 1);
  assert.equal(habitRes.habitDay.notes_win, 'Finished chapter 1');

  const refRes = await store.updateWeeklyReflection(cycleId, 1, {
    went_well: 'Woke up at 5 AM 5 days',
    will_improve: 'Earlier wind-down',
  });
  assert.equal(refRes.reflection.went_well, 'Woke up at 5 AM 5 days');

  // 4. Learning, Content & Social Media + Weekly Content Checklist (Page 3)
  const learnRes = await store.updateLearningDay(cycleId, 5, {
    video_editing_course: true,
    content_creation: true,
    youtube_minutes: 45,
    chatgpt_minutes: 25,
    gemini_minutes: 20,
    notes_content: 'AI reel script',
  });
  assert.equal(learnRes.learningDay.video_editing_course, 1);
  assert.equal(learnRes.learningDay.gemini_minutes, 20);

  const wcRes = await store.updateWeeklyContent(cycleId, 2, {
    youtube_ai_1: true,
    instagram_ai_2: true,
    shop_job_1: true,
    clothes_1: true,
  });
  assert.equal(wcRes.weeklyContent.youtube_ai_1, 1);
  assert.equal(wcRes.weeklyContent.clothes_1, 1);

  // 5. Water, Daily Money & Monthly Investments (Page 4)
  const wmRes = await store.updateWaterMoneyDay(cycleId, 1, {
    water_1: true,
    water_2: true,
    income: 5000,
    expense: 1200,
    saved: 2000,
    invested: 1000,
  });
  assert.equal(wmRes.waterMoneyDay.water_1, 1);
  assert.equal(wmRes.waterMoneyDay.saved, 2000);

  const invAdd = await store.addInvestment(cycleId, {
    month_label: 'Dec 2026',
    opening_value: 10000,
    amount_invested: 5000,
    investment_fund: 'Nifty 50 Index',
    closing_value: 15800,
    review_date: '2026-12-31',
  });
  assert.equal(invAdd.investment.investment_fund, 'Nifty 50 Index');

  // 6. Hindi Action Plan (Page 5)
  const apItem = await store.toggleActionPlanItem(cycleId, 'w1_1', true);
  assert.equal(apItem.completed, true);

  const reviewRes = await store.updateMonthEndReview(cycleId, {
    best_habit_1: 'सुबह 5 बजे उठना',
    q1_habit: 'Exercise',
  });
  assert.equal(reviewRes.review.best_habit_1, 'सुबह 5 बजे उठना');

  // 7. 369 Manifestation (Pages 6 & 7)
  const affRes = await store.updateAffirmationDay(cycleId, 17, {
    morning_entries: ['A1', 'A2', 'A3'],
    afternoon_entries: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'],
    night_entries: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'],
    real_action: 'Recorded 1 YouTube AI video',
  });
  assert.equal(affRes.affirmationDay.morning_entries.length, 3);
  assert.equal(affRes.affirmationDay.afternoon_entries.length, 6);
  assert.equal(affRes.affirmationDay.night_entries.length, 9);
  assert.equal(affRes.affirmationDay.real_action, 'Recorded 1 YouTube AI video');

  // 8. Export & Import JSON backup roundtrip into a fresh store instance (simulating reload)
  const exported = await store.exportCycle(cycleId);
  const storeAfterReload = createLocalTrackerStore(storage);
  const reloadedFull = await storeAfterReload.getCycleFull(cycleId);
  assert.equal(reloadedFull.habitDays[2].notes_win, 'Finished chapter 1');
  assert.equal(reloadedFull.affirmationDays[16].real_action, 'Recorded 1 YouTube AI video');

  const imported = await storeAfterReload.importCycle(exported);
  assert.notEqual(imported.data.cycle.id, cycleId);
  assert.equal(imported.data.habitDays[2].notes_win, 'Finished chapter 1');
  assert.equal(imported.data.monthlyInvestments.length, 2);

  // 9. Multi-cycle creation & deletion
  const newCycle = await storeAfterReload.createCycle({
    title: 'Cycle 2',
    start_date: '2027-01-01',
    currency: '$',
  });
  assert.equal(newCycle.data.cycle.currency, '$');
  await storeAfterReload.deleteInvestment(imported.data.cycle.id, imported.data.monthlyInvestments[0].id);
  await storeAfterReload.deleteCycle(newCycle.data.cycle.id);
});
