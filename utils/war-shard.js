const endpoints = {
 Able: 'https://war-service-live.foxholeservices.com/api/worldconquest/war',
 Baker: 'https://war-service-live-2.foxholeservices.com/api/worldconquest/war',
 Charlie: 'https://war-service-live-3.foxholeservices.com/api/worldconquest/war',
};
function configured(guildId) {
 const value = require('./config').getConfig(guildId, 'WARFLOW_SHARD') || 'Able';
 const shard = Object.keys(endpoints).find(name => name.toLowerCase() === String(value).toLowerCase());
 if (!shard) throw new Error('Invalid WARFLOW_SHARD; choose Able, Baker or Charlie.');
 return shard;
}
module.exports = { endpoints, configured };
