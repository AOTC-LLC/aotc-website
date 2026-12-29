/* Where the trackers in AOTC's sales emails report to: the "AOTC Sales CRM" Google script (the same address as AOTC_BOX_URL in
   assets/crm-config.js). Empty until that script is deployed: the pages below then still answer, and count nothing. */
const BOX = "https://script.google.com/macros/s/AKfycbxJRcnDHpxZQ02gRyGumY9NjoxthfE4dc7FGp6qZVd_d_HGueEzOpAigUPGyVWdmQpM/exec";
const ID = /^[a-f0-9]{24}$/;

/* passes the news on and waits at most `ms` for it: an email never hangs on it */
async function tell(body, ms) {
  if (!BOX || !ID.test(body.m || "")) return null;
  const work = fetch(BOX, { method: "POST", redirect: "follow", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })
    .then((r) => r.json()).catch(() => null);
  return Promise.race([work, new Promise((ok) => setTimeout(() => ok(null), ms))]);
}
function one(v) { return String(Array.isArray(v) ? v[0] : v == null ? "" : v); }
function quiet(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
}
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"); }
/* what a form on one of these pages sent back; never more than a few thousand letters of it */
function field(req, k) { let b = req.body; if (Buffer.isBuffer(b)) b = b.toString("utf8"); if (typeof b === "string") b = Object.fromEntries(new URLSearchParams(b.slice(0, 20000))); return one(b && b[k]).trim().slice(0, 2000); }
/* the plain page behind the buttons in our emails (api/u.js, api/y.js, api/r.js) */
function page(title, body) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + title + " | AOTC</title><style>" +
    "body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f5f7;color:#0b0c0f;font:17px/1.55 Arial,Helvetica,sans-serif}main{max-width:460px;margin:24px;padding:34px 32px;background:#fff;border-top:4px solid #e00518}" +
    "h1{font-size:26px;line-height:1.2;margin:0 0 10px}p{margin:0 0 18px;color:#484d57}button{font:bold 17px Arial,Helvetica,sans-serif;color:#fff;background:#b00012;border:0;border-radius:4px;padding:14px 24px;cursor:pointer}a{color:#b00012}" +
    "label{display:block;font-weight:bold;margin:0 0 16px}input[type=text],textarea{display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:12px;border:1px solid #aeb4be;border-radius:4px;font:17px Arial,Helvetica,sans-serif}" +
    ".n{display:flex;flex-wrap:wrap;gap:6px;border:0;margin:0 0 8px;padding:0}.n label{margin:0;position:relative}.n input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.n span{display:grid;place-items:center;width:42px;height:42px;border:1px solid #aeb4be;border-radius:4px}.n input:checked+span{background:#0b0c0f;color:#fff}.n input:focus-visible+span{outline:3px solid #b00012;outline-offset:2px}" +
    "</style></head><body><main>" + body + "</main></body></html>";
}
function html(res, code, body) { quiet(res); res.setHeader("Content-Type", "text/html; charset=utf-8"); res.statusCode = code; res.end(body); }
const CALL = 'call or text <a href="tel:+17737081400">(773) 708-1400</a>';
module.exports = { tell, one, quiet, esc, field, page, html, CALL, ID };
