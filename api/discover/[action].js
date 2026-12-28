// Vercel runs this for /api/discover/<name>. It adds the webhook key on the server, so no visitor ever sees it.
module.exports = require('../_proxy.cjs').handler;
