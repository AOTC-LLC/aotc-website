/* The "I'm ready to go ahead" button in a quote email. Opening it only asks; the button on the page tells the rep. It is not a
   contract and takes no payment, and the page says so. */
const { tell, one, esc, field, page, html, CALL, ID } = require("./_box.js");

module.exports = async function (req, res) {
  const m = one(req.query.m), T = "Go ahead";
  if (!ID.test(m)) return html(res, 404, page(T, "<h1>That link is incomplete</h1><p>To go ahead with your quote, " + CALL + ".</p>"));
  const form = (e, n, w) => page(T, "<h1>" + (e ? "Add your name" : "Ready to go ahead?") + "</h1><p>" + (e || "Tell us and your AOTC rep will contact you to confirm the dates, route, availability and price in writing. This isn&rsquo;t a contract, and there&rsquo;s nothing to pay here.") + '</p><form method="post" action="/api/y?m=' + m + '"><label>Your name<input type="text" name="name" autocomplete="name" required maxlength="120" value="' + esc(n) + '"></label><label>Anything we should know?<textarea name="note" rows="3" maxlength="1500">' + esc(w) + '</textarea></label><button type="submit">Yes, I&rsquo;m ready</button></form>');
  if (req.method !== "POST") return html(res, 200, form("", "", ""));
  const name = field(req, "name"), note = field(req, "note");
  if (!name) return html(res, 400, form("We need it so your rep knows who said yes.", "", note));
  const j = await tell({ action: "yes", m: m, name: name, note: note }, 9000);
  if (j && j.ok) return html(res, 200, page(T, "<h1>Thank you, " + esc(name.split(/\s+/)[0]) + "</h1><p>Your AOTC rep has been told and will contact you to confirm everything in writing.</p><p>Want to talk now? " + CALL.replace("call", "Call") + ".</p>"));
  html(res, 502, page(T, "<h1>That didn&rsquo;t go through</h1><p>Please " + CALL + " or reply to the email, and we&rsquo;ll take it from there.</p>"));
};
