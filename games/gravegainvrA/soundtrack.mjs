export const beat = 60 / 116;

const chambers = [
  { bass: [33,33,36,31,33,40,36,31], melody: [57,0,60,0,57,0,55,52], pulse: "triangle", lead: "triangle" },
  { bass: [30,0,42,37,30,33,37,36], melody: [66,69,0,73,61,0,64,65], pulse: "square", lead: "sine" },
  { bass: [28,28,31,28,34,33,31,26], melody: [64,0,67,64,70,69,67,62], pulse: "sawtooth", lead: "triangle" },
  { bass: [36,0,31,34,36,39,31,34], melody: [72,67,63,0,70,67,0,65], pulse: "triangle", lead: "sine" },
  { bass: [35,35,38,42,35,33,31,30], melody: [66,71,74,78,76,74,71,69], pulse: "square", lead: "triangle" }
];
const hz = key => 440 * 2 ** ((key-69)/12);

export function scheduleBeat(tone, time, chapter, index, enraged, practice) {
  const track = chambers[chapter];
  const step = index % 8;
  const downbeat = index % 2 === 0;
  tone(time,downbeat?114:87,37,.18,downbeat?.16:.085);
  if (practice) {
    if (downbeat) tone(time,hz(45),hz(45),.3,.04,"triangle");
    return;
  }
  // Snare mutes while the Warden is enraged so the enrage zap owns the offbeats.
  if (!downbeat && !(chapter===2 && enraged)) {
    tone(time,430,98,.11,.05,"sawtooth");
    tone(time,2150,780,.066,.018,"square");
  }
  // Hat brightness per room: brighter in the Tithe Vault, darker below.
  const hatBright = chapter===1 ? 1.25 : chapter===2 ? .8 : 1;
  tone(time+beat*.5,2240*hatBright,630*hatBright,.047,chapter===1?.03:.021,"triangle",downbeat?-.26:.26);
  const bass = track.bass[step];
  if (bass) tone(time,hz(bass),hz(bass)*.993,.31,chapter===0?.066:.039,track.pulse);
  const melody = track.melody[step];
  if (melody) {
    const lead = hz(melody);
    const offset = chapter===1 ? beat*.25 : 0;
    tone(time+offset,lead,lead,.37,chapter===1?.065:.044,track.lead);
    if (chapter===1) tone(time+offset+beat*.5,lead,lead,.16,.018,"sine",step%2?-.56:.56);
  }
  if (chapter===2 && downbeat) {
    const upper = hz(52 + (step===4 ? 1 : 0));
    tone(time,upper,upper,.72,.024,"triangle");
  }
  if (chapter===3 && step%4===0) tone(time,hz(55),hz(55),.66,.04,"sine");
  if (chapter===4 && melody && downbeat) tone(time,hz(melody-12),hz(melody-12),.6,.032,"sine");
  if (enraged) {
    tone(time+beat*.25,1220,537,.075,.036,"square",downbeat?.36:-.36);
    tone(time+beat*.75,89,36,.09,.084);
  }
}
