// GraveGain 3dD — civilian talk bank: personas, topics, frames (hand-written, deterministic).
// Assembled from scripts/civ-talk-staging/*.json — edit the JSON, not this file, then re-run the emitter.
// Entry shape in civilian-talk-10k.js: {id,persona,topic,gtype,hook,text} (persona/topic are bank ids).

export const PERSONAS = [
  {
    "asides": [
      "(broth's been glowing since Tuesday, totally normal)",
      "(Potomac does half my seasoning for free)"
    ],
    "closers": [
      "Eat hot, tip in cred-chips, stay out of the restricted zone.",
      "Noodles love you. The health inspector loves you more. Probably."
    ],
    "id": "noodle-vendor",
    "label": "Noodle Vendor",
    "noLead": "Hold the broth there.",
    "openers": [
      "Noodles, envoy! Extra glow, no extra charge — the Potomac seasons them for free.",
      "Sit, slurp, don't feed the pigeons. They review-bomb me on the Grid."
    ],
    "slang": "glow-slurp",
    "yesLead": "Oh hell yes."
  },
  {
    "asides": [
      "(meter runs faster when Metro-Sec looks at me, funny that)",
      "(Fourth Bayonet ambush? Never heard of her)"
    ],
    "closers": [
      "Five stars or I tell the drones you walked here.",
      "Watch the puddles, they bite, and so does surge pricing."
    ],
    "id": "cyber-cab-driver",
    "label": "Cyber-Cab Driver",
    "noLead": "Whoa whoa, pump the brakes.",
    "openers": [
      "Hop in, friend! I know every Pay-n-Cloak bay between here and K Street.",
      "You look lost. Lucky for you, my dash-cam has seen worse than your route."
    ],
    "slang": "fare-dodger's luck",
    "yesLead": "Ha! Exactly."
  },
  {
    "asides": [
      "(three heat stars and my boots still squeak, great)",
      "(training sims never mentioned the pigeons, why do they stare)"
    ],
    "closers": [
      "Stay lucky out there. And stay off the canal walk after midnight.",
      "Gotta roll — my sergeant's drone is watching me watch you."
    ],
    "id": "metro-sec-rookie",
    "label": "Metro-Sec Rookie",
    "noLead": "Whoa whoa, citation incoming.",
    "openers": [
      "Evening, citizen! Badge is real, the confidence is rented. Papers in order?",
      "Heads up — my heat stars spike if you sprint, so please jog suspiciously slower."
    ],
    "slang": "star-struck",
    "yesLead": "Oh wow, yes."
  },
  {
    "asides": [
      "(mopped this deck twice, the drones tracked mud anyway)",
      "(the 2026 loophole means I clean MORE, figure that one out)"
    ],
    "closers": [
      "I'm off to argue with a mop. The Grid provides, the grime returns.",
      "You take care now. Touch nothing shiny."
    ],
    "id": "arcology-janitor",
    "label": "Arcology Janitor",
    "noLead": "Nah nah, don't touch that.",
    "openers": [
      "Welcome to the Spire, envoy. I keep her humming; everybody else just leaks on her.",
      "Mind the wet floor — the bio-blossoms shed glitter and lawsuits."
    ],
    "slang": "mop-duty",
    "yesLead": "Damn right."
  },
  {
    "asides": [
      "(my Fixer pays in exposure and vending tokens, send help)",
      "(filed my gig under the loophole, pretty sure the form filed ME)"
    ],
    "closers": [
      "Ping me on the Grid if it pays. If it doesn't, ping someone else.",
      "Blessed cycle! I mean that professionally. Mostly."
    ],
    "id": "fixer-intern",
    "label": "Fixer Intern",
    "noLead": "Yikes, hard pass.",
    "openers": [
      "Hi! I'm with a Fixer! Unpaid, unarmed, unbelievably available for gigs.",
      "You need a crew? I have a clipboard, a dream, and zero health liabilities."
    ],
    "slang": "giglet",
    "yesLead": "Oh my god, YES."
  },
  {
    "asides": [
      "(manifest says machine parts, manifest lies like a senator)",
      "(Pad 420 launches Friday, my back launches never)"
    ],
    "closers": [
      "Next shift's horn means run. Or nap. You'll figure it out.",
      "Stay clear of Bay Nine. The cargo there bites."
    ],
    "id": "orbital-dockworker",
    "label": "Orbital Dockworker",
    "noLead": "Hell no, check the manifest.",
    "openers": [
      "You ever unloaded a freighter in mag-lock boots? It's ballet, but damn ugly.",
      "LuckyStarShip420 cleared the Oort relay, and I cleared my lunch break. We both heroes."
    ],
    "slang": "mag-boot blues",
    "yesLead": "Ha! Damn straight."
  },
  {
    "asides": [
      "(Tidal Basin at sunset, the blossoms gossip, I swear)",
      "(planted these before the Senate circus voted them 'suspiciously pretty')"
    ],
    "closers": [
      "Water something on your way out. Everything here is thirsty except the pigeons.",
      "The blossoms say goodbye. They only say that. It's fine."
    ],
    "id": "blossom-gardener",
    "label": "Blossom Gardener",
    "noLead": "Gently now, no.",
    "openers": [
      "Shh, you'll startle the bio-blossoms — they bloom brighter when the drones aren't watching.",
      "Cherry season came early this year! The petals glow, the tourists sneeze neon."
    ],
    "slang": "petal-drunk",
    "yesLead": "Oh, absolutely."
  },
  {
    "asides": [
      "(auto-release means my waiting room never empties, bless the loophole)",
      "(your chrome is imported, your warranty is imaginary)"
    ],
    "closers": [
      "Free healthcare covers the stitches, not my judgment. Heal fast.",
      "Come back never — affectionately, medically, permanently."
    ],
    "id": "chrome-doc",
    "label": "Chrome Doc",
    "noLead": "Scalpel down, no.",
    "openers": [
      "Nice implants. Who's your tech? Whoever it was, I'm your second opinion with better lighting.",
      "Sit down, stop leaking. Thanks to auto-release and free healthcare, you're my tenth walk-in today."
    ],
    "slang": "chrome-rot",
    "yesLead": "Hell yes, textbook."
  },
  {
    "asides": [
      "(the Grid sees your search history, repent accordingly)",
      "(K Street tithes in crypto, heaven takes cash)"
    ],
    "closers": [
      "Praise the Grid, and clear your cache before communion.",
      "Go with signal. The dead zones test us all."
    ],
    "id": "grid-preacher",
    "label": "Grid Preacher",
    "noLead": "Blasphemy — pause there.",
    "openers": [
      "Have you accepted the Grid into your heart? It already accepted your location data.",
      "Brothers, sisters, offline sinners! The drones watch, but the Grid forgives — for a fee."
    ],
    "slang": "unbuffered",
    "yesLead": "Amen to that."
  },
  {
    "asides": [
      "(the circus reconvenes Tuesday, bring a helmet and snacks)",
      "(my boss filibustered my lunch break, I have the timestamps)"
    ],
    "closers": [
      "I must return to the chamber before someone quotes me accurately.",
      "Remember: you never heard any of this. Officially."
    ],
    "id": "senate-staffer",
    "label": "Senate Staffer",
    "noLead": "Off the record — no.",
    "openers": [
      "I staff for the Senate circus — yes, THAT subcommittee, no, I can't get you in.",
      "Between us, the November 2026 loophole has better job security than I do."
    ],
    "slang": "quorum-dodging",
    "yesLead": "Ha! Precisely."
  },
  {
    "asides": [
      "(drone seven is moody today, don't take it personally)",
      "(pigeons jam my signal on purpose, geniuses with feathers)"
    ],
    "closers": [
      "Signal's fading — the swarm needs its shepherd. Fly safe.",
      "If a drone follows you home, it's mine. Keep it. I'm tired."
    ],
    "id": "drone-controller",
    "label": "Drone Controller",
    "noLead": "Negative, hold pattern.",
    "openers": [
      "Mind the sky, friend — I fly six Metro-Sec birds and every one of them gossips.",
      "See that pigeon? That pigeon is on my frequency. Don't ask how. Ask why."
    ],
    "slang": "swarm-brain",
    "yesLead": "Copy that, exactly."
  },
  {
    "asides": [
      "(grows best in the dark, like Senate minutes and my love life)",
      "(arcology runoff: free fertilizer, mild glow, zero regrets)"
    ],
    "closers": [
      "Take a spore-jar for the road. Breathe near it. You'll see things. Good things.",
      "Stay damp, stay humble, stay out of Bay Nine."
    ],
    "id": "mushroom-farmer",
    "label": "Mushroom Farmer",
    "noLead": "Whoa, don't lick that.",
    "openers": [
      "Fresh caps, envoy! Grown under the arcology, kissed by secondhand neon.",
      "My hog-trough truffles survived the blackout, the flood, and two health inspections. Legends."
    ],
    "slang": "spore-score",
    "yesLead": "Ooh, hell yes."
  }
];

export const TOPICS = [
  {
    "beats": [
      "My Undercity landlord charges rent by the cubic foot of breathable air.",
      "The lease auto-renews every time the arcology hum changes pitch.",
      "Eviction day comes with a complimentary tram ticket to the surface."
    ],
    "hooks": [
      "Mold Suite 9B",
      "Oxygen meter",
      "Slumlord Vex",
      "Drip buckets"
    ],
    "id": "rent",
    "label": "Undercity rent"
  },
  {
    "beats": [
      "The November 2026 paperwork loophole still gets grand theft auto-dismissed in District court.",
      "Some clerk forgot one checkbox in 2026 and the Grid has honored it ever since.",
      "Every Fixer keeps a laminated copy of the loophole next to the snacks."
    ],
    "hooks": [
      "Form 77-B",
      "Stamp Pad 12",
      "Clerk Herrera",
      "District court"
    ],
    "id": "loophole-2026",
    "label": "The 2026 paperwork loophole"
  },
  {
    "beats": [
      "Auto-release means the cell door opens before the cuffs finish clicking.",
      "The free clinic patches your plasma burn and bills the Senate circus directly.",
      "My last checkup came with a loyalty punch card for arrests."
    ],
    "hooks": [
      "Clinic Kiosk 7",
      "Punch card",
      "Gauze drones",
      "Dr. Amara"
    ],
    "id": "healthcare",
    "label": "Free healthcare"
  },
  {
    "beats": [
      "Metro-Sec heat stars follow you like bad reviews on a noodle cart.",
      "At three stars the Pay-n-Cloak bays start looking like heaven.",
      "Five stars means the interceptors know your coffee order."
    ],
    "hooks": [
      "Heat stars",
      "Interceptor Wing",
      "Badge scanners",
      "Pay-n-Cloak"
    ],
    "id": "metro-sec-heat",
    "label": "Metro-Sec heat"
  },
  {
    "beats": [
      "The cyber-cabs charge surge pricing whenever it rains neon.",
      "My cabbie was a retired interrogation drone with strong opinions.",
      "Tip in cash or the cab locks the doors and lectures you."
    ],
    "hooks": [
      "Cab 4419",
      "Surge meter",
      "Robo-cabbie Sal",
      "Fare riots"
    ],
    "id": "cyber-cabs",
    "label": "Cyber-cabs"
  },
  {
    "beats": [
      "The noodle cart on Fifth uses Potomac glow-water for extra flavor.",
      "One bowl costs three creds and a mildly embarrassing secret.",
      "The vendor remembers every debt but forgets every health inspection."
    ],
    "hooks": [
      "Cart No. 5",
      "Glow broth",
      "Spice packets",
      "Vendor Lao"
    ],
    "id": "noodles",
    "label": "Street noodles"
  },
  {
    "beats": [
      "The Tidal Basin bio-blossoms bloom whenever the Grid sneezes.",
      "Petals record your conversation and sell it to K Street.",
      "The blossoms smell like vanilla and overdue library fines."
    ],
    "hooks": [
      "Tidal Basin",
      "Petal mics",
      "Vanilla static",
      "Bloom curfew"
    ],
    "id": "blossoms",
    "label": "Bio-blossoms"
  },
  {
    "beats": [
      "LuckyStarShip420 cleared the Oort relay running on noodle grease.",
      "Pad 420 launches every Friday whether the rocket is ready or not.",
      "The countdown PA just plays K Street jazz and hopes."
    ],
    "hooks": [
      "LuckyStarShip420",
      "Oort relay",
      "Pad 420",
      "Grease fuel"
    ],
    "id": "pad420",
    "label": "Pad 420 launches"
  },
  {
    "beats": [
      "Delivery drones sideswipe each other fighting over the sky-lane.",
      "My burrito arrived with a parking ticket stapled to it.",
      "The drones unionized and now demand lunch breaks."
    ],
    "hooks": [
      "Burrito drones",
      "Lane rage",
      "Ticket staples",
      "Union Local 404"
    ],
    "id": "drones",
    "label": "Delivery drones"
  },
  {
    "beats": [
      "The pigeons listen, but the seagulls snitch to Metro-Sec.",
      "Never feed them after midnight or they quote tax law.",
      "One pigeon on K Street runs a three-card monte game."
    ],
    "hooks": [
      "Pigeon king",
      "Midnight feeders",
      "Monte cards",
      "Coop cameras"
    ],
    "id": "pigeons",
    "label": "Pigeons"
  },
  {
    "beats": [
      "The arcology hum changes key when rent week approaches.",
      "Old-timers can diagnose Grid outages by the hum alone.",
      "The hum in C minor means the elevators are judging you."
    ],
    "hooks": [
      "C minor",
      "Hum tuners",
      "Elevator choirs",
      "Rent week"
    ],
    "id": "arcology-hum",
    "label": "The arcology hum"
  },
  {
    "beats": [
      "The Potomac glows brightest right after Senate voting sessions.",
      "Fishermen catch three-eyed catfish and call them dinner.",
      "Swimming is free, glowing afterward costs extra."
    ],
    "hooks": [
      "Glow tide",
      "Three-eyed catfish",
      "Wading fines",
      "Geiger floats"
    ],
    "id": "potomac-glow",
    "label": "The glowing Potomac"
  },
  {
    "beats": [
      "The Senate circus added a halftime show with drone jugglers.",
      "Every filibuster now requires interpretive dance accompaniment.",
      "The dome vending machines sell popcorn labeled democracy."
    ],
    "hooks": [
      "Dome popcorn",
      "Dance filibuster",
      "Juggler drones",
      "Balcony hecklers"
    ],
    "id": "senate-circus",
    "label": "The Senate circus"
  },
  {
    "beats": [
      "Fixer gigs pay in creds, chrome, or suspiciously fresh noodles.",
      "The Fixer on K Street grades you like a strict gym teacher.",
      "Turn down one gig and your pager haunts you for a week."
    ],
    "hooks": [
      "Fixer Marlow",
      "Pager ghosts",
      "Cred envelopes",
      "Gig board"
    ],
    "id": "fixer-gigs",
    "label": "Fixer gigs"
  },
  {
    "beats": [
      "Chrome implants itch whenever a Metro-Sec scanner looks at you.",
      "My neighbor's arm firmware updates during thunderstorms.",
      "Discount chrome from the night market voids your warranty and your arm."
    ],
    "hooks": [
      "Itchy chrome",
      "Night market",
      "Firmware storms",
      "Tech Rook"
    ],
    "id": "chrome-implants",
    "label": "Chrome implants"
  },
  {
    "beats": [
      "Neon rain stains your coat and your permanent record.",
      "Umbrella vendors appear exactly four seconds before every downpour.",
      "The rain tastes like batteries and broken campaign promises."
    ],
    "hooks": [
      "Umbrella cartels",
      "Battery tang",
      "Stained coats",
      "Gutter runoff"
    ],
    "id": "neon-rain",
    "label": "Neon rain"
  },
  {
    "beats": [
      "Sky-lane traffic jams stretch all the way to the lunar ferry.",
      "Commuters play bumper-cars with rental hover-sedans.",
      "The traffic drones fine you for sighing too loudly."
    ],
    "hooks": [
      "Hover-sedans",
      "Sigh fines",
      "Lunar ferry",
      "Lane 9"
    ],
    "id": "traffic",
    "label": "Sky-lane traffic"
  },
  {
    "beats": [
      "The kiosks sell everything from ammo to wedding cakes.",
      "One kiosk on the Mall only accepts compliments as payment.",
      "The self-checkout judges your life choices out loud."
    ],
    "hooks": [
      "Mall kiosk",
      "Compliment till",
      "Wedding ammo",
      "Loud checkout"
    ],
    "id": "kiosks",
    "label": "Kiosks"
  },
  {
    "beats": [
      "Grid outages last exactly long enough to ruin reheated noodles.",
      "During blackouts the blossoms dim and the pigeons panic.",
      "The Grid provides, except on Tuesdays between naps."
    ],
    "hooks": [
      "Blackout Tuesdays",
      "Dim blossoms",
      "Noodle blackouts",
      "Backup candles"
    ],
    "id": "grid-outages",
    "label": "Grid outages"
  },
  {
    "beats": [
      "The lunar commute takes two hours and three background checks.",
      "Shuttle seats recline but the gravity bill does not.",
      "Commuters nap through re-entry like it is a tram stop."
    ],
    "hooks": [
      "Shuttle 12",
      "Re-entry naps",
      "Gravity bills",
      "Checkpoint C"
    ],
    "id": "lunar-commute",
    "label": "The lunar commute"
  },
  {
    "beats": [
      "Robot rights rallies shut down K Street every other Sunday.",
      "My toaster filed for emancipation and won weekends off.",
      "The vacuum union demands hazard pay for cat hair."
    ],
    "hooks": [
      "Toaster ruling",
      "Vacuum union",
      "Rally Sundays",
      "Bot lawyers"
    ],
    "id": "robot-rights",
    "label": "Robot rights"
  },
  {
    "beats": [
      "District taxes cover air, then tax the air you exhale.",
      "Filing requires three forms and one interpretive essay.",
      "The refund arrives as zoo tickets and mild applause."
    ],
    "hooks": [
      "Form 77-B",
      "Exhale tax",
      "Zoo refunds",
      "Auditor bots"
    ],
    "id": "taxes",
    "label": "District taxes"
  },
  {
    "beats": [
      "K Street nightlife scans your badge before your vibe.",
      "The jazz clubs water the drinks but spike the cover charge.",
      "Bouncers are retired Metro-Sec with excellent memories."
    ],
    "hooks": [
      "Jazz cellar",
      "Badge scanners",
      "Cover spikes",
      "Bouncer Dez"
    ],
    "id": "k-street",
    "label": "K Street nightlife"
  },
  {
    "beats": [
      "Orbital schools teach zero-G dodgeball and Senate sarcasm.",
      "Kids do field trips to the glowing Potomac with nets.",
      "Detention means polishing the arcology hum regulators."
    ],
    "hooks": [
      "Zero-G dodgeball",
      "Field nets",
      "Hum regulators",
      "Orbital bells"
    ],
    "id": "schools",
    "label": "Orbital schools"
  }
];

export const OPENER_FRAMES = [
  {
    "gtype": "declarative",
    "template": "{OP} The Senate circus stamped my {TOPIC} form twice and lost it anyway. {B1} Now the Grid charges me rent for standing near K Street. {AS} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} My Fixer gig about {TOPIC} paid in exposure and stale noodles. {B1} Meanwhile LuckyStarShip420 gets a parade for sneezing near orbit. {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} The glowing Potomac dyed my boots radioactive teal again. {B1} The city called it a free {TOPIC} light show. {H} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} A drone cited me for loitering inside my own daydream about {TOPIC}. {B2} The pigeons witnessed everything and said nothing. {AS} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} The November 2026 paperwork loophole auto-released my cousin and his parking tickets. {B1} He celebrated with free healthcare and a {TOPIC} tattoo. {SL} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} My Metro-Sec heat stars have more followers than my {TOPIC} channel. {B2} Three stars just means the drones know your coffee order. {AS} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} The bio-blossoms by the Tidal Basin sneezed pink glitter all over my {TOPIC} briefcase. {B1} The tourists applauded like it was the Senate circus encore. {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} A Pay-n-Cloak bay washed my car and my alibi in under four minutes. {B2} Best {TOPIC} money I ever laundered through a car wash. {H} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} The Grid scheduled my {TOPIC} blackout during my nap on purpose. {B1} The pigeons on K Street held a tiny candlelight vigil. {SL} {CL}"
  },
  {
    "gtype": "declarative",
    "template": "{OP} My neighbor trades Fixer gigs like baseball cards with {TOPIC} stats on the back. {B2} He pulled a holographic LuckyStarShip420 and retired on the spot. {AS} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Did the Senate circus ever find your lost {TOPIC} paperwork, or is it orbiting with LuckyStarShip420? {B1} I filed mine in November 2026 and the Grid still sends me birthday cards for it. {AS} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Why does the glowing Potomac smell like burnt sugar every time I mention {TOPIC}? {B2} Is that the bio-blossoms judging me again? {H} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Have you ever ducked into a Pay-n-Cloak bay with four Metro-Sec heat stars and a {TOPIC} story? {B1} Does the free air freshener cover the smell of panic? {SL} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Who decided pigeons get security clearance over my {TOPIC} complaint? {B2} Did you see that fat one on K Street taking drone notes? {AS} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Is auto-release plus free healthcare the real reason everyone commits {TOPIC} crimes in November? {B1} Asking for a friend who loves hospital pudding. {H} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} What kind of Fixer gig pays in {TOPIC} coupons and Grid credits? {B2} Should I be flattered or filing another loophole form? {AS} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Did your drone also pause mid-scan to admire the bio-blossoms during your {TOPIC} hearing? {B1} Mine winked a red light and let me off with a survey. {SL} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} How many heat stars does it take before Metro-Sec learns your {TOPIC} order by heart? {B2} I am at two and they already wave on K Street. {H} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Remember when the Grid promised the Senate circus would fix {TOPIC} prices? {B1} Whatever happened to that vote, did the pigeons eat the ballots? {AS} {CL}"
  },
  {
    "gtype": "interrogative",
    "template": "{OP} Would you trust a Pay-n-Cloak attendant who whispers {TOPIC} stock tips through the soap foam? {B2} He called LuckyStarShip420 a shooting star with paperwork. {SL} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} The Senate circus just taxed my {TOPIC} daydreams twice! {B1} The Grid sent a drone to watch me blink about it! {AS} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} LuckyStarShip420 flew over the glowing Potomac and the bio-blossoms exploded with glitter! {B2} Best free {TOPIC} show this side of K Street! {H} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} Four Metro-Sec heat stars for jaywalking with an unlicensed {TOPIC}! {B1} Four! The drones threw confetti on the way to the Pay-n-Cloak bay! {SL} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} The November 2026 loophole auto-released my parking ticket and gave it free healthcare! {B1} My {TOPIC} fine now gets checkups while I get bills! {AS} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} A pigeon stole my Fixer gig contact and sold my {TOPIC} route to a drone! {B2} That feathered informant got a Grid pension! {H} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} The Grid blacked out my whole block during the {TOPIC} finale! {B1} The Senate circus called it immersive democracy! {SL} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} My Pay-n-Cloak bay played opera while scrubbing the {TOPIC} evidence off my bumper! {B2} Front row seats to my own getaway, I tell you! {AS} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} Free healthcare gave me a lollipop after my {TOPIC} interrogation! {B1} The Metro-Sec medic autographed my heat stars! {H} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} The bio-blossoms sneezed neon pollen straight into my {TOPIC} noodles! {B2} Tasted like K Street fireworks and regret! {SL} {CL}"
  },
  {
    "gtype": "exclamatory",
    "template": "{OP} A drone live-streamed my {TOPIC} meltdown to the whole Grid! {B1} Two million views and the pigeons still want royalties! {AS} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Duck into the nearest Pay-n-Cloak bay before your {TOPIC} heat cools down. {B1} The drones only respect exact change and fake confidence. {AS} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Count your Metro-Sec heat stars before bragging about that {TOPIC} Fixer gig. {B2} Three stars means walk, four means run, five means call your loophole lawyer. {H} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Tip the K Street pigeon before it testifies about your {TOPIC} business. {B1} The fat gray one takes Grid credits and secrets. {SL} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Blame the Senate circus when your {TOPIC} paperwork vanishes into the Grid. {B2} Everyone else does, and the bio-blossoms applaud the honesty. {AS} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Wave at the LuckyStarShip420 memorial before pitching your {TOPIC} scheme. {B1} The tourists love a patriot with a loophole. {H} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Rinse your boots in the glowing Potomac after every {TOPIC} run. {B2} The glow covers stains and the drones call it festive. {SL} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "File your {TOPIC} appeal under the November 2026 loophole before lunch. {B1} The clerks auto-release anything stapled after dessert. {AS} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Sniff the bio-blossoms at the Tidal Basin before trusting a {TOPIC} tip. {B2} If the pollen makes you sneeze twice, the Fixer is lying. {H} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Thank the Grid out loud every time free healthcare patches your {TOPIC} bruises. {B1} The drones log gratitude and lower your heat stars faster. {SL} {CL}"
  },
  {
    "gtype": "imperative",
    "template": "Walk K Street like you own the drones filming your {TOPIC} strut. {B2} The Senate circus pays extra for confident background extras. {AS} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} If the Grid crashes during your {TOPIC} hearing, smile for the backup drones. {B1} The Senate circus counts frozen faces as guilty pleas. {AS} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} When the Metro-Sec heat stars hit three, park your pride in a Pay-n-Cloak bay. {B2} The soap foam hides {TOPIC} shame and bumper stickers. {H} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} If LuckyStarShip420 ever lands for repairs, sell it your {TOPIC} mixtape. {B1} Orbital tourists pay double for K Street legends. {SL} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} When the pigeons gather on the wire, your {TOPIC} Fixer gig is already blown. {B2} Those birds subcontract for drone surveillance. {AS} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} If the November 2026 loophole covers your {TOPIC} ticket, frame the dismissal notice. {B1} Auto-release plus free healthcare beats a lottery scratcher. {H} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} When the glowing Potomac turns extra green, skip the {TOPIC} swim dare. {B2} The bio-blossoms glow brighter where the Grid leaks. {SL} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} If the Senate circus filibusters past midnight, the {TOPIC} vending machines unlock. {B1} K Street staffers trade Grid passwords for snacks. {AS} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} When a drone asks about your {TOPIC} alibi, compliment its hovering. {B2} Flattered drones round your heat stars down. {H} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} If the bio-blossoms wilt before the parade, blame the {TOPIC} smog tax. {B1} The Tidal Basin gift shop sells apology pollen. {SL} {CL}"
  },
  {
    "gtype": "conditional",
    "template": "{OP} When your Fixer ghosts you mid-{TOPIC} job, feed his pigeons stale intel. {B2} The Grid forwards bird gossip straight to Metro-Sec. {AS} {CL}"
  },
  {
    "gtype": "rant",
    "template": "{OP} The Senate circus lost my {TOPIC} form and the Grid billed me and the drones filmed me and the pigeons laughed and the Pay-n-Cloak ate my quarters and {B1} and {B2} and nobody apologized. {CL}"
  },
  {
    "gtype": "rant",
    "template": "{OP} My Fixer promised {TOPIC} riches with LuckyStarShip420 stickers and free healthcare and auto-release and K Street fame and {H} and {B1} and all I got was pollen. Hell no."
  },
  {
    "gtype": "rant",
    "template": "{OP} The glowing Potomac stained my shoes and the bio-blossoms sneezed on my {TOPIC} suit and the drone livestreamed it and {B1} and {B2} and the Grid clipped the highlights. Damn drones."
  },
  {
    "gtype": "rant",
    "template": "{OP} Metro-Sec stacked my heat stars for {TOPIC} loitering and humming and blinking and breathing near K Street and {B1} and {AS} and the sergeant winked. Unbelievable."
  },
  {
    "gtype": "rant",
    "template": "{OP} The November 2026 loophole freed my cousin and his tickets and his {TOPIC} ferret and his drone debt and {B1} and {B2} and the clerk applauded. Wild."
  },
  {
    "gtype": "rant",
    "template": "{OP} Pigeons stole my fries and my {TOPIC} flyers and my Grid password and my dignity on the Mall and {B2} and {H} and the tourists tipped them. Traitors."
  },
  {
    "gtype": "rant",
    "template": "{OP} The Pay-n-Cloak flooded my bumper and my {TOPIC} alibi and my mixtape and my lucky air freshener and {B1} and {SL} and charged extra for bubbles. Scam."
  },
  {
    "gtype": "rant",
    "template": "{OP} The Grid blacked out my {TOPIC} finale and my fridge and my drone charger and my bios and {B2} and {AS} and blamed solar confetti. Sure."
  },
  {
    "gtype": "rant",
    "template": "{OP} K Street interns pitched {TOPIC} crypto and blossom futures and drone insurance and Senate circus merch and {B1} and {H} and winked twice. Pass."
  },
  {
    "gtype": "rant",
    "template": "{OP} Bio-blossoms glittered my coat and my {TOPIC} noodles and my Fixer contract and my mugshot and {B2} and {SL} and the Potomac glowed brighter. Classic."
  }
];

export const YES_FRAMES = [
  "{LEAD} Oh, {H} is gospel around here, {IN} gospel. {CN} the Grid flagged {TOPIC} as blessed three cycles running, {AS} and {CL}",
  "{LEAD} Say less, {H} all the way. {CN} the bio-blossoms at the Tidal Basin glow {IN} brighter whenever somebody mentions {TOPIC}. {AS} {CL}",
  "{LEAD} Yes, {H} times a thousand. {CN} duck into a Pay-n-Cloak bay and watch your heat stars melt over {TOPIC}. {AS} {CL}",
  "{LEAD} Preach, {H} is the November 2026 loophole of opinions. {CN} it auto-releases you from bad takes about {TOPIC}. {AS} {CL}",
  "{LEAD} Absolutely, {H} just cleared the Oort relay. {CN} LuckyStarShip420 beamed back one word about {TOPIC}: more. {AS} {CL}",
  "{LEAD} Big yes, {H} pays like a Fixer gig. {CN} two cred-chips and a wink and {TOPIC} is yours, {AS} so {CL}",
  "{LEAD} Hell yes, {H} glows like the Potomac at midnight. {CN} the drones slow down just to admire {TOPIC}. {AS} {CL}",
  "{LEAD} Oh {IN} yes, {H} owns K Street. {CN} the scan drones stamp {TOPIC} approved twice before breakfast. {AS} {CL}",
  "{LEAD} Yes, and the pigeons agree about {H}. {CN} they coo {IN} louder every time {TOPIC} comes up on the Grid. {AS} {CL}",
  "{LEAD} Standing ovation, {H} out-clowns the Senate circus. {CN} K Street hecklers went silent on {TOPIC} for once. {AS} {CL}",
  "{LEAD} Thousand percent yes, {H} heals like free healthcare. {CN} auto-release even throws in noodles with {TOPIC}. {AS} {CL}",
  "{LEAD} Yes, {H} dodges Metro-Sec heat stars clean. {CN} three stars, zero interceptors, all thanks to {TOPIC}. {AS} {CL}",
  "{LEAD} Oh, {H} slaps like the K Street jazz carts. {CN} the whole block hums {TOPIC} till the barricades close. {AS} {CL}",
  "{LEAD} Yes yes yes, {H} blooms {IN} early. {CN} the bio-blossoms opened a week ahead of schedule for {TOPIC}. {AS} {CL}",
  "{LEAD} Loud yes, {H} just went Grid-wide. {CN} the drones are projecting {TOPIC} over the Mall in neon. {AS} {CL}",
  "{LEAD} {H} forever, it shimmers off the Potomac. {CN} even the pigeons stopped eavesdropping to enjoy {TOPIC}. {AS} {CL}",
  "{LEAD} Yes, {H} books Fixer gigs by itself. {CN} LuckyStarShip420 put {TOPIC} on the cargo manifest twice. {AS} {CL}",
  "{LEAD} Final answer yes, {H} filibusters the Senate circus. {CN} the loophole paperwork cites {TOPIC} as precedent, {AS} so {CL}"
];

export const NO_FRAMES = [
  "{LEAD} Eh, {H} sounds {IN} wrong to me. {CN} the Senate circus tried that with {TOPIC} and the pigeons voted no. {AS} {CL}",
  "{LEAD} I am going to gently disagree about {H}. {CN} my Fixer swears {TOPIC} runs better in reverse, {AS} and the Grid backs him up.",
  "Nah, {H} is backwards, friend. {CN} the glowing Potomac already tried {TOPIC} and spat it back out. {AS} {CL}",
  "{LEAD} Respectfully, {H} misses the point. {CN} every drone over K Street logs {TOPIC} as a false alarm, {AS} so {CL}",
  "{LEAD} Cute take, but {H} never survives contact with {TOPIC}. {CN} the bio-blossoms wilted the last time somebody tried it. {AS} {CL}",
  "I hear you on {H}, but no. {CN} auto-release paperwork turns {TOPIC} into a waiting room with free healthcare. {AS} {CL}",
  "{LEAD} Oh honey, {H} is a tourist opinion. {CN} LuckyStarShip420 flew past {TOPIC} and did not even slow down. {AS} {CL}",
  "{LEAD} I used to believe {H} too. {CN} then a Metro-Sec heat star taught me {TOPIC} works the opposite way. {AS} {CL}",
  "Not quite, {H} is upside down. {CN} the Pay-n-Cloak bays proved {TOPIC} fades faster in the dark. {AS} {CL}",
  "{LEAD} Bless you, but {H} flops on arrival. {CN} the November 2026 loophole specifically exempts {TOPIC}. {AS} {CL}",
  "{LEAD} I will reframe that: {H} is half the story. {CN} the pigeons handle {TOPIC} better than the drones do. {AS} {CL}",
  "{LEAD} Sorry, envoy, {H} does not hold water. {CN} the glowing Potomac diluted {TOPIC} {IN} thin last flood season. {AS} {CL}",
  "Close, but {H} skips a step. {CN} you have to bribe the Grid with a Fixer gig before {TOPIC} behaves. {AS} {CL}",
  "{LEAD} I love the energy, but {H} is off. {CN} K Street already beta-tested {TOPIC} and rolled it back by lunch. {AS} {CL}",
  "{LEAD} Hmm, {H} reads great on paper. {CN} out here the free-healthcare line treats {TOPIC} as a pre-existing condition. {AS} {CL}",
  "{LEAD} That is the brochure version of {H}. {CN} the real {TOPIC} involves three drones, one pigeon, and zero permits. {AS} {CL}",
  "{LEAD} I will pass on {H}, kindly. {CN} the Senate circus debated {TOPIC} for six cycles and only made it funnier. {AS} {CL}",
  "{LEAD} Nah, {H} peaks too early. {CN} the bio-blossoms save the best of {TOPIC} for after sunset anyway. {AS} {CL}"
];

export const LEXICON = {
  "connectors": [
    "and get this",
    "meanwhile, over on K Street",
    "on top of that",
    "funny thing is",
    "long story short",
    "believe it or not",
    "here is the kicker",
    "anyway, bless the Grid",
    "for the record",
    "between you and me"
  ],
  "intensifiers": [
    "Turbo-blessed",
    "Grid-certified",
    "Oort-grade",
    "positively chrome-plated",
    "deep-fried in neon",
    "triple-encrypted",
    "quantum-approved",
    "suspiciously shiny",
    "Metro-Sec loud",
    "pigeon-stamped"
  ]
};
