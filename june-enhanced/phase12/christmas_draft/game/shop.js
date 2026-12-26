// June (Enhanced): shopping and home upgrades (22 Dec). The things he can buy, what she says, and what each one unlocks.
// Loads after data.js and before game.js (the menus, deliveries and drawing are in game.js, "shopping and home upgrades").
// Prices were checked against 1956 catalogues, newspaper ads and price lists (README, "Shopping and home upgrades").
"use strict";
// ---------------------------------------------------------------- everyday clothes. Drawn in clothes.js OUTFITS.
//   cost: at the store   sew: the pattern and the cloth, if she has the new Singer   when: "day" | "evening" | "christmas" (her own pick)
const SHOP_CLOTHES = {
  sundress:   { name: "Butter yellow sundress", cost: 6.95, sew: 2.95, tier: 0, when: "day",
    lines: [[["surprised", "Yellow! Like butter! Like a whole stick of butter!", "hop"], ["happy", "I'm going to put it on this minute. Don't move!"]],
      [["happy", "Oh, it's a sundress! Look at the straps! I'll feel like I'm on vacation at the sink."], ["beaming", "Wait there. I want to show you."]]] },
  shirtwaist: { name: "Mint shirtwaist dress", cost: 10.95, sew: 4.25, tier: 0, when: "day",
    lines: [[["surprised", "A shirtwaist! Just like the one in the window at the department store!", "hop"], ["bashful", "You noticed me looking at it, didn't you? I'll go and try it."]],
      [["happy", "Mint green! It matches the bathroom!"], ["beaming", "I'm going to be the best-dressed thing in there. Let me try it on!"]]] },
  blouse:     { name: "Blouse and plaid skirt", cost: 10.95, sew: 4.50, tier: 0, when: "day", sep: true,
    lines: [[["happy", "A blouse and a plaid skirt! I'll look like a college girl."], ["bashful", "I never went to college. I'll just look like it. One minute!"]],
      [["beaming", "Separates! That's what the magazines call them. Separates!", "bounce"], ["happy", "I'll go put them both on. Together. You know what I mean."]]] },
  swing:      { name: "Red polka-dot dress", cost: 14.95, sew: 5.95, tier: 1, when: "evening",
    lines: [[["surprised", "Red! With dots! Oh, darling, this is a going-out dress!", "hop"], ["bashful", "Where are we going? ...It doesn't matter. I'm putting it on."]],
      [["beaming", "Feel how much skirt there is! It must be five yards!"], ["happy", "I have to see what it does when I spin. Wait there!", "bounce"]]] },
  capris:     { name: "Cardigan and capris", cost: 12.95, sew: 5.25, tier: 1, when: "day", sep: true, pants: true,
    lines: [[["surprised", "Pants? For me? Like Audrey Hepburn?"], ["bashful", "What will Mrs. Kowalski say? ...I'm going to try them on anyway."]],
      [["happy", "Capris! I can kneel in the garden and not worry about a thing."], ["beaming", "And a cardigan to match! Give me a minute!"]]] },
  christmas:  { name: "Green velvet dress", cost: 16.95, sew: 7.50, tier: 0, when: "christmas",
    lines: [[["surprised", "Velvet! It's velvet! Feel it, feel it!", "hop"], ["bashful", "I'll look like the top of the tree. Let me go put it on."]],
      [["beaming", "Green velvet with a red sash! It's Christmas in a box!"], ["happy", "I'll be right back. No peeking!"]]] },
  santa:      { name: "Santa dress", cost: 12.95, sew: 5.50, tier: 0, when: "christmas", season: true,
    lines: [[["surprised", "It has a hat! With a pompom! Oh, it's a Santa suit for a lady!", "hop"], ["happy", "Wait there. And when I come back, you'd better have been good."]],
      [["surprised", "Red velvet and white fur! And boots with bows on!"], ["beaming", "I'm going to put it on and check my list. Twice!", "bounce"]]] },
};
const shopInSeason = o => !o.season || (typeof JuneXmas !== "undefined" && JuneXmas.season());          // the Santa dress is only in the store before Christmas
const SHOP_BACK = [
  [["bashful", "Well? Say something. Is it me?", "model"], ["happy", "It has the best pockets. I already put a cookie in one."]],
  [["beaming", "Ta-da! Look what my husband bought me!", "model"]],
  [["happy", "It fits! It fits like you measured me in my sleep."], ["surprised", "...You didn't, did you?"]],
  [["bashful", "I looked in the mirror twice to be sure it was me.", "model"], ["happy", "Thank you, darling. I love it."]],
];
const SHOP_SEW_START = [
  [["surprised", "A pattern! And the cloth for it! You remembered I have the new Singer!", "hop"], ["happy", "I'll cut it out on the dining table tonight. Give me a day and you'll see."]],
  [["happy", "Ooh, let me see the envelope. The lady on the front has no hips at all."], ["wink", "I'll let out the seams. It'll be done by tomorrow."]],
];
const SHOP_SEW_DONE = [
  [["beaming", "I finished it! The new dress! Every stitch!", "hop"], ["happy", "The machine hummed the whole way through. I'll go put it on for you."]],
  [["happy", "Guess what's hanging on the wardrobe door? I sewed the last button this morning."], ["bashful", "The hem is almost straight. Wait there, I'll show you."]],
];
// ---------------------------------------------------------------- for the house
//   view: the room it goes in   act: what it unlocks (ACTIVITIES below)
const SHOP_HOME = {
  mixer: { name: "Electric stand mixer", short: "stand mixer", cost: 42.50, view: "kitchen_stove", act: "mixing", gives: "She bakes real layer cakes",
    fact: "an electric stand mixer on the kitchen counter, enamel white with a glass bowl; you bake layer cakes with it",
    order: [[["surprised", "An electric mixer? With beaters that go round by themselves?", "hop"], ["happy", "My arm has been waiting for this day since the wedding!"]]],
    here: [[["beaming", "It's here! The mixer! It's so shiny I can see my nose in it!", "hop"], ["happy", "I'm going to bake you a cake so tall it needs a hat."]]] },
  singer: { name: "New Singer machine", short: "new Singer sewing machine", cost: 59.50, view: "study", act: "sewing", gives: "She sews new outfits for less",
    fact: "a brand new Singer sewing machine in the sewing room, soft green with its own little lamp; it replaced your old black one, and with a pattern and cloth you can sew yourself a new outfit in a day",
    order: [[["surprised", "A new Singer? A new new one?"], ["bashful", "The old one bites the thread and then looks innocent. Oh, thank you, darling!", "bounce"]]],
    here: [[["beaming", "Come see! It's green! And it has its own little lamp!", "hop"], ["happy", "Bring me a pattern and some cloth, and I can make a whole dress for next to nothing."]]] },
  vanity: { name: "Vanity with mirror", short: "vanity", cost: 60, view: "bedroom_dresser", act: "vanity", gives: "She brushes her hair there",
    fact: "a skirted vanity table with a big round mirror and a little pink stool, beside the bedroom window; your dresser moved under the window to make room, and its little mirror is put away; you sit at the vanity and brush your hair",
    order: [[["surprised", "A vanity? Of my own? With a stool?"], ["bashful", "I've been doing my hair in the toaster. Oh, darling.", "hearts3"]]],
    here: [[["beaming", "It's here! It has a skirt! The table has a skirt!", "hop"], ["bashful", "I sat down and said good morning to myself. I felt like a movie star."]]] },
  hifi: { name: "Hi-fi record player", short: "hi-fi", cost: 89.95, view: "living_radio", act: "records", gives: "Play records and dance",
    fact: "a hi-fi record player in the living room, lid up, on a new record cabinet that took the bookshelf's place (your books are in it too); now you can play your records on it, and you two can dance to them",
    order: [[["surprised", "A hi-fi? You mean I can stop humming?", "hop"], ["beaming", "Oh, I'll dust it every day. Twice!"]]],
    here: [[["beaming", "The hi-fi's here! And they put a dance record in with it!", "hop"], ["bashful", "I waited for you to play it first. ...Alright, I played it once."]]] },
  tv: { name: "Television set", short: "television", cost: 179.50, view: "living_couch", act: "tv", gives: "Watch shows together",
    fact: "a console television under the living-room window, turned toward the couch, with rabbit ears on top; you moved the couch over and swapped the end table for a slim floor lamp to make room; you watch your programs on it (it's 1956: black and white, a handful of channels, and off the air late at night)",
    order: [[["surprised", "A television? In our house? A whole one?", "hop"], ["beaming", "Mrs. Kowalski's is only a seventeen-inch! ...I'm not going to say anything. I might say a little something."]]],
    here: [[["surprised", "It's here! There are people in our living room! Little gray ones!", "hop"], ["happy", "Sit with me tonight? I'll make popcorn and we'll see what's on."]]] },
};
const SHOP_DELIVERY_MIN = 60;            // the truck comes about an hour after you order
const SHOP_SEW_HOURS = 20;               // how long a dress takes her on the new Singer
const SHOP_CAKE_HOURS = 30, SHOP_CAKE_SLICES = 4;
// in one of the new outfits she's dressed for the day: these wait until she has changed into something else
const SHOP_HIDE = new Set(["underneath", "strap", "teasedance", "caress", "rummy", "undress", "pat", "makeout"]);
const SHOP_BODY_HIDE = new Set(["lift_hem", "lift_hem_high"]), SHOP_PANTS_HIDE = new Set(["skirt_swish", "smooth_skirt", "curtsy"]);

for (const [id, o] of Object.entries(SHOP_CLOTHES)) OUTFITS[id] = { name: o.name, night: false, shop: true, sep: !!o.sep, pants: !!o.pants };

// ---------------------------------------------------------------- what's on: fall 1956, her time (Eastern). [from, title]
const TV_PRIME = {
  0: [[H(17), "Meet the Press"], [H(19), "Lassie"], [H(19, 30), "Jack Benny"], [H(20), "Ed Sullivan"], [H(21), "General Electric Theater"], [H(21, 30), "Alfred Hitchcock Presents"]],
  1: [[H(19, 30), "Robin Hood"], [H(20), "Burns and Allen"], [H(20, 30), "Talent Scouts"], [H(21), "I Love Lucy"], [H(21, 30), "December Bride"]],
  2: [[H(19, 30), "the news"], [H(20), "Phil Silvers"], [H(20, 30), "Wyatt Earp"], [H(21, 30), "Red Skelton"]],
  3: [[H(19, 30), "Disneyland"], [H(20, 30), "Father Knows Best"], [H(21), "The Millionaire"], [H(21, 30), "I've Got a Secret"]],
  4: [[H(19, 30), "The Lone Ranger"], [H(20), "You Bet Your Life"], [H(20, 30), "Dragnet"], [H(21, 30), "Playhouse 90"]],
  5: [[H(19, 30), "Rin Tin Tin"], [H(20), "The Life of Riley"], [H(20, 30), "Zane Grey Theater"], [H(21), "a mystery play"]],
  6: [[H(19, 30), "an old western"], [H(20), "Perry Como"], [H(21), "Lawrence Welk"]],
};
const TV_DAY = [[H(10), "a cooking program"], [H(13, 30), "As the World Turns"], [H(14), "a matinee movie"], [H(16), "Queen for a Day"], [H(17), "The Mickey Mouse Club"], [H(18), "the news"]];
function tvShow(dow, min) {
  const best = list => { let t = null; for (const [m, n] of list) if (min >= m) t = n; return t; };
  return (min >= H(17) && best(TV_PRIME[dow] || [])) || best(TV_DAY) || "the test pattern";
}
// which little moving picture the set shows (game.js tvPicture): 0 a host at a desk, 1 a cowboy, 2 a couple in their parlor, 3 a dance band
const tvKind = t => /Earp|Ranger|Rin Tin|Zane|western|Robin/.test(t) ? 1 : /Lucy|Burns|Father|Riley|Bride|World|Lassie|movie|Millionaire|mystery|Playhouse|Dragnet|General/.test(t) ? 2 : /Welk|Como|Sullivan|Talent|Mickey/.test(t) ? 3 : 0;

// ---------------------------------------------------------------- what they unlock
Object.assign(ACTIVITIES, {
  tv:      { view: "living_couch", spot: "sit", doing: "watching television", face: "happy", task: "my program" },
  records: { view: "living_radio", spot: "stand", doing: "playing records on the hi-fi", face: "happy", task: "the records" },
  vanity:  { view: "bedroom_dresser", spot: "vanity", doing: "brushing her hair at her vanity", face: "happy", task: "my hair" },
  mixing:  { view: "kitchen_stove", spot: "mixer", busy: true, doing: "baking a cake with her mixer", face: "happy", task: "my cake" },
});
// added to BRAIN_OPTS / BRAIN_PLACES only once the thing is in the house (game.js shopApply)
const SHOP_BRAIN = {
  tv:      { needs: "tv", win: [[H(13), H(21, 30)]], mins: [30, 75], sat: { bored: -35, lonely: -10, sore: -20 } },
  records: { needs: "hifi", win: [[H(9), H(21)]], mins: [20, 45], sat: { bored: -40, lonely: -10, sore: 4 } },
  vanity:  { needs: "vanity", win: [[H(8), H(11)], [H(16), H(22)]], mins: [10, 25], sat: { bored: -18, sore: -10 } },
  mixing:  { needs: "mixer", win: [[H(9), H(17)]], mins: [40, 80], sat: { bored: -18, hungry: -12, messy: 6, sore: 3 } },
};
const SHOP_PLACES = { "bedroom_dresser.vanity": ["vanity", "sit at your vanity, back turned to him, facing the mirror"], "kitchen_stove.mixer": ["mixer", "stand at the counter by your stand mixer, back turned"] };
// "with me": he starts it from the Interact menu and she stays at it with him. together = the activity
ACTIONS.push(
  { id: "clothesshop", b: "give", label: "Everyday clothes...", tier: 0, love: 0, when: c => c.awake && !c.inBed && Object.keys(SHOP_CLOTHES).some(id => !c.wardrobe.includes(id) && shopInSeason(SHOP_CLOTHES[id])), menu: "clothes" },
  { id: "homeshop", b: "give", label: "For the house...", tier: 0, love: 0, when: c => c.awake && !c.inBed && Object.keys(SHOP_HOME).some(id => !c.homeOwn[id]), menu: "home" },
  { id: "patterns", b: "give", label: "Sewing pattern...", tier: 0, love: 0, when: c => c.awake && !c.inBed && !!c.home.singer && Object.keys(SHOP_CLOTHES).some(id => !c.wardrobe.includes(id) && shopInSeason(SHOP_CLOTHES[id])), menu: "patterns" },
  { id: "watchtv", b: "act", label: "Watch television together", tier: 0, love: 4, together: "tv", when: c => c.awake && !c.inBed && !!c.home.tv && c.room === "living" && c.act !== "tv" && c.min >= H(10), lines: {
    0: [["happy", "Can we? {Show} is on. I'll save you the good cushion."],
        [["bashful", "Oh, yes. I never know whether to talk while it's on."], ["happy", "I'll whisper."]],
        ["happy", "I'll turn the knob. It takes a minute to warm up. So do I."],
        [["happy", "It's {show} tonight."], ["bashful", "I'd rather watch it with you than by myself. I laugh out loud and there's nobody to hear."]]],
    1: [["beaming", "{Show}! Hurry, hurry, sit down!", "hop"],
        [["happy", "Move over, that's my side."], ["bashful", "...You can have some of my side."]],
        ["happy", "I'll jiggle the rabbit ears. You tell me when it stops snowing."],
        [["wink", "Only if you promise not to talk back to the commercials."], ["happy", "Last time you argued with a soap flake."]]],
    2: [[["happy", "{Show}, and you, and the couch."], ["bashful", "I don't even mind which one I'm looking at."]],
        ["bashful", "I might put my head on your shoulder. For the picture. The angle's better."],
        ["happy", "Come sit. I'll pretend I'm not watching you laugh."]],
    3: [[["bashful", "Mmm. You, me, and {show}."], ["happy", "My three favorite things. In that order. No, you first."]],
        ["beaming", "I've been saving your spot all day. I wouldn't even let the mending sit there."]] },
    again: [["happy", "More? We'll get square eyes, darling. Mother says so."], ["wink", "One more program. Then I really do have dishes."]] },
  { id: "playrecord", b: "act", label: "Play a record and dance", tier: 0, love: 5, together: "records", when: c => c.awake && !c.inBed && !!c.home.hifi && c.room === "living" && c.act !== "records", lines: {
    0: [["bashful", "Dance? Here? With the curtains open? ...Alright. I'll pick a slow one."],
        [["happy", "Let me set the needle down. I hold my breath every time."], ["bashful", "I count in my head when I dance. If I go quiet, that's why."]],
        ["happy", "I know just the one. I've been humming it at the stove all week."]],
    1: [["beaming", "Yes! Roll back the rug! ...Well, step around the rug!", "hop"],
        [["happy", "Side one or side two?"], ["wink", "It doesn't matter. I like them both. Come here."]],
        ["happy", "I'll put on the lively one. Mind my toes, darling."]],
    2: [[["bashful", "A slow one, I think. So I can stay close."], ["happy", "You lead. I'll follow you anywhere. Even into the armchair."]],
        ["happy", "Every time that needle comes down I get butterflies. Isn't that silly?"],
        [["beaming", "Dance with me till it runs out!"], ["bashful", "And then turn it over and dance with me some more."]]],
    3: [["bashful", "Put it on low. I want to hear you breathing."],
        [["happy", "Our own little ballroom."], ["bashful", "And I don't have to share you with a soul in it."]]] },
    again: [["happy", "Again? You'll wear a groove in the floor. And the record."], ["beaming", "I was hoping you'd say that. Turn it over!", "hop"]] },
  { id: "vanitysit", b: "act", label: "Sit by her at the vanity", tier: 0, love: 3, together: "vanity", when: c => c.awake && !c.inBed && !!c.home.vanity && c.room === "bedroom" && c.act !== "vanity", lines: {
    0: [["bashful", "You want to watch me brush my hair? It isn't very exciting."],
        [["happy", "A hundred strokes. That's what the magazine says."], ["bashful", "I usually lose count around forty. You could count for me."]]],
    1: [["happy", "Come keep me company. I'll make faces at you in the mirror."],
        [["happy", "Pull up a corner of the bed."], ["wink", "This is where all my secrets are. Mostly bobby pins."]]],
    2: [["bashful", "I like seeing you behind me in the mirror. It looks like a photograph."],
        [["happy", "Talk to me while I brush."], ["bashful", "It's my favorite part of the day. The two of us, and nothing to do."]]],
    3: [[["happy", "Ninety-eight, ninety-nine..."], ["bashful", "You looked at me in the mirror and I forgot the number. I'll have to start over."]]] } },
  { id: "bakecake", b: "act", label: "Ask her to bake a cake", tier: 0, love: 3, together: "mixing", when: c => c.awake && !c.inBed && !!c.home.mixer && !c.cake && c.room === "kitchen" && c.act !== "mixing" && c.min >= H(8) && c.min < H(21), lines: {
    0: [["happy", "With the mixer? Oh, good! Stand back, it's very powerful."],
        [["happy", "Pink frosting or white?"], ["bashful", "I already started thinking about pink."]]],
    1: [["beaming", "One cake, coming up! You may lick one beater. One!", "hop"],
        [["happy", "I turned it up to eight once. There was batter on the clock."], ["wink", "Tonight I'm staying on three."]]],
    2: [["happy", "For you? I'll make it two layers. Three if you stay and talk to me."]] } },
  { id: "cakeslice", b: "act", label: "Have a slice of cake", tier: 0, love: 4, slice: true, when: c => c.awake && !c.inBed && !!c.cake && c.room === "kitchen", lines: {
    0: [[["anxious", "Is it dry? You can tell me if it's dry."], ["happy", "...You're having another bite! It isn't dry!"]],
        ["happy", "I gave you the piece with the most frosting. Don't tell the other pieces."]],
    1: [[["beaming", "Well? Well? The mixer did most of it. I supervised."], ["happy", "You have pink on your chin."]],
        ["wink", "One slice before supper. I'll pretend I didn't see."]],
    2: [["happy", "Share it with me? I want the bite with the cherry."],
        [["bashful", "I like watching you eat something I made."], ["happy", "It's better than any ribbon at the county fair."]]] } },
);
// lines about not having a record player are only for before the hi-fi comes
CONTEXT_RULES.push({ re: /record player|hold it and imagine/i, ok: c => !(c.home && c.home.hifi) },
  { re: /\b(this|my) dress\b/i, ok: c => !(OUTFITS[c.outfit] || {}).sep });
{ const r = ACTIONS.find(a => a.id === "record"); if (r) { r.sits = Object.assign({}, r.sits, { hifi: c => !!(c.home && c.home.hifi) }); r.only = (r.only || []).concat("hifi"); r.situ = Object.assign({}, r.situ, { hifi: [
  [["surprised", "A new record! And something to play it on!", "hop"], ["beaming", "I'm putting it on the hi-fi the second you let go of my hands. Which you don't have to do yet."]],
  [["beaming", "Oh, I love this one! They play it on the radio every morning!", "notes3"], ["happy", "Now I can hear it whenever I like. Thank you, darling."]],
  [["happy", "Another one for the stack! The hi-fi and I are going to be very busy.", "notes3"]]] }); } }
