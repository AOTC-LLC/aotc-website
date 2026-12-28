/* The Unsubscribe link in sequence emails. Opening it only asks: mail scanners open links by themselves, so the button (or the
   mail app's own Unsubscribe, which posts here) is what counts. */
const { tell, one, page, html, ID } = require("./_box.js");

module.exports = async function (req, res) {
  const m = one(req.query.m), mail = 'email <a href="mailto:info@adsofthecentury.net">info@adsofthecentury.net</a>';
  if (!ID.test(m)) return html(res, 404, page("Unsubscribe", "<h1>That link is incomplete</h1><p>To stop our emails, " + mail + " and we&rsquo;ll take you off the list.</p>"));
  if (req.method === "POST") {
    const j = await tell({ action: "unsub", m: m }, 9000);
    return j && j.ok ? html(res, 200, page("Unsubscribed", "<h1>You&rsquo;re unsubscribed</h1><p>AOTC won&rsquo;t send you any more of these emails.</p>"))
      : html(res, 502, page("Unsubscribe", "<h1>That didn&rsquo;t go through</h1><p>Please try again in a minute, or " + mail + " and we&rsquo;ll take you off the list.</p>"));
  }
  html(res, 200, page("Unsubscribe", '<h1>Stop emails from AOTC?</h1><p>Press the button and we won&rsquo;t email you again.</p><form method="post" action="/api/u?m=' + m + '"><button type="submit">Unsubscribe</button></form>'));
};
