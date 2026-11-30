// Only background roster changes use this queue; interactions remain independent.
// Keep a gap even after failures and Discord-managed rate-limit waits.
function createQueue({ gapMs = 500, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
  let tail = Promise.resolve();
  return function enqueue(action) {
    const result = tail.then(action);
    tail = result.catch(() => {}).then(() => sleep(gapMs));
    return result;
  };
}

module.exports = { enqueue: createQueue(), createQueue };
