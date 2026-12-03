'use strict';

module.exports.init = function initializePortal(client) {
  if (process.env.HUSS_PORTAL_ENABLED !== '1') return;
  const { start } = require('../website-portal/vps/server');
  start(client);
};
