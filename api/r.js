/* The 0 to 10 rating in an email to a client. The number pressed in the email is already picked on this page; the button sends it,
   because mail scanners open links by themselves. */
const { tell, one, field, page, html, CALL, ID } = require("./_box.js");

module.exports = async function (req, res) {
  const m = one(req.query.m), T = "Your rating", num = (v) => (/^(10|\d)$/.test(v) ? v : "");
  if (!ID.test(m)) return html(res, 404, page(T, "<h1>That link is incomplete</h1><p>To tell us how we did, " + CALL + ".</p>"));
  const form = (s, bad) => page(T, "<h1>How likely are you to recommend AOTC?</h1><p>" + (bad ? "Pick a number first. " : "") + '0 is not at all likely, 10 is extremely likely.</p><form method="post" action="/api/r?m=' + m + '"><fieldset class="n" aria-label="Your rating">' + Array.from({ length: 11 }, (x, i) => '<label><input type="radio" name="s" value="' + i + '"' + (s === String(i) ? " checked" : "") + "><span>" + i + "</span></label>").join("") + '</fieldset><p></p><label>Why that number?<textarea name="note" rows="4" maxlength="2000"></textarea></label><button type="submit">Send</button></form>');
  if (req.method !== "POST") return html(res, 200, form(num(one(req.query.s)), false));
  const s = num(field(req, "s")); if (!s) return html(res, 400, form("", true));
  const j = await tell({ action: "rate", m: m, s: s, note: field(req, "note") }, 9000);
  if (j && j.ok) return html(res, 200, page(T, "<h1>Thank you</h1><p>" + (+s <= 6 ? "We&rsquo;re sorry it wasn&rsquo;t better. Your AOTC rep has been told and will contact you." : "Your AOTC rep will see it right away.") + "</p>"));
  html(res, 502, page(T, "<h1>That didn&rsquo;t go through</h1><p>Please try again in a minute, or " + CALL + ".</p>"));
};
