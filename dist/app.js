const { initial, locations, forecast, match, approve, receive } = Dabba;
const $ = (q) => document.querySelector(q);
const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const ic = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const time = (n) => {
  const t = 810 + n;
  return (
    ((Math.floor(t / 60) - 1) % 12) +
    1 +
    ":" +
    String(t % 60).padStart(2, "0") +
    " PM"
  );
};
const sum = (a, f) => a.reduce((s, r) => s + f(r), 0);
const key = "dabbaloop.v1";
let state = initial(),
  selected = 0,
  sorted = "time",
  page = "desk",
  temporary = false;
try {
  state = JSON.parse(localStorage.getItem(key)) || initial();
} catch {
  temporary = true;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    temporary = true;
  }
}
const current = () =>
  state.batches.find((b) => b.id === selected) || state.batches[0];
const plan = () => match(state, current());
const modal = $("#modal");
const photo = (b) =>
  b.photo === 4
    ? `<span class="photo other">${ic("Soup", 30)}</span>`
    : `<span class="photo f${b.photo}" aria-hidden="true"></span>`;
const button = (act, label, icon = "", cls = "plain", more = "") =>
  `<button type="button" class="${cls}" data-act="${act}" ${more}>${icon ? ic(icon) : ""}${label}</button>`;
let tid;
function toast(msg) {
  $("#toast").textContent = msg;
  $("#toast").classList.add("on");
  clearTimeout(tid);
  tid = setTimeout(() => $("#toast").classList.remove("on"), 3500);
}
function pop(title, html) {
  modal.innerHTML =
    `<div class="between"><h2 id="dialog-title">${title}</h2>${button("close", "", "X", "square", 'aria-label="Close"')}</div>` +
    html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
const countDone = () =>
  sum(state.log, (r) => sum(r.stops, (s) => (s.done ? s.meals : 0)));
function heading(title, action) {
  return `<div class="heading between"><div><h1>${title}</h1><div class="meta">${ic("MapPin", 16)} Pune, India <b></b> ${ic("Clock3", 15)} 1:30 PM IST <b></b> Lunch service</div></div>${action}</div>`;
}
function render() {
  page = ["desk", "partners", "log"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "desk";
  $("nav").innerHTML = [
    ["desk", "Rescue desk", "LayoutDashboard"],
    ["partners", "Partners", "UsersRound"],
    ["log", "Rescue log", "ScrollText"],
  ]
    .map(
      ([id, t, icon]) =>
        `<a href="#${id}" ${page === id ? 'aria-current="page"' : ""}>${ic(icon)}${t}</a>`,
    )
    .join("");
  $("#help").innerHTML = ic("CircleHelp", 21);
  $("#app").innerHTML =
    (temporary
      ? "<p>Storage unavailable. This session will reset on reload.</p>"
      : "") +
    (page === "desk" ? desk() : page === "partners" ? partners() : logbook());
}
function desk() {
  const b = current(),
    batches = [...state.batches].sort((a, b) =>
      sorted === "time"
        ? a.limit - b.limit
        : forecast(b).available - forecast(a).available,
    );
  const total = sum(batches, (r) => forecast(r).available);
  return (
    heading("Rescue desk", button("add", "Add surplus", "Plus", "primary")) +
    `
 <div class="grid">
 <section class="board"><div class="hero"><div class="ride"></div><div class="heroText">
 <small>Meals available for rescue</small><strong>${total}</strong>
 <div class="summary"><span>${ic("Boxes", 17)} ${batches.length} open ${batches.length === 1 ? "batch" : "batches"}</span><span>${ic("HandHeart", 18)} ${countDone()} delivered</span></div>
 </div></div>
 <div class="between queueHead"><h2>Surplus queue</h2><label class="sort">${ic("ListFilter", 17)}<select id="sort" aria-label="Sort batches"><option value="time">Earliest deadline</option><option value="size" ${sorted === "size" ? "selected" : ""}>Most meals</option></select>${ic("ChevronDown", 14)}</label></div>
 <div class="queue">${
   batches
     .map(
       (
         r,
       ) => `<button data-act="select" data-id="${r.id}" class="batch ${r.id === b.id ? "chosen" : ""}" aria-pressed="${r.id === b.id}">${photo(r)}
 <span class="details"><strong>${esc(r.name)}</strong><small>${locations[r.kitchen].name}</small></span>
 <span class="quantity"><strong>${forecast(r).available}</strong> meals</span><span class="deadline ${r.limit <= 40 ? "urgent" : ""}" title="Available delivery window">${ic("Clock", 14)}${r.limit} min</span>${ic("ChevronRight", 18)}</button>`,
     )
     .join("") ||
   '<div class="empty">All batches assigned. Confirm handoffs in the rescue log.</div>'
 }</div>
 </section>
 <section class="panel" id="dispatch">${b ? dispatch(b, plan()) : `<div class="empty">${ic("CircleCheck", 40)}<h2>Queue cleared</h2><p>Follow the planned deliveries in your rescue log.</p><a href="#log" class="primary">View rescue log</a></div>`}</section></div>`
  );
}
function map(p) {
  let path = p.stops
    .flatMap((s) => s.path)
    .map((pt) => pt.join(","))
    .join(" ");
  let markers = [p.point, ...p.stops.map((s) => s.path.at(-1))]
    .map(
      ([x, y], i) =>
        `<span style="left:${x / 10}%;top:${y / 4}%" class="pin ${i ? "" : "home"}">${i || ic("Store", 16)}</span>`,
    )
    .join("");
  return `<div class="map" aria-label="Illustrative route in Pune">
 <svg viewBox="0 0 1000 400" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="${path}" stroke="white" stroke-width="17"/><polyline points="${path}" stroke="#14664b" stroke-width="10"/></g></svg>
 <span class="place north">Shivajinagar</span><span class="place west">Deccan Gymkhana</span><span class="place east">Pune</span>${markers}
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
 </div>`;
}
function itinerary(p, b) {
  return `<div class="route"><div class="step"><i>${ic("Store", 16)}</i><div><strong>${p.source.name}</strong><small>Pickup in ${p.source.area}</small></div><div class="right">${time(b.delay + 4)}</div></div>
 ${p.stops.map((x, i) => `<div class="step"><i>${i + 1}</i><div><strong>${x.name}</strong><small>${x.area}</small></div><div class="right">${x.meals} meals<small>${time(x.end)}</small></div></div>`).join("")}</div>`;
}
function dispatch(b, p) {
  return `<div class="between panelHead"><h2><span class="bot">${ic("Bot", 23)}</span>AI dispatch</h2>${button("trace", "How it works", "Network", "text")}</div>
 <div class="between dish"><strong>${esc(b.name)}</strong>${button("edit", "Edit", "Pencil", "text")}</div>
 <div class="match ${p.left || !p.total ? "warn" : ""}">${ic(p.total && !p.left ? "CircleCheck" : "CircleAlert", 19)}${p.total} of ${p.demand.available} meals matched</div>
 ${map(p)}
 ${p.total ? `<div class="metric"><span>${ic("Route", 16)}${p.km.toFixed(1)} km</span><span>${ic("Bike", 18)}${p.end} min</span><span>${ic("Timer", 16)}${p.margin} min buffer</span></div>${itinerary(p, b)}` : `<p class="empty">${p.demand.available ? "No route meets the deadline and capacity limits. Check partners or try another batch." : "The forecast reserves all meals for diners. Review the batch count."}</p>`}
 ${p.left ? `<p class="note">${p.left} meals remain in the queue for another pickup.</p>` : ""}
 <div class="actions">${button("what", "What if?", "SlidersHorizontal", "outline")}${button("review", "Review dispatch", "ClipboardCheck", "primary", p.total ? "" : "disabled")}</div>
 <small class="caption">Estimates only. A coordinator approves each pickup.</small>`;
}
function trace() {
  const b = current(),
    p = plan(),
    d = p.demand;
  pop(
    "How the agents planned this rescue",
    `<p class="muted">${esc(b.name)} from ${p.source.name}. The agents run locally on simulated lunch data.</p>
 <h3>Demand agent</h3><p>${b.stock} portions on hand, ${d.hold} held for diners and <b>${d.available} available</b>. ${b.hold != null ? "A manual or previously reserved count applies." : !b.pace || !b.window ? "Service has stopped or there are no recent diners." : "The forecast averages late demand across five similar lunch periods."}</p>
 <details><summary>Inspect the forecast</summary><p>${b.pace} meals served in the past 10 minutes. ${b.window} minutes left in service. Five nearest examples in the synthetic training set recorded ${d.neighbors.map((r) => r.t).join(", ")} late meals. The model predicts ${d.predicted}.</p></details>
 <h3>Routing agent</h3><p>Compared ${p.options} feasible stop orders using A* street paths, up to two recipients and ${b.limit} minutes. It maximizes meals, then minimizes finish time and distance.</p>
 ${p.eliminated.map((x) => `<div class="line">${x.name} <span>${x.reason}</span></div>`).join("")}
 <h3>Contingency agent</h3><p>${fallback(p, b)}</p>
 <small>Each trip assumes four minutes for loading, 18 km/h and three minutes per handoff. The street graph ignores traffic and one-way restrictions. Use for simulation only.</small><div class="actions">${button("what", "Test a change", "SlidersHorizontal", "primary")}</div>`,
  );
}
function fallback(p, b) {
  if (!p.total)
    return "There is no feasible plan. Ask a coordinator to review capacity and the delivery window.";
  const fallbacks = p.stops.map((s) => {
    const test = structuredClone(state);
    test.partners[s.i].active = false;
    return { s, next: match(test, b) };
  });
  const worst = fallbacks.sort((a, b) => a.next.total - b.next.total)[0];
  return `If ${worst.s.name} pauses, the next plan can place ${worst.next.total} meals${worst.next.total ? " with " + worst.next.stops.map((x) => x.name).join(" and ") : ""}. This is the largest loss among the planned stops. ${worst.next.left} meals would stay in the queue.`;
}
function form(edit) {
  const b = edit
    ? current()
    : { name: "", kitchen: 0, stock: 50, window: 0, pace: 0, limit: 45 };
  const field = (label, key, min, max, def = b[key]) =>
    `<label>${label}<input name="${key}" type="number" min="${min}" max="${max}" step="1" ${key === "hold" ? 'placeholder="Auto"' : "required"} value="${def ?? ""}"></label>`;
  pop(
    edit ? "Edit batch" : "Add surplus",
    `<form id="batchForm"><label>Meal name<input name="name" required maxlength="42" pattern=".*\\S.*" placeholder="e.g. Lemon rice" value="${esc(b.name)}"></label>
 <label>Pickup kitchen<select name="kitchen">${locations.map((l, i) => `<option value="${i}" ${b.kitchen === i ? "selected" : ""}>${l.name}, ${l.area}</option>`).join("")}</select></label>
 <div class="fields">${field("Portions on hand", "stock", 1, 500)}${field("Deliver within (min)", "limit", 1, 180)}
 ${field("Served in last 10 min", "pace", 0, 20)}${field("Service left (min)", "window", 0, 25)}</div>
 ${field("Reserve for diners (optional)", "hold", 0, 500)}
 <small>Leave blank to use the demand forecast. Only enter a delivery window approved by the kitchen.</small>
 <p class="result" id="prediction"></p>
 <div class="actions">${edit ? button("delete", "Remove", "Trash2", "outline") : ""}<button class="primary" type="submit">${edit ? "Save changes" : "Add to queue"}</button></div></form>`,
  );
  const f = $("#batchForm");
  function read() {
    const data = Object.fromEntries(new FormData(f));
    for (const k in data)
      if (k !== "name") data[k] = data[k] === "" ? null : +data[k];
    return {
      ...b,
      ...data,
      name: data.name.trim(),
      delay: b.delay || 0,
      photo: b.photo ?? 4,
    };
  }
  function predict() {
    const v = read(),
      d = forecast(v);
    f.elements.hold.setCustomValidity(
      v.hold > v.stock ? "Reserve cannot exceed portions on hand." : "",
    );
    $("#prediction").textContent =
      d.hold +
      " reserved for diners · " +
      d.available +
      " available for rescue";
  }
  predict();
  f.oninput = predict;
  f.onsubmit = (e) => {
    e.preventDefault();
    const v = read();
    if (!v.name) return;
    if (edit) Object.assign(b, v);
    else {
      v.id = state.next++;
      state.batches.push(v);
    }
    selected = v.id;
    commit(edit ? "Batch updated" : "Batch added");
  };
}
function scenario() {
  const b = current(),
    trial = structuredClone(state),
    old = plan();
  const tb = trial.batches.find((q) => q.id === b.id);
  pop(
    "What if a pickup changes?",
    `<p class="muted">Pause a partner or delay the pickup to compare plans. Changes stay in this preview until you apply them.</p><div id="toggles">${trial.partners.map((x, i) => `<label class="toggle"><input type="checkbox" ${x.active ? "checked" : ""} data-toggle="${i}">${x.name}<small>${x.cap} spaces</small></label>`).join("")}</div><label>Pickup delay <output id="late"></output><input id="delay" type="range" min="0" max="45" value="${b.delay}"></label><div class="result" id="preview" aria-live="polite"></div><small>Partner changes apply to all open batches. The delay affects only this batch. Confirmed plans stay unchanged.</small><div class="actions">${button("close", "Cancel", "", "outline")}${button("apply", "Apply changes", "Check", "primary")}</div>`,
  );
  function show() {
    modal.querySelectorAll("[data-toggle]").forEach((box) => {
      trial.partners[box.dataset.toggle].active = box.checked;
    });
    tb.delay = Number($("#delay").value);
    $("#late").textContent = tb.delay + " min";
    const next = match(trial, tb);
    $("#preview").innerHTML =
      `<strong>${old.total} originally matched, ${next.total} now</strong><br>${next.stops.map((x) => x.name + " (" + x.meals + ")").join(" + ") || "No feasible stops"}<br>${next.left} unassigned meals`;
  }
  $("#toggles").onchange = show;
  $("#delay").oninput = show;
  show();
  $('[data-act="apply"]').onclick = () => {
    state = trial;
    commit("Agents recalculated the plan");
  };
}
function commit(msg) {
  save();
  modal.close();
  render();
  toast(msg);
}
function review() {
  const p = plan(),
    b = current();
  if (!p.total) return;
  pop(
    "Review dispatch",
    `<p>${p.total} portions of <b>${esc(b.name)}</b> by ${time(b.limit)}. The last handoff is planned for ${time(p.end)}.</p>${itinerary(p, b)}<p class="note">This is a simulation. No driver or recipient will be contacted. The app cannot verify food safety.</p>
 <label class="toggle"><input type="checkbox" id="safe">The kitchen has cleared these unserved meals for donation and confirmed storage, allergens and handling time.</label>
 <label class="toggle"><input type="checkbox" id="ready">The recipients and driver have confirmed the plan.</label>
 <div class="actions">${button("close", "Cancel", "", "outline")}${button("confirm", "Approve plan", "Check", "primary", "disabled")}</div>`,
  );
  const check = () => {
    $('[data-act="confirm"]').disabled = !(
      $("#safe").checked && $("#ready").checked
    );
  };
  $("#safe").onchange = check;
  $("#ready").onchange = check;
}
function partners() {
  return (
    heading(
      "Partner kitchens",
      button("desk", "Rescue desk", "LayoutDashboard", "outline"),
    ) +
    `<p>Set remaining capacity for new deliveries. Pausing a kitchen triggers replanning for all open batches.</p><div class="listing">${state.partners.map((p, i) => `<div class="row"><span class="bot">${ic("Store", 22)}</span><div class="details"><strong>${p.name}</strong><small>${p.area}</small></div><div>${p.cap} spaces<small>Closes ${time(p.close)}</small></div>${button("cap", "Edit", "Pencil", "text", 'data-id="' + i + '"')}${button("toggle", p.active ? "Pause" : "Resume", p.active ? "CirclePause" : "CirclePlay", "outline", 'data-id="' + i + '"')}</div>`).join("")}</div>`
  );
}
function logbook() {
  const done = countDone(),
    pending = sum(state.log, (x) => x.total) - done;
  return (
    heading(
      "Rescue log",
      button(
        "export",
        "Export CSV",
        "ArrowDownToLine",
        "outline",
        state.log.length ? "" : "disabled",
      ),
    ) +
    `<div class="logstats">${done} delivered · ${pending} awaiting handoff</div>` +
    (state.log.length
      ? state.log
          .map(
            (r) =>
              `<article class="listing"><div class="row">${photo(r)}<div class="details"><strong>${esc(r.name)}</strong><small>${r.source} · ${r.total} meals · ${r.km.toFixed(1)} km</small></div><b>#DL-${String(r.id).padStart(3, "0")}</b></div>${r.stops.map((x, i) => `<div class="row"><span class="bot">${i + 1}</span><div class="details">${x.name}<small>${x.meals} meals · ETA ${time(x.end)}</small></div>${x.done ? '<span class="match">Received</span>' : button("handoff", "Confirm receipt", "PackageCheck", "outline", 'data-id="' + r.id + '" data-index="' + i + '" ' + (i && !r.stops[i - 1].done ? "disabled" : ""))}</div>`).join("")}</article>`,
          )
          .join("")
      : `<div class="empty listing">${ic("Truck", 36)}<h2>No dispatches yet</h2><p>Review a route to reserve capacity and start tracking handoffs.</p><a class="primary" href="#desk">Open rescue desk</a></div>`)
  );
}
function csv() {
  const rows = state.log.flatMap((r) =>
    r.stops.map((x) => [
      r.id,
      r.name,
      r.source,
      x.name,
      x.meals,
      time(x.end),
      x.done ? "Received" : "Planned",
    ]),
  );
  rows.unshift([
    "Demo ID",
    "Meal",
    "Pickup",
    "Destination",
    "Portions",
    "ETA",
    "Status",
  ]);
  const body = rows
    .map((row) =>
      row
        .map(
          (cell) =>
            '"' +
            String(cell)
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
  a.download = "dabbaloop-simulation.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function go(hash) {
  modal.close();
  location.hash = hash;
  render();
  window.scrollTo(0, 0);
}
document.addEventListener("change", (e) => {
  if (e.target.id === "sort") {
    sorted = e.target.value;
    render();
  }
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const id = Number(el.dataset.id),
    act = el.dataset.act,
    p = state.partners[id];
  switch (act) {
    case "close":
      modal.close();
      break;
    case "select":
      selected = id;
      render();
      if (innerWidth < 880)
        $("#dispatch").scrollIntoView({ behavior: "smooth" });
      break;
    case "desk":
      go("desk");
      break;
    case "add":
      form(false);
      break;
    case "edit":
      form(true);
      break;
    case "delete":
      pop(
        "Remove batch?",
        `<p>${esc(current().name)} will leave the queue.</p><div class="actions">${button("close", "Cancel", "", "outline")}${button("remove", "Remove batch", "", "primary")}</div>`,
      );
      break;
    case "remove":
      state.batches.splice(state.batches.indexOf(current()), 1);
      commit("Batch removed");
      break;
    case "review":
      review();
      break;
    case "trace":
      trace();
      break;
    case "what":
      scenario();
      break;
    case "confirm":
      if ($("#safe")?.checked && $("#ready")?.checked) {
        approve(state, current().id, true);
        save();
        go("log");
        toast("Capacity reserved. Confirm each handoff below.");
      }
      break;
    case "handoff": {
      const idx = +el.dataset.index,
        s = state.log.find((x) => x.id === id).stops[idx];
      pop(
        "Confirm receipt",
        `<p>Record that ${s.name} received all ${s.meals} meals in this simulation?</p><div class="actions">${button("close", "Cancel", "", "outline")}${button("received", "Mark received", "Check", "primary")}</div>`,
      );
      $('[data-act="received"]').onclick = () => {
        receive(state, id, idx);
        commit("Handoff recorded");
      };
      break;
    }
    case "toggle":
      p.active = !p.active;
      commit(p.name + (p.active ? " resumed" : " paused"));
      break;
    case "cap":
      pop(
        p.name,
        `<form id="capacity"><label>Remaining meal capacity<input name="cap" type="number" required min="0" max="500" value="${p.cap}"></label><label>Minutes until closing<input type="number" name="cutoff" required min="0" max="180" value="${p.close}"></label><button class="primary">Save capacity</button></form>`,
      );
      $("#capacity").onsubmit = (e) => {
        e.preventDefault();
        p.cap = +e.target.elements.cap.value;
        p.close = +e.target.elements.cutoff.value;
        commit("Capacity updated");
      };
      break;
    case "export":
      csv();
      break;
    case "reset":
      pop(
        "Restart the simulation?",
        `<p>This clears local dispatches and restores the sample meals and partner capacities.</p><div class="actions">${button("close", "Keep working", "", "outline")}${button("restart", "Reset demo", "RotateCcw", "primary")}</div>`,
      );
      break;
    case "restart":
      state = initial();
      selected = 0;
      sorted = "time";
      save();
      go("desk");
      toast("Demo reset");
      break;
    case "profile":
      pop(
        "Sachin Kumar",
        "<p>Demo coordinator in Pune, India. This simulation stores changes on this device only.</p>" +
          button("reset", "Reset demo", "RotateCcw", "outline"),
      );
      break;
    case "help":
      pop(
        "Try the lunch rescue demo",
        `<p>The simulation starts at 1:30 PM in Pune. Deadlines use a fixed clock so you can compare scenarios at your own pace.</p><h3>1. Select a batch</h3><p>Inspect the demand forecast and matched partners under How it works.</p><h3>2. Test a cancellation</h3><p>Choose What if? and uncheck Sahyog House. Watch how the proposed split changes.</p><h3>3. Record handoffs</h3><p>Review the dispatch, simulate both checks and confirm each receipt in the log. Only confirmed meals count as delivered.</p><small>All organisations and meal counts are fictional. This app is not a navigation or food safety tool.</small><div class="actions">${button("desk", "Open rescue desk", "LayoutDashboard", "primary")}</div>`,
      );
      break;
  }
});
window.addEventListener("hashchange", () => {
  modal.close();
  render();
});
render();
