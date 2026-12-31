"""Run the restored DocFX tool with a fixed YamlDotNet, leaving NuGet's cache intact."""

from base64 import b64encode
from hashlib import sha256, sha512
from io import BytesIO
import json
from pathlib import Path
from shutil import copytree, ignore_patterns
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

# Remove the overlay when DocFX ships the fix for GHSA-r5w3-c3gf-w53h.
VERSION = '18.1.2'
SHA256 = '96eaebf79675b8a13e6c4add85e1fa1e327adae950aceedcc008fd46d70d33cf'


def prepare(source, destination):
    deps = json.loads((source / 'docfx.deps.json').read_text(encoding='utf-8-sig'))
    if 'YamlDotNet/18.1.0' not in deps['libraries']:
        raise SystemExit('DocFX dependencies changed. Check YamlDotNet and retire or update the overlay.')
    url = f'https://api.nuget.org/v3-flatcontainer/yamldotnet/{VERSION}/yamldotnet.{VERSION}.nupkg'
    with urlopen(url) as response:
        package = response.read()
    if sha256(package).hexdigest() != SHA256:
        raise SystemExit('Unexpected YamlDotNet package digest')
    # DocFX finds templates three levels above the tool's application directory.
    copytree(source.parents[2] / 'templates', destination.parents[2] / 'templates')
    copytree(source, destination, ignore=ignore_patterns('YamlDotNet.dll'))
    with ZipFile(BytesIO(package)) as archive:
        (destination / 'YamlDotNet.dll').write_bytes(archive.read('lib/net10.0/YamlDotNet.dll'))

    # Keep host resolution and the audit inventory aligned with the staged DLL.
    libraries = deps['libraries']
    yaml = libraries.pop('YamlDotNet/18.1.0')
    yaml.update(sha512='sha512-' + b64encode(sha512(package).digest()).decode(),
                path=f'yamldotnet/{VERSION}', hashPath=f'yamldotnet.{VERSION}.nupkg.sha512')
    libraries[f'YamlDotNet/{VERSION}'] = yaml
    target = deps['targets'][deps['runtimeTarget']['name']]
    entry = target.pop('YamlDotNet/18.1.0')
    entry['runtime']['lib/net10.0/YamlDotNet.dll']['fileVersion'] = VERSION + '.0'
    target[f'YamlDotNet/{VERSION}'] = entry
    for item in target.values():
        if 'YamlDotNet' in item.get('dependencies', {}):
            item['dependencies']['YamlDotNet'] = VERSION
    (destination / 'docfx.deps.json').write_text(json.dumps(deps))


if __name__ == '__main__':
    manifest = json.loads(Path('.config/dotnet-tools.json').read_text())
    version = manifest['tools']['docfx']['version']
    cache = subprocess.check_output(['dotnet', 'nuget', 'locals', 'global-packages', '--list'], text=True)
    source = Path(cache.strip().split(': ', 1)[1]) / 'docfx' / version / 'tools/net11.0/any'
    with TemporaryDirectory() as directory:
        tool = Path(directory) / 'tools/net11.0/any'
        prepare(source, tool)
        sys.exit(subprocess.call(['dotnet', tool / 'docfx.dll', *sys.argv[1:]]))
