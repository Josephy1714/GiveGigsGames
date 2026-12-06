import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'docs', 'player-voice-lines.md');

const groups = [
  {
    name: 'Firing',
    common: ['Firing!', 'Taking the shot!', 'Open fire!', 'Sending rounds!', 'Covering fire!', 'Make every shot count!', 'Let it rip!', 'Suppressing!', 'Guns up!', "Light 'em up!"],
    unique: [
      'All right, this is the loud part.', 'Eyes up. I am making a terrible point.', 'That target just became a priority.', 'I have a bead on you. Try not to take it personally.', 'Rounds out. Complaints can go to the city.',
      'I am putting holes in the argument.', 'You picked a bad time to stand there.', 'One shot, one less complication.', 'The recoil is doing most of the talking.', 'I brought enough ammo for your whole attitude.',
      'Nobody move. Actually, keep moving; it helps.', 'You wanted a fireworks show? Fine.', 'My aim is better than my bedside manner.', 'Stay in my sights and this gets awkward fast.', 'Now accepting targets in any condition.',
      'I am not missing. I am adjusting the neighborhood.', 'Time to make this alley a little less crowded.', 'I see you. The sights agree.', 'The muzzle flash is my punctuation.', 'You are about to lose this debate by volume.',
      'Watch the crossfire. I am trying to be considerate.', 'That armor is about to meet its deductible.', 'I have a very direct answer for that.', 'Keep your head down; I am not responsible for the haircut.', 'This is the part where you stop advancing.',
      'Bang. That was the short version.', 'I can do this all night. My magazine cannot.', 'The city budget is going to hate this.', 'Try ducking. It makes the next part interesting.', 'I am making a point, one round at a time.',
      'I am firing. You may want to update your plans.', 'That was expensive. For you, mostly.', 'I am putting your cover to the test.', 'No warning shot. I am short on patience.', 'Crossing the street was your first mistake.',
      'These sights are aligned. Your luck is not.', 'One burst of civic feedback, coming up.', 'Shit, that thing kicks.', 'This gun has a louder opinion than I do.', 'You keep coming; I keep clicking.',
      'I am putting the pressure on. You are welcome.', 'The avenue is closed for target practice.', 'Keep your hands visible and your head invisible.', 'My trigger finger has a strong work ethic.', 'I could do this quietly. I chose not to.',
      'The sound of a bad plan getting worse.', 'You are in the wrong lane, pal.', 'That was a warning. The next one has ambition.', 'This is why I keep the safety off.', 'I swear this gun is the calm one.'
    ],
  },
  {
    name: 'Reloading',
    common: ['Reloading!', 'Cover me!', 'Changing mags!', 'Empty mag!', 'Need a second!', 'Fresh magazine!', 'Hold them off!', 'Out of rounds!', 'One moment!', 'Feeding the beast!'],
    unique: [
      'Buying myself a second. Spend it wisely.', 'I would reload faster if you stopped looking at me.', 'Mag out. Confidence still loaded.', 'This is a terrible time for an empty gun.', 'Cover is appreciated. Competence is optional.',
      'Please hold while I restock the noise.', 'Reloading. Nobody make this weird.', 'The magazine is empty; the sarcasm is not.', 'A quick pit stop for bullets.', 'If you rush me now, I will be very disappointed.',
      'Fresh mag, fresh set of bad decisions.', 'That click was deeply unhelpful.', 'I need ammunition and a new plan.', 'Give me a second. I am counting under pressure.', 'That was my last round. The next one is yours.',
      'I am changing magazines, not changing my mind.', 'Ammo break. Try not to celebrate yet.', 'This gun is empty. It has chosen a poor moment.', 'The reload is quick. Your patience can be quicker.', 'I need a hand. Preferably one holding cover.',
      'One empty mag, one full problem.', 'Keep them busy. I am making more problems.', 'That magazine went fast. So did my optimism.', 'Let me put the bang back in this thing.', 'No ammo. I hope your plan has a chapter two.',
      'New mag going in. Your turn to be nervous.', 'I am reloading. Please direct all attacks elsewhere.', 'I have to reload. The laws of physics are rude.', 'Covering fire would be nice right about now.', 'This is not the dramatic pause I ordered.',
      'Hold that thought. I am loading a better answer.', 'Magazine swap. Try not to take advantage.', 'I am counting rounds and regrets.', 'Almost ready to be a problem again.', 'The gun is taking a coffee break. I am not.',
      'I am on empty. The situation is still full.', 'Reloading before this gets even more embarrassing.', 'I need a fresh mag and a fresh audience.', 'This is the part where you give me space.', 'Ammo is a finite resource. So is my patience.',
      'I thought I had more rounds. I was optimistic.', 'One sec. I have a mechanical issue with your face.', 'Reloading. Stop advancing for theatrical reasons.', 'I am putting fresh rounds where the old ones were.', 'Mag seated. Manners still optional.',
      'I would run, but I am busy reloading.', 'This weapon and I need couples counseling.', 'Crap. New magazine, same mess.', 'Ammunition acquired. Confidence restored.', 'All right, gun. We are back on speaking terms.'
    ],
  },
  {
    name: 'Taking damage',
    common: ["I'm hit!", 'Ouch!', 'Oof!', 'Taking fire!', 'Shit, that hurt!', 'That got me!', 'Need a patch!', 'Armor is gone!', 'I felt that!', 'Son of a bitch!'],
    unique: [
      'That was not part of the plan.', 'My vest just filed a complaint.', 'Okay, that one had excellent timing.', 'I am fine. The jacket is less fine.', 'Pain detected. Sarcasm still operational.',
      'Somebody is getting very brave.', 'That grazed me. I am choosing to be offended.', 'I would like fewer bullets in my vicinity.', 'Was that supposed to hurt? Because, rude.', 'My armor is having a difficult day.',
      'I am leaking confidence over here.', 'That stung. You get one point.', 'I have had gentler traffic accidents.', 'All right, you have my attention now.', 'I am going to remember that. Briefly.',
      'That hit came with a side of bad manners.', 'I can still move. I can still complain.', 'Somebody check my vest. It sounds upset.', 'That was close enough to be personal.', 'I am still standing. You should reconsider.',
      'My health bar is making a suggestion.', 'I need a medkit and a better neighborhood.', 'I caught one. The rest can miss.', 'That is going to leave a mark on my report.', 'You hit me. Enjoy this rare achievement.',
      'My vest took the hit. My ego took notes.', 'I am taking fire from every bad direction.', 'A little warning would have been nice.', 'I am still in this. That must be frustrating.', 'I did not consent to that bullet.',
      'Okay, that one got through. Impressive and annoying.', 'I am not made of armor. Just mostly attitude.', 'The pain is temporary. The comeback is scheduled.', 'Keep shooting. You are making this personal.', 'I felt that in places I had not named.',
      'Somebody owes me a new shirt.', 'This is why I hate surprise parties.', 'That got past the vest. Bad form.', 'I am hurt, not impressed.', 'If I fall, I am taking you with me.',
      'The bad news is I am hit. The good news is I am angry.', 'Armor down. Mouth still running.', 'Not my best day, still your worst one.', 'I am going to need a medic and a minute.', 'That bullet had a very rude destination.',
      'You can stop now. I have learned nothing.', 'Shit, that was a clean shot.', 'I am bruised, annoyed, and fully available.', 'That hurt more than my last parking ticket.', 'The vest worked. My nerves did not.'
    ],
  },
  {
    name: 'Takedowns',
    common: ['Die, die, die!', 'Target down!', 'Got one!', "That's another!", 'Eat lead!', 'Threat neutralized!', 'One less!', 'Stay down!', 'Nice try!', 'Down you go!'],
    unique: [
      'That was a short career.', 'You are officially off the schedule.', 'Problem solved. Noise reduced.', 'They picked the wrong person to annoy.', 'One less gun pointed at me.',
      'I would say good fight, but I would be lying.', 'That target is taking an unscheduled nap.', 'I call that a firm disagreement.', 'Well, that escalated in my favor.', 'And the crowd goes cautiously silent.',
      'I am billing the city for cleanup.', 'That was the express route to regret.', 'You are no longer a threat. You are paperwork.', 'That one is done. Who is next?', 'I would offer a rematch. I would not attend.',
      'That is what happens when you skip the exit interview.', 'Their backup plan needs a backup plan.', 'I hope someone was taking notes.', 'Nobody move. I am enjoying the quiet.', 'Another bad decision, professionally handled.',
      'Turns out you were not bulletproof.', 'That was a surprisingly quick conversation.', 'Your crew is down a very loud member.', 'The street just got less complicated.', 'I have a talent for ending meetings.',
      'That one is out of the argument.', 'Everybody gets one chance. You used yours.', 'I came, I saw, I made it awkward.', 'You can tell your friends I said nothing.', 'Nice armor. Shame about the owner.',
      'I believe that concludes the demonstration.', 'Target down. Ego intact.', 'The city thanks me. It will not say so.', 'You made a strong impression. Briefly.', 'I am not proud of that. I am effective.',
      'One less problem, and a lot less shouting.', 'Good news: I found the weak point.', 'I do not do warning labels. I do results.', 'That is one way to lose an argument.', 'I hope that was not the team captain.',
      'The alley is mine again. For now.', 'Cleanup on aisle bad decision.', 'That went better than your plan.', 'You are now part of the scenery.', 'I am starting to understand why they hired me.',
      'Well, shit. That actually worked.', 'Your aim was better than your exit strategy.', 'That was my polite version.', 'One more hostile attitude corrected.', 'I am keeping the receipt for that one.'
    ],
  },
  {
    name: 'Combat callouts',
    common: ['Get down!', 'Move!', 'Incoming!', 'Stay sharp!', 'On me!', 'Go, go, go!', 'Keep moving!', 'Watch your six!', 'Take cover!', 'Not today!'],
    unique: [
      'Heads up! The street is getting loud.', 'Break left. I am improvising on the right.', 'This block has terrible hospitality.', 'I see movement by the cars.', 'Do not stand in the glowing part.',
      'There is no safe lane. Pick the least bad one.', 'We are surrounded. Good, fewer directions to check.', 'That corner is about to get interesting.', 'Keep your head down and your standards low.', 'I have eyes on the target. And a headache.',
      'They are pushing from the avenue!', 'Get behind something with better odds.', 'This is a terrible place for a meeting.', 'Someone is flanking. I am not impressed.', 'Watch the windows. The city has opinions.',
      'I am moving. Anyone still here is making a choice.', 'Cover that side before it gets ideas.', 'I heard a click. Nobody relax.', 'Stay close. The street is full of surprises.', 'They are trying to pin us down. Cute.',
      'Move now. The tactical window is closing.', 'I am going to need a better angle.', 'That car is not cover. It is a suggestion.', 'We have company. They brought poor judgment.', 'This fight is getting crowded. Make room.',
      'Keep pressure on them. Let them panic first.', 'There is a drone overhead. Wave if you like paperwork.', 'Metro-Sec is on the way. We should be elsewhere.', 'That siren is not for decoration.', 'The alley is blocked. Plan B has wheels.',
      'I am taking the long way around. It has fewer bullets.', 'We need to move before the whole district notices.', 'The roofline is clear. The street is not.', 'Whoever planned this forgot the part about cover.', 'That was not thunder. Keep your eyes open.',
      'Stay low. The cameras are already judgmental.', 'I have a bad feeling about that unmarked van.', 'The crossfire is getting personal.', 'Check your corners. They are not checking themselves.', 'This neighborhood has a serious security problem.',
      'They brought a lot of friends. How thoughtful.', 'Do not chase the decoy. It has better cardio.', 'We are on borrowed time and borrowed ammo.', 'That exit is clear. I checked with my optimism.', 'I am moving to cover. Try not to miss me.',
      'Sirens behind us, bullets ahead. Typical commute.', 'The street is hot. Keep it that way.', 'That was not in the briefing. Shit.', 'I am not trapped. I am aggressively inconvenienced.', 'Keep your cool. Mine is somewhere nearby.'
    ],
  },
];

const commonRepeatCount = 5;
const linesByVoice = groups.map((group) => {
  const lines = [...group.unique, ...group.common.flatMap((line) => Array(commonRepeatCount).fill(line))];
  if (group.unique.length !== 50 || lines.length !== 100) {
    throw new Error(`${group.name} must contain 50 unique lines plus 50 repeated slots.`);
  }
  return { ...group, lines };
});

function formatSection(name, label) {
  let id = 0;
  const out = [`## ${name} — ${label} (500 combat lines)`, ''];
  for (const group of linesByVoice) {
    out.push(`### ${group.name} (100 lines)`, '');
    for (const line of group.lines) out.push(`${++id}. ${line}`);
    out.push('');
  }
  if (id !== 500) throw new Error(`${name} has ${id} lines instead of 500.`);
  return out.join('\n');
}

const markdown = [
  '# Player Combat Voice Lines',
  '',
  'GraveGain 3dD player barks. The default player name is User. Ash is the male OpenAI voice preset; Marin is the female preset. Lines are first-person combat callouts with dry action-hero timing and profanity. Each category has 50 authored lines plus 50 extra slots for its common callouts, so frequent barks are separately recorded multiple times.',
  '',
  'The 1,000 OpenAI TTS clips are stored in `games/gravegain3dD/audio/player-voice-lines/clips/`. The game requests one clip on a firing, reload, hit, or takedown event and does not preload the full bank. Preview Ash and Marin in [Ash preview](voice-audio/ash-preview.mp3) and [Marin preview](voice-audio/marin-preview.mp3); download the [full clip archive](voice-audio/player-combat-voice-clips.zip).',
  '',
  formatSection('Ash', 'Male Voice'),
  formatSection('Marin', 'Female Voice'),
].join('\n');

await fs.writeFile(outputPath, `${markdown}\n`, 'utf8');
process.stdout.write('Wrote 500 combat lines for Ash and 500 for Marin.\n');
