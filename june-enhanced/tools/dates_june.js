// Dates (22 Dec): bakes June for each date still, one picture per face. node tools/dates_june.js outDir [names]
// Poses use the approved move format (motion.js); clothing failsafe counts are printed and must be 0.
const fs = require("fs"), G = __dirname + "/../game/";
for (const f of ["body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js"]) require(G + f);
const { writePNG } = require(__dirname + "/../phase3/png.js");
const M = globalThis.JuneMotion, JB = globalThis.JuneBody;
const FACES = ["neutral", "happy", "beaming", "bashful", "wink", "surprised", "kiss", "down", "pouty", "flirty", "anxious", "blink"];
const P = {
  // name: { outfit, yaw, keys of the held pose, start, room }
  diner: { outfit: "gingham", yaw: 0, key: { pose: "stand", look: "player", elbows: "out", right_hand: "chin, down 1.5 in, forward 2 in, out 1 in", left_hand: "waist height, in 3 in, forward 6 in", head_tilt: -6 } },
  icecream: { outfit: "gingham", yaw: 0, start: "sit", room: ["chair"], key: { pose: "sit_lap", look: "player", head_tilt: 5 } },
  walk: { outfit: "housedress", yaw: 0, cs: { apron: "off" }, key: { pose: "stand", turn: -24, look: "player", right_hand: "waist height, out 4 in, forward 6 in", left_hand: "hip, down 2 in, forward 1 in", head_tilt: -5 } },
// at the drive-in she watches the screen; when she speaks she looks back at you over her shoulder (turn = halfway, watch = the film)
  drivein: { outfit: "gingham", yaw: 0, key: { pose: "stand", turn: -140, twist: 30, look: "player", right_hand: "hip, down 2 in, forward 2 in", left_hand: "hip, down 2 in, forward 2 in" } },
  drivein_turn: { outfit: "gingham", yaw: 0, one: true, key: { pose: "stand", turn: -158, twist: 8, look: "ahead", right_hand: "hip, down 2 in, forward 2 in", left_hand: "hip, down 2 in, forward 2 in" } },
  drivein_watch: { outfit: "gingham", yaw: 0, one: true, key: { pose: "stand", turn: 180, look: "ahead", head_tilt: 6, right_hand: "hip, down 2 in, forward 2 in", left_hand: "hip, down 2 in, forward 2 in" } },
  drive: { outfit: "sunday_navy", yaw: 0, key: { pose: "stand_B", look: "player", head_tilt: 5 } },
  dance: { outfit: "sunday_turquoise", yaw: 0, key: { pose: "stand", turn: 14, look: "player", right_hand: "shoulder height, out 5 in, forward 4 in", left_hand: "chest height, out 3 in, forward 5 in", hips: { shift: -1.5 }, side_lean: 3, head_tilt: -6 } },
  picnic: { outfit: "gingham", yaw: 0, start: "kneel", key: { pose: "kneel", look: "player", right_hand: "lap, right 0.4 in, forward 2.5 in, up 1 in", left_hand: "lap, left 0.2 in, forward 3 in, up 1.4 in", head_tilt: 6 } },
  dinner: { outfit: "sunday_turquoise", yaw: 0, cs: { gloves: "off" }, key: { pose: "stand", look: "player", elbows: "out", right_hand: "waist height, in 5 in, forward 6 in", left_hand: "waist height, in 4 in, forward 6 in", head_tilt: 5 } },
};
const [out, only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const meta = {};
for (const name of Object.keys(P)) {
  if (only && !only.split(",").includes(name)) continue;
  const q = P[name], mv = { name: "date_" + name, label: name, says: "", seconds: 1.6, start: q.start || "stand", room: q.room, face: "happy", keys: [{ t: 0, ...q.key }, { t: 1.6 }], props: q.props };
  const c = M.compile(mv, { outfit: q.outfit }), bk = new M.Baker(c, { outfit: q.outfit, lingerie: { set: null, hose: null }, tier: 0, yaw: q.yaw, faceKit: true, strength: 0, clothesState: q.cs || null });
  while (!bk.step(1e9));
  const f = bk.frames[bk.frames.length - 1], { w, h, ox, oy } = bk.size;
  if (q.one) writePNG(`${out}/${name}.png`, w, h, Uint8ClampedArray.from(f.rgba));       // seen from behind: no faces
  else for (const face of FACES) {
    const im = Uint8ClampedArray.from(f.rgba);
    for (const [x, y, r, g, b] of JB.faceSwap(f.kit, face)) { const j = (y * w + x) * 4; im[j] = r; im[j + 1] = g; im[j + 2] = b; im[j + 3] = 255; }
    writePNG(`${out}/${name}_${face}.png`, w, h, im);
  }
  meta[name] = { w, h, ox, oy };
  console.log(name, JSON.stringify(bk.checks), c.report ? c.report.text || JSON.stringify(c.report).slice(0, 200) : "");
}
fs.writeFileSync(out + "/meta.json", JSON.stringify(meta));
