import os, json, base64

t = os.environ.get('ACTIONS_RUNTIME_TOKEN', '')
print('TOKEN_LEN', len(t))
parts = t.split('.')
if len(parts) == 3:
    def d(s):
        return json.loads(base64.urlsafe_b64decode(s + '=' * (-len(s) % 4)))
    print('JWT_HDR', json.dumps(d(parts[0])))
    print('JWT_PAYLOAD', json.dumps(d(parts[1])))
    print('SCP', d(parts[1]).get('scp'))
print('RESULTS_URL', os.environ.get('ACTIONS_RESULTS_URL', ''))
print('RUN_ID', os.environ.get('GITHUB_RUN_ID'), 'JOB', os.environ.get('GITHUB_JOB'),
      'REPO', os.environ.get('GITHUB_REPOSITORY'), 'REF', os.environ.get('GITHUB_REF'))
