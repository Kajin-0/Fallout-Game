// One loaded truck, not an extra crop. Credits on the scale stay with
// the named consignment even when the first kitchen rejects a sack.
import {say,exit,back,close,choose as act,text,alive} from './counter.mjs'
import {free,objection,end,current,angry} from './watch.mjs'

function measure(x,key){
  const {e,f,t,s,d}=x
  const {b}=objection(x)
  if(key==='tray')return close('The armed guards’ table is served last. A Vault Citizen holds out his ration tray for a Stacks child to check—she eats the extra ounce right off the spoon.')
  if(key==='weigh')return say('The receiving clerk drops the same grain sack onto the scale twice—the pointer catches on a loose screw. He unscrews the dial glass. “That’s three pounds short—comes straight out of your escort’s supper.”',
    act('Take the three pounds out of our supper and hand over the wagon key.',{reweighed:true,shorted:false},'issue'),
    act('They already signed the tally—hold back the three pounds.',{shorted:true,reweighed:true},'issue'),exit())
  if(key==='issue'&&f.shorted)return close('The driver pockets both halves of the weigh ticket. On the back, the shift cook has drawn a tiny pistol.')
  if(key==='issue'||key==='reject')return say('The night shift ties a red rag around a moldy sack of grain. “Count that sack as waste, or we stop the line right here.”',
    act('Let them stop the line—throw the rotten sack back.',{'bad-sack':true},'saved'),
    act('Take the wagon keys and force them to keep loading.',{seized:true},'kept'),exit('Leave the line stopped for now.'))
  if(key==='saved')return close('Half the corn inside has turned pale with rot. It goes under the waste tarp, and the driver starts the engine the moment the foreman raises her hand.')
  if(key==='kept')return close('Your weapon clears a quiet path through the shift. The wagon keys are yours.')
  if(f.signed)return close('The scale pan sits empty.')
  const inTime=!current(x)
  const canShare=inTime&&!f.trays
  const sign=b.inTime?'First grain truck is in bond, its driver holding both halves of the tally.':e.receipt?
    'The first grain load arrived too late for the winter trial.':e.trial?'Ten days left for the first wagon—no receipt yet.':'No signed grain load here to weigh.'
  const edie=!t.edieDead&&alive(s,'stServant2')&&alive(s,'edie')&&!d.edie&&!t.edieLost&&x.r.sweeps.stacks?.state!=='lost'&&!angry(x)&&!f['blood-city']
  return say(text(f.trays?'Both Vault Citizens and workers have seen the short rations firsthand.':inTime?'The Citizen dining line expects full rations, and the guard detail is backing them up.':
    'The first dining table has already been cleared.',sign,f.reweighed?'The first grain load was checked on the receiving clerk’s own scale.':'',
    'Projected supply at full issue: '+b.projected+' days. Reserve for spring: '+b.seed+' tonnes.'),
    canShare&&f.clara&&f.clara!=='pass'&&!t.claraDead&&!d.clara&&x.r.sweeps.outer?.state!=='lost'&&act('Send Clara’s honest weights back. Short all the ration trays equally.',{trays:'clara'},'tray'),
    canShare&&edie&&act('Let Edie’s baths crew weigh the Citizens’ trays.',{trays:'edie'},'tray'),
    b.inTime&&!f.reweighed&&act('Unseal that grain truck and let the other shift check the weight.',{checking:true},'weigh'),
    f.reweighed&&!f.shorted&&!f['bad-sack']&&!f.seized&&back('Check the sack marked with a red rag.','reject'),exit())
}
function last(x,key){
  const {f,t,low}=x
  if(f.converted)return close('Beatrice asks quietly what will happen to Una’s share, just as the watch steps in to escort her out.')
  if(!f.reader||current(x)!==3)return close('Static hisses over the line. “Call back for the launch detail once the starter is exposed.”')
  if(!free(x))return close('The switchboard rings through to the plant floor, but nobody picks up when they pass the receiver inside.')
  const {b,fed,ok,keys}=objection(x)
  if(key==='lock'&&ok)return say('Beatrice’s key turns halfway in the lock; someone on the other side has to help force it home.\n\n“Nine days shaved off every plate—a little out of every dinner.” She lets go of the handle. “Una likes the bread heel. Save it if there’s one going.”',
    act('Take the shutdown handle. She answers to the families now.',{converted:true,'bridge-held':'surrender',spared:true},'lost'),exit())
  if(key==='divide')return say(fed?'“All right—so you can do division. Who takes the rifle off the first caravan driver who comes home short? Who tells a Citizen his boy gets the same thin ration as a girl from the Stacks?”':
    'Beatrice drags a finger across the blank tally squares. “Every person you left off this sheet will be pounding on the door when I open the bins. What do I tell them?”',
    fed&&back(low?'Open the back door and look!':'Open the back door. See who actually ate today.',ok?'lock':'one'),
    back('Recount the grain bags.','sum'),exit())
  if(key==='one')return close(text('“That’s just my old plan with your name on it—you only want me out of this chair.”',
    !f.trays?'The guards and Citizens still ate full portions first.':!f.reweighed||f.shorted?'She slides an unsigned half-ticket across the desk.':
      keys<2?'Only one key on the line—nobody else can stop a shorted load.':'She calls a caravan driver to the door; he just asks if he’s finally allowed to go home.'))
  if(key==='sum')return say(text('Three thousand mouths, ninety days of winter—sixty days’ food already in the bins.',
    b.maize+' tonnes at the Klamath auger, '+b.booked+' tonnes from the Modoc barns, and '+b.lots+' hydroponic cuts—still '+b.deficit/1000000+' million calories short at full issue.',
    'Keep six hundred Citizens on full meals, and everyone else drops to 1,750 calories from day one.'),back('Propose the shared short ration instead.','divide'),exit())
  return say('“With what’s in the bins, I can feed two people out of three. You pick which third starves.”',back('Spread the ration counters out on the table.','sum'),exit())
}
function balcony(x,key){
  const {f}=x
  if(f.quiet)return close('The locking pin is jammed home. Leave through the service hatch, or carry your copy back to the hearing rail.')
  if(!f.stayed||!f.majority||f.split||f.operation!=='A'||current(x)!==3)return close('The watch demands a physical shutoff. The Chief’s console lies past this balcony, and the emergency kill lever is just inside.')
  if(!f['bridge-held'])return close('The bridge is still unguarded. Crank down the flywheel brake first—otherwise someone can still start the Chief.')
  return say(text(f.converted?'Beatrice orders a full local shutdown over the intercom.':'The plant crews are ready to strip the starter motor with or without her.',
    '“If you want the public press, head back to the hearing table. If you’d rather keep the old route, talk to the drivers by the knife switch.”'),
    end(x,'A','Pin the breaker and strip the starter motor. (Final watch)',{stop:'coils',coils:true},'off',{issue:'coils'}),exit('Check the telephone first.'))
}
export const portions={'stones-tube':measure,'salver-dinner':measure,'salver-meal':balcony,'salver-phone':last,objection:last,rival:last}
