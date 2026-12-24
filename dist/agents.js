/* All times are minutes past the 13:30 simulation start. No external calls. */
(function (root) {
  const locations = [
    { name: "Campus Canteen", area: "Model Colony", xy: [283, 146] },
    { name: "Unity Hostel", area: "Deccan Gymkhana", xy: [400, 315] },
    { name: "Green Hall", area: "Shivajinagar", xy: [540, 125] },
    { name: "Riverside Mess", area: "Kasba Peth", xy: [723, 293] },
  ];
  const initial = () => ({
    partners: [
      {
        name: "Asha Kitchen",
        area: "Shivajinagar",
        xy: [505, 205],
        cap: 48,
        close: 44,
        active: true,
      },
      {
        name: "Sahyog House",
        area: "Somwar Peth",
        xy: [791, 237],
        cap: 32,
        close: 55,
        active: true,
      },
      {
        name: "Udaan Centre",
        area: "Deccan Gymkhana",
        xy: [352, 325],
        cap: 20,
        close: 65,
        active: true,
      },
      {
        name: "Sakhi Shelter",
        area: "Model Colony",
        xy: [398, 114],
        cap: 16,
        close: 60,
        active: true,
      },
      {
        name: "Nayi Disha",
        area: "Kasba Peth",
        xy: [659, 307],
        cap: 40,
        close: 9,
        active: true,
      },
    ],
    batches: [
      ["Vegetable biryani", 0, 96, 12, 20, 38, 0],
      ["Paneer masala", 1, 56, 8, 15, 48, 1],
      ["Idli & sambar", 2, 40, 4, 10, 60, 2],
      ["Dal & rice", 3, 72, 10, 15, 80, 3],
    ].map(([name, kitchen, stock, pace, window, limit, photo], id) => ({
      id,
      name,
      kitchen,
      stock,
      pace,
      window,
      limit,
      photo,
      delay: 0,
    })),
    log: [],
    next: 5,
  });
  // Small, transparent synthetic training set: previous 10-minute demand,
  // minutes left in service, observed late-diner count.
  const history = [
    [0, 0, 0],
    [1, 5, 1],
    [3, 5, 2],
    [4, 10, 3],
    [5, 10, 4],
    [5, 12, 5],
    [3, 10, 2],
    [4, 12, 4],
    [7, 14, 7],
    [8, 15, 8],
    [9, 15, 9],
    [8, 16, 7],
    [8, 14, 9],
    [10, 15, 11],
    [10, 16, 10],
    [11, 14, 10],
    [11, 15, 12],
    [10, 14, 9],
    [11, 20, 15],
    [12, 20, 17],
    [13, 20, 16],
    [12, 19, 15],
    [12, 21, 17],
    [16, 20, 22],
    [17, 16, 20],
    [15, 25, 26],
    [20, 25, 31],
    [2, 20, 3],
    [5, 20, 7],
    [6, 25, 11],
    [18, 10, 13],
    [12, 10, 8],
    [18, 25, 28],
    [20, 10, 14],
    [2, 25, 4],
    [18, 5, 6],
    [10, 5, 4],
    [5, 5, 2],
    [6, 15, 6],
    [14, 15, 15],
    [20, 20, 28],
    [1, 10, 1],
    [2, 15, 2],
    [10, 25, 17],
    [12, 25, 19],
    [14, 10, 11],
  ];
  function forecast(b) {
    const neighbors = history
      .map(([p, m, t]) => ({
        p,
        m,
        t,
        d: Math.hypot(b.pace - p, (b.window - m) * 0.8),
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
    const predicted =
      !b.window || !b.pace
        ? 0
        : Math.round(neighbors.reduce((s, r) => s + r.t, 0) / neighbors.length);
    const hold = Math.min(b.stock, b.hold ?? predicted);
    return { neighbors, predicted, hold, available: b.stock - hold };
  }
  const [nodes, pairs] = root.streets;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const adj = nodes.map(() => []);
  for (let i = 0; i < pairs.length; i += 2) {
    const a = pairs[i],
      b = pairs[i + 1],
      w = dist(nodes[a], nodes[b]);
    adj[a].push([b, w]);
    adj[b].push([a, w]);
  }
  // Snap sample sites to the largest connected street component.
  const seen = new Set();
  let main = [];
  nodes.forEach((_, i) => {
    if (seen.has(i)) return;
    const c = [i];
    seen.add(i);
    for (const j of c)
      for (const [v] of adj[j])
        if (!seen.has(v)) {
          c.push(v);
          seen.add(v);
        }
    if (c.length > main.length) main = c;
  });
  const snapCache = new Map(),
    legCache = new Map();
  function snap(point) {
    const key = point.join(",");
    if (!snapCache.has(key))
      snapCache.set(
        key,
        main.reduce((a, b) =>
          dist(point, nodes[a]) < dist(point, nodes[b]) ? a : b,
        ),
      );
    return snapCache.get(key);
  }
  // A* with a straight-line lower bound on the undirected street graph.
  function leg(from, to) {
    const a = snap(from),
      b = snap(to),
      key = a + "-" + b;
    if (legCache.has(key)) return legCache.get(key);
    const queue = new Set([a]),
      g = { [a]: 0 },
      f = { [a]: dist(nodes[a], nodes[b]) },
      prev = {};
    while (queue.size) {
      let u;
      for (const z of queue) if (u === undefined || f[z] < f[u]) u = z;
      if (u === b) break;
      queue.delete(u);
      for (const [v, w] of adj[u])
        if (g[u] + w < (g[v] ?? Infinity)) {
          g[v] = g[u] + w;
          f[v] = g[v] + dist(nodes[v], nodes[b]);
          prev[v] = u;
          queue.add(v);
        }
    }
    const path = [];
    for (let i = b; i !== undefined; i = prev[i]) path.push(nodes[i]);
    const km = g[b] * 0.00719;
    const result = {
      km,
      path: path.reverse(),
      minutes: Math.max(1, Math.ceil((km * 60) / 18)),
    };
    legCache.set(key, result);
    return result;
  }
  function match(state, b) {
    const source = locations[b.kitchen],
      demand = forecast(b),
      trials = [],
      eliminated = [];
    function visit(route, from, elapsed, remaining, km) {
      if (!remaining || route.length >= 2) return;
      state.partners.forEach((p, i) => {
        if (route.some((x) => x.i === i)) return;
        const move = leg(from, p.xy),
          end = elapsed + move.minutes + 3,
          slack = Math.min(p.close, b.limit) - end;
        const reason = !p.active
          ? "Paused"
          : !p.cap
            ? "No capacity"
            : slack < 0
              ? "Too late by " + -slack + " min"
              : null;
        if (reason) {
          if (!route.length) eliminated.push({ name: p.name, reason });
          return;
        }
        const meals = Math.min(remaining, p.cap),
          next = [
            ...route,
            { ...move, i, meals, end, slack, name: p.name, area: p.area },
          ];
        trials.push({
          stops: next,
          total: demand.available - remaining + meals,
          km: km + move.km,
          end,
          margin: Math.min(...next.map((x) => x.slack)),
        });
        visit(next, p.xy, end, remaining - meals, km + move.km);
      });
    }
    visit([], source.xy, 4 + b.delay, demand.available, 0);
    trials.sort((a, b) => b.total - a.total || a.end - b.end || a.km - b.km);
    const best = trials[0] || { stops: [], total: 0, km: 0, end: 0, margin: 0 };
    return {
      ...best,
      source,
      point: nodes[snap(source.xy)],
      demand,
      eliminated,
      options: trials.length,
      left: demand.available - best.total,
      runner: trials.find((t) => t.total < best.total || t.end > best.end),
    };
  }
  function approve(state, id, cleared) {
    const b = state.batches.find((x) => x.id === id);
    if (!b || cleared !== true)
      throw Error("A coordinator must verify this batch.");
    const plan = match(state, b);
    if (!plan.total) throw Error("There is no feasible route.");
    const rec = {
      id: state.next++,
      name: b.name,
      source: plan.source.name,
      photo: b.photo,
      total: plan.total,
      km: plan.km,
      stops: plan.stops.map(({ i, name, meals, end }) => ({
        i,
        name,
        meals,
        end,
        done: false,
      })),
      limit: b.limit,
    };
    for (const stop of rec.stops) state.partners[stop.i].cap -= stop.meals;
    b.stock -= plan.total;
    if (plan.left) {
      b.hold = plan.demand.hold;
      b.delay = 0;
    } else state.batches = state.batches.filter((x) => x.id !== id);
    state.log.unshift(rec);
    return rec;
  }
  function receive(state, id, index) {
    const record = state.log.find((r) => r.id === id);
    if (
      !record?.stops[index] ||
      record.stops[index].done ||
      record.stops.findIndex((s) => !s.done) !== index
    )
      throw Error("Invalid handoff sequence");
    record.stops[index].done = true;
  }
  root.Dabba = {
    initial,
    locations,
    forecast,
    match,
    approve,
    receive,
    history,
  };
})(globalThis);
