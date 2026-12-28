/* The 1 x 1 picture in a tracked email. Its address holds that email's own random id; loading it means the email was opened. */
const { tell, one, quiet } = require("./_box.js");
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

module.exports = async function (req, res) {
  if (req.method === "GET") await tell({ action: "open", m: one(req.query.m), ua: one(req.headers["user-agent"]).slice(0, 200) }, 8000);
  quiet(res);
  res.setHeader("Content-Type", "image/gif");
  res.setHeader("Content-Length", GIF.length);
  res.statusCode = 200;
  res.end(req.method === "HEAD" ? undefined : GIF);
};
