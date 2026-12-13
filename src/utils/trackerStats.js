export function computeDefaultDay(startDateStr) {
  if (!startDateStr) return 1;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  if (diffDays < 1) return 1;
  if (diffDays > 31) return 31;
  return diffDays;
}

export function getDateForDay(startDateStr, dayNumber) {
  if (!startDateStr) return '';
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return '';
  const d = new Date(start.getTime() + (dayNumber - 1) * 86400000);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getWeekForDay(dayNumber) {
  if (dayNumber <= 7) return 1;
  if (dayNumber <= 14) return 2;
  if (dayNumber <= 21) return 3;
  if (dayNumber <= 28) return 4;
  return 5;
}

export function computeStreak(habitDays, field) {
  let best = 0;
  let current = 0;
  for (const row of habitDays) {
    if (row[field]) {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  }
  return best;
}

export function countWaterGlasses(dayRow) {
  if (!dayRow) return 0;
  return (
    (dayRow.water_1 ? 1 : 0) +
    (dayRow.water_2 ? 1 : 0) +
    (dayRow.water_3 ? 1 : 0) +
    (dayRow.water_4 ? 1 : 0) +
    (dayRow.water_5 ? 1 : 0) +
    (dayRow.water_6 ? 1 : 0)
  );
}

export function countAffirmationDayProgress(affDay) {
  if (!affDay) return { morning: 0, afternoon: 0, night: 0, total: 0 };
  const morning = (affDay.morning_entries || []).filter((s) => s.trim().length > 0).length;
  const afternoon = (affDay.afternoon_entries || []).filter((s) => s.trim().length > 0).length;
  const night = (affDay.night_entries || []).filter((s) => s.trim().length > 0).length;
  return { morning, afternoon, night, total: morning + afternoon + night };
}

export function computeSummaryStats(data) {
  const habitDays = data.habitDays || [];
  const learningDays = data.learningContentDays || [];
  const weeklyContent = data.weeklyContentChecklist || [];
  const waterMoney = data.waterMoneyDays || [];
  const affirmations = data.affirmationDays || [];

  const habitFields = [
    'book_reading',
    'meditation',
    'money_manifestation',
    'wake_5am',
    'exercise_15m',
  ];

  const habitTotals = Object.fromEntries(
    habitFields.map((f) => [f, habitDays.filter((d) => Boolean(d[f])).length])
  );
  const totalHabitChecks = habitFields.reduce((acc, f) => acc + habitTotals[f], 0);
  const maxHabitChecks = 31 * habitFields.length;

  const learningTotals = learningDays.reduce(
    (acc, d) => {
      acc.videoCourseDays += d.video_editing_course ? 1 : 0;
      acc.contentDays += d.content_creation ? 1 : 0;
      acc.youtube += Number(d.youtube_minutes || 0);
      acc.facebook += Number(d.facebook_minutes || 0);
      acc.instagram += Number(d.instagram_minutes || 0);
      acc.chatgpt += Number(d.chatgpt_minutes || 0);
      acc.gemini += Number(d.gemini_minutes || 0);
      return acc;
    },
    {
      videoCourseDays: 0,
      contentDays: 0,
      youtube: 0,
      facebook: 0,
      instagram: 0,
      chatgpt: 0,
      gemini: 0,
    }
  );

  const moneyTotals = waterMoney.reduce(
    (acc, d) => {
      acc.waterGlasses += countWaterGlasses(d);
      acc.income += Number(d.income || 0);
      acc.expense += Number(d.expense || 0);
      acc.saved += Number(d.saved || 0);
      acc.invested += Number(d.invested || 0);
      return acc;
    },
    { waterGlasses: 0, income: 0, expense: 0, saved: 0, invested: 0 }
  );

  const weeklyContentTotals = weeklyContent.reduce(
    (acc, w) => {
      acc.youtubeAi += (w.youtube_ai_1 ? 1 : 0) + (w.youtube_ai_2 ? 1 : 0) + (w.youtube_ai_3 ? 1 : 0);
      acc.instagramAi +=
        (w.instagram_ai_1 ? 1 : 0) + (w.instagram_ai_2 ? 1 : 0) + (w.instagram_ai_3 ? 1 : 0);
      acc.shopJob += (w.shop_job_1 ? 1 : 0) + (w.shop_job_2 ? 1 : 0);
      acc.clothes += w.clothes_1 ? 1 : 0;
      return acc;
    },
    { youtubeAi: 0, instagramAi: 0, shopJob: 0, clothes: 0 }
  );

  const completed369Days = affirmations.filter((a) => countAffirmationDayProgress(a).total === 18).length;
  const total369Lines = affirmations.reduce((acc, a) => acc + countAffirmationDayProgress(a).total, 0);

  return {
    habitTotals,
    totalHabitChecks,
    maxHabitChecks,
    learningTotals,
    moneyTotals,
    weeklyContentTotals,
    completed369Days,
    total369Lines,
  };
}

export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount || 0);
  const formatted = num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}
