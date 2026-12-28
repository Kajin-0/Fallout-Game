// One loaded truck, not an extra crop. Credits on the scale stay with
// the named consignment even when the first kitchen rejects a sack.
import {say,exit,back,close,choose as act,text,alive} from './counter.mjs'
import {free,objection,end,current,angry} from './watch.mjs'

function measure(x,key){
  const {e,f,t,s,d}=x
  const {b}=objection(x)
  if(key==='tray')return close('The armed table is served last. A Citizen holds out his tray for a child to check it. She eats the difference.')
  if(key==='weigh')return say('The receiver drops the same sack on the scale twice. The pointer catches against a screw. He unscrews the glass. “That’s three pounds of your escort’s supper.”',
    act('Take it out of our supper. Give them the wagon key.',{reweighed:true,shorted:false},'issue'),
    act('They signed. Hold back the three pounds.',{shorted:true,reweighed:true},'issue'),exit())
  if(key==='issue'&&f.shorted)return close('The driver has both halves of the ticket. On the reverse the cook has drawn a little gun.')
  if(key==='issue'||key==='reject')return say('The night shift ties a red rag to a rotten sack. “Count that one as waste. We’ll stop the truck here till you do.”',
    act('They can stop the line. Throw the sack back.',{'bad-sack':true},'saved'),
    act('Take the keys. Keep loading.',{seized:true},'kept'),exit('Leave it stopped.'))
  if(key==='saved')return close('Some of the corn is almost white. It goes under the waste tarp. The driver starts up when the woman lifts her hand.')
  if(key==='kept')return close('The gun clears a path through the shift. The keys are yours.')
  if(f.signed)return close('There’s nothing left in the scale pan.')
  const inTime=!current(x)
  const canShare=inTime&&!f.trays
  const sign=b.inTime?'First truck in bond. Its driver has both halves of the tally.':e.receipt?
    'The first load missed the winter trial.':e.trial?'Ten days for the first wagon. No receipt yet.':'No signed load to test.'
  const edie=!t.edieDead&&alive(s,'stServant2')&&alive(s,'edie')&&!d.edie&&!t.edieLost&&x.r.sweeps.stacks?.state!=='lost'&&!angry(x)&&!f['blood-city']
  return say(text(f.trays?'Both lines have seen the short measure.':inTime?'The Citizen line expects full issue. They have the guard with them.':
    'The first table has been cleared.',sign,f.reweighed?'The first load went on the receiver’s own scale.':'',
    'Full issue · '+b.projected+' days. Reserve for spring · '+b.seed+' t.'),
    canShare&&f.clara&&f.clara!=='pass'&&!t.claraDead&&!d.clara&&x.r.sweeps.outer?.state!=='lost'&&act('Send Clara’s weights back. Short all the trays together.',{trays:'clara'},'tray'),
    canShare&&edie&&act('Let Edie’s baths crew weigh the Citizens’ trays.',{trays:'edie'},'tray'),
    b.inTime&&!f.reweighed&&act('Unseal that truck. Let the other line count.',{checking:true},'weigh'),
    f.reweighed&&!f.shorted&&!f['bad-sack']&&!f.seized&&back('Look under the rag.','reject'),exit())
}
function last(x,key){
  const {f,t,low}=x
  if(f.converted)return close('She asks what happens to Una’s share. The watch comes in to take her out.')
  if(!f.reader||current(x)!==3)return close('A hiss. “Ask for the launch detail when the starter’s exposed.”')
  if(!free(x))return close('You get the shop. Nobody answers when they pass the receiver inside.')
  const {b,fed,ok,keys}=objection(x)
  if(key==='lock'&&ok)return say('Her key turns halfway. Someone on the other side has to help.\n\n“Nine days. A little out of every dinner.” She takes her hand away. “Una likes the heel. Save it if there’s one going.”',
    act('Take the handle. She answers to the families.',{converted:true,'bridge-held':'surrender',spared:true},'lost'),exit())
  if(key==='divide')return say(fed?'“All right. You can divide. Who takes a rifle off the first driver that comes home light? Who tells a Citizen his boy gets the same as a girl from the pipes?”':
    'She runs a finger along the bare squares. “The people you didn’t count will be at the door when I open up. What do I tell them?”',
    fed&&back(low?'Door. Look.':'Open the back door. See who ate today.',ok?'lock':'one'),
    back('Count the bags.','sum'),exit())
  if(key==='one')return close(text('“That’s my plan. You just want me out of the chair.”',
    !f.trays?'The guards ate first.':!f.reweighed||f.shorted?'She slides an unsigned half-ticket across the table.':
      keys<2?'One key. Nobody else can stop a bad load.':'She calls for a driver. He asks if he’s allowed to go home.'))
  if(key==='sum')return say(text('Three thousand people. Ninety days. Sixty already in the bins.',
    b.maize+' tonnes at the auger. '+b.booked+' from the barns. '+b.lots+' cuts of greens. '+b.deficit/1000000+' million calories short at full issue.',
    'Keep six hundred on full meals. The rest take 1,750 from the first day.'),back('Try the short ration.','divide'),exit())
  return say('“I can feed two in three. Pick the third.”',back('Spread the counters.','sum'),exit())
}
function balcony(x,key){
  const {f}=x
  if(f.quiet)return close('The pin is in. Leave by the service hatch or take your copy to the rail.')
  if(!f.stayed||!f.majority||f.split||f.operation!=='A'||current(x)!==3)return close('The watch wants a physical stop. The Chief’s room is beyond the balcony. The emergency lever is just inside.')
  if(!f['bridge-held'])return close('The bridge is open. Crank down the brake first. Somebody can still start the Chief.')
  return say(text(f.converted?'She orders a local shutdown.':'The crews will remove the starter with or without her help.',
    '“If you want the press, come back to the table. If you want the old route, talk to the drivers at the knife switch.”'),
    end(x,'A','Pin the breaker and strip the starter. Last watch.',{stop:'coils',coils:true},'off',{issue:'coils'}),exit('Try the telephone first.'))
}
export const portions={'stones-tube':measure,'salver-dinner':measure,'salver-meal':balcony,'salver-phone':last,objection:last,rival:last}
