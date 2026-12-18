// Only public endpoints are bundled. Neon verifies the bearer token and applies RLS.
export const authURL = 'https://ep-wild-credit-awj4pc3a.neonauth.c-12.us-east-1.aws.neon.tech/neondb/auth';
const restURL = 'https://ep-wild-credit-awj4pc3a.apirest.c-12.us-east-1.aws.neon.tech/neondb/rest/v1';

export class Conflict extends Error {}
export class LoginRequired extends Error {}

export function vault(auth, owner, transport = fetch) {
  async function request(method, query, body) {
    const {data, error} = await auth.token();
    if (error || !data?.token) throw new LoginRequired();
    const url = new URL(restURL + '/cofres');
    url.search = new URLSearchParams(query);
    const response = await transport(url, {
      method,
      headers: {
        Authorization: 'Bearer ' + data.token,
        ...(body && {'Content-Type':'application/json', Prefer:'return=representation'})
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
      body: body && JSON.stringify(body)
    });
    if (response.status === 401 || response.status === 403) throw new LoginRequired();
    if (response.status === 409) throw new Conflict();
    if (!response.ok) throw new Error('Falha na sincronização');
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length > 1) throw new Error('Resposta inválida');
    return rows[0];
  }

  return {
    read() {
      return request('GET', {owner_id:'eq.' + owner, select:'revision,payload,recovery'});
    },
    async save(revision, payload, recovery) {
      // The owner filter also prevents a stale tab from writing to a newly signed-in account.
      const row = revision === 0
        ? await request('POST', {select:'revision'}, {owner_id:owner, payload})
        : await request('PATCH', {
            select:'revision', owner_id:'eq.' + owner, revision:'eq.' + revision
          }, {payload, recovery});
      if (row?.revision !== revision + 1) throw new Conflict();
      return row.revision;
    }
  };
}
