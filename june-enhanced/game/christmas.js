// June (Enhanced): Christmas at home (22 Dec). The tree they trim together, presents, stockings, her Christmas words.
// The decorations are up 1 December to 1 January (her days); trimming, presents and Christmas talk end with 25 December.
// S.xmas = { y, trim: 0 bare | 1 lights | 2 ornaments | 3 done, top: "star"|"angel", gift: what he bought her, hers/his: 1 = opened,
//            sw: { on, until } he switched the tree, hello: { eve, day, bare } said already }   S.xmasKeep = [presents she has kept]
// The game's hooks are in decor.js; the sequences (trimming, opening) run in tick().
"use strict";
const XMAS_TOP_BY = 12;          // if they haven't trimmed it by noon on Christmas Eve she does it by herself
const XMAS_GIFTS = {
  snow_globe: { name: "A snow globe", short: "snow globe", cost: 1.95, love: 9, fact: "a glass snow globe with a little fir tree in it, his Christmas present to you; it stands on the console radio",
    lines: [[["surprised", "Oh! It's snowing in there! It's snowing on a tiny tree!", "hop"], ["bashful", "It's our winter. You put it in a ball so I could keep it."]],
      [["surprised", "A snow globe! I had my nose pressed on the shop window for one of these when I was six!"], ["happy", "I'm going to shake it every single morning.", "hearts3"]]] },
  photo_frame: { name: "Our wedding picture", short: "wedding picture", cost: 4.95, love: 12, fact: "your wedding photograph in a gold frame, his Christmas present to you; it stands on the console radio",
    lines: [[["surprised", "It's us. Oh, darling. It's us on the steps."], ["bashful", "Look at my face. I'd known for a whole hour I was your wife and I still couldn't believe it.", "hearts4"]],
      [["surprised", "Our wedding picture! In a gold frame!", "hop"], ["bashful", "You look so handsome. And I look like I'm about to cry. ...I'm about to cry now too.", "hearts4"]]] },
  music_box: { name: "A music box", short: "music box", cost: 7.95, love: 14, fact: "a little china music box with roses on it and a dancer inside, his Christmas present to you; it stands on the console radio",
    lines: [[["surprised", "A music box! With a dancer! Look, she's going round!", "hop"], ["bashful", "Nobody ever gave me anything so pretty. I don't know what to do with my hands."]],
      [["surprised", "Shh, listen. ...Oh, it plays!"], ["bashful", "She's dancing all by herself in there. I'll keep the lid open so she has company.", "hearts4"]]] },
};
const XMAS_LINES = {
  bare: [[["beaming", "Look what the Boy Scouts carried in! Our tree! Our very first one!", "hop"], ["happy", "I got the ornaments out, but I didn't touch a thing. I wanted to trim it with you."]],
    [["happy", "Smell that? The whole room smells like the woods."], ["bashful", "It looks a little bare. I'm waiting for you to help me trim it."]]],
  start: [[["beaming", "Yes! I've been good all day waiting for this. Lights first!", "bounce"], ["happy", "You hold the string. I'll do the high ones."]],
    [["happy", "Finally! The box has been winking at me since breakfast."], ["beaming", "Lights, then ornaments, then the top. That's the law."]]],
  lights: [[["surprised", "They work! Every one of them!", "sparkle"], ["happy", "Now the ornaments. Hand me the red one, darling."]],
    [["beaming", "Ooh, look at it glow!", "sparkle"], ["happy", "Now pass me the glass ones. Careful, they were Mother's."]]],
  ask: [["happy", "There. One thing missing. What goes on top, the star or the angel? You pick."], ["bashful", "I can't decide about the top. Star, or angel? I'll like whichever you like."]],
  own: [["happy", "Well, I'll pick, then. The star! So Santa can find us."]],
  star: [[["beaming", "The star! Now it's really Christmas.", "sparkle"], ["bashful", "Stand here with me a minute. I want to remember this one.", "hearts3"]],
    [["happy", "Is it straight? ...It's never straight. It's perfect.", "sparkle"], ["bashful", "Our first tree. We'll tell people about it when we're old.", "hearts3"]]],
  angel: [[["beaming", "The angel! She looks like she's just about to sing.", "sparkle"], ["bashful", "Stand here with me a minute. I want to remember this one.", "hearts3"]],
    [["happy", "There. Now she can keep an eye on us.", "sparkle"], ["bashful", "Our first tree. We'll tell people about it when we're old.", "hearts3"]]],
  alone: [[["bashful", "I finished the tree. I couldn't leave it standing there bare on Christmas Eve."], ["happy", "I hung your favorite one right in front, where you'll see it."]]],
  bought: [[["surprised", "What have you got behind your back?"], ["happy", "Is that wrapping paper? I'm not looking! I'm not looking. ...I looked a little."]],
    [["surprised", "There's a tag on that with my name!"], ["bashful", "I'll be good. I won't shake it. Much."]]],
  shake: [[["happy", "It doesn't rattle... It's a little bit heavy..."], ["wink", "It's a pony."]], [["happy", "Shh, I'm listening to it."], ["bashful", "It won't tell me anything. You trained it."]],
    [["happy", "Is it bigger than a teacup? Don't tell me! ...Is it?"]]],
  open: [[["beaming", "Presents! Oh, let me get yours first. Sit still. No, stand still. Just be still!", "bounce"]],
    [["happy", "Now? Can we? I thought you'd never ask."], ["bashful", "You first. I've been holding my breath about yours since Thanksgiving."]]],
  give: [[["bashful", "Merry Christmas, darling. I made it myself, so be kind."]], [["bashful", "Here. It's not from a store. You'll see."]]],
  his: [[["neutral", "(You untie the gold ribbon. It's a scarf, soft gray wool, hand-knitted, a little longer at one end.)", "", ""], ["bashful", "I knitted it while you were at work. Every time I heard the door I sat on it."], ["happy", "There. Now you'll be warm all the way to the city, and it'll be me.", "hearts3"]]],
  hers: [[["surprised", "Is this one mine? It has my name on it!"]], [["bashful", "Oh, you didn't have to. ...I'm so glad you did."]]],
  thanks: [[["bashful", "Thank you, darling. It's the best Christmas I've ever had."], ["happy", "I'm going to put it where I'll see it every day."]],
    [["bashful", "Come here. No, wait, my hands are full. ...Consider yourself kissed."], ["happy", "I know just the place for it."]]],
  none: [[["happy", "And don't you dare say you're sorry there isn't one for me."], ["bashful", "I have a tree and a husband. I got everything on my list."]]],
  eve: [[["beaming", "It's Christmas Eve! I've said it to the milkman twice!", "hop"], ["bashful", "Come and look at the snow with me. Then come and look at the tree. Then the snow again."]],
    [["happy", "Merry Christmas Eve, darling. Do you smell the gingerbread?"], ["bashful", "I keep walking past the tree by accident. On purpose."]]],
  day: [[["beaming", "Merry Christmas! Merry Christmas, merry Christmas!", "hop"], ["bashful", "Our first one in our own house. I woke up and just listened to it being Christmas.", "hearts3"]],
    [["beaming", "Merry Christmas, darling!", "bounce"], ["happy", "He came! ...Santa, I mean. I left him two cookies and there's one gone. Was that you?"]]],
  on: [["happy", "Ooh, there they go. Hello, tree.", "sparkle"], ["bashful", "Leave them on a while. Everything looks kinder with the lights on."], ["beaming", "The blue one by the window is my favorite. Don't tell the others."]],
  off: [["neutral", "Good night, tree."], ["happy", "There. Let it have a little rest."]],
};
const XMAS_BULBS = [["#ff7078", "#a82c38", "#f0525a"], ["#ffdc70", "#b8862c", "#f8c84c"], ["#80ccf8", "#2c78a8", "#58b4e8"], ["#90e498", "#36884a", "#66c878"], ["#ffb868", "#b0641c", "#f79a48"]];

const JuneXmas = (() => {
  const V = "living_couch", G = JuneDecor.G;          // G = the game
  let seq = null, busyAt = 0;          // { ph, at, step }: what they're in the middle of
  const day = () => { const d = JuneDecor.date(); return (d.getMonth() + 1) * 100 + d.getDate(); };
  const season = () => day() >= 1201 && day() <= 1225, up = () => { const s = JuneDecor.now(); return !!s && s.id === "christmas"; };
  function xm() {          // this Christmas (1 January still belongs to the last one)
    const d = JuneDecor.date(), y = d.getFullYear() - (d.getMonth() === 0 ? 1 : 0);
    if (!G.S.xmas || G.S.xmas.y !== y) G.S.xmas = { y, trim: 0, top: null, gift: null, hers: 0, his: 0, sw: null, hello: {} };
    return G.S.xmas;
  }
  const P = () => { const A = JuneDecor.art(); return A && A.parts[JuneDecor.layoutOf(V)]; };
  const late = () => day() > 1224 || day() < 200 || (day() === 1224 && JuneDecor.date().getHours() + 4 >= XMAS_TOP_BY);
  const openTime = () => day() === 1225 || (day() > 1225 || day() < 200) || (day() === 1224 && JuneDecor.date().getHours() + 4 >= 17);
  // the tree's lights: from late afternoon to bedtime, all of Christmas Eve and Christmas Day, or as he switched them
  function lit(now) {
    const X = xm(); if (X.trim < 1) return false;
    if (X.sw && now < X.sw.until) return X.sw.on;
    const { min } = G.juneInfo(now), a = G.scheduleFor(G.juneInfo(now).dow).find(r => min >= r[0] && min < r[1]);
    if (a && (a[2] === "asleep" || a[2] === "bedtime") && !(seq && seq.ph)) return false;
    return min >= H(16) || min < H(3) || day() === 1224 || day() === 1225 || !!seq;
  }
  const keep = () => (G.S.xmasKeep || []).slice(-1)[0] || null;
  const busy = () => !!(G.dlg.cur || G.dlg.queue.length || G.menu || G.fade || G.chatBusy || G.chatOn);
  const lines = (k, id) => G.sayAll(G.steps(G.pickFrom("xmas_" + (id || k), XMAS_LINES[k])));
  const sfx = (n, v = .3) => { if (window.JuneAudio && JuneAudio.sfx) JuneAudio.sfx(n, v); };
  function sparks(now, r, n) { for (let i = 0; i < n; i++) G.parts.push({ kind: "spark", t0: now + i * 70, life: 800, x: r[5] + Math.random() * r[3], y: r[6] + Math.random() * r[4], vx: 0, vy: .004 }); }

  // ---- her things: the two presents under the tree, and what he gave her
  function boot() {
    const box = { hands: "both", view: V, art: /^$/, x: 134, wait: 90000 };
    G.THINGS.xmas_his = Object.assign({}, box, { prop: "gift_green", use: "hand_over", gone: true, name: "present you wrapped for him", seen: "present she wrapped for you", brief: "your present", has: () => false, says: "" });
    G.THINGS.xmas_hers = Object.assign({}, box, { prop: "gift_red", use: "shake_present", name: "present with your name on it", seen: "present with her name on it", brief: "her present", own: true, has: () => up() && xm().trim === 3 && !!xm().gift && !xm().hers,
      says: "goes to the Christmas tree, picks up the present with your name on it and gives it a curious little shake (you don't know what's inside; it stays wrapped until you open presents together)" });
    for (const [id, g] of Object.entries(XMAS_GIFTS)) G.THINGS["xmas_" + id] = { prop: id, hands: "both", view: "living_radio", x: 136, use: "hold_item_both", art: /^$/, name: g.short, has: () => keep() === id && !false,
      says: `goes to the console radio, picks up the ${g.short} he gave you for Christmas and brings it to show him` };
    // (the thing's use must be a move that ends: for her keepsakes that's the little lift of show_item)
    for (const id of Object.keys(XMAS_GIFTS)) G.THINGS["xmas_" + id].use = "shake_present";
    G.THINGS.xmas_snow_globe.says += ", giving it a shake to make it snow"; G.THINGS.xmas_photo_frame.use = G.THINGS.xmas_music_box.use = "show_item";
    const R = G.man.rooms[V]; R.spots.xtree = Object.assign({}, R.spots.stand, { view: "back", pose: "stand_A", x: 124, feet: 212 });
    G.STAGE_ACT.xtrim = "trim_tree"; G.STAGE_ACT.xtree = "idle"; G.STAGE_ACT.xcookies = "stir_bowl";
    if (!COOKING.includes("xcookies")) COOKING.push("xcookies");
  }
  // where she stands for the tree depends on the layout: beside it at the window, or in front of the couch with the tree behind it
  function place() {
    const p = P(); if (!p) return; const tv = JuneDecor.layoutOf(V) === "shop", R = G.man.rooms[V];
    R.spots.xtree.x = tv ? 23 : 124; R.spots.xtree.feet = tv ? 210 : 212;
    G.THINGS.xmas_his.x = p.at.forhim; G.THINGS.xmas_hers.x = p.at.forher; G.thingSpots();
  }
  function apply(on) {
    const o = { xtree: { win: [[H(8), H(22)]], mins: [8, 20], sat: { bored: -20, lonely: -8 } }, xcookies: { win: [[H(9), H(17)]], mins: [40, 90], sat: { bored: -15, hungry: -8, messy: 7, sore: 3 } } };
    for (const k in o) if (on && (k === "xtree" || season())) BRAIN_OPTS[k] = o[k]; else delete BRAIN_OPTS[k];
    if (on) { BRAIN_PLACES[V + ".xtree"] = "stand by the Christmas tree in the living room, looking at it"; place(); } else delete BRAIN_PLACES[V + ".xtree"];
  }

  // ---- the pictures that change: the tree and its trimmings, the presents, what stands on the radio
  const took = id => !!G.carry && G.carry.id === id && G.carry.hidden;
  function draw(now, LT, front) {
    if (front) return;
    if (G.S.view !== V) return;
    const p = P(), X = xm(), put = JuneDecor.put; if (!p) return;
    put(p.tree);
    if (X.trim >= 1) put(p.lights);
    if (X.trim >= 2) put(p.trim);
    if (X.trim >= 1 && lit(now)) JuneDecor.bulbs(p.bulbs, now, LT, XMAS_BULBS, true);
    if (X.trim >= 3) { put(p[X.top || "star"]); if (lit(now) && Math.floor(now / 900) % 4 === 0) { const r = p[X.top || "star"]; G.spark(r[5] + 2 + Math.floor(now / 3600) % 7, r[6] + 2, "#fff4c0"); } }
    if (X.trim < 3) put(p.box);
    else { put(p.pile); if (!X.his && !took("xmas_his")) put(p.forhim); if (X.gift && !X.hers && !took("xmas_hers")) put(p.forher); }
    if (!G.rummyOn() && !seq) { const [x, y, w, h] = p.at.tap; G.hits.push({ x, y, w, h, fn: tapTree }); }
  }
  // what he gave her stays on the console radio after Christmas too
  function keepsake() { const k = keep(); if (G.S.view !== "living_radio" || !k || took("xmas_" + k)) return; const r = G.man.decor.christmas.art[k]; G.roomBlit(r, 136 - (r[3] >> 1), 97 - r[4]); }
  function tapTree(now) {
    const X = xm(); if (G.menu || busy()) return;
    if (X.trim < 1) { G.showToast("The tree is still bare. Trim it with June: Interact.", 2600); return; }
    const on = !lit(now); X.sw = { on, until: now + 3 * G.HOUR }; sfx("knob"); G.save(); JuneDecor.apply();
    if (G.herHere() && G.plan(now).awake && now - busyAt > 20000) { busyAt = now; lines(on ? "on" : "off"); }
  }

  // ---- trimming the tree together, and opening the presents
  let aheadAt = 0;
  function reachAhead(first) { const d = G.stg && G.stg.d; if (d) G.JS3.want(Object.assign({}, d, { move: "trim_tree", yaw: 0, look: undefined, def: undefined, hide: undefined, item: undefined }), first); }
  function start(a, now) {
    if (a.xmas === "trim") { seq = { ph: "trim", at: now, step: xm().trim, view: V }; reachAhead(true); return; }
    if (a.xmas === "shake") { seq = { ph: "shakego", at: now }; return; }
    if (a.xmas === "open") { seq = { ph: xm().his ? "hersgo" : "hisgo", at: now }; if (xm().gift && !xm().hers) G.carryAhead("xmas_" + xm().gift); }
  }
  const stay = (now, v) => { G.brain().pos = { view: v || G.S.view, spot: "stand", until: now + 8 * G.MIN, doing: "having Christmas with you" }; };          // she stays with him afterwards
  const herNear = () => !!G.vis && G.vis.view === V && G.S.view === V;
  const stop = () => { if (seq && seq.ph === "trim" && G.S.together && G.S.together.act === "xtrim") G.S.together = null; seq = null; };
  function finish(top, now) {
    const X = xm(); G.S.together = null; seq = null; const p = P(); sparks(now, p.trim, 10);
    G.S.brain && (G.brain().pos = { view: V, spot: "stand", until: now + 8 * G.MIN, doing: "admiring the tree with you" });
    G.addMemory(`My husband and I trimmed our Christmas tree together. He chose the ${top} for the top.`, 8, "game"); G.addLove(G.paced(10, now)); G.logToday("trimmed_the_tree"); lines(top); G.save();
  }
  function tick(now) {
    const X = xm();
    if (X.trim < 3 && late() && !seq) {          // she couldn't leave it bare on Christmas Eve
      if (!(G.S.view === V && G.herHere())) { X.trim = 3; X.top = "star"; X.hello.alone = 1; G.addMemory("I trimmed the Christmas tree by myself on Christmas Eve. I hung his favorite ornament in front.", 5, "game"); G.save(); }
    }
    // he's in the room: have the next moves drawn before he asks for them
    if (!seq && G.S.view === V && now - aheadAt > 6000 && G.vis && G.vis.view === V && G.JS3) { aheadAt = now;
      if (X.trim < 3 && season()) reachAhead(false); else if (openTime() && X.trim === 3 && !G.carry) { if (!X.his) G.carryAhead("xmas_his"); else if (X.gift && !X.hers) G.carryAhead("xmas_hers"); }
      else if (X.trim === 3 && X.gift && !X.hers && !G.carry) G.carryAhead("xmas_hers"); }
    if (!seq) return;
    if (now - seq.at > 6 * G.MIN) { stop(); return; }
    const talk = busy();
    if (seq.ph === "trim" || seq.ph === "ask") {
      if (!G.S.together || G.S.together.act !== "xtrim") { seq = null; return; }
      const there = G.vis && G.vis.view === V && G.vis.mode === "idle" && G.vis.spot === "xtree" && G.S.view === V;
      if (seq.ph === "ask") {
        G.turnedUntil = now + 1500; if (talk) { seq.quiet = 0; return; }
        if (!seq.asked) { seq.asked = 1; G.menu = { title: "On top of the tree...", page: 0, items: [["star", "The star"], ["angel", "The angel"]].map(([k, label]) => ({ label, fn: n => { G.menu = null; seq.top = k; } })) }; return; }
        if (!seq.top) { if (!seq.quiet) seq.quiet = now; if (now - seq.quiet > 1500) { seq.top = "star"; lines("own"); } return; }
        seq.ph = "trim"; seq.at = now; G.turnedUntil = 0; return;
      }
      if (seq.next && (!seq.t || now - seq.t > 3650)) {          // that reach is over: she turns round to him with a word
        const n = seq.next; if (n === "finish") { finish(seq.top, now); return; } seq.next = null; seq.t = 0; G.turnedUntil = now + 5000; if (n === "ask") { seq.ph = "ask"; seq.quiet = 0; } lines(n); return; }
      if (!there || !G.stg || G.stg.d.move !== "trim_tree" || G.stg.idx < G.stg.chain.length || G.stageHeld || !G.JS3.want(G.stg.d, true) || (G.dlg.cur && !G.dlg.doneAt)) { seq.t = 0; return; }
      if (!seq.t) { seq.t = now; G.stg.start = now; seq.done = false; }          // one reach up the tree at a time
      const k = now - seq.t, p = P();
      if (k > 1500 && !seq.done) { seq.done = true; seq.at = now;
        if (seq.top) { X.top = seq.top; X.trim = 3; sfx("clink"); sparks(now, p[seq.top], 6); seq.next = "finish"; G.save(); return; }
        if (X.trim < 1) { X.trim = 1; X.sw = { on: true, until: now + 30 * G.MIN }; sfx("knob"); sparks(now, p.lights, 12); seq.next = "lights"; }
        else if (X.trim < 2) { X.trim = 2; sfx("clink"); sparks(now, p.trim, 12); seq.next = "ask"; }
        else seq.next = "ask";          // (he went away in the middle: only the top is left)
        G.save(); JuneDecor.apply(); }
      if (k > 3650) seq.t = 0;
      return;
    }
    // presents
    if (seq.ph === "hisgo" || seq.ph === "hersgo" || seq.ph === "shakego") {
      if (talk || G.stageBusy(now) || G.carry) return;
      const id = seq.ph === "hisgo" ? "xmas_his" : "xmas_hers"; seq.go = 1;
      const T = G.THINGS[id], has = T.has; T.has = () => true; const ok = G.carryStart(id, now); T.has = has;
      if (!ok) { if (now - seq.at > 15000) seq = null; return; }
      seq.ph = seq.ph.replace("go", ""); seq.at = now; return;
    }
    if (seq.ph === "his") {
      if (G.carry && G.carry.phase === "use" && !seq.said) { seq.said = 1; lines("give"); }
      if (G.carry) return;
      if (!seq.said) { seq = !seq.again && herNear() ? { ph: "hisgo", at: now, again: 1 } : null; return; }          // (called away before she could give it to him)
      X.his = 1; sfx("page"); G.addMemory("Christmas: I gave my husband the gray scarf I knitted for him in secret.", 8, "game"); G.addLove(G.paced(8, now)); lines("his"); G.save();
      seq = { ph: X.gift && !X.hers ? "hersgo" : "none", at: now }; return;
    }
    if (seq.ph === "none") { if (talk) return; lines("none"); G.sayAll(G.holKeepSay("christmas")); G.logToday("opened_presents"); stay(now); seq = null; return; }
    if (seq.ph === "shake") { if (G.carry && G.carry.phase === "use" && !seq.said) { seq.said = 1; lines("shake"); } if (G.carry && G.carry.phase === "hold" && !talk) G.carryReturn(now); if (!G.carry) { if (!seq.said && !seq.again && herNear()) { seq = { ph: "shakego", at: now, again: 1 }; return; } stay(now); seq = null; } return; }
    if (seq.ph === "hers") {
      if (!G.carry) { stay(now); seq = null; return; }
      if (G.carry.phase === "use" && !seq.said) { seq.said = 1; lines("hers"); }
      if (G.carry.phase !== "hold") return;
      G.carry.until = now + 60000; if (talk || G.S.view !== G.vis.view) return;
      const real = "xmas_" + X.gift, gf = XMAS_GIFTS[X.gift], o = G.stg && G.stg.d;          // the paper comes off: from here on the real thing is in her hands
      if (!o || !G.JS3.want(Object.assign({}, o, { move: "hold_item_both", item: G.THINGS[real].prop }), true)) return;
      G.carry.id = real; G.carry.until = now + 22000; X.hers = 1; (G.S.xmasKeep || (G.S.xmasKeep = [])).push(X.gift); sfx("page", .5);
      const d = G.juneDraw(now); if (d) for (let i = 0; i < 16; i++) G.parts.push({ kind: "paper", t0: now + (i % 4) * 40, life: 900 + Math.random() * 500, x: d.tx + d.s.size[0] / 2 - 4 + Math.random() * 8, y: d.feet - 86 + Math.random() * 6, vx: (Math.random() - .5) * .006, vy: .05, c: i % 4 ? "#cc343e" : i % 8 ? "#fffaf0" : "#ac2230" });
      G.logToday("opened_presents"); G.addMemory(`My husband's Christmas present to me: ${gf.fact.split(",")[0]}. I'll keep it always.`, 9, "game");
      G.addLove(G.paced(gf.love * (1.5 - G.S.love / 100), now)); G.sayAll(G.steps(G.pickFrom("xmas_got_" + X.gift, gf.lines)).concat(G.steps(G.pickFrom("xmas_thanks", XMAS_LINES.thanks)), G.holKeepSay("christmas"))); G.save(); seq = { ph: "away", at: now };
    }
    if (seq.ph === "away" && !G.carry) { stay(now, "living_radio"); seq = null; }          // it's on the radio now
  }
  function greet(p) {
    if (!season() || !p.awake || G.dlg.cur || G.dlg.queue.length || G.S.mood) return false;
    const X = xm(), d = day(), k = d === 1225 ? "day" : d === 1224 ? "eve" : null, first = (key, l) => { X.hello[key] = 1; G.S.greeted = p.act + "|" + G.juneInfo(G.clock()).dom; if (G.S.brain) G.S.brain.greetLine = null; lines(l || key); G.save(); return true; };
    if (k && !X.hello[k]) return first(k);
    if (X.hello.alone === 1 && X.trim === 3 && p.view === V) { X.hello.alone = 2; return first("alone2", "alone"); }
    if (X.trim === 0 && !X.hello.bare && G.man.rooms[p.view].room === "living") return first("bare");
    return false;
  }
  function fact(now) {
    const X = xm(), d = day(), n = 1225 - d, tree = X.trim === 3 ? `your first Christmas tree together is trimmed (${X.top === "angel" ? "an angel" : "a star"} on top) and its lights are ${lit(now) ? "on" : "off"}` : X.trim ? "you and he are in the middle of trimming your Christmas tree" : "your Christmas tree is up but still bare, and you're waiting to trim it with him (don't say it has lights or ornaments yet)";
    const when = d === 1225 ? "TODAY IS CHRISTMAS DAY." : d === 1224 ? "TODAY IS CHRISTMAS EVE." : season() ? (n < 25 ? `Christmas is in ${n} days.` : "Christmas is coming.") : "Christmas is over; the decorations stay up until New Year's Day.";
    const gifts = X.trim < 3 ? "" : [X.his ? "you gave him the gray scarf you knitted" : "his present from you is under the tree (a gray scarf you knitted in secret: never tell him what it is before he opens it)", X.hers ? "" : X.gift ? "there's a wrapped present from him with your name on it (you don't know what it is)" : ""].filter(Boolean).join("; ");
    return `${when} In the living room, ${tree}. Two stockings hang from the shelf, cards on a string, garlands on the windows, a wreath on the front door and colored lights on the porch, a poinsettia on the dining table, gingerbread cookies in the kitchen.${gifts ? " Presents: " + gifts + "." : ""}`;
  }
  const keepText = () => { const k = keep(); return k ? [`- ${XMAS_GIFTS[k].name} (${XMAS_GIFTS[k].fact})`] : []; };
  function openGifts() {
    G.menu = { title: "A Christmas present...", page: 0, items: Object.entries(XMAS_GIFTS).map(([id, o]) => ({ label: o.name, price: o.cost, dim: G.S.money < o.cost, isNew: true, fn: now => {
      if (G.S.money < o.cost) { G.shortOf(o.cost); return; }
      const X = xm(); G.S.money -= o.cost; X.gift = id; G.menu = null; sfx("register", .35); G.turnRound(now, null);
      G.say(null, X.trim === 3 ? "(You wrap it in red paper and put it under the tree.)" : "(You wrap it in red paper and hide it. It goes under the tree once the tree is trimmed.)", ""); lines("bought"); G.addLove(G.paced(3, now)); G.save(); } })) };
  }
  JuneDecor.add({ id: "christmas", when: d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() === 1), snow: true, bulbs: XMAS_BULBS, lit: now => { const { min } = G.juneInfo(now); return min >= H(16) || min < H(1) || min < H(7) && min > H(5); },
    lamps: { living_couch: l => [{ x: 112, y: 68, r: 160, k: .74, c: [1, .84, .58] }].concat(G.S && lit(G.clock()) ? [{ x: l ? 36 : 151, y: l ? 92 : 130, r: 74, k: .42, c: [1, .78, .62] }] : []) },
    fact, draw, tick, greet, boot, apply, pretend: [["The tree comes (Dec 23)", 12, 23, 16], ["Christmas Eve, 5 PM", 12, 24, 17], ["Christmas morning", 12, 25, 8], ["After Christmas (Dec 27)", 12, 27, 18]] });
  return { xm, up, season, lit, openTime, start, openGifts, keepsake, keepText, get seq() { return seq; }, reset: () => { seq = null; busyAt = 0; aheadAt = 0; } };
})();
window.JuneXmas = JuneXmas;

// ---------------------------------------------------------------- what he can do
Object.assign(ACTIVITIES, {
  xtrim:    { view: "living_couch", spot: "xtree", doing: "trimming the Christmas tree with you", face: "happy", task: "the tree" },
  xtree:    { view: "living_couch", spot: "xtree", doing: "standing by the Christmas tree, looking at the lights", face: "happy", task: "the tree" },
  xcookies: { view: "kitchen_stove", spot: "bowl", busy: true, doing: "baking Christmas cookies", face: "happy", task: "the Christmas cookies" },
});
const XMAS_HOME = c => c.awake && !c.inBed && c.room === "living" && JuneXmas.up();
ACTIONS.push(
  { id: "xtrim", b: "act", label: "Trim the tree together", tier: 0, love: 3, together: "xtrim", xmas: "trim", when: c => XMAS_HOME(c) && JuneXmas.season() && JuneXmas.xm().trim < 3, lines: XMAS_LINES.start },
  { id: "xopen", b: "act", label: "Open presents together", tier: 0, love: 3, xmas: "open", when: c => XMAS_HOME(c) && JuneXmas.openTime() && JuneXmas.xm().trim === 3 && (!JuneXmas.xm().his || (JuneXmas.xm().gift && !JuneXmas.xm().hers)), lines: XMAS_LINES.open },
  { id: "xshake", b: "act", label: "Let her shake her present", tier: 0, love: 2, xmas: "shake", when: c => XMAS_HOME(c) && JuneXmas.season() && JuneXmas.xm().trim === 3 && !!JuneXmas.xm().gift && !JuneXmas.xm().hers, lines: [
    [["surprised", "May I? Just one little shake?"]], [["bashful", "I've been so good about it. You're a bad influence."]], [["happy", "Only if you promise not to make faces and give it away."]]] },
  { id: "xgift", b: "give", label: "A Christmas present...", tier: 0, love: 0, when: c => c.awake && !c.inBed && JuneXmas.up() && JuneXmas.season() && !JuneXmas.xm().gift, menu: "xmasgift" },
  { id: "xcookie", b: "act", label: "Have a Christmas cookie", tier: 0, love: 3, when: c => c.awake && !c.inBed && c.room === "kitchen" && JuneXmas.up() && JuneXmas.season(), lines: [
    [["happy", "Take the gingerbread man. He has a crooked smile. He reminds me of you."]], [["bashful", "One. Those are for Christmas."], ["wink", "...Two. But eat them over the sink."]],
    [["surprised", "You bit his head off first!"], ["happy", "I start with the feet. So he can't run away."]], [["happy", "Is it too much ginger? Mother's recipe just says 'some.'"]],
    [["beaming", "I iced the buttons on every one of them myself. Two buttons each. They're very well dressed.", "bounce"]]] },
);
Object.assign(GREET, {
  xtree: [["happy", "I'm only looking at it. I do that now. I just come in here and look at it."], ["bashful", "Come and stand with me. I found a spot where you can see every light at once."]],
  xcookies: [["happy", "Christmas cookies! These are stars, and those were supposed to be stars."], ["beaming", "Mind the flour, darling. It's snowing in here too!"]],
});
SETDOWN.xcookies = SETDOWN.baking; FADE_PREP.xcookies = FADE_PREP.baking;
