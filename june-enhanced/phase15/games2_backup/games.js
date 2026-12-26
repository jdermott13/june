// June (Enhanced): checkers, rummy and Go Fish at the dining table (24 Dec). Plain family games, nothing at stake.
// This file has the rules, how June plays and everything she says over the board. It never asks Claude for anything:
// game.js ("games at the dining table") draws it, runs the turns and lets Claude word only her hello and the result.
// Loads after data.js, before game.js. The game in play is plain data, so it is saved with everything else (S.tg).
"use strict";
const TABLE_GAMES = {
  checkers: { name: "checkers", label: "Play checkers", thing: "the checkerboard",
    how: ["(Checkers: you have the red pieces and move first. Tap a piece, then the square to move it to.)",
      "(Pieces go one square forward, corner to corner. Jump over June's pieces to take them. If you can jump, you must.)",
      "(Reach June's side and your piece becomes a king, and kings go backward too. Take all her pieces, or leave her no move, and you win.)"] },
  cards: { name: "rummy", label: "Play rummy", thing: "the cards",
    how: ["(Rummy: draw a card from the deck or the face-up pile, then tap a card twice to throw it away.)",
      "(Go out when all 7 cards make sets, like three Kings, or runs, like 4-5-6 of hearts. Cards with a green dot already fit together.)"] },
  fish: { name: "Go Fish", label: "Play Go Fish", thing: "the cards",
    how: ["(Go Fish: tap one of your cards to ask June for more of the same. If she has any, you get them and go again.)",
      "(If she hasn't, she says \"Go fish!\" and you draw a card. Four of a kind make a book, and the most books wins.)"] },
};

const JuneGames = (() => {
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// how well she plays: 0 (only just learned) .. 4. It follows him: up one when he wins, down one when she does
const SKILL = { start: 1, max: 4 };

// ---------------------------------------------------------------- checkers (American rules)
// board: 64 numbers, row 0 is June's side. 1 his man, 2 his king, -1 her man, -2 her king. side: 1 him, -1 her
// a move: { from, path: [squares it lands on], caps: [squares it takes] }
const row = q => q >> 3, col = q => q & 7, dark = q => (row(q) + col(q)) % 2 === 1;
function newBoard() { return Array.from({ length: 64 }, (_, q) => !dark(q) ? 0 : row(q) < 3 ? -1 : row(q) > 4 ? 1 : 0); }
const DIRS = p => Math.abs(p) === 2 ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : p > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
const at = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1;
function jumpsFrom(b, q) {
  const p = b[q], out = [];
  const go = (at0, path, caps) => {          // a piece can't be taken twice; the square it started from is empty meanwhile
    let more = false;
    for (const [dr, dc] of DIRS(p)) {
      const m = at(row(at0) + dr, col(at0) + dc), t = at(row(at0) + 2 * dr, col(at0) + 2 * dc);
      if (t < 0 || caps.includes(m) || Math.sign(b[m]) !== -Math.sign(p) || (b[t] && t !== q)) continue;
      more = true;
      const crowned = Math.abs(p) === 1 && row(t) === (p > 0 ? 0 : 7);          // reaching the far side ends the turn
      if (crowned) out.push({ from: q, path: path.concat(t), caps: caps.concat(m) }); else go(t, path.concat(t), caps.concat(m));
    }
    if (!more && path.length) out.push({ from: q, path, caps });
  };
  go(q, [], []); return out;
}
function moves(b, side) {
  const J = [], M = [];
  for (let q = 0; q < 64; q++) {
    if (Math.sign(b[q]) !== side) continue;
    J.push(...jumpsFrom(b, q));
    if (!J.length) for (const [dr, dc] of DIRS(b[q])) { const t = at(row(q) + dr, col(q) + dc); if (t >= 0 && !b[t]) M.push({ from: q, path: [t], caps: [] }); }
  }
  return J.length ? J : M;
}
function play(b, m) {
  const n = b.slice(), to = m.path[m.path.length - 1]; let p = n[m.from]; n[m.from] = 0; for (const c of m.caps) n[c] = 0;
  if (Math.abs(p) === 1 && row(to) === (p > 0 ? 0 : 7)) p *= 2;
  n[to] = p; return n;
}
function score(b) {          // how good it looks for June
  let s = 0, mine = 0, his = 0;
  for (let q = 0; q < 64; q++) {
    const p = b[q]; if (!p) continue; const k = Math.abs(p) === 2, r = row(q), c = col(q), g = p < 0 ? 1 : -1; if (p < 0) mine++; else his++;
    let v = k ? 160 : 100 + (p < 0 ? r : 7 - r) * 3; if (!k && r === (p < 0 ? 0 : 7)) v += 9; if (c > 1 && c < 6 && r > 1 && r < 6) v += 4;
    s += g * v;
  }
  return s + (mine - his) * 120 / Math.max(2, mine + his);          // ahead: fewer pieces are better
}
let stopAt = 0, looked = 0;
function search(b, side, d, lo, hi) {
  if ((++looked & 255) === 0 && Date.now() > stopAt) throw "time";
  const L = moves(b, side); if (!L.length) return -10000 - d;
  if (d <= 0 && !L[0].caps.length) return -side * score(b);
  for (const m of L) { const v = -search(play(b, m), -side, d - 1, -hi, -lo); if (v > lo) lo = v; if (lo >= hi) break; }
  return lo;
}
const DEPTH = [0, 1, 3, 4, 7], SLIP = [0.45, 0.22, 0.1, 0.05, 0], THINK_MS = 120;          // how far she looks ahead; how often she just plays something; never longer than this (a phone mustn't stutter)
function herMove(b, skill) {
  const L = shuffle(moves(b, -1)); if (L.length < 2) return L[0] || null;
  if (Math.random() < SLIP[skill]) return L[0];
  stopAt = Date.now() + THINK_MS; let pick = L[0];
  try { for (let d = Math.min(1, DEPTH[skill]); d <= DEPTH[skill]; d++) {          // one step further each time, for as long as there is time
    let best = null, bv = -Infinity;
    for (const m of L) { const v = -search(play(b, m), 1, d, -Infinity, -bv); if (v > bv) { bv = v; best = m; } }
    pick = best; L.sort((x, y) => (y === pick) - (x === pick));
  } } catch (e) { if (e !== "time") throw e; }
  return pick;
}
const count = (b, side) => b.filter(p => Math.sign(p) === side).length;
// after a move: null (goes on), "you", "june" or "draw". side = whose turn it is now. seen: positions so far
function boardOver(b, side, quiet, seen) {
  if (!moves(b, side).length) return side > 0 ? "june" : "you";
  return quiet >= 80 || (seen && seen.filter(k => k === keyOf(b, side)).length >= 3) ? "draw" : null;
}
const keyOf = (b, side) => (side > 0 ? "h" : "j") + b.map(p => "KP.pk"[p + 2]).join("");

// ---------------------------------------------------------------- Go Fish
// cards are 0-51 as in rummy: rank = id % 13. F = { deck, you, her, yb, hb (books: ranks), knows: ranks he has asked for }
const rk = c => c % 13;
const RANK_ONE = ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "jack", "queen", "king"];
const RANK_ANY = ["aces", "twos", "threes", "fours", "fives", "sixes", "sevens", "eights", "nines", "tens", "jacks", "queens", "kings"];
function newFish() {
  const F = { deck: shuffle([...Array(52).keys()]), you: [], her: [], yb: [], hb: [], knows: [] };
  F.you = F.deck.splice(0, 7); F.her = F.deck.splice(0, 7); books(F, "you"); books(F, "her"); refill(F, "you"); refill(F, "her"); return F;
}
const holds = (h, r) => h.filter(c => rk(c) === r);
function books(F, who) {          // lays down any four of a kind; returns their ranks
  const got = []; for (let r = 0; r < 13; r++) if (holds(F[who], r).length === 4) { F[who] = F[who].filter(c => rk(c) !== r); (who === "you" ? F.yb : F.hb).push(r); F.knows = F.knows.filter(x => x !== r); got.push(r); }
  return got;
}
function refill(F, who) { if (!F[who].length && F.deck.length) { F[who] = F.deck.splice(0, Math.min(5, F.deck.length)); return true; } return false; }
function ask(F, who, r) {          // who asks for rank r: { n: cards handed over, books }
  const other = who === "you" ? "her" : "you", got = holds(F[other], r);
  F[other] = F[other].filter(c => rk(c) !== r); F[who].push(...got);
  if (who === "you") { F.knows = F.knows.filter(x => x !== r); F.knows.push(r); } else F.knows = F.knows.filter(x => x !== r);          // she remembers what he's after; what he handed over is gone
  return { n: got.length, books: got.length ? books(F, who) : [] };
}
function draw(F, who) { if (!F.deck.length) return null; const c = F.deck.pop(); F[who].push(c); return { c, books: books(F, who) }; }
const RECALL = [0.15, 0.4, 0.6, 0.8, 0.95];          // how often she remembers what he asked for
function herAsk(F, skill) {
  const R = [...new Set(F.her.map(rk))]; if (!R.length) return null;
  const known = R.filter(r => F.knows.includes(r)); if (known.length && Math.random() < RECALL[skill]) return rnd(known);
  if (skill >= 2) { const m = Math.max(...R.map(r => holds(F.her, r).length)); if (Math.random() < 0.6) return rnd(R.filter(r => holds(F.her, r).length === m)); }
  return rnd(R);
}
const fishOver = F => F.yb.length + F.hb.length === 13;

// ---------------------------------------------------------------- what she says over the game
// Bubbles by her head: at most two rows of 25 letters each (tools/games_test.js checks). [face, words]; a list = one after another.
// {rank} "seven", {ranks} "sevens", {n} "two", {a} "a" / "an". Nothing here says what the weather, the day or the hour is.
const SAY = {
  checkers: {
    think: [["neutral", "Hmm..."], ["neutral", "Let me see..."], ["neutral", "Don't rush me."], ["neutral", "If I go there, then you..."], ["anxious", "Oh, that's a tricky one."], ["neutral", "Mm-hm. Mm-hm."],
      ["bashful", "You're watching me think."], ["neutral", "Where did I want to go?"], ["happy", "Oh! I see something."], ["anxious", "No... no, not that one."], ["neutral", "One moment, darling."], ["neutral", "Now, what are you up to?"]],
    move: [["happy", "There."], ["happy", "Your turn, darling."], ["neutral", "I think that's safe."], ["happy", "That one goes... here."], ["bashful", "Was that silly? I'll know in a minute."], ["happy", "One step at a time."], ["wink", "I have a plan, you know."],
      ["neutral", "There you go."], ["bashful", "Don't look so pleased."], ["happy", "Alright. Your move."]],
    jump: [["happy", "Hop! I'll have that one."], ["beaming", "Over you go!"], ["bashful", "I'm sorry, darling. I had to."], ["happy", "Thank you very much!"], ["wink", "You left that one for me."], ["beaming", "Got one!"], ["surprised", "Oh! I can jump that!"], ["happy", "Come to June, little fellow."]],
    jumps: [["beaming", "Hop, hop! Did you see that?"], ["surprised", "Two! I got two at once!"], ["beaming", "Oh, I've never done that before!"], ["wink", "Hop... and hop. My, my."]],
    youjump: [["pouty", "Oh, phooey."], ["surprised", "I didn't even see that!"], ["pouty", "That was my favorite one."], ["anxious", "Oh dear. There he goes."], ["pouty", "Hey! I was using that."], ["surprised", "Oh, you sneak!"], ["pouty", "Drat."], ["happy", "Alright, that was a good one."]],
    youjumps: [["surprised", "All of those? In one go?"], ["pouty", "Well, now you're showing off."], ["surprised", "Oh! That's highway robbery!"], ["anxious", "My poor little checkers."]],
    king: [["beaming", "King me! I've always wanted to say that."], ["beaming", "A crown! King me, please!"], ["happy", "That's a king. Or a queen. I'd like a queen."], ["wink", "King me, darling. Nicely."]],
    youking: [["pouty", "Your Majesty. Hmph."], ["anxious", "Oh no, he can go backward now."], ["happy", "There's your crown, sir."], ["surprised", "Already? I should have watched that corner."]],
    wait: [["happy", "Take your time. I'm comfortable."], ["bashful", "You make a very serious face, you know."], ["wink", "It's your turn, darling. Still."], ["happy", "Any year now."], ["neutral", "I'm not saying a word."], ["happy", "Shall I put my feet up?"]],
    must: [["wink", "You have to jump, darling. House rules."], ["happy", "Ah-ah. If you can jump, you must."], ["bashful", "You have to take it. I'm sorry. It's the rule."]],
    ahead: [["bashful", "I think I'm winning. Am I winning?"], ["wink", "You're looking a little thin on your side."], ["happy", "I should warn you, I feel lucky."], ["happy", "Count my pieces. Go on. I'll wait."]],
    behind: [["anxious", "I'm running out of checkers."], ["pouty", "It's getting very empty over here."], ["anxious", "Leave me one or two, won't you?"], ["pouty", "I had such a nice row a minute ago."]],
  },
  cards: {
    think: [["neutral", "Hmm..."], ["neutral", "Let me see..."], ["neutral", "Ooh..."], ["bashful", "Don't peek!"], ["neutral", "Mm-hm."], ["neutral", "Now, do I want that?"], ["neutral", "Hearts, clubs, hearts..."], ["bashful", "I'm not telling you what I need."]],
    take: [["happy", "I'll take that!"], ["beaming", "Ooh, thank you!"], ["happy", "Just what I needed."], ["wink", "You shouldn't have, darling."], ["happy", "Mine!"], ["happy", "Oh, I can use that one."]],
    draw: [["neutral", "From the deck, then."], ["anxious", "Come on, come on..."], ["pouty", "Nothing good."], ["pouty", "Fiddlesticks."], ["neutral", "Well, that's no help."], ["neutral", "Hm. Maybe."], ["pouty", "Not another one of those."]],
    turn: [["happy", "Your turn, darling."], ["happy", "Go on."], ["neutral", "There. You can have that."], ["wink", "Your move, mister."], ["neutral", "I won't miss that one."]],
    close: [["bashful", "I only need one more."], ["wink", "I'm very close, you know."], ["happy", "Oh, my hand is so pretty."], ["bashful", "Don't look at my face. It gives me away."]],
    wait: [["happy", "Take your time. I'm comfortable."], ["wink", "Are you stuck, darling?"], ["neutral", "I'm not peeking. I'm just looking."], ["bashful", "You bite your lip when your hand is bad."], ["happy", "It's still your turn."]],
    deal: [["happy", "I'll deal. No, you deal. No, I will."], ["happy", "Cut the cards, please."], ["wink", "No looking till they're all out."], ["happy", "Seven for you, seven for me."]],
  },
  fish: {
    ask: [["happy", "Do you have any {ranks}?"], ["neutral", "Got any {ranks}, darling?"], ["wink", "I'd like your {ranks}, please."], ["happy", "Any {ranks}?"], ["bashful", "Would you happen to have {a} {rank}?"], ["neutral", "Hmm... {ranks}?"]],
    askknown: [["wink", "You asked for {ranks}. Hand them over."], ["wink", "I remember somebody wanting {ranks}."], ["happy", "I'll take those {ranks}, please."]],
    got: [["beaming", "Oh, goody! Thank you!"], ["happy", "I knew it! I go again."], ["beaming", "Come to mama!"], ["happy", "You're a gentleman."], ["bashful", "Sorry, darling. Not very sorry."]],
    fished: [["pouty", "Fishing I go."], ["pouty", "Phooey."], ["neutral", "Worth a try."], ["pouty", "Are you sure? ...Alright."], ["neutral", "Well, somebody has them."]],
    lucky: [["surprised", "I fished {a} {rank}! I go again!"], ["beaming", "{A} {rank}! Right off the top!"], ["beaming", "Would you believe it? {A} {rank}!"]],
    give: [["pouty", "Drat. Here, take {them}."], ["pouty", "How did you know?"], ["pouty", "Oh, alright. {N} for you."], ["surprised", "Were you peeking?"], ["pouty", "I was saving {those}!"], ["bashful", "Here. I never liked {them} anyway."]],
    gofish: [["beaming", "Go fish!"], ["happy", "Nope! Go fish!"], ["wink", "Not a one. Go fish, darling."], ["beaming", "Ha! Go fish!"], ["happy", "Go fish. I love saying that."], ["bashful", "I'm all out. Go fish!"], ["happy", "No {ranks} here. Go fish!"]],
    youlucky: [["surprised", "You got {a} {rank}? Of all the luck!"], ["pouty", "You fished it up? Hmph."], ["happy", "Well, aren't you lucky. Go again."]],
    book: [["beaming", "That's all four {ranks}! A book for me!"], ["beaming", "A book! Look at them, all together."], ["happy", "Four {ranks}. How tidy."]],
    youbook: [["happy", "All the {ranks}. Very nice."], ["pouty", "I wanted the {ranks}."], ["happy", "That's a book for you, darling."]],
    wait: [["happy", "Ask me for something."], ["bashful", "I've got such a good hand. Go on, ask."], ["wink", "I'm not giving hints."], ["happy", "It's your turn to ask, darling."]],
  },
  // a little talk while you play: any game. Her own small news and chatter, never about things he did
  chat: [
    [["happy", "Daddy taught me this at the kitchen table."], ["happy", "He never let me win. Not once."]],
    [["neutral", "My sisters cheated at everything."], ["bashful", "...So did I. I was the littlest."]],
    [["happy", "Mrs. Kowalski plays bridge on Thursdays."], ["wink", "I think it's mostly the cake."]],
    [["happy", "I like it when it's just us and the table."]],
    [["bashful", "Your hands look nice when you play."], ["bashful", "What? They do."]],
    [["happy", "We ought to do this more."]],
    [["neutral", "Is that the icebox humming, or me?"]],
    [["happy", "Mother says games show who a man really is."], ["wink", "So far, so good."]],
    [["neutral", "I should have made popcorn."]],
    [["bashful", "I'm being mysterious. Is it working?"]],
    [["happy", "At the typing pool we played on our lunch hour."], ["happy", "Dolores lost her whole sandwich once."]],
    [["wink", "You're awfully quiet. Are you scheming?"]],
    [["happy", "This table's never had so much fun."]],
    [["bashful", "I like watching you think."], ["bashful", "You get a little line. Right there."]],
    [["neutral", "My grandmother played for buttons."], ["happy", "She had a jar this big when she died."]],
    [["happy", "Don't you dare go easy on me."], ["bashful", "...Maybe a little easy."]],
    [["neutral", "I had a song in my head all day."], ["pouty", "Now I can't think of it."]],
    [["happy", "Isn't this better than the television?"]],
    [["bashful", "I hum when I'm nervous. Was I humming?"]],
    [["happy", "Someday we'll be old and still doing this."], ["bashful", "I'd like that very much."]],
    [["neutral", "I dropped a stitch this week. A whole row!"], ["pouty", "The sleeve's a bit shorter now."]],
    [["wink", "If I win, I'm telling everybody."]],
    [["happy", "Mrs. Kowalski's cat sat on our step again."], ["happy", "He thinks he lives here."]],
    [["neutral", "I read you should always smile at an opponent."], ["beaming", "Like this. Is it frightening?"]],
  ],
};
// the end of a game, in the big box. first: the first time ever; close: it was a near thing. {n} pieces etc. are not used here
const END = {
  you: { any: [
      [["pouty", "Oh, you won! And I was so sure of myself."], ["happy", "Well played, darling."]],
      [["surprised", "That's it? That's the game?"], ["pouty", "Hmph. I want it known that I was being nice."]],
      [["happy", "You win, fair and square."], ["wink", "Enjoy it. I'm learning all your tricks."]],
      [["pouty", "Beaten at my own table."], ["bashful", "By a very handsome man, though. That helps."]],
      [["happy", "Congratulations, champion."], ["happy", "I'd curtsy, but I'm sitting down."]],
      [["anxious", "Oh no. No, wait. ...Oh, you've got me."], ["happy", "Alright. That was clever."]]],
    streak: [
      [["pouty", "Again? You win again?"], ["wink", "I'm going to practice while you're out, you'll see."]],
      [["surprised", "How do you keep doing that?"], ["pouty", "I'm starting to take it personally."]]] },
  june: { any: [
      [["beaming", "I won! I won, I won!"], ["bashful", "...Sorry. That wasn't very ladylike."]],
      [["surprised", "Did I just win?"], ["beaming", "I did! Oh, look at that!"]],
      [["beaming", "And that's the game!"], ["wink", "Don't pout, darling. That's my job."]],
      [["happy", "I win! You didn't let me, did you?"], ["pouty", "You'd better not have let me."]],
      [["beaming", "Ha! Beaten by your own wife."], ["bashful", "I won't tell the fellows at your office."]],
      [["happy", "There! Who's just a pretty face now?"], ["bashful", "You never said I was. I know. I'm gloating."]]],
    streak: [
      [["beaming", "Again! That's me again!"], ["wink", "Maybe I should give you a head start."]],
      [["bashful", "I keep winning. Are you alright?"], ["happy", "I'll still love you if you never win. I promise."]]] },
  draw: { any: [
      [["neutral", "We'll be going round in circles all night."], ["happy", "Call it a tie? We both win."]],
      [["happy", "Nobody can catch anybody."], ["bashful", "I like a tie. Nobody has to be a good sport."]]] },
};
const STOP = [
  [["happy", "That was fun. Let me just put this away."]],
  [["happy", "Alright, darling. Thank you for playing with me."]],
  [["bashful", "You're only stopping because I was about to win."], ["happy", "I'm teasing. That was lovely."]],
  [["happy", "We'll have a rematch sometime. I'll hold you to it."]],
];
const LEAVE = ["(You leave {thing} on the table, just as it is. You can go on with the game whenever you like.)"];
const RESUME = [["happy", "Where were we? ...Oh yes. I was winning."], ["happy", "There. I didn't touch a thing, I promise."], ["wink", "Back for more? Sit down, darling."], ["happy", "Oh good. I've been planning my next move."]];
const AGAIN = [["happy", "Another one? Oh, yes!"], ["beaming", "Again! Set it up!"], ["wink", "You're on."], ["happy", "I was hoping you'd say that."]];

const a = s => /^[ae]/.test(s) ? "an" : "a", NUM = ["no", "one", "two", "three", "four"];
function fill(t, o) {
  if (!o) return t; const w = o.rank === undefined ? "" : RANK_ONE[o.rank], n = NUM[o.n || 0] || "";
  return t.replace(/\{(\w+)\}/g, (_, k) => ({ rank: w, ranks: RANK_ANY[o.rank], a: a(w), A: a(w) === "an" ? "An" : "A", n, N: n && n[0].toUpperCase() + n.slice(1), them: o.n === 1 ? "it" : "them", those: o.n === 1 ? "that" : "those", thing: o.thing })[k] ?? "");
}
return { SKILL, row, col, dark, newBoard, moves, play, herMove, count, boardOver, keyOf, score, newFish, holds, books, refill, ask, draw, herAsk, fishOver, RANK_ONE, RANK_ANY, SAY, END, STOP, LEAVE, RESUME, AGAIN, fill };
})();

// ---------------------------------------------------------------- the menu: Interact > Play a game... (sub: only in that list; typed chat can start them too)
const GAME_OK = c => c.awake && !c.inBed;
ACTIVITIES.tablegame = { view: "dining", spot: "sit", doing: "playing a game with you at the dining table", face: "happy", task: "our game" };
ACTIONS.push({ id: "games", b: "act", label: "Play a game...", tier: 0, love: 0, menu: "games", when: GAME_OK });
const GAME_YES = {
  checkers: { lines: { 0: [
      [["happy", "Checkers? Oh, I'd love to!", "hop"], ["happy", "I'll set up the board. You can be red."]],
      [["happy", "I haven't played checkers in ages."], ["wink", "That's what people say before they win, isn't it?"]],
      [["beaming", "Yes! Let me find the board.", "bounce"], ["neutral", "It's under the tablecloths. It's always under the tablecloths."]],
      [["happy", "You and me and a checkerboard."], ["bashful", "That sounds just right."]],
      ["wink", "Checkers? You're a brave man, darling."],
      [["happy", "Ooh, a game! Sit down, sit down."], ["neutral", "I'm black. Black's more dramatic."]]] },
    first: [["surprised", "Checkers? With me?", "bang"], ["happy", "Daddy and I used to play every Sunday after supper."], ["wink", "I should warn you. He called me the Hopper."]] },
  cards: { lines: { 0: [
      [["happy", "A nice game of rummy? Yes, please!", "hop"], ["happy", "I'll get the cards."]],
      [["happy", "I played rummy with my sisters every Sunday."], ["wink", "I know all the dirty looks."]],
      [["beaming", "Cards! Ooh, let me shuffle.", "bounce"], ["bashful", "...I'm not very good at shuffling."]],
      ["happy", "Rummy it is. Seven cards, and no peeking."],
      [["neutral", "Just plain rummy?"], ["happy", "Good. I play better when I can concentrate."]],
      [["happy", "Come and sit at the table with me."], ["wink", "And keep your cards up. I look."]]] },
    first: [["happy", "Rummy! Oh, that's my game.", "hop"], ["happy", "My sisters and I wore the spots right off the cards."], ["neutral", "I think I still have that deck somewhere."]] },
  fish: { lines: { 0: [
      [["surprised", "Go Fish? Like when we were little?"], ["beaming", "Oh, yes! Yes, let's!", "bounce"]],
      [["happy", "I get to say \"Go fish!\""], ["beaming", "That's the whole reason I play.", "hop"]],
      [["wink", "I have to tell you, I've an excellent memory."], ["happy", "Come and sit down."]],
      [["happy", "Go Fish! I'll deal."], ["bashful", "Don't tell anybody we're grown-ups."]],
      ["happy", "Oh, let's! It's the friendliest game there is."],
      [["bashful", "It's a children's game, you know."], ["beaming", "I love it. Get the cards!", "bounce"]]] },
    first: [["surprised", "Go Fish?", "bang"], ["beaming", "I haven't played that since I had braids!"], ["happy", "Quick, sit down, before one of us acts our age."]] },
};
for (const [k, y] of Object.entries(GAME_YES)) ACTIONS.push({ id: "game_" + k, b: "act", label: TABLE_GAMES[k].label, tier: 0, love: 3, game: k, sub: true, logs: "game_" + k, lines: y.lines, first: y.first, when: GAME_OK });
Object.assign(TODAY_LINES, {
  game_checkers: { 0: [["happy", "I keep thinking about our checkers game."], ["wink", "I've worked out what I should have done at checkers."]] },
  game_cards: { 0: [["happy", "That was a nice game of cards earlier."], ["neutral", "I found a playing card under the table. The four of clubs."]] },
  game_fish: { 0: [["happy", "I nearly said \"Go fish\" to the milkman."], ["bashful", "I'm still smiling about Go Fish."]] },
});
Object.assign(DAY_RECAP, {
  game_checkers: [["happy", "We played checkers! That was the best part of my day."]],
  game_cards: [["happy", "We sat down and played cards, you and I. I loved that."]],
  game_fish: [["beaming", "I played Go Fish with a grown man. It was wonderful."]],
});
if (typeof module !== "undefined") module.exports = { JuneGames, TABLE_GAMES, GAME_YES };
