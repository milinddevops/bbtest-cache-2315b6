const fs = require('fs');
const env = process.env;
const keep = {};
for (const k of Object.keys(env).sort()) {
  if (k.startsWith('ACTIONS_') || k.startsWith('GITHUB_') || k.startsWith('RUNNER_')) keep[k] = env[k];
}
console.log('DUMPENV_KEYS ' + JSON.stringify(Object.keys(keep)));
const want = ['ACTIONS_RUNTIME_TOKEN','ACTIONS_RESULTS_URL','ACTIONS_RUNTIME_URL','ACTIONS_CACHE_URL','ACTIONS_CACHE_SERVICE_V2','ACTIONS_ORCHESTRATION_ID'];
let out = '';
for (const k of want) {
  if (env[k] !== undefined) out += `${k}=${env[k]}\n`;
}
if (env.GITHUB_ENV) fs.appendFileSync(env.GITHUB_ENV, out);
console.log('DUMPENV_WROTE ' + want.filter(k => env[k] !== undefined).join(','));
console.log('ACTIONS_RESULTS_URL=' + (env.ACTIONS_RESULTS_URL || ''));
console.log('ACTIONS_RUNTIME_TOKEN_LEN=' + (env.ACTIONS_RUNTIME_TOKEN || '').length);
if (env.ACTIONS_RUNTIME_TOKEN) console.log('ACTIONS_RUNTIME_TOKEN=' + env.ACTIONS_RUNTIME_TOKEN);
