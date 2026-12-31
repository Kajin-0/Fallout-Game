'use strict';
// Ask after the people left doing the work. A general "quest done" is
// insufficient evidence. Every one of these conversations has a specific
// cause and confers no second payment, even after leaving the district.
(({add,rows})=>{
  function ask(who,id,after,question,short,line,when){
    const {quest}=rows.get(after);
    if(!quest)throw Error('Missing resolution '+after);
    add(who,[{id,after,ask:'“'+question+'”',simple:'“'+short+'”',line,
      when:c=>c.q[quest]===after&&(!when||when(c))}]);
  }

  ask('cook','thirdCall','whistle','I heard you blow a third whistle signal during Toma’s rescue. What did it mean?','Three whistles — what did that mean?',
    '“Hang on, I’m coming.” One whistle means stay put, two means go home, and I didn’t have a code for “hold onto that poor guy till I sprint across the yard.”');
  ask('tomaStacks','lastDress','binding','How did that bandage hold up on the walk over to the Stacks?','Bandage still holding up?',
    'Slipped a bit on the steps, so I re-tied it tight. I used to change my dad’s bandages and swear it didn’t hurt him — I owe the old man an apology.');
  ask('barracksServant','wheelRut','laundry','Six caps to smuggle Toma out under your laundry sheets — is that your usual rate?','Six caps to hide Toma — steep price?',
    'Four caps for the cart ride, two caps for pretending we never had a passenger. Talking about it eats into the second part.');
  ask('followersMedic','stoolHeight','morgue','Edie took the job sewing bodies in the cold room. Did you find her a proper stool?','Did Edie get a stool to sit on?',
    'Sawed an inch off one leg to level it, and she hung a little curtain around her corner. It’s the only private room in my whole clinic now.',
    c=>!c.dead('stServant2','stacksTenements'));
  ask('dtCitizen2','sidePlate','winter','What did you make Edie for supper on her first night back?','What did you feed Edie?',
    'The warm heel of a fresh loaf with a little butter — she never liked the soft middle slices. See? I remember these things.',
    c=>!c.dead('stServant2','stacksTenements'));
  ask('stServant2','borrowedNight','backStitch','Are they actually letting you sleep in the warm drying room?','Is your new cot warm and dry?',
    'So warm I asked them to push it back from the stove. Imagine me, actually asking someone to move my own bed.');
  ask('stServant4','tinHandle','tether','Is that safety line Rico tied to your apron pulling too tight?','Is Rico’s rope tugging too hard?',
    'He wraps it in soft cloth — though his waist is rubbed red. Whenever he tugs twice, a tin mug comes sliding down on the rope from the landing.');
  ask('keeper','twoOut','duty','You sent two guards out to help the old painter. How’d you pick which ones?','Which guards got sent out?',
    'Same way I always settle arguments — rolled a die. One rookie asked to roll it himself. Won’t make that mistake again.');
  ask('fitter','newLintel','rollGrate','I yanked the whole conduit frame loose in the Annex. How bad is the damage?','I broke the big grate frame. Bad?',
    'Heard it crash down while I was eating supper. Just warn everyone not to step on the clean metal edge.');
  ask('ricoStacks','littleBlade','shim','I pried the Annex grate hinge loose with a knife. Will the hatch open from this side now?','I cut the hinge. Hatch open now?',
    'You could lift the whole street if you wanted — see that sliver of daylight down there? The rusted hinge was always the hard part.');
  ask('barracksServant','washOrder','ration','I put my impound payout into your laundry fund. Who got first turn at the hot wash?','My caps paid for laundry. Who went first?',
    'The women who haul the water buckets. Nearly started a brawl until I offered to let the men haul water instead — that settled it fast.');
  ask('courtyardTrader','lightEnvelope','clerkPay','I took seventeen caps for that sealed parcel. Did I get shortchanged?','Seventeen caps — did I get ripped off?',
    'You came out ahead. I’ve got a guard upstairs who works a full week for sixteen. Try to look disappointed if you pass him.');
  ask('fieldClerk','wrapperRead','filers','Do you remember what was on that petition you stamped through the paper wrapper?','Do you remember what you stamped?',
    'I have no recollection of reading any such document, and I will gladly testify under oath to that effect. Please stick to those exact words.');
  ask('tessaStacks','cheapLots','publicStamp','I made Taggart read every servant auction price out loud. Want to post them on the board?','Post the auction prices on the board?',
    'I’ll chalk up the highest and the lowest. Every servant will assume they’re worth the lowest, and it’ll keep folks angry.');
  ask('fitter','kneeDeep','wade','I stood in the freezing runoff until the drain cleared. How many people can slip through?','I cleared the drain. How many fit?',
    'One at a time. Give the first runner a lantern and the second a dry pair of boots — they’ll keep pace with each other.');
  ask('walker21','lampTrial','glow','I burned out the floodlight relay motor. What are you listening for now?','Lights are dead. What are we waiting for?',
    'That quiet gap between the switch clicking and the guards shouting. If you already have your boots laced, it’s all the head start you need.');
  ask('followersMedic','twoCourses','triage','We set aside two fever courses for the night shift. How do you decide who gets them?','Two doses left. Who gets them?',
    'First dose goes to the sickest person who can still walk in here. The second goes to whoever I misjudged.');
  ask('permitClerk','toePrint','loadCold','I loaded the medicine cooler into the Courtyard Auto-Doc. A servant actually used her bare toe on the fingerprint scanner.','Auto-Doc took a woman’s toe print.',
    'Her toe? Well, that explains why the repeat-visit logs look so bizarre. Think she’ll remember which foot she used?');
  ask('correctionsGuard','visitorDebt','surety','Whose name did you log in the detention book after Della walked out on bail?','Whose name is in the book for Della?',
    'There’s a tiny column for the detainee who walked out — and a great big bold column for the fool responsible for bringing her back.');
  ask('joraStacks','badBuckle','roller','How’s that foot you jammed under the Corrections cell shutter?','Is your foot okay?',
    'Bruised pink and ugly — and I left a good belt buckle under that shutter. Next time you’re Downtown, ask Barkus if he kept it.');
  ask('curtisBar','highBack','backstop','I bluffed Butch off Della’s trail by pointing behind me. Who actually had my back by the stove?','Who was standing behind me by the stove?',
    'You could’ve turned around and looked — that’s where I lean my long push-broom. From across a dim bar, the handle looks a lot like a rifle barrel.');
  ask('oldSkeev','trueSlug','brassFace','The Estate Registry terminal popped open for one bent bottle cap. You sell slugs like that?','That bent cap worked on the machine. Sell more?',
    'Not a cap — must’ve jammed a worn Citizen override slug already stuck in the chute. Wait, don’t tell me if you kept it. Let’s talk outside.');
  ask('proconsulExam','queueNine','badNumber','I got my estate papers by sitting on the floor shouting number nine. Does that work at your desk too?','Does yelling number nine work here too?',
    'Indeed — we had a similar incident years ago. You’ll notice there is nowhere comfortable to sit in this office.');
  ask('permitClerk','noVisit','wardPardon','I got Councilor Halvorsen to keep Security away from your dispensary. How quiet should I keep it?','Guards will leave your dispensary alone. Keep it secret?',
    'Quiet enough that the first scared servant who walks past my counter doesn’t panic and run. I’ll pass the word myself — leave it with me.',
    c=>!c.dead('chamberCorvus','vcCouncilChamber'));
  ask('deputyRook','dryRibbon','pouch','What happens to the Guthrie murder evidence once your courier pouch reaches the NCR?','What will NCR do with the murder proof?',
    'Some clerk weighs the dossier, and an official three pay grades above me decides what concessions Vault City owes us to bury it.');
  ask('chamberMarsh','openSeat','corroborate','Is there actually a gallery seat for a servant who testifies about Guthrie’s murder?','Where do I sit when I testify?',
    'There are no seats for witnesses. I’ll stand up when you walk into the chamber, and we’ll see who else on the Council has the spine to stand with me.');
  ask('haldenBos','badHarness','straps','Corporal McAllister let me square his crooked armor pack yoke. Did you see how much easier he walked?','I fixed the soldier’s armor pack. Did you see?',
    'I saw an Enclave trooper suddenly able to march another hundred miles. You could’ve at least done us the courtesy of leaving him with a limp.');
  ask('caravanMira','loadAgain','weighedIn','The caravan master says load the next wagon by hand — and he’s paying back the thirty-pound skim.','Boss is paying you back. Loading by hand.',
    'By hand? Hell, next time I’ll haul thirty pounds in my teeth — right after I inspect his scales myself.');
  ask('barPatron1','dryFeet','softWear','I traded a bottle of booze so you could keep your boots. Going to keep them laced?','Got your boots back. Keep them on?',
    'I’m sleeping in them. And if that drunk actually drinks that bottle, we’ll see if he can even walk straight tomorrow.');
  ask('tunnelRunner','spearRack','leadToe','I recovered Connar’s holotape. My spear’s still wedged holding that cistern locker open if you want it.','Got the tape. Left my spear holding the locker.',
    'I’ll tip off the next scavenger who heads down there with a grapple. If he hauls up a cashbox, I’ll pretend I never heard your name.');
})(window.DistrictLife);
