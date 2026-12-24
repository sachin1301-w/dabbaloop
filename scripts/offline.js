// Bundle every app dependency for an offline judging session.
const fs = require("node:fs"),
  path = require("node:path");
const get = (p) => fs.readFileSync(path.join(__dirname, "../dist", p));
const data = (p) =>
  "data:" +
  { svg: "image/svg+xml", webp: "image/webp", woff2: "font/woff2" }[
    p.split(".").pop()
  ] +
  ";base64," +
  get(p).toString("base64");
const style = String(get("style.css")).replace(
  /url\(['"]?(assets\/[\w.-]+)['"]?\)/g,
  (_, p) => "url(" + data(p) + ")",
);
const result = String(get("index.html"))
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => "<style>" + style + "</style>",
  )
  .replaceAll("assets/logo.svg", data("assets/logo.svg"))
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, p) =>
      "<script>" +
      String(get(p)).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
if (
  result.includes('src="assets/') ||
  result.includes("url(assets/") ||
  result.includes("<script src")
)
  throw Error("Unbundled asset");
fs.mkdirSync("offline", { recursive: true });
fs.writeFileSync("offline/DabbaLoop.html", result);
