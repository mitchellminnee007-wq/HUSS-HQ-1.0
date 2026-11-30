const { createQueue } = require('./rollover-queue');

function createReconciler({ enqueue = createQueue({ gapMs: 1000 }) } = {}) {
  return async function reconcile(thread, userIds, shouldHaveAccess, stillWanted = () => true) {
    const ids = [...new Set(userIds)];
    const result = { checked: ids.length, alreadyCorrect: 0, added: 0, removed: 0, failed: 0, satisfied: [] };
    if (!ids.length) return result;
    // Never infer absence from the partial gateway cache. Complete every page
    // before making any membership changes, or fail without writing.
    const present = new Set();
    let after;
    while (true) {
      const page = await thread.members.fetch({ withMember: true, limit: 100, ...(after ? { after } : {}) });
      for (const id of page.keys()) present.add(id);
      if (page.size < 100) break;
      const next = [...page.keys()].reduce((max, id) => BigInt(id) > BigInt(max) ? id : max, '0');
      if (after && BigInt(next) <= BigInt(after)) throw new Error('Thread membership pagination did not advance');
      after = next;
    }
    for (const id of ids) {
      if (!stillWanted(id)) continue;
      if (present.has(id) === shouldHaveAccess) {
        result.alreadyCorrect++;
        result.satisfied.push(id);
        continue;
      }
      try {
        await enqueue(async () => {
          // A user may withdraw while background work is waiting.
          if (!stillWanted(id)) return;
          if (thread.locked) await thread.setLocked(false, 'Updating qualification thread membership');
          if (thread.archived) await thread.setArchived(false, 'Updating qualification thread membership');
          if (shouldHaveAccess) {
            await thread.members.add(id);
            present.add(id);
            result.added++;
          } else {
            await thread.members.remove(id);
            present.delete(id);
            result.removed++;
          }
          result.satisfied.push(id);
        });
      } catch {
        result.failed++;
      }
    }
    return result;
  };
}

module.exports = { reconcile: createReconciler(), createReconciler };
