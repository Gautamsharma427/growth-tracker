const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: options.body ? JSON_HEADERS : undefined,
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.error) message = err.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  getCycles: () => request('/api/cycles'),
  createCycle: (payload) =>
    request('/api/cycles', { method: 'POST', body: JSON.stringify(payload) }),
  updateCycle: (cycleId, payload) =>
    request(`/api/cycles/${cycleId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCycle: (cycleId) =>
    request(`/api/cycles/${cycleId}`, { method: 'DELETE' }),
  getCycleFull: (cycleId) => request(`/api/cycles/${cycleId}/full`),

  saveTimetableSlots: (cycleId, slots) =>
    request(`/api/cycles/${cycleId}/timetable/slots`, {
      method: 'PUT',
      body: JSON.stringify({ slots }),
    }),
  resetTimetableSlots: (cycleId) =>
    request(`/api/cycles/${cycleId}/timetable/reset`, { method: 'POST' }),
  updateTimetableCheck: (cycleId, payload) =>
    request(`/api/cycles/${cycleId}/timetable/check`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateHabitDay: (cycleId, day, payload) =>
    request(`/api/cycles/${cycleId}/habits/${day}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateWeeklyReflection: (cycleId, week, payload) =>
    request(`/api/cycles/${cycleId}/reflections/${week}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateLearningDay: (cycleId, day, payload) =>
    request(`/api/cycles/${cycleId}/learning/${day}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateWeeklyContent: (cycleId, week, payload) =>
    request(`/api/cycles/${cycleId}/weekly-content/${week}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateWaterMoneyDay: (cycleId, day, payload) =>
    request(`/api/cycles/${cycleId}/water-money/${day}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  addInvestment: (cycleId, payload) =>
    request(`/api/cycles/${cycleId}/investments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInvestment: (cycleId, invId, payload) =>
    request(`/api/cycles/${cycleId}/investments/${invId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteInvestment: (cycleId, invId) =>
    request(`/api/cycles/${cycleId}/investments/${invId}`, {
      method: 'DELETE',
    }),

  toggleActionPlanItem: (cycleId, item_key, completed) =>
    request(`/api/cycles/${cycleId}/action-plan/item`, {
      method: 'PATCH',
      body: JSON.stringify({ item_key, completed }),
    }),
  updateMonthEndReview: (cycleId, payload) =>
    request(`/api/cycles/${cycleId}/action-plan/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateAffirmationDay: (cycleId, day, payload) =>
    request(`/api/cycles/${cycleId}/affirmations/${day}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
