'use strict';
// Local dialogue uses the district's existing speech, choices, skill rolls and
// clock. Keep decisions in v21 story data. Never retain a player across reload.
window.DistrictLife = (() => {
  const people = new Map(), rows = new Map(), journals = [], listeners = [];
  const cast = {}, greetings = [], rephrase = [], news = new Map();
  const statKey = {
    ST:'strength', PE:'perception', EN:'endurance', CH:'charisma',
    IN:'intelligence', AG:'agility', LK:'luck'
  };
  const value = (v,c) => typeof v === 'function' ? v(c) : v;
  function add(who, list) {
    if (!people.has(who)) people.set(who, []);
    for (const r of list) {
      if (!r.id || rows.has(r.id)) throw Error('Duplicate or missing reply at ' + who + ' ' + r.id);
      r.who = who;
      rows.set(r.id, r);
      people.get(who).push(r);
    }
  }
  // A conversation can be resumed by returning to the speaker. Store only
  // its current reply ID. A different line at the same fork closes forever.
  function scene(who,steps,{low=false,during}={}) {
    const root=steps[0].id;
    for (const step of steps.slice(1)) {
      if (!step.from || !steps.some(p=>p.id===step.from)) throw Error('Missing parent at '+step.id);
    }
    add(who,steps.map(step=>({...step, thread:root, onlyLow:step.onlyLow||low,
      when:c=>(c.book.threads?.[root]===step.from) && (!during||during(c)) && (!step.when||step.when(c))
    })));
  }
  function context(api) {
    const p = api.player(), s = p.story;
    const book = s.districtLife ??= {version:1, acts:{}, outcomes:{}, meetings:{}};
    return {
      p, s, bag:p.bag, book, d:book.acts, q:book.outcomes, met:book.meetings,
      zone:api.zone(), stat:k=>api.stat(statKey[k]), skill:api.skill,
      low:api.low(), rep:k=>s.rep?.[k] || 0, trait:api.trait, dead:api.dead,
      api
    };
  }
  function eligible(c,r) {
    if (!r || (c.d[r.id] && !r.again) || (r.quest && c.q[r.quest])) return false;
    if (r.once && c.d[r.once]) return false;
    if (r.onlyLow && !c.low || r.literate && c.low) return false;
    if (r.stat) {
      const [k,n] = r.stat, a = c.stat(k);
      if (n > 0 ? a < n : a > -n) return false;
    }
    if (r.skill && c.skill(r.skill[0]) < r.skill[1] &&
        (!r.alternate || c.skill(r.alternate[0]) < r.alternate[1])) return false;
    if (r.standing) {
      const [group,lo,hi=10]=r.standing, score=c.rep(group);
      if (score<lo||score>hi) return false;
    }
    if (r.trait && !c.trait(r.trait)) return false;
    if (r.cost && c.p.caps < r.cost) return false;
    if (r.take && !Object.entries(r.take).every(([id,n]) => c.bag[id] >= n)) return false;
    return !r.when || !!r.when(c);
  }
  function grant(c, effect) {
    if (!effect) return;
    const {p,s,api} = c;
    if (effect.cost) p.caps -= effect.cost;
    if (effect.caps) p.caps += effect.caps;
    for (const [id,n] of Object.entries(effect.take || {})) api.consume(id,n);
    for (const [id,n] of Object.entries(effect.give || {})) c.bag[id] = (c.bag[id] || 0) + n;
    if (effect.set) Object.assign(s, effect.set);
    if (effect.apply) effect.apply(c);
    for (const [key,v] of Object.entries(effect.rep || {})) api.standing(key,v);
    if (effect.karma) api.karma(effect.karma);
    if (effect.heat) api.heat(effect.heat);
    if (effect.minutes) api.work(effect.minutes);
    if (effect.xp) api.award(effect.xp,effect.reason);
  }
  function choose(c,r) {
    // Re-check on activation. A stale button cannot collect twice.
    if (!eligible(c,r)) return null;
    const success = !r.roll || c.api.roll(...r.roll).ok;
    const effect = success ? r : r.fail;
    if (!r.again) c.d[r.id] = success ? 1 : -1;
    if (r.thread) (c.book.threads??={})[r.thread]=success?r.id:'closed';
    if (r.once && success) c.d[r.once] = 1;
    if (success && r.quest) c.q[r.quest] = r.id;
    grant(c,effect);
    // Date the conversation after any work, so the follow-up never
    // appears on the next page of a single exchange.
    if (success && r.recall) (c.book.heard??={})[r.id]=c.p.clockMin;
    if (effect.later) {
      const follow = news.get(effect.later);
      if (!follow) throw Error('Missing follow-up for '+r.id);
      const due = c.book.due ??= {};
      due[effect.later] ??= c.p.clockMin + follow.after;
    }
    return {success, line:value(effect.line,c), effect};
  }

  // Some callers are conversations, others are ordinary Look/Use windows.
  // Never replace the speaker's stock lines or the response to a witness.
  function bind(api) {
    const current = () => context(api);
    const journal = () => {
      event('read');
      const c = current();
      return journals.map(make=>make(c)).filter(Boolean);
    };
    const offers = (who,c=current()) => (people.get(who)||[]).filter(r=>eligible(c,r));
    function subPerson(person) {
      return { ...person, opts: { ...(person.opts || {}), talkingHeadGreeting: false, fromLife: true } };
    }
    function continueButton(who,person,now) {
      if (person.checkAlive && !person.checkAlive()) return null;
      if (person.reopen) {
        if (person.hasMore && !person.hasMore() && !offers(who,now).length) return null;
        return [now.low ? '“More?”' : '“Can I ask you something else?”',()=>person.reopen()];
      }
      if (offers(who,now).length) {
        const label = now.low ? '“More?”' : (person.canReturn ? '“Can I ask you something else?”' : '“One more thing.”');
        return [label,()=>open(who,person,0,true)];
      }
      return null;
    }
    function choice(r,person,c) {
      const label = value((c.low && r.simple) || r.ask,c);
      return [label, () => {
        const now = current();
        if (now.p !== c.p || now.zone !== c.zone) return api.close();
        const result = choose(now,r);
        if (!result) return api.close();
        const {line,effect} = result;
        if (effect.finish) return effect.finish(now,line);
        const close = [value(effect.leave,now) || 'Leave.',api.close];
        const forcedExit = Boolean(
          effect.forceExit || r.refusal ||
          (effect.heat > 0 && !effect.more) ||
          now.s.imprisoned || now.s.act1Outcome !== c.s.act1Outcome ||
          (person.checkAlive && !person.checkAlive())
        );
        const speaker = subPerson(person);
        if (r.thread) {
          const replies=offers(r.who,now).filter(next=>next.thread===r.thread);
          const btns=replies.map(next=>choice(next,person,now));
          if (!forcedExit && !replies.length && (person.canReturn || effect.more)) {
            const back = continueButton(r.who,person,now);
            if (back) btns.push(back);
          }
          btns.push(close);
          return api.say(speaker,line,btns);
        }
        const back = !forcedExit && (person.canReturn || effect.more) ? continueButton(r.who,person,now) : null;
        api.say(speaker,line,back ? [back,close] : [close]);
      },r.tone];
    }
    function open(who,person,page=0,returning=false) {
      const c = current(), all = offers(who,c);
      if (!all.length) return person.reopen ? person.reopen() : api.close();
      const buttons = all.slice(page,page+5).map(r=>choice(r,person,c));
      if (all.length > page+5) buttons.push(['“Something else.”',()=>open(who,person,page+5,returning)]);
      if (page > 0) buttons.push(['“Go back.”',()=>open(who,person,page-5,returning)]);
      if (person.reopen) buttons.push([c.low?'“Talk other thing.”':'“Back to what we were discussing.”',()=>person.reopen()]);
      buttons.push([c.low?'“Bye.”':'“Never mind.”',api.close]);
      api.say(subPerson(person),returning?'What else?':value(person.line,c),buttons);
    }
    function buttons(who,person) {
      const c = current(), all = offers(who,c);
      if (!all.length) return [];
      if (all.length>1 && person.topic && (person.forceTopic || all.length>2)) {
        const topic=(c.low && person.simple) || person.topic || (c.low?'“More?”':'“Something else.”');
        return [[value(topic,c),()=>open(who,person)]];
      }
      return all.map(r=>choice(r,person,c));
    }
    function event(type,detail) {
      const c = current();
      if (c.book.due) for (const [k,time] of Object.entries(c.book.due)) {
        const follow = news.get(k);
        if (!follow || time<0 || c.p.clockMin<time || follow.where && follow.where!==c.zone) continue;
        if (follow.return && type!=='arrival') continue;
        c.book.due[k]=-1;
        if (follow.unless?.(c)) continue;
        c.d[k]=1;
        grant(c,follow);
        if (follow.note) api.note(value(follow.note,c));
      }
      for (const fn of listeners) fn(c,type,detail);
    }
    function meeting(who) {
      const c = current();
      const met = c.met[who];
      if (!met) c.met[who] = {at:c.p.clockMin, count:1};
      else met.count = Math.min(255,met.count+1);
      return c;
    }
    function speak(who,person,intro,options,returning=false) {
      let c;
      if (returning) c = current();
      else {
        event('approach',who);
        c = meeting(who);
      }
      const actor = {...person, canReturn:true, line:intro,topic:'“Can we talk about something else?”',simple:'“More?”',...cast[who]};
      const context = returning ? '' : greetings.map(fn=>fn(c,who)).find(Boolean);
      const answers = options.map(([label,...reply])=>{
        for (const translate of rephrase) {
          const words=translate(c,who,label);
          if (words) return [words,...reply];
        }
        return [label,...reply];
      });
      const extra = buttons(who,actor);
      const where = answers.length && /never mind|later|going|goodbye|leave\.|see you|stay safe|back off|step back|got to go|good day|hold tight|stay sharp|meet you at the lectern/i.test(answers.at(-1)[0])
        ? answers.length-1 : answers.length;
      answers.splice(where,0,...extra);
      const speakOpts = returning ? {...(person.opts||{}), returning:true, talkingHeadGreeting:false} : person.opts;
      const spokenLine = returning && person.sameIntro ? 'What else?' : (context ? context+' '+intro : intro);
      api.say({...person, opts:speakOpts},spokenLine,answers);
    }
    function contact(who,person) {
      if (!people.has(who)) return false;
      event('approach',who);
      if (!offers(who).length) return false;
      meeting(who);
      open(who,{...person,...cast[who],canReturn:true});
      return true;
    }
    function at(id,name,topic,line) {
      return buttons(id,{name,topic,forceTopic:!!topic,line:line||name,...cast[id]});
    }
    return {current, journal, at, choice, buttons, open, offers, event, speak, contact};
  }
  // The reader, assistant, Mercer and the pencil exchange consult the same
  // record. A scan is current medical information, never a permanent flag.
  function examination(p, examiner = true) {
    const s = p.story;
    const part = [1,2,3].includes(s.citizenshipPaper) ? s.citizenshipPaper : 0;
    const irradiated = window.radiationStage2274
      ? window.radiationStage2274(p).tier >= 1 : p.rads >= 66;
    const dependent = Object.keys(p.chems?.addicted || {}).length > 0;
    const hold = irradiated || dependent;
    const closed = !examiner || s.imprisoned || s.vcLockdown;
    let line;
    if (s.citizenshipPassed) line = s.act1Outcome
      ? 'Passed. Certified result on file. Bond hearing concluded.'
      : 'Passed. Citizenship stayed pending review. Present the exam hash at the west lectern.';
    else if (s.citizenshipAttempted) line = 'Attempt recorded. No second sitting.' +
      (s.act1Outcome ? '' : ' You can still bring other evidence to your hearing.');
    else if (closed) line = 'The examiner is unavailable.' + (part ? ' Part '+part+' remains on file.' : '');
    else if (hold) line = 'Medical hold for ' + [irradiated && 'radiation sickness', dependent && 'chemical dependency'].filter(Boolean).join(' and ')
      + '. Return after treatment. ' + (part ? 'Part '+part+' is on file.' : 'Attempt unused.');
    else line = (part ? 'Resume part '+part+'. No restart.' : 'One attempt only. No booking necessary.') +
      ' Mercer is at the east end of reception, outside this office.';
    return {line, part, hold, closed, irradiated, dependent};
  }
  return {examination,add,scene,rows,news,cast,greetings,rephrase,bind,eligible,context,choose,grant,journals,listeners};
})();
