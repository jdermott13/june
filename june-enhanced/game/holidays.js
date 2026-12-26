// June (Enhanced): holidays and special days (22 Dec). Which day it is, what she says, and the things you can do together.
// Loads after shop.js / dates.js and before game.js (drawing, midnight, the egg hunt and the fireworks are in game.js, "holidays").
// Christmas has its own set (decor.js). Dates are June's; her day turns over at 4 AM, like everything else in the game.
// Sweet and romantic only. No Mother's / Father's Day (person, 22 Dec: no children in this story).
"use strict";
const HOL_DEFAULT = { birthday: [6, 9], anniversary: [11, 10] };          // (person, 22 Dec) both can be changed in Settings
const nthDow = (y, m, dow, n) => { const f = new Date(y, m - 1, 1).getDay(); return 1 + (dow - f + 7) % 7 + (n - 1) * 7; };
const lastDow = (y, m, dow) => { const l = new Date(y, m, 0); return l.getDate() - (l.getDay() - dow + 7) % 7; };
function easterOf(y) {                   // the Gregorian church calendar, the usual way
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return [Math.floor((h + l - 7 * m + 114) / 31), (h + l - 7 * m + 114) % 31 + 1];
}
// when(year, own dates) = [month, day]   art: which decorations   lead: they go up this many days early (the table is laid only on the day)
// fact: what she knows today   soon: how she thinks of it beforehand   hello: the first thing she says that day   memory: what she keeps
const HOLIDAYS = {
  birthday: { name: "June's birthday", when: (y, o) => o.birthday, art: "birthday", dressy: true, big: true,
    soon: "your birthday (you try not to mention it, and then you mention it)",
    fact: "Today is YOUR birthday. There's a HAPPY BIRTHDAY banner over the couch, balloons, and a pink two-layer birthday cake with candles on the dining table. You feel fussed over and a little shy about it.",
    hello: [[["surprised", "You remembered! There's a banner! And balloons!", "hop"], ["bashful", "I told myself I wouldn't expect a thing. I'm so glad I was wrong."]],
            [["beaming", "It's my birthday! I'm not supposed to say it first. But it's my birthday!", "bounce"], ["happy", "There's a cake in the dining room. With candles. I counted them twice."]]],
    eve: [[["bashful", "Do you know what tomorrow is?"], ["happy", "No reason. I'm only asking. ...No reason at all.", "sway"]]],
    gift: [["bashful", "A birthday present! And I'd have been happy with just the cake."], [["beaming", "This is the best birthday I've had since I was six.", "bounce"], ["happy", "I got roller skates when I was six. This is better."]]],
    memory: "It was my birthday, and my husband put up a banner and balloons for me." },
  anniversary: { name: "your wedding anniversary", when: (y, o) => o.anniversary, art: "anniversary", dressy: true, big: true,
    soon: "your wedding anniversary",
    fact: "Today is your and his WEDDING ANNIVERSARY. There are white and pink streamers and paper wedding bells in the living room, candles and a little three-layer wedding cake on the dining table (it leans to one side, just like your real one did).",
    hello: [[["beaming", "Happy anniversary, darling!", "hop hearts3"], ["bashful", "I woke up early just to look at my ring."]],
            [["bashful", "Hello, husband. Do you know what day it is?"], ["happy", "I made the cake lean on purpose this time. For old times' sake.", "hearts3"]]],
    eve: [[["happy", "The day before our wedding I tried on my veil eleven times in Mother's mirror."], ["bashful", "Tomorrow's our day. I'm only reminding you a little."]]],
    gift: [[["surprised", "For our anniversary?", "gasp"], ["bashful", "I already got mine. He's standing right in front of me."]], ["happy", "I'll remember which year this one came from. I remember all of them."]],
    memory: "It was our wedding anniversary. I'd marry him all over again." },
  newyear_eve: { name: "New Year's Eve", when: () => [12, 31], art: "newyear", dressy: true, big: true,
    soon: "New Year's Eve (you mean to stay up until midnight with him)",
    fact: "Today is NEW YEAR'S EVE. There are gold streamers and a HAPPY NEW YEAR banner in the living room, and champagne on ice with two glasses on the dining table. You're staying up until midnight tonight to kiss him when the clock strikes. (The Christmas tree is still up too.)",
    hello: [[["beaming", "It's New Year's Eve! I hung the banner all by myself!", "bounce"], ["happy", "There's champagne on ice in the dining room. Stay up with me till midnight?"]],
            [["happy", "Last day of the year, darling. I've swept it all out the door already."], ["bashful", "You know what happens at midnight, don't you? I've been practicing."]]],
    memory: "It was New Year's Eve and I put up the gold streamers." },
  newyear: { name: "New Year's Day", when: () => [1, 1], art: "newyear", big: true,
    soon: "New Year's Day",
    fact: "Today is NEW YEAR'S DAY, a brand new year. The gold streamers and the HAPPY NEW YEAR banner are still up. You have black-eyed peas soaking for luck.",
    hello: [[["beaming", "Happy New Year, darling!", "hop"], ["happy", "I've already kept my first resolution. It was to say that to you before anybody else."]],
            [["happy", "Happy New Year! Not a single thing has gone wrong in it yet."], ["bashful", "And you're in it. So that's a very good start.", "sway"]]],
    memory: "A new year started, and he was the first one I said it to." },
  valentine: { name: "Valentine's Day", when: () => [2, 14], art: "valentine", dressy: true, big: true,
    soon: "Valentine's Day (you're cutting out paper hearts)",
    fact: "Today is VALENTINE'S DAY. You cut out paper hearts and strung them up in the living room, dining room and bedroom, hung a pink wreath on the front door, and baked a pink cake with a heart on top; it's on the dining table.",
    hello: [[["beaming", "Happy Valentine's Day!", "hop hearts3"], ["bashful", "I cut out every one of those hearts. I got a little carried away. There's one in the bathroom drawer."]],
            [["bashful", "Will you be my valentine?"], ["happy", "I know we're married. A girl still likes to ask.", "sway hearts2"]]],
    eve: [[["happy", "Don't look in the sewing basket today. It's full of red paper."], ["wink", "Tomorrow you'll see why."]]],
    gift: [[["bashful", "For Valentine's Day? You're making my ears hot."], ["happy", "I'm keeping the wrapping, too."]], ["beaming", "I have the nicest valentine on this whole street!", "bounce"]],
    memory: "It was Valentine's Day and I hung paper hearts all over the house for him." },
  patrick: { name: "St. Patrick's Day", when: () => [3, 17], art: "patrick",
    soon: "St. Patrick's Day",
    fact: "Today is ST. PATRICK'S DAY. You strung paper shamrocks across the kitchen and there's corned beef and cabbage for supper.",
    hello: [[["wink", "Happy St. Patrick's Day! You're not wearing green. I'm allowed to pinch you."], ["bashful", "...I'll let you off with a kiss instead."]],
            [["happy", "Corned beef and cabbage tonight! And shamrocks in the kitchen. I only cut one with four leaves by mistake."], ["beaming", "I'm calling it lucky."]]],
    memory: "It was St. Patrick's Day and I cut out paper shamrocks for the kitchen." },
  april: { name: "April Fools' Day", when: () => [4, 1],
    soon: "April Fools' Day",
    fact: "Today is APRIL FOOLS' DAY. You have tried one very small, very kind trick on him (you swapped the sugar and the salt, felt terrible, and swapped them back before he noticed), and you're no good at keeping a straight face.",
    hello: [[["neutral", "Darling, there's an elephant on the lawn."], ["down", "..."], ["beaming", "April Fool! Oh, I almost did it! I almost kept my face still!", "bounce"]],
            [["anxious", "I have to confess something. I put salt in the sugar bowl for a joke."], ["bashful", "Then I felt so bad I put it all back. April Fool, I suppose."]]],
    memory: "It was April Fools' Day. I nearly fooled him." },
  easter: { name: "Easter Sunday", when: y => easterOf(y), art: "easter", lead: 1, big: true,
    soon: "Easter (you're dyeing eggs)",
    fact: "Today is EASTER SUNDAY. There's a basket of dyed eggs on the dining table, tulips in the kitchen, a spring wreath on the front door, and you hid five colored eggs around the house and yard for him to find. There's a prize for finding all five, and you won't say what: the last one has a slip of paper in it, good for one date, your treat.",
    hello: [[["beaming", "Happy Easter, darling! The tulips opened just in time!", "hop"], ["wink", "I hid five eggs, inside and out. There's a prize if you find them all! I'm not giving any hints. ...One's by the fence."]],
            [["happy", "Happy Easter! My fingers are still blue from the dye. And pink. And yellow."], ["bashful", "I hid five eggs around the house. Find all five and there's a prize. I picked it myself."]]],
    memory: "It was Easter. I dyed eggs and hid five of them around the house for him." },
  memorial: { name: "Memorial Day", when: () => [5, 30], art: "flagday",          // (May 30 until 1971)
    soon: "Memorial Day",
    fact: "Today is MEMORIAL DAY. The flag is out on the front porch. You're quieter than usual, thinking of the boys who didn't come home from Korea, and very grateful that he did.",
    hello: [[["neutral", "I put the flag out this morning, before breakfast."], ["down", "I was thinking about your friends. The ones who didn't get to come home."], ["bashful", "Come and hold my hand a minute?"]]],
    memory: "It was Memorial Day. I put the flag out and thought about how he came home to me." },
  july4: { name: "the Fourth of July", when: () => [7, 4], art: "july4", big: true,
    soon: "the Fourth of July (there will be fireworks over the backyard at about nine)",
    fact: "Today is the FOURTH OF JULY. There's red, white and blue bunting on the porch and the backyard fence, the flag is out, and there's a pie on the dining table. The town's fireworks go up tonight at about 8:45 and you can see them from the backyard.",
    hello: [[["beaming", "Happy Fourth of July! The bunting's up and the pie's cooling!", "bounce"], ["happy", "We can see the town's fireworks from our own backyard. A quarter to nine. Don't be late!"]],
            [["happy", "Happy Fourth, darling! I saved you the good lawn chair."], ["wink", "Try not to fall in any creeks this year."]]],
    memory: "It was the Fourth of July and we could see the fireworks from our own backyard." },
  halloween: { name: "Halloween", when: () => [10, 31], art: "halloween", lead: 3, big: true,
    soon: "Halloween (you're carving pumpkins)",
    fact: "Today is HALLOWEEN. Two jack-o'-lanterns you carved sit on the front porch, there are paper bats on the walls, and a bowl of candy on the dining table. Between about seven and eight-thirty you stand on the front porch and give candy to the neighborhood trick-or-treaters. You scare very easily.",
    hello: [[["happy", "Happy Halloween! I carved the pumpkins. The big one's smiling. The little one's doing his best."], ["bashful", "Come out on the porch with me later? I don't like the dark by myself."]],
            [["anxious", "Did you see something move? By the window?"], ["bashful", "...It was one of my own paper bats. Happy Halloween."]]],
    memory: "It was Halloween. I carved two pumpkins and gave out candy on the porch." },
  veterans: { name: "Veterans Day", when: () => [11, 11], art: "flagday",
    soon: "Veterans Day (you're proud of him)",
    fact: "Today is VETERANS DAY. The flag is out on the front porch for him, because he served in Korea. You're so proud of him it makes you a bit teary, and you know he doesn't like a fuss.",
    hello: [[["happy", "The flag's out on the porch. That's for you, soldier."], ["bashful", "I know you don't like a fuss. This is just a very small one.", "hearts2"]]],
    memory: "It was Veterans Day. I put the flag out for my husband." },
  thanksgiving: { name: "Thanksgiving", when: y => [11, nthDow(y, 11, 4, 4)], art: "thanksgiving", lead: 1, big: true,
    soon: "Thanksgiving (you're writing out the menu and worrying about the turkey)",
    fact: "Today is THANKSGIVING. You were up early with the turkey. It's on the dining table with a horn of plenty, and there are pumpkins and an autumn wreath on the front porch. Thanksgiving dinner is at three o'clock.",
    hello: [[["beaming", "Happy Thanksgiving! The turkey came out! It came out golden!", "hop"], ["bashful", "I telephoned Mother four times. Dinner's at three. Wear your good appetite."]],
            [["happy", "Happy Thanksgiving, darling. It's only the two of us and a fourteen-pound turkey."], ["wink", "We'll be having sandwiches until Christmas."]]],
    memory: "It was Thanksgiving, and my turkey came out golden." },
};
CONTEXT_RULES.push(          // what these lines take for granted about the hour
  { re: /on the porch with me later/i, ok: c => c.min < H(19) }, { re: /Dinner's at three/i, ok: c => c.min < H(15) }, { re: /A quarter to nine\. Don't be late/i, ok: c => c.min < H(20, 40) },
  { re: /Corned beef and cabbage tonight/i, ok: c => c.min < H(18) }, { re: /Stay up with me till midnight|You know what happens at midnight/i, ok: c => c.min >= H(4) });
const HOL_ORDER = Object.keys(HOLIDAYS);          // (when two fall on one day, your own days come first)
// is it one of these days?  d = June's date already turned back 4 hours; own = { birthday: [m, d], anniversary: [m, d] }
function holidayOn(d, own) { const m = d.getMonth() + 1, n = d.getDate(), y = d.getFullYear(); return HOL_ORDER.find(id => { const w = HOLIDAYS[id].when(y, own); return w && w[0] === m && w[1] === n; }) || null; }
const holShift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
function holidayArt(d, own) {          // which decorations are up: { art, table: is it the day itself }
  const now = holidayOn(d, own); if (now && HOLIDAYS[now].art) return { art: HOLIDAYS[now].art, table: true, id: now };
  for (let n = 1; n <= 3; n++) { const t = holidayOn(holShift(d, n), own); if (t && HOLIDAYS[t].art && (HOLIDAYS[t].lead || 0) >= n) return { art: HOLIDAYS[t].art, table: false, id: t }; }
  return null;
}
function holidaysAhead(d, own, days = 7) { const out = []; for (let n = 1; n <= days; n++) { const t = holidayOn(holShift(d, n), own); if (t) out.push([n, t]); } return out; }

// ---------------------------------------------------------------- her Halloween costumes (drawn in costumes.js). She sews one every
// October and picks it herself: a different one each year until she has worn all five, then round again.
//   hint: what she lets slip in the week before   hello: showing it off   admire: when he says something nice about it
const HOL_COSTUMES = {
  witch: { name: "Witch costume", short: "a friendly witch: a pointed hat, a dark dress with gold stars, and striped stockings",
    hint: [["wink", "It has a hat. That's all I'm saying."], ["bashful", "...It's a very tall hat. I got stuck in the pantry door."]],
    hello: [[["beaming", "Double, double, toil and... trouble! I looked it up!", "model"], ["bashful", "I'm a good witch. I only do pot roast."]], [["happy", "Boo! No, wait. That's ghosts. What do witches say?"], ["beaming", "Hee hee hee! Oh, that hurt my throat.", "bounce"]]],
    admire: [[["bashful", "You're under my spell, you know."], ["happy", "I didn't do anything. It must have been the pot roast.", "hearts3"]], [["happy", "I sewed on every star. There are sixty-one."], ["wink", "One's crooked. I'm not telling which."]]] },
  cat: { name: "Black cat costume", short: "a black cat: ears, a tail, white paws, and a little bell on a red ribbon",
    hint: [["wink", "I jingle a little when I walk. That's your only clue."], ["happy", "And I'll need somebody to scratch behind my ears."]],
    hello: [[["happy", "Meow."], ["bashful", "...I practiced that all morning and it still came out shy.", "model"]], [["beaming", "Look, I have a tail! It's stuffed with your old socks!", "model"], ["wink", "Clean ones."]]],
    admire: [[["bashful", "Purr."], ["beaming", "I can't believe I did that. Out loud!", "bounce hearts3"]], [["happy", "Don't worry. I'm the lucky kind of black cat."], ["bashful", "I crossed your path once, and look how that turned out.", "hearts3"]]] },
  cowgirl: { name: "Cowgirl costume", short: "a cowgirl: a big brown hat, a vest, a fringed skirt and boots",
    hint: [["happy", "I've been watching how they walk in the westerns."], ["wink", "That's a clue. Forget I said it."]],
    hello: [[["wink", "Howdy, stranger."], ["bashful", "Was that right? You're supposed to tip your hat now.", "model"]], [["beaming", "Yee-haw!", "hop"], ["bashful", "Oh, I hope Mrs. Kowalski didn't hear that."]]],
    admire: [[["happy", "It has fringe! It does its own dancing."], ["wink", "This house is big enough for the both of us, partner.", "hearts3"]], [["bashful", "I don't have a horse. I have a broom and a good imagination."]]] },
  bee: { name: "Bumblebee costume", short: "a bumblebee: yellow and black stripes, little wings, and two bobbing feelers",
    hint: [["happy", "I bought four yards of yellow. I won't say why."], ["beaming", "Bzz. Oh, no! Forget that!", "bounce"]],
    hello: [[["beaming", "Bzzz! I'm a bee!", "bounce"], ["bashful", "The wings don't work. I did try. Only off the bottom step."]], [["happy", "Guess what I am. You get one guess."], ["beaming", "Yes! I'm a bee! How did you know?", "hop"]]],
    admire: [[["bashful", "I made it so you could call me honey."], ["happy", "You already do. But now it's official.", "hearts3"]], [["happy", "The feelers bob when I nod. Watch!"], ["beaming", "See? I've been agreeing with everybody all day.", "nod"]]] },
  princess: { name: "Princess costume", short: "a storybook princess: a sky blue gown with gold trim and a gold paper crown",
    hint: [["bashful", "I've been gluing glass jewels to cardboard for three days."], ["happy", "There's one stuck in the butter. If you find it, it's mine."]],
    hello: [[["happy", "You may kiss my hand."], ["bashful", "...Oh, you really did! I didn't think you would.", "model hearts2"]], [["bashful", "It's only a cardboard crown."], ["beaming", "But I've been waving at the furniture all afternoon!", "model"]]],
    admire: [[["bashful", "I used to play princess on the back porch when I was seven."], ["happy", "The prince was a broom. You're a great improvement.", "hearts3"]], [["happy", "I hereby make you a knight. Kneel down."], ["wink", "All right, all right. Sir Husband, take out the trash.", "hearts2"]]] },
};
for (const [id, o] of Object.entries(HOL_COSTUMES)) OUTFITS[id] = { name: o.name, night: false, shop: true, costume: true };          // (shop: dressed up, so the private scenes and skirt lifts wait, as in any everyday outfit he bought)
// ---------------------------------------------------------------- her outfit for each of the other special days (23 Dec; drawn in holiday_outfits.js).
// She wears it on that day only, from the time she's dressed (from: later than that).   short: for her chat   admire: when he says something nice about it
const HOL_OUTFITS = {
  hol_nye: { day: "newyear_eve", from: H(16), name: "Gold sequin party dress", short: "a gold sequin party dress with long black gloves, and a gold feather in your headband",
    admire: [[["bashful", "I feel like somebody in a magazine."], ["happy", "I've lost four sequins since supper. If you find one, make a wish.", "model"]], [["happy", "The feather tickles the door frames."], ["bashful", "I'm not used to being the tallest one in the room.", "hearts3"]]] },
  hol_newyear: { day: "newyear", name: "Snowflake sweater and skirt", short: "a snowflake sweater you knitted, a blue skirt with snowflakes round the hem, and fluffy white earmuffs",
    admire: [[["happy", "I knitted it all through December. You thought it was a blanket."], ["wink", "I let you think so."]], [["happy", "The earmuffs are for the parade on the radio. In case it's cold there."], ["bashful", "...I can't hear you very well, darling. Say it again?", "giggle hearts2"]]] },
  hol_valentine: { day: "valentine", name: "Valentine heart dress", short: "a pink and red dress with hearts all over the skirt, and a red heart in your hair",
    admire: [[["bashful", "I sewed on every heart by hand."], ["happy", "I thought of something nice about you for each one. I ran out of hearts first.", "hearts4"]], [["happy", "Too many hearts?"], ["bashful", "I did ask myself. Then I added another row.", "model hearts2"]]] },
  hol_patrick: { day: "patrick", name: "Shamrock plaid jumper", short: "a green plaid jumper with a gold shamrock on the front, green knee socks and a tam to match",
    admire: [[["beaming", "Nobody can pinch me today! I'm green from top to toe!", "bounce"], ["wink", "You, on the other hand..."]], [["happy", "It's a tam. You wear it a little crooked. That's how you know it's on right."]]] },
  hol_april: { day: "april", name: "All-mixed-up dress", short: "a dress that's yellow dots on one half and blue stripes on the other, with odd stockings, odd shoes, and a daisy on a spring on your head",
    admire: [[["neutral", "What do you mean? I always dress like this."], ["beaming", "April Fool! Oh, my cheeks hurt from not smiling!", "bounce"]], [["happy", "It's two dresses. I couldn't decide, so I didn't."], ["happy", "Watch the daisy. It says yes to everything.", "nod"]]] },
  hol_easter: { day: "easter", name: "Easter tulip dress and bonnet", short: "a lilac dress with tulips round the hem, white gloves, and a straw Easter bonnet with flowers on it",
    admire: [[["happy", "I trimmed the bonnet myself. A bee followed me all the way up the walk."], ["bashful", "I took it as a compliment."]], [["beaming", "A new bonnet for Easter! It isn't spring until I've got one on.", "model"]]] },
  hol_memorial: { day: "memorial", name: "White dress with a poppy", short: "a plain white dress with a navy sash and a red paper poppy pinned over your heart",
    admire: [[["neutral", "The poppy's from the ladies outside the post office. I put a whole dollar in the can."], ["bashful", "It didn't seem like enough."]], [["bashful", "I wanted to look nice for them today. And for you."]]] },
  hol_birthday: { day: "birthday", name: "Birthday cake dress", short: "a pink and white dress with tiers and sprinkles like a birthday cake, and a striped paper party hat",
    admire: [[["beaming", "I'm a cake! It has icing! And sprinkles!", "hop"], ["bashful", "I'm a grown woman, I know. But only since this morning."]], [["happy", "I get to wear the hat all day. That's the rule."], ["wink", "I made the rule.", "giggle"]]] },
  hol_july4: { day: "july4", name: "Stars and stripes dress", short: "a dress with white stars on a blue top and a red and white striped skirt, and a red polka-dot scarf in your hair",
    admire: [[["happy", "Mrs. Kowalski tried to salute me."], ["beaming", "I saluted back!", "bounce"]], [["happy", "It twirls like a pinwheel."], ["bashful", "I may have checked that. Several times.", "model"]]] },
  hol_anniversary: { day: "anniversary", name: "Her wedding dress, made over", short: "your real wedding dress, which you took up to a shorter length so you could wear it again, with a pink sash, flowers and your short veil",
    admire: [[["bashful", "It seemed a shame to wear it once and put it in a box."], ["happy", "So I took up the hem. Now I get to marry you every November.", "hearts4"]], [["bashful", "You had the same look on your face the first time you saw it."], ["happy", "I remember. I nearly ran down the aisle.", "hearts4"]]] },
  hol_veterans: { day: "veterans", name: "Olive suit with a ribbon pin", short: "a neat olive green suit with brass buttons and a red, white and blue ribbon pin, and a little hat to match",
    admire: [[["happy", "I picked the green to match your old uniform."], ["bashful", "I wanted people to know whose side I'm on."]], [["happy", "Do I look very smart? I feel as if I ought to stand up straighter."], ["bashful", "You always do. I noticed that about you first.", "hearts3"]]] },
  hol_thanksgiving: { day: "thanksgiving", name: "Cranberry dress and pumpkin apron", short: "a cranberry red dress with autumn leaves round the hem, a white apron with a pumpkin sewn on it, and a red-gold leaf in your hair",
    admire: [[["happy", "It's the color of cranberry sauce. That's not fashion. That's planning ahead."], ["wink", "Try and find the spot. You can't."]], [["happy", "I sewed the pumpkin on the apron last night, while the pies were in."], ["bashful", "He's a bit lopsided. So was I, by then."]]] },
};
for (const [id, o] of Object.entries(HOL_OUTFITS)) OUTFITS[id] = { name: o.name, night: false, shop: true, holiday: o.day };          // (shop: dressed for the day, like the outfits he buys her)
const holOutfit = day => Object.keys(HOL_OUTFITS).find(id => HOL_OUTFITS[id].day === day) || null;
const HOL_COSTUME_FROM = H(15);          // she puts it on at three
function holCostume(y, seed) {          // her pick for the year: the five in an order of her own
  const L = Object.keys(HOL_COSTUMES); let h = (Number(seed) || 7) >>> 0;
  for (let i = L.length - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [L[i], L[j]] = [L[j], L[i]]; }
  return L[y % L.length];
}

// ---------------------------------------------------------------- the parts of a day that belong to the holiday
// [day, from, to, activity] in June's minutes; the night of New Year's Eve runs on past midnight
const HOL_TIMES = [["newyear_eve", H(21), H(24, 45), "nyeve"], ["july4", H(20, 40), H(21, 45), "fireworks"], ["halloween", H(19), H(20, 30), "treats"], ["thanksgiving", H(15), H(16, 30), "feast"]];
Object.assign(ACTIVITIES, {
  nyeve:     { view: "living_couch", spot: "sit", doing: "staying up for midnight on New Year's Eve", face: "happy", task: "waiting for midnight" },
  fireworks: { view: "backyard", spot: "stand", doing: "watching the Fourth of July fireworks in the backyard", face: "happy", task: "the fireworks" },
  treats:    { view: "porch", spot: "stand", doing: "giving out Halloween candy on the front porch", face: "happy", task: "the trick-or-treaters" },
  feast:     { view: "dining", spot: "sit", doing: "at the Thanksgiving table", face: "happy", task: "Thanksgiving dinner" },
});
ANCHORS.push("nyeve", "fireworks", "treats", "feast");
GREET.nyeve = [[["happy", "There you are! I've been watching the clock."], ["bashful", "I yawned once. Don't tell the new year."]], ["beaming", "Come sit with me! It's not even midnight and I'm all fizzy.", "bounce"]];
GREET.fireworks = [[["surprised", "Oh! Did you see that one?", "gasp"], ["happy", "Stand here by me. You can see right over the trees."]], ["beaming", "You're just in time! They're starting!", "hop"]];
GREET.treats = [[["happy", "We've had two pirates and a very small ghost."], ["bashful", "The ghost said thank you, ma'am. Ma'am!"]], [["bashful", "Oh, good, it's you. I was being brave out here."], ["happy", "Stay a while? The big pumpkin isn't much company."]]];
GREET.feast = [[["beaming", "Sit, sit! It's hot! It's all hot at the same time!"], ["bashful", "That's never happened before."]], ["happy", "Happy Thanksgiving, darling. You're having seconds. I've decided."]];

// ---------------------------------------------------------------- midnight on New Year's Eve
const HOL_NUMBERS = [null, "One!", "Two!", "Three!", "Four!", "Five!", "Six!", "Seven!", "Eight!", "Nine!", "Ten!"];
const HOL_COUNT = [["beaming", "Here it comes! Count with me!", "bounce"]];
const HOL_MIDNIGHT = [
  [["beaming", "Happy New Year!", "hop"], ["kiss", "...", "kiss hearts6"], ["bashful", "I made my wish while I was kissing you. It was a very short wish. I've already got most of it."]],
  [["beaming", "Happy New Year, darling!", "hop"], ["kiss", "...", "kiss hearts6"], ["happy", "That's the first thing I've done all year, and I did it very well."]],
];
const HOL_MISSED = [[["sleepy", "You missed it! I counted down all by myself."], ["happy", "Never mind. Happy New Year, darling. You owe me one kiss, with interest.", "hearts3"]]];
const HOL_EGGS = [["happy", "(A pink egg, tucked by the fence.)"], ["happy", "(A yellow one, beside the flower pot.)"], ["happy", "(Mint green, way under the couch.)"], ["happy", "(A lilac one, by the icebox.)"], ["happy", "(A blue one, on top of the wardrobe. That was sneaky.)"]];
const HOL_EGGS_DONE = [
  [["surprised", "All five? You found all five!", "hop"], ["happy", "Shake the last one. Go on. It rattles."], [null, "(There's a slip of paper inside. In June's best handwriting: \"Good for one date. My treat.\")", "", ""], ["bashful", "I've been saving the change from the groceries. Anywhere you like, darling.", "hug hearts4"], ["kiss", "...", "kiss hearts4"]],
  [["beaming", "You did it! Every last one!", "bounce"], ["wink", "Now open that one. I didn't only put chocolate in it."], [null, "(A folded note: \"Good for one date. My treat. Love, the Easter Bunny.\")", "", ""], ["bashful", "The Easter Bunny has very nice handwriting, don't you think?", "hug hearts4"], ["kiss", "...", "kiss hearts4"]],
];

// ---------------------------------------------------------------- her keepsakes: one from each big day, in the little case in the sewing room
// by: the thing you do together that earns it (easter: the fifth egg; newyear: the midnight kiss too)   what: for the notices and her chat
// says: what she says as she puts it by   look: when you look through them together.  Christmas's is given by holKeep("christmas").
const HOL_KEEPS = {
  newyear: { by: ["hol_toast"], day: "New Year's", what: "the champagne cork from New Year's",
    says: [[["happy", "Give me the cork, darling. I'm keeping it."]], [["bashful", "Don't throw out the cork. That one's going in my case."]]],
    look: [[["happy", "The champagne cork! It hit the ceiling and we both ducked.", "giggle"]], [["bashful", "That's the cork from New Year's. I can still hear it pop."]]] },
  valentine: { by: ["hol_valentine"], day: "Valentine's Day", what: "the valentine you gave her",
    says: [[["bashful", "This isn't going in a drawer. It's going where I can see it."]], [["happy", "I'm keeping this one out. I want to look at it while I sew."]]],
    look: [[["bashful", "My valentine. I read the back of it whenever the thread breaks."]], [["happy", "You signed it with your whole name. As if I'd wonder who it was from.", "giggle"]]] },
  easter: { by: [], day: "Easter", what: "a painted Easter egg in its cup",
    says: [], look: [[["happy", "The last egg. You looked so proud when it rattled."]], [["bashful", "I painted that stripe three times. My hand kept shaking."]]] },
  birthday: { by: ["hol_candles"], day: "her birthday", what: "a candle from her birthday cake",
    says: [[["bashful", "I'm saving one of the candles. The one that went out last."]], [["happy", "One candle's coming with me. It has a wish in it."]]],
    look: [[["bashful", "That's my birthday candle. No, I still can't tell you what I wished."]], [["happy", "A candle from my cake. There's a little frosting on it yet.", "giggle"]]] },
  july4: { by: ["hol_july"], day: "the Fourth of July", what: "a little flag from the Fourth of July",
    says: [[["happy", "I'm keeping my little flag. It'll stand up nicely in a spool of thread."]]],
    look: [[["happy", "My flag from the Fourth. I waved it so hard I bent the stick."]], [["bashful", "When I look at that one I remember your hand more than the fireworks."]]] },
  halloween: { by: ["hol_candy"], day: "Halloween", what: "a tiny felt jack-o'-lantern",
    says: [[["happy", "I made a tiny pumpkin out of leftover felt. He's going in my case."]]],
    look: [[["happy", "My felt pumpkin! His smile's crooked. So was the real one's.", "giggle"]], [["wink", "He guards the others. He's very fierce for his size."]]] },
  anniversary: { by: ["hol_dance", "hol_cut"], day: "your anniversary", what: "the bride and groom from your anniversary cake",
    says: [[["bashful", "I'm saving the little bride and groom off the cake. They've earned a rest."]]],
    look: [[["bashful", "That's us. You're the one standing up straight."]], [["happy", "The bride and groom off our cake. I turned them so they stand closer.", "hearts3"]]] },
  thanksgiving: { by: ["hol_carve"], day: "Thanksgiving", what: "the Thanksgiving wishbone with a ribbon on it",
    says: [[["bashful", "Let's not break the wishbone. I'd rather keep it. I've got what I'd wish for."]]],
    look: [[["happy", "The wishbone. We never did break it."]], [["bashful", "I tied the ribbon on so nobody would mistake it for soup."]]] },
  christmas: { by: [], day: "Christmas", what: "a red glass ball from the Christmas tree",
    says: [[["bashful", "I'm keeping one of the red balls off the tree. For my case."]]], look: [[["happy", "One ball off our tree. The tree never missed it."]], [["bashful", "When I hold that one up I can see the whole room in it. And you, upside down."]]] },
};
const HOL_KEEP_ALL = [["surprised", "Darling, look. There isn't an empty place left.", "gasp"], ["bashful", "That's a whole year of us in one little case."], ["happy", "I suppose you'll have to build me another one.", "hug hearts4"]];

// ---------------------------------------------------------------- things to do together. c.hol = today's holiday
const HOLI = (id, f) => c => c.awake && !c.inBed && [].concat(id).includes(c.hol) && (!f || f(c));
const atTable = c => c.room === "dining";
ACTIONS.push(
  { id: "hol_toast", b: "act", label: "Toast the New Year", tier: 0, love: 4, when: HOLI(["newyear_eve", "newyear"], atTable), lines: {
    0: [[["happy", "What should we drink to?"], ["bashful", "I'll go first. To you coming home at half past five. Every single day."]],
        [["surprised", "The bubbles go right up my nose!", "gasp"], ["beaming", "I love them. To us, darling!", "bounce"]],
        [["happy", "To a good year, and a better one after it."], ["bashful", "And to whoever invented champagne. And to you. Mostly you.", "hearts2"]]] } },
  { id: "hol_resolve", b: "talk", label: "New Year's resolutions", tier: 0, love: 3, when: HOLI(["newyear_eve", "newyear"]), lines: {
    0: [[["happy", "I made a list. Number one: stop apologizing to the furniture when I bump into it."], ["bashful", "I already broke it once. The end table was very nice about it."]],
        [["happy", "This year I'm going to learn to make a souffle that stays up."], ["wink", "What's yours? You can't say 'eat June's souffles.' That's too easy."]],
        [["neutral", "I resolve to worry less."], ["anxious", "Do you think that's a good one? I was up half the night wondering."], ["beaming", "Oh! I heard it as I said it!", "bounce"]],
        [["bashful", "Mine's a secret."], ["bashful", "...It's to tell you I love you before you say it first. So. I love you.", "hearts3"]]] } },
  { id: "hol_valentine", b: "give", label: "A valentine card", cost: 0.25, gift: true, tier: 0, love: 5, when: HOLI("valentine", c => !(c.today || {}).gift_hol_valentine), lines: {
    0: [[["surprised", "A valentine! With real lace on it!", "gasp"], ["bashful", "'Roses are red, violets are blue...' You wrote the rest yourself. I can tell. It doesn't rhyme.", "hearts4"], ["happy", "It's perfect."]],
        [["bashful", "Nobody ever gave me one in school. I used to say I didn't mind."], ["happy", "I minded. I don't anymore.", "hearts4"]]] } },
  { id: "hol_cake", b: "act", label: "Share the valentine cake", tier: 0, love: 4, when: HOLI("valentine", atTable), lines: {
    0: [[["happy", "You get the piece with the heart on it."], ["bashful", "...Half of the heart. All right, all of it. It was always yours anyway.", "hearts3"]],
        [["happy", "It's pink all the way through. I was very generous with the coloring."], ["wink", "If your tongue's pink at the office tomorrow, tell them it's love."]]] } },
  { id: "hol_bemine", b: "talk", label: "Ask her to be your valentine", tier: 0, love: 4, when: HOLI("valentine"), lines: {
    0: [[["bashful", "Me? I'll have to check my calendar."], ["beaming", "I checked. I'm free forever.", "hop hearts4"]],
        [["bashful", "Yes. Oh, that was too quick. Ask me again and I'll pretend to think about it."]],
        [["happy", "Only if you'll be mine."], ["bashful", "I have it in writing, you know. It's in the family Bible.", "hearts3"]]] } },
  { id: "hol_bday", b: "talk", label: "Wish her a happy birthday", tier: 0, love: 5, when: HOLI("birthday"), lines: {
    0: [[["beaming", "Thank you! Say it again? It's only once a year.", "bounce hearts3"]],
        [["bashful", "I feel exactly the same as yesterday, only with a balloon."], ["happy", "Thank you, darling. For all of it.", "hearts3"]],
        [["happy", "Mother telephoned at seven this morning and sang the whole song."], ["bashful", "She sang it better. I liked yours more."]]] } },
  { id: "hol_candles", b: "act", label: "Light her birthday candles", tier: 0, love: 6, when: HOLI("birthday", c => atTable(c) && c.sitting && !(c.today || {}).hol_candles), logs: "hol_candles", lines: {
    0: [[["surprised", "Oh, look at them all lit up!", "candleson"], ["bashful", "Wait, wait. I have to think of a good one."], ["down", "...", ""], ["kiss", "(She takes a big breath, and blows.)", "candlesoff", ""], ["beaming", "All of them! In one go!", "sparkle hearts3"], ["bashful", "I can't tell you what I wished. But you're in it."]]] } },
  { id: "hol_anniv", b: "talk", label: "Say happy anniversary", tier: 0, love: 5, when: HOLI("anniversary"), lines: {
    0: [[["bashful", "Happy anniversary. I'd do it all again. Even the hiccups during the vows.", "hearts4"]],
        [["happy", "Do you know what I remember best? You couldn't get the ring on my finger. Your hands were shaking."], ["bashful", "I thought, oh, good. It's not only me.", "hearts3"]],
        [["happy", "Daddy told me, 'He'll do.' That's the nicest thing Daddy says about anybody."], ["bashful", "You do very well.", "hearts3"]]] } },
  { id: "hol_dance", b: "act", label: "Dance your wedding dance again", tier: 0, love: 6, when: HOLI("anniversary", c => c.room === "living" && !c.sitting), lines: {
    0: [[["bashful", "Our wedding dance? Here, under the paper bells?"], ["happy", "(You count out loud, just like you did then.)", "dance", ""], ["bashful", "One two three, one two three. I hope you never learn to do it quietly.", "hearts4"]],
        [["beaming", "I still know every step!", "dance"], ["happy", "You stepped on my hem at the turn. ...There! You did it again! Oh, it's just the same.", "hearts4"]]] } },
  { id: "hol_cut", b: "act", label: "Cut the cake together", tier: 0, love: 4, when: HOLI("anniversary", atTable), lines: {
    0: [[["happy", "Your hand over mine, like in the photograph."], ["wink", "And no frosting on my nose this time."], ["surprised", "...Oh! You did it again!", "gasp"], ["beaming", "I knew it. I knew it, and I still leaned in.", "hearts3"]]] } },
  { id: "hol_shamrock", b: "touch", label: "Claim your lucky kiss", tier: 0, love: 3, when: HOLI("patrick"), fx: "kiss hearts3", lines: {
    0: [[["kiss", "...", "kiss"], ["happy", "There. Now you've got the luck of the Irish and a bit of lipstick."]],
        [["bashful", "Is that a real custom?"], ["wink", "I don't mind if you made it up."]]] } },
  { id: "hol_prank", b: "act", label: "Play a little trick on her", tier: 0, love: 3, when: HOLI("april"), lines: {
    0: [[["surprised", "There's a spider? Where? WHERE?", "jump"], ["pouty", "...April Fool. Very funny.", "pout"], ["happy", "Oh, all right. It was a little funny."]],
        [["surprised", "The boss is coming to dinner? Tonight?!", "gasp"], ["anxious", "I've only got two chops! I'll have to... wait."], ["pouty", "You're smiling. You're a terrible man.", "pout"], ["beaming", "I nearly fainted! Ha!", "bounce"]]] } },
  { id: "hol_eastertalk", b: "talk", label: "Admire her Easter eggs", tier: 0, love: 3, when: HOLI("easter"), lines: {
    0: [[["happy", "The blue one's my favorite. I left it in the cup while I answered the telephone, and it came out like the sky."]],
        [["bashful", "I wrote your name on one in wax. You can only read it if you hold it to the window."], ["happy", "I won't say which. You'll have to look at all of them."]]] } },
  { id: "hol_remember", b: "talk", label: "Remember the ones who served", tier: 0, love: 3, when: HOLI(["memorial", "veterans"]), lines: {
    0: [[["neutral", "I read your letters again this morning. The ones from Korea."], ["bashful", "You always said the food was fine. You never once said you were scared."], ["down", "I knew, though. I'm so glad you're home."]],
        [["neutral", "I used to set the clock by the mailman."], ["bashful", "Then one day it wasn't a letter. It was you, at the gate. I dropped a whole pie."]]] } },
  { id: "hol_july", b: "touch", label: "Hold her hand under the fireworks", tier: 0, love: 5, when: HOLI("july4", c => c.room === "backyard" && c.min >= H(20, 40) && c.min < H(21, 45)), lines: {
    0: [[["surprised", "Oh! That one was gold!", "gasp"], ["bashful", "It looked like it was falling right on us.", "hearts2"]],
        [["bashful", "The loud ones make me jump. That's why I'm squeezing."], ["happy", "...That one wasn't loud. I just like squeezing.", "hearts3"]],
        [["happy", "When I was little I thought the stars were the ones that got stuck."], ["bashful", "Don't laugh. It made sense at the time.", "hearts2"]]] } },
  { id: "hol_picnic", b: "talk", label: "Talk about the old Fourth of July picnics", tier: 0, love: 3, when: HOLI("july4"), lines: {
    0: [[["happy", "You and Bobby Fuller, three legs and no sense at all."], ["beaming", "And then the creek! I laughed so hard I had to sit down.", "bounce"]],
        [["happy", "Daddy always burned the first batch of hot dogs. On purpose, I think. He likes them that way."]]] } },
  { id: "hol_candy", b: "act", label: "Give out candy together", tier: 0, love: 4, when: HOLI("halloween", c => c.room === "porch" && c.min >= H(17) && c.min < H(20, 30)), lines: {
    0: [[[null, "(Somebody small shouts \"Trick or treat!\" from the bottom of the steps.)", "", ""], ["surprised", "Oh my goodness, a real live cowboy!", "gasp"], ["happy", "One for you, and one for your horse. Mind the steps!", "hop"]],
        [[null, "(\"Trick or treat!\" Two ghosts, one of them tripping on his sheet.)", "", ""], ["happy", "Ghosts! How frightening. Would the ghosts like a caramel?"], ["bashful", "The little one said 'boo' and then 'sorry.' I nearly gave him the bowl."]],
        [[null, "(\"Trick or treat!\" A robot, made mostly of soup cans.)", "", ""], ["happy", "Did you come all the way from Mars? You must be starving."], ["wink", "He clanked all the way down the path. I want one."]]] } },
  ...Object.entries(HOL_COSTUMES).flatMap(([id, o]) => [
    { id: "hol_hint_" + id, b: "talk", label: "Ask what she'll be for Halloween", tier: 0, love: 3, when: c => c.awake && !c.inBed && c.holSoon && c.costume === id && !(OUTFITS[c.worn] || {}).costume, lines: { 0: [o.hint] } },
    { id: "hol_admire_" + id, b: "talk", label: "Admire her costume", tier: 0, love: 4, when: c => c.awake && c.worn === id, lines: { 0: o.admire } }]),
  ...Object.entries(HOL_OUTFITS).map(([id, o]) => ({ id: "hol_admire_" + id, b: "talk", label: "Admire her outfit", tier: 0, love: 4, when: c => c.awake && c.worn === id, lines: { 0: o.admire } })),
  { id: "hol_boo", b: "act", label: "Say boo", tier: 0, love: 3, when: HOLI("halloween"), lines: {
    0: [[["surprised", "EEK!", "jump bang"], ["pouty", "That's not fair! I had my back to the pumpkins!", "pout"], ["bashful", "...Hold me till my heart slows down?", "hug hearts2"]],
        [["surprised", "Oh! You! Oh!", "jump bang"], ["beaming", "I knew it was you. I did. I screamed to be polite.", "bounce"]]] } },
  { id: "hol_thanks", b: "talk", label: "Say what you're thankful for", tier: 0, love: 5, when: HOLI("thanksgiving"), lines: {
    0: [[["happy", "I'm thankful for this house, and the good knife, and Mother's telephone number."], ["bashful", "And you. I was saving you for last, because you're the biggest.", "hearts4"]],
        [["bashful", "Me? You're thankful for me?"], ["down", "I was going to say the turkey. Now I'm going to cry in the gravy."], ["happy", "I'm thankful for you too, darling.", "hearts4"]]] } },
  { id: "hol_carve", b: "act", label: "Carve the turkey", tier: 0, love: 4, when: HOLI("thanksgiving", atTable), lines: {
    0: [[["happy", "You look so distinguished with that knife."], ["surprised", "...Other way round, darling. That's his front.", "gasp"], ["beaming", "I saved the wishbone! You take that side.", "bounce"]],
        [["beaming", "Look, it's juicy! It's juicy all the way in!", "bounce"], ["bashful", "I basted it every twenty minutes. I set the alarm clock and everything."]]] } },
  { id: "hol_keeps", b: "act", label: "Look at her keepsakes together", tier: 0, love: 3, when: c => c.awake && !c.inBed && c.room === "study" && c.keeps > 0, lines: { 0: [[["happy", "Do you want to see them? I dust them on Tuesdays."]]] } },
);

// dev panel, "Pretend it's...": the same list as Christmas (decor.js)
if (typeof JuneDecor !== "undefined") JuneDecor.days.push(["New Year's Eve, 6 PM", 12, 31, 18], ["New Year's Eve, near midnight", 12, 31, 23], ["Valentine's Day", 2, 14, 18], ["St. Patrick's Day", 3, 17, 17], ["April Fools' Day", 4, 1, 17], ["Fourth of July, fireworks", 7, 4, 20], ["Halloween", 10, 31, 18]);
