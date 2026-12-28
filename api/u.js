/* The Unsubscribe link in sequence emails. Opening it only asks: mail scanners open links by themselves, so the button (or the
   mail app's own Unsubscribe, which posts here) is what counts. */
const { tell, one, quiet, ID } = require("./_box.js");

function page(title, body) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + title + " | AOTC</title><style>" +
    "body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f5f7;color:#0b0c0f;font:17px/1.55 Arial,Helvetica,sans-serif}main{max-width:460px;margin:24px;padding:34px 32px;background:#fff;border-top:4px solid #e00518}" +
    "h1{font-size:26px;line-height:1.2;margin:0 0 10px}p{margin:0 0 18px;color:#484d57}button{font:bold 17px Arial,Helvetica,sans-serif;color:#fff;background:#b00012;border:0;border-radius:4px;padding:14px 24px;cursor:pointer}a{color:#b00012}</style></head><body><main>" + body + "</main></body></html>";
}
module.exports = async function (req, res) {
  const m = one(req.query.m), ok = ID.test(m);
  quiet(res);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const mail = 'email <a href="mailto:info@adsofthecentury.net">info@adsofthecentury.net</a>';
  if (!ok) { res.statusCode = 404; res.end(page("Unsubscribe", "<h1>That link is incomplete</h1><p>To stop our emails, " + mail + " and we&rsquo;ll take you off the list.</p>")); return; }
  if (req.method === "POST") {
    const j = await tell({ action: "unsub", m: m }, 9000);
    res.statusCode = j && j.ok ? 200 : 502;
    res.end(j && j.ok ? page("Unsubscribed", "<h1>You&rsquo;re unsubscribed</h1><p>AOTC won&rsquo;t send you any more of these emails.</p>")
      : page("Unsubscribe", "<h1>That didn&rsquo;t go through</h1><p>Please try again in a minute, or " + mail + " and we&rsquo;ll take you off the list.</p>"));
    return;
  }
  res.statusCode = 200;
  res.end(page("Unsubscribe", '<h1>Stop emails from AOTC?</h1><p>Press the button and we won&rsquo;t email you again.</p><form method="post" action="/api/u?m=' + m + '"><button type="submit">Unsubscribe</button></form>'));
};
