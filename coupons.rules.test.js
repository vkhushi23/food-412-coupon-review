const { applyCoupon } = require('./coupons');

// Expected values are worked out by hand from the FOOD-412 rules (all paise).
test('T1 percent discount is capped at maxDiscountPaise', () => {
  // 20% of 100000 = 20000, cap 15000, so 100000 - 15000
  const c = { type: 'PERCENT', value: 20, maxDiscountPaise: 15000 };
  expect(applyCoupon(100000, c)).toBe(85000);
});
test('T2 flat coupon needs minOrderPaise', () => {
  // 20000 is below the 29900 minimum, so no discount
  const c = { type: 'FLAT', value: 10000, minOrderPaise: 29900 };
  expect(applyCoupon(20000, c)).toBe(20000);
});
test('T3 result never goes below zero', () => {
  expect(applyCoupon(5000, { type: 'FLAT', value: 10000 })).toBe(0);
});
test('T4 result is integer paise', () => {
  // 10% of 9999 = 999.9; the ticket gives no rounding direction
  const out = applyCoupon(9999, { type: 'PERCENT', value: 10 });
  expect(Number.isInteger(out)).toBe(true);
});
test('T5 expired coupon gives no discount', () => {
  const c = { type: 'PERCENT', value: 10, expiresAt: '2020-01-01T00:00:00Z' };
  expect(applyCoupon(100000, c)).toBe(100000);
});
// applyCoupon receives a coupon object, not an entered code, so there is
// nothing in this diff to call for this rule.
test.todo('T6 coupon codes are case-insensitive (no code lookup in this PR)');
