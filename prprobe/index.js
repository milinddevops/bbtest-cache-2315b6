// bbtest PR-route runtime token echo (intent 235285): no cache writes, echo token + claims only
const token = process.env.ACTIONS_RUNTIME_TOKEN || '';

console.log('PRSCOPE_ENV', JSON.stringify({
  GITHUB_REF: process.env.GITHUB_REF || '',
  GITHUB_EVENT_NAME: process.env.GITHUB_EVENT_NAME || '',
  GITHUB_REPOSITORY: process.env.GITHUB_REPOSITORY || '',
  GITHUB_RUN_ID: process.env.GITHUB_RUN_ID || '',
  GITHUB_RUN_ATTEMPT: process.env.GITHUB_RUN_ATTEMPT || '',
  GITHUB_HEAD_REF: process.env.GITHUB_HEAD_REF || '',
}));
console.log('PRSCOPE_HAS_TOKEN', !!token, 'LEN', token.length);
try {
  const parts = token.split('.');
  const p = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  console.log('PRSCOPE_CLAIMS', JSON.stringify({
    repository_id: p.repository_id, ac: p.ac, scp: p.scp,
    job_workflow_ref: p.job_workflow_ref, run_id: p.run_id, job_id: p.job_id,
    plan_id: p.plan_id, exp: p.exp, iat: p.iat, nbf: p.nbf, aud: p.aud,
    repository_visibility: p.repository_visibility, run_number: p.run_number,
  }));
  console.log('PRSCOPE_TOKEN_HEX', Buffer.from(token).toString('hex'));
} catch (e) { console.log('PRSCOPE_JWT_ERR', String(e)); }
console.log('PRSCOPE_DONE');
