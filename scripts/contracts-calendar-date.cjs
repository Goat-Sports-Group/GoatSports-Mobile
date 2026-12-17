const assert = require('node:assert/strict');

module.exports = async function () {
  const {
    calendarDate,
    parseCalendarDate,
    calendarDateLabel,
    calendarDateAllowed,
    calendarPeriodAllowed,
    calendarMonth,
    calendarDays,
  } = require('../src/presentation/utils/calendar-date.ts');
  for (const zone of ['Asia/Ho_Chi_Minh', 'America/Los_Angeles', 'Pacific/Auckland']) {
    const previous = process.env.TZ;
    try {
      process.env.TZ = zone;
      for (const day of ['2026-12-17', '2024-02-29', '2026-03-08', '2026-11-01']) {
        assert.equal(calendarDate(parseCalendarDate(day)), day, zone);
      }
      assert.equal(calendarDateLabel('2026-12-17'), '17/12/2026');
      assert.equal(calendarDate(new Date(2026, 11, 17, 0, 5)), '2026-12-17');
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  }
  for (const day of [
    '',
    '17/12/2026',
    '2026-02-29',
    '2026-02-30',
    '2026-13-01',
    '2026-12-17T00:00:00Z',
  ])
    assert.equal(parseCalendarDate(day), null);
  assert.equal(calendarDateAllowed('2026-12-17', '2026-12-17', '2026-12-17'), true);
  assert.equal(calendarDateAllowed('2026-12-16', '2026-12-17'), false);
  assert.equal(calendarDateAllowed('2026-12-18', undefined, '2026-12-17'), false);
  assert.equal(calendarPeriodAllowed('2026-11-01', '2026-11-30', '2026-12-01'), false);
  assert.equal(calendarPeriodAllowed('2026-12-01', '2026-12-31', '2026-12-17', '2026-12-17'), true);
  assert.equal(calendarDate(calendarMonth('2020-01-01', '2026-12-17')), '2026-12-01');
  assert.equal(
    calendarDate(calendarMonth(undefined, undefined, '2026-11-15', new Date(2026, 11, 17))),
    '2026-11-01',
  );
  const days = calendarDays(new Date(2026, 11, 1, 12));
  assert.equal(days.length, 42);
  assert.equal(new Set(days.map((day) => day.value)).size, 42);
  assert.equal(days[0].value, '2026-11-30');
  assert.equal(days[41].value, '2027-01-10');
  assert.equal(days.filter((day) => day.inMonth).length, 31);
  assert.equal(calendarDays(new Date(2024, 1, 1, 12)).filter((day) => day.inMonth).length, 29);
  console.log(
    'Calendar dates: local-day round trips in three time zones, leap days, Monday grids, clear values and range boundaries passed.',
  );
};
