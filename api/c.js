/* A link in a tracked email: notes the click, then goes to that page of this site. It can never lead to another site. */
const { tell, one, quiet } = require("./_box.js");

module.exports = async function (req, res) {
  let to = "/";
  try {
    const u = new URL(one(req.query.p) || "/", "https://adsofthecentury.net/");
    if (u.origin === "https://adsofthecentury.net" && !u.pathname.startsWith("//") && !/^\/api\//.test(u.pathname)) to = u.pathname + u.search + u.hash;
  } catch (e) {}
  if (req.method === "GET") await tell({ action: "click", m: one(req.query.m), p: to, ua: one(req.headers["user-agent"]).slice(0, 200) }, 1500);
  quiet(res);
  res.setHeader("Location", to);
  res.statusCode = 302;
  res.end();
};
