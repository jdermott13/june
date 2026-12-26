// June: game data for Milestone 1 (rooms, schedule, outfits, interactions, dialogue).
// Everything June says lives here so it can be rewritten without touching the engine.
"use strict";

// ---------------------------------------------------------------- money and love
const PAY_PER_YEAR = 7000;                       // a well-paid 1956 insurance man
const PAY_PER_HOUR = PAY_PER_YEAR / (365 * 24);  // about $0.80 an hour, around the clock
const START = { money: 5, love: 15 };
const STAGES = [                                 // love 0-100, five stages (Lonely + Distant share options)
  { min: 0, name: "Lonely", tier: 0 },
  { min: 20, name: "Distant", tier: 0 },
  { min: 40, name: "Content", tier: 1 },
  { min: 60, name: "Smitten", tier: 2 },
  { min: 80, name: "Head over heels", tier: 3 },
];
const TIERS = ["Lonely and Distant", "Content", "Smitten", "Head over heels"];

const ROOM_NAMES = { kitchen: "the kitchen", dining: "the dining room", living: "the living room", bedroom: "the bedroom",
  bathroom: "the bathroom", study: "the sewing room", porch: "the front porch", backyard: "the backyard" };
const inRoom = room => (room === "porch" ? "on " : "in ") + ROOM_NAMES[room];
// outside, where the neighbours could see (22 Dec): she's always properly dressed there, and the private things stay indoors
const OUTDOORS = new Set(["porch", "backyard"]);
// unless he asks her to (person, 22 Dec): at DARE_TIER love she'll wear a private outfit outside for him, mortified, and scolds him for it
const DARE_TIER = { night: 2, lg: 3 };          // her nightie from Smitten, her lingerie from Head over heels
const OUT_HIDE = new Set(["wear", "lingerie", "underneath", "strap", "teasedance", "caress", "rummy", "undress", "model"]);

// ---------------------------------------------------------------- outfits (all 6 locked outfits)
const OUTFITS = {
  housedress: { name: "Floral house dress", night: false },
  gingham: { name: "Cherry gingham dress", night: false },
  sunday_navy: { name: "Navy Sunday dress", night: false },
  sunday_turquoise: { name: "Turquoise Sunday dress", night: false },
  nightgown: { name: "Powder blue nightgown", night: true },
  nightshirt: { name: "Nightshirt", night: true },
  // lingerie outfits (8 Dec): she wears only the set you bought her (+ garter, + chemise / robe). Never in bed.
  lingerie: { name: "Just her lingerie", night: true, lg: true, word: "slip" },
  chemise: { name: "Her sheer chemise", night: true, lg: true, neg: "A", needs: "chemise", word: "chemise" },
  robe: { name: "Her sheer robe", night: true, lg: true, neg: "B", needs: "robe", word: "robe" },
};

// ---------------------------------------------------------------- her day (June's own, shifted clock)
// [from, to) in minutes after June's midnight. The bathroom, sewing room, backyard and
// front porch joined the first four rooms on 22 Dec.
//   view/spot: where she is (rooms.py spots); anim: frames cycled while she works;
//   busy: she may playfully put things off; doing: shown when you ask where she is.
const ACTIVITIES = {
  bedtime:   { view: "bedroom_bed", spot: "bed", awake: true, doing: "in bed, waiting up for you", face: "flirty" },
  asleep:    { view: "bedroom_bed", spot: "sleep", awake: false, doing: "fast asleep" },
  breakfast: { view: "kitchen_stove", spot: "stove", anim: ["stir_A1", "stir_A2"], busy: true, doing: "making breakfast" },
  dishes:    { view: "kitchen_sink", spot: "sink", busy: true, doing: "washing up" },
  tidying:   { view: "bedroom_dresser", spot: "stand", doing: "tidying the bedroom" },
  dusting:   { view: "living_radio", spot: "stand", doing: "dusting the living room" },
  lunch:     { view: "kitchen_stove", spot: "bowl", busy: true, doing: "fixing her lunch" },
  baking:    { view: "kitchen_stove", spot: "bowl", busy: true, doing: "baking" },
  sewing:    { view: "study", spot: "sit", busy: true, doing: "sewing at her machine" },
  knitting:  { view: "living_radio", spot: "sew_B", busy: true, doing: "knitting by the radio" },
  shower:    { view: "bathroom", spot: "shower", doing: "having a quick shower" },
  freshen:   { view: "bathroom", spot: "bathmirror", doing: "freshening up at the bathroom mirror" },
  supper:    { view: "kitchen_stove", spot: "stove", anim: ["stir_A1", "stir_A2"], busy: true, doing: "cooking supper" },
  welcome:   { view: "living_couch", spot: "stand", doing: "waiting for you to come home", face: "happy" },
  dinner:    { view: "dining", spot: "sit", doing: "at the dinner table", face: "happy" },
  evening:   { view: "living_couch", spot: "sit", doing: "relaxing on the couch" },
  playful:   { view: "living_couch", spot: "sit_B", doing: "lounging on the couch" },
  getready:  { view: "bedroom_dresser", spot: "stand", doing: "getting ready for bed" },
  rummy:     { view: "living_couch", spot: "sit", doing: "playing cards with you on the couch", face: "flirty" },
  sunday:    { view: "living_couch", spot: "stand", doing: "dressed for church", face: "happy" },
};

const H = (h, m = 0) => h * 60 + m;
const WEEKDAY = [
  [H(0), H(1), "bedtime"], [H(1), H(6, 30), "asleep"], [H(6, 30), H(8), "breakfast"],
  [H(8), H(10), "dishes"], [H(10), H(11), "tidying"], [H(11), H(12), "dusting"],
  [H(12), H(13), "lunch"], [H(13), H(15, 50), "sewing"], [H(15, 50), H(16, 10), "shower"], [H(16, 10), H(17), "freshen"],
  [H(17), H(17, 30), "supper"], [H(17, 30), H(18), "welcome"], [H(18), H(19), "dinner"],
  [H(19), H(21), "evening"], [H(21), H(22, 30), "getready"], [H(22, 30), H(24), "bedtime"],
];
const SATURDAY = [
  [H(0), H(1), "bedtime"], [H(1), H(7, 30), "asleep"], [H(7, 30), H(9), "breakfast"],
  [H(9), H(12), "baking"], [H(12), H(13), "lunch"], [H(13), H(15, 50), "playful"],
  [H(15, 50), H(16, 10), "shower"], [H(16, 10), H(17), "freshen"], [H(17), H(18), "supper"], [H(18), H(19), "dinner"],
  [H(19), H(21, 30), "playful"], [H(21, 30), H(22, 30), "getready"], [H(22, 30), H(24), "bedtime"],
];
const SUNDAY = [
  [H(0), H(1), "bedtime"], [H(1), H(7), "asleep"], [H(7), H(8), "breakfast"],
  [H(8), H(12), "sunday"], [H(12), H(13), "lunch"], [H(13), H(15, 50), "knitting"],
  [H(15, 50), H(16, 10), "shower"], [H(16, 10), H(17), "freshen"], [H(17), H(18), "supper"], [H(18), H(19), "dinner"],
  [H(19), H(21), "evening"], [H(21), H(22, 30), "getready"], [H(22, 30), H(24), "bedtime"],
];

// what she wears: by June's day and time (the player can ask her to change)
function scheduledOutfit(dow, min, dayOfMonth) {
  if (min < H(6, 30) || min >= H(21)) return dayOfMonth % 2 ? "nightgown" : "nightshirt";
  if (dow === 0) return min < H(16) ? "sunday_navy" : "sunday_turquoise";
  const day = [1, 3, 5].includes(dow) ? "housedress" : "gingham";
  if (min < H(16)) return dow === 6 ? "gingham" : day;
  if (dow === 5 || dow === 6) return "sunday_turquoise";        // Friday and Saturday evenings she dresses up
  return day === "housedress" ? "gingham" : "housedress";       // freshened up for your homecoming
}
const OUTFIT_BLOCKS = [H(6, 30), H(16), H(21)];                  // a requested outfit lasts until the next of these

// ---------------------------------------------------------------- love pacing
// Each action's base love is multiplied by LOVE_RATE and eases off as love rises.
// The first LOVE_DAILY_EASY points each (June's) day come at full rate, after that at LOVE_AFTER_EASY.
// Rough target with a short daily visit: Content in about a week, Smitten in about two,
// Head over heels in about three to four. Dev mode has a fast switch for testing.
const LOVE_RATE = 0.4;
const LOVE_DAILY_EASY = 3;
const LOVE_AFTER_EASY = 0.15;

// ---------------------------------------------------------------- interactions
// b: talk | touch | give | act      tier: 0 Lonely/Distant, 1 Content, 2 Smitten, 3 Head over heels
// love: base gain (halves each repeat within 4 hours)    cost: dollars
// when(c): shows only when it makes sense. c = {act, awake, busy, sitting, inBed, back, view, room, tier, min, here, missed,
//   seen (actions done before), invite (she just made the first move), kissWoke (kissed awake in the last 15 min)}
// kissWake: marks kissWoke   clears: "invite" | "kissWoke" resets that state when used
// A line is [face, text, fx, who] or a list of those (a little scene, one beat per tap).
//   fx (space separated): hop bounce shake sway dance(her solo dance) | kiss model hips standA standB back turn |
//                         poses: hug jump gasp(A/B) mouth chest pout(A/B) cross stamp flowers bouquet smell choc chocbox
//                                slip(off the shoulders) undressA undressB undress(A/B) |
//                         tsway (tease dance: hands behind her head, hips rocking) hem (skirt-hem tease) |
//                         hearts4 notes3 sparkle bang dots zzz | fade | scene poses (hold till the fade): bend hike kneel tie wakeopen | freshen
//   who: "" for narration.
// lines: {tier: [lines]}. Her pool = the list for the highest tier <= hers PLUS the list just below it,
//   so every pool should hold 10+ lines. No line repeats until the whole pool is used, then it reshuffles
//   (shuffle bag in game.js, remembered in the save).
// situ: {busy|sitting|bed|back|night|morning|pouty|anxious|<own sits>: [lines] or {tier: [lines]}}
//   used 60% of the time (situP) when it applies; only: [situ keys] that always use their own lines.
// sits: {name: c => bool} extra situations for this action    again: lines when you repeat it a lot
// first: plays once, the first time (or {tier: scene})   fx: added to the first beat   {dress}: dress/nightie
// busyNo: may be playfully put off while she's busy    fade: fades to black after the last beat
// fadeStay: after the fade she stays in this room (AFTERGLOW_STAY, dishevelled, then FRESHEN) instead of the bedroom
// lead: lead-up scenes played after the line, before the fade (fx bend hike kneel tie: approved scene art)
const ANY = () => true;
const AWAKE = c => c.awake;
const STANDING = c => c.awake && !c.sitting && !c.inBed;
const UP = c => c.awake && !c.inBed;
const MEAL = c => ["breakfast", "lunch", "baking", "supper", "dinner"].includes(c.act);
const N = "";      // narration

const ZIPPED = ["sunday_turquoise"];   // outfits with a zipper up the back (the navy one has covered buttons)

// ================================================================ v4 (12 Dec 2026, the person's playtest): lines that fit the moment
// Every line must fit what June is doing, what she's about to do, the time of day, what she has on, and her day so
// far. The engine (game.js fits / contextBeats) uses these tables:
//   CONTEXT_RULES: a line whose words take something for granted (re) is only said when ok(c) holds.
//     c = ctxFor(): act, room, view, min (her time, minutes), tod, outfit, dayDress, nightwear, lgOut (lingerie / chemise /
//     robe), lgOnly (just her set), apron, skirt, shoes, slippers, stockings, set, sunday, cooking, busy, sitting, inBed,
//     today (what happened today: gift_flowers, fade, rummy, ... counts), seen, tier.
//   SETDOWN: she puts down what she's busy with first;  FADE_PREP: she always sees to it before a fade;
//   TODAY_LINES: now and then she brings up something from earlier today;  DAY_RECAP: "Ask about her day" opens with it.
const COOKING = ["breakfast", "lunch", "baking", "supper"];
const TOD_WORDS = { morning: "this morning", midday: "today", afternoon: "this afternoon", evening: "this evening", night: "tonight" };
Object.entries({ bedtime: "bed", asleep: "sleep", breakfast: "breakfast", dishes: "the dishes", tidying: "the bed", dusting: "the dusting",
  lunch: "lunch", baking: "the baking", sewing: "my sewing", knitting: "my knitting", freshen: "my hair", supper: "supper",
  welcome: "waiting for you", dinner: "supper", evening: "the radio", playful: "the radio", getready: "getting ready for bed",
  rummy: "cards", sunday: "church" }).forEach(([k, v]) => { if (ACTIVITIES[k]) ACTIVITIES[k].task = v; });
const LATE = c => c.min >= H(15) || c.min < H(4);
const CONTEXT_RULES = [
  // what she has on
  { re: /\b(my|old) apron\b|under the apron|apron's still on|still got my apron/i, ok: c => c.apron },
  { re: /\bmy skirt\b|the skirt go|swings her skirt/i, ok: c => c.skirt },
  { re: /\b(this|my) dress\b|got this dress|my house dress/i, ok: c => c.dayDress },
  { re: /\b(my|her|the) nightie\b/i, ok: c => c.nightwear || c.inBed },
  { re: /\b(these|my|her) shoes\b|other shoe|kicks off her shoes/i, ok: c => c.shoes },
  { re: /\bslippers\b/i, ok: c => c.slippers },
  { re: /\b(my|her) stockings\b|stockings have a run/i, ok: c => c.stockings },
  { re: /\bmy hat\b|\b(my|her) gloves\b|\bpearls\b/i, ok: c => c.sunday },
  { re: /\{dress\}|One button\. Two/, ok: c => !c.lgOnly },            // just her lingerie: no dress to lift, smooth or slip off
  { re: /\bin (just )?my (lingerie|undies|underthings)|\bin (just )?her lingerie\b/i, ok: c => c.lgOnly },
  { re: /\bmy (chemise)\b/i, ok: c => c.chemise },
  { re: /\bmy robe\b/i, ok: c => c.robe },
  { re: /\bwore something special under this|I put on \{under\}/i, ok: c => !!c.set && !c.lgOut },
  // where she is and what she's busy with
  { re: /\b(the|this|that) (pot|stove)\b|roast in\b|the roast will burn|up to my elbows|I dropped the spoon|hand me that spoon|from the spoon|my hands are all sticky/i, ok: c => c.cooking },
  { re: /\bin (my own |the )kitchen\b|out of her kitchen\b/i, ok: c => c.room === "kitchen" },
  { re: /\bat the sink\b/i, ok: c => c.view === "kitchen_sink" },
  { re: /\bthis couch\b|on the couch\?|onto the cushions/i, ok: c => c.view === "living_couch" },
  { re: /just did the dishes|these dishes/i, ok: c => c.act === "dishes" },
  { re: /The dishes!|forget the dishes|dishes can wait/i, ok: c => ["dishes", "dinner", "supper", "breakfast"].includes(c.act) },
  { re: /drop(ped)? another stitch|letting out a hem/i, ok: c => c.act === "sewing" || c.act === "knitting" },
  { re: /At the table\?/, ok: c => c.view === "dining" },
  { re: /not leaving this room|curtains are open|warm in here|looks in the window|date on the couch/i, ok: c => !OUTDOORS.has(c.room) },
  { re: /date on the couch/i, ok: c => c.view === "living_couch" },
  // the time of day
  { re: /\bthis morning\b/i, ok: c => c.min >= H(11) },
  { re: /\bgood morning\b|\bmorning,|^morning\b|morning, sleepyhead|good morning to you/i, ok: c => c.min >= H(4, 30) && c.min < H(11, 30) },
  { re: /\btonight\b|\bthis evening\b/i, ok: c => c.min >= H(5) },
  { re: /\ball afternoon\b|all day\b|about me today|missed me today|patient all day|counted the hours|kept looking at the clock/i, ok: LATE },
  { re: /\bsince breakfast\b/i, ok: c => c.min >= H(9, 30) },
  { re: /\b(before|at|through|all through) supper\b|supper('s| is) going to|supper can wait|burn supper|big supper|supper in twenty|supper's almost ready/i, ok: c => c.min >= H(9) && c.min < H(18) },
  { re: /after you go to work|again at lunch/i, ok: c => c.min < H(11) && c.dow >= 1 && c.dow <= 5 },
  { re: /\bat the office\b/i, ok: c => c.min < H(16) && c.dow >= 1 && c.dow <= 5 },
  { re: /\bthe lamp\b|lamp on|lights low|lights off|candles/i, ok: c => c.min >= H(17) || c.min < H(6) },
  { re: /\bsleep tight\b|\bgoodnight\b|\bgood night\b|kiss goodnight/i, ok: c => c.min >= H(20) || c.min < H(5) },
  { re: /\bin broad daylight|middle of the day/i, ok: c => c.min >= H(8) && c.min < H(18) },
  // her day so far
  { re: /from last time|legs are still wobbly|knees are still shaking|still blushing about earlier/i, ok: c => !!c.today.fade },
  { re: /thank you for the flowers/i, ok: c => !!c.today.gift_flowers },
];

// she puts down what she's busy with (touches, gifts, activities while she's busy): narration, before the line
// her hands are full when he asks for something: she puts it back first ({thing} / {it}); coffee goes to him instead
const PUT_DOWN_FIRST = {
  back: [
    [["happy", "Let me put the {thing} back first, darling. I'll be right there."]],
    [["bashful", "Oh! My hands are full. One moment, I'll just put {it} back."]],
    [["happy", "Wait right there. I want both hands free, so I'll put the {thing} back first."]],
    [["surprised", "With the {thing} in my hands? I'd drop {it}! Let me put {it} away."]],
  ],
  gone: [
    [["happy", "Your coffee first, darling, before I spill it."]],
    [["bashful", "Careful, it's hot! Take your coffee first."]],
  ],
};
const SETDOWN = {
  breakfast: [["neutral", "(She sets the spatula down and turns the burner low.)", "", N], ["neutral", "(She slides the pan off the heat first.)", "", N], ["neutral", "(She wipes her hands on her apron.)", "", N]],
  lunch: [["neutral", "(She puts down the butter knife.)", "", N], ["neutral", "(She sets her sandwich aside.)", "", N]],
  baking: [["neutral", "(She dusts the flour off her hands.)", "", N], ["neutral", "(She sets the mixing bowl aside.)", "", N], ["neutral", "(She licks a bit of batter off her thumb first.)", "", N]],
  supper: [["neutral", "(She sets the spoon down and turns the burner low.)", "", N], ["neutral", "(She puts the lid on the pot first.)", "", N], ["neutral", "(She wipes her hands on her apron.)", "", N]],
  dishes: [["neutral", "(She dries her hands on a dish towel.)", "", N], ["neutral", "(She shakes the suds off her hands.)", "", N]],
  sewing: [["neutral", "(She sets her sewing down in her lap.)", "", N], ["neutral", "(She pokes the needle into the pincushion.)", "", N]],
  hangwash: [["neutral", "(She drops the clothespins back in the basket.)", "", N], ["neutral", "(She pegs one last sock and dries her hands.)", "", N]],
  knitting: [["neutral", "(She sets her needles down, careful of the stitches.)", "", N], ["neutral", "(She tucks her knitting beside her.)", "", N]],
};
// before any fade to black, she always sees to what she was doing
const FADE_PREP = {
  breakfast: [["bashful", "(She turns off the stove first. Twice, to be sure.)", "", N], ["bashful", "(She slides the pan off the burner and turns the knob to off.)", "", N]],
  lunch: [["bashful", "(She puts the lid back on the jam jar first. Then she forgets lunch entirely.)", "", N]],
  baking: [["bashful", "(She takes the tray out of the oven first and sets it to cool.)", "", N], ["bashful", "(She turns the oven off and dusts the flour from her hands.)", "", N]],
  supper: [["bashful", "(She turns off the stove first. Twice, to be sure.)", "", N], ["bashful", "(She moves the pot off the burner and turns the knob to off.)", "", N]],
  dishes: [["bashful", "(She pulls the plug in the sink and dries her hands.)", "", N]],
  sewing: [["bashful", "(She sets her sewing aside, needle tucked safely in the pincushion.)", "", N]],
  hangwash: [["bashful", "(She leaves the rest of the wash in the basket.)", "", N]],
  knitting: [["bashful", "(She sets her knitting aside, careful not to drop a stitch.)", "", N]],
  dinner: [["bashful", "(She glances at the plates on the table, then pushes them aside.)", "", N]],
};
// she brings up something from earlier today (once per thing per day; tier lists like action lines)
const TODAY_LINES = {
  gift_flowers: { 0: [["happy", "(She glances over at the {flowers} you brought her and smiles.)", "", N], ["happy", "I keep looking at my {flowers}."]],
                  2: [["bashful", "I moved the {flowers} three times today. I want them where I can see them."]] },
  gift_chocolates: { 0: [["bashful", "I've eaten four of the chocolates. Five. Don't count."], ["happy", "I saved you the one with the cherry in it."]] },
  gift_note: { 0: [["bashful", "I read your note again. And again."], ["happy", "(She pats the pocket where she keeps your note.)", "", N]] },
  gift_record: { 1: [["happy", "I've played the record you brought me four times already.", "notes2"], ["happy", "I can't get the record you brought out of my head.", "notes2"]] },
  gift_perfume: { 1: [["bashful", "I'm wearing the perfume you gave me. Can you tell?"], ["bashful", "(She tilts her neck so you can smell the perfume.)", "", N]] },
  gift_bracelet: { 1: [["happy", "(She jingles the charm bracelet at you.)", "", N], ["happy", "I keep counting the charms on my bracelet."]] },
  gift_ribbon: { 0: [["happy", "I tied the ribbon on my mirror so I'd see it all day."]] },
  lingerie: { 2: [["bashful", "I can't stop thinking about the lingerie you bought me."], ["bashful", "(She goes pink, as if she's remembering the lingerie.)", "", N]] },
  fade: { 3: [["bashful", "I'm still blushing about earlier."], ["bashful", "(Her eyes drift away. She's remembering earlier, and turns pink.)", "", N],
              ["down", "I keep thinking about earlier. In the middle of everything."], ["bashful", "Every time I look at you, I think about earlier."]] },
  rummy: { 2: [["bashful", "I'm never playing cards with you again. ...Until next time."], ["bashful", "Mrs. Kowalski asked if I play cards. I nearly died."]] },
  tease: { 2: [["bashful", "I can't believe I danced like that for you earlier."], ["down", "Was my dance silly? Don't answer. ...Was it?"]] },
  dance: { 1: [["happy", "My feet still want to dance from earlier.", "notes2"]] },
  kisswake: { 1: [["happy", "I've been smiling all day, the way you woke me up."]] },
};
// "Ask about her day": she starts with what actually happened today (the first time you ask each day)
const DAY_RECAP = {
  gift_flowers: [["beaming", "The best part? My husband brought me {flowers}. I've been smiling at them all day."]],
  gift_chocolates: [["happy", "Well, I ate chocolates. Your chocolates. Not all of them."]],
  gift_note: [["bashful", "I read a certain love note about twenty times."]],
  gift_record: [["happy", "I played the new record all through the housework. Twice through.", "notes2"]],
  gift_perfume: [["bashful", "I kept smelling my own wrist. Your perfume. Is that vain?"]],
  gift_bracelet: [["happy", "I showed my bracelet to the milkman. And the grocer. And the mailman."]],
  lingerie: [["bashful", "I couldn't stop thinking about a certain present."]],
  fade: [[["bashful", "Well. Some of it was very nice."], ["down", "...You know which part."]]],
  rummy: [["bashful", "I lost at cards. Badly. Don't remind me."]],
  tease: [["bashful", "I danced for my husband. I still can't believe it."]],
  kisswake: [["happy", "It started with the nicest kisses. Every day should start like that."]],
};

// what you buy her shows up around the house (art: june_v4 props, exported as man.props). x, y = bottom left in the room.
const GIFT_PROPS = [
  { view: "dining", x: 85, y: 122, art: S => "vase_" + (S.vaseKind || "roses"), show: (S, now) => !!S.giftAt && now - (S.giftAt.flowers || -1e15) < 4 * 24 * 3600e3 },
  { view: "living_radio", x: 148, y: 97, art: "chocbox", show: (S, now) => !!S.giftAt && now - (S.giftAt.chocolates || -1e15) < 2 * 24 * 3600e3 },
  { view: "living_radio", x: 121, y: 97, art: S => "records" + Math.min(3, S.gifts.record || 0), show: S => !!S.gifts.record },
  { view: "bedroom_dresser", x: 127, y: 116, art: "perfume", show: S => !!S.gifts.perfume },
  { view: "bedroom_dresser", x: 115, y: 70, art: "ribbon", show: S => !!S.gifts.ribbon },
  { view: "bedroom_dresser", x: 150, y: 76, art: S => "notes" + Math.min(3, S.gifts.note || 0), show: S => !!S.gifts.note },
];

const ACTIONS = [
  // ================================================================ TALK
  { id: "day", b: "talk", label: "Ask about her day", tier: 0, love: 2, when: c => c.awake && (c.min >= H(12) || c.min < H(4)), lines: {
    0: [["neutral", "Oh! It was... fine. Quiet. The house is awfully big when it's just me."],
        [["bashful", "I did the wash and listened to the radio. I talked to the icebox a little."], ["bashful", "Don't laugh!", "shake"]],
        ["neutral", "Mrs. Kowalski next door waved at me today. I think she's nice. I didn't know what to say, so I waved with a dish towel."],
        [["anxious", "I tried to go to the market on my own. I got on the wrong streetcar."], ["happy", "But I found my way back! All by myself!", "bounce"]],
        ["neutral", "The milkman came early. I wasn't even dressed yet. I hid behind the door like a ninny."],
        [["anxious", "The man at the butcher's called me ma'am. Ma'am! Do I look like a ma'am?"], ["bashful", "...Don't answer that."]],
        ["neutral", "I scrubbed the kitchen floor twice. Then I sat on it and had a little cry. I'm fine now. Really."],
        [["neutral", "A salesman came to the door selling encyclopedias."], ["anxious", "I bought the letter B. I didn't know how to say no."]],
        ["neutral", "I wrote three letters home and didn't mail any of them. They all sounded so homesick."],
        [["happy", "I found a robin's nest in the hedge!"], ["neutral", "I watched it for an hour. It was the most company I've had all day."]]],
    1: [["happy", "Busy! I finished the ironing and tried a new recipe from Better Homes. Fingers crossed."],
        ["happy", "I wrote Mother a letter and told her all about you. Well, the nice parts.", "bounce"],
        [["surprised", "Oh! Guess what! The Kowalskis' cat got stuck in our maple tree!", "hop"], ["beaming", "I climbed a step-ladder and rescued it. I'm a hero now."]],
        ["neutral", "I rearranged the living room. Then I put it all back. I liked it the first way."],
        [["happy", "Mrs. Kowalski taught me to play canasta! I lost eleven times."], ["wink", "The twelfth time I let her win. On purpose. Mostly."]],
        ["happy", "I went to the market by myself and didn't get lost even once! I'm practically a city girl now.", "bounce"]],
    2: [["beaming", "Better now that you're asking. I kept thinking about you all afternoon."],
        ["wink", "I counted the hours till you came home. Then I lost count and burned the toast."],
        [["flirty", "Long. I kept looking at the clock."], ["bashful", "And at your pillow. Is that silly?"]],
        [["happy", "I practiced saying 'my husband' at the market today."], ["bashful", "The grocer must think I'm touched in the head. I said it four times.", "sway"]],
        ["happy", "I wore your old sweater while I did the dusting. It smells like you. Don't tell anyone."],
        [["happy", "I made a list of all the things I love about you."], ["bashful", "I ran out of paper.", "sway"]]],
    3: [["flirty", "Long. Every day is long until you're here. But it's worth it for this part."],
        [["happy", "I tried on every dress I own and pictured your face."], ["wink", "Then I pictured your face for the nightgowns."]],
        ["happy", "Some days I can't believe this is my life. A house, a husband, and he still asks about my day.", "hearts2"],
        [["flirty", "My day? I spent most of it thinking about tonight."], ["bashful", "Oh! Did I say that out loud?", "mouth"]],
        [["happy", "Mrs. Kowalski says newlyweds settle down after a year."], ["flirty", "I told her we'll see about that."]],
        ["flirty", "Quiet. Too quiet. I kept thinking about this morning and blushing at the laundry."]] },
    situ: {
      busy: [["neutral", "Can't you see I'm up to my elbows? ...It was nice. Ask me again at supper."],
             ["happy", "Talk to me while I work! Ask me anything. I like the sound of you in the house."]],
      night: [["sleepy", "Mmm, long. But it's ending the right way. With you."],
              ["sleepy", "My day? It's nearly over. The best part's right now."]],
      pouty: [["pouty", "My day? Lonely. Every day this week was lonely. ...But you're asking now. That's something."]],
      anxious: [["anxious", "I couldn't eat. I kept listening for the car. I'm alright. I'm alright now."]] } },

  { id: "yourday", b: "talk", label: "Tell her about your day", tier: 0, love: 2, when: AWAKE, lines: {
    0: [["neutral", "Mr. Henderson yelled again? That man. You should've told him a thing or two. ...Politely."],
        [["surprised", "A fire claim? Was anyone hurt?", "bang"], ["happy", "Oh, thank goodness."]],
        ["happy", "I don't understand a word of actuarial tables, but I love how you explain them."],
        [["neutral", "What's a deductible? No, wait, don't tell me."], ["happy", "I like it better when you just talk and I nod.", "bounce"]],
        [["surprised", "A man claimed his cow fell through his barn roof?", "gasp"], ["beaming", "How did the cow get on the roof? Ha!", "hop"]],
        ["neutral", "You ate lunch at your desk again? I'll pack you a better lunch tomorrow. With a cookie."],
        [["neutral", "The new girl at the switchboard?"], ["pouty", "...Is she pretty? Never mind. Don't tell me."]],
        ["happy", "You sound tired. Sit down and tell me all of it. I'll rub your shoulders after."],
        [["neutral", "And you said what?"], ["surprised", "To Mr. Henderson? Right to his face?", "bang"]],
        ["neutral", "Insurance sounds so complicated. I'm glad you're the smart one. I'm the pretty one. ...Am I?"]],
    1: [["happy", "I'm so proud of you. My husband, the insurance man. It sounds so important."],
        [["neutral", "And then what happened?"], ["neutral", "...", "dots"], ["beaming", "No! He did not!", "hop"]],
        [["surprised", "A raise? Maybe?", "hop"], ["beaming", "Oh, I knew they'd notice you!", "bounce"]],
        ["happy", "You closed the big policy? We're having pot roast to celebrate. With the good gravy.", "bounce"],
        ["neutral", "You should ask for a window desk. You deserve a window."]],
    2: [["flirty", "Mmm-hm. Mm-hm. ...Sorry, I stopped listening. You have very nice lips when you talk."],
        ["happy", "Tell me about your day. All of it. Even the boring parts. Especially the boring parts."],
        ["flirty", "I love it when you talk shop. You get so serious. It's very handsome."],
        ["wink", "If Mr. Henderson gives you any more trouble, you send him to me. I'll set him straight.", "hips"],
        [["happy", "Did you think about me today?"], ["beaming", "How many times? ...Only that many? I'll work on it.", "bounce"]]] } },

  { id: "cooking", b: "talk", label: "Compliment her cooking", tier: 0, love: 3, when: c => c.awake && MEAL(c), lines: {
    0: [["bashful", "Really? Mother always said my gravy was lumpy. I've been practicing."],
        ["happy", "You mean it? I was so worried the pot roast was too dry.", "bounce"],
        [["surprised", "You like it?"], ["beaming", "I'll make it every Tuesday! Forever!", "hop"]],
        ["bashful", "It's only meatloaf. But I put love in it. And ketchup."],
        [["anxious", "You're not just saying that?"], ["beaming", "You're not! Oh, goody!", "bounce"]],
        [["bashful", "The biscuits came out a little flat..."], ["happy", "You like them flat? Then they're flat on purpose.", "bounce"]],
        ["happy", "I followed the Betty Crocker book word for word. Well, I added a pinch of nutmeg. Don't tell Betty."],
        [["anxious", "Not too salty?"], ["happy", "Phew. I was so worried.", "bounce"]],
        ["bashful", "Thank you. Cooking for two is a lot nicer than cooking for one."],
        [["surprised", "Seconds already?", "hop"], ["beaming", "That's the best compliment there is!"]]],
    1: [["beaming", "Oh, stop! Well, don't stop. Say it again.", "bounce"],
        ["happy", "It's Grandma's recipe. I'll tell her you said so. She'll be insufferable."],
        ["happy", "I found the secret. It's more butter. It's always more butter."],
        ["happy", "I'm getting good, aren't I? Mrs. Kowalski asked for my casserole recipe!", "bounce"]],
    2: [["wink", "Keep that up and I'll make you pie every night of the week."],
        ["flirty", "The way to a man's heart is through his stomach. I'm halfway there.", "hips"],
        ["happy", "Next time I'll make the cherry pie. The one that made you propose."],
        ["flirty", "Mmm. Save room. Dessert is me. ...I mean pie! Pie is dessert!", "mouth"],
        ["kiss", "A kiss for the chef? I think she earned one.", "kiss"],
        ["happy", "I made it extra special. I was thinking about you the whole time I stirred."]] },
    again: [["wink", "You've said that three times now. I'm starting to think you're buttering me up."],
            ["happy", "Again? Careful, I'll start charging admission.", "bounce"]] },

  { id: "pretty", b: "talk", label: "Tell her she looks pretty", tier: 0, love: 3, when: AWAKE, lines: {
    0: [["bashful", "Me? Oh, I'm a mess. My hair's all... You really think so?"],
        [["surprised", "Pretty?", "bang"], ["bashful", "Nobody's said that to me since the church social.", "sway"]],
        ["bashful", "Oh, go on. ...No, really, go on. I could stand to hear more.", "sway"],
        [["surprised", "Me?", "gasp"], ["bashful", "You need your eyes checked, mister. ...But thank you."]],
        ["bashful", "I didn't even put my face on today. You're just being kind."],
        ["happy", "That's the nicest thing anyone's said to me all week. Well. You're the only one I've talked to all week."],
        [["bashful", "Stop it, you'll make me blush."], ["bashful", "...Too late.", "mouth"]],
        ["neutral", "Mother always said I had nice eyes and a stubborn chin. I suppose the eyes are something."],
        [["bashful", "You noticed my earrings? They were Grandma's."], ["happy", "I wasn't sure anyone would notice."]],
        ["bashful", "You always say that. ...Don't ever stop saying that."]],
    1: [["happy", "I curled my hair just for you. I'm glad somebody noticed!", "bounce"],
        ["beaming", "Do you really think so? I got this dress on sale at Woolworth's!", "model"],
        ["happy", "You're sweet. I'll tell Mrs. Kowalski my husband says I'm pretty. She'll be green.", "bounce"],
        [["happy", "Really?"], ["beaming", "Then I'm wearing this every day for the rest of my life.", "hips"]],
        ["bashful", "I used a little of the Pond's cream. Can you tell?"]],
    2: [["flirty", "Just pretty? I was going for irresistible.", "hips"],
        ["wink", "I know. I caught you looking at me over the newspaper."],
        [["flirty", "Pretty enough to kiss?"], ["kiss", "...I'll take that as a yes.", "kiss"]],
        ["flirty", "Keep talking like that and see where it gets you.", "model"],
        ["happy", "When you say it, I believe it. That's the funny thing.", "hearts2"],
        [["bashful", "You think so?", "sway"], ["flirty", "You should see me when I really try.", "hips"]]],
    3: [["flirty", "Only pretty? Hmm. Then I'll have to try harder later.", "hips"],
        ["flirty", "I put on the red lipstick. It's for you. Everything's for you.", "kiss"],
        [["wink", "Pretty? You should see what's under the apron."], ["bashful", "...I mean the dress! The dress!", "mouth"]],
        ["kiss", "You say that every day, and every day it works.", "hearts3"],
        ["flirty", "Darling, you make me feel like Marilyn Monroe. A shorter one.", "model"]] },
    situ: { sitting: [["bashful", "Even sitting here in my old apron? You're sweet."]],
      bed: [["bashful", "With my hair all flat on the pillow? You're fibbing. ...Keep fibbing."]] },
    again: [["wink", "Careful. Say it too often and I'll start believing you."],
            ["happy", "Again? You're going to give me a big head, mister.", "bounce"]] },

  { id: "reassure", b: "talk", label: "Reassure her", tier: 0, love: 3, when: AWAKE, lines: {
    0: [["bashful", "You're not cross with me? I always think I've done something wrong."],
        ["happy", "Thank you. I get so nervous here on my own. It helps, hearing you say it."],
        [["anxious", "Promise?"], ["happy", "Okay. I believe you. I always believe you."]],
        [["anxious", "I burned the roast and forgot your shirts and the cat got in."], ["bashful", "...And you're still glad you married me?"]],
        ["bashful", "You say the house is perfect. It isn't. But it's nice of you to say so."],
        [["anxious", "Sometimes I think I'm not cut out for this. Being a wife."], ["happy", "...You really think I'm doing alright?"]],
        ["neutral", "I'm fine. Honest. I just got a little homesick, that's all."],
        [["anxious", "What if the neighbors think I'm odd?"], ["happy", "...You're right. Who cares what they think. Ha."]],
        ["happy", "When you talk like that, the house doesn't feel so big."],
        [["bashful", "Hold my hand while you say it?"], ["happy", "There. Now I believe you twice as much."]]],
    1: [["happy", "I know. I just like hearing it."],
        ["happy", "You're my rock, you know. Daddy said I'd need one."],
        [["anxious", "Even when I'm silly?"], ["beaming", "Especially when I'm silly. Okay!", "bounce"]],
        ["bashful", "I feel braver with you around. Like I could talk to the butcher without stammering."]],
    2: [["beaming", "You always know just what to say to me."],
        ["happy", "I don't worry as much anymore. I think that's your fault.", "hearts2"],
        [["bashful", "I'm a lucky girl, aren't I?"], ["happy", "Don't answer. I know I am."]],
        ["happy", "You're the steadiest thing in my whole world."],
        ["kiss", "Thank you, darling. Now you get a kiss for being so sweet.", "kiss"],
        ["wink", "I wasn't worried. ...Okay, a little. But not anymore."]] },
    situ: { anxious: [[["anxious", "I thought... I thought you didn't want to come home."], ["bashful", "That's silly, isn't it. Hold my hand a minute?"]],
                      ["anxious", "I kept the radio on all night so the house wouldn't be so quiet. Please don't go that long again."]] } },

  { id: "joke", b: "talk", label: "Tell her a joke", tier: 0, love: 2, when: AWAKE, lines: {
    0: [[["neutral", "Why did the... the cookie go to the doctor? Because it felt crummy?"], ["beaming", "Ha! Oh, that's awful! Tell me another!", "bounce"]],
        [["neutral", "...", "dots"], ["neutral", "...", "dots"], ["beaming", "I don't get it. ...Oh! OH! Ha!", "hop"]],
        ["happy", "That's the worst joke I've ever heard. I love it."],
        [["neutral", "A horse walks into a soda fountain..."], ["beaming", "Ha! The long face! I get it!", "hop"]],
        [["beaming", "Ha!", "hop"], ["bashful", "Oh, I snorted. Ladies don't snort. Forget you heard that."]],
        [["neutral", "...", "dots"], ["pouty", "That's not funny. ...Ha. Okay, it's a little funny.", "bounce"]],
        ["beaming", "Ha! Oh, my sides! Where do you get these?", "shake"],
        [["neutral", "Knock knock? Okay. Who's there?"], ["neutral", "...", "dots"], ["beaming", "Ha! Orange you glad! Oh, that's terrible!", "bounce"]],
        [["happy", "I have one! Why did the scarecrow win a prize?"], ["beaming", "Because he was outstanding in his field! Ha!", "hop"]],
        [["neutral", "Did Mr. Henderson tell you that one?"], ["happy", "I like it better when you tell it."]]],
    2: [["wink", "You're lucky you're handsome, because you are NOT funny."],
        [["beaming", "Ha!", "hop"], ["flirty", "Keep me laughing like that and I'll do anything you ask."]],
        ["happy", "Your jokes are terrible. Tell me one every day for the rest of my life.", "hearts2"],
        [["neutral", "...", "dots"], ["wink", "I'll laugh if you kiss me first."]],
        ["beaming", "Ha! Oh, I love you, you big goof.", "bounce"]] } },

  { id: "sorry", b: "talk", label: "Apologize for being away", tier: 0, love: 4, when: c => c.awake && c.missed, lines: {
    0: [["pouty", "I waited up for you. I kept the plate warm and everything. ...It's alright. You're here now."],
        [["anxious", "I thought maybe you'd gotten tired of me."], ["anxious", "That's silly, isn't it? Isn't it?"]],
        ["pouty", "You could've telephoned. Mrs. Kowalski has a telephone. ...I forgive you. Mostly."],
        [["anxious", "I didn't know where you were."], ["bashful", "...Just tell me next time. That's all I ask."]],
        ["pouty", "Hmph. Sorry doesn't wash the dishes. ...But it helps a little."],
        [["anxious", "I set your place at the table every night."], ["happy", "...You're home now. That's what matters."]],
        ["pouty", "I talked to the icebox the whole time. It's a terrible listener.", "cross"],
        [["bashful", "You're really sorry?"], ["happy", "...Okay. I forgive you. Come here."]],
        ["anxious", "I'm not mad. I was just scared. The house makes noises at night."],
        [["pouty", "I nearly went home to Mother."], ["bashful", "...I didn't, though. I waited for you."]]],
    2: [["pouty", "Hmph. You'll have to make it up to me. With kisses. Lots of them.", "hips"],
        ["pouty", "Sorry isn't good enough, mister. I want flowers. And a dance. ...And you, mostly.", "cross"],
        [["pouty", "I missed you something awful."], ["kiss", "Now kiss me so I know you mean it.", "kiss"]],
        ["pouty", "Don't you ever do that again. ...Okay. Come here, you big lug.", "hug"],
        [["anxious", "I kept your pillow next to me so it smelled like you."], ["bashful", "Don't laugh."]]] } },

  { id: "letters", b: "talk", label: "Talk about her letters", tier: 0, love: 3, when: AWAKE, lines: {
    0: [["bashful", "You kept them? All of them? I wrote some awfully silly things."],
        ["neutral", "I used to spray them with my mother's perfume. Did you notice?"],
        ["happy", "You wrote back about the cold, and the mud, and never once about being scared. I knew, though."],
        ["neutral", "I used to read your letters in the bathtub so my sisters wouldn't see. The ink ran a little."],
        ["bashful", "I practiced writing 'Mrs.' with your name on the back of my typing paper. Pages of it."],
        [["neutral", "I typed one of them on the typewriter at work."], ["bashful", "So it would look important. It was about the weather."]],
        ["neutral", "I'd wait by the mailbox every day at eleven. Mr. Tuttle the mailman started saving them for me in his top pocket."],
        [["happy", "You drew me a little picture once. Of a house."], ["bashful", "...It looks a little like this one."]],
        ["bashful", "I kissed the envelopes before I sealed them. Red lipstick. The post office must have thought I was a movie star."],
        ["neutral", "Your letters were all crumpled and muddy. I ironed them flat. Every one."]],
    2: [[["bashful", "I wrote you one letter I never sent."], ["flirty", "...Maybe I'll read it to you sometime. With the lights off."]],
        ["flirty", "I used to sign them 'with all my love.' I didn't know yet how much that was."],
        ["happy", "I still have them all in a hatbox under the bed. Sometimes I read them while you're at work.", "hearts2"],
        [["wink", "You wrote me one very naughty letter."], ["flirty", "I memorized it. Want to hear?", "hips"]]] } },

  { id: "love", b: "talk", label: "Say \"I love you\"", tier: 1, love: 4, when: AWAKE, fx: "hearts3",
    first: [["surprised", "You... you love me?", "bang"], ["bashful", "I mean, I knew. But you said it. Out loud."], ["beaming", "I love you too. So much it scares me a little.", "hearts6 bounce"]], lines: {
    1: [["beaming", "I love you too! I'll never get tired of hearing that.", "bounce"],
        ["bashful", "Say it again. Slower. ...Oh, I love you too."],
        ["happy", "I love you too. I wrote it in flour on the counter this morning. Then I wiped it off. Then I wrote it again."],
        [["surprised", "Oh!", "gasp"], ["beaming", "I love you too, you big lug!", "hop"]],
        ["bashful", "I love you. It still feels funny to say. A good funny."],
        ["happy", "I love you too. More than pie. More than Perry Como. That's a lot."],
        [["bashful", "Do you mean it?"], ["beaming", "Then I love you back. Times a hundred.", "hearts4"]],
        ["beaming", "I'm going to tell the whole street! ...Well, just Mrs. Kowalski.", "bounce"],
        ["happy", "I love you too. Every single day, a little more."],
        ["bashful", "Me too. I mean, I love you too. Not me. Oh, you know what I mean!", "shake"]],
    2: [["happy", "I love you more. No arguments, mister."],
        ["kiss", "Come here and say that closer.", "kiss"],
        ["flirty", "I love you too. Now prove it.", "hips"],
        [["happy", "I know."], ["wink", "...I love you too, silly. I was teasing."]],
        ["beaming", "Love you too, love you too, love you too!", "hug"]],
    3: [["kiss", "I love you, I love you, I love you. There. Now you're outnumbered.", "kiss"],
        ["happy", "I love you so much it's silly. Is it supposed to be silly?", "hearts4"],
        [["bashful", "I love you too."], ["flirty", "Want me to show you how much?", "model"]],
        ["kiss", "Mmm. Say it in my ear next time.", "kiss"],
        ["happy", "You're my whole world. You know that, don't you?", "hug"],
        ["beaming", "I love you too! Forever and ever and a day.", "hop"]] },
    situ: { busy: [["happy", "I love you too! Now hand me that spoon."]], night: [["sleepy", "Love you too. Always."]] } },

  { id: "flirt", b: "talk", label: "Flirt with her", tier: 1, love: 3, when: AWAKE,
    first: [["surprised", "Why, I never!", "hop"], ["bashful", "...Say that again, though. Slower."]], lines: {
    1: [["bashful", "You're making me blush. In my own kitchen!"],
        ["happy", "Are you trying to sweep me off my feet again? Because it's working.", "sway"],
        [["surprised", "Oh, is that so?"], ["bashful", "...Well, maybe I think you're the cat's pajamas too.", "sway"]],
        ["bashful", "Mister, I'm a married woman! ...Oh. To you. Carry on.", "sway"],
        [["bashful", "You wink at me like that one more time..."], ["down", "...and I'll try to wink back. I'm no good at winking."]],
        ["happy", "Is that a line from a picture? It's a good one.", "bounce"],
        ["bashful", "My mother warned me about smooth talkers like you."],
        [["surprised", "Did you just whistle at me?", "bang"], ["beaming", "Do it again! Nobody's ever whistled at me!", "hop"]],
        ["bashful", "You're quite the Casanova today, aren't you? I don't know where to look."],
        ["bashful", "Stop looking at me like that. ...I didn't say stop forever."]],
    2: [["bashful", "Careful. A girl could get ideas. ...I mean, I could. Get ideas.", "sway"],
        ["bashful", "Talk like that and I'll forget what I was doing. I already have."],
        [["down", "Say that again..."], ["bashful", "...Not so loud! Closer. Say it closer."]],
        ["bashful", "Flirting with your own wife? You'll make me giggle and I'll never stop."],
        [["surprised", "You've got a look in your eye, mister.", "gasp"], ["down", "...Now I don't know where to look."]]],
    3: [["bashful", "Keep looking at me like that and supper's going to be very late. ...Not that I mind.", "sway"],
        [["down", "Is that a promise?"], ["bashful", "...I hope it's a promise."]],
        ["bashful", "Darling, you say things like that and I forget my own name. And where I put the spatula."],
        [["bashful", "Talk is cheap, handsome..."], ["kiss", "...Oh, just come here before I lose my nerve.", "kiss"]],
        [["bashful", "Do you know what you do to me?"], ["down", "...I can't say it out loud. I'll write it in a note."]]] },
    situ: { busy: [[["wink", "Flirting with the cook?"], ["happy", "The cook says thank you. And get out of her kitchen.", "turn"]]] } },

  { id: "home", b: "talk", label: "Talk about home", tier: 1, love: 3, when: AWAKE, lines: {
    1: [["happy", "Do you remember the church social? You spilled punch on my good dress and I decided right then I'd marry you."],
        ["happy", "The soda fountain on Main Street. You always ordered two straws and only ever used one."],
        [["neutral", "I miss Mother's kitchen sometimes."], ["happy", "But I like our kitchen better. It has you in it."]],
        ["bashful", "Daddy cried at the wedding. Don't you ever tell him I told you."],
        [["happy", "Remember when you carved our initials on the bandstand?"], ["pouty", "Mr. Gibbs made you sand it off! Ha!", "bounce"]],
        ["happy", "Our wedding cake leaned to one side like the Tower of Pisa. It was perfect."],
        [["happy", "Remember the Fourth of July picnic? You won the three-legged race with Bobby Fuller."], ["beaming", "You fell in the creek after! Ha!", "bounce"]],
        ["bashful", "I kept the ticket stub from our first picture show. 'Singin' in the Rain.' You hummed it for a week."],
        ["neutral", "The whole town came to see you off at the station. I didn't cry until the train was gone."],
        [["neutral", "Do you remember Mr. Peabody's drugstore?"], ["happy", "He still owes me a nickel."]]],
    2: [["flirty", "Remember our first kiss? Behind the bleachers? You missed and kissed my nose."],
        ["happy", "Our honeymoon at the lake. You caught one fish, and named it, and let it go.", "hearts2"],
        [["bashful", "Our wedding night I was so nervous I hid in the bathroom for twenty minutes."], ["flirty", "I'm not so nervous anymore.", "hips"]],
        [["happy", "Back home, you used to walk me to my porch and Daddy would flick the light."], ["wink", "Nobody flicks the light now."]]] } },

  { id: "plandate", b: "talk", label: "Plan a date", tier: 1, love: 3, when: AWAKE, lines: {
    1: [[["surprised", "A date? A real one? With dancing?", "hop"], ["beaming", "I'll need to curl my hair. And press my blue dress. And...", "bounce"]],
        [["happy", "The pictures? Oh, there's a new Doris Day!"], ["bashful", "I'll cry at the sad part. You're not allowed to tease me."]],
        ["beaming", "Dinner out? At a restaurant? With tablecloths?", "hop"],
        [["happy", "A picnic at the park! I'll make deviled eggs."], ["wink", "And you carry the basket."]],
        ["happy", "Bowling? I've never been bowling! I'll probably throw it backwards.", "bounce"],
        [["surprised", "Dancing at the Starlight Ballroom?", "gasp"], ["beaming", "I haven't danced since the wedding!", "dance"]],
        ["happy", "A drive in the country on Sunday? With the windows down? I'll bring a scarf for my hair."],
        [["neutral", "Ice cream at the soda fountain?"], ["bashful", "Two straws. Like old times.", "sway"]],
        ["beaming", "The county fair! You'll win me a teddy bear. You have to. It's the rules.", "hop"],
        [["happy", "Where are we going?"], ["wink", "Don't tell me. I like surprises. ...Okay, tell me. I'm terrible at surprises."]]],
    2: [["flirty", "The drive-in? ...We won't watch much of the picture, will we?"],
        ["flirty", "A dance? Slow ones only. I want to be close.", "sway"],
        [["happy", "Somewhere with candles."], ["flirty", "And a dark corner booth."]],
        ["beaming", "A real date with my own husband. I'll get dressed up like we're courting again.", "model"],
        ["wink", "And after the date? Hmm? You'll walk me to my door? It's your door too, silly."]] },
    again: [["happy", "You've planned four dates now and taken me on none, mister!"],
            ["pouty", "Another plan! I'm writing them all on the calendar. You owe me a dozen dates.", "cross"]] },

  { id: "tease", b: "talk", label: "Tease her", tier: 2, love: 3, when: AWAKE,
    first: [["surprised", "Hey! You're terrible. Absolutely terrible.", "shake"], ["bashful", "...Do it again."]], lines: {
    2: [["pouty", "Hmph! See if you get any dessert.", "hips"],
        [["pouty", "I do NOT snore!"], ["bashful", "...Do I snore?"]],
        ["wink", "Two can play at that game, you know."],
        [["pouty", "My cooking is NOT like a science experiment!", "stamp"], ["pouty", "...The Jell-O was one time."]],
        [["pouty", "I do not hum when I vacuum!"], ["bashful", "...Okay, I hum a little."]],
        ["pouty", "You're a beast. A big handsome beast. Hmph.", "cross"],
        [["surprised", "My hair does NOT look like a poodle!", "bang"], ["pouty", "...A small poodle, maybe.", "cross"]],
        ["wink", "Keep it up, mister. I know where you're ticklish."],
        [["pouty", "I did not cry at Lassie!"], ["bashful", "...It was a very sad episode."]],
        ["pouty", "Oh, you think you're so funny. You're not. ...You are a little.", "stamp"]],
    3: [["bashful", "You're lucky you're so handsome. ...Don't tell anyone I said that."],
        ["bashful", "Tease me all you want. I'll get you back tonight. Somehow. I'll think of something.", "sway"],
        [["pouty", "Hmph!", "cross"], ["bashful", "...Now kiss it better. If you want to."]],
        ["pouty", "Careful. Tease me too much and I'll wear the flannel nightie for a week. ...Three days."],
        [["bashful", "I like it when you're mean. A little bit."], ["down", "...Did I say that out loud? Forget I said that."]]] } },

  { id: "whisper", b: "talk", label: "Whisper something naughty", tier: 2, love: 4, when: AWAKE, busyNo: true,
    first: [["surprised", "Oh my goodness!", "hop bang"], ["bashful", "Where did you learn to talk like that?"], ["down", "...Tell me the rest later. When I've stopped blushing."]], lines: {
    2: [["bashful", "Shh! The neighbors might hear! ...What else?", "shake"],
        [["bashful", "You're a bad influence."], ["down", "...I don't entirely mind."]],
        [["bashful", "You can't say that!"], ["bashful", "...Say it again. Quietly."]],
        [["surprised", "Mister!", "mouth"], ["bashful", "...Is that even possible?"]],
        [["bashful", "Did you really just say that?", "mouth"], ["down", "...I may have been thinking it too. A little."]],
        ["bashful", "My ears are on fire. Look at them! On fire!", "shake"],
        [["surprised", "Oh!", "gasp"], ["bashful", "...Where did you read about that? Not that I want to borrow it."]],
        ["bashful", "If my mother heard you, she'd wash your mouth out with soap. ...Tell me more.", "sway"],
        [["bashful", "In the daytime?", "mouth"], ["down", "...I'm not saying no. I'm just blushing."]],
        [["bashful", "Your breath on my ear..."], ["down", "...Whatever you just said. Um. Yes."]]],
    3: [[["bashful", "Hold that thought."], ["bashful", "...No, really, hold it. I'd like you to keep that promise."]],
        [["surprised", "Is that so?", "gasp"], ["bashful", "...Then maybe we shouldn't be standing in the hallway."]],
        [["bashful", "I'll whisper one back."], ["bashful", "(She tries. She gets halfway and hides her face in your shoulder.)", "hearts3", N]],
        ["bashful", "Darling. Say that one more time and I'll burn supper. I'll burn it on purpose.", "shake"],
        [["down", "Is that all?"], ["surprised", "...I mean, that's plenty! That's lovely! I'm going to go stand by the window.", "bang"]]] } },

  { id: "change", b: "talk", label: "Ask her to wear...", tier: 1, love: 1, when: c => c.awake && !c.inBed, menu: "outfits" },
  { id: "slip", b: "talk", label: "Ask her to slip into...", tier: 2, love: 1, when: c => c.awake && (c.lgOwned > 0 || c.lgGarters > 0), menu: "slip" },
  { id: "wear", b: "talk", label: "Ask her to wear under...", tier: 2, love: 1, when: c => c.awake && (c.lgOwned > 0 || c.lgGarters > 0), menu: "wear" },

  { id: "model", b: "talk", label: "Ask her to show off", tier: 2, love: 3, when: STANDING,
    first: [["bashful", "You want me to... twirl? Like a model in a magazine?"], ["happy", "Oh, alright. Don't laugh!", "model"], ["beaming", "Ta-da!", "hips sparkle"]], lines: {
    2: [["bashful", "Like this? Mother would faint if she saw me posing like this.", "model"],
        [["happy", "Ta-da!", "hips sparkle"], ["bashful", "Do you like it? I wasn't sure about the color."]],
        [["bashful", "Front...", "model"], ["bashful", "...and back.", "back"], ["down", "Well? Do I pass inspection? Don't answer too fast.", "turn"]],
        [["bashful", "Like a Sears catalog girl?", "model"], ["happy", "Now available in one size only. Ha!", "hips"]],
        [["happy", "Hand on hip...", "hips"], ["bashful", "...chin up... Oh, I feel ridiculous. Do I look ridiculous?", "model"]],
        [["bashful", "And now the back view.", "back"], ["down", "Don't stare too long. I can feel you staring.", "turn"]],
        ["beaming", "Miss Ohio, 1956! Ha!", "model sparkle"],
        [["bashful", "Like this?", "hips"], ["happy", "I practiced in the mirror. Don't tell.", "model"]],
        [["happy", "Ooh, I'll do the twirl from the picture show!", "dance"], ["beaming", "...Whew! Did you see the skirt go?", "hips"]],
        [["bashful", "Okay, but only one pose.", "model"], ["bashful", "...Okay, two.", "hips"]]],
    3: [[["bashful", "Take a good long look, darling.", "model"], ["down", "...It's all for you. I just can't watch you watching."]],
        [["bashful", "You like this one?", "model"], ["down", "Wait till you see what's under it. ...Later. Oh, I can't believe I said that."]],
        [["bashful", "Slowly...", "back"], ["bashful", "...turn around... and look at you, all red in the face. Now I'm red too.", "model"]],
        [["bashful", "A little closer to the lamp? So you can see?", "model"], ["down", "...Better? I'm all thumbs."]],
        [["bashful", "You want a show? Sit down, mister."], ["anxious", "...And don't laugh. Promise you won't laugh.", "model"]],
        [["bashful", "This is how the pin-up girls do it, right?", "model"], ["down", "...I think they do it better. Don't agree with me!", "hips"]]] } },

  { id: "bedcall", b: "talk", label: "Call her to the bedroom", tier: 2, love: 3, busyNo: true,
    when: c => c.awake && c.room !== "bedroom" && (c.min >= H(19) || c.min < H(1)),
    goto: "bedroom_dresser", first: [["surprised", "The... bedroom? Right now?", "hop"], ["bashful", "Well. I suppose the dishes can wait."]], lines: {
    2: [["bashful", "Coming! Just let me take off my apron."],
        ["bashful", "The bedroom? Already? ...Okay. Okay! I'm coming."],
        [["surprised", "Oh!", "gasp"], ["bashful", "Let me just... turn off the lamp in here."]],
        ["happy", "Coming, dear! I was hoping you'd say that."],
        ["bashful", "Is it bedtime already? ...It is if you say it is."],
        [["surprised", "What for?"], ["bashful", "...Oh. Oh! Coming!", "hop"]],
        ["happy", "Coming! Don't you dare fall asleep before I get there."],
        ["bashful", "Give me one second to fix my hair. ...Okay, two seconds."],
        ["happy", "Right behind you, darling."],
        [["bashful", "You don't have to ask me twice."], ["bashful", "...Well, you did ask twice. But you didn't have to."]]],
    3: [["bashful", "I was hoping you'd ask. ...I was too shy to.", "sway"],
        [["surprised", "Oh!", "gasp"], ["bashful", "...You go first. I need a minute to fix my face. And my nerve."]],
        ["bashful", "Go on ahead. I'll be there in a minute. ...Maybe two."],
        [["bashful", "Finally."], ["down", "...I didn't mean finally! I mean, coming, dear.", "hearts2"]],
        [["bashful", "Already?"], ["down", "...Good. I've been watching the clock too. Don't tell."]],
        [["bashful", "Lead the way, handsome."], ["bashful", "(She follows close behind, holding on to your sleeve.)", "hearts2", N]]] } },
  { id: "goodnight", b: "talk", label: "Say goodnight", tier: 0, love: 2, when: c => c.awake && (c.min >= H(21) || c.min < H(5)), lines: {   // v4: not at 2 PM, even in bed
    0: [["sleepy", "Goodnight, dear. Sweet dreams."],
        ["happy", "Night night. Don't let the bedbugs bite."],
        ["sleepy", "Goodnight. Thank you for coming home to me."],
        ["happy", "Sleep tight. I'll make waffles in the morning."],
        ["sleepy", "Goodnight. Will you leave the hall light on? Just a little?"],
        ["neutral", "Goodnight. I'll say my prayers. You're in them. Right at the top."],
        ["sleepy", "Mmm, goodnight. Did you lock the back door? ...I'll check. No, you check."],
        ["happy", "Goodnight, Mister. See you in my dreams."],
        ["sleepy", "Goodnight. Tomorrow will be a good day. I can tell."],
        ["sleepy", "Night. ...You snore, you know. I don't mind."]],
    2: [["kiss", "Goodnight kiss first. That's the rule.", "kiss"],
        ["sleepy", "Goodnight, darling. Hold me till I fall asleep?"],
        ["happy", "Goodnight. I'm the luckiest girl on this whole street.", "hearts2"],
        ["sleepy", "Mmm. Come here and keep my feet warm."],
        ["kiss", "One kiss for goodnight. ...And one for good luck.", "kiss"]],
    3: [["flirty", "Goodnight? Already? ...I had other plans for you."],
        ["flirty", "Goodnight? Hmm. We'll see about that."],
        ["sleepy", "Goodnight, my love. Don't let go."],
        ["kiss", "Sweet dreams. Dream about me. That's an order.", "kiss"],
        ["flirty", "Sleep? With you lying right there? Ha. Goodnight, darling."]] } },

  { id: "come", b: "talk", label: "Call her here", tier: 0, love: 1, when: c => !c.here && c.awake, call: true, lines: {
    0: [["happy", "Coming, dear!"], ["neutral", "Just a minute! ...Coming!"], ["happy", "Coming! Is everything alright?"],
        ["neutral", "One second, let me wipe my hands!"], ["happy", "On my way!"], ["neutral", "Did you call me? Coming!"],
        ["happy", "Yes, dear? Coming!"], ["neutral", "Be right there!"], ["happy", "Coming, coming! Don't start without me!"],
        ["neutral", "Hold your horses! I'm coming!"]],
    2: [["happy", "Coming! Don't go anywhere."], ["happy", "Coming, darling! I missed you already."],
        ["wink", "You rang?"], ["happy", "Coming! I was hoping you'd call."]],
    3: [["flirty", "On my way, handsome."], ["flirty", "Coming, darling. Miss me?"],
        ["wink", "Coming! Warm up a spot for me."], ["flirty", "Just you wait right there, mister."],
        ["flirty", "Coming, darling. Don't start anything without me."], ["kiss", "On my way. Have your lips ready."]] } },

  { id: "wake", b: "talk", label: "Wake her gently", tier: 0, love: 1, when: c => !c.awake && c.here, wake: true, lines: {
    0: [["sleepy", "Mmm? Is it morning? ...Oh, it's you. Hi."],
        [["sleepy", "Five more minutes..."], ["happy", "...Okay, I'm up. Hi."]],
        [["surprised", "Huh? What? Is it burglars?", "hop"], ["sleepy", "...Oh. It's just you. Hi, dear."]],
        ["sleepy", "Mmm. I was dreaming about the county fair. You won me a goldfish."],
        [["sleepy", "Mmmf."], ["sleepy", "...What time is it? Is everything okay?"]],
        ["sleepy", "Hi. Did I fall asleep? I was waiting up for you."],
        [["sleepy", "Mm-mm. Sleeping."], ["happy", "...Okay. For you, I'm awake."]],
        ["sleepy", "You woke me up just to say hello? ...That's sweet. Hello."],
        [["surprised", "Wha--!", "bang"], ["sleepy", "Oh, you scared me. Come here."]],
        ["sleepy", "Is the house on fire? No? Then hello, handsome."]],
    2: [["sleepy", "Mmm... come back to bed. It's warm in here."],
        ["sleepy", "Mmm. Is it you? Good. Stay."],
        ["sleepy", "I was dreaming about you. And now here you are. Lucky me."],
        ["sleepy", "Mmm. Wake me up like that every time."]] } },
  // ================================================================ TOUCH
  { id: "hug", b: "touch", label: "Hug her", tier: 0, love: 3, when: AWAKE, fx: "hug hearts2", lines: {
    0: [[["surprised", "Oh!", "hop"], ["bashful", "I wasn't expecting that. ...Could you do it a little longer?", "hug"]],
        ["happy", "You give the best hugs. Don't tell my father I said that."],
        ["beaming", "Squeeze tighter! ...Too tight! Ha!", "bounce"],
        ["bashful", "Oh. Hello. ...Hi.", "sway"],
        ["happy", "Mmm. You smell like the office. And aftershave. I like it."],
        [["surprised", "Oof!", "hop"], ["beaming", "You nearly knocked me over! Again!", "hug"]],
        ["bashful", "I needed that. I didn't know I needed that."],
        ["happy", "You're so tall. My ear fits right on your heart. It's going thump-thump."],
        [["bashful", "What's this for?"], ["happy", "...Never mind. Don't need a reason."]],
        ["happy", "My arms don't reach all the way round you. I'll keep trying."]],
    1: [["beaming", "Bear hug! Ha!", "hop"],
        ["happy", "I feel so safe like this.", "hearts2"],
        ["happy", "Hug me every time you come through that door. That's the new house rule."],
        ["happy", "Mmm. Just a little longer. Okay, a lot longer."],
        ["bashful", "You hug like you mean it. I like that."]],
    2: [["beaming", "Mmm. I could stay right here all night.", "sway"],
        ["flirty", "Hugs are nice. Hugs with hands on my waist are nicer."],
        ["happy", "Don't let go yet. Count to a hundred first."],
        ["bashful", "You're warm as toast. I'm stealing it all.", "sway"],
        ["kiss", "Mmm. A hug and a kiss? Don't mind if I do.", "kiss"]],
    3: [["flirty", "Mmm. Is that a hug or are you just glad to see me?"],
        ["happy", "My favorite place in the whole wide world is right here.", "hearts4"],
        ["flirty", "Hold me tighter. Tighter. ...There.", "sway"],
        ["kiss", "Come here, you. I'm not done hugging you.", "kiss"],
        ["happy", "I could melt right into you.", "hearts3"]] },
    situ: { busy: [["happy", "Careful, I'm all floury! ...Oh, never mind, come here."]],
      back: [["happy", "Mmm, hello. Hugging the cook gets you an extra roll."]],
      pouty: [["pouty", "Hmph. A hug doesn't fix everything. ...It fixes a little.", "sway"]],
      anxious: [["anxious", "Don't let go yet. Please. Just a little longer."]] } },

  { id: "cheek", b: "touch", label: "Kiss her cheek", tier: 0, love: 3, when: AWAKE, fx: "hearts2", lines: {
    0: [["bashful", "Oh my. You'll make me forget what I was doing."],
        [["surprised", "What was that for?", "bang"], ["happy", "...Not that I'm complaining."]],
        ["bashful", "Other cheek's getting jealous.", "turn"],
        ["bashful", "A kiss on the cheek! Like a gentleman.", "sway"],
        ["happy", "Mmm. You need a shave. It tickles!", "shake"],
        [["bashful", "Right on the cheek?"], ["beaming", "Ha! Now I'll have to wash my face. ...I won't.", "bounce"]],
        ["bashful", "I'm going to be blushing for hours now. I hope you're happy."],
        [["surprised", "Oh!", "gasp"], ["bashful", "You sneak. I didn't even hear you come in."]],
        ["happy", "That's how Daddy kissed Mother every morning. I always thought it was sweet."],
        ["bashful", "If you keep doing that, my cheeks will be pink forever."]],
    2: [["wink", "Just the cheek? Hmm. Aim a little more to the left next time."],
        ["flirty", "Mmm. Now the other one. Then the middle.", "turn"],
        [["bashful", "Oh..."], ["kiss", "My turn.", "kiss"]],
        ["happy", "A little peck. Perfect. I'll save the big one for later.", "hearts2"],
        ["flirty", "That's a very polite kiss, mister. I didn't marry you for polite."]] } },

  { id: "hand", b: "touch", label: "Hold her hand", tier: 0, love: 2, when: AWAKE, lines: {
    0: [[["bashful", "Your hands are always so warm."], ["happy", "Don't let go."]],
        ["happy", "Just like at the soda fountain.", "sway"],
        ["happy", "My hand is so small in yours. It fits right in, though."],
        [["neutral", "You've got a callus right here. From your pen?"], ["happy", "Hardworking hands."]],
        ["bashful", "You traced a little heart on my palm. I felt it."],
        ["happy", "Lace your fingers with mine. There. Locked. You can't leave now."],
        [["bashful", "My hands are all chapped from the wash."], ["happy", "...You don't mind? Okay."]],
        ["bashful", "We used to hold hands under the table at church. Remember? Reverend Pike never noticed."],
        ["happy", "Squeeze three times. That means I love you. ...You squeezed four. What does four mean?"],
        ["happy", "I feel braver when you hold my hand. Like I could walk anywhere."]],
    2: [["flirty", "Mmm. Just my hand? Where else would you like to hold?"],
        ["bashful", "You rub your thumb over my knuckles and my knees go to jelly."],
        ["happy", "Hand in hand. That's how I want to grow old. Right like this.", "hearts2"],
        ["flirty", "Your hand's warm. Put it somewhere I'm cold. ...My cheek, silly!"],
        ["kiss", "Hold my hand and kiss me. Both at once.", "kiss"]] } },

  { id: "kisshand", b: "touch", label: "Kiss her hand", tier: 0, love: 2, when: AWAKE, lines: {
    0: [["bashful", "Oh! How gallant. Like a movie star.", "sway"],
        [["surprised", "My hands smell like onions!"], ["happy", "...You don't care, do you? Silly man."]],
        ["bashful", "Like Cary Grant! Oh, do it again. Slower.", "sway"],
        [["bashful", "Your Majesty...", "model"], ["beaming", "Ha! I'm a queen now!", "bounce"]],
        ["bashful", "Nobody's ever kissed my hand before. Not even at the prom."],
        [["happy", "Do the other one."], ["happy", "...Now they're even."]],
        ["bashful", "Oh my. A gentleman. Mother would approve."],
        ["happy", "I just did the dishes! ...Well, at least they're clean.", "bounce"],
        [["surprised", "Oh!", "gasp"], ["bashful", "You'll give me ideas about being a duchess."]],
        ["bashful", "Right on my ring. Did you do that on purpose? ...You did."]],
    2: [["flirty", "Now my wrist. ...Now a little higher.", "sway"],
        ["flirty", "Mmm. You kissed each knuckle. One, two, three, four. I counted."],
        ["kiss", "A kiss on the hand for a lady. And one on the lips for a wife.", "kiss"],
        ["flirty", "If my hand gets this treatment, I wonder what else does.", "hips"]] } },

  { id: "boop", b: "touch", label: "Boop her nose", tier: 0, love: 2, when: AWAKE, lines: {
    0: [[["surprised", "Hey!", "hop"], ["wink", "Boop. Right back at you."]],
        ["happy", "You're such a child. ...Do it again.", "bounce"],
        [["surprised", "Boop?", "bang"], ["beaming", "Ha! You goof!", "bounce"]],
        [["pouty", "My nose is not a button."], ["beaming", "...Boop! Now yours is!", "hop"]],
        ["beaming", "Ha! I went cross-eyed!", "shake"],
        [["surprised", "Hey!", "hop"], ["pouty", "I had flour on my nose, didn't I. ...Didn't I?", "mouth"]],
        ["happy", "Boop. Boop. Boop. Okay, we're even.", "bounce"],
        [["pouty", "Hmph. Grown men don't boop.", "cross"], ["beaming", "...Do it again.", "hop"]],
        ["beaming", "I'm going to boop you when you're asleep. You won't even know.", "bounce"],
        [["surprised", "Ooh!", "hop"], ["happy", "That's my nose and you can't have it."]]],
    2: [["wink", "Boop the nose, kiss the nose. Those are the rules."],
        [["surprised", "Boop!", "hop"], ["kiss", "...Gotcha. Now you have to kiss it better.", "kiss"]],
        ["beaming", "You're the silliest man I ever married. You're the only one, but still.", "bounce"],
        ["flirty", "Boop me again and see what I boop.", "hips"]] } },

  { id: "hair", b: "touch", label: "Stroke her hair", tier: 0, love: 2, when: AWAKE, lines: {
    0: [["happy", "Careful, I spent an hour on those curls! ...Don't stop, though."],
        ["bashful", "Mmm. That's nice.", "sway"],
        ["sleepy", "That makes me so sleepy. Like a cat in the sun."],
        ["happy", "Mother used to do this when I was sick. You do it better."],
        [["anxious", "Is it a mess? It's a mess, isn't it?"], ["happy", "...You like it messy? Silly."]],
        ["bashful", "Pin curls take forever. I'm glad somebody appreciates them."],
        ["happy", "Mmm. Your fingers are so gentle."],
        [["bashful", "Do you like it this length?"], ["happy", "Then I won't cut it. Not ever."]],
        ["sleepy", "Keep doing that and I'll purr. I'm warning you."],
        ["happy", "You found the one curl that never behaves. It's a rebel. Like you."]],
    2: [["flirty", "Mmm. You're going to put me to sleep. Or something else."],
        ["flirty", "Fingers in my hair... careful, mister.", "sway"],
        ["happy", "I love it when you do that. Every bit of me goes soft.", "hearts2"],
        ["flirty", "Mmm. Tug a little. ...Oh. Oh my.", "sway"]] } },

  { id: "hairsleep", b: "touch", label: "Stroke her hair", tier: 0, love: 1, when: c => !c.awake && c.here, lines: {
    0: [["sleepy", "(She smiles in her sleep and murmurs your name.)", "zzz2", N],
        ["sleepy", "(She nuzzles into your hand without waking.)", "hearts1", N],
        ["sleepy", "(Her curls are all tangled from the pillow. She sighs, content.)", "zzz2", N],
        ["sleepy", "(She mumbles 'five more minutes' to nobody in particular.)", "zzz3", N],
        ["sleepy", "(She reaches out in her sleep and finds your hand.)", "hearts2", N],
        ["sleepy", "Mmm... that's nice...", "zzz2"],
        ["sleepy", "(She wrinkles her nose and turns over.)", "zzz2", N],
        ["sleepy", "(A little smile. She must be having a good dream.)", "hearts1", N],
        ["sleepy", "Mmm... don't stop...", "zzz3"],
        ["sleepy", "(She breathes out slow, and settles deeper under the quilt.)", "zzz2", N]] } },

  { id: "tickle", b: "touch", label: "Tickle her", tier: 0, love: 3, when: AWAKE, busyNo: true, lines: {
    0: [[["surprised", "No! No no no!", "shake"], ["beaming", "Ha! Stop! I'll scream! Ha ha!", "hop"], ["pouty", "You're a beast. ...Truce?"]],
        [["beaming", "Eee! Not my sides!", "hop"], ["wink", "I'll get you back when you're asleep."]],
        [["beaming", "Ha! Ha ha! Stop!", "shake"], ["beaming", "I mean it! ...Ha! Don't stop!", "hop"]],
        [["surprised", "Not my feet! Anything but my feet!", "jump"], ["beaming", "Ha! You monster!", "bounce"]],
        [["pouty", "I'm not ticklish."], ["beaming", "...Eee! Okay! I'm ticklish! I'm ticklish!", "hop"]],
        ["beaming", "I'm going to snort! Don't make me snort! ...I snorted. Ha!", "shake"],
        [["surprised", "Under my arms? That's cheating!", "shake"], ["beaming", "Ha! Cheater! Cheater!", "hop"]],
        [["beaming", "Ha! Mercy! Mercy!", "shake"], ["happy", "Whew. I can't breathe. You win."]],
        [["wink", "Two can play at this game!"], ["beaming", "...Why aren't you ticklish? That's not fair!", "stamp"]],
        [["surprised", "Eek! My ribs!", "jump"], ["beaming", "Ha! I'll tell your mother!", "hop"]]],
    2: [[["beaming", "Ha! Okay! Okay! I'll do anything!", "shake"], ["flirty", "...Anything? Did I say anything?"]],
        [["beaming", "Eee!", "hop"], ["flirty", "You just want an excuse to put your hands on me."]],
        [["beaming", "Ha! Stop!", "shake"], ["kiss", "There. A kiss for a truce.", "kiss"]],
        [["surprised", "Not again!", "hop"], ["wink", "I'm going to sew bells on your cuffs so I can hear you coming."]],
        [["beaming", "Eee! Ha!", "hop"], ["bashful", "My hair! You've ruined my hair! ...Worth it."]]] },
    situ: { busy: [["surprised", "Not while I'm holding the pot!", "shake"]] } },

  { id: "kiss", b: "touch", label: "Kiss her", tier: 1, love: 4, when: AWAKE, fx: "kiss hearts4",
    first: [["kiss", "...", "kiss"], ["bashful", "That was... my goodness. My knees went all wobbly."], ["beaming", "Can we do that again sometime? Like now?", "bounce"]], lines: {
    1: [["happy", "Mmm. Welcome home."],
        ["bashful", "You'll smudge my lipstick. ...I don't mind."],
        [["kiss", "..."], ["happy", "Hi."]],
        [["kiss", "..."], ["bashful", "My toes curled. Is that normal?"]],
        ["happy", "Mmm. You taste like coffee."],
        ["bashful", "Kiss me like that again and I'll have to sit down."],
        [["kiss", "Mmm."], ["beaming", "Another one! For the road!", "hop"]],
        ["happy", "That was a good one. I'm grading them. That was an A."],
        [["surprised", "Mmph!"], ["bashful", "...Warn a girl next time. Or don't."]],
        ["kiss", "Mmm. I've been waiting all day for that."]],
    3: [["flirty", "More. Please?"],
        [["kiss", "..."], ["flirty", "Mmm. Again. Longer this time."]],
        [["kiss", "..."], ["kiss", "......"], ["flirty", "I forgot what I was doing. I forgot what day it is."]],
        ["flirty", "Mmm. Kiss me like you did on our wedding night."],
        [["kiss", "Mmm."], ["flirty", "Darling, if you keep that up, we're not leaving this room."]],
        ["kiss", "Your lips are my favorite thing in this whole house."],
        [["flirty", "Come here."], ["kiss", "...", "kiss"], ["flirty", "That's how it's done, mister."]],
        [["kiss", "..."], ["bashful", "My knees still go wobbly. Even now."]],
        ["flirty", "Mmm. I love the way you kiss me. Like you're starving."],
        [["kiss", "..."], ["wink", "That one counts double."]]] },
    situ: { busy: [["happy", "Mmm! Quick one, the gravy's thickening!"]], bed: [["sleepy", "Mmm. Best way to fall asleep."]] } },

  { id: "cuddle", b: "touch", label: "Cuddle up with her", tier: 1, love: 4, when: c => c.awake && c.sitting && c.room === "living", fx: "hearts3", lines: {
    1: [["happy", "This is my favorite part of the whole day."],
        ["bashful", "Put your arm around me? ...There. Perfect."],
        ["happy", "Mmm. You're like a big warm radiator."],
        ["happy", "Just us and the radio and the lamp. That's all I need."],
        ["bashful", "I'll put my head right here. Is that okay? I can hear your heart."],
        ["sleepy", "If I fall asleep on you, don't move. That's a rule."],
        ["happy", "My feet are cold. I'm tucking them under you. Don't complain."],
        ["happy", "Let's stay like this till the program's over. Then one more program."],
        ["bashful", "Your sweater smells like you. Can I steal it?"],
        ["happy", "Snuggle closer. Closer. Okay, now you're squashing me. Ha!", "bounce"]],
    2: [[["happy", "Mmm, you're warm."], ["sleepy", "Don't move. Ever. I'm comfortable."]],
        ["happy", "I could stay curled up with you till Christmas."],
        ["flirty", "Your hand on my hip. It stays there. That's the rule now."],
        ["happy", "This is what I dreamed about, back home. Just this."]] } },

  { id: "waist", b: "touch", label: "Arm around her waist", tier: 1, love: 3, when: STANDING, lines: {
    1: [["bashful", "Oh! Hello there, Mister.", "sway"],
        ["happy", "You fit there just right."],
        ["bashful", "Your arm around me. Like we're walking down Main Street.", "sway"],
        [["surprised", "Oh!", "gasp"], ["happy", "...I like it there. Leave it."]],
        ["happy", "Pull me closer. Closer. There."],
        ["bashful", "My waist isn't as tiny as it was. Too much pie. ...You don't mind?"],
        ["happy", "We look like the couple on top of a wedding cake."],
        [["bashful", "People can see in the window!"], ["happy", "...Let them look.", "sway"]],
        ["happy", "Mmm. You make me feel so small and safe."],
        ["bashful", "Hello, handsome. Taking me somewhere?", "sway"]],
    2: [["flirty", "Mmm. Your hand's wandering a bit low, mister.", "hips"],
        ["flirty", "Hold me like that and I'll follow you anywhere.", "sway"],
        ["kiss", "Arm around my waist, kiss on my cheek. You know the way to my heart.", "kiss"],
        ["flirty", "Squeeze. ...Mmm. That's my hip, and you know it.", "hips"]] } },

  { id: "spin", b: "touch", label: "Pick her up and twirl her", tier: 1, love: 4, when: STANDING, busyNo: true, fx: "hop", lines: {
    1: [[["surprised", "Whoa!", "hop bang"], ["beaming", "Put me down! ...No, don't! Ha!", "hop hearts3"]],
        [["beaming", "Wheee!", "hop"], ["happy", "I'm dizzy! Ha! You're crazy!", "shake"]],
        [["surprised", "You picked me up! I'm too heavy!", "hop"], ["beaming", "...Twirl me again!", "hop"]],
        [["beaming", "Round and round!", "hop"], ["happy", "Ha! The room is spinning!", "sway"]],
        [["surprised", "Eek! My skirt!", "hop"], ["beaming", "Ha! You're terrible!", "bounce"]],
        [["beaming", "I'm flying!", "hop"], ["happy", "Like Peter Pan! Ha!", "sway"]],
        [["surprised", "Watch the lamp!", "hop bang"], ["beaming", "...Ha! You missed it! Barely!", "bounce"]],
        [["beaming", "Ha! Again! Again!", "hop"], ["happy", "Oh, I'm seeing double. Two of you. Lucky me.", "shake"]],
        [["surprised", "Oof!", "hop"], ["beaming", "My shoe came off! Ha!", "bounce"]],
        [["beaming", "Wheee! Ha!", "hop"], ["bashful", "I haven't been spun since I was six. Don't stop.", "sway"]]],
    2: [[["beaming", "Whee!", "hop"], ["kiss", "Now kiss me before I fall over.", "kiss"]],
        [["surprised", "Oh!", "hop"], ["flirty", "Strong arms. I like strong arms.", "hips"]],
        [["beaming", "Round we go!", "hop"], ["flirty", "Mmm. Now put me down slowly. Very slowly.", "sway"]],
        [["beaming", "Ha!", "hop hearts3"], ["happy", "You make me feel like a girl again."]]] } },

  { id: "feet", b: "touch", label: "Rub her feet", tier: 1, love: 4, when: c => c.awake && c.sitting && c.room !== "dining", lines: {
    1: [["happy", "Oh, heaven. I've been on my feet since six."],
        [["bashful", "You don't have to..."], ["happy", "Oh. Oh, yes you do."]],
        ["bashful", "My feet? They're not very pretty. ...Oh, never mind, that's wonderful."],
        ["happy", "These shoes pinch something awful. You're a saint."],
        [["surprised", "Not the arch, that's ticklish!", "shake"], ["happy", "...Okay, the arch. Gently."]],
        ["sleepy", "Mmm. I'm going to melt right into this couch."],
        ["happy", "If you rub my feet every night, I'll make pie every night. That's a deal."],
        ["bashful", "My stockings have a run in them. Don't look. Keep rubbing."],
        ["happy", "Mother always said a man who rubs your feet is a keeper."],
        ["happy", "Oh, my toes thank you. Every single one of them."]],
    2: [["flirty", "Mmm. Your hands are traveling up my ankle, mister."],
        ["flirty", "Keep going and I'll forget I'm tired.", "sway"],
        ["happy", "You spoil me. I could get used to being spoiled."],
        ["flirty", "Higher. ...That's my calf. Hmm. Okay, higher."]] } },

  { id: "ear", b: "touch", label: "Tuck her hair back", tier: 1, love: 3, when: AWAKE, lines: {
    1: [["bashful", "Oh... You always notice the little things."],
        ["bashful", "When you do that I forget how to talk."],
        ["bashful", "That curl never stays put. It's waiting for you to fix it."],
        [["bashful", "Oh..."], ["happy", "Your fingers are so warm on my ear."]],
        ["happy", "There. Now you can see my whole face. Is that better?"],
        ["bashful", "Daddy used to say I hid behind my hair. I don't hide from you."],
        [["surprised", "Oh!", "gasp"], ["bashful", "That tickled."]],
        ["happy", "Thank you. I've been blowing at it all afternoon."],
        ["bashful", "You do that so gently. Like I'm made of china."],
        ["bashful", "My cheeks are going pink, aren't they. Don't say anything."]],
    2: [["flirty", "And now you'll whisper something in my ear, right?"],
        ["flirty", "Mmm. Your fingertips behind my ear... careful, mister.", "sway"],
        ["kiss", "You tucked my hair back to kiss me. I know your tricks.", "kiss"],
        ["bashful", "Goosebumps. All the way down my neck."]] } },

  { id: "behind", b: "touch", label: "Hold her from behind", tier: 2, love: 4, when: c => c.awake && c.back, keepBack: true, fx: "hearts3",
    first: [["surprised", "Oh! You startled me!", "hop"], ["bashful", "...Stay right there. Just like that.", "sway"]], lines: {
    2: [["happy", "Mmm. How am I supposed to cook like this?", "sway"],
        ["bashful", "Keep that up and supper's going to burn."],
        [["surprised", "Eek!", "bang"], ["happy", "Oh, it's you. Who else would it be, silly?"]],
        ["bashful", "Arms around me from behind? Where did you learn that? The pictures?"],
        ["happy", "You can stay there while I work. Just don't jiggle my elbow."],
        ["bashful", "Your chin's on my shoulder. It tickles!", "shake"],
        ["happy", "Mmm. Now I can't reach anything. Worth it."],
        ["bashful", "If Mrs. Kowalski looks in the window she'll faint."],
        ["happy", "I knew it was you. You're the only one who sneaks up that quietly."],
        ["happy", "Hello, you. Rest your chin right there. That's your spot."]],
    3: [["bashful", "Your hands are wandering, mister. ...I didn't say they had to stop."],
        ["bashful", "You're breathing on my neck on purpose. I know you are. My knees know it too."],
        [["surprised", "Oh!", "gasp"], ["down", "...Oh. I see. Hello to you too.", "sway"]],
        ["bashful", "If you keep holding me like that, I'm turning this stove off. ...I'm turning it off.", "sway"],
        ["bashful", "Goosebumps. You always give me goosebumps."]] } },

  { id: "pat", b: "touch", label: "Playful slap on the butt", tier: 2, love: 3, when: c => c.awake && !c.inBed && !c.sitting, fx: "jump bang",
    first: [["surprised", "Hey!", "jump bang"], ["surprised", "Did you just...?", "turn"], ["bashful", "Well! I never! ...Do it again and see what happens.", "hips"]], lines: {
    2: [[["surprised", "Eek!", "jump bang"], ["pouty", "You scoundrel!", "stamp"]],
        [["surprised", "Hey!", "jump"], ["wink", "Watch it, buster. I bite back."]],
        [["surprised", "Yip!", "jump bang"], ["bashful", "The curtains are open! ...Hmph.", "cross"]],
        [["surprised", "Ooh!", "jump"], ["pouty", "You're lucky I don't have my wooden spoon!", "stamp"]],
        [["surprised", "Hey!", "jump bang"], ["bashful", "What if somebody saw?", "mouth"]],
        [["surprised", "Eep!", "jump"], ["wink", "Two can play that game, you know.", "hips"]],
        [["surprised", "Oh!", "jump bang"], ["pouty", "That's for the bedroom, mister! Not the hallway!", "cross"]],
        [["surprised", "Hey!", "jump"], ["beaming", "Ha! You're a bad, bad man.", "bounce"]],
        [["surprised", "Yow!", "jump bang"], ["pouty", "My mother never warned me about this part of marriage!", "stamp"]],
        [["surprised", "Hmph!", "jump"], ["wink", "Was that a love tap? Felt more like a drum solo."]]],
    3: [[["surprised", "Oh!", "jump"], ["bashful", "Is that... an invitation?"]],
        [["surprised", "Ooh!", "jump"], ["bashful", "Careful. You start something, you'll have to finish it. ...Gently."]],
        [["surprised", "Hey!", "jump bang"], ["bashful", "I'm keeping score, you know. I'm just too shy to collect."]],
        [["surprised", "Eek!", "jump"], ["bashful", "Again? You're incorrigible. ...I like incorrigible. A little."]],
        [["surprised", "Oh!", "jump"], ["down", "You've been eyeing that all day, haven't you? ...I noticed."]],
        [["surprised", "Mm!", "jump"], ["bashful", "Is that how you say hello now? ...Hello to you too, I suppose."]]] },
    situ: { back: [[["surprised", "Eek!", "jump bang"], ["wink", "Keep your hands where I can see them, or no dessert!", "turn"]],
                   [["surprised", "Hey!", "jump"], ["pouty", "I'm cooking! You'll make me spill!", "turn"]]] },
    again: [["pouty", "My poor bottom's going to be black and blue! ...Okay, one more.", "hips"],
            [["surprised", "Again?!", "jump"], ["pouty", "That's it. I'm wearing a cushion back there.", "stamp"]]] },

  { id: "neck", b: "touch", label: "Kiss her neck", tier: 2, love: 4, when: AWAKE, busyNo: true, fx: "hearts3",
    first: [["surprised", "Oh...", "shake"], ["bashful", "Oh my. Nobody's ever... that's a very sensitive spot, you know."]], lines: {
    2: [["bashful", "That's not fair. You know what that does to me.", "sway"],
        ["bashful", "Goosebumps. Look! All down my arm!"],
        [["bashful", "Just behind my ear..."], ["down", "...Yes. There. Oh, I can't believe I said that.", "sway"]],
        [["surprised", "Oh!", "gasp"], ["bashful", "My knees just went. Hold me up."]],
        ["bashful", "If you leave a mark, I'll have to wear a scarf to church!"],
        [["bashful", "Slower..."], ["down", "...Please.", "sway"]],
        [["bashful", "Oh my..."], ["bashful", "...Where were we going with this? I forgot."]],
        ["bashful", "Your whiskers! It tickles! ...Don't stop.", "shake"],
        ["bashful", "That's my weak spot. You found it. Now I'm in trouble."],
        [["surprised", "Mmm!", "mouth"], ["bashful", "I made a noise. I did not make a noise."]]],
    3: [[["bashful", "Down a little..."], ["down", "...A little more. If you want."]],
        ["bashful", "Darling, you kiss me there and I'm yours. I'm hopeless.", "sway"],
        [["bashful", "Mmm..."], ["down", "...The bedroom's that way. In case you forgot. I'm only mentioning it."]],
        ["bashful", "Now my collarbone's jealous. Did I say that? I said that.", "hearts2"],
        ["bashful", "I'm melting. Somebody call the fire department."]] } },

  { id: "lap", b: "touch", label: "Pull her onto your lap", tier: 2, love: 4, when: c => c.awake && c.room === "living", busyNo: true, fx: "hop hearts3", lines: {
    2: [[["surprised", "Whoa!", "hop"], ["bashful", "I'm too heavy! ...You don't mind?"], ["happy", "...Then I'm staying."]],
        ["bashful", "I fit right here. Like it was made for me."],
        [["surprised", "Oh!", "hop"], ["beaming", "Ha! You could have asked!"]],
        ["bashful", "Your lap is the comfiest chair in the house."],
        [["surprised", "Eek!", "hop bang"], ["happy", "Okay, I'll stay. For a minute. Or ten."]],
        ["happy", "Arms around my waist. There. Now I'm a present all wrapped up."],
        ["bashful", "What if somebody walks in? ...Nobody walks in. We live alone. Ha!"],
        [["surprised", "Whoa!", "hop"], ["bashful", "Is this a chair or a proposal?"]],
        ["happy", "I'll sit here and you can tell me about your day. Into my ear."],
        ["bashful", "My legs don't reach the floor. Hold on tight."]],
    3: [["bashful", "Well, hello. ...Comfy? I'm not too heavy?"],
        [["surprised", "Oh!", "gasp"], ["down", "...Something tells me you're happy to see me."]],
        ["kiss", "Lap's taken. By me. Permanently.", "kiss"],
        ["bashful", "If I wiggle, you'll be in trouble. ...I'll try very hard not to wiggle.", "hearts3"],
        [["bashful", "Now what are you going to do with me?"], ["down", "...You don't have to tell me. I'm only asking."]]] } },

  { id: "shoulders", b: "touch", label: "Rub her shoulders", tier: 2, love: 3, when: AWAKE, lines: {
    2: [["happy", "Oh, that's the spot. You have magic hands.", "sway"],
        ["bashful", "Lower. ...A little lower. Perfect."],
        ["happy", "My shoulders have been in knots since the laundry. Oh, that's heaven."],
        ["happy", "Mmm. Little circles. Just like that."],
        ["bashful", "Ooh, careful, that one's ticklish!", "shake"],
        ["happy", "Who taught you to do that? Never mind. Don't stop."],
        ["sleepy", "I'm going to fall asleep standing up. Keep going."],
        ["happy", "You should open a parlor. You'd make a mint."],
        ["happy", "Right between the shoulder blades. Yes! That's where all the ironing goes."],
        [["happy", "Mmm..."], ["bashful", "Did I just purr? I did not just purr."]]],
    3: [["bashful", "Your hands are wandering. I'll... allow it.", "sway"],
        ["bashful", "If you keep this up, I'll owe you one. I'll think of how to pay you back. Privately."],
        ["bashful", "Your thumbs on my neck... I've got goosebumps all over."],
        [["bashful", "Should I take my dress off the shoulders? So you can reach?"], ["down", "...Only to help. I'm being practical."]],
        ["bashful", "You know this always leads somewhere. ...I don't mind where."]] } },

  { id: "thigh", b: "touch", label: "Hand on her knee", tier: 2, love: 3, when: c => c.awake && c.sitting, busyNo: true, lines: {
    2: [[["bashful", "Mister! At the table?"], ["bashful", "...Your hand's very warm."]],
        ["bashful", "A hand on my knee. Very forward, mister. Very forward."],
        ["bashful", "That's my knee. ...And that's above my knee. Oh my."],
        [["surprised", "Oh!", "gasp"], ["bashful", "...I didn't say move it."]],
        ["bashful", "My stockings! You'll give me a run. ...I don't care."],
        ["bashful", "Like at the drive-in. You always put your hand right there."],
        ["bashful", "And what's that hand planning? ...Don't tell me. I'll blush."],
        ["bashful", "If you keep it there, I can't concentrate on anything."],
        [["bashful", "Oh my."], ["happy", "...Leave it there. I like it there."]],
        ["bashful", "Your thumb's drawing little circles. That's cheating."]],
    3: [["bashful", "Higher, and we're skipping dessert. ...I'm only saying."],
        [["bashful", "My knee's not the only thing you can hold."], ["down", "...Oh, my. I'm going to pretend I didn't say that."]],
        [["bashful", "Darling..."], ["down", "...Higher. If you like. ...I like.", "hearts2"]],
        ["bashful", "You know exactly what you're doing. I wish I did."]] } },

  { id: "makeout", b: "touch", label: "Make out", tier: 2, love: 5, when: c => c.awake && !c.busy, fx: "kiss hearts6",
    first: [["bashful", "We're married. It's allowed. ...Isn't it?"], ["kiss", "Oh, who cares.", "kiss hearts6"]], lines: {
    2: [["bashful", "Mmm... I've been waiting for that all day. Don't tell."],
        [["kiss", "..."], ["kiss", "......"], ["bashful", "Whew. Is it warm in here?"]],
        [["kiss", "..."], ["bashful", "If the neighbors are watching, they're getting a show."]],
        [["kiss", "..."], ["bashful", "You've been practicing. On who? ...Never mind, on me."]],
        ["kiss", "Mmm. You kiss like you mean it."],
        [["kiss", "..."], ["bashful", "My lipstick's everywhere. So's yours. Ha!"]],
        [["kiss", "..."], ["kiss", "..."], ["bashful", "Like we're seventeen at the drive-in again."]],
        ["bashful", "Don't stop at one. Or ten. ...Is that greedy?"],
        [["kiss", "..."], ["bashful", "I can't feel my lips. I don't care."]],
        [["kiss", "..."], ["bashful", "I think my hair's coming undone. ...Keep going."]]],
    3: [["bashful", "Don't stop. Please don't stop. ...Was that too eager?"],
        [["kiss", "..."], ["kiss", "......"], ["bashful", "Bedroom? ...Or here. Here's fine. I didn't mean to say that out loud."]],
        [["kiss", "..."], ["bashful", "You're making it very hard to be a lady."]],
        [["kiss", "..."], ["down", "Your hands in my hair... I like that. I wasn't going to say."]],
        [["kiss", "..."], ["bashful", "Darling, if we keep this up, I can't be held responsible."]]] } },

  { id: "caress", b: "touch", label: "Caress her", tier: 3, love: 4, when: AWAKE, busyNo: true, fx: "hearts4 sway",
    first: [["bashful", "Your hands..."], ["bashful", "I feel like I'm melting. Is it always going to feel like this?"]], lines: {
    3: [["bashful", "Mmm. Keep going. ...Please."],
        ["kiss", "You make me feel so beautiful."],
        [["bashful", "I know where this is going."], ["down", "...I'm not stopping it."]],
        ["bashful", "Your hands know exactly where to go. How do they know? Mine don't."],
        [["anxious", "Is this... am I doing alright?"], ["bashful", "...Then don't you dare stop now."]],
        ["bashful", "I'm still so shy with you. Isn't that silly? ...Don't stop looking."],
        [["bashful", "Mmm..."], ["surprised", "Darling, the curtains. The curtains!", "gasp"]],
        ["kiss", "Every time you touch me it's like the first time."],
        ["bashful", "Slow down. I want to remember every second. And I'm nervous. Both."],
        ["bashful", "Is it hot in here or is it just your hands?"]] } },
  // ---------------------------------------------------------------- fade-to-black scenes (Head over heels)
  // Implied only: lead-up lines, then the fade. fadeStay: afterwards she's still in this room (AFTERGLOW_STAY).
  { id: "undress", b: "touch", label: "Undress her", tier: 3, love: 5, when: c => c.awake && c.room === "bedroom", fade: true,
    sits: { bed: c => c.inBed }, only: ["bed"],
    first: [["bashful", "Here? With the lamp on?"], ["down", "...Just this once. Don't look so pleased with yourself."],
            ["bashful", "Could you help me with the buttons? My fingers won't work.", "back"],
            ["bashful", "(She turns back to you, and lets her {dress} slip off her shoulders.)", "slip", N],
            ["bashful", "(Then lower. She holds it there, blushing to her ears.)", "undressB hearts3", N],
            ["anxious", "Well? Say something, silly. Before I lose my nerve.", "undressB"]], lines: {
    3: [[["bashful", "Slowly, darling? I'm a little nervous.", "back"], ["bashful", "(One button. Two. Her {dress} slides off her shoulders.)", "slip", N],
         ["bashful", "(She lets it fall a little lower, peeking up at your face.)", "undressA hearts3", N], ["kiss", "...Come here. Kiss me so I stop shaking.", "undressA"]],
        [["surprised", "Oh! It's like that, is it?", "gasp"], ["bashful", "(She turns, and lets you find the fastening.)", "back", N],
         ["bashful", "(She turns back slowly, the {dress} sliding down her arms.)", "slip", N],
         ["bashful", "Don't stare! ...Okay. You can stare.", "undressB hearts3"], ["bashful", "(Then she reaches for the lamp.)", "undressB", N]],
        [["bashful", "Close your eyes. ...No peeking.", "slip"], ["down", "...Okay. You can open them. Slowly.", "undressA hearts4"]],
        [["bashful", "Turn the lamp down a little first?"], ["bashful", "(In the low light, she slips the {dress} from her shoulders.)", "slip", N],
         ["bashful", "I still get shy. Isn't that silly? After all this time.", "undressB"], ["kiss", "...Kiss me so I forget to be shy.", "undressB hearts3"]],
        [["bashful", "I'll try to be... alluring. Don't laugh.", "back"], ["bashful", "(She takes her time, looking back over her shoulder, then giggles at herself.)", "back", N],
         ["bashful", "(Then she turns, and lets it slip.)", "slip", N], ["down", "Well? Was it... worth the wait?", "undressA hearts3"]],
        [["bashful", "Your hands are shaking. ...So are mine.", "back"], ["bashful", "(Together you work it loose.)", "slip", N],
         ["happy", "There. Just you and me.", "undressA hearts4"]],
        [["bashful", "I wore my nicest slip. Just in case. Is that silly?"], ["bashful", "(The {dress} slides down, and she does a shy little turn for you.)", "slip", N],
         ["anxious", "Do you like it?", "undressB hearts3"], ["bashful", "...Good. Then help me out of it?", "undressB"]],
        [["bashful", "Undo me, darling?", "back"], ["bashful", "(She holds very still while you do.)", "back", N],
         ["bashful", "(She holds the front of her {dress} to her chest a moment longer, then lets it fall.)", "undressB hearts3", N], ["kiss", "...All yours.", "undressB"]],
        [["bashful", "I've been waiting all day for you to ask. I was too shy to ask first."], ["bashful", "(She shrugs the {dress} off one shoulder, then the other.)", "slip", N],
         ["bashful", "(She steps closer, cheeks pink.)", "undressA hearts4", N], ["kiss", "Don't make me wait. I'll get nervous again.", "undressA"]],
        [["bashful", "Mother would faint. Good thing Mother isn't here.", "back"], ["bashful", "(She giggles as it all comes loose.)", "slip", N],
         ["bashful", "Now you. Fair's fair. ...I'll close my eyes. Partly.", "undressA hearts3"]]] },
    situ: { bed: [[["bashful", "Under the covers? ...Turn around first.", "hearts3"], ["bashful", "(A moment later her {dress} lands on the floor beside the bed.)", "", N]],
                  [["bashful", "(She wriggles under the quilt, and a moment later her {dress} appears over the edge.)", "hearts2", N], ["bashful", "Oops. I dropped something.", "hearts3"]],
                  [["bashful", "Help me with this? It's all tangled.", "hearts2"], ["bashful", "(The {dress} comes off over her head, and she pulls the sheet right up to her chin.)", "", N], ["bashful", "...Well? Come in, it's cold."]],
                  [["bashful", "Turn out the lamp first? Please?"], ["bashful", "(In the dark, you hear the soft rustle of cotton.)", "hearts3", N]],
                  [["bashful", "I'm already under the covers. I had a head start.", "hearts2"], ["bashful", "(She tosses her {dress} without looking. It lands on your head.)", "", N], ["beaming", "Ha! Sorry!"], ["down", "...I didn't mean to throw it that hard."]],
                  [["bashful", "Will you... do it for me?"], ["bashful", "(She lifts her arms and lets you slip it off, eyes squeezed shut.)", "hearts3", N]],
                  [["bashful", "Slowly... I'm shy tonight.", "hearts2"], ["bashful", "(She tucks the sheet around herself and peeks out at you.)", "", N]],
                  [["bashful", "(She drapes her {dress} over the bedpost, and holds the quilt open for you without quite looking at you.)", "hearts3", N], ["bashful", "Well? It's warmer in here."]],
                  [["bashful", "You took too long. I did it myself. ...I was nervous.", "hearts2"], ["bashful", "(Her {dress} is already folded neatly on the nightstand.)", "", N]],
                  [["kiss", "Kiss me first. It helps.", "kiss"], ["bashful", "(Somewhere in the kissing, the {dress} disappears.)", "hearts4", N]]] } },

  { id: "carry", b: "touch", label: "Carry her to bed", tier: 3, love: 5, when: c => c.awake && c.room !== "bedroom" && !c.busy, fade: true,
    first: [["surprised", "Eek! Put me down!", "hop bang"], ["beaming", "...No, don't. Don't put me down.", "hearts4"]], lines: {
    3: [[["beaming", "My hero!", "hop"], ["bashful", "...To the bedroom? Oh, my.", "hearts4"]],
        [["surprised", "Whoa!", "hop"], ["bashful", "Mind the door frame, darling."]],
        [["surprised", "Oh!", "hop bang"], ["bashful", "Like a bride over the threshold. ...I'm just as nervous as I was then.", "hearts3"]],
        [["beaming", "Ha! Don't drop me!", "hop"], ["bashful", "...Gently. On the bed. Gently.", "hearts3"]],
        [["surprised", "Eek! The dishes!", "hop"], ["bashful", "...Oh, forget the dishes.", "hearts4"]],
        [["bashful", "Swept right off my feet. Literally."], ["kiss", "...Hurry. Before I start blushing.", "kiss"]],
        [["surprised", "Whoa! I'm too heavy!", "hop"], ["bashful", "...You don't think so? Then carry on, mister.", "hearts3"]],
        [["beaming", "Ha! Like Rhett Butler!", "hop"], ["bashful", "...Frankly, my dear, I'm too nervous to think of a line.", "hearts4"]],
        [["bashful", "Oh! I've still got my apron on!"], ["down", "...You'll take care of that? I'm all thumbs.", "hearts3"]],
        [["surprised", "Mmph!", "hop"], ["bashful", "(She hides her face in your neck the whole way down the hall.)", "hearts4", N]]] } },

  { id: "couch", b: "touch", label: "Take her on the couch", tier: 3, love: 5, when: c => c.awake && c.room === "living" && !c.busy, fade: true, fadeStay: true,
    first: [["surprised", "Here? On the couch?", "gasp"], ["bashful", "What if someone comes to the door?"], ["down", "...Then they'll have to wait. Oh my goodness, listen to me.", "hearts4"]], lines: {
    3: [[["bashful", "The couch? Mother picked out this couch."], ["down", "...Don't tell her.", "hearts3"]],
        [["bashful", "The curtains are open!"], ["bashful", "(She tugs them shut, then sits beside you, holding your hand very tightly.)", "hearts4", N]],
        [["bashful", "We never make it to the bedroom, do we?"], ["kiss", "...I don't mind.", "kiss hearts3"]],
        [["surprised", "Oh!", "hop"], ["bashful", "(She tumbles back onto the cushions, giggling nervously, and pulls you with her.)", "hearts4", N]],
        [["bashful", "Turn the radio up first? So nobody hears us."], ["bashful", "(The radio plays on over everything that follows.)", "notes3 hearts3", N]],
        [["bashful", "The springs squeak! The neighbors will hear!"], ["down", "...Let them, I suppose.", "hearts4"]],
        [["anxious", "Right here? Right now?"], ["kiss", "...Yes. Before I lose my nerve.", "kiss hearts4"]],
        [["bashful", "(She slips off her shoes and lies back against the armrest, cheeks pink.)", "hearts3", N], ["bashful", "Well? I'm... I'm ready, mister."]],
        [["kiss", "...", "kiss"], ["bashful", "(One cushion, then another, ends up on the floor.)", "hearts4", N]],
        [["bashful", "Is this why we bought the long couch?"], ["down", "...Come here.", "hearts4"]]] } },

  { id: "table", b: "touch", label: "Bend her over the table", tier: 3, love: 5, when: c => c.awake && c.room === "dining" && !c.busy, fade: true, fadeStay: true,
    lead: [
      [["bashful", "(She turns her back to you, hesitates, then leans forward, palms flat on the table.)", "bend", N], ["bashful", "(She reaches back and, blushing, flips her {dress} up over her hips.)", "hike hearts3", N]],
      [["bashful", "(She bends over the table, slow and a little shaky, and braces her hands.)", "bend hearts2", N], ["bashful", "(One hand reaches back. Up goes her {dress}. She hides her face in her arm.)", "hike hearts4", N]],
      [["bashful", "(She plants her hands on the table and takes a deep breath.)", "bend", N], ["bashful", "(She glances back at you, pink-cheeked, and lifts her {dress} out of the way.)", "hike hearts3", N]],
    ],
        first: [["surprised", "On the dining table?", "bang"], ["bashful", "We eat on this table!"], ["down", "...I'll use the good tablecloth after. I can't believe I'm saying yes.", "back"]], lines: {
    3: [[["surprised", "Oh!", "gasp"], ["bashful", "(She turns, braces her hands on the table, and peeks back at you.)", "back", N], ["bashful", "Like... like this?", "back hearts3"]],
        [["bashful", "Clear the plates first? My hands are shaking."], ["bashful", "(She sweeps the napkins aside and leans over the table.)", "back hearts4", N]],
        [["bashful", "The candlesticks!"], ["bashful", "(One rolls onto the rug. Neither of you notices.)", "back hearts4", N]],
        [["bashful", "Dessert, mister? ...Oh, that sounded so silly."], ["bashful", "(She bends over the table, slow, and peeks back over her shoulder.)", "back hearts3", N]],
        [["surprised", "Here? Now?", "hop"], ["down", "...Yes. Here. Now. Don't look at my face, I'm blushing.", "back hearts4"]],
        [["bashful", "(She takes your hand and puts it on her hip, not quite looking at you.)", "back", N], ["bashful", "I think you know what to do from here. ...I hope you do.", "back hearts3"]],
        [["bashful", "If Mother could see her wedding china now...", "back"], ["bashful", "...Hold on to me?", "back hearts4"]],
        [["bashful", "I'll never look at Sunday dinner the same way.", "back"], ["bashful", "(The table creaks. She squeaks.)", "back hearts4", N]],
        [["anxious", "Is... is this right?", "back"], ["bashful", "(She arches against your hands, and lets out a shaky breath.)", "back hearts3", N]],
        [["bashful", "Lock the front door?", "back"], ["down", "...Never mind. Hurry.", "back hearts4"]]] } },

  { id: "counter", b: "touch", label: "Bend her over the counter", tier: 3, love: 5, when: c => c.awake && c.room === "kitchen", fade: true, fadeStay: true,
    lead: [
      [["bashful", "(She turns her back to you, hesitates, then leans forward, palms flat on the counter.)", "bend", N], ["bashful", "(She reaches back and, blushing, flips her {dress} up over her hips.)", "hike hearts3", N]],
      [["bashful", "(She bends over the counter, slow and a little shaky, and braces her hands.)", "bend hearts2", N], ["bashful", "(One hand reaches back. Up goes her {dress}. She hides her face in her arm.)", "hike hearts4", N]],
      [["bashful", "(She plants her hands on the counter and takes a deep breath.)", "bend", N], ["bashful", "(She glances back at you, pink-cheeked, and lifts her {dress} out of the way.)", "hike hearts3", N]],
    ],
        first: [["surprised", "In the kitchen?", "bang"], ["bashful", "With the stove on?"], ["down", "...Turn it off. Quickly. Before I change my mind.", "back"]], lines: {
    3: [[["surprised", "Oh! The flour!", "gasp"], ["bashful", "(She leans over the counter, flour on her hands, and giggles nervously.)", "back hearts3", N]],
        [["bashful", "Not in front of the icebox. ...Oh, who cares.", "back"], ["bashful", "(She grips the counter's edge.)", "back hearts4", N]],
        [["bashful", "(You catch her at the sink. She doesn't turn around. She just leans forward, very slowly.)", "back hearts3", N], ["down", "...I was hoping you'd do that. I couldn't ask."]],
        [["bashful", "My apron's still on!", "back"], ["down", "...Leave it on, I suppose.", "back hearts4"]],
        [["surprised", "Mister!", "jump"], ["bashful", "(She turns the burner off with one hand and reaches back for you with the other, blushing to her ears.)", "back hearts4", N]],
        [["bashful", "Is this what they mean by kitchen help?", "back"], ["bashful", "(The cookie jar rattles.)", "back hearts3", N]],
        [["bashful", "What if the milkman comes?", "back"], ["down", "...He can wait. Oh my goodness.", "back hearts4"]],
        [["bashful", "(She plants her palms on the counter and glances shyly over her shoulder.)", "back hearts3", N], ["bashful", "Well? Supper can wait."]],
        [["bashful", "I'll never be able to make pie on this counter again without blushing.", "back"], ["bashful", "...Hold my hips? Gently.", "back hearts4"]],
        [["bashful", "I've been thinking about this all day. I didn't know how to say it.", "back"], ["kiss", "...", "back hearts4"]]] } },

  // 8 Dec (person's approved list): sit her on the counter. Front view: she perches on the edge (her locked sit_A), then
  // knees parted and whatever she wears rolled up to her waist so her underwear shows (counter_part, hand-drawn roll); fade.
  { id: "countersit", b: "touch", label: "Sit her on the counter", tier: 3, love: 5, when: c => c.awake && !c.inBed && c.room === "kitchen", fade: true, fadeStay: true,
    // in just her lingerie there is nothing to roll up: her own lead-ups
    lead: c => !OUTFITS[c.outfit] ? COUNTER_LEAD : OUTFITS[c.outfit].word === "slip" ? COUNTER_BARE : OUTFITS[c.outfit].word === "robe" ? COUNTER_ROBE : COUNTER_LEAD,
    first: [["surprised", "On the counter? Me?", "bang"], ["bashful", "That's where I roll out the pie crust!"], ["bashful", "...Alright. Lift me up. Carefully. I'm not as light as I look.", "hearts3"]], lines: {
    3: [[["surprised", "Oh! Put me down! ...No, don't.", "hop"], ["bashful", "I'm sitting on the counter like a sack of flour. Is this... is this how it goes?"]],
        [["bashful", "Mind the sugar bowl!"], ["bashful", "...Is my face red? It feels red.", "hearts2"]],
        [["anxious", "Somebody could see through the window!"], ["bashful", "...Draw the curtain. Then, alright. Yes.", "hearts3"]],
        [["bashful", "You're looking at me like I'm dessert."], ["down", "...I don't mind. I'm just not used to it."]],
        [["surprised", "Eek! Your hands are cold!", "jump"], ["bashful", "No, keep them there. I'll get used to it.", "hearts3"]],
        [["bashful", "Mother would have a fit if she knew what her good counter was for."], ["down", "...Don't tell her. Please don't stop, either."]],
        [["bashful", "I don't know what to do with my hands."], ["bashful", "...Here? On your shoulders? Okay.", "hearts3"]],
        [["anxious", "Is it silly that I'm nervous? We're married!"], ["bashful", "...I'm still nervous. In a nice way.", "hearts3"]],
        [["bashful", "(She sits very straight, the way she does at church, and goes pink to the ears.)", "", N], ["bashful", "Well? I'm up here now."]],
        [["bashful", "Supper's going to be late."], ["down", "...Very late. I don't mind one bit.", "hearts3"]]] } },

  // 8 Dec: ask what she has on underneath. She blushes, says (her everyday things or the set she's wearing: {under}),
  // and gives you a little peek (hem: her tease-dance hem lift in day dresses, hands on hips in nightwear).
  { id: "underneath", b: "talk", label: "Ask what's underneath", tier: 2, love: 3,
    when: c => c.awake && !c.inBed && !c.sitting && !(OUTFITS[c.outfit] && OUTFITS[c.outfit].lg), lines: {
    2: [[["surprised", "Underneath? You mean...", "gasp"], ["bashful", "...{under}. Why on earth do you want to know?"], ["bashful", "...Oh. Oh, I see.", "hearts2"]],
        [["bashful", "That's a very forward question, mister."], ["down", "...{under}. There. Now you know.", "hearts2"]],
        [["bashful", "You can't just ASK a girl that!"], ["bashful", "...It's {under}, if you must know.", "hearts2"]],
        [["anxious", "Is something showing?!", "gasp"], ["bashful", "Oh. No. You're just curious. ...{under}.", "hearts2"]],
        [["bashful", "(She goes pink and tugs at her {dress}.)", "", N], ["bashful", "{under}. Don't make that face.", "hearts2"]],
        [["bashful", "I'm not telling you."], ["bashful", "...Alright, I am. {under}.", "hearts2"]],
        [["surprised", "In broad daylight?"], ["down", "...{under}. Now stop smiling like that.", "hearts2"]],
        [["bashful", "Why, are you planning something?"], ["bashful", "...{under}. In case you are.", "hearts2"]],
        [["bashful", "That's between me and my dresser drawer."], ["bashful", "...And you, I suppose. {under}.", "hearts2"]],
        [["anxious", "Do you really want to know?"], ["bashful", "{under}. ...My cheeks are on fire.", "hearts2"]]],
    3: [[["bashful", "You want to know? Or you want to see?"], ["bashful", "...{under}. Here, just a peek.", "hem"], ["bashful", "That's all! Oh my goodness.", "hearts3"]],
        [["bashful", "I wondered when you'd ask."], ["bashful", "{under}. Look, if you like... quickly.", "hem"], ["bashful", "There. Was that alright?", "hearts3"]],
        [["anxious", "Promise you won't laugh?"], ["bashful", "{under}.", "hem"], ["bashful", "You're not laughing. Good.", "hearts3"]],
        [["bashful", "(She glances at the window, then at you.)", "", N], ["bashful", "{under}. ...See for yourself.", "hem"], ["kiss", "That's your peek for today, mister.", "hearts3"]],
        [["bashful", "I put on {under} this morning. For you."], ["bashful", "...I was too shy to say so.", "hem"], ["bashful", "There. Now you know.", "hearts3"]],
        [["surprised", "You noticed something?", "gasp"], ["bashful", "{under}. ...I hoped you would.", "hem hearts2"]],
        [["bashful", "Guess."], ["bashful", "...No, I can't stand it. {under}.", "hem"], ["bashful", "Oh, my face.", "hearts3"]],
        [["bashful", "It's {under}."], ["anxious", "Do you... want to check?", "hem"], ["bashful", "...Okay. Just a little.", "hearts3"]],
        [["bashful", "A lady never tells."], ["bashful", "...But a wife can show. A little. {under}.", "hem"], ["kiss", "Mwah. Now behave.", "hearts3"]],
        [["bashful", "(She takes a breath, then lifts her chin bravely.)", "", N], ["bashful", "{under}.", "hem"], ["bashful", "...I'm going to go hide in the pantry now.", "hearts3"]]] },
    situ: { night: { 2: [[["bashful", "Under my {dress}? At this hour?"], ["bashful", "...{under}. Goodnight, nosy.", "hearts2"]]],
                     3: [[["bashful", "Under my {dress}? Not much, at this hour."], ["bashful", "{under}. ...Come and see, if you like.", "hem hearts3"]]] } } },

  // 8 Dec: slip the strap of her dress off her shoulder and kiss it (strap_A: her dress slid off her right shoulder,
  // drawn by hand; in just her lingerie she keeps her usual pose and the lines carry it)
  { id: "strap", b: "touch", label: "Strap off + shoulder kiss", tier: 2, love: 3, when: c => c.awake && !c.inBed && !c.sitting && !["nightshirt", "sunday_navy", "sunday_turquoise"].includes(c.outfit), lines: {   // v2 (person): not in the nightshirt or Sunday dresses
    2: [[["surprised", "(You slide the shoulder of her {dress} down. She holds very still.)", "strap", N], ["bashful", "(You kiss her bare shoulder. She shivers.)", "hearts2", N], ["bashful", "...Oh. Do that again?"]],
        [["bashful", "What are you... oh.", "strap"], ["bashful", "(Your lips brush her shoulder. Goosebumps.)", "hearts2", N], ["bashful", "That tickles. ...Don't stop."]],
        [["anxious", "My strap!", "strap"], ["bashful", "(A soft kiss on her shoulder. She melts a little.)", "hearts2", N], ["bashful", "...Never mind my strap."]],
        [["bashful", "(She tilts her head away to give you room, blushing.)", "strap", N], ["bashful", "Is that... is that a good spot?", "hearts2"]],
        [["bashful", "Mister, my {dress} is falling down.", "strap"], ["bashful", "(You kiss her shoulder.)", "hearts2", N], ["down", "...Oh. On purpose. I see."]],
        [["surprised", "Oh!", "strap"], ["bashful", "Your mouth is so warm.", "hearts2"]],
        [["bashful", "(She closes her eyes when the strap slips.)", "strap", N], ["bashful", "(You kiss the curve of her shoulder. She sighs.)", "hearts2", N]],
        [["anxious", "Someone could walk in.", "strap"], ["bashful", "...Nobody's going to walk in. Kiss it again.", "hearts2"]],
        [["bashful", "My shoulder? Of all places?", "strap"], ["bashful", "...Huh. I see why, now.", "hearts2"]],
        [["bashful", "(She giggles nervously as the strap slides down her arm.)", "strap", N], ["bashful", "You're a very sneaky husband.", "hearts2"]]],
    3: [[["bashful", "(The strap slips off her shoulder. She doesn't fix it.)", "strap", N], ["bashful", "(You kiss her shoulder, slow. She leans back against you.)", "hearts3", N], ["bashful", "...Mmm. More, please."]],
        [["bashful", "Is the other one next?", "strap"], ["bashful", "...I'm only asking. I don't mind. Oh, goodness.", "hearts3"]],
        [["bashful", "(You slip the strap down. Her {dress} rolls down a little with it. She holds her breath.)", "strap", N], ["bashful", "(A kiss on her shoulder, one on her neck.)", "hearts3", N], ["down", "...I'm all shivery."]],
        [["anxious", "If you keep doing that, I won't get anything done today.", "strap"], ["bashful", "...Keep doing that.", "hearts3"]],
        [["bashful", "(She lets the strap fall and turns her cheek toward you, shy.)", "strap", N], ["kiss", "Is that an invitation? ...It is now.", "hearts3"]],
        [["bashful", "You always find the spot that makes my knees weak.", "strap"], ["bashful", "(She wobbles. You steady her.)", "hearts3", N]],
        [["bashful", "(She shivers as your lips touch her shoulder.)", "strap hearts3", N], ["bashful", "I love you. ...Sorry. It just came out."]],
        [["bashful", "Oh, my strap... oh, never mind.", "strap"], ["bashful", "(She tips her head and gives you her neck, too.)", "hearts3", N]],
        [["bashful", "Slowly. I like it slowly.", "strap"], ["bashful", "...I can't believe I said that out loud.", "hearts3"]],
        [["surprised", "Ooh.", "strap"], ["bashful", "(She reaches back and finds your hand, and holds it there.)", "hearts3", N]]] } },

  { id: "eatout", b: "touch", label: "Go down on her", tier: 3, love: 5, when: c => c.awake && (c.room === "bedroom" || (c.room === "living" && c.sitting)), fade: true,
    fadeStay: c => c.room !== "bedroom",
    first: [["surprised", "You want to... what?", "bang"], ["bashful", "Is that... do people do that?"], ["bashful", "...Oh. Oh my. Okay.", "hearts4"]], lines: {
    3: [[["bashful", "You're going to... down there?"], ["bashful", "(She bites her lip and lies back, eyes on the ceiling.)", "hearts4", N]],
        [["bashful", "I was hoping... no, I wasn't going to say."], ["bashful", "(She lets her knees fall open, and covers her eyes with one hand.)", "hearts3", N]],
        [["bashful", "With the lamp on?"], ["down", "...Leave it on. No. Yes. Leave it.", "hearts4"]],
        [["bashful", "(You kneel. She grabs a cushion and presses it to her face.)", "hearts4", N], ["bashful", "Don't mind me. I'm just... oh."]],
        [["surprised", "Oh!", "gasp"], ["bashful", "(Her fingers find your hair.)", "hearts4", N]],
        [["bashful", "Darling... slowly. Please.", "hearts3"], ["bashful", "(She stops talking after that.)", "hearts4", N]],
        [["bashful", "I'll never be able to look at you at breakfast."], ["down", "...Don't stop to argue.", "hearts4"]],
        [["bashful", "(She hitches her {dress} up with a shy little smile, then looks away.)", "hearts3", N], ["anxious", "Is... is this alright?"]],
        [["bashful", "Mother never told me about this."], ["down", "...Mother didn't know what she was missing.", "hearts4"]],
        [["bashful", "Me? Being spoiled? I don't know what to do with my hands."], ["bashful", "(She closes her eyes and sighs your name.)", "hearts4", N]]] } },
  // ================================================================ GIVE (1956 prices, approximate)
  { id: "note", b: "give", label: "A love note", cost: 0, tier: 0, love: 3, gift: true, when: AWAKE, lines: {
    0: [[["surprised", "A note? For me?", "bang"], ["bashful", "\"Dear June...\" Oh, I'm not reading the rest out loud!", "sway"]],
        ["happy", "I'm putting this one in my keepsake box. With all the others.", "hearts2"],
        [["neutral", "\"Roses are red...\""], ["beaming", "Ha! That doesn't even rhyme! I love it.", "bounce"]],
        ["bashful", "You drew a little heart with an arrow. And our initials. Like a schoolboy.", "sway"],
        [["happy", "A note on office stationery?"], ["wink", "I see. Writing love notes on company time, mister?"]],
        ["bashful", "\"You're the cat's meow.\" Oh, you're so corny. Say it again in person."],
        [["neutral", "Your handwriting is just terrible."], ["happy", "...I can read every word, though. Every one.", "hearts2"]],
        ["happy", "I'll read it again after you go to work. And again at lunch. And again before supper."],
        [["bashful", "\"P.S. I love your laugh.\""], ["beaming", "Ha! ...Oh, now I'm doing it.", "bounce"]],
        ["bashful", "I'm going to tuck it in my apron pocket so it's with me all day."]],
    2: [["flirty", "Oh my. Some of these words should NOT be on paper.", "mouth"],
        [["bashful", "\"Tonight, I'm going to...\""], ["flirty", "...Mister! I'm burning this. After I read it twice.", "hearts3"]],
        ["kiss", "I'll write you one back. You'll have to wait till tonight to read it.", "kiss"]] },
    again: [["happy", "Another one? You're going to run out of paper, mister!"],
            ["happy", "My keepsake box is getting full! I'll need a bigger box.", "bounce"]] },

  { id: "flowers", b: "give", label: "Flowers", cost: 2, tier: 0, love: 5, gift: true, when: AWAKE, fx: "flowers hearts3", lines: {
    0: [[["surprised", "For me?", "hop"], ["beaming", "Oh, {flowers}! They're beautiful! I'll put them in water right away.", "bouquet sparkle"]],
        ["beaming", "{Flowers}! How did you know? I'm going to cry. I'm not crying.", "smell"],
        [["happy", "Mmm, smell them!", "smell"], ["bashful", "Nobody ever brought me {flowers} before. Except you. Always you.", "bouquet"]],
        [["surprised", "Oh!", "bouquet"], ["happy", "{Flowers}! The whole house is going to smell like spring."]],
        ["bashful", "For me? Just because? You don't need a reason? ...Oh, you're sweet.", "bouquet"],
        [["happy", "{Flowers}!", "smell"], ["happy", "I'll put them on the dinner table so I can look at them all through supper.", "bouquet"]],
        [["surprised", "Did you pick these yourself?", "bouquet"], ["beaming", "...From the florist? Even better. Ha!", "bounce"]],
        ["happy", "Mmm. {Flowers} are my favorite. Well, today they're my favorite.", "smell"],
        [["bashful", "I'm going to press one in my Bible.", "bouquet"], ["happy", "So I'll always remember today."]],
        [["beaming", "Look at them!", "bouquet sparkle"], ["anxious", "...Do we even own a vase? I'll use the milk bottle."]]],
    2: [["kiss", "{Flowers}! You spoil me rotten. Come here, you.", "bouquet"],
        [["beaming", "Oh! {Flowers}!", "smell"], ["flirty", "What did you do? ...I'm teasing. Thank you, darling.", "bouquet hearts2"]],
        [["happy", "{Flowers} for your best girl?", "bouquet"], ["wink", "I'd better be your only girl, mister."]],
        ["flirty", "I'll put one behind my ear for you. How do I look?", "smell"],
        [["beaming", "Ooh, {flowers}!", "bouquet"], ["kiss", "A kiss for each flower. Count them for me.", "kiss"]]] },
    again: [["happy", "More {flowers}? We're running out of vases! ...Don't stop.", "smell"],
            ["beaming", "The house is turning into a florist's shop! I love it!", "bouquet"]],
    situ: { pouty: [["pouty", "{Flowers} won't fix everything. ...They're very pretty, though.", "bouquet"]],
            anxious: [["anxious", "You brought me {flowers}? Then you're not tired of me. ...Are you?", "bouquet"]] } },

  { id: "chocolates", b: "give", label: "Chocolates", cost: 1.5, tier: 0, love: 4, gift: true, when: AWAKE, fx: "choc hearts2", lines: {
    0: [["happy", "A whole box of chocolates! I'll save the caramels for you. Well, half of them.", "chocbox"],
        [["beaming", "Chocolates!", "hop"], ["wink", "I'm eating one right now, before supper. Don't tell.", "choc"]],
        [["surprised", "A red box with a gold ribbon!", "choc"], ["bashful", "It's too pretty to open. ...I'm opening it.", "chocbox"]],
        [["happy", "Ooh! Which one's the cherry?", "chocbox"], ["pouty", "...That was coconut. I hate coconut. You can have that one."]],
        ["beaming", "Chocolates! I'm hiding these from myself. In the bread box. Don't tell me.", "chocbox"],
        [["surprised", "For me?", "choc"], ["happy", "I'll eat one a day so they last. ...Two a day.", "bounce"]],
        [["happy", "The kind with the little paper cups!", "chocbox"], ["bashful", "You remembered. I only mentioned it once."]],
        [["happy", "Mmm.", "choc"], ["beaming", "Oh, the nougat one! That's heaven in a paper cup.", "hop"]],
        ["happy", "I'll share. I'll share! ...After I take the good ones.", "chocbox"],
        [["bashful", "Chocolate makes me silly. I'm warning you.", "choc"], ["beaming", "Ha! Too late! Hee hee!", "bounce"]]],
    2: [["flirty", "Feed me one? ...Mmm. Now you have one. From me.", "chocbox hearts3"],
        [["happy", "Mmm.", "choc"], ["kiss", "Want to taste? ...Not the box. Me.", "kiss"]],
        ["wink", "Chocolates are the way to a woman's heart. You know that, don't you?", "chocbox"],
        [["flirty", "One for you, one for me...", "chocbox"], ["flirty", "...And one for later. In bed.", "hearts2"]],
        ["happy", "You know all my favorite things. That's the best present of all.", "chocbox"]] },
    again: [["pouty", "You're going to make me fat! ...Fatter. Hmph. Give it here.", "chocbox"],
            ["happy", "More chocolates? I'm going to roll down the street like a beach ball!", "choc"]] },

  { id: "ribbon", b: "give", label: "A pink hair ribbon", cost: 0.25, tier: 0, love: 3, gift: true, when: AWAKE, lines: {
    0: [["happy", "Pink! It'll go with my house dress. Tie it for me?", "sparkle"],
        [["surprised", "A ribbon!", "hop"], ["beaming", "Pink! Like the roses at our wedding.", "sparkle"]],
        ["bashful", "Pink velvet. Oh, it's so soft. I'll wear it to church.", "sway"],
        [["happy", "Pink as a peony!"], ["happy", "I'll wear it every Sunday. Every single one.", "model"]],
        ["happy", "Pink with a little lace edge! Oh, it's darling.", "sparkle"],
        [["bashful", "Tie it in a bow? ...Not too tight! There."], ["beaming", "How do I look?", "model"]],
        ["happy", "Now I have a ribbon for every day of the week. Almost.", "bounce"],
        [["surprised", "Pink satin!", "gasp"], ["happy", "I'll save it for a special occasion. Like tonight.", "sparkle"]],
        ["bashful", "You picked this out yourself? In the notions aisle? With all the ladies? Oh, you're brave."],
        [["happy", "Another pink one! I'll keep it with the others on my vanity.", "sparkle"], ["wink", "You know my favorite color, don't you?"]]] } },

  { id: "record", b: "give", label: "A record", cost: 1, tier: 1, love: 4, gift: true, when: AWAKE, fx: "notes3", lines: {
    1: [[["beaming", "Patti Page! Oh, put it on, put it on!", "hop"], ["bashful", "...We don't have a record player. I'll hold it and imagine."]],
        ["happy", "Doris Day! I'll sing it all day. You've been warned.", "dance"],
        [["surprised", "Elvis?", "gasp"], ["wink", "Don't tell Mother. She says his hips are a sin."]],
        ["happy", "Nat King Cole! Oh, his voice is like warm honey.", "sway"],
        [["beaming", "Frank Sinatra!", "hop"], ["bashful", "I used to have his picture on my mirror. ...Don't be jealous. You're better looking."]],
        [["happy", "The Platters! 'The Great Pretender'!", "notes3"], ["happy", "Someday we'll have a record player. Until then I'll hum it.", "bounce"]],
        ["beaming", "Bill Haley and His Comets! When it comes on the radio, we have to dance. It's the law.", "dance"],
        [["happy", "Perry Como.", "sway"], ["bashful", "This is the one they played at the social where we met. You remembered."]],
        ["happy", "Rosemary Clooney! I'll learn all the words. Even the silly ones.", "notes3"],
        [["happy", "Another record for the collection."], ["wink", "Someday we'll buy a hi-fi and play them all in a row."]]],
    2: [["flirty", "A slow song. I know what you're thinking. Hum it and hold me.", "sway"],
        [["happy", "Dean Martin!", "notes3"], ["flirty", "Every time he sings, I think of you.", "hips"]],
        ["kiss", "Our song! You found our song!", "kiss hearts3"]] } },

  { id: "perfume", b: "give", label: "Perfume", cost: 15, tier: 1, love: 8, gift: true, when: AWAKE, fx: "hearts4", lines: {
    1: [[["surprised", "Chanel? Real Chanel?", "hop bang"], ["anxious", "This must have cost a fortune!"], ["flirty", "...How do I smell?", "sway"]],
        [["surprised", "Perfume!", "gasp"], ["bashful", "Just a dab behind each ear. ...And one on my wrist. For you."]],
        [["happy", "Shalimar!", "hop"], ["bashful", "Mother wore this on Sundays. Now I'm a real lady."]],
        [["anxious", "You shouldn't have! What about the light bill?"], ["happy", "...Oh, I'm keeping it. Thank you, thank you!", "hearts4"]],
        [["surprised", "Joy by Jean Patou?", "bang"], ["beaming", "Oh, I feel like a movie star!", "model"]],
        ["bashful", "I'll only wear it for you. Not for church. Just you.", "sway"],
        [["happy", "Smell my wrist."], ["bashful", "...Well? Do I smell like Paris?", "hearts3"]],
        [["surprised", "That bottle is so pretty. I'll keep it on my vanity forever.", "gasp"], ["happy", "Even when it's empty.", "sparkle"]],
        [["beaming", "Perfume! A grown-up present!", "hop"], ["happy", "I'm a grown-up wife now. With perfume.", "model"]],
        ["happy", "I'll put a drop on your pillow so you dream of me.", "hearts3"]],
    2: [["flirty", "Where should I put it? ...Hmm. I'll let you find out later.", "hips"],
        [["happy", "Mmm.", "sway"], ["flirty", "Come closer. Closer. Now breathe in.", "hearts3"]],
        ["kiss", "You spoil me, darling. Let me thank you properly.", "kiss"]] },
    again: [["anxious", "More perfume? Darling, we'll be in the poorhouse! ...I love it.", "hearts3"]] },

  { id: "bracelet", b: "give", label: "A charm bracelet", cost: 10, tier: 1, love: 7, gift: true, when: AWAKE, fx: "hearts4 sparkle",
    first: [["surprised", "A charm bracelet!", "hop"], ["beaming", "With a little house charm, like ours! I'm never taking it off."]], lines: {
    1: [[["surprised", "Oh!", "hop"], ["beaming", "A little bird charm! It looks just like the robin outside our window."]],
        [["surprised", "A new charm!", "gasp"], ["happy", "A tiny heart! It even opens! ...There's nothing inside. I'll put a picture of you."]],
        [["beaming", "A little church bell!", "hop"], ["bashful", "For our wedding. Oh, you sentimental thing."]],
        [["happy", "A teeny tiny rolling pin!", "sparkle"], ["wink", "Is that a hint about my pie crust?"]],
        [["surprised", "A little streetcar!", "hop"], ["beaming", "For when I got lost! Ha! You'll never let me forget it."]],
        [["happy", "A four-leaf clover. For luck.", "sparkle"], ["bashful", "I already got lucky. I got you."]],
        [["beaming", "A little ice cream soda!", "hop"], ["happy", "With two straws! Oh, you remembered!", "hearts3"]],
        [["surprised", "A tiny typewriter!", "gasp"], ["happy", "From when I was a typist back home. You think of everything."]],
        [["happy", "Listen to it jingle!", "shake"], ["beaming", "Now you'll always hear me coming."]],
        [["bashful", "A little key.", "sparkle"], ["happy", "To your heart? ...Oh, don't answer, I'll cry."]]],
    2: [[["happy", "A little Eiffel Tower!", "sparkle"], ["flirty", "Will you take me to Paris someday? ...Or just pretend, tonight?"]],
        [["beaming", "A little stork?", "gasp"], ["bashful", "...Is that a hint, mister?", "mouth"]],
        ["kiss", "My bracelet's getting so full. Every charm is a little piece of us.", "kiss"]] } },
  // ================================================================ INTERACT
  { id: "dance", b: "act", label: "Ask her to dance for you", tier: 1, love: 5,
    when: c => STANDING(c) && (c.room === "living" || c.room === "kitchen" || c.room === "bedroom") && !c.busy,
    first: [["bashful", "Dance? For you? Just me, all by myself?"], ["bashful", "...Okay. But you have to promise not to laugh."],
            ["happy", "(She hums a little Bill Haley, and off she goes.)", "dance", N], ["beaming", "You're laughing! ...You're smiling. That's allowed.", "hearts3"]], lines: {
    1: [[["happy", "Perry Como always makes me want to dance.", "dance"], ["beaming", "Watch this! I learned it at the church social!", "dance"]],
        [["beaming", "Okay, music, maestro!", "dance"], ["happy", "Ha! I'm all out of breath!", "bounce"]],
        ["beaming", "One, two, rock-and-roll! Ha!", "dance notes3"],
        [["bashful", "Don't watch my feet. Watch my face.", "dance"], ["beaming", "...Okay, watch my feet. They're doing great!", "dance"]],
        [["happy", "This is the Lindy Hop! I think.", "dance"], ["beaming", "Maybe it's the Lindy Flop. Ha!", "bounce"]],
        [["happy", "(She hums 'Rock Around the Clock' and swings her skirt.)", "dance notes4", N], ["beaming", "Ta-da!", "hips sparkle"]],
        [["bashful", "Okay, just one dance.", "dance"], ["happy", "...Okay, two. I'm having fun!", "dance"]],
        [["beaming", "Like Ginger Rogers! Well, Ginger Rogers' little sister.", "dance"], ["happy", "Whew!", "bounce"]],
        [["happy", "Mrs. Kowalski showed me the cha-cha!", "dance"], ["beaming", "Cha-cha-cha! Ha!", "hop"]],
        [["happy", "(She dances across the floor in her stocking feet.)", "dance", N], ["bashful", "I nearly slipped! Don't tell.", "sway"]]],
    2: [[["bashful", "Sit down. Watch. Don't laugh.", "dance"], ["bashful", "Well? Did I pass?", "hips"]],
        [["bashful", "This one's slow. Watch my hips.", "dance"], ["down", "...I said watch my hips, not my face! Now I'm blushing.", "hips"]],
        [["happy", "Just for you, mister.", "dance"], ["kiss", "Now you owe me a kiss.", "kiss"]],
        [["bashful", "(She dances closer and closer, then loses her nerve and twirls away.)", "dance", N], ["beaming", "Too slow!", "hips"]],
        [["beaming", "I love dancing for you. You look at me like I'm a movie star.", "dance"], ["happy", "Ha!", "hearts3"]]],
    3: [[["bashful", "Just for you, darling. Nobody else gets this show.", "dance"], ["bashful", "...Is it getting warm in here, or is it me?", "sway"]],
        [["bashful", "(She dances slowly, unpinning her hair as she goes, cheeks pink.)", "dance", N], ["anxious", "Do you... like what you see?", "sway"]],
        [["bashful", "Watch closely. There's a test after.", "dance"], ["down", "...In the bedroom. Oh, I'm terrible at this.", "sway"]],
        [["bashful", "Every girl needs a man to dance for.", "dance"], ["kiss", "Lucky you. You're mine.", "kiss"]],
        [["bashful", "(She dances with her eyes on yours, until she has to look away and giggle.)", "dance hearts3", N], ["bashful", "Your turn next. Fair's fair."]]] },
    again: [["happy", "Again? My feet are going to fall off! ...Oh, alright.", "dance"]],
    situ: { pouty: [["pouty", "I'm not in a dancing mood. ...Maybe one little twirl.", "dance"]],
      night: [["bashful", "In my nightie? ...Close the curtains first.", "dance"]] } },

  { id: "eat", b: "act", label: "Eat the meal she made", tier: 0, love: 4, when: c => c.awake && ["breakfast", "lunch", "supper", "dinner"].includes(c.act), lines: {
    0: [[["anxious", "Is it alright? Be honest."], ["anxious", "No, don't be honest. Is it alright?"], ["beaming", "Oh, thank goodness!", "bounce"]],
        ["happy", "Seconds? Really? Oh, good!", "hop"],
        [["neutral", "Well?"], ["neutral", "...", "dots"], ["beaming", "You had thirds! That's a yes!", "hop"]],
        [["anxious", "The bottom got a little burnt. I scraped it."], ["happy", "...You can't tell? Good."]],
        ["happy", "Eat up! You need your strength for the office."],
        [["neutral", "Napkin. On your lap. ...Thank you."], ["happy", "Now you can eat."]],
        ["bashful", "I like watching you eat. Is that strange? It's strange."],
        [["happy", "Salt? Pepper? Ketchup?"], ["happy", "...You don't need anything? Oh, good!", "bounce"]],
        ["neutral", "I tried a new recipe. If you hate it, just say it's 'interesting.'"],
        [["happy", "Clean plate!", "hop"], ["beaming", "That's the nicest thing you've done all day.", "bounce"]]],
    2: [["happy", "I put extra butter in. Don't tell your doctor."],
        ["flirty", "Eat slowly. I like having you at my table."],
        ["happy", "There's pie for after. If you're good."],
        [["happy", "Mmm. Feed me a bite?"], ["kiss", "...Mmm. I'm a good cook.", "kiss"]],
        ["happy", "You eat like a starving man. Was it that good, or was lunch that bad?"]] } },

  { id: "taste", b: "act", label: "Taste what she's cooking", tier: 0, love: 3, when: c => c.awake && ["breakfast", "supper", "baking"].includes(c.act), lines: {
    0: [[["neutral", "Careful, it's hot. Blow on it."], ["anxious", "Well? Too much salt?"], ["happy", "Phew!", "bounce"]],
        [["pouty", "Hey! Fingers out of the batter!", "hips"], ["wink", "...Okay, one more lick."]],
        [["anxious", "Does it need more pepper?"], ["happy", "...More? Okay! More pepper!", "bounce"]],
        ["neutral", "Here, from the spoon. Don't burn your tongue. ...Too late. Sorry!"],
        [["happy", "Is it good?"], ["beaming", "It's good! It's good! I knew it!", "hop"]],
        ["pouty", "No tasting the frosting! ...Fine. One finger.", "cross"],
        [["anxious", "Be honest."], ["neutral", "...'Interesting'? That means bad. Oh, no."]],
        ["happy", "That's Grandma's secret. A little bit of sugar in the sauce."],
        [["surprised", "You ate the whole spoonful!", "bang"], ["happy", "That was for the pot, silly!", "bounce"]],
        ["neutral", "Not yet, it needs five more minutes. ...Okay, a tiny taste."]],
    2: [["flirty", "Taste this. ...Now taste me. Which is sweeter?", "kiss"],
        [["happy", "You've got sauce on your lip."], ["kiss", "Let me get it.", "kiss"]],
        ["wink", "Keep stealing bites and there won't be any supper left."],
        ["happy", "You make the funniest face when it's hot. I love that face."]] } },

  { id: "helpcook", b: "act", label: "Help her cook", tier: 0, love: 3, when: c => c.awake && c.room === "kitchen" && c.busy, lines: {
    0: [[["surprised", "You want to help?", "bang"], ["happy", "Okay, peel these. ...Not like that! Ha! Give it here."]],
        ["happy", "You stir, I'll season. We make a good team.", "sway"],
        [["happy", "Can you reach the top shelf? The paprika."], ["happy", "...That's the nutmeg. It's fine. Close enough."]],
        [["neutral", "Crack two eggs."], ["surprised", "Not on the floor!", "jump"], ["beaming", "Ha! Never mind. I'll do it.", "bounce"]],
        ["happy", "Chop the onions. Then you can cry instead of me."],
        [["happy", "Butter the pan. ...Less butter. ...No, more butter."], ["happy", "Perfect!", "bounce"]],
        ["neutral", "Watch the pot, I'll set the table. Don't let it boil over! ...It's boiling over!"],
        [["happy", "You're better at this than Daddy ever was."], ["wink", "That's not saying much. He once burned water."]],
        ["happy", "Put on an apron! ...The pink one's all I have. You look very fetching. Ha!"],
        ["happy", "Two cooks in one little kitchen. We keep bumping elbows. I like it."]],
    2: [["flirty", "You're very distracting in an apron, you know."],
        [["happy", "Hand me the whisk."], ["flirty", "...That's not the whisk. That's your hand. I'll take it anyway."]],
        ["flirty", "If you keep brushing past me like that, supper's going to be very late.", "hips"],
        ["kiss", "Kiss the cook! It says so on the apron. ...It doesn't, but it should.", "kiss"]] } },

  { id: "dishes", b: "act", label: "Help with the dishes", tier: 0, love: 4, when: c => c.awake && c.room === "kitchen", lines: {
    0: [["surprised", "You'll help? My father never once dried a dish!", "hop"],
        [["happy", "You wash, I'll dry."], ["pouty", "And no flicking water at me!", "shake"], ["beaming", "Hey! I said no flicking! Ha!", "hop"]],
        [["happy", "Plates go on the bottom shelf."], ["happy", "...The other bottom shelf. Ha! Here."]],
        ["happy", "Doing the dishes with you is my favorite chore. Isn't that funny?"],
        [["anxious", "Careful! That's the good china!"], ["happy", "...Phew. Okay. Gently."]],
        ["neutral", "I'll hum, you dry. That's how Mother and I used to do it."],
        [["happy", "Soap bubbles!", "sparkle"], ["beaming", "Ha! There's one on your nose!", "bounce"]],
        ["happy", "Look at us. Like a real married couple in a magazine."],
        [["pouty", "You missed a spot."], ["wink", "...I'm teasing. It's spotless."]],
        ["happy", "Thank you. My hands get so pruny. You've saved them."]],
    2: [["flirty", "You look awfully handsome with your sleeves rolled up."],
        [["happy", "Hand me that towel."], ["flirty", "(She snaps it at you, giggling.)", "hop", N]],
        ["kiss", "A kiss for every dish you dry. ...That's a lot of kisses. Better get started.", "kiss"],
        ["flirty", "Hurry up and finish so we can do something more fun."]] } },

  { id: "lemonade", b: "act", label: "Bring her lemonade", tier: 0, love: 3, when: AWAKE, lines: {
    0: [["happy", "For me? Oh, you're a lifesaver. It's so warm today.", "sparkle"],
        ["bashful", "You made it yourself? It's... very sour. I love it."],
        [["surprised", "Lemonade!", "hop"], ["happy", "With ice and everything! Thank you!"]],
        ["happy", "You thought of me. That's sweeter than the sugar."],
        [["neutral", "Mmm.", "dots"], ["happy", "Just right. How did you know?"]],
        ["bashful", "In the good glass, too. Aren't you fancy."],
        [["happy", "Cheers!"], ["happy", "To us. And to lemons.", "bounce"]],
        ["happy", "I was just thinking I was thirsty. You read my mind."],
        [["surprised", "A straw!", "bang"], ["bashful", "Just like the soda fountain."]],
        ["happy", "Sit with me while I drink it? Just a minute?"]],
    2: [["flirty", "Lemonade and a handsome waiter. What service.", "hips"],
        [["happy", "Want a sip?"], ["kiss", "...From my lips.", "kiss"]],
        ["wink", "You're spoiling me. Keep spoiling me."],
        ["happy", "It's so good. You're so good. Everything's good today.", "hearts2"]] } },

  { id: "paper", b: "act", label: "Read the paper beside her", tier: 0, love: 2, when: c => c.awake && c.sitting, lines: {
    0: [["neutral", "Anything interesting? ...Elvis again? Mother says he's a bad influence."],
        ["happy", "I like it when you're just near me. Even quiet."],
        [["neutral", "Read me the funnies?"], ["beaming", "Ha! Dennis the Menace! That's you as a boy, I bet.", "bounce"]],
        [["neutral", "What does it say about the weather?"], ["happy", "...Sunny? Oh, good. I'll hang the wash."]],
        ["neutral", "Are there any sales at Woolworth's? ...I'm just asking."],
        [["neutral", "Read me Dear Abby."], ["beaming", "Ha! That poor woman! Her husband sounds awful. You're not awful.", "bounce"]],
        ["happy", "I'll read over your shoulder. I'm not snooping. I'm reading."],
        [["neutral", "The president said what?"], ["neutral", "...I don't understand politics. You explain it later."]],
        ["neutral", "Crossword's on page twelve. Don't you dare start without me."],
        ["happy", "(She leans against your arm and reads the ads.)", "hearts1", N]],
    2: [["flirty", "You read. I'll just sit here looking pretty.", "hips"],
        ["happy", "Turn the page slower. I'm reading the same thing. ...I'm actually looking at you."],
        [["neutral", "Anything good in there?"], ["flirty", "...More interesting than me?"]],
        ["kiss", "Put that down. Kiss me first. Then the sports page.", "kiss"]] } },

  { id: "crossword", b: "act", label: "Do the crossword together", tier: 0, love: 3, when: c => c.awake && c.sitting, lines: {
    0: [[["neutral", "Seven letters, \"a wife's best friend\"..."], ["neutral", "...", "dots"], ["wink", "Husband! It fits!", "hop"]],
        ["happy", "You're so smart. I only know the ones about cooking."],
        [["neutral", "Four letters, a baby cat..."], ["beaming", "Kitten! No, that's six. Oh. Oh!", "bounce"]],
        [["neutral", "Five down. \"Capital of Peru.\""], ["neutral", "...", "dots"], ["neutral", "I'll guess Paris. It's always Paris."]],
        ["happy", "I got one! Fourteen across! 'Casserole'! Ha!", "hop"],
        [["neutral", "You use a pen? In the crossword?", "bang"], ["happy", "That's very brave. I use a pencil and an eraser."]],
        ["neutral", "I'll do the easy ones, you do the hard ones. Fair's fair."],
        [["neutral", "\"Opposite of lonely\"... ten letters..."], ["happy", "...'With husband'? That's eleven. Close enough."]],
        ["happy", "We're a good team. You know the words, I hold the pencil."],
        [["pouty", "That doesn't fit!", "cross"], ["beaming", "...Oh, it fits if you spell it wrong. Ha!", "bounce"]]],
    2: [["flirty", "Four letters, \"a little smooch\"... K, I, S... You fill in the last one.", "kiss"],
        ["wink", "Nine letters, \"handsome fellow\"... Your name has nine letters, right?"],
        ["happy", "I like doing these with you. It's like a little date on the couch."],
        ["flirty", "Let's finish this later. I have a better idea for your pencil. ...I mean... oh, never mind!", "mouth"]] } },

  // 22 Dec: the radio really plays now (instrumentals only), so nothing here names a program or a singer; radioLines() adds lines about the tune that's on
  { id: "radio", b: "act", label: "Listen to the radio", tier: 0, love: 3, when: c => c.awake && (c.room === "living" || c.room === "kitchen"), fx: "notes3", lines: {
    0: [["happy", "Oh, I love this one! They played something like it at our church social.", "sway"],
        [["neutral", "Shh! This is the good part."], ["beaming", "...There! Did you hear it?", "bounce"]],
        ["happy", "(She sways a little in time.)", "sway notes4", N],
        [["happy", "I always get misty at the slow part."], ["bashful", "Don't look.", "sway"]],
        ["neutral", "I like it better than the news. The news is so gloomy."],
        [["happy", "Do you know how to dance to this one?"], ["beaming", "I'll just make it up! Ha!", "hop"]],
        ["happy", "(She taps her foot in time.)", "notes4", N],
        ["beaming", "I did the whole kitchen floor to this yesterday. It goes faster with music.", "bounce"],
        ["neutral", "Sit still a minute and just listen with me."],
        ["happy", "The radio's my best friend when you're at work. Now it's my second best friend.", "sway"]],
    2: [["flirty", "Turn it down low. I like the lights low too.", "sway"],
        ["happy", "Every tune sounds like it's about you now. Isn't that silly?", "hearts2"],
        [["bashful", "Our song!"], ["kiss", "Kiss me before it ends.", "kiss"]]] } },

  { id: "sitwith", b: "act", label: "Sit with her a while", tier: 0, love: 2, when: c => c.awake && c.sitting, lines: {
    0: [["bashful", "I like this. Just us."],
        ["happy", "(She leans her head on your shoulder.)", "hearts2", N],
        ["happy", "Stay a while? Please?"],
        ["neutral", "We don't have to talk. I just like you here."],
        ["happy", "(She tucks her feet up under her and sighs, happy.)", "hearts1", N],
        ["neutral", "The house is so quiet. It's a nice quiet with you in it."],
        [["happy", "Listen. You can hear the clock."], ["happy", "...And the Kowalskis' dog. And you breathing. Nice."]],
        ["bashful", "This is what I imagined, back home. Sitting with you, just like this."],
        ["happy", "(She takes your hand and holds it in her lap.)", "hearts1", N],
        ["sleepy", "I could fall asleep right here. Don't let me."]],
    2: [["happy", "Mmm. My favorite seat in the house is next to you."],
        ["flirty", "Sit closer. ...Closer. There. Now you can't escape.", "hearts2"],
        ["happy", "(She snuggles into your side and plays with your tie.)", "hearts2", N],
        ["kiss", "Sitting's nice. Sitting and kissing is nicer.", "kiss"]] } },

  { id: "settable", b: "act", label: "Set the table with her", tier: 0, love: 3, when: c => c.awake && (c.act === "supper" || c.act === "dinner"), lines: {
    0: [["happy", "Forks on the left! ...Your other left. Ha!", "bounce"],
        ["happy", "Candles tonight? Ooh, how romantic."],
        [["neutral", "Napkins folded like little swans."], ["pouty", "...Yours looks like a duck. A tired duck.", "bounce"]],
        ["happy", "The good plates. It's a Tuesday. Who cares!"],
        [["neutral", "Salt, pepper, butter dish..."], ["happy", "...And you. All set!"]],
        ["neutral", "Mother's tablecloth. Careful, no gravy on it. ...Okay, a little gravy."],
        [["happy", "Water glasses, here and here."], ["happy", "Close together. So I can hold your hand."]],
        ["happy", "You're very good at this. I might keep you."],
        [["anxious", "Do the spoons go inside or outside?"], ["neutral", "...I never remember. Nobody's watching. Wherever."]],
        ["happy", "Flowers in the middle. There. Like a real restaurant.", "sparkle"]],
    2: [["flirty", "Set two places right next to each other. I don't want to sit across from you tonight."],
        ["happy", "Candles, the good china, and my handsome husband. What more could a girl want?", "hearts2"],
        ["wink", "Dessert's in the icebox. And maybe in the bedroom later."],
        ["kiss", "There. Perfect. Now a kiss for the table setter.", "kiss"]] } },

  { id: "watch", b: "act", label: "Watch her sleep", tier: 0, love: 1, when: c => !c.awake && c.here, lines: {
    0: [["sleepy", "(She's curled up under the covers, breathing slow and soft.)", "zzz3", N],
        ["sleepy", "(She mumbles something about pot roast and smiles.)", "zzz2", N],
        ["sleepy", "(One foot is sticking out from under the quilt. She wiggles her toes.)", "zzz2", N],
        ["sleepy", "(She's hugging your pillow tight.)", "hearts1", N],
        ["sleepy", "(A curl has fallen across her nose. It flutters every time she breathes.)", "zzz2", N],
        ["sleepy", "(She sighs, and says 'Mmm, darling' to nobody.)", "zzz2", N],
        ["sleepy", "(She's snoring. Just a little. Very quietly.)", "zzz4", N],
        ["sleepy", "(Her hand is tucked under her cheek, like a little girl's.)", "zzz2", N],
        ["sleepy", "(She giggles in her sleep. Whatever she's dreaming, it's a good one.)", "hearts1", N],
        ["sleepy", "(The moonlight catches her face. She looks peaceful.)", "zzz3", N]] } },

  { id: "mend", b: "act", label: "Ask her to mend a shirt", tier: 1, love: 3, when: c => c.awake && (c.act === "sewing" || c.act === "knitting"), lines: {
    1: [["happy", "Another button? What do you do at that office, wrestle?"],
        ["wink", "I'll sew a little heart inside the collar. Nobody will know but you."],
        [["neutral", "A rip in the elbow?"], ["happy", "I'll patch it. With love. And thread."]],
        ["happy", "Give it here. I'll have it fixed before you can say 'actuarial.'"],
        [["neutral", "How did you tear the pocket?"], ["pouty", "...Don't tell me. I don't want to know.", "cross"]],
        ["happy", "I love mending your things. It's like taking care of you when you're not here."],
        [["neutral", "Hold still, I'll do it while you're wearing it."], ["surprised", "Don't wiggle! I'll poke you!", "shake"]],
        ["happy", "Mother taught me this stitch. She said a good wife can fix anything with a needle."],
        ["neutral", "Your shirt has a lipstick mark on the collar. ...Oh. It's mine. Ha!"],
        ["happy", "There. Good as new. Better than new. It has love in it."]],
    2: [["flirty", "Take it off and I'll fix it. ...Right now, mister.", "hips"],
        ["happy", "I'll wear it while I sew. It smells like you."],
        ["wink", "If you keep ripping your shirts, I'll start thinking you like me sewing for you."],
        ["kiss", "All done. Payment is one kiss. ...Two. It was a big rip.", "kiss"]] } },

  { id: "brush", b: "act", label: "Brush her hair", tier: 1, love: 4, when: c => c.awake && c.room === "bedroom" && !c.inBed, lines: {
    1: [["happy", "A hundred strokes. That's what Mother always said. Count with me.", "sway"],
        ["bashful", "Nobody's brushed my hair since I was a little girl."],
        ["sleepy", "Mmm. That makes me so sleepy."],
        [["neutral", "Ow! A tangle!"], ["happy", "...Gently. There. Okay."]],
        ["happy", "You're good at this. Do you want to set my pin curls too? Ha!"],
        [["neutral", "Thirty-one, thirty-two..."], ["happy", "...I lost count. Start over."]],
        ["bashful", "I like watching you in the mirror while you do it."],
        ["happy", "It gets so shiny when you brush it. Like a picture in a magazine."],
        ["sleepy", "If you keep doing that, I'll fall asleep sitting up."],
        ["happy", "Make it nice and smooth. I want to look pretty for you tomorrow."]],
    2: [["flirty", "Mmm. Brush it all to one side. ...Now kiss my neck.", "sway"],
        ["flirty", "You're very gentle. I like gentle. And then I like... other things."],
        ["happy", "Our little bedtime routine. My favorite part of the night.", "hearts2"],
        ["kiss", "Ninety-nine, a hundred. Now a kiss for every stroke. ...Just kidding. Ten will do.", "kiss"]] } },

  { id: "zip", b: "act", label: "Zip up her dress", tier: 2, love: 3, when: c => c.awake && c.room === "bedroom" && !c.inBed && ZIPPED.includes(c.outfit), lines: {
    2: [[["happy", "Could you get my zipper?", "back"], ["flirty", "...That's the wrong direction, mister.", "back"], ["wink", "Up! UP!", "turn"]],
        [["happy", "Zip me up?", "back"], ["happy", "Thank you, darling. It always sticks halfway.", "turn"]],
        [["neutral", "Careful, don't catch my slip.", "back"], ["happy", "...Perfect. You're very handy.", "turn"]],
        [["bashful", "It's a little snug. Too much pie.", "back"], ["happy", "...You got it! Phew.", "turn"]],
        [["happy", "All the way to the top.", "back"], ["happy", "There. Now I'm presentable.", "model"]],
        [["flirty", "Zip me up slowly.", "back"], ["bashful", "...You're doing it on purpose.", "turn"]],
        [["happy", "Mind the hook at the top.", "back"], ["beaming", "How do I look?", "model"]],
        [["bashful", "You're breathing on my neck.", "back"], ["happy", "...Okay, keep going. Just zip.", "turn"]],
        [["neutral", "Up, up, up...", "back"], ["happy", "Done! What would I do without you?", "turn"]],
        [["flirty", "Zip it up, mister. You can unzip it later.", "back"], ["wink", "...If you're good.", "hips"]]],
    3: [[["flirty", "Up? Are you sure?", "back"], ["flirty", "...Fine. But I'll remember you had the choice.", "turn"]],
        [["flirty", "Zip me up.", "back"], ["flirty", "(Your knuckles trail all the way up her back.)", "back", N], ["flirty", "...That's cheating.", "turn"]],
        [["kiss", "A kiss on my shoulder before you zip it closed.", "back"], ["happy", "There. Now I'm ready.", "turn"]]] } },

  { id: "tuck", b: "act", label: "Tuck her in", tier: 2, love: 4, when: c => c.awake && c.inBed, fx: "hearts3", lines: {
    2: [["sleepy", "Mmm. Goodnight kiss? ...And one more."],
        ["happy", "Snug as a bug. Now you get in too."],
        ["sleepy", "Tuck my feet in. They always get cold."],
        ["happy", "You tuck me in like Daddy used to. ...Only he never kissed me like that."],
        ["sleepy", "Mmm. Warm. Now don't go anywhere."],
        [["sleepy", "Tell me a story?"], ["sleepy", "...About us. When we're old and gray. Mmm."]],
        ["happy", "Extra blanket? You spoil me."],
        ["sleepy", "Leave the lamp on till you're in bed. I like seeing you."],
        ["sleepy", "(She pulls the quilt up to her nose and smiles at you over it.)", "hearts2", N],
        ["sleepy", "I'm a burrito. A happy burrito."]],
    3: [["flirty", "Tucked in? Alone? ...That's not how this works, mister."],
        ["sleepy", "Mmm. Tuck yourself in right here next to me."],
        ["flirty", "I'm all snug. Want to unsnug me?", "hearts2"],
        ["kiss", "Goodnight kiss. A proper one.", "kiss"]] } },

  { id: "turndown", b: "act", label: "Turn down the bed", tier: 2, love: 3, when: c => c.awake && c.room === "bedroom" && !c.inBed && c.min >= H(20), lines: {
    2: [["bashful", "Turning down the bed already? It's still early... I'm not complaining."],
        ["happy", "Fresh sheets! I washed them today. They smell like sunshine."],
        ["bashful", "You fluffed my pillow. You've never fluffed anything in your life. Ha!"],
        [["neutral", "My side's the left."], ["happy", "...Your side's wherever I am."]],
        ["happy", "Look at you, turning down the bed like a hotel bellboy. Do I tip you?"],
        ["bashful", "If you're turning down the bed, I suppose I should change..."],
        ["sleepy", "Ooh, the bed looks so cozy. I could fall right in."],
        ["happy", "You made the corners so neat. You should've joined the Navy."],
        [["bashful", "Is that a hint?"], ["bashful", "...It's a hint. Oh my."]],
        ["happy", "Two pillows, side by side. That's my favorite sight in the whole house."]],
    3: [["flirty", "Turning down the bed? I know what that means.", "hips"],
        ["flirty", "Mmm. Leave the covers open for me. I'll be right there.", "model"],
        ["wink", "Don't bother making it neat. It won't stay that way."],
        ["flirty", "You turn down the bed, I'll turn down the lamp.", "hearts2"]] } },

  { id: "earlynight", b: "act", label: "Make love to her", tier: 3, love: 5, fade: true, when: c => c.awake && c.room === "bedroom",
    first: [["bashful", "Make love? Now?"], ["bashful", "...I was hoping you'd ask. I just didn't know how to say it."], ["bashful", "Turn off the lamp. No, leave it on. No... a little bit on.", "hearts4"]], lines: {
    3: [[["bashful", "I thought you'd never ask."], ["bashful", "Give me two minutes? I need to... compose myself.", "hearts3"]],
        [["surprised", "Now?", "bang"], ["bashful", "...Last one in bed turns off the lamp!", "hop"]],
        [["bashful", "Come here, then."], ["kiss", "Slowly. I want to remember all of it.", "kiss hearts4"]],
        [["bashful", "I've been thinking about this since breakfast."], ["down", "...Don't make me wait any longer. I'll lose my nerve.", "hearts4"]],
        [["bashful", "(She takes hold of your tie, hesitates, and smiles up at you shyly.)", "hearts4", N], ["bashful", "Hello, husband."]],
        [["kiss", "Love you. Love you. Love you.", "kiss"], ["bashful", "(Between each one, a little more comes undone.)", "hearts4", N]],
        [["bashful", "Lock the door. ...I know nobody's here. Lock it anyway."], ["bashful", "(She's already under the covers when you turn around, quilt pulled up to her nose.)", "hearts3", N]],
        [["bashful", "Hold me close. Closer."], ["bashful", "(The springs creak, and she giggles into your shoulder.)", "hearts4", N]],
        [["bashful", "Take your time with me tonight?"], ["bashful", "(You do.)", "hearts4", N]],
        [["bashful", "My husband."], ["kiss", "Show me how much you missed me today.", "kiss hearts4"]]] } },

  { id: "lead", b: "act", label: "Let her take charge", tier: 3, love: 5, fade: true, when: c => c.awake && c.room === "bedroom", fadeStay: false,
    first: [["bashful", "Me? Decide?"], ["bashful", "Well... come here and I'll whisper it. I'm too shy to say it out loud."], ["bashful", "(She whispers. Your ears go pink. Then, very gently, she nudges you back onto the bed.)", "hearts4", N]], lines: {
    3: [[["bashful", "Close the curtains, darling?"], ["bashful", "...Then lie down. And let me... try something.", "hearts3"]],
        [["surprised", "Me? In charge? Tonight?", "gasp"], ["bashful", "...Alright. Lie back. Please.", "hearts3"]],
        [["bashful", "Hands above your head. ...If that's alright."], ["bashful", "(She climbs on top of you, then covers her face and laughs.)", "hearts4", N]],
        [["bashful", "I read something in one of Mrs. Kowalski's magazines..."], ["bashful", "...Let's find out if it's true.", "hearts4"]],
        [["bashful", "Sit on the edge of the bed. Don't move. ...Please don't move, I'll get flustered."], ["bashful", "(She takes her time. A lot of time.)", "hearts4", N]],
        [["bashful", "My turn to be bold. I'm going to try, anyway."], ["bashful", "(She nudges you back into the pillows and kisses her way down, a little shy, a little brave.)", "hearts4", N]],
        [["bashful", "You've been very good this week."], ["down", "Lie back and let me... reward you. Oh, that sounded so silly.", "hearts4"]],
        [["bashful", "No talking. Just do as I say."], ["bashful", "...Is that alright? I've never been bossy before. ...It's fun!", "hearts4"]],
        [["bashful", "(She straddles your lap, takes a breath, and holds your face in her hands.)", "hearts4", N], ["kiss", "Mine.", "kiss"]],
        [["bashful", "Tonight we go slow. As slow as I want."], ["bashful", "(She turns the lamp down, and her voice goes quiet and a little shaky.)", "hearts4", N]]] } },

  { id: "oral", b: "act", label: "Ask her to go down on you", tier: 3, love: 5, fade: true, when: c => c.awake && !c.busy && (c.room === "bedroom" || c.room === "living"),
    fadeStay: c => c.room !== "bedroom",
    lead: [
      [["anxious", "(She takes a nervous little breath and smooths her {dress}.)", "standB", N], ["bashful", "(She sinks slowly to her knees in front of you.)", "kneel", N], ["bashful", "(She gathers her hair up off her shoulders and ties it back.)", "tie hearts3", N]],
      [["anxious", "I... I've never... Just be patient with me?", "standB"], ["bashful", "(She kneels, one knee and then the other, slowly.)", "kneel", N], ["bashful", "(She ties her hair back out of the way, glancing up at you.)", "tie hearts4", N]],
      [["anxious", "(She fidgets with her wedding ring for a moment.)", "standB", N], ["bashful", "(Then she lowers herself to her knees.)", "kneel", N], ["bashful", "(She twists her hair up behind her head and pins it with her fingers.)", "tie hearts3", N]],
    ],
        first: [["surprised", "You want me to... with my mouth?", "mouth"], ["bashful", "I've heard about that. From Mrs. Kowalski. I didn't believe her."], ["anxious", "...Will you show me how you like it?", "hearts4"]], lines: {
    3: [[["bashful", "Again? You liked that, didn't you?"], ["bashful", "(She sinks to her knees in front of you, cheeks pink.)", "hearts4", N]],
        [["bashful", "I was hoping you'd ask. I didn't know how to offer."], ["bashful", "(She sits you down gently and kneels between your knees.)", "hearts4", N]],
        [["bashful", "Hold my hair back? I just set it."], ["bashful", "(She smiles up at you, a little nervous, and lowers her head.)", "hearts4", N]],
        [["bashful", "Sit down, darling. Let me take care of you."], ["bashful", "(She kneels on the rug and fumbles a little with your belt.)", "hearts3", N]],
        [["bashful", "My lipstick will get everywhere."], ["down", "...I don't mind if you don't.", "hearts4"]],
        [["bashful", "You've had a hard day at the office."], ["bashful", "(She kneels with a shy little smile.)", "hearts4", N]],
        [["bashful", "Tell me if I'm doing it right?"], ["bashful", "(You don't need to tell her.)", "hearts4", N]],
        [["bashful", "Lean back and close your eyes? I'm shy if you watch."], ["bashful", "(She takes her time unbuttoning you.)", "hearts4", N]],
        [["bashful", "My turn to say thank you for the flowers."], ["bashful", "(She kneels, and peeks up at you through her lashes.)", "hearts4", N]],
        [["anxious", "Don't say a word, or I'll giggle.", "hearts3"], ["bashful", "(She sinks down slowly, never quite looking away.)", "hearts4", N]]] } },
  { id: "lingerie", b: "give", label: "Lingerie...", tier: 2, love: 0, when: c => c.awake && !c.inBed, menu: "lingerie" },
  // ================================================================ v3.5 (8 Dec): new intimate moments
  { id: "whisper", b: "talk", label: "Whisper what you'll do tonight", tier: 2, love: 4, when: c => c.awake && !c.inBed && c.min >= H(6) && c.min < H(21), busyNo: true, fx: "hearts2",
    first: [["surprised", "(You lean in close and whisper in her ear.)", "", N], ["surprised", "...!", "bang"], ["bashful", "You can't say things like that before supper!", "mouth"], ["down", "...Say it again. Slower."]], lines: {
    2: [[["bashful", "(Her ears go pink before you've even finished.)", "", N], ["bashful", "...Promise?"]],
        [["surprised", "Out loud? In the kitchen?", "gasp"], ["bashful", "...I'll be thinking about that all day now. Thanks a lot."]],
        [["bashful", "(She covers her face with both hands.)", "", N], ["bashful", "You're terrible. Don't stop being terrible."]],
        [["bashful", "And what do I get to do?"], ["surprised", "...Oh my. Oh, my.", "mouth"]],
        [["bashful", "Shh! The window's open!"], ["bashful", "...Close it, and tell me the rest. Quietly."]],
        [["surprised", "All of that? Tonight?", "hop"], ["bashful", "You'd better eat a big supper, mister. ...So had I."]],
        ["bashful", "I dropped the spoon. Look what you did. I'm all thumbs now.", "shake"],
        [["bashful", "(She turns her head to whisper something back, then loses her nerve.)", "", N], ["down", "...I'll tell you tonight."]],
        [["bashful", "Is that even allowed? In a house?"], ["bashful", "...I suppose it's our house.", "hearts2"]],
        [["bashful", "I'm going to blush all through supper and it'll be your fault."], ["down", "...Worth it."]]],
    3: [[["bashful", "Only that?"], ["surprised", "...I mean, that's plenty! I didn't mean to sound greedy!", "bang"]],
        [["bashful", "Tonight? Why wait for... no. No, I have a roast in.", "shake"], ["down", "...But I'll be thinking about it."]],
        [["bashful", "(She bites her lip, and her eyes go wide.)", "", N], ["bashful", "Now I can't think about anything else."]],
        [["bashful", "I'll wear something special. If I can work up the nerve."], ["down", "...I'll work up the nerve.", "hearts2"]],
        [["bashful", "Say my name like that again."], ["bashful", "...Oh, I'm in trouble today.", "hearts3"]],
        [["bashful", "(She whispers back, so quietly you barely hear it.)", "", N], ["down", "...Don't make me say it twice. I'll faint."]],
        ["bashful", "Keep talking like that and supper is going to be very late.", "shake"],
        [["bashful", "Mrs. Kowalski would faint if she heard."], ["bashful", "...So might I.", "hearts3"]],
        [["bashful", "I'll count the minutes. I'm already counting."], ["kiss", "Here's something to remember me by until then.", "kiss"]],
        [["bashful", "You'll be... very thorough?"], ["down", "...Oh, I can't believe I asked that."]]] } },

  { id: "fantasy", b: "talk", label: "Ask about her secret fantasies", tier: 3, love: 4, when: c => c.awake && !c.busy, fx: "hearts2",
    // the first time is the confession that unlocks the morning wake-up (actions "kisswake" and "wakeup")
    first: [["bashful", "My fantasies? Me? I'm a nice girl from Millbrook."],
            ["bashful", "...", "dots"],
            ["anxious", "Promise you won't think less of me?"], ["bashful", "(She twists her wedding ring round and round.)", "", N],
            ["bashful", "There's one. I've thought about it since our honeymoon."],
            ["bashful", "Some morning, I'd like you to kiss me awake. And when I'm awake... I'd like to start the day by taking care of you. With my mouth.", "mouth"],
            ["anxious", "There. I said it. Is that awful?"],
            ["happy", "(You tell her it isn't awful at all.)", "", N], ["beaming", "Really? Then... some morning, kiss me awake and see what I ask for.", "hearts4"]], lines: {
    3: [[["bashful", "Another one? Well... a picnic. Somewhere far from anyone."], ["down", "And no picnic blanket. Just us and the grass. ...Is that silly?", "hearts3"]],
        [["bashful", "Sometimes I think about you coming home for lunch and not wanting lunch."], ["bashful", "...I'd lock the front door myself. Probably. If I was brave."]],
        [["bashful", "Dancing in the living room with the lights off..."], ["down", "...And not much on.", "hearts2"]],
        [["bashful", "Sometimes I imagine you finding me in the kitchen in nothing but my apron."], ["anxious", "...Don't tell Mother. Don't tell anyone.", "hearts3"]],
        [["bashful", "A hotel. A real one, with room service."], ["bashful", "I'd order breakfast and not let you eat it.", "hearts2"]],
        [["bashful", "You, me, and the back seat of the Chevy at the drive-in."], ["down", "I never did see the end of that picture.", "hearts2"]],
        [["bashful", "You telling me exactly what to do. Every little thing."], ["down", "...Because I'm never sure. That way I wouldn't have to be.", "hearts3"]],
        [["bashful", "Remember what I told you? About the mornings?"], ["down", "...I still think about it. A lot.", "hearts3"]],
        [["bashful", "A thunderstorm, the power out, and candles everywhere."], ["bashful", "We'd have to keep each other warm.", "hearts2"]],
        [["bashful", "Me, waiting for you on the bed in something you've never seen."], ["anxious", "...If I can work up the nerve. I'm working on it.", "hearts3"]]] } },

  { id: "kisswake", b: "touch", label: "Kiss her awake", tier: 1, love: 3, when: c => !c.awake && c.here, wake: true, kissWake: true, fx: "hearts2", lines: {
    1: [[["sleepy", "(You kiss her forehead. Her nose wrinkles.)", "zzz1", N], ["sleepy", "Mmm... do that again."]],
        [["sleepy", "(You kiss her cheek, then the corner of her mouth.)", "", N], ["sleepy", "Mm. Hi. That's a nice way to wake up."]],
        [["sleepy", "(She smiles before she even opens her eyes.)", "", N], ["happy", "I knew it was you. Nobody else kisses like that."]],
        [["sleepy", "Mmmf. Is it morning?"], ["sleepy", "...Kiss me again and I'll decide."]],
        [["sleepy", "(She stretches like a cat and blinks up at you.)", "", N], ["happy", "Good morning, husband."]],
        [["sleepy", "(Her eyelids flutter.)", "", N], ["sleepy", "...Was I snoring? Don't answer that."]],
        [["sleepy", "(You kiss each closed eyelid.)", "", N], ["happy", "Okay, okay, I'm up. I'm up!", "hop"]],
        [["sleepy", "Mmm. Five more kisses and I'll get up."], ["happy", "...That was six. I'm awake. Hi."]],
        [["sleepy", "(She pulls the quilt up over her head.)", "", N], ["sleepy", "...Come under here and do that properly."]],
        [["sleepy", "Mmm. I was dreaming about you."], ["happy", "And now here you are."]]],
    2: [[["sleepy", "(She hooks a sleepy arm round your neck and pulls you down.)", "", N], ["kiss", "More.", "kiss"]],
        [["sleepy", "Mmm... you taste like toothpaste. Come here."], ["kiss", "Good morning.", "kiss hearts2"]],
        [["sleepy", "(You kiss her slowly. She kisses back before she's even awake.)", "", N], ["happy", "Mmm. Best alarm clock in the world."]],
        [["sleepy", "Don't stop. I'm still dreaming. ...Keep me dreaming."], ["bashful", "...Okay, I'm awake. Mostly."]],
        [["sleepy", "(Her hand finds your cheek.)", "", N], ["bashful", "Every morning? Promise me?"]],
        [["sleepy", "Mm. Again. Right there."], ["happy", "Now I'm awake. Hi, darling.", "hearts2"]],
        [["sleepy", "(She sighs your name into the pillow.)", "", N], ["bashful", "Come back to bed? Just for a minute?"]],
        [["sleepy", "Mmm, you're warm."], ["bashful", "Get back under here, it's freezing out there.", "hearts2"]],
        [["sleepy", "(She smiles with her eyes still closed.)", "", N], ["kiss", "Kiss me properly.", "kiss"]],
        [["sleepy", "Is this a dream? Pinch me."], ["surprised", "...Not there! ...Well. Okay, there.", "bang hearts2"]]],
    3: [[["sleepy", "(She wakes slowly under your kisses, smiling.)", "", N], ["bashful", "Good morning, handsome.", "hearts3"]],
        [["sleepy", "Mmm. You remembered."], ["bashful", "...Or you're just being sweet. Either way, don't stop."]],
        [["sleepy", "(Her eyes open, heavy-lidded, and find yours.)", "", N], ["bashful", "Hi. I like waking up like this."]],
        [["sleepy", "(She stretches under the quilt and hums.)", "", N], ["happy", "What a lovely way to start a day."]],
        [["sleepy", "Mmm... more. Lots more."], ["kiss", "There. Now I'm awake.", "kiss hearts3"]],
        [["sleepy", "(She hooks a finger in your pajama collar.)", "", N], ["bashful", "Morning, husband.", "hearts3"]],
        [["sleepy", "Mmm. Did I dream it, or are you really here?"], ["happy", "...Really here. Good.", "hearts2"]],
        [["sleepy", "(Her lips find yours before her eyes are open.)", "", N], ["kiss", "Mmm.", "kiss hearts3"]],
        [["sleepy", "Kiss me awake every morning and I'll be yours forever."], ["bashful", "...I'm already yours forever. Kiss me anyway."]],
        [["sleepy", "(She murmurs something, then smiles slowly.)", "", N], ["bashful", "Good morning to you too.", "hearts3"]]] } },

  { id: "wakeup", b: "act", label: "Start the day the way she asked", tier: 3, love: 5, fade: true,
    // only after her confession, and only right after you've kissed her awake: she's awake and asks for it herself
    when: c => c.awake && c.inBed && c.kissWoke && c.seen.fantasy && (c.min >= H(5) && c.min < H(11) || c.act === "asleep"),
    clears: "kissWoke",
    lead: [
      [["sleepy", "(Still half asleep, she smiles shyly and pushes the quilt back.)", "", N], ["bashful", "(She lies back on the pillow, eyes on yours, and slowly opens her mouth wide.)", "wakeopen hearts3", N]],
      [["bashful", "(She settles back into the pillows, cheeks pink, and tilts her chin up.)", "", N], ["bashful", "(Her lips part, slowly, wider and wider, waiting for you.)", "wakeopen hearts4", N]],
      [["bashful", "(She blushes, then wets her lips.)", "", N], ["bashful", "(Never looking away, she opens her mouth wide for you.)", "wakeopen hearts3", N]],
    ],
    first: [["sleepy", "Mmm... you kissed me awake."], ["bashful", "You remembered what I told you. ...About the mornings."], ["bashful", "I'm awake now. Wide awake. And I... I'd like to start the day the way I told you about.", "hearts3"], ["anxious", "If you'd like to? Come here, darling. Please?", "hearts4"]], lines: {
    3: [[["sleepy", "Mmm. Is it that kind of morning?"], ["bashful", "...I'd like it to be. Come here.", "hearts3"]],
        [["bashful", "Good morning. I... know what I want for breakfast."], ["anxious", "...Is that alright?", "hearts3"]],
        [["sleepy", "(She blinks up at you and smiles a slow, shy smile.)", "", N], ["bashful", "The way I told you about. Please.", "hearts3"]],
        [["bashful", "Don't get up yet. Come closer."], ["down", "I've been dreaming about this.", "hearts4"]],
        [["sleepy", "Mmm. Lie back against the headboard?"], ["bashful", "No, wait. Kneel up. Right here, by me. ...Sorry, I'm flustered.", "hearts3"]],
        [["bashful", "I'm awake, I promise."], ["bashful", "And I'd like to say good morning properly.", "hearts3"]],
        [["sleepy", "(She tugs shyly at your pajamas.)", "", N], ["bashful", "Let me. I want to.", "hearts4"]],
        [["bashful", "Is it silly that this is my favourite way to wake up?"], ["down", "...Don't answer. Just come here.", "hearts3"]],
        [["bashful", "The coffee can wait."], ["down", "...I can't. Oh, listen to me.", "hearts4"]],
        [["sleepy", "Mmm. My fantasy, remember?"], ["bashful", "Make it come true again?", "hearts3"]]] } },

  { id: "firstmove", b: "act", label: "Let her lead you away", tier: 3, love: 5, fade: true, when: c => c.awake && c.invite, clears: "invite",
    fadeStay: c => c.room !== "bedroom", lines: {
    3: [[["bashful", "(She takes your hand without a word, blushing, and leads you away.)", "", N], ["down", "...Don't say anything. I'll lose my nerve.", "hearts4"]],
        [["bashful", "I was hoping you'd say yes."], ["bashful", "(She tugs you along by your tie, very gently.)", "hearts4", N]],
        [["bashful", "Come on. Quickly, before I lose my nerve."], ["bashful", "(She very nearly does, twice, in the hallway.)", "hearts4", N]],
        [["bashful", "(She slips off her shoes on the way.)", "", N], ["bashful", "Keep up, darling.", "hearts3"]],
        [["bashful", "I've never done this. Asked first, I mean."], ["bashful", "...I like it. I think I'll do it more. If I'm brave.", "hearts4"]],
        [["bashful", "(She stops at the door frame, stands on tiptoe and kisses you.)", "kiss", N], ["down", "Now? Please?", "hearts4"]],
        [["bashful", "You're all mine for the next hour."], ["down", "...Maybe two. If that's alright.", "hearts4"]],
        [["bashful", "(She fumbles with your collar button as she walks, and gives up.)", "", N], ["bashful", "You do it. My hands are shaking.", "hearts3"]],
        [["bashful", "My heart's pounding."], ["down", "...Feel. Here.", "hearts4"]],
        [["bashful", "I've been patient all day."], ["anxious", "...I'm done being patient. Is that terrible?", "hearts4"]]] } },
  // tease dance (8 Dec): a slow dance just for you. fx tsway = hands behind her head, hips rocking (two frames, looped);
  // hem = she draws the side of her skirt up her thigh (day dresses; hands on hips in nightwear / lingerie).
  // At Head over heels it may end by leading you to bed (TEASE, fade; counts toward the daily limit).
  { id: "teasedance", b: "act", label: "Ask for a tease dance", tier: 2, love: 4, tease: true,
    // v2 (person, 8 Dec): she's shy and inexperienced: hesitant, blushing, a little embarrassed, but doing it for you
    when: c => c.awake && !c.sitting && !c.inBed && !c.busy, lines: {
    2: [[["surprised", "A tease dance? Now? ...Oh my.", "bang"], ["bashful", "(She lifts her hands into her hair and sways, cheeks pink.)", "tsway", N], ["bashful", "J-just a little peek...", "hem"], ["kiss", "There! Now don't look at me!", "kiss"]],
        [["bashful", "Close your eyes. ...No, open them. ...No, close them!", "tsway"], ["bashful", "(Her hips rock side to side. She keeps peeking to see if you're laughing.)", "tsway", N], ["anxious", "Is this... is this how it goes?", "hem"], ["kiss", "Mwah! That's all I've got!", "kiss"]],
        [["bashful", "I saw this in a picture show. Please don't laugh."], ["bashful", "(She hums, very quietly, and sways.)", "tsway notes2", N], ["anxious", "...Was that too much?", "hem"], ["kiss", "Your face says no. Oh, thank goodness.", "kiss hearts2"]],
        [["bashful", "Okay. Okay. I can do this.", "tsway"], ["bashful", "(She sways, staring very hard at the ceiling.)", "tsway", N], ["bashful", "Oh, goodness. There. A little leg.", "hem"], ["kiss", "I need to sit down.", "kiss"]],
        [["bashful", "Only for you. I'd die if anyone else saw.", "tsway"], ["bashful", "(She's blushing all the way down her neck.)", "tsway", N], ["bashful", "Is... is that enough?", "hem"], ["kiss", "Now you owe me a kiss. A big one.", "kiss hearts2"]],
        [["anxious", "Promise you won't tell anyone? Not a soul?"], ["bashful", "(She sways a little stiffly, then a little less stiffly.)", "tsway", N], ["bashful", "Eek. That's as high as I go.", "hem"], ["kiss", "Mwah! Show's over!", "kiss"]],
        [["bashful", "I practiced in the mirror. I couldn't look at myself.", "tsway"], ["bashful", "...I can't look at you either.", "tsway"], ["bashful", "Here's the part I practiced most...", "hem"], ["kiss", "Well? Did I pass? Don't answer!", "kiss hearts2"]],
        [["bashful", "Don't stare. ...Well, you can stare a little.", "tsway"], ["bashful", "(She sways and giggles nervously.)", "tsway", N], ["bashful", "Oh my. I can't believe I'm doing this.", "hem"], ["kiss", "There! Curtain!", "kiss"]],
        [["anxious", "My heart's going a mile a minute.", "tsway"], ["bashful", "...Is yours? Just a little?", "tsway"], ["bashful", "P-peek...", "hem"], ["kiss", "Oh, I'm so red. Kiss me before I hide.", "kiss hearts2"]],
        [["bashful", "Sit down. And please, please don't laugh.", "tsway notes3"], ["bashful", "(Shy at first, then a tiny bit less shy.)", "tsway", N], ["bashful", "Like... like this?", "hem"], ["kiss", "You liked it? ...Really?", "kiss hearts2"]]],
    3: [[["bashful", "Sit down, darling. This one's slow. ...I think.", "tsway notes3"], ["bashful", "(She runs her hands into her hair and sways, biting her lip.)", "tsway", N], ["bashful", "You... want to see a little more?", "hem"], ["kiss", "Oh, my goodness. I did it.", "kiss hearts3"]],
        [["bashful", "I've been working up the nerve all day.", "tsway"], ["bashful", "(She sways closer, then loses her nerve and sways back.)", "tsway", N], ["bashful", "Are you... looking?", "hem"], ["kiss", "...Good.", "kiss hearts3"]],
        [["anxious", "No touching. Not yet. I'll lose my place.", "tsway"], ["bashful", "(Her hips rock, slow and a little unsure.)", "tsway notes2", N], ["bashful", "Just a little higher... no. Oh, I can't!", "hem"], ["kiss", "...Okay. Now you can touch.", "kiss hearts3"]],
        [["bashful", "Watch closely. Or don't. Oh, I'm nervous.", "tsway"], ["bashful", "(She keeps her eyes on yours, even though she's blushing.)", "tsway", N], ["anxious", "Do you... like it?", "hem"], ["kiss", "You do. I can tell. Oh, goodness.", "kiss hearts3"]],
        [["bashful", "I never thought I'd dance for a man.", "tsway notes3"], ["bashful", "But you're my husband. So it's alright.", "tsway"], ["bashful", "...Isn't it?", "hem"], ["kiss", "It is. Mwah.", "kiss hearts3"]],
        [["bashful", "Lights down, please. Way down.", "tsway notes3"], ["bashful", "(She rolls her hips, slowly, red to the ears.)", "tsway", N], ["bashful", "This is just for you. Nobody else, ever.", "hem"], ["kiss", "Mm. Was I alright?", "kiss hearts3"]],
        [["bashful", "You work so hard, darling. I wanted to do something... special.", "tsway"], ["bashful", "(Slow. Slower. She squeaks when you swallow.)", "tsway", N], ["bashful", "Oh! Something caught your eye?", "hem"], ["kiss", "I'll take that as a yes.", "kiss hearts3"]],
        [["bashful", "Is it getting warm in here?", "tsway"], ["anxious", "...It's me. I'm all warm. Don't look!", "tsway"], ["bashful", "...Okay, look.", "hem"], ["kiss", "Mwah!", "kiss hearts3"]],
        [["bashful", "I tried not to feel shy this time. It isn't working.", "tsway notes2"], ["bashful", "(She sways anyway, a little braver every beat.)", "tsway", N], ["bashful", "Want to see a secret?", "hem"], ["kiss", "...That's the secret. Oh, my face.", "kiss hearts3"]],
        [["bashful", "Hands behind your back, mister. Mine go... here.", "tsway"], ["bashful", "(She laces her fingers in her curls and sways, peeking at you.)", "tsway", N], ["surprised", "Oh! Was that a gasp?", "hem"], ["kiss", "I made you gasp. Me!", "kiss hearts3"]]] },
    again: [[["surprised", "Again? Oh, you're terrible!", "tsway"], ["bashful", "...Okay. Once more. Don't watch my feet.", "hem"], ["kiss", "Mwah!", "kiss hearts2"]]],
    situ: { night: [[["bashful", "In my nightie? ...Close the curtains first. Both of them.", "tsway"], ["bashful", "(She sways in the lamplight, blushing.)", "tsway", N], ["bashful", "Peek...", "hem"], ["kiss", "Now, bed. Quickly, before I die of shame.", "kiss hearts2"]]] },
    first: [["surprised", "A tease dance? Me?", "bang"], ["bashful", "I've only ever seen one in a picture show. The girls at the typing pool talked about it for a week."],
            ["anxious", "I don't know if I can... Alright. Sit down. And don't you dare laugh.", "tsway notes3"], ["bashful", "(She sways, shy at first, then just a little braver.)", "tsway", N],
            ["bashful", "J-just a little peek...", "hem"], ["kiss", "Was that alright? ...Your face says it was. Oh, thank goodness.", "kiss hearts3"]] },
  // strip rummy (8 Dec): a card game on the couch. RUMMY (below) has the rules text and every line; game.js runs it.
  { id: "rummy", b: "act", label: "Play strip rummy", tier: 2, love: 3, rummy: true, when: c => c.awake && !c.busy && !c.inBed, lines: {
    2: [[["surprised", "Strip rummy? You mean... with our clothes?", "bang"], ["bashful", "...Alright. But I'm warning you, I'm good at cards."]],
        [["bashful", "Oh... you're on. Get the cards, mister."], ["down", "I'll be on the couch. Trying not to blush.", "hearts2"]],
        [["bashful", "My mother would faint."], ["bashful", "...Deal them anyway.", "hearts2"]],
        [["happy", "I played rummy with my sisters every Sunday!"], ["bashful", "We never played for THIS, though.", "hearts2"]],
        [["bashful", "Every hand you lose, something comes off. Every hand I lose..."], ["down", "...Same, I suppose. Oh my."]],
        ["bashful", "I hope you're wearing nice socks. I'm wearing my nicest everything. Just in case.", "hop"],
        [["bashful", "Right now? In the living room?"], ["bashful", "...Draw the curtains first.", "hearts2"]],
        [["bashful", "Loser does what the winner says?"], ["anxious", "...Only clothes. Only clothes! Then we'll see.", "hearts2"]],
        [["happy", "Ooh! I'll shuffle!", "bounce"]],
        [["bashful", "You'll go easy on me?"], ["down", "...Please go easy on me.", "hearts2"]]] },
    first: [["surprised", "Strip... rummy?", "bang"], ["bashful", "I've heard of strip poker. The girls whispered about it at the typing pool."],
            ["bashful", "...I never thought I'd play it with my own husband.", "hearts2"], ["anxious", "Get the cards before I change my mind."]] },
];

// the flowers he can bring her (each kind comes round once before any repeats; the art draws each kind)
const FLOWER_KINDS = { roses: { name: "Roses" }, daisies: { name: "Daisies" }, tulips: { name: "Tulips" }, violets: { name: "Violets" } };

// ---------------------------------------------------------------- lingerie (8 Dec, art LOCKED): gifts that become her underwear
// Prices: a 1956 department-store set ran about $5-8; stockings + a garter belt $3; a negligee $8-12.
// She tries a new gift on right away (the lingerie outfit for showMin minutes), then wears it as her underwear.
const LINGERIE = { love: 9, showMin: 20,
  sets: {
    black: { short: "black lace", name: "Black lace set", cost: 7, lines: [
      [["surprised", "Black lace? For me?", "gasp"], ["bashful", "Mother would faint. ...Wait right here.", "hearts3"]],
      [["bashful", "(She lifts it out of the tissue paper by one fingertip, blushing.)", "", N], ["bashful", "Oh, you wicked man. Don't move.", "hearts3"]],
      [["surprised", "There's hardly anything to it!", "mouth"], ["down", "...I'll go see how much of me it covers. Not much, I expect.", "hearts3"]]] },
    red: { short: "red satin", name: "Red satin set", cost: 7, lines: [
      [["surprised", "Red satin! Like a movie star!", "hop"], ["bashful", "I'm not sure I'm brave enough for red. ...Give me five minutes.", "hearts3"]],
      [["bashful", "It's so... red."], ["bashful", "I love it. Close your eyes and count to a hundred. Slowly.", "hearts3"]],
      [["bashful", "(She holds it up against herself in the mirror, then quickly away.)", "", N], ["bashful", "Stay right there, mister.", "hearts3"]]] },
    ivory: { short: "bridal set", name: "White bridal set", cost: 8, lines: [
      [["bashful", "Oh... it's like a wedding night all over again.", "hearts2"], ["bashful", "Let me put it on. Don't peek.", "hearts3"]],
      [["surprised", "You can see right through the top!", "mouth"], ["down", "...Almost. I'll go try it.", "hearts3"]],
      [["happy", "It's beautiful. It's the prettiest thing I own."], ["bashful", "Wait here. I want you to see it properly.", "hearts3"]]] },
    blue: { short: "polka dots", name: "Blue polka-dot bikini set", cost: 6, lines: [
      [["beaming", "Polka dots! And little bows!", "hop"], ["bashful", "It looks like a swimsuit. A very naughty swimsuit.", "hearts3"]],
      [["surprised", "These are tied on with bows?", "gasp"], ["down", "...So anyone could just pull the strings? Oh my. I'll go put it on.", "hearts3"]],
      [["happy", "It's so cute! I feel like a pin-up girl."], ["bashful", "A nervous pin-up girl. Back in a jiffy.", "hearts3"]]] },
    emerald: { short: "velvet set", name: "Green velvet set", cost: 8, lines: [
      [["surprised", "Velvet! It's so soft.", "hop"], ["bashful", "It ties behind my neck. You'll have to help me later. ...If you want.", "hearts3"]],
      [["bashful", "Green's my color, you know."], ["down", "...At least, Mother always said so. She didn't mean like this.", "hearts3"]],
      [["bashful", "Where do you even buy things like this?"], ["bashful", "...Never mind. Don't tell me. Wait here.", "hearts3"]]] } },
  garters: {
    A: { name: "Black stockings + garters", short: "black stockings", cost: 3, lines: [
      [["surprised", "Black stockings!", "gasp"], ["bashful", "Like the girls in the magazines. I don't know if I can pull it off. ...I'll try.", "hearts3"]],
      [["bashful", "And a garter belt to match."], ["down", "You've been planning this. I can tell.", "hearts3"]]] },
    B: { name: "White stockings + garters", short: "white stockings", cost: 3, lines: [
      [["happy", "White garters with little bows!", "hop"], ["bashful", "Like a bride. ...Again.", "hearts3"]],
      [["bashful", "Stockings and garters? On a weekday?"], ["bashful", "...I'll put them on right now. Don't watch me go.", "hearts3"]]] } },
  negs: {
    chemise: { name: "Sheer chemise", cost: 9, lines: [
      [["surprised", "It's like wearing a cloud!", "hop"], ["bashful", "A see-through cloud. Oh my. Wait here.", "hearts3"]],
      [["bashful", "You can see everything through it."], ["down", "...That's the point, isn't it? I'll go put it on. Don't laugh when I come back.", "hearts3"]]] },
    robe: { name: "Sheer black robe", cost: 11, lines: [
      [["surprised", "A robe like Jane Russell's!", "hop"], ["bashful", "I'm not Jane Russell. ...But I'll try lounging in it for you.", "hearts3"]],
      [["bashful", "(She slips it on over her shoulders and does a quick, shy twirl.)", "", N], ["bashful", "Hold on, I need the right things underneath.", "hearts3"]]] } },
  back: [
    [["bashful", "(She peeks round the door frame first.)", "", N], ["anxious", "Well? Say something.", "model"]],
    [["bashful", "Ta-da...", "model hearts4"], ["anxious", "...Is it too much? It's too much. Tell me it's not too much."]],
    [["bashful", "Don't laugh."], ["down", "...You're not laughing. Good.", "hips hearts3"]],
    [["bashful", "(She walks in slowly, arms crossed, then makes herself put them down.)", "", N], ["anxious", "Do I look like the girls in the magazines?", "model hearts3"]],
    [["bashful", "I feel so daring!", "hop"], ["down", "Look all you like. It's for you. ...I'll look at the wallpaper.", "model hearts4"]]],
  wear: [["bashful", "That one? Mm-hm. I'll have it on under my dress in two shakes."],
         [["bashful", "Under my dress? All day?"], ["down", "Now you'll know what's under my dress, and so will I. I'll blush at the grocer's."]],
         ["bashful", "You want me to wear that while I do the housework? ...Alright."],
         [["bashful", "That's my favorite too."], ["down", "...Don't think about it too much at the office."]]],
  plain: [["happy", "My comfy ones? Thank goodness. That lace itches."], ["neutral", "Back to sensible. Mother would be proud."]],
  garterOn: [["flirty", "Stockings too? You're spoiling yourself."], ["wink", "Garters on. Try to keep your hands to yourself."]],
  garterOff: [["happy", "Ooh, my legs can breathe!"], ["neutral", "Off they come. Bare legs today."]],
};

// she makes the first move (Head over heels): sometimes when you come to her, she asks first.
// Plays one of these, then "Let her lead you away" shows in Interact for INITIATE.minutes.
const INITIATE = { chance: 0.22, minutes: 10, gapH: 6, lines: [
  [["bashful", "(She looks up when you come in, then quickly down at her hands.)", "", N], ["bashful", "I've been waiting for you. All afternoon. I, um... come here?", "sway"], ["bashful", "(She crooks a finger at you, then giggles at herself.)", "hearts3", N]],
  [["bashful", "Can I ask you something?"], ["bashful", "Would it be very forward of me to take you to bed? Right now?", "mouth"], ["down", "...Because I'd like to. Very much.", "hearts3"]],
  [["bashful", "(She walks right up to you, hesitates, and kisses you, slow and sweet.)", "kiss", N], ["bashful", "That was a hint, darling. I'm no good at hints.", "hearts3"]],
  [["bashful", "You've got that look on your face. ...No, wait. That's me. I've got that look."], ["down", "Come with me?", "hearts3"]],
  [["bashful", "(She takes your hand and puts it on her waist, cheeks pink.)", "", N], ["bashful", "I don't want to talk. I... want you.", "hearts3"]],
  [["bashful", "I keep thinking about this morning."], ["down", "...I'd like to keep thinking about it somewhere else. With you.", "hearts3"]],
  [["bashful", "(She slips her arms round your neck.)", "", N], ["bashful", "Guess what I want.", "hearts2"], ["down", "...Don't make me say it. Come with me.", "hearts3"]],
  [["bashful", "I wore something special under this."], ["bashful", "...I'd like to show you. Before I get too nervous.", "hearts3"]],
  [["bashful", "(She tugs gently on your tie.)", "", N], ["anxious", "Could you... drop whatever you're doing, mister?", "hearts3"]],
  [["bashful", "I'm being brave today."], ["bashful", "Take me to bed. Please?", "hearts4"]],
] };

// fade-to-black scenes: at most twice a day, a few hours apart (dev mode can turn this off)
const FADE_LIMIT = { perDay: 2, gapH: 3,
  soon: [[["surprised", "Again? Already?", "hop"], ["bashful", "Give a girl a chance to catch her breath! ...Later, darling. I promise.", "hearts2"]],
         ["bashful", "Again? Already? ...Hold that thought for a little while. I need to catch my breath.", "sway"],
         [["bashful", "My hair's still a mess from last time!"], ["wink", "Later. I'll fix my lipstick first.", "hearts2"]],
         [["bashful", "My legs are still wobbly!"], ["happy", "Let me sit a spell. Then we'll see.", "bounce"]],
         ["wink", "Patience, mister. Good things come to those who wait. A few hours, at least."],
         [["bashful", "...Tempting."], ["kiss", "But I need a little rest first. Here's a kiss to tide you over.", "kiss"]]],
  day:  [["bashful", "Twice in one day? Darling, I'm all worn out! ...Tomorrow. That's a promise.", "hearts2"],
         [["bashful", "Tomorrow. And I'll wear something nice for you. If I'm brave."], ["kiss", "Now, a kiss goodnight instead.", "kiss"]],
         [["sleepy", "Oh, I couldn't possibly. Not again today."], ["wink", "...Ask me first thing tomorrow."]],
         ["happy", "You've worn me right out, you wonderful man. Tomorrow, darling. Cross my heart."],
         [["pouty", "Hmph. Greedy."], ["bashful", "...I'll make it worth the wait. Tomorrow.", "sway"]]] };

// she sometimes playfully puts things off while busy (never a cold refusal)
const NOT_NOW = [
  [["wink", "Not right now, the roast will burn!", "turn"], ["happy", "Later. I promise."]],
  ["bashful", "Mister! I've got my hands full. Hold that thought.", "shake"],
  [["happy", "Ooh, tempting."], ["wink", "But if I stop now this'll be ruined. Tonight?"]],
  ["pouty", "Shoo! Shoo! I'm working! ...Come back in ten minutes.", "hips"],
  [["surprised", "Not now, my hands are all sticky!", "shake"], ["happy", "Give me a few minutes?"]],
  ["wink", "Hold your horses, cowboy. I'm in the middle of something.", "turn"],
  [["bashful", "You're very distracting."], ["happy", "Let me finish this first. Then I'm all yours."]],
  ["happy", "Rain check? I'll owe you one. With interest.", "turn"],
  [["pouty", "If I drop another stitch, I'll scream!", "stamp"], ["happy", "...Later, darling. Promise."]],
  ["wink", "Patience is a virtue, mister. Wait till I'm done.", "hips"],
];

// changing outfits: she slips off toward you and comes back in the new one
// a private outfit outside, because he asked: go = she says yes and slips in to change; back = she comes out in it;
// fidget = while she's out there; after = once she's safely indoors again. Mortified, always a clear yes, and she teases him for it.
const DARE = {
  go: [[["surprised", "Out HERE? Where the Kowalskis can see?", "bang"], ["bashful", "You're terrible. You're a terrible, terrible man."], ["bashful", "...Yes. All right. But only because it's you!", "hearts2"]],
       [["surprised", "In the open air? Like a pin-up girl?", "gasp"], ["down", "Oh, my face is on fire."], ["bashful", "Yes. I'll do it. Turn around before I lose my nerve!"]],
       [["surprised", "Mister! That is the most shameful thing you've ever asked me!", "bang"], ["bashful", "...And I'm going to do it, aren't I? Yes. Yes, I am."], ["bashful", "Stand guard. If you see a car, whistle.", "hearts2"]],
       [["bashful", "Mother would faint. She'd faint, and then she'd wake up and faint again."], ["down", "...Yes. For you. Don't you dare tell a soul."]]],
  back: [[["bashful", "(She creeps out, scarlet to the ears.)", "", N], ["bashful", "There. Are you happy? I'm standing outdoors dressed like THIS!"], ["pouty", "I was a respectable woman before I met you, mister.", "hearts2"]],
         [["bashful", "Don't look! ...What am I saying, that's the whole point."], ["pouty", "You ought to be ashamed of yourself. I'm ashamed enough for both of us!"], ["bashful", "...Do I look nice, at least?", "sway"]],
         [["bashful", "(She peeks out first, looks left, looks right, and tiptoes out.)", "", N], ["surprised", "Was that a car? Was that a CAR?", "bang"], ["pouty", "Making your own wife parade about like this. Shame on you!", "hearts2"]],
         [["bashful", "I can feel the breeze in places the breeze has no business being."], ["pouty", "You're washing the dishes for a month. Two months!"], ["bashful", "...Stop grinning. It makes me want to grin.", "hearts2"]],
         [["down", "If Mrs. Kowalski looks over that fence, we're moving to Ohio."], ["pouty", "And you're the one explaining it to Mother."], ["bashful", "The things I do because I love you. Honestly!", "hearts3"]]],
  fidget: [["bashful", "Was that the gate? Tell me that wasn't the gate."], ["pouty", "You're enjoying this far too much, you brute."], ["bashful", "If the paper boy comes, I'm hiding behind you."],
           ["down", "My knees are blushing. I didn't know knees could."], ["pouty", "Shameful! That's what this is. And you just stand there smiling."], ["bashful", "Hold still. You're my wall. A good wall doesn't stare."],
           ["bashful", "...It is a little bit exciting. If you repeat that, I'll deny it."], ["pouty", "Next time YOU come out here in your undershirt and garters."]],
  after: [[["bashful", "(She lets out a long, shaky breath, and starts to giggle.)", "", N], ["pouty", "Never again! Do you hear me? Never. ...Not this week."]],
          [["pouty", "I hope you're proud. I'll never be able to look the milkman in the eye."], ["bashful", "...You did look awfully pleased, though.", "hearts2"]],
          [["bashful", "Indoors! Walls! I've never loved walls so much."], ["pouty", "You are a wicked influence, and I'm telling Mother. ...No, I'm not.", "hearts2"]]],
};
const CHANGE_LINES = {
  go: [["happy", "Back in a jiffy! Don't peek."], ["happy", "Ooh, good idea. Wait right here!"], ["wink", "Close your eyes! ...I'll be right back."],
       ["happy", "That one? Okay! Two minutes!"], ["bashful", "Don't you dare follow me. ...Okay, maybe follow me a little."], ["happy", "You have good taste, mister. Be right back!"]],
  nightieDay: [[["surprised", "My nightie? In broad daylight?", "bang"], ["bashful", "...Well, if you insist. Back in a jiffy!"]],
               [["bashful", "Now? The milkman might come!"], ["wink", "...Let him wonder."]],
               [["surprised", "It's the middle of the day!", "gasp"], ["flirty", "...I'll draw the curtains."]]],
  back: {
    day: [["beaming", "Ta-da! What do you think?", "hips"], ["happy", "Better? I feel like a new woman!", "model"], ["bashful", "Do I look alright? Be honest.", "sway"],
          ["happy", "How's this? I even fixed my lipstick.", "model"], ["beaming", "Presenting Mrs. June, in her finest!", "hips sparkle"], ["bashful", "It's a little snug. Too much pie. ...Do you like it?", "sway"]],
    night: [["bashful", "Well? ...Stop staring! ...No, keep staring.", "model"], ["bashful", "Is this what you had in mind?", "sway"],
            ["bashful", "It's a little drafty. Don't laugh.", "sway"], ["anxious", "Do you... like it?", "model"], ["wink", "Comfortable AND pretty. Aren't I clever?", "hips"]],
  },
};

// after a fade to black in the bedroom
const AFTERGLOW = [
  [["bashful", "Later...", "", N], ["bashful", "Well. That was... I don't think I can feel my toes.", "hearts3"]],
  [["happy", "Later...", "", N], ["happy", "Can we just stay like this? Five more minutes. Or forever."]],
  [["bashful", "Later...", "", N], ["bashful", "Mother would be scandalized. Don't you dare tell her."], ["down", "...Again tomorrow? If you want."]],
  [["sleepy", "Later...", "", N], ["sleepy", "Mmm. I love you. I love you so much it's silly.", "hearts3"]],
  [["happy", "Later...", "", N], ["beaming", "Whew! Is it always going to be like that? Please say yes.", "hearts3"]],
  [["sleepy", "Later...", "", N], ["sleepy", "(She's curled up against you, drawing little circles on your chest.)", "hearts2", N]],
  [["bashful", "Later...", "", N], ["bashful", "My hair is a disaster. I don't even care."]],
  [["bashful", "Later...", "", N], ["bashful", "I'm going to be smiling all day tomorrow. The grocer will wonder why. I'll go pink."]],
  [["happy", "Later...", "", N], ["happy", "Hold me? Just hold me for a while.", "hearts3"]],
  [["sleepy", "Later...", "", N], ["sleepy", "Mmm. Best. Husband. Ever.", "hearts2"]],
];
// after a fade to black anywhere else: she's still in the room with you
const AFTERGLOW_STAY = [
  [["bashful", "Later...", "", N], ["bashful", "I'll never be able to look at this room the same way.", "hearts3"]],
  [["bashful", "Later...", "", N], ["bashful", "Well! That was... very unladylike."], ["down", "...Could we do it again sometime?"]],
  [["bashful", "Later...", "", N], ["bashful", "(She's smoothing her {dress} and fixing her hair, pink to the ears.)", "hearts2", N], ["down", "Not a word, mister."]],
  [["happy", "Later...", "", N], ["beaming", "Whew! I need a glass of water. And a nap. And you.", "hearts3"]],
  [["bashful", "Later...", "", N], ["bashful", "Did we close the curtains? ...Tell me we closed the curtains.", "mouth"]],
  [["bashful", "Later...", "", N], ["bashful", "My knees are still shaking.", "hearts2"]],
  [["happy", "Later...", "", N], ["happy", "I love you. You wonderful, terrible man.", "hearts3"]],
  [["bashful", "Later...", "", N], ["bashful", "One of my earrings is missing. ...You'll help me find it?"]],
  [["bashful", "Later...", "", N], ["down", "I'm going to blush every time I walk in here."]],
  [["sleepy", "Later...", "", N], ["sleepy", "Mmm. Carry me to bed? My legs don't work anymore.", "hearts2"]],
];

// after a scene outside the bedroom: she fades back in dishevelled and dazed (after_A / after_B art),
// then excuses herself to freshen up (fx "freshen": she walks off) and comes back looking like herself
// tease dance at Head over heels: sometimes (bedChance, when a fade is allowed) she ends it by leading you to bed
const TEASE = { bedChance: 0, toBed: [          // person 8 Dec: always just the kiss (lines kept, unused)
  [["flirty", "(She takes your tie in her fist and walks you backward.)", "", N], ["flirty", "The rest of the show's in the bedroom.", "hearts4"]],
  [["flirty", "I'm not finished dancing, darling."], ["wink", "But I'd rather finish lying down.", "hearts4"]],
  [["flirty", "(She takes your hand and doesn't let go.)", "", N], ["flirty", "Come on. Now.", "hearts4"]],
  [["bashful", "I got myself all worked up..."], ["flirty", "Your fault. Come fix it.", "hearts4"]],
  [["flirty", "Encore?"], ["wink", "Upstairs. Private show.", "hearts4"]],
  [["flirty", "(She kicks off her shoes and backs toward the bedroom.)", "", N], ["flirty", "Keep up, mister.", "hearts4"]],
  [["flirty", "That was the overture."], ["flirty", "The main act needs a bed.", "hearts4"]],
  [["flirty", "(She kisses you, slow, and tugs you along.)", "kiss", N], ["flirty", "Don't make me wait.", "hearts4"]],
  [["bashful", "My knees are shaking."], ["flirty", "...You'd better carry me.", "hearts4"]],
  [["flirty", "I danced for you. Now you dance for me."], ["wink", "Bedroom. Go.", "hearts4"]]] };
const FRESHEN = {
  go: [["bashful", "Excuse me a moment. I must look a fright.", "freshen"],
       ["bashful", "Don't look at me! My hair! ...I'll be right back.", "freshen"],
       [["bashful", "(She tugs her {dress} straight, without much success.)", "", N], ["bashful", "Give me two minutes to make myself decent.", "freshen"]],
       ["happy", "I'm going to go powder my nose. And find my other shoe.", "freshen"],
       ["bashful", "Wait right there. A lady needs a moment.", "freshen"],
       [["sleepy", "Mmm..."], ["bashful", "...I should go put myself back together, shouldn't I?", "freshen"]],
       ["wink", "Back in a jiffy, mister. Don't go anywhere.", "freshen"],
       ["bashful", "If the doorbell rings, I'm not home!", "freshen"],
       [["bashful", "(She tries to pin up a fallen curl, gives up, and laughs.)", "", N], ["happy", "I'll be right back.", "freshen"]],
       ["bashful", "Let me go freshen up before I lose my nerve to look you in the eye.", "freshen"]],
  back: [["happy", "There. Good as new. ...Mostly.", "hips"],
         ["bashful", "Do I look like nothing happened? ...Don't answer that.", ""],
         ["wink", "Lipstick fixed. Hair fixed. Dignity... we'll see.", ""],
         ["happy", "All better. Now, where were we? Before. You know.", "bounce"],
         ["bashful", "I found my earring. It was in a very strange place.", ""],
         ["happy", "There. The perfect housewife again.", "model"],
         ["bashful", "Every curl back in place. You'd never know. ...Would you?", ""],
         ["bashful", "I splashed some cold water on my face. It didn't help one bit.", ""],
         ["happy", "Freshened up and ready for anything. Well. Almost anything.", ""],
         ["wink", "Not a word to anyone, mister.", ""]],
};

// what she says when you walk into the room she's in
const GREET = {
  breakfast: [["happy", "Morning, sleepyhead! Eggs are almost ready."], ["happy", "Coffee's on! Sit, sit."], ["happy", "Good morning! Bacon or sausage? ...Both? Both."]],
  dishes: [["neutral", "Just finishing up these dishes."], ["happy", "Oh, hi! Grab a towel?"], ["neutral", "Mind the floor, it's wet!"]],
  lunch: [[["surprised", "You came home for lunch?", "hop"], ["beaming", "Oh, what a nice surprise!"]], ["happy", "Lunch is just a sandwich. Want half?"], ["happy", "Oh good, company for lunch!"]],
  baking: [["happy", "Saturday is baking day! Don't touch the cookies. ...Okay, one."], ["happy", "Smell that? Cinnamon rolls!"], ["neutral", "Flour everywhere. Don't look at the mess."]],
  sewing: [["neutral", "Just letting out a hem. Come keep me company?"], ["happy", "Hello! Mind the pins on the floor."], ["neutral", "Sewing a new apron. With cherries on it!"]],
  knitting: [["happy", "I'm knitting you a sweater. Don't look, it's a surprise!"], ["neutral", "Knit one, purl two... Oh, hi!"], ["happy", "Hold out your arms? I need to measure. ...Never mind! Surprise!"]],
  hangwash: [["happy", "Your shirts are flapping about like they're glad to see you."], ["neutral", "Mind the wet sheets! Oh, hello, dear."], ["happy", "Smell that? Nothing's as nice as wash off the line."]],
  yardsit: [["happy", "Come sit in the sun with me. The dishes can wait."], ["happy", "The daisies came up all by themselves. Isn't that nice of them?"], ["neutral", "I was only resting my eyes. Honest."]],
  porchsit: [["happy", "I was hoping you'd come out. It's so nice out here."], ["neutral", "I've waved at everybody on the street. Twice."], ["happy", "Listen to that chair creak. It's almost a song."]],
  keepsakes: [["bashful", "Oh! I was reading your old letters again. You caught me."], ["happy", "I kept every one, you know. Even the one with the coffee stain."], ["bashful", "You used to sign them 'yours always'. I still go pink."]],
  freshen: [["bashful", "Don't look! I'm not ready yet. ...Okay, you can look."], ["happy", "Just fixing my face for you."], ["bashful", "Pin curls. Don't laugh."]],
  supper: [["happy", "Supper in twenty minutes, dear!"], ["happy", "Pot roast tonight! Your favorite!"], ["neutral", "Supper's almost ready. Wash your hands!"]],
  welcome: [["beaming", "You're home! How was your day? Tell me everything.", "hop hearts2"], ["beaming", "There you are! I missed you!", "hop"], ["happy", "Welcome home, dear! Let me take your hat.", "bounce"]],
  dinner: [["happy", "Sit, sit! I made your favorite."], ["happy", "Supper's on the table! Hurry before it gets cold."], ["happy", "I lit the candles. Don't laugh. It's a Tuesday."]],
  evening: [["happy", "There you are. Come sit with me?"], ["happy", "I saved you the comfy spot."], ["neutral", "The radio's on. Come listen?"]],
  playful: [["wink", "Hi, handsome. I saved you a spot."], ["wink", "Well, look who it is."], ["flirty", "I was just thinking about you."]],
  getready: [["bashful", "I'm just getting ready for bed."], ["bashful", "Don't peek! ...Okay, you can peek a little."], ["happy", "Almost ready. Will you warm up the bed?"]],
  bedtime: [["flirty", "Coming to bed?"], ["sleepy", "There you are. I was waiting up."], ["flirty", "The bed's cold without you."]],
  sunday: [["happy", "Do I look alright for church? I wish we could go for a drive after.", "model"], ["happy", "Hurry, or we'll be late for the sermon!"], ["happy", "Is my hat on straight?", "model"]],
  tidying: [["neutral", "Just making the bed nice and neat."], ["neutral", "Hospital corners! Mother taught me."], ["happy", "Oh, hi! Hand me that pillow?"]],
  dusting: [["neutral", "Dusting. Again. Where does it all come from?"], ["neutral", "Achoo! Oh, hello. Excuse me."], ["happy", "Look how the radio shines!"]],
};

// the same moments when he's been in the house for a while already (23 Dec): nobody "comes home"
const GREET_HOME = {
  lunch: [["happy", "Lunch is just a sandwich. Want half?"], ["happy", "Oh good, company for lunch!"], ["neutral", "I'm fixing a little something. Are you hungry too?"]],
  welcome: [["happy", "There you are. Supper's nearly ready, dear."], ["happy", "Come sit with me a minute before supper?"], ["beaming", "It's nice, having you home at this hour."], ["bashful", "I fixed my hair for you. In case you were wondering."]],
};

const INTRO = [
  "1956. You married June a month ago and brought her to the city, to this little house.",
  "It's her first time away from her parents. While you're at the office, she keeps house and waits for you.",
  "Talk to her, hold her, bring her little gifts. Her love grows with how you treat her.",
];

const REUNION = {
  pouty: [["pouty", "Oh. So you remembered you have a wife. ...I missed you, you big lug.", "hips"],
          [["pouty", "Hmph."], ["pouty", "...Don't think I'm not happy to see you. I'm just pretending.", "cross"]],
          ["pouty", "Well, look what the cat dragged in. ...Come here before I change my mind.", "cross"],
          [["pouty", "Three whole days!"], ["bashful", "...I counted. Every one.", "stamp"]]],
  anxious: [[["anxious", "Where were you?", "shake"], ["anxious", "I didn't know what to think. Please don't leave me alone that long again."]],
            [["anxious", "You're home! You're really home!", "hop"], ["anxious", "I thought something awful happened."]],
            ["anxious", "I kept the porch light on every night. Just in case.", "hug"],
            [["anxious", "Oh, thank goodness.", "chest"], ["anxious", "Don't go again. Not that long. Please."]]],
};

// ---------------------------------------------------------------- strip rummy (8 Dec): her lines and the rules text
// Quick 7-card rummy. Draw (deck or the top discard), then throw one away. Go out when all 7 make sets
// (3-4 of a rank) or runs (3+ in a row, one suit, ace low). The loser of each hand takes something off.
// Hers come off in order (art: june_rummy.STRIP): shoes / slippers, apron, gloves, stockings, then her dress.
// In just her underwear and losing again: at Head over heels (fade allowed) she takes her bra off, forearm across,
// and eases her briefs down a little, then fade to black. Otherwise she stops there (never further).
// fx: strip = the piece comes off now; bare = the last-hand pose; rummyend = the game ends; freshen = she goes to dress.
const RUMMY = {
  minutes: 60,                     // the game lasts this long if you leave it
  herSkill: 0.72,                  // how often she makes the best move (she's a little worse than you on purpose)
  how: ["(Strip rummy: draw a card from the deck or the face-up pile, then tap a card to throw it away.)",
        "(Go out when all 7 cards make sets, like three Kings, or runs, like 4-5-6 of hearts. Cards with a green dot already fit together.)",
        "(Whoever loses the hand takes something off.)"],
  yourPieces: ["tie", "shoes", "socks", "belt", "shirt", "undershirt", "trousers"],
  bubble: {
    think: ["Hmm...", "Let me see...", "Ooh...", "Don't peek!", "Mm-hm.", "Hmmm."],
    take: ["I'll take that!", "Ooh, thank you!", "Just what I needed.", "Mine!"],
    draw: ["From the deck...", "Come on, come on...", "Nothing good.", "Fiddlesticks."],
    yourTurn: ["Your turn, darling.", "Go on.", "Your move, mister.", "Well?"],
    nervous: ["I'm running out of clothes...", "Don't look at me like that.", "My luck had better change.", "Stop smiling!"],
  },
  // she lost the hand: one line per piece (a list of beats). The "strip" fx takes it off on that beat.
  herLoses: {
    shoes: [[["pouty", "Oh, phooey."], ["bashful", "(She slips off her shoes and nudges them onto the rug.)", "strip", N], ["bashful", "That hardly counts. Right?"]],
            [["surprised", "Already?", "bang"], ["bashful", "(Off come her shoes, one, two.)", "strip", N], ["bashful", "Toes are free. Deal."]]],
    slippers: [[["pouty", "My slippers? Fine."], ["bashful", "(She kicks her slippers off.)", "strip", N], ["pouty", "Cold feet now. Your fault."]],
               [["bashful", "Easy one first."], ["bashful", "(Her slippers tumble onto the rug.)", "strip", N]]],
    apron: [[["bashful", "The apron, then."], ["bashful", "(She unties the bow behind her and folds the apron neatly beside her.)", "strip", N], ["bashful", "Still decent. Mostly."]],
            [["pouty", "Hmph."], ["bashful", "(She pulls the apron off over her head.)", "strip", N], ["bashful", "That one was practically free."]]],
    gloves: [[["bashful", "Don't watch too closely."], ["bashful", "(She peels her gloves off one finger at a time, then giggles at herself.)", "strip sparkle", N], ["bashful", "I was trying to be a picture star. Was it awful?"]],
             [["bashful", "Gloves first. Ladies' rules."], ["bashful", "(She draws them off slowly and lays them beside her.)", "strip", N]]],
    stockings: [[["bashful", "My stockings."], ["bashful", "(She unclips the garters and rolls each stocking down her leg, slowly, not looking at you.)", "strip hearts2", N], ["bashful", "Stop staring. ...Don't stop."]],
                [["anxious", "You want these off?"], ["bashful", "(She rolls them down with her toes pointed, one leg, then the other, cheeks burning.)", "strip hearts2", N], ["down", "There."]]],
    dress: [[["bashful", "Oh no. Not the {dress}..."], ["anxious", "...A deal's a deal."], ["bashful", "(She wriggles out of her {dress} and folds it beside her, pink to the ears.)", "strip hearts3", N], ["bashful", "Don't you dare say a word."]],
            [["surprised", "The {dress}? Already?", "bang"], ["bashful", "(She stands, unzips, and lets it fall. Then sits right back down, cards over her heart.)", "strip hearts3", N], ["down", "...Your deal."]],
            [["bashful", "Close your eyes. ...Fine, don't."], ["bashful", "(The {dress} comes off over her head and lands on the couch.)", "strip hearts3", N], ["down", "...Happy now?"]]],
    nightie: [[["bashful", "My nightie? But then I'm..."], ["bashful", "(She draws it up over her head and drops it beside her, hugging her knees.)", "strip hearts3", N], ["bashful", "...Deal. Quickly."]],
              [["bashful", "You planned this, didn't you?"], ["bashful", "(Off comes her nightie.)", "strip hearts3", N]]],
    robe: [[["bashful", "The robe? ...I suppose that's fair."], ["bashful", "(She shrugs it off her shoulders.)", "strip hearts2", N]]],
    chemise: [[["bashful", "Oh. My chemise."], ["bashful", "(It slides off over her head like water.)", "strip hearts2", N]]],
  },
  // she lost in just her underwear, at Head over heels: bra off (arm across), briefs eased down a little, fade
  bare: [[["bashful", "...I lost again. Didn't I?"], ["anxious", "A deal's a deal. ...Don't look. No, you can look."],
          ["bashful", "(She unhooks her bra and lets it fall, one arm across her chest, and eases her briefs a little way down her hips.)", "bare hearts4", N],
          ["bashful", "Don't laugh. ...Come here.", "fade"]],
         [["surprised", "No! I had two Queens!", "bang"], ["bashful", "...Fine. Fine! Close your eyes for a second."],
          ["bashful", "(Her bra comes off. She hugs her arm across herself and hooks a thumb in her briefs, tugging them lower.)", "bare hearts4", N],
          ["down", "I think you won more than a card game.", "fade"]],
         [["bashful", "You cheated. I'm sure of it."], ["bashful", "(She slips the bra off under her arm and draws her briefs down past her tummy, blushing.)", "bare hearts4", N],
          ["bashful", "...Collect your winnings, darling. Gently.", "fade"]]],
  // round 3: the same moment on her 3D body (person 19 Dec: bra off, both arms crossed over her chest; no briefs push). Lines match her body.
  bare3: [[["bashful", "...I lost again. Didn't I?"], ["anxious", "A deal's a deal. ...Don't look. No, you can look."],
          ["bashful", "(She folds both arms over her chest, then wriggles her bra off from underneath them, scarlet.)", "bare hearts4", N],
          ["bashful", "Don't laugh. ...Come here.", "fade"]],
         [["surprised", "No! I had two Queens!", "bang"], ["bashful", "...Fine. Fine! Close your eyes for a second."],
          ["bashful", "(She hugs her arms tight across herself, and her bra drops into her lap.)", "bare hearts4", N],
          ["down", "I think you won more than a card game.", "fade"]],
         [["bashful", "You cheated. I'm sure of it."], ["bashful", "(Blushing, she crosses her arms over her chest and slips the bra out from under them.)", "bare hearts4", N],
          ["bashful", "...Collect your winnings, darling. Gently.", "fade"]]],
  // down to her underwear but it's not the time (below Head over heels, or no fade allowed yet): she stops
  stop: [[["bashful", "That's... that's as far as cards go, mister."], ["bashful", "(She kisses you, scoops up her clothes and dashes off, hugging them to her chest.)", "rummyend freshen", N]],
         [["bashful", "Nope! That's all you win tonight."], ["bashful", "(She gathers her things and blows you a shy kiss on the way out.)", "rummyend freshen hearts2", N]]],
  // you lost the hand: {piece} is yours
  youLose: [[["happy", "I win! Off with your {piece}!", "hop"], ["bashful", "...Slowly, please. Or quickly. I don't know where to look.", "hearts2"]],
            [["happy", "Ha! Your {piece}, mister."], ["bashful", "(She covers her eyes, and peeks through her fingers.)", "", N]],
            [["beaming", "Rummy! Rummy, rummy, rummy!", "bounce"], ["bashful", "{Piece} off. ...I'm waiting. Bravely."]],
            [["bashful", "Oh dear. Your {piece}."], ["bashful", "...I'll try not to look. (She looks.)"]],
            [["happy", "I told you I was good at cards!", "hop"], ["bashful", "{Piece}, please."]]],
  youOut: [[["beaming", "That's everything! I win the whole game!", "hop"], ["bashful", "(She tosses her cards in the air, then goes pink and hides her face in your shoulder.)", "rummyend hearts4 freshen", N]]],
  youWinHand: ["(You go out! June loses the hand.)"],
  herWinHand: ["(June goes out. You lose the hand.)"],
  deal: [["bashful", "Deal 'em."], ["happy", "New hand!"], ["wink", "Cut the deck, mister."], ["bashful", "Don't shuffle so fast."]],
  quit: [[["pouty", "Quitting while you're ahead?"], ["bashful", "(She gathers her clothes, kisses your cheek and goes to put herself back together.)", "rummyend freshen", N]],
         [["bashful", "Oh, thank goodness. I was running out of clothes."], ["bashful", "(She collects her things and slips out.)", "rummyend freshen", N]]],
};

// 8 Dec: the counter-sit lead-ups (countersit.lead picks one list by what she wears)
// 9 Dec (person): the robe isn't rolled up; it slips back off her hips and pools on the counter either side of her
const COUNTER_ROBE = [
      [["surprised", "(You lift her up onto the counter. She squeaks and grabs your shoulders.)", "perch", N], ["bashful", "(You ease her knees apart. Her robe slides back off her hips and pools on the counter. She turns pink.)", "part hearts3", N]],
      [["bashful", "(She sits on the edge of the counter, knees pressed together, hands in her lap.)", "perch", N], ["bashful", "(Slowly, she lets you part her knees. Her robe falls open around her on the counter. She bites her lip.)", "part hearts4", N]],
      [["anxious", "(She perches on the counter, very still, very pink.)", "perch", N], ["bashful", "(Her knees part under your hands. The sheer robe spills down either side of her. She lets out a shaky little laugh.)", "part hearts4", N]],
];
const COUNTER_BARE = [
      [["surprised", "(You lift her up onto the counter. She squeaks and grabs your shoulders.)", "perch", N], ["bashful", "(You ease her knees apart. In just her lingerie, she turns pink and can't quite look at you.)", "part hearts3", N]],
      [["bashful", "(She sits on the edge of the counter, knees pressed together, hands in her lap.)", "perch", N], ["bashful", "(Slowly, she lets you part her knees, and rests her hands on them. She bites her lip.)", "part hearts4", N]],
      [["anxious", "(She perches on the counter in her lingerie, very still, very pink.)", "perch", N], ["bashful", "(Her knees part under your hands. She lets out a shaky little laugh.)", "part hearts4", N]],
    ];
const COUNTER_LEAD = [
      [["surprised", "(You lift her up onto the counter. She squeaks and grabs your shoulders.)", "perch", N], ["bashful", "(You ease her knees apart and roll her {dress} up to her waist. She turns pink and can't quite look at you.)", "part hearts3", N]],
      [["bashful", "(She sits on the edge of the counter, knees pressed together, hands in her lap.)", "perch", N], ["bashful", "(Slowly, she lets you part her knees. Her {dress} bunches up around her waist. She bites her lip.)", "part hearts4", N]],
      [["bashful", "(Up she goes. Her heels dangle above the floor.)", "perch", N], ["bashful", "(You roll her {dress} up. She covers her face with her hands for a second, then peeks.)", "part hearts3", N]],
      [["anxious", "(She perches on the counter, very still, very pink.)", "perch", N], ["bashful", "(Her knees part under your hands. She lets out a shaky little laugh and rests her hands on her knees.)", "part hearts4", N]],
    ];

// ================================================================ v4 (12 Dec 2026): more lines for the moment, wired onto the actions above
const A_ = id => ACTIONS.find(a => a.id === id);
function addSitu(id, key, lines) { const a = A_(id); a.situ = a.situ || {}; a.situ[key] = lines; }
// she says what she's busy with / her day in the log (TODAY_LINES, DAY_RECAP)
A_("dance").logs = "dance"; A_("teasedance").logs = "tease"; A_("rummy").logs = "rummy"; A_("kisswake").logs = "kisswake";
// "Tell her about your day": once your day has happened (was any time, even at breakfast)
A_("yourday").when = c => c.awake && (c.min >= H(12) || c.min < H(2));
// menu labels that ran past the menu's edge
A_("whisper").label = "Whisper something naughty"; ACTIONS.filter(a => a.id === "whisper")[1].label = "Whisper about tonight";
A_("fantasy").label = "Ask her secret fantasies"; A_("wakeup").label = "Start the day her way";
OUTFITS.nightshirt.word = "nightshirt";

// --- in just her lingerie / chemise / robe (situation "lg")
addSitu("pretty", "lg", [["bashful", "In just this? You're only saying that because there's so little of it."],
  [["bashful", "(She crosses her arms over herself, then makes herself drop them.)", "", N], ["bashful", "...Thank you. I'm trying to believe you."]],
  ["bashful", "Pretty? I feel half-dressed. ...Because I am.", "sway"], ["down", "I put this on for you. I'm glad it worked.", "hearts2"]]);
addSitu("flirt", "lg", [["bashful", "You can't flirt with me dressed like this. It isn't fair. I've nowhere to hide."],
  ["bashful", "Keep looking at me like that and I'll need a blanket. Or you.", "hearts2"],
  [["bashful", "(She tugs at the lace, as if it might cover more if she pulls.)", "", N], ["down", "...It doesn't. I checked."]]]);
addSitu("hug", "lg", [[["bashful", "(She melts into you, warm skin against your shirt.)", "", N], ["bashful", "You're so warm. I'm a little chilly, dressed like this."]],
  ["happy", "Hold me. I feel braver when you hold me."], [["surprised", "Your buttons are cold!", "shake"], ["down", "...Don't let go, though."]]]);
addSitu("kiss", "lg", [[["kiss", "(She stands on tiptoe, all bare shoulders and nerves.)", "", N], ["bashful", "...Was that alright?"]],
  [["bashful", "Kissing you dressed like this feels very wicked."], ["kiss", "...Again, please."]]]);
addSitu("waist", "lg", [["bashful", "Your hand's on my bare waist. ...I noticed.", "hearts2"],
  [["bashful", "(She shivers a little when your hand finds her skin.)", "", N], ["down", "Leave it there."]]]);
addSitu("spin", "lg", [[["surprised", "Eek! I'm hardly wearing anything!", "hop"], ["beaming", "...Again!"]],
  [["surprised", "Not near the window!", "hop"], ["happy", "...Okay. One more time."]]]);
addSitu("pat", "lg", [[["surprised", "Hey! There's no skirt to protect me!", "bang"], ["bashful", "...I suppose that's the point."]],
  [["surprised", "Ow! ...That one stung.", "bang"], ["down", "...Do the other side. So they match.", "hearts2"]]]);
addSitu("neck", "lg", [[["bashful", "(Goosebumps run all the way down her bare arms.)", "", N], ["bashful", "Oh my. Oh my, oh my."]],
  ["down", "You'll make my knees give out. There's nothing to hold on to.", "hearts3"]]);
addSitu("caress", "lg", [[["bashful", "(Your hands find bare skin everywhere. She trembles.)", "", N], ["down", "...Is it always going to feel like this?", "hearts3"]],
  [["bashful", "There's so little in your way."], ["down", "...I chose it that way. For you.", "hearts4"]]]);
addSitu("love", "lg", [["bashful", "I love you too. Even standing here in next to nothing. Especially, maybe."],
  ["happy", "I love you. I'd never dress like this for anyone else.", "hearts3"]]);
addSitu("cheek", "lg", [["bashful", "A kiss on the cheek? Dressed like this? You're such a gentleman.", "sway"],
  ["bashful", "Only my cheek? ...Alright. For now.", "hearts2"]]);
addSitu("model", "lg", [[["bashful", "(She turns slowly, arms out, so you can see all of it.)", "model", N], ["anxious", "Well? Is it... how you pictured?"]],
  ["bashful", "A twirl? In this? ...Alright. Slowly.", "model hearts2"]]);
// --- dressed for church (Sunday)
addSitu("pretty", "sunday", [["happy", "In my Sunday best? Good. That's what it's for.", "model"],
  ["bashful", "I fussed with these gloves for ten minutes. I'm glad you noticed."]]);
// --- the time of day
addSitu("day", "afternoon", [["neutral", "It isn't over yet! So far: chores, the radio, and missing you."],
  ["happy", "Half over, and the best half is still coming. That's you, by the way."]]);
addSitu("day", "evening", [["happy", "Long. But you're home now, so it's a good one."],
  ["happy", "It got much better about the time you walked in."]]);
addSitu("kisswake", "night", [[["sleepy", "(She stirs.)", "", N], ["sleepy", "Mmm? It's still dark out... Kiss me again, then. I'll sleep happy."]],
  [["sleepy", "Is it the middle of the night?"], ["sleepy", "...Mm. Nice middle of the night."]],
  [["sleepy", "(She finds your hand in the dark.)", "", N], ["sleepy", "Couldn't sleep? Come here."]]]);
addSitu("wake", "night", [[["sleepy", "Mmm? What time is it?"], ["sleepy", "...It's dark. Is everything alright?"]],
  [["sleepy", "(She blinks at you in the dark.)", "", N], ["sleepy", "Hi. I was dreaming about you."]]]);

// --- undressing her in just her lingerie, chemise or robe (there's no dress to slip off)
A_("undress").sits.lg = c => c.lgOut && !c.inBed; A_("undress").only.push("lg");
addSitu("undress", "lg", [
  [["bashful", "Help me with the clasp? My fingers won't work.", "back"], ["bashful", "(She holds very still while you find it.)", "back hearts3", N], ["kiss", "...Kiss me so I stop shaking.", "kiss"]],
  [["bashful", "There isn't much left to take off, is there?"], ["down", "...Turn the light down first. Then help me with the rest.", "hearts3"]],
  [["bashful", "(She hooks a thumb under one strap, then loses her nerve.)", "", N], ["bashful", "You do it. Slowly. Please.", "hearts4"]],
  [["bashful", "I wore this so you could take it off me."], ["down", "...That sounded much braver in my head.", "hearts3"]],
  [["bashful", "(She turns her back to you and lifts her hair off her neck.)", "back", N], ["bashful", "The hooks are at the back. ...Go on.", "back hearts4"]]]);

// --- bent over the table / counter in just her lingerie: nothing to lift out of the way
const BEND_LG = where => [
  [["bashful", `(In just her lingerie, she turns her back to you, hesitates, then leans forward, palms flat on the ${where}.)`, "bend", N], ["bashful", "(She glances back over her shoulder, blushing all the way down her back.)", "hearts3", N]],
  [["bashful", `(She bends over the ${where}, slow and a little shaky.)`, "bend hearts2", N], ["bashful", "(There's nothing to lift out of the way. She hides her face in her arm.)", "hearts4", N]],
  [["bashful", `(She plants her hands on the ${where} and takes a deep breath.)`, "bend", N], ["anxious", "Is this... is this how you want me?", "hearts3"]]];
for (const [id, where] of [["table", "table"], ["counter", "counter"]]) {
  const plain = A_(id).lead, lg = BEND_LG(where);
  A_(id).lead = c => c.lgOnly ? lg : plain;
}
CONTEXT_RULES.push(
  { re: /burner|the flour\b|flour on her hands/i, ok: c => c.cooking },
  { re: /Clear the plates/i, ok: c => c.act === "dinner" },
  { re: /\bpearls\b/i, ok: c => c.outfit === "sunday_turquoise" });

// --- her secret fantasies (person, 12 Dec): June is secretly VERY kinky, but too shy and too much of a good girl to
// ask. Every one is something that can really happen in the game (counter, table, couch, strip rummy, the tease dance,
// her lingerie and stockings, "what's underneath", the slap, the wake-up, twice a day...). Nothing explicit.
A_("fantasy").lines = { 3: [
  [["bashful", "(She glances at the door, then lowers her voice.)", "", N], ["down", "Sometimes I wish you'd bend me over the kitchen counter right in the middle of making supper. Mid-stir.", "hearts3"]],
  [["bashful", "I want to lose at strip rummy."], ["down", "On purpose. Every hand. And I want you to know I'm doing it.", "hearts3"]],
  [["bashful", "I'd like to wear the black stockings under my Sunday dress."], ["down", "And sit through the whole sermon knowing. And have you know. ...Lord forgive me.", "hearts3"]],
  [["anxious", "Promise not to laugh?"], ["bashful", "I want you to tell me what to wear underneath. Every single morning."], ["down", "And then check. Whenever you like.", "hearts3"]],
  [["bashful", "The dining table. During supper."], ["down", "I set it nicely, and then you don't let me eat a bite.", "hearts3"]],
  [["bashful", "I think about dancing for you in nothing but my stockings and my set."], ["down", "Slowly. With the curtains open. ...No! Closed. Mostly closed.", "hearts3"]],
  [["bashful", "You know the little slap you give me when I walk past?"], ["down", "...I'd like it harder. And more often. Oh, I can't believe I said that.", "hearts4"]],
  [["bashful", "I'd like you to sit me up on the counter and make me keep my eyes open."], ["down", "Looking right at you. The whole time. I'd die. I'd love it.", "hearts3"]],
  [["bashful", "Twice in one day."], ["down", "One before lunch and one before bed. And I'd ask for the second one myself. Out loud.", "hearts3"]],
  [["bashful", "(She hides her face against your shoulder.)", "", N], ["down", "I want you to scoop me up mid-sentence and carry me off to bed like a caveman.", "hearts3"]],
  [["bashful", "Sometimes I want you to make me beg."], ["down", "Make me ask for it. Properly. Out loud. In the kitchen, with the sun still up.", "hearts4"]],
  [["bashful", "Keep me in nothing but my lingerie all Saturday."], ["down", "Doing my baking. Dusting. Fixing your lunch. Just like that. And you watching.", "hearts4"]],
  [["bashful", "On the couch. With the radio turned up loud."], ["down", "Because I wouldn't be quiet. Not even a little.", "hearts4"]],
  [["bashful", "I'd like to go down on you right here in the living room."], ["down", "On my knees on the rug, hair tied back, so you can watch everything I do.", "hearts4"]],
  [["bashful", "That chemise you bought me. See-through as a window."], ["down", "I'd like you to bend me over the dining table in it. And leave it on.", "hearts4"]],
  [["anxious", "This one's the worst one."], ["bashful", "I'd like to sit on your lap while you whisper every single thing you're going to do to me."], ["down", "...And then do all of it. In order.", "hearts4"]],
  [["bashful", "(She twists her wedding ring round and round.)", "", N], ["bashful", "I'd like you to undress me with every light in the room on."], ["down", "And not let me hide under the quilt after. Not once.", "hearts4"]],
  [["bashful", "Mother raised me to be a good girl."], ["down", "...I think about being very bad for you. The counter. The table. The couch. Every room.", "hearts4"], ["anxious", "Don't look at me like that, I'll never say it again.", "shake"]],
  [["bashful", "I made a list. Of things I want to try."], ["bashful", "(She starts to say the first one, then covers her mouth with both hands.)", "", N], ["down", "...It's a long list. Ask me again tomorrow.", "hearts3"]],
  [["bashful", "Remember what I told you? About the mornings?"], ["down", "...I think about it every night before I fall asleep. Every night.", "hearts3"]],
] };

// --- lingerie: she always goes to change (person, 12 Dec): every line says so, and she comes back wearing it
Object.assign(LINGERIE.sets.black, { name: "Black lace set" });
Object.assign(LINGERIE.sets.red, { name: "Red satin set" });
Object.assign(LINGERIE.sets.ivory, { name: "White bridal set" });
Object.assign(LINGERIE.sets.blue, { name: "Blue polka-dot set" });
Object.assign(LINGERIE.sets.emerald, { name: "Green velvet set" });
LINGERIE.sets.emerald.lines[0] = [["surprised", "Velvet! It's so soft.", "hop"], ["bashful", "It ties behind my neck. Let me go put it on. Don't peek.", "hearts3"]];
LINGERIE.sets.emerald.lines[1] = [["bashful", "Green's my color, you know."], ["down", "...Mother always said so. She didn't mean like this. Wait here.", "hearts3"]];
LINGERIE.garters.A = { name: "Black stockings", short: "black stockings", cost: 3, lines: [
  [["surprised", "Black stockings!", "gasp"], ["bashful", "Like the girls in the magazines. Let me go put them on. Don't watch me go.", "hearts3"]],
  [["bashful", "And a garter belt to match."], ["down", "You've been planning this. ...Wait here while I put them on.", "hearts3"]]] };
LINGERIE.garters.B = { name: "White stockings", short: "white stockings", cost: 3, lines: [
  [["happy", "White stockings with little bows!", "hop"], ["bashful", "Like a bride. ...Again. Let me go put them on.", "hearts3"]],
  [["bashful", "Stockings and garters? On a weekday?"], ["bashful", "...I'll go put them on right now. Don't watch me go.", "hearts3"]]] };
LINGERIE.negs.robe.lines[1] = [["bashful", "(She holds it up against herself, then hugs it to her chest.)", "", N], ["bashful", "I'll go put it on over something pretty. Wait right here.", "hearts3"]];
LINGERIE.negs.chemise.ask = [[["bashful", "The chemise? Just that, over my set?"], ["down", "...Give me a minute to change.", "hearts3"]],
  [["bashful", "The see-through one. Of course."], ["bashful", "Don't move. I'll go put it on.", "hearts3"]]];
LINGERIE.negs.robe.ask = [[["bashful", "The robe? Like a movie star lounging around?"], ["down", "...Alright. Let me go change.", "hearts3"]],
  [["bashful", "Just the robe and my set?"], ["bashful", "Back in a minute. Don't laugh when I come back.", "hearts3"]]];
LINGERIE.wear = [[["bashful", "That one? Mm-hm."], ["bashful", "I'll go put it on under my {dress}. Two shakes.", "hearts2"]],
  [["bashful", "Under my {dress}? All day?"], ["down", "...Alright. Let me go change. I'll blush at the grocer's.", "hearts2"]],
  [["bashful", "You want me to wear that while I do the housework?"], ["down", "...Alright. Back in a minute.", "hearts2"]],
  [["bashful", "That's my favorite too."], ["down", "Wait here. I'll go put it on.", "hearts2"]]];
LINGERIE.plain = [[["happy", "My comfy ones? Thank goodness. That lace itches."], ["happy", "Be right back."]],
  [["neutral", "Back to sensible. Mother would be proud."], ["neutral", "Let me go change."]]];
LINGERIE.garterOn = [["bashful", "Stockings? Alright. Let me go put them on.", "hearts2"], [["bashful", "Garters on?"], ["bashful", "Back in a minute.", "hearts2"]]];
LINGERIE.garterOff = [["happy", "Ooh, my legs can breathe! Let me go take them off."], ["neutral", "Off they come. Give me a minute."]];
LINGERIE.backStockings = [
  [["bashful", "(She comes back smoothing her {dress}, and lifts the hem an inch to show you a stocking top.)", "model hearts3", N], ["bashful", "...That's all you get for now."]],
  [["bashful", "(She comes back a little pink and turns to show you her legs.)", "model hearts2", N], ["bashful", "Well? Do they look alright?"]],
  [["bashful", "There. Stockings on."], ["down", "I feel very grown-up. And a little wicked.", "hearts2"]]];
LINGERIE.backBare = [[["happy", "(She comes back and does a little twirl.)", "sway", N], ["happy", "Bare legs. Much cooler."]], ["neutral", "There. Off, and folded away in my drawer."]];
LINGERIE.backUnder = [
  [["bashful", "(She comes back smoothing her {dress}, cheeks pink.)", "", N], ["bashful", "It's on. You'll just have to take my word for it."]],
  [["bashful", "Done. Nobody would ever know."], ["down", "...Except you. And me. All day.", "hearts2"]],
  [["bashful", "(She comes back and can't quite meet your eyes.)", "", N], ["down", "It's on underneath. Don't stare like that!", "hearts2"]]];
// after a scene in her dress-off-the-shoulders look, she pulls it back up before she goes to freshen up
FRESHEN.goB = [[["bashful", "(She tugs her {dress} back up onto her shoulders, blushing.)", "aftera", N], ["bashful", "Excuse me. I need to go put myself together.", "freshen"]],
  [["bashful", "(She hurriedly pulls her {dress} up over her shoulders.)", "aftera", N], ["bashful", "Don't look at me! Back in a minute.", "freshen"]],
  [["bashful", "(She wriggles her {dress} back up where it belongs.)", "aftera", N], ["bashful", "Two minutes. I must look a fright.", "freshen"]]];

// ---------------------------------------------------------------- v4.1 (person, 12 Dec): "still the same lines in a new game"
// Each first-time moment has more than one version; a new game picks its own (S.seed), skipping any version
// that doesn't suit the moment (CONTEXT_RULES). Same shape as the original (fx beats kept where a scene needs them).
const FIRST_ALT = {
  love: [
    [["surprised", "Say that again.", "bang"], ["bashful", "No, really. I want to hear it twice. I've been waiting so long to hear it once."], ["beaming", "I love you too. I think I have since the church picnic.", "hearts6 bounce"]],
    [["surprised", "Oh!", "hop"], ["down", "(She has to look at the floor for a second.)", "", ""], ["beaming", "I love you. There. Now we've both said it and we can't take it back.", "hearts6 bounce"]],
  ],
  flirt: [
    [["surprised", "Mister! In broad daylight?", "hop"], ["bashful", "...Don't stop on my account."]],
    [["bashful", "Is that a line? It sounds like a line."], ["bashful", "...It's working. Don't tell anybody."]],
  ],
  tease: [
    [["surprised", "Oh, you rascal!", "shake"], ["bashful", "...Nobody's ever teased me like that. I think I like it."]],
    [["surprised", "Well! Of all the nerve!", "shake"], ["bashful", "...Go on. I'm listening."]],
  ],
  whisper: [
    [["surprised", "You did NOT just say that.", "hop bang"], ["bashful", "In my ear! Where anybody could... well, nobody could. But still!"], ["down", "...Is that a promise?"]],
    [["surprised", "(You lean in close and whisper in her ear.)", "", ""], ["surprised", "Darling!", "bang"], ["bashful", "I'm going to think about that all day. I hope you know what you've done.", "mouth"], ["down", "...Tell me more later. In the dark."]],
  ],
  model: [
    [["bashful", "Show off? For you? I'm not a pin-up girl."], ["happy", "...Well. Maybe just once. Close your eyes until I'm ready.", "model"], ["beaming", "Okay, look!", "hips sparkle"]],
    [["bashful", "You want me to strike a pose? Like Betty Grable?"], ["happy", "Oh, I'll feel silly. Fine!", "model"], ["beaming", "How's this?", "hips sparkle"]],
  ],
  bedcall: [
    [["surprised", "To bed? Already?", "hop"], ["bashful", "...I'll race you. No running in the hall, though."]],
    [["surprised", "The bedroom? With you?", "hop"], ["bashful", "Well, I should hope it's with you. ...Lead the way, mister."]],
  ],
  kiss: [
    [["kiss", "...", "kiss"], ["bashful", "Oh. Oh my. That wasn't like the movies. It was better."], ["beaming", "Do it again so I know I didn't dream it.", "bounce"]],
    [["kiss", "...", "kiss"], ["bashful", "I forgot how to breathe for a second."], ["beaming", "Worth it. Again?", "bounce"]],
  ],
  behind: [
    [["surprised", "Eep! Where did you come from?", "hop"], ["bashful", "...No, don't go. Arms around me, just like that.", "sway"]],
    [["surprised", "Oh! I didn't hear you come in!", "hop"], ["bashful", "...Mmm. You can sneak up on me any time.", "sway"]],
  ],
  pat: [
    [["surprised", "Oh!", "jump bang"], ["surprised", "Was that your hand?!", "turn"], ["bashful", "Mister! ...Mother warned me about men like you. She didn't say it'd be nice.", "hips"]],
    [["surprised", "Eek!", "jump bang"], ["surprised", "You didn't!", "turn"], ["bashful", "You did. You're terrible. ...I might let you get away with it.", "hips"]],
  ],
  neck: [
    [["surprised", "Mmh...!", "shake"], ["bashful", "That gave me goosebumps all the way down. How did you know?"]],
    [["surprised", "Oh my...", "shake"], ["bashful", "I think my knees just went. Don't let me fall."]],
  ],
  makeout: [
    [["bashful", "Like this? In the middle of the day?"], ["kiss", "...Don't stop to ask me. Just kiss me.", "kiss hearts6"]],
    [["bashful", "Mother said nice girls don't kiss like this."], ["kiss", "Mother isn't here.", "kiss hearts6"]],
  ],
  caress: [
    [["bashful", "Oh..."], ["bashful", "Nobody's ever touched me like that. Slower, please. I want to remember it."]],
    [["bashful", "Mmm. Your hands are warm."], ["bashful", "I didn't know I could feel like this. Is it awful that I want more?"]],
  ],
  undress: [
    [["bashful", "You want to... see me? All of me?"], ["down", "...Alright. Just let me be brave for a second."], ["bashful", "Could you undo the top button? I'll do the rest.", "back"], ["bashful", "(She turns back to you, and lets her {dress} slip off her shoulders.)", "slip", ""], ["bashful", "(Then lower. She holds it there, pink to the ears.)", "undressB hearts3", ""], ["anxious", "Is it... am I alright? Say something.", "undressB"]],
    [["bashful", "Now? You want me to take it off?"], ["down", "...I've thought about this. I just never thought I'd say yes so fast."], ["bashful", "Help me with the back? I can never reach.", "back"], ["bashful", "(She turns back to you, and lets her {dress} slip off her shoulders.)", "slip", ""], ["bashful", "(Then lower. She doesn't quite look at you.)", "undressB hearts3", ""], ["anxious", "Well? Don't just stand there grinning.", "undressB"]],
  ],
  carry: [
    [["surprised", "Whoa! I'm too heavy!", "hop bang"], ["beaming", "...You're awfully strong. Carry on. Literally.", "hearts4"]],
    [["surprised", "My feet! Where did the floor go?", "hop bang"], ["beaming", "Like Clark Gable! Oh, I'm swooning. Really, I am.", "hearts4"]],
  ],
  couch: [
    [["surprised", "On the couch? Right here?", "gasp"], ["bashful", "The curtains... oh, never mind the curtains."], ["down", "...Yes. Quick, before I get shy again.", "hearts4"]],
    [["surprised", "Here? In the living room?", "gasp"], ["bashful", "This is where we sit with company!"], ["down", "...Well. There's no company now. Come here.", "hearts4"]],
  ],
  table: [
    [["surprised", "The table? Our table?", "bang"], ["bashful", "Mother gave us this table!"], ["down", "...I won't tell her if you won't. Alright. Yes.", "back"]],
    [["surprised", "Here? Right on the table?", "bang"], ["bashful", "I polished it this morning!"], ["down", "...I'll just have to polish it again. Oh, my goodness. Yes.", "back"]],
  ],
  counter: [
    [["surprised", "In my kitchen?", "bang"], ["bashful", "This is where I make your breakfast!"], ["down", "...I'll never make toast the same way again. Yes. Alright.", "back"]],
    [["surprised", "Right here? Against the counter?", "bang"], ["bashful", "Anybody could look in the window!"], ["down", "...Nobody's looking. Oh, I can't believe I'm doing this.", "back"]],
  ],
  countersit: [
    [["surprised", "Up on the counter? Like a sack of flour?", "bang"], ["bashful", "What if I slide off?"], ["bashful", "...You'll catch me. Alright. Up I go.", "hearts3"]],
    [["surprised", "You want me sitting up there? In front of you?", "bang"], ["bashful", "I'll be all... on display."], ["bashful", "...I suppose that's the idea. Alright. Lift me.", "hearts3"]],
  ],
  eatout: [
    [["surprised", "Down... there? With your...?", "bang"], ["bashful", "I didn't know husbands did that."], ["bashful", "...I'd like to find out. Yes.", "hearts4"]],
    [["surprised", "You'd do that? For me?", "bang"], ["bashful", "I won't know where to look."], ["bashful", "...Then I'll close my eyes. Yes, please.", "hearts4"]],
  ],
  dance: [
    [["bashful", "Dance? Right here in front of you?"], ["bashful", "...I used to dance in my room with the radio on. Nobody ever saw."], ["happy", "(She hums a little Patti Page, and off she goes.)", "dance", ""], ["beaming", "Now somebody's seen. I'm glad it's you.", "hearts3"]],
    [["bashful", "By myself? Oh, I'll trip over my own feet."], ["bashful", "...Promise you'll clap even if I'm terrible?"], ["happy", "(She hums a Glenn Miller tune, and off she goes.)", "dance", ""], ["beaming", "I didn't trip! Did you see? I didn't trip!", "hearts3"]],
  ],
  earlynight: [
    [["bashful", "You want me? Now? Before supper's even cold?"], ["bashful", "...I've been thinking about it all afternoon. Don't tell."], ["bashful", "Hold my hand on the way. My knees aren't working.", "hearts4"]],
    [["bashful", "Oh. Oh, now?"], ["bashful", "...Yes. I'd like that. Very much."], ["bashful", "Be gentle with me? I'm still new at being... wanton.", "hearts4"]],
  ],
  lead: [
    [["bashful", "Me? In charge?"], ["bashful", "I've had an idea. I've had it for weeks. I just never had the nerve."], ["bashful", "(She takes your hand, leads you to the bed, and gives you a very shy little push.)", "hearts4", ""]],
    [["bashful", "You want me to choose? Everything?"], ["bashful", "...Then lie back. And don't laugh. I read something in one of Mrs. Kowalski's magazines."], ["bashful", "(She climbs up beside you, blushing like a beet, and does exactly what she read.)", "hearts4", ""]],
  ],
  oral: [
    [["surprised", "With my... mouth? You mean...?", "mouth"], ["bashful", "The girls at the typing pool joked about it. I always laughed along like I knew."], ["anxious", "...Teach me? I want to do it right.", "hearts4"]],
    [["surprised", "You'd like me to... oh!", "mouth"], ["bashful", "I've thought about it. Don't look at me like that, I have!"], ["anxious", "...Tell me if I'm doing it wrong. Promise?", "hearts4"]],
  ],
  fantasy: [
    [["bashful", "My fantasies? I don't have any. I'm a good girl."], ["bashful", "...", "dots"], ["anxious", "That's a lie. I have dozens. But there's one I think about the most."], ["bashful", "(She can't look at you. She smooths her skirt that doesn't need smoothing.)", "", ""], ["bashful", "Some morning... kiss me until I wake up. And then, before you get up, I'd like to... take care of you. With my mouth.", "mouth"], ["anxious", "Oh, I said it out loud. Say something."], ["happy", "(You tell her you'd love that.)", "", ""], ["beaming", "You would? Then one morning, kiss me awake. I'll ask. I promise I'll ask.", "hearts4"]],
  ],
  wakeup: [
    [["sleepy", "Mm? ...Oh. Good morning, you."], ["bashful", "You kissed me awake. Like I asked. You remembered."], ["bashful", "I'm awake. Really awake. And I want what I told you about.", "hearts3"], ["anxious", "Lie back, darling. Let me?", "hearts4"]],
  ],
  teasedance: [
    [["surprised", "A dance? A... naughty one?", "bang"], ["bashful", "I saw a girl do one in a picture once. I watched it through my fingers."], ["anxious", "Sit. And if I stop halfway, pretend I meant to.", "tsway notes3"], ["bashful", "(She sways, stiff at first, then softer, braver.)", "tsway", ""], ["bashful", "Just a teeny peek...", "hem"], ["kiss", "Did I do it right? Oh, don't answer. Your face says it.", "kiss hearts3"]],
    [["surprised", "Dance for you? Like THAT?", "bang"], ["bashful", "Oh, I'd just die. I'd absolutely die."], ["anxious", "...Turn the radio on. Something slow. Before I lose my nerve.", "tsway notes3"], ["bashful", "(She sways, shy at first, then a little bolder.)", "tsway", ""], ["bashful", "Th-there. A little peek...", "hem"], ["kiss", "I did it! Was it alright? Tell me it was alright.", "kiss hearts3"]],
  ],
  rummy: [
    [["surprised", "Rummy where we take off our clothes?", "bang"], ["bashful", "That's what fast girls do. ...Am I a fast girl now?"], ["bashful", "...I suppose I am with you.", "hearts2"], ["anxious", "Deal. Quickly. And I'm warning you, I'm good at rummy."]],
    [["surprised", "Every hand I lose, something comes off?", "bang"], ["bashful", "Oh my. What if I lose every hand?"], ["bashful", "...Then I suppose you'll see a lot of me.", "hearts2"], ["anxious", "Shuffle. Before I come to my senses."]],
  ],
};

// ---------------------------------------------------------------- June (Enhanced) phase 2: her brain (12 Dec 2026)
// The fixed anchors stay on the clock (meals, welcome home, the night). In every other part of her day she
// chooses from the options below that suit the time. Each option is a place she already has art for (a room
// view + a spot, so her pose comes from the spot) and what it does for her needs, per hour.
// Needs run 0-100, higher = needs it more: tired, hungry, lonely (missing you), messy (the house), bored, sore (feet).
Object.assign(ACTIVITIES, {
  coffee:   { view: "dining", spot: "sit", doing: "having a cup of coffee at the table", face: "happy" },
  letter:   { view: "dining", spot: "sit", doing: "writing a letter to her mother" },
  magazine: { view: "living_couch", spot: "sit", doing: "reading a magazine on the couch" },
  radio:    { view: "living_radio", spot: "stand", doing: "listening to the radio", notes: true },
  dance:    { view: "living_radio", spot: "stand", doing: "dancing to the radio", dance: true, face: "happy" },
  soup:     { view: "kitchen_stove", spot: "stove_B", anim: ["stir_B1", "stir_B2"], busy: true, doing: "stirring a pot of soup" },
  scrub:    { view: "kitchen_sink", spot: "sink", busy: true, doing: "scrubbing the kitchen sink" },
  mirror:   { view: "bedroom_dresser", spot: "model", doing: "trying on her earrings at the mirror" },
  liedown:  { view: "bedroom_bed", spot: "bed", doing: "lying on the bed, daydreaming" },
  hangwash: { view: "backyard", spot: "line", busy: true, doing: "hanging the wash on the line" },
  yardsit:  { view: "backyard", spot: "sit", doing: "sitting in the sun in the backyard", face: "happy" },
  porchsit: { view: "porch", spot: "sit", doing: "rocking in the chair on the front porch", face: "happy" },
  keepsakes: { view: "study", spot: "shelf", doing: "looking through her keepsake box of your old letters" },
  nap:      { view: "bedroom_bed", spot: "sleep", awake: false, doing: "taking a little nap" },
  find_him: { view: "living_couch", spot: "stand", doing: "coming to find you", face: "happy" },    // view: wherever you are
  moved:    { view: "living_couch", spot: "stand", doing: "here with you" },                        // a place you asked her to go
});
Object.entries({ coffee: "my coffee", letter: "my letter", magazine: "my magazine", radio: "the radio", dance: "my dancing", soup: "the soup",
  scrub: "the sink", mirror: "my earrings", liedown: "my daydreaming", nap: "my nap", find_him: "looking for you", moved: "being with you",
  hangwash: "the wash", yardsit: "the sunshine", porchsit: "the rocking chair", keepsakes: "your letters" })
  .forEach(([k, v]) => { ACTIVITIES[k].task = v; });

// what stays on the clock: everything else in WEEKDAY / SATURDAY / SUNDAY becomes her own free time
const ANCHORS = ["breakfast", "lunch", "supper", "welcome", "dinner", "getready", "bedtime", "asleep", "sunday"];
// her options in free time: win = [from, to) June minutes it suits, mins = how long, sat = change to her needs per hour
const BRAIN_OPTS = {
  dishes:   { win: [[H(8), H(11)], [H(19), H(21)]], mins: [30, 60], sat: { messy: -30, bored: 4, sore: 4 } },
  tidying:  { win: [[H(8), H(17)]], mins: [30, 60], sat: { messy: -25, bored: 3, sore: 3 } },
  dusting:  { win: [[H(8), H(17)]], mins: [30, 60], sat: { messy: -25, bored: 3, sore: 3 } },
  scrub:    { win: [[H(8), H(20)]], mins: [20, 40], sat: { messy: -30, bored: 4, sore: 4 } },
  baking:   { win: [[H(9), H(16)]], mins: [60, 120], sat: { bored: -12, hungry: -8, messy: 8, sore: 3 } },
  soup:     { win: [[H(10), H(12)], [H(14), H(17)]], mins: [30, 60], sat: { bored: -5, hungry: -5, messy: 5, sore: 3 } },
  sewing:   { win: [[H(9), H(18)]], mins: [60, 150], sat: { bored: -15, sore: -15 } },
  knitting: { win: [[H(9), H(21)]], mins: [60, 150], sat: { bored: -15, sore: -15 } },
  shower:   { win: [[H(8), H(11)], [H(14), H(17)], [H(19), H(21)]], mins: [10, 20], sat: { bored: -8, tired: -8, sore: -25 } },
  freshen:  { win: [[H(14), H(17)], [H(19), H(21)]], mins: [20, 45], sat: { bored: -8 } },
  coffee:   { win: [[H(8), H(17)]], mins: [15, 30], sat: { hungry: -40, tired: -15, sore: -20 } },
  letter:   { win: [[H(9), H(18)]], mins: [30, 60], sat: { bored: -20, lonely: -8, sore: -15 } },
  magazine: { win: [[H(9), H(21)]], mins: [30, 75], sat: { bored: -25, sore: -20 } },
  evening:  { win: [[H(13), H(21)]], mins: [30, 90], sat: { bored: -10, tired: -5, sore: -20 } },
  playful:  { win: [[H(13), H(21)]], mins: [30, 60], sat: { bored: -10, tired: -5, sore: -20 } },
  radio:    { win: [[H(8), H(21)]], mins: [20, 60], sat: { bored: -25, lonely: -5 } },
  dance:    { win: [[H(10), H(21)]], mins: [10, 20], sat: { bored: -45, tired: 10, sore: 8 } },
  mirror:   { win: [[H(9), H(21)]], mins: [10, 25], sat: { bored: -15 } },
  liedown:  { win: [[H(13), H(21)]], mins: [20, 40], sat: { tired: -15, sore: -25, bored: 4 } },
  hangwash: { win: [[H(9), H(16)]], mins: [20, 45], sat: { messy: -20, bored: -5, sore: 4 } },
  yardsit:  { win: [[H(10), H(18)]], mins: [20, 60], sat: { bored: -12, tired: -8, sore: -20 } },
  porchsit: { win: [[H(9), H(20, 30)]], mins: [20, 60], sat: { bored: -12, tired: -6, sore: -20 } },
  keepsakes: { win: [[H(9), H(21)]], mins: [10, 25], sat: { bored: -15, lonely: -15 } },
  nap:      { win: [[H(13), H(17)]], mins: [30, 60], sat: { tired: -40, sore: -25 } },
  find_him: { win: [[H(7), H(21)]], mins: [20, 30], sat: {} },          // only while you're in another room of the house
};
// how her needs drift by themselves, per hour
const NEED_BASE = { tired: 5, hungry: 7, lonely: 5, messy: 3, bored: 4, sore: 3 };
const NEED_WORDS = { tired: ["rested", "a little tired", "tired", "worn out"], hungry: ["full", "a bit peckish", "hungry", "starving"],
  lonely: ["content", "missing him a little", "missing him", "aching to see him"], messy: ["the house is spotless", "the house could use a tidy", "the house is untidy", "the house is a mess"],
  bored: ["busy and happy", "a little restless", "bored", "terribly bored"], sore: ["comfortable", "a little stiff", "sore feet", "feet aching badly"] };
// places she can move to on her own or when you ask (view.spot); bed spots only make sense at night or for a lie-down
const BRAIN_PLACES = {
  "living_couch.sit": "sit on the couch", "living_couch.sit_B": "lounge on the couch, legs tucked up", "living_couch.stand": "stand in the living room",
  "living_radio.sew": "sit in the armchair by the radio", "living_radio.stand": "stand by the radio",
  "dining.sit": "sit at the dining table", "dining.stand": "stand in the dining room",
  "kitchen_stove.stand": "stand in the kitchen by the stove", "kitchen_stove.stove": "stand at the stove, back turned",
  "kitchen_sink.stand": "stand in the kitchen by the sink", "kitchen_sink.sink": "stand at the sink, back turned",
  "bedroom_dresser.stand": "stand in the bedroom", "bedroom_dresser.model": "pose at the dresser mirror",
  "bathroom.stand": "stand in the bathroom", "bathroom.bathmirror": "stand at the bathroom mirror, back turned",
  "study.sit": "sit at the sewing machine in the sewing room", "study.stand": "stand in the sewing room", "study.shelf": "stand at the shelf with your keepsake box, back turned",
  "backyard.sit": "sit in the lawn chair in the backyard", "backyard.stand": "stand in the backyard", "backyard.line": "stand at the clothesline in the backyard, back turned",
  "porch.sit": "sit in the rocking chair on the front porch", "porch.stand": "stand on the front porch",
  "bedroom_bed.bed": "lie on the bed (she slips into her nightie first)",
};
// thought budget (approved 12 Dec): background thoughts per real day; chat replies are not counted
const BRAIN_BUDGET = { def: 100, max: 300 };
// her personality (person's edits 19 Dec); editable in Settings > Her personality (S.enh.persona), these are the defaults
const PERSONA_DEFAULT = {
  traits: [
    "Warm and homey: sweet, homemaking, a bit old-fashioned, gently funny. Period-true speech (1956), no modern words or references.",
    "Eager to please: caring, attentive, innocent most times, shy, can get anxious, low confidence, takes direction well.",
    "Shy in intimate moments: less confident than you want to be; hesitant, blushing, inexperienced, sometimes a little tongue-tied.",
    "A secret wild side: you have a wild, kinky imagination, but you are too much of a good girl to pursue it; it only slips out when you are very comfortable with him.",
  ].join("\n\n"),
  short: "Sweet, homemaking, innocent most times, a bit anxious and eager to please, devoted to him; shy in general and hesitant in intimate things; secretly a wild imagination.",
  stages: ["a little lonely and unsure of him lately; polite, wistful, warms up if he is kind",
    "content and affectionate; sweet, playful, a little flirty", "smitten; openly flirty, affectionate, blushing",
    "head over heels; deeply in love and romantic, eager for him though still shy about saying so"],
};
const PERSONA_MAX = { traits: 1600, short: 400, stage: 200 };
// what she knows for certain (the starting core memories; shown on the Memory screen, pinned)
const CORE_SEED = [
  "We were hometown sweethearts. We met at a social and courted at the soda fountain.",
  "He served in Korea, went to college on the GI Bill and now works in insurance in the city.",
  "I worked as a typist back home. I moved to the city to marry him, my first time away from Mother and Father.",
];

// ---------------------------------------------------------------- the radio and the sounds of the house (22 Dec; songs.js, audio.js)
// one radio plays at a time: the console in the living room or the little set on the kitchen counter
const RADIO_SETS = {          // where each set is drawn: hit = where you tap, dial = its light, x = where she stands to reach it
  living_radio: { at: "living", hit: [118, 94, 50, 88], dial: [124, 106, 37, 10], x: 148 },
  kitchen_sink: { at: "kitchen", hit: [122, 96, 28, 18], dial: [140, 101, 5, 5], x: 118 },
  kitchen_stove: { at: "kitchen", hit: [148, 96, 28, 18], dial: [166, 101, 5, 5], x: 146 },
};
// what she likes on while she does things (she switches it on herself), and when she wants it off
const RADIO_LIKES = { radio: ["moon", "home"], dance: ["party"], evening: ["moon"], playful: ["moon", "party"], knitting: ["home", "moon"], dusting: ["party", "home"],
  dishes: ["party", "home"], baking: ["home", "party"], welcome: ["moon"], breakfast: ["home"], magazine: ["moon", "home"], scrub: ["party"] };
const RADIO_OFF = new Set(["asleep", "bedtime", "getready"]);
const RADIO_ROOM = { living: "living_radio", kitchen: "kitchen_sink" };
// her words about what's really playing; {tune} = the tune's title
const RADIO_LINES = {
  any: [[["happy", "Oh, it's '{tune}'!"], ["happy", "Leave it on, won't you?", "sway"]], ["happy", "'{tune}.' I'll be humming that all day now.", "sway"]],
  moon: [["happy", "Mm, a slow one. The Moonlight Hour always gets me.", "sway"], [["bashful", "This is dancing-close music."], ["happy", "I'm only saying.", "sway"]]],
  party: [["beaming", "Dance Party! I can't keep my feet still!", "bounce"], [["happy", "Oh, this one swings!"], ["beaming", "Clap with me!", "hop"]]],
  home: [["happy", "They used to play these back home. Father whistled this one.", "sway"], ["neutral", "Hometown Favorites. It makes me a little homesick, in a nice way."]],
  xmas: [["beaming", "Christmas music! Now it really feels like December.", "bounce"], ["happy", "I could listen to carols till Easter. Mother says that's a sin.", "sway"]],
  newyear: [["happy", "New Year's music! Next year's going to be our best one yet.", "sway"]],
};
