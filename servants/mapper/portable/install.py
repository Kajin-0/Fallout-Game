"""Create a fresh local installation or a non-destructive differential copy.

Only explicit game inputs enter the installation. Run from a clean checkout
or an exported revision. Use directories outside the checkout for output,
kit, launcher support and cache. The cache never owns an original file.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess

ENTRY = Path(__file__).resolve().parent
SOURCE = ENTRY.parents[2]
MEDIA = {'.png', '.jpg', '.webp'}
SUPPORT = ['WorldMapper', 'WorldMapper.exe', 'Launch.py', 'GO-LICENSE.txt', 'START-HERE.txt']
SCRIPTS = ('M01', 'Edit-M01', 'Survey', 'Edit-F05', 'Edit-F06')
EXECUTABLES = {'WorldMapper', 'WorldMapper.exe', *SCRIPTS}


def require(value, message):
    if not value:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encoded(data):
    return (json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(',', ':')) + '\n').encode()


def path(name):
    value = PurePosixPath(name)
    require(name == value.as_posix() and not value.is_absolute() and
            not {'..', '.'}.intersection(value.parts) and not re.search(r'[\\:\x00-\x1f]', name),
            'Unsafe path ' + repr(name))
    return value


def read_index(base):
    lines = (base / 'SHA256SUMS').read_text(encoding='utf8').splitlines()
    index = {}
    for row in lines:
        code, name = row.split('  ', 1)
        path(name)
        require(name not in index and re.fullmatch('[0-9a-f]{64}', code), 'Invalid inventory')
        index[name] = code
    return index


def check(root):
    index = read_index(root)
    for name, sha in index.items():
        file = root / name
        require(file.is_file() and not file.is_symlink() and digest(file.read_bytes()) == sha, 'Damaged ' + name)
    links = json.loads((root / 'ART-ALIASES.json').read_bytes())
    for src, target in links.items():
        require(target in index and src not in index and path(src).suffix == path(target).suffix and
                path(src).suffix in MEDIA and src.split('/')[0] == target.split('/')[0], 'Broken alias '+src)
    print('Verified', len(index), 'files and', len(links), 'shared art paths')
    return index


def emit(dest, name, data):
    item = dest / path(name)
    item.parent.mkdir(parents=True, exist_ok=True)
    with item.open('xb') as handle:
        handle.write(data)
    if name in EXECUTABLES:
        item.chmod(0o755)


def copy_delta(base, changes, dest):
    """Read a local overlay into a new installation. Never update in place."""
    old, new = check(base), read_index(changes)
    require(not dest.exists(), 'Use a new output directory')
    for name, code in new.items():
        source = base if old.get(name) == code else changes
        data = (source / name).read_bytes()
        require(digest(data) == code, 'Invalid change '+name)
        emit(dest, name, data)
    emit(dest, 'SHA256SUMS', (changes / 'SHA256SUMS').read_bytes())
    check(dest)


def start_here(data):
    # Revisioned support folders may predate M01-only launch. Keep the
    # platform and media instructions, retire only obsolete player advice.
    text = data.decode('utf-8').replace('\r\n', '\n')
    text = re.sub(r'(?m)^Prior layout, separate records[^\n]*\n', '', text)
    text = re.sub(r'(?m)^ *https?://[^\n]*/mapper/frontier\.html\?f0[56]=1 *\n', '', text)
    text = text.replace('Start at Intake.', 'Start on the Courtyard work street.')
    text = re.sub(r'(?m)^  chmod \+x WorldMapper .*$', '  chmod +x WorldMapper ' + ' '.join(SCRIPTS), text)
    text = re.sub(r'F06 \.frontier\.json exports.*?Avoid multiple tabs',
                  'Development saves are unsupported. Start a new campaign in M01. '
                  'Keep original files and browser slots. Avoid multiple tabs', text, flags=re.S)
    return text.encode()


def inputs(kit, support):
    # Only reviewed selections are player files. A local upload directory
    # (or a superseded icon left in art/items) must not enter the package.
    item_files = json.loads(subprocess.check_output(
        ['node', str(SOURCE / 'servants/tools/item_art.cjs'), '--portable']))
    # Only the private player edition receives the matching original melee
    # strips for missing classes. Never copy an entire import directory.
    ground = Path(os.environ['GATE_CLUB_WORLD']).parent
    page = (ground / 'HeldOriginal.webp').read_bytes()
    cells = (ground / 'Hands.json').read_bytes()
    require(digest(page) == 'cebe8f8cc2b6b9be896dfd940cc7e34754202ea3640c117e0773ee7205e93194',
            'Unexpected original hand sprites')
    require(digest(cells) == 'e57edb0d23d3a74cf90ddaa4aa0616d7793528dac5e426afe1b756e674b2ccd5',
            'Unexpected original hand cells')
    yield 'servants/art/HeldOriginal.webp', page
    for name, record in sorted(item_files.items()):
        data = Path(record['file']).read_bytes()
        require(digest(data) == record['sha256'], 'Item changed during staging '+name)
        yield 'servants/'+name, data
    yield 'servants/index.html', (SOURCE / 'servants/index.html').read_bytes()
    for directory in ['art', 'data', 'engine', 'mapper']:
        base = SOURCE / 'servants' / directory
        for file in sorted(base.rglob('*')):
            if not file.is_file() or '__pycache__' in file.parts:
                continue
            name = file.relative_to(SOURCE).as_posix()
            if name.startswith('servants/art/items/') or name == 'servants/data/item-art.json':
                continue
            if name in {'servants/mapper/survey/Annex.cmd', 'servants/mapper/survey/guide_scan.cpp'}:
                continue  # Superseded patch launcher and offline source scanner.
            require(not file.is_symlink() and file.suffix.lower() in
                    MEDIA | {'.svg', '.js', '.mjs', '.cjs', '.py', '.go', '.md', '.css', '.html', '.json', '.woff2', '.ttf', '.tsv'},
                    'Unsupported source file '+name)
            data = file.read_bytes()
            if name == 'servants/engine/male.js':
                marker = b'/* supported original hands */null'
                require(data.count(marker) == 1, 'Missing original hands marker')
                data = data.replace(marker, cells)
            yield name, data
    catalog = json.loads((kit / 'catalog.json').read_bytes())
    files = {q['file'] for q in catalog.get('guides', {}).values()}
    files.update(row[slot] for row in catalog['pieces'] for slot in ('art', 'thumb'))
    yield 'kit/catalog.json', (kit / 'catalog.json').read_bytes()
    for name in sorted(files):
        require(path(name).suffix in MEDIA, 'Unknown kit format')
        yield 'kit/'+name, (kit / name).read_bytes()
    # Optional private survey inputs are already calibrated. Never label
    # a stock-only editor foundation as a playable campaign.
    surveyed = (kit / 'survey/bound.json').is_file()
    if surveyed:
        stock = 'charter-' + catalog['charterHash'] + '.json'
        yield 'kit/'+stock, (kit / stock).read_bytes()
        for asset in sorted((kit / 'survey').rglob('*')):
            if asset.is_file():
                require(not asset.is_symlink() and asset.suffix.lower() in MEDIA | {'.json'}, 'Unexpected survey input')
                yield 'kit/'+asset.relative_to(kit).as_posix(), asset.read_bytes()
    for name in SUPPORT:
        source = support / ('bin' if name.startswith('WorldMapper') else '') / name
        data = source.read_bytes()
        yield name, start_here(data) if name == 'START-HERE.txt' and surveyed else data
    for name, mode in zip(SCRIPTS, ['--m01', '--edit-m01', '--survey', '--edit-f05', '--edit-f06']):
        if not surveyed and name in ('M01','Edit-M01','Survey'):
            continue
        yield name, ('#!/bin/sh\nexec "$(dirname "$0")/WorldMapper" '+mode+' "$@"\n').encode()
        yield name+'.cmd', ('@echo off\r\n"%~dp0WorldMapper.exe" '+mode+' %*\r\n').encode()


def build(opt):
    require(not opt.dest.exists(), 'Use a new destination')
    require(re.fullmatch('[0-9a-f]{40}', opt.revision), 'Expected an exact application revision')
    for folder in [opt.cache, opt.dest, opt.kit, opt.support]:
        require(not folder.resolve().is_relative_to(SOURCE), 'Working and private files belong outside the checkout')
    regions = json.loads(subprocess.check_output(
        ['node', str(ENTRY / 'regions.mjs'), str(opt.kit / 'catalog.json')] +
        (['--m01'] if (opt.kit / 'survey/bound.json').is_file() else ['--f05'] if opt.f05 else [])))
    old = check(opt.base) if opt.base else {}
    table, links, seen, index = {}, {}, {}, {}
    reused = created = duplicate = unchanged = written = 0

    def add(name, data, media=False):
        nonlocal reused, created, duplicate, unchanged, written
        key, ext = digest(data), path(name).suffix
        require(name not in index and name not in links, 'Duplicate entry '+name)
        if media:
            identity = (name.split('/')[0], key, ext)
            if identity in seen:
                links[name] = seen[identity]
                duplicate += len(data)
                return
            seen[identity] = name
            table[name] = [key, len(data)]
        cache = opt.cache / key[:2] / key
        if not cache.exists():
            emit(opt.cache, key[:2]+'/'+key, data)
            created += len(data)
        else:
            require(digest(cache.read_bytes()) == key, 'Invalid cache object '+key)
            reused += len(data)
        index[name] = key
        if old.get(name) == key:
            unchanged += len(data)
            return
        # Independent files allow manual local edits without mutating a
        # previous trial or the content store.
        file = opt.dest / name
        file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(cache, file)
        if name in EXECUTABLES:
            file.chmod(0o755)
        written += len(data)

    for name, data in inputs(opt.kit, opt.support):
        add(name, data, path(name).suffix in MEDIA)
    add('REVISION.txt', (opt.revision+'\n').encode())
    add('ART-ALIASES.json', encoded(links))
    add('dependencies/media.json', encoded(table))
    for key, group in regions.pop('regions').items():
        sources = {name: links.get(name, name) for name in group['static']}
        group['content'] = {name: table[source][0] for name, source in sources.items()}
        group['installedBytes'] = sum(table[name][1] for name in set(sources.values()))
        add('dependencies/regions/'+key+'.json', encoded(group))
    for k in ('shared', 'optional', 'districtMotion'):
        require(all(links.get(name, name) in table for name in regions[k]), 'Missing motion bank in '+k)
    add('dependencies/common.json', encoded(regions))
    inventory = ''.join(index[k]+'  '+k+'\n' for k in sorted(index)).encode()
    emit(opt.dest, 'SHA256SUMS', inventory)
    if not opt.base:
        check(opt.dest)
    print(json.dumps(dict(files=len(index), media=len(table), aliases=len(links), deduplicatedBytes=duplicate,
                          cacheHitBytes=reused, createdBytes=created, immutableBytes=unchanged,
                          writtenBytes=written+len(inventory), delta=bool(opt.base))))


def measure(root, keys):
    """Audit a local installation and estimate the union of named map inputs."""
    index = check(root)
    deps = root / 'dependencies'
    media = json.loads((deps / 'media.json').read_bytes())
    aliases = json.loads((root / 'ART-ALIASES.json').read_bytes())
    common = json.loads((deps / 'common.json').read_bytes())
    maps = {f.stem: json.loads(f.read_bytes()) for f in (deps / 'regions').glob('*.json')}
    selected = list(dict.fromkeys(keys)) if keys else sorted(maps)
    require(set(selected) <= maps.keys(), 'Unknown area. Omit names to list all keys.')
    require(set(common['districtMotion']) <= set(common['optional']), 'Invalid pinned bank')

    def unique(sources):
        return {aliases.get(name, name) for name in sources}

    def size(sources):
        return sum(media[name][1] for name in sources)

    for name, (code, count) in media.items():
        require(index.get(name) == code and (root / name).stat().st_size == count, 'Unlisted media '+name)
    require(unique(common['shared'] + common['optional']) <= media.keys(), 'Motion inventory mismatch')
    require(set(aliases.values()) <= media.keys(), 'Invalid aliased file')
    combined = set()
    for name, item in maps.items():
        require(set(item['links']) <= maps.keys(), 'Broken connection '+name)
        deps = {k: media[aliases.get(k, k)][0] for k in item['static']}
        here = unique(item['static'])
        require(deps == item['content'] and size(here) == item['installedBytes'], 'Wrong dependency '+name)
        if name in selected:
            combined.update(here)
    shared = unique(common['shared'])
    district = unique(common['districtMotion'])
    # Native source bytes on disk. Shared pages are charged only once.
    print(json.dumps(dict(regions=len(maps), selected=selected, localFiles=len(combined),
                     localBytes=size(combined), sharedMotionBytes=size(shared),
                     districtPinBytes=size(district),
                     combinedWithPins=size(combined | shared | district),
                     allMediaBytes=size(media), aliasBytesSaved=size_aliases(aliases, media)), sort_keys=True))


def size_aliases(aliases, media):
    return sum(media[name][1] for name in aliases.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    b = commands.add_parser('build')
    for name in ['kit', 'support', 'cache', 'dest']:
        b.add_argument('--'+name, type=Path, required=True)
    b.add_argument('--revision', required=True)
    b.add_argument('--f05', action='store_true', help='Inventory the four towns and isolated street studies')
    b.add_argument('--base', type=Path, help='Write a local delta with a full inventory instead of a full installation')
    a = commands.add_parser('apply')
    for name in ('base', 'delta', 'dest'):
        a.add_argument(name, type=Path)
    commands.add_parser('check').add_argument('dest', type=Path)
    m = commands.add_parser('measure', help='Verify media and count unique bytes in a group of maps')
    m.add_argument('dest', type=Path)
    m.add_argument('areas', nargs='*')
    opt = parser.parse_args()
    if opt.action == 'build':
        build(opt)
    elif opt.action == 'measure':
        measure(opt.dest, opt.areas)
    elif opt.action == 'check':
        check(opt.dest)
    else:
        copy_delta(opt.base, opt.delta, opt.dest)


if __name__ == '__main__':
    main()
