function applyCoupon(cartTotal, coupon) {
  if (coupon.type === 'PERCENT') {
    return cartTotal - (cartTotal * coupon.value / 100);
  }
  if (coupon.type === 'FLAT') {
    return cartTotal - coupon.value;
  }
  return cartTotal;
}
module.exports = { applyCoupon };
