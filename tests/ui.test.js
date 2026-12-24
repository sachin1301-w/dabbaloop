const test = require("node:test"),
  assert = require("node:assert/strict");
const { JSDOM } = require("jsdom"),
  fs = require("node:fs"),
  path = require("node:path");
function desk() {
  const read = (file) =>
    fs.readFileSync(path.join(__dirname, "../dist/", file), "utf8");
  const { window: w } = new JSDOM(read("index.html"), {
    runScripts: "outside-only",
    url: "https://dabbaloop.test",
  });
  w.structuredClone = structuredClone;
  w.scrollTo = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  for (const file of ["assets/icons.js", "streets.js", "agents.js", "app.js"])
    w.eval(read(file));
  const q = (s) => w.document.querySelector(s),
    click = (a) => q('[data-act="' + a + '"]').click();
  return { q, click, w };
}
test("replan in preview, approve, confirm, reset", () => {
  const { q, click, w } = desk();
  try {
    assert.equal(q(".hero strong").textContent, "226");
    assert.match(q(".match").textContent, /80 of 80/);
    click("what");
    q('[data-toggle="1"]').click();
    assert.match(q("#preview").textContent, /68 now/);
    click("close");
    assert.match(q(".match").textContent, /80 of 80/);
    click("what");
    q('[data-toggle="1"]').click();
    click("apply");
    assert.match(q(".match").textContent, /68 of 80/);
    click("review");
    assert.ok(q('[data-act="confirm"]').disabled);
    q("#safe").click();
    q("#ready").click();
    click("confirm");
    assert.match(q(".logstats").textContent, /68 awaiting/);
    click("handoff");
    click("received");
    assert.match(q(".logstats").textContent, /48 delivered/);
    click("handoff");
    click("received");
    assert.match(q(".logstats").textContent, /68 delivered/);
    click("reset");
    click("restart");
    assert.match(q(".match").textContent, /80 of 80/);
  } finally {
    w.close();
  }
});
test("add, edit, inspect, delete and partner controls", () => {
  const { q, click, w } = desk();
  try {
    click("add");
    q("[name=name]").value = "<b>test</b>";
    q("#batchForm").requestSubmit();
    assert.equal(q(".dish strong").textContent, "<b>test</b>");
    assert.equal(q(".dish b"), null);
    click("edit");
    q("[name=hold]").value = 10;
    q("#batchForm").requestSubmit();
    assert.match(q(".match").textContent, /40 of 40/);
    click("trace");
    assert.ok(q("details"));
    click("close");
    click("edit");
    click("delete");
    click("remove");
    assert.equal(q(".hero strong").textContent, "226");
    w.location.hash = "partners";
    w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    click("cap");
    q("[name=cap]").value = 7;
    q("#capacity").requestSubmit();
    assert.match(q(".listing").textContent, /7 spaces/);
    click("toggle");
    assert.match(q(".listing").textContent, /Resume/);
  } finally {
    w.close();
  }
});
