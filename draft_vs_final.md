# FOOD-412 Coupons: AI Draft vs Final

**Khushi Verma** · Sprint 1 · 14 December 2026

**Verdict: request changes.** The PR's two tests pass, but five of my rule tests fail and one rule cannot be tested yet.

## 1. Ticket rules as testable statements

1. **T1:** A PERCENT coupon's discount never exceeds `maxDiscountPaise`.
2. **T2:** A FLAT coupon gives no discount when the cart is below `minOrderPaise`.
3. **T3:** The result is never below zero.
4. **T4:** The result is an integer number of paise.
5. **T5:** A coupon whose `expiresAt` is in the past gives no discount.
6. **T6:** Coupon codes match regardless of letter case.

## 2. PR description: before and after

| Original AI draft (as received) | My rewrite | Why it changed |
|---|---|---|
| "Yeh PR percentage aur flat coupons add karta hai max-discount capping aur minimum-order validation ke saath. Money safely handle hota hai. Fully tested. Koi breaking changes nahi." | **Adds:** `applyCoupon(cartTotal, coupon)`, which applies a PERCENT or FLAT discount and returns other types unchanged.<br><br>**Not done yet (ticket rules still open):** discount cap, FLAT minimum order, zero floor, integer paise, expiry, case-insensitive codes.<br><br>**Tested:** the two basic Jest tests pass. Five additional rule tests (T1–T5) fail; T6 is a todo.<br><br>**AI disclosure:** most of the code was written with Copilot. | The draft claims capping and minimum-order checks that do not exist. "Money safely handled" and "fully tested" are contradicted by T1–T5. "No breaking changes" is unverified, so I removed it. |

## 3. Review comments R1–R5: before and after

**Label rule:** BLOCKING means it breaks a ticket rule in this code or can lose money; everything else is NON-BLOCKING.

| Original AI comment | Corrected version | Verdict, evidence and reason |
|---|---|---|
| **R1.** "Percent coupons maxDiscount par capped nahi hain. Yeh galat hai, obviously." | **BLOCKING:** The PERCENT branch does not apply `maxDiscountPaise`. Please cap the discount. | **Correct** finding. T1: expected 85000, got 80000. Added the real field name, evidence, fix and label; removed "obviously". |
| **R2.** "Result par `toFixed(2)` use karo money rounding ko fix karne ke liye." | **BLOCKING:** The result can contain fractional paise. Round the discount down with `Math.floor`. | **Wrong** fix. `toFixed(2)` returns a string (`"8999.10"`) and keeps the fraction. T4 fails. |
| **R3.** "`coupon.value` undefined hoga kyunki `Coupon` type `amount` define karta hai, `value` nahi." | **NON-BLOCKING:** Withdrawn; no change needed. | **Hallucinated.** The diff has no `Coupon` type and no `amount` field. Both PR tests pass using `value`. |
| **R4.** "BLOCKING: `cartTotal` ko `cartTotalPaise` mein rename karo." | **NON-BLOCKING:** Consider renaming `cartTotal` to `cartTotalPaise` to show the unit. | **Mis-labelled.** A rename changes no behaviour and breaks no rule. |
| **R5.** "Tests add karne par consider karo." | **NON-BLOCKING:** Add rule tests T1–T5 to the two existing tests. | **Wrong** as written: it ignores that two tests exist and does not say what is missing. |

## 4. Final review

**F1 · BLOCKING · Discount is not capped** (`coupons.js` line 3)
Evidence: T1 expected 85000, received 80000.
Suggestion: use `Math.min(discount, coupon.maxDiscountPaise)` when a cap is set.

**F2 · BLOCKING · FLAT minimum order is ignored** (line 6)
Evidence: T2 expected 20000, received 10000.
Suggestion: return `cartTotal` when it is below `coupon.minOrderPaise`.

**F3 · BLOCKING · Total can be negative** (line 6)
Evidence: T3 expected 0, received -5000.
Suggestion: wrap both the PERCENT and FLAT results in `Math.max(0, ...)`.

**F4 · BLOCKING · Fractional paise** (line 3)
Evidence: T4 fails; a 10% discount on 9999 gives a total of 8999.1.
Suggestion: round the discount down with `Math.floor`, and confirm the rounding direction with the product owner.

**F5 · BLOCKING · Expired coupons still apply** (lines 1–9)
Evidence: T5 expected 100000, received 90000.
Suggestion: return `cartTotal` early when `expiresAt` is in the past.

**F6 · NON-BLOCKING for this diff · Case-insensitive codes remain open**
Evidence: this diff has no code lookup, so no test can exercise this rule yet (`test.todo` T6).
Suggestion: normalise both the entered and stored codes where lookup is added, and keep the rule open on the ticket.

**F7 · NON-BLOCKING · Unit is unclear** (line 1)
Evidence: the name `cartTotal` does not indicate paise.
Suggestion: consider `cartTotalPaise`.

**F8 · NON-BLOCKING · Test coverage is basic** (`coupons.test.js`)
Evidence: its two tests cover only the normal PERCENT and FLAT paths.
Suggestion: add `coupons.rules.test.js` to this PR.


## Appendix A: Code under review and tests

**`coupons.js`**

```js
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
```

**`coupons.test.js`**

```js
const { applyCoupon } = require('./coupons');
test('percent coupon', () => {
  expect(applyCoupon(100000, { type: 'PERCENT', value: 10 })).toBe(90000);
});
test('flat coupon', () => {
  expect(applyCoupon(50000, { type: 'FLAT', value: 10000 })).toBe(40000);
});
```

**`coupons.rules.test.js`**

```js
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
```

## Appendix B: Jest output on the PR's code

```text
FAIL ./coupons.rules.test.js
  ✕ T1 percent discount is capped at maxDiscountPaise (4 ms)
  ✕ T2 flat coupon needs minOrderPaise
  ✕ T3 result never goes below zero (1 ms)
  ✕ T4 result is integer paise (1 ms)
  ✕ T5 expired coupon gives no discount (1 ms)
  ✎ todo T6 coupon codes are case-insensitive (no code lookup in this PR)

  ● T1 percent discount is capped at maxDiscountPaise

    expect(received).toBe(expected) // Object.is equality

    Expected: 85000
    Received: 80000

       5 |   // 20% of 100000 = 20000, cap 15000, so 100000 - 15000
       6 |   const c = { type: 'PERCENT', value: 20, maxDiscountPaise: 15000 };
    >  7 |   expect(applyCoupon(100000, c)).toBe(85000);
         |                                  ^
       8 | });
       9 | test('T2 flat coupon needs minOrderPaise', () => {
      10 |   // 20000 is below the 29900 minimum, so no discount

      at Object.toBe (coupons.rules.test.js:7:34)

  ● T2 flat coupon needs minOrderPaise

    expect(received).toBe(expected) // Object.is equality

    Expected: 20000
    Received: 10000

      10 |   // 20000 is below the 29900 minimum, so no discount
      11 |   const c = { type: 'FLAT', value: 10000, minOrderPaise: 29900 };
    > 12 |   expect(applyCoupon(20000, c)).toBe(20000);
         |                                 ^
      13 | });
      14 | test('T3 result never goes below zero', () => {
      15 |   expect(applyCoupon(5000, { type: 'FLAT', value: 10000 })).toBe(0);

      at Object.toBe (coupons.rules.test.js:12:33)

  ● T3 result never goes below zero

    expect(received).toBe(expected) // Object.is equality

    Expected: 0
    Received: -5000

      13 | });
      14 | test('T3 result never goes below zero', () => {
    > 15 |   expect(applyCoupon(5000, { type: 'FLAT', value: 10000 })).toBe(0);
         |                                                             ^
      16 | });
      17 | test('T4 result is integer paise', () => {
      18 |   // 10% of 9999 = 999.9; the ticket gives no rounding direction

      at Object.toBe (coupons.rules.test.js:15:61)

  ● T4 result is integer paise

    expect(received).toBe(expected) // Object.is equality

    Expected: true
    Received: false

      18 |   // 10% of 9999 = 999.9; the ticket gives no rounding direction
      19 |   const out = applyCoupon(9999, { type: 'PERCENT', value: 10 });
    > 20 |   expect(Number.isInteger(out)).toBe(true);
         |                                 ^
      21 | });
      22 | test('T5 expired coupon gives no discount', () => {
      23 |   const c = { type: 'PERCENT', value: 10, expiresAt: '2020-01-01T00:00:00Z' };

      at Object.toBe (coupons.rules.test.js:20:33)

  ● T5 expired coupon gives no discount

    expect(received).toBe(expected) // Object.is equality

    Expected: 100000
    Received: 90000

      22 | test('T5 expired coupon gives no discount', () => {
      23 |   const c = { type: 'PERCENT', value: 10, expiresAt: '2020-01-01T00:00:00Z' };
    > 24 |   expect(applyCoupon(100000, c)).toBe(100000);
         |                                  ^
      25 | });
      26 | // applyCoupon receives a coupon object, not an entered code, so there is
      27 | // nothing in this diff to call for this rule.

      at Object.toBe (coupons.rules.test.js:24:34)

PASS ./coupons.test.js
  ✓ percent coupon (1 ms)
  ✓ flat coupon

Test Suites: 1 failed, 1 passed, 2 total
Tests:       5 failed, 1 todo, 2 passed, 8 total
Snapshots:   0 total
Time:        0.326 s, estimated 1 s
Ran all test suites.
```

## Appendix C: AI-use log

| Tool and prompt | Output | Kept / rejected, and why |
|---|---|---|
| **Claude.** Asked (in Hindi) to complete this project exactly as the brief says and deliver a PDF; given the brief and case pack. | Rule list, rule tests, verdicts on R1–R5, review and PR rewrite. Claude ran Jest. | Expected values are derived from the ticket rules, with working shown in test comments. No test invents a code-lookup API for T6. |
| **Claude (separate instance).** "Check this code review for tone and clarity only. Do not change technical meaning, labels, numbers, or test names." | Six rewordings for F3, F4, F6 and F7; F1, F2, F5 and F8 fine as written. | Kept all six: clearer references and wording, same technical meaning. |

Copilot Chat was not used to draft the tests, so there are no Copilot-drafted tests to discard. The Copilot disclosure in the PR description refers to the feature code, as stated by the team's rule.
