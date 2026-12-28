"""Visual readings from the contact print of the supplied upgrade.
Grid is 8 panels x 175 by 6 x 229, atlas ROI [73,38,248,267).
Coordinates below refer to the fitted print, before any extra placement.
Leave hidden and ambiguous marks blank. These are measurements, not controls.
"""
from base03 import *
def print_sheet(out):
    g=Image.new('RGB',(8*175,6*229),'#445152')
    fit=Image.open(out/'atlases/fit.png')
    for k,d,i in PF:
        x=175*i;y=229*HEAD.index(d)
        paste(g,tile(fit,d,i).crop((73,38,248,267)),x,y);label(g,x+3,y+3,k,15)
    g.save(out/'evidence/reading-grid.png')
if __name__=='__main__':print_sheet(Path(sys.argv[1]))
def marks():
    names=locked.annotations['keys']
    table={}
    for line in (HERE/'marks.tsv').read_text().splitlines():
        if line.startswith('#'):continue
        k,*fields=line.split()
        d=k[:-1];i=int(k[-1])-1;dx,dy=73-i*175,38-HEAD.index(d)*229
        assert len(fields)==len(names),(k,len(fields))
        out={}
        for name,field in zip(names,fields):
            if field=='-':continue
            x,y=map(int,field.split(','))
            out[name]=[x+dx,y+dy]
            assert 70<x+dx<250 and 46<y+dy<270,(k,name,out[name])
        table[k]=out
    assert list(table)==keys
    return table
