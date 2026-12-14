const { applyCoupon } = require('./coupons');
test('percent coupon', () => {
  expect(applyCoupon(100000, { type: 'PERCENT', value: 10 })).toBe(90000);
});
test('flat coupon', () => {
  expect(applyCoupon(50000, { type: 'FLAT', value: 10000 })).toBe(40000);
});
