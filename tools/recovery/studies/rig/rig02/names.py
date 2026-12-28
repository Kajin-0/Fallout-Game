"""Exercise the sandbox dialogue and the v9 checkpoint schema with real controls."""
from common import *
import re
def check(pg,dest):
    records={}
    def verify(name,*wanted,shot=False):
        text=pg.locator('#window').inner_text()
        labels=pg.locator('#window [aria-label]').evaluate_all('els=>els.map(el=>el.getAttribute("aria-label"))')
        together=text+' '+' '.join(labels)
        assert not re.search(r'\b(?:Mara|Voss|Kit|Vale)\b',together,re.I),name
        for w in wanted:assert w in together,(w,name,text)
        assert pg.evaluate('modal.scrollWidth<=modal.clientWidth+1')
        records[name]=dict(text=text,labels=labels)
        if shot:pg.screenshot(path=str(dest/'evidence'/('story-'+name+'.jpg')),type='jpeg',quality=93)
    def pick(n):pg.locator('#window .choices button').nth(n-1).click()
    target=pg.locator('.mark[data-id="keeper"]')
    assert target.get_attribute('aria-label')=='Talk to Mrs. Mendia'
    pg.mouse.move(*point(pg,1036,461))
    pg.wait_for_function('!document.querySelector("#hint").hidden')
    assert pg.locator('#hint').inner_text()=='Talk to Mrs. Mendia'
    records['hover']=pg.locator('#hint').inner_text()
    pg.evaluate('()=>{state.readNotice=true;talk()}')
    verify('keeper','Mrs. Mendia','Mrs. Mendia, station keeper',shot=True)
    pick(1);pick(1);verify('shop','Mendia shop')
    for end in ['town','both']:
        pg.evaluate('id=>{restart();state.profile.skills={speech:55};finish(id)}',end)
        verify(end,'Mrs. Mendia')
        pick(1);verify('claims','Carbons','Carbons, claims rider',shot=True)
        pick(1);verify('speech','[Speech 55%] Carbons','Every slip comes in duplicate.','Carbons, claims rider',shot=True)
    for i,name in enumerate(['sign','contest','bond']):
        pg.evaluate("()=>{restart();state.profile.skills={speech:55};finish('both')}")
        pick(1);pick(2+i);pick(1)
        verify(name,'Carbons',*(['Mendia boot shop'] if i==0 else []))
        record=pg.evaluate('ProofOfLife.read()')
        assert record==dict(version=1,route='both',tag=False,read=False,speech=55,filing=name)
        assert pg.evaluate('ProofOfLife.valid(ProofOfLife.read())')
        assert pg.evaluate('JSON.parse(localStorage.getItem("lastdraw.proof.v1"))')==record
        records[name]['save']=record
    pg.reload();pg.wait_for_function('typeof ready!=="undefined" && ready')
    pg.locator('#log').click();pick(2)
    verify('reopened','Carbons')
    records['method']='Pointer hover and accessible marker. Rendered story branches with controlled entry states, click choices and localStorage reload.'
    save(dest/'checks/names.json',records)
    print('Verified',list(records))
if __name__=='__main__':
    dest=Path(sys.argv[1])
    with chromium() as browser,page(browser,dest/'playable.html') as pg:check(pg,dest)
