"""Compare resolved package graphs with stable registry releases.

Run from the repository root with the pre-refresh Git ref as the argument.
Redirect standard output to a Markdown file to preserve the snapshot.
"""

from argparse import ArgumentParser
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote
from urllib.request import urlopen


def files_at(ref):
    if ref:
        return subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', ref], text=True).splitlines()
    return subprocess.check_output(['git', 'ls-files'], text=True).splitlines()


def load(path, ref):
    if ref:
        return subprocess.check_output(['git', 'show', f'{ref}:{path}'], text=True)
    return Path(path).read_text(encoding='utf-8')


def bun_graph(ref):
    lock = load('bun.lock', ref)
    packages = json.loads(re.sub(r',\s*([}\]])', r'\1', lock))['packages']
    versions, parents = defaultdict(set), defaultdict(set)
    for locator, _, metadata, *_ in packages.values():
        name, version = locator.rsplit('@', 1)
        versions[name].add(version)
        for field in ('dependencies', 'optionalDependencies', 'peerDependencies'):
            for dependency, constraint in metadata.get(field, {}).items():
                parents[dependency].add(f'`{name}` `{constraint}`')
    return versions, parents


def nuget_graph(ref):
    versions, parents = defaultdict(set), defaultdict(set)
    for path in files_at(ref):
        if not path.endswith('/packages.lock.json') or path.startswith('dev/'):
            continue
        for packages in json.loads(load(path, ref))['dependencies'].values():
            for name, metadata in packages.items():
                if metadata['type'] == 'Project':
                    continue
                versions[name].add(metadata['resolved'])
                for dependency, constraint in metadata.get('dependencies', {}).items():
                    parents[dependency].add(f'`{name}` `{constraint}`')
    for name, metadata in json.loads(load('.config/dotnet-tools.json', ref))['tools'].items():
        versions[name].add(metadata['version'])
    return versions, parents


def python_graph(ref=None):
    versions = defaultdict(set)
    for name, version in re.findall(r'^([\w.-]+)==([^\s]+)', load('requirements-dev.txt', ref), re.M):
        versions[name].add(version)
    return versions, {}


def docfx_bundle(directory):
    versions = defaultdict(set)
    for path in directory.rglob('*.deps.json'):
        for locator, metadata in json.loads(path.read_text(encoding='utf-8'))['libraries'].items():
            if metadata['type'] == 'package':
                name, version = locator.rsplit('/', 1)
                versions[name].add(version)
    return versions


def registry_version(ecosystem, name):
    urls = {
        'npm': f'https://registry.npmjs.org/{quote(name, safe="@/")}/latest',
        'NuGet': f'https://api.nuget.org/v3-flatcontainer/{name.lower()}/index.json',
        'PyPI': f'https://pypi.org/pypi/{name}/json',
    }
    url = urls[ecosystem]
    with urlopen(url) as response:
        metadata = json.load(response)
    if ecosystem == 'NuGet':
        version = next(version for version in reversed(metadata['versions']) if '-' not in version)
    elif ecosystem == 'PyPI':
        version = metadata['info']['version']
    else:
        version = metadata['version']
    return version, url


def table(ecosystem, before, after, constraints, *, group=None, exception=None):
    print(f'\n## {group or ecosystem}\n')
    print('| Package | Before | Latest stable | After | Notes |')
    print('| --- | --- | --- | --- | --- |')
    names = sorted(before.keys() | after.keys(), key=str.lower)
    with ThreadPoolExecutor(max_workers=6) as pool:
        latest = pool.map(lambda name: registry_version(ecosystem, name), names)
        for name, (release, url) in zip(names, latest, strict=True):
            original = ', '.join(sorted(before.get(name, []))) or '—'
            resolved = ', '.join(sorted(after.get(name, []))) or '—'
            note = ''
            if resolved == '—':
                note = 'Absent from the refreshed graph.'
            elif resolved != release:
                parents = ', '.join(sorted(constraints.get(name, []))).replace('|', '\\|')
                note = f'Published parent constraints {parents}.' if parents else exception
            print(f'| `{name}` | {original} | [{release}]({url}) | {resolved} | {note} |')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('baseline')
    parser.add_argument('--docfx-bundles', metavar=('BEFORE', 'AFTER'), nargs=2, type=Path)
    arguments = parser.parse_args()
    print('# Registry package inventory')
    print(f'\nBaseline `{arguments.baseline}`. Latest stable versions were read from the registries.')
    for ecosystem_name, graph in (('npm', bun_graph), ('NuGet', nuget_graph)):
        before_graph, _ = graph(arguments.baseline)
        after_graph, parent_constraints = graph(None)
        table(ecosystem_name, before_graph, after_graph, parent_constraints, exception='See the analysis.')
    table('PyPI', python_graph(arguments.baseline)[0], *python_graph())
    if arguments.docfx_bundles:
        before_dir, after_dir = arguments.docfx_bundles
        table('NuGet', docfx_bundle(before_dir), docfx_bundle(after_dir), {},
              group='DocFX binaries on .NET 11',
              exception='Bundled in DocFX’s published package. An independent update needs a new build from DocFX.')
