from base import E, rows, read, collections

def table(name):
    return rows(E/'metrics'/(name+'.csv'))

v = table('classified')
assert len(table('files')) == 155 and len(table('layers')) == 221
assert collections.Counter(o['kind'] for o in v) == dict(stairs=45, lift=50, up=33, down=29)
assert collections.Counter(o['class'] for o in v) == {
    'within':61, 'across':36, 'marker':40, 'unset':10, 'built -1':4,
    'missing layer':4, 'invalid elevation':1, 'self tile 0':1}
assert sum(r['status']=='file' and r['class']=='within' for r in v) == 7
s = table('scripts')
assert sum(int(r['override']) for r in s) == 3
assert len([x for x in table('banks') if x['bank']=='12']) == 4
raw = [r for r in table('reach') if r['kind'] in ('up','down','stairs')]
assert len(raw) == 97 and sum(x['legal']=='True' for x in raw) == 94
assert sum(bool(x['closedReturn']) for x in raw) == 86
assert sum(bool(x['openReturn']) for x in raw) == 89
assert all(int(x['approaches']) == 1 for x in raw if x['kind']=='up')
assert sorted(int(r['width']) for r in table('runs') if r['src'].startswith('cave5.')) == [4,4,15,16]
assert len(read(E/'metrics/limits.json')) == len(table('reach'))
print('PASS private archive, destinations, exceptions, markers, script evidence, access and aperture sizes')
