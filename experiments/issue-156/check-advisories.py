"""Check action and bundled DocFX package coordinates via GitHub advisories."""

from itertools import batched
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlencode


def audit(ecosystem, packages):
    for group in batched(sorted(packages), 10):
        query = urlencode({'ecosystem': ecosystem, 'affects': ','.join(group)})
        response = subprocess.check_output(
            ['gh', 'api', f'advisories?{query}', '--paginate', '--slurp'],
            text=True,
        )
        ids = [item['ghsa_id'] for page in json.loads(response) for item in page]
        print(json.dumps({'packages': group, 'advisories': ids}), flush=True)


actions = set()
for path in Path('.github').rglob('*.yml'):
    for repo, tag in re.findall(r'uses: ([^/\s]+/[^/@\s]+)(?:/\w+)?@[0-9a-f]{40} # v([\d.]+)', path.read_text()):
        actions.add(f'{repo}@{tag}')
audit('actions', actions)
packages = set()
for path in Path(sys.argv[1]).rglob('*.deps.json'):
    for name, metadata in json.loads(path.read_text())['libraries'].items():
        if metadata['type'] == 'package':
            packages.add(name.replace('/', '@'))
if not packages:
    sys.exit('Pass a directory containing DocFX .deps.json files')
audit('nuget', packages)
