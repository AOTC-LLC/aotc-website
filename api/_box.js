/* Where the trackers in AOTC's sales emails report to: the "AOTC Sales CRM" Google script (the same address as AOTC_BOX_URL in
   assets/crm-config.js). Empty until that script is deployed: the pages below then still answer, and count nothing. */
const BOX = "";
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
module.exports = { tell, one, quiet, ID };
