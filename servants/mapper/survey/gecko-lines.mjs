// Old Charter data and existing saves use the same node and transaction IDs.
// Keep the authored response, timing and reward on the original choice.
export function geckoLines(dialogues){
  if(!dialogues?.['g-valve'])return dialogues
  const next={...dialogues}
  for(const id of ['g-valve','g-line','g-darius','g-tess','g-lenny'])
    next[id]=structuredClone(dialogues[id])

  const bid=next['g-darius'].nodes
  bid.start.text=bid.start.text.replace('crisp survey coat','NCR surveyor’s coat')
  bid.terms.text='“Twelve hundred caps and a Reno VIP pass. Certify the residential district empty for a protective shutdown. I’ll keep the core on standby.” His thumb covers the occupied bunks on the map.'
  next['g-lenny'].nodes.chip.text='“Send it back. Tell them we got their damn reactor.” His eyes flick down to the foot of the exam table.'

  const valve=next['g-valve'],line=next['g-line']
  valve.nodes.boots.text='Mina Cho lifts a boot to the glass. “They charge me rent on these. If you cut us out, cut low. I’d like to keep ’em.” Behind her two boilermakers are unbolting the floor.'
  // The no-crew, departed and closed-line openings still take priority.
  // No duplicate transactions or dialogue from someone who died earlier.
  const loss={any:['g-mina','g-lip','g-vic'].map(dead=>({dead}))}
  valve.opening.push({when:loss,node:'short'})
  valve.nodes.short={text:'Someone is knocking against the glass from the far side of the room.',
    choices:valve.nodes.start.choices.map(c=>c.next==='boots'?{...c,next:'outline'}:c)}
  valve.nodes.outline={text:'Through the steam you can make out a hand working at the floor bolts.',
    choices:valve.nodes.boots.choices}
  line.opening.push({when:{dead:'g-mina'},node:'crew'})
  line.nodes.crew={text:'A boilermaker comes on the line. “Can we come out yet?”',
    choices:line.nodes.start.choices}

  const tess=next['g-tess']
  const left='A pair of rented boots stands by the steps of the Harp. Tess tells you her sister left them there for Mina.'
  tess.nodes.left.text='Tess has turned one of the bowls upside down. She puts a finger to her lips.'
  tess.nodes.pair={text:left,choices:tess.nodes.left.choices}
  tess.nodes.packed={text:tess.nodes.fence.text+' '+left,choices:tess.nodes.fence.choices}
  const floor={'g-reactor':'vent','g-cut':true}
  tess.opening.unshift({when:{flags:{...floor,'g-title':'empty'}},node:'packed'},
    {when:{flags:floor},node:'pair'})
  return next
}
