const test = require("node:test");
const assert = require("node:assert/strict");
require("../dist/streets.js");
require("../dist/agents.js");
const { initial, forecast, match, approve, receive } = Dabba;
test("default lunch allocates only the surplus", () => {
  const state = initial();
  const r = match(state, state.batches[0]);
  assert.equal(r.demand.hold, 16);
  assert.deepEqual(
    r.stops.map((s) => [s.name, s.meals, s.end]),
    [
      ["Asha Kitchen", 48, 13],
      ["Sahyog House", 32, 26],
    ],
  );
  assert.equal(r.margin, 12);
  assert.equal(r.total, 80);
  assert.equal(r.options, 14);
});
test("cancellation, partial dispatch and remaining inventory", () => {
  const s = initial();
  s.partners[1].active = false;
  const r = match(s, s.batches[0]);
  assert.equal(r.total, 68);
  assert.equal(r.left, 12);
  assert.throws(() => approve(s, 0, false));
  const rec = approve(s, 0, true);
  assert.equal(s.batches[0].stock, 28);
  assert.equal(forecast(s.batches[0]).available, 12);
  assert.throws(() => receive(s, rec.id, 1));
  receive(s, rec.id, 0);
  assert.throws(() => receive(s, rec.id, 0));
  receive(s, rec.id, 1);
  assert.ok(s.log[0].stops.every((x) => x.done));
  assert.equal(s.partners[0].cap, 0);
});
test("infeasible, zero demand and fully held quantities", () => {
  const s = initial(),
    b = s.batches[0];
  b.delay = 45;
  assert.throws(() => approve(s, b.id, true));
  b.delay = 0;
  b.window = 0;
  assert.equal(forecast(b).hold, 0);
  b.hold = 96;
  assert.equal(match(s, b).total, 0);
  b.hold = 0;
  for (const p of s.partners) p.active = false;
  assert.equal(match(s, b).total, 0);
});
test("all partner subsets and pickup delays honor capacity and both deadlines", () => {
  for (let mask = 0; mask < 32; mask++) {
    const s = initial();
    s.partners.forEach((p, i) => (p.active = Boolean(mask & (1 << i))));
    for (const b of s.batches)
      for (let i = 0; i <= 45; i += 5) {
        b.delay = i;
        const r = match(s, b);
        assert.ok(r.total >= 0 && r.left >= 0);
        assert.equal(r.total + r.left + r.demand.hold, b.stock);
        assert.ok(r.stops.length <= 2);
        assert.equal(r.stops.length, new Set(r.stops.map((x) => x.i)).size);
        for (const x of r.stops) {
          const p = s.partners[x.i];
          assert.ok(p.active && x.meals <= p.cap && x.meals > 0);
          assert.ok(x.end <= Math.min(b.limit, p.close) && x.end > i);
        }
      }
  }
});
