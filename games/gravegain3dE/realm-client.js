export function createRealmClient() {
  const key = 'moonrock-realm-session';
  let token;
  try { token = sessionStorage.getItem(key); } catch { /* Storage is optional. */ }
  let id;
  let previous = 0;
  let busy = false;
  let pending = {};

  async function request(path, input) {
    const response = await fetch('/moonrock/' + path, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(input)
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 401) token = undefined;
      throw new Error(result.error);
    }
    return result;
  }

  return {
    get id() { return id; },
    async join(race) {
      const joined = await request('join', { race });
      token = joined.token ?? token;
      try { sessionStorage.setItem(key, token); } catch { /* Storage is optional. */ }
      id = joined.id;
      pending = {};
      return joined.world;
    },
    tick(input, update, onError) {
      for (const action of ['attack', 'special', 'interact', 'bank', 'withdraw', 'craft', 'dodge']) {
        if (input[action]) pending[action] = true;
      }
      if (input.bank || input.withdraw) pending.bankItem = input.bankItem;
      if (busy || performance.now() - previous < 60) return;
      busy = true;
      previous = performance.now();
      const sent = { ...input, ...pending };
      pending = {};
      request('input', sent).then(update, onError).finally(() => { busy = false; });
    }
  };
}


