const assert = require('node:assert/strict');

module.exports = async function () {
  const {
    canConfirmCheckIn,
    checkInPaymentModes,
    outstandingBookingAmount,
  } = require('../src/application/owner/check-in-payment.ts');
  const { loadCheckInDayBookings } = require('../src/application/owner/check-in-overview.ts');
  const {
    revenuePeriod,
    validRevenuePeriod,
  } = require('../src/application/owner/revenue-period.ts');
  const booking = { bookingId: 'b1', remainingAmount: 315000, payments: [] };
  const { UserUseCases } = require('../src/application/use-cases/user-use-cases.ts');
  let userFilter;
  const users = new UserUseCases({
    getUsers: async (filter) => {
      userFilter = filter;
      return { result: [], meta: { total: 0 } };
    },
  });
  await users.getUsers(0, 10, { keyword: "a'b@gmail.com", status: 'ACTIVE' });
  assert.equal(userFilter.page, 0);
  assert.equal(userFilter.size, 10);
  for (const field of ['fullName', 'email', 'username'])
    assert(userFilter.filter.includes(`${field} ~~ '*a\\'b@gmail.com*'`));
  assert(userFilter.filter.includes(') and status'));
  const eligible = { booking, outstandingAmount: 315000, checkInEligible: true };
  assert.deepEqual(checkInPaymentModes(eligible), ['CASH', 'ONLINE']);
  assert.deepEqual(checkInPaymentModes({ ...eligible, outstandingAmount: 0 }), ['NONE']);
  for (const result of [
    { ...eligible, checkInEligible: false },
    { ...eligible, outstandingAmount: 0, checkInEligible: false },
    { ...eligible, checkIn: { checkInId: 'already-used' } },
  ]) {
    assert.equal(canConfirmCheckIn(result), false);
    assert.deepEqual(checkInPaymentModes(result), []);
  }
  assert.equal(outstandingBookingAmount(booking), 315000);
  assert.equal(outstandingBookingAmount({ ...booking, remainingPaymentId: 'settled' }), 0);
  assert.equal(
    outstandingBookingAmount({
      ...booking,
      payments: [{ purpose: 'BOOKING_REMAINING', status: 'SUCCEEDED' }],
    }),
    0,
  );
  assert.equal(
    outstandingBookingAmount({
      ...booking,
      payments: [{ purpose: 'BOOKING_REMAINING', status: 'PENDING' }],
    }),
    315000,
  );
  const calls = [];
  const rows = [
    { bookingCode: 'GS3', courtName: 'Sân B', startTime: '18:00:00' },
    { bookingCode: 'GS2', courtName: 'Sân A', startTime: '18:00:00' },
    { bookingCode: 'GS1', courtName: 'Sân A', startTime: '18:00:00' },
    { bookingCode: 'GS4', courtName: 'Sân C', startTime: '06:00:00' },
  ];
  const result = await loadCheckInDayBookings(
    {
      getBookings: async (filter) => {
        calls.push(filter);
        return { result: rows.slice(filter.page * 2, filter.page * 2 + 2), meta: { pages: 2 } };
      },
    },
    '2026-12-17',
  );
  assert.deepEqual(
    result.map((row) => row.bookingCode),
    ['GS4', 'GS1', 'GS2', 'GS3'],
  );
  assert.deepEqual(
    calls.map((call) => call.page),
    [0, 1],
  );
  assert(
    calls.every(
      (call) => call.size === 20 && call.fromDate === '2026-12-17' && call.toDate === call.fromDate,
    ),
  );
  assert.equal(rows[0].bookingCode, 'GS3', 'Sorting must not mutate cached API rows');
  await assert.rejects(
    () =>
      loadCheckInDayBookings(
        {
          getBookings: async () => {
            throw new Error('network');
          },
        },
        '2026-12-17',
      ),
    /network/,
  );
  assert.deepEqual(revenuePeriod('week', new Date(2026, 11, 17)), {
    fromDate: '2026-12-14',
    toDate: '2026-12-20',
  });
  assert.deepEqual(revenuePeriod('month', new Date(2024, 1, 10)), {
    fromDate: '2024-02-01',
    toDate: '2024-02-29',
  });
  assert.deepEqual(revenuePeriod('quarter', new Date(2026, 11, 17)), {
    fromDate: '2026-10-01',
    toDate: '2026-12-31',
  });
  assert.equal(validRevenuePeriod('2024-01-01', '2024-12-31'), true);
  assert.equal(validRevenuePeriod('2024-01-01', '2025-01-01'), false);
  assert.equal(validRevenuePeriod('2026-02-30', '2026-03-01'), false);
  assert.equal(validRevenuePeriod('2026-12-17', '2026-12-01'), false);
  console.log(
    'Check-in parity: payment gating, used tickets, settled balances, all pages and web display order passed.',
  );
};
