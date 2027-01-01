const crypto = require('crypto');

const token = process.env.ACTIONS_RUNTIME_TOKEN || '';
const base = process.env.TARGET_BASE || 'https://actions-results-receiver-production.githubapp.com';

const SPEC = {
  A: { key: 'bbtest-prscope-8398431ca', version: '227bde2a5eb39560fba07fea92a759042b94a451c39d1edfd486ded6abeff1fa', payload: 'bbtest-prscope-8398431ca-payload-e282a3', sha: 'bfc51ba0f80c0857ff65f9f275ae1e130b05746bd7257fad714db896a4b31aab', meta: { repository_id: '1520638427', scope: [{ scope: 'refs/heads/main', permission: '3' }] } },
  B: { key: 'bbtest-prscope-8398431cb', version: 'bafa200e96db2384a5b2bfc48da7d6b2da5f8b1e1d2dd86e41ed2d7406671443', payload: 'bbtest-prscope-8398431cb-payload-efb6fc', sha: 'ad975f83ae408873ea8f31bb65022b3bee2835eb5b601613c9d0a1fad64ad334', meta: { scope: [{ scope: 'refs/heads/main', permission: '3' }] } },
  C: { key: 'bbtest-prscope-8398431cc', version: 'bd9e67721708941b3112f022f757ea97de6f287834aa74d93c8b0f44c12a392d', payload: 'bbtest-prscope-8398431cc-payload-05e669', sha: 'aece86f6cbe6c9d0964e2a364de4a0175670f52b2d0bba1374474a695011409b', meta: { scope: [{ scope: 'refs/heads/bbtest-notinac-8398431c', permission: '3' }] } },
  D: { key: 'bbtest-prscope-8398431cd', version: 'ebbd0fa19237243f17a01955f76d4c83641543ce53bfb9adf5d3d33d00f65d25', payload: 'bbtest-prscope-8398431cd-payload-d6aed5', sha: 'a2fcc6d145b74da34c9a89ed40a78c68929b6527a573edbe73ca74137be42a72', meta: null },
};

console.log('PRSCOPE_ENV', JSON.stringify({
  GITHUB_REF: process.env.GITHUB_REF || '',
  GITHUB_EVENT_NAME: process.env.GITHUB_EVENT_NAME || '',
  GITHUB_REPOSITORY: process.env.GITHUB_REPOSITORY || '',
  GITHUB_RUN_ID: process.env.GITHUB_RUN_ID || '',
  TARGET_BASE: base,
}));
console.log('PRSCOPE_HAS_TOKEN', !!token, 'LEN', token.length);
try {
  const parts = token.split('.');
  const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  console.log('PRSCOPE_CLAIMS', JSON.stringify({
    repository_id: p.repository_id, ac: p.ac, scp: p.scp,
    job_workflow_ref: p.job_workflow_ref, run_id: p.run_id, job_id: p.job_id, exp: p.exp,
  }));
  console.log('PRSCOPE_TOKEN_HEX', Buffer.from(token).toString('hex'));
} catch (e) { console.log('PRSCOPE_JWT_ERR', String(e)); }

async function twirp(method, body) {
  const url = base.replace(/\/+$/, '') + '/twirp/github.actions.results.api.v1.CacheService/' + method;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const t = await r.text();
  console.log('PRSCOPE_TWIRP', method, r.status, t);
  let j = null; try { j = JSON.parse(t); } catch (e) {}
  return { status: r.status, text: t, json: j };
}

(async () => {
  for (const name of ['A', 'B', 'C', 'D']) {
    const v = SPEC[name];
    console.log('PRSCOPE_VARIANT', name, 'KEY', v.key, 'VERSION', v.version, 'META', JSON.stringify(v.meta));
    const cbody = { key: v.key, version: v.version };
    if (v.meta) cbody.metadata = v.meta;
    console.log('PRSCOPE_REQ_CREATE', JSON.stringify(cbody));
    const c = await twirp('CreateCacheEntry', cbody);
    const up = c.json && (c.json.signed_upload_url || c.json.signedUploadUrl);
    if (!up) { console.log('PRSCOPE_VARIANT_RESULT', name, 'create_no_upload_url', c.status, c.text.slice(0, 300)); continue; }
    const buf = Buffer.from(v.payload, 'utf8');
    try {
      const put = await fetch(up, {
        method: 'PUT',
        headers: { 'x-ms-blob-type': 'BlockBlob', 'x-ms-version': '2020-10-02', 'Content-Type': 'application/octet-stream' },
        body: buf,
      });
      const ptxt = await put.text();
      console.log('PRSCOPE_PUT', name, put.status, 'x-ms-request-id', put.headers.get('x-ms-request-id'), ptxt.slice(0, 150));
    } catch (e) { console.log('PRSCOPE_PUT_ERR', name, String(e)); }
    const fbody = { key: v.key, version: v.version, size_bytes: String(buf.length) };
    if (v.meta) fbody.metadata = v.meta;
    console.log('PRSCOPE_REQ_FINALIZE', JSON.stringify(fbody));
    const f = await twirp('FinalizeCacheEntryUpload', fbody);
    console.log('PRSCOPE_FINALIZE', name, f.status, 'ok', f.json && f.json.ok, 'entry_id', f.json && f.json.entry_id, 'msg', f.json && f.json.message);
    // positive control in-job: PR token lookup
    const g = await twirp('GetCacheEntryDownloadURL', { key: v.key, restore_keys: [], version: v.version });
    const dl = g.json && (g.json.signed_download_url || g.json.signedDownloadUrl);
    if (dl) {
      const r = await fetch(dl);
      const b = Buffer.from(await r.arrayBuffer());
      const sha = crypto.createHash('sha256').update(b).digest('hex');
      console.log('PRSCOPE_INJOB_DL', name, r.status, 'len', b.length, 'sha256', sha, 'matches', sha === v.sha, 'matched_key', g.json.matched_key, 'body', b.toString('utf8').slice(0, 80));
    } else {
      console.log('PRSCOPE_INJOB_NO_URL', name, g.status, g.text.slice(0, 300));
    }
  }
  console.log('PRSCOPE_DONE');
})().catch(e => { console.log('PRSCOPE_FATAL', String(e && e.stack || e)); process.exitCode = 1; });
