"""Apply a hash-checked staging view to an independent full regional release.

Supply the verified pre-integration portable install. Keep its native hosts,
saves, package aliases, script order, regional data and default score intact.
The optional private edition copies only the two authorized WAV tables.
"""
import argparse
import base64
from hashlib import sha256
import json
import mmap
from pathlib import Path
import re
import subprocess
import sys

SOURCE = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(SOURCE / 'servants/mapper/portable'))
import install

# Each donor identifies the immutable application in its portable inventory.
# Replace the test-only survey driver with the committed L01 follow-up.
BASE = 'b178eece8845e77921263e56fcec79db7e7968e4'
PORTABLE = '546c7462349a79692c3bc98908ba0ae2baffd911'
PREFIX = b'window.LAST_DRAW_BAKED_'


def sound_tables(source):
    """Read data, never evaluate JavaScript from the donor document."""
    expected = source.with_suffix(source.suffix + '.sha256').read_text().split()[0]
    output = bytearray()
    groups, sounds = {}, set()
    with source.open('rb') as f, mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ) as view:
        install.require(sha256(view).hexdigest() == expected, 'Damaged private donor')
        for name, count in [('SFX', 78), ('EXTRAS32', 4)]:
            marker = PREFIX + name.encode() + b' = '
            i = view.find(marker)
            install.require(i > 0 and view.find(marker, i+1) == -1, 'Missing or duplicate table')
            j = view.find(b';\n', i)
            values = json.loads(view[i+len(marker):j])
            install.require(len(values) == count, 'Unexpected audio cue count')
            groups[name] = {}
            for key, url in values.items():
                if not re.fullmatch(r'[A-Za-z0-9_:-]+', key) or not url.startswith('data:audio/wav;base64,'):
                    raise ValueError('Invalid audio entry')
                raw = base64.b64decode(url.split(',', 1)[1], validate=True)
                install.require(raw[:4] == b'RIFF' and raw[8:12] == b'WAVE', 'Not a WAV')
                checksum = install.digest(raw)
                groups[name][key] = checksum
                sounds.add(checksum)
            output.extend(marker + json.dumps(values, separators=(',', ':')).encode() + b';\n')
    return bytes(output), dict(counts={k:len(v) for k,v in groups.items()}, unique=len(sounds),
                               tables=install.digest(output), donor=expected)


def git(*args):
    return subprocess.check_output(['git', *args], cwd=SOURCE)


def practice(source, studies=False):
    """Create a separate optional entry point without changing the normal index."""
    data=source.decode('utf-8')
    start,body=Path(__file__).with_name('practice.html').read_text().split('<!-- practice-body -->')
    install.require(data.count('<head>')==data.count('</body>')==1,'Unexpected game shell')
    link=('<a class="study" href="mapper/yard/Start.html?from=practice">'
          'Hammer and short stick ↗<small>Motion studies only · All five outfits and six facings</small></a>')
    body=body.replace('<!-- optional-yard -->',link if studies else '')
    html=data.replace('<head>', '<head>\n'+start).replace('</body>',body+'\n</body>')
    html=re.sub(r'<title>[^<]*</title>', '<title>Servants of the Gate · Equipment test</title>',html)
    return html.encode('utf-8')


def studies(bank,receipt):
    """Optional, read-only pages outside the game catalog and loaders."""
    root=Path(__file__).parent
    proof=json.loads(receipt.read_bytes())
    require=install.require
    require(len(proof['actors'])==5 and len(set(proof['props'].values()))==2,'Incomplete study')
    script=(bank/'bank.js').read_bytes()
    require(install.digest(script)==proof['bank'],'Unexpected study index')
    data=json.loads(script.decode().removeprefix('window.yardBank=').strip().removesuffix(';'))
    require(set(data['actors'])==set(proof['actors']) and len(data['clips'])==14 and
            data['headings']==['NE','E','SE','SW','W','NW'],'Unexpected study records')
    for k in data['actors'].values():
        require(set(k)==set(data['clips']),'Missing study action')
    yield 'Start.html',(root/'yard.html').read_bytes()
    yield 'yard.css',(root/'yard.css').read_bytes()
    yield 'yard.js',(root/'yard.js').read_bytes()
    yield 'bank.js',script
    for name,checksum in proof['pages'].items():
        require(re.fullmatch(r'(?:gate|[0-9a-f]{24})[.]webp|(?:original|detail)-[0-9]{2}[.]png',name),
                'Unexpected yard path')
        page=(bank/'Pages'/name).read_bytes()
        require(install.digest(page)==checksum,'Damaged study page')
        yield 'Pages/'+name,page


def build(base, stage, output, donor=None, yard=None):
    for folder in (output, stage, base):
        install.require(not folder.is_relative_to(SOURCE), 'Keep private inputs outside Git')
    install.require(not output.exists() and
                    all(not output.is_relative_to(p) and not p.is_relative_to(output) for p in (stage,base)),
                    'Need a fresh isolated destination')
    reg = json.loads((stage/'build.json').read_bytes())
    sha = git('rev-parse','HEAD').decode().strip()
    original = install.check(base)
    revision = (base/'REVISION.txt').read_text().strip()
    install.require(revision == PORTABLE, 'Expected the verified L01 portable application')
    driver = 'servants/mapper/survey_driver.cjs'
    install.require(original.get(driver) == install.digest(git('show',revision+':'+driver)) and
                    git('diff','--name-only',BASE,revision,'--','servants').decode().splitlines() == [driver],
                    'Different regional payload')
    changes = git('diff','--name-only',BASE,'--','servants').decode().splitlines()
    engine = {'servants/mapper/saves.mjs','servants/engine/male.js','servants/engine/modules.js','servants/engine/core.js','servants/engine/world_scroll.js','servants/engine/dog.js','servants/engine/rat.js','servants/engine/city.js'}
    install.require({k for k in changes if not k.startswith('servants/tools/')} == engine,
                    'Unhandled changes outside tools')
    install.require(not git('status','--porcelain','--untracked-files=all','--',
                            'servants/engine','servants/mapper/saves.mjs','servants/tools/fidelity','servants/tools/coverage'), 'Commit production files first')
    table = json.loads((base/'dependencies/media.json').read_bytes())
    links = json.loads((base/'ART-ALIASES.json').read_bytes())
    common = json.loads((base/'dependencies/common.json').read_bytes())
    overlays = {'servants/'+k:v for k,v in reg['overlays'].items()}
    takes = {'servants/'+k:v for k,v in reg['takes'].items()}
    install.require(not (set(overlays) & (set(links)|set(links.values()))), 'Aliased replacement')
    rifle=reg.get('native_rifle')
    native=set()
    if rifle:
        native={'art/human/Vault-huntingRifle-'+str(i)+'.webp' for i in range(3)}
        native.add('art/run/Vault-huntingRifle-0.webp')
        install.require(set(rifle['pages'])==native and rifle['body']==522 and rifle['run']==120 and
                        rifle['markers']==630 and rifle['max_native_marker_delta']<=.005 and
                        all(reg['overlays'][k]==rifle['pages'][k] for k in native),
                        'Unexpected native rifle registration')
    for name, info in overlays.items():
        install.require(name.removeprefix('servants/') in native or
                        re.fullmatch(r'servants/art/human/Combat-spear-[0-9]+[.]webp',name),
                        'Unknown equipment overlay')
        install.require(original[name] == info['before'] == table[name][0], 'Base mismatch '+name)
    actors={'Combat','Dog','Jacket','Leather','Metal','Peasant','Rat','T51b','Vault','VaultFemale'}
    for name in takes:
        path=re.fullmatch(r'servants/art/takes/([A-Za-z0-9]+)/[a-zA-Z0-9_-]+[.]webp',name)
        impact=re.fullmatch(r'servants/art/takes/Effects/Impact-([a-f0-9]{12})[.]webp',name)
        roll=re.fullmatch(r'servants/art/takes/Radscorpion/Roll-([a-f0-9]{12})[.]webp',name)
        extra=impact or roll
        allowed=path and (path[1] in actors or
                          (extra and takes[name]['revision'].startswith(extra[1])))
        install.require(allowed and name not in original and name not in links,
                        'Unexpected new path')
    cue_script, private = (sound_tables(donor) if donor else (b'',{}))
    if 'sfx' in reg:
        install.require(bool(donor) and reg['sfx']==private, 'Staged build requires the same private sound bank')
    index = {}
    delta = {}
    def add(name, data):
        actual = install.digest(data)
        if actual != original.get(name):
            delta[name] = [actual, len(data)]
        index[name] = actual
        install.emit(output,name,data)

    for name, info in {**overlays,**takes}.items():
        data = (stage/name).read_bytes()
        install.require(install.digest(data) == info.get('after',info.get('sha256')), 'Damaged page')
        table[name] = [install.digest(data),len(data)]
        add(name, data)
    common['optional'] = sorted(set(common['optional']) | set(takes))
    for name in sorted(original):
        if name in overlays:
            continue
        data = (base/name).read_bytes()
        install.require(install.digest(data) == original[name], 'Changed during copy')
        if name in engine:
            install.require(data == git('show',BASE+':'+name), 'Base engine mismatch')
            data = (stage/name).read_bytes()
            if name.endswith('/male.js'):
                install.require(install.digest(data) == reg['runtime'] and
                                data.startswith((SOURCE/name).read_bytes()) and
                                (SOURCE/'servants/tools/fidelity/player.js').read_bytes() in data,
                                'Different staged runtime')
            elif name.endswith('/modules.js') and 'sfx' in reg:
                install.require(data == cue_script + (SOURCE/name).read_bytes(), 'Incorrect private modules')
            else:
                install.require(data == (SOURCE/name).read_bytes(), 'Outdated modules')
                if name.endswith('/modules.js'):
                    data = cue_script + data
        elif name=='servants/engine/frames.js' and rifle:
            install.require(data==git('show',BASE+':'+name),'Different native catalogue')
            data=(stage/name).read_bytes()
            install.require(install.digest(data)==rifle['frames'],'Damaged native registration')
        elif name == 'servants/engine/identity-data.js' and reg.get('styles'):
            from style_index import checked
            manifest=reg['styles']
            updated=(stage/name).read_bytes()
            if (manifest['before']!=original[name] or manifest['after']!=install.digest(updated) or
                    manifest['audit']!=checked(data.decode(),updated.decode())):
                raise ValueError('Appearance overlay differs')
            data=updated
        elif name == driver:
            data = git('show',BASE+':'+driver)
        elif name == 'REVISION.txt':
            data = (sha+'\n').encode()
        elif name == 'dependencies/media.json':
            data = install.encoded(table)
        elif name == 'dependencies/common.json':
            data = install.encoded(common)
        elif name.startswith('dependencies/regions/'):
            region = json.loads(data)
            sources = {k:links.get(k,k) for k in region['static']}
            region['content'] = {k:table[v][0] for k,v in sources.items()}
            region['installedBytes'] = sum(table[v][1] for v in set(sources.values()))
            data = install.encoded(region)
        add(name, data)
    exercise='servants/mapper/practice.html'
    install.require(exercise not in index, 'Practice entry already exists')
    attached=set()
    if yard:
        for name,content in studies(*yard):
            key='servants/mapper/yard/'+name
            install.require(key not in index and key not in links,'Study name collision')
            add(key,content)
            attached.add(key)
    add(exercise,practice((output/'servants/index.html').read_bytes(),bool(attached)))
    inventory = ''.join(index[k]+'  '+k+'\n' for k in sorted(index)).encode()
    install.emit(output,'SHA256SUMS',inventory)
    install.require(install.check(output) == index, 'Incomplete inventory')
    install.require(set(index) == (set(original)|set(takes)|{exercise}|attached), 'Unexpected file set')
    return dict(base=BASE, revision=sha, donor_revision=revision, overlays=len(overlays), takes=len(takes), study_files=len(attached),
                sfx=private, files=len(index), inventory=install.digest(inventory), delta=delta,
                music_unchanged=index['servants/engine/music.js']==original['servants/engine/music.js'])


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    for option in ['base','stage','output','receipt']:
        ap.add_argument(option, type=Path)
    ap.add_argument('--sfx-donor', type=Path)
    ap.add_argument('--yard',type=Path,nargs=2,metavar=('PRIVATE_PAGES','PRIVATE_RECEIPT'))
    opts = ap.parse_args()
    if opts.yard:
        for f in opts.yard:
            if f.resolve().is_relative_to(SOURCE) or f.resolve().is_relative_to(opts.output.resolve()):
                ap.error('Keep the yard bank and its receipt private and separate from the output')
    receipt=opts.receipt.resolve()
    if receipt.is_relative_to(SOURCE) or receipt.is_relative_to(opts.output.resolve()) or receipt.exists():
        raise ValueError('Separate new private receipt required')
    report=build(opts.base.resolve(),opts.stage.resolve(),opts.output.resolve(),opts.sfx_donor,opts.yard)
    receipt.write_bytes(install.encoded(report))
    print(json.dumps({k:v for k,v in report.items() if k!='delta'}))
