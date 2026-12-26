// June (Enhanced) phase 4: her base moves, written in the same goal language her brain will use
// (phase 6). Distances are in inches, angles in degrees, times in seconds. Keys are sticky: what a key
// doesn't mention stays as before. See motion.js for the format. Props arrive in phase 7, so the
// housework moves were mimed until phase 7; now a move's "props" field says what she holds (props.js).
"use strict";
(function (root) {
const JM = root.JuneMotion;
if (!JM) return;
// walking: one loop = two steps. Feet start mid-stride; the body travels forward and the game slides her.
function walk(name, label, turn, says) {
  // three-quarter walks take shorter steps: seen at an angle, long strides read as scissoring legs
  const D = (turn % 180 ? 8 : 13) * 2, sw = [18, -14], fa = 16;
  return { name, group: "Walk and turn", label, says, seconds: 1.1, loop: true, face: "neutral", travel: [Math.sin(turn * Math.PI / 180) * D, 0, Math.cos(turn * Math.PI / 180) * D],
    feet0: { R: [0, D / 4], L: [0, -D / 4] },
    keys: [
      { t: 0, pose: "stand", turn, look: turn === 180 ? "ahead" : "player", hips: { down: 0.35, shift: 0 }, bones: { upperarmL: { flex: sw[0] }, upperarmR: { flex: sw[1] }, forearmL: { flex: fa + 8 }, forearmR: { flex: fa } } },
      { t: 0.275, hips: { up: 0.15, shift: -0.35 }, bones: { upperarmL: { flex: 2 }, upperarmR: { flex: 2 }, forearmL: { flex: fa }, forearmR: { flex: fa } } },
      { t: 0.55, left_foot: `step forward ${D} in`, step_time: [0.04, 0.5], hips: { down: 0.35, shift: 0 }, bones: { upperarmL: { flex: sw[1] }, upperarmR: { flex: sw[0] }, forearmL: { flex: fa }, forearmR: { flex: fa + 8 } } },
      { t: 0.825, hips: { up: 0.15, shift: 0.35 }, bones: { upperarmL: { flex: 2 }, upperarmR: { flex: 2 }, forearmL: { flex: fa }, forearmR: { flex: fa } } },
      { t: 1.1, right_foot: `step forward ${D} in`, step_time: [0.59, 1.05], hips: { down: 0.35, shift: 0 }, bones: { upperarmL: { flex: sw[0] }, upperarmR: { flex: sw[1] }, forearmL: { flex: fa + 8 }, forearmR: { flex: fa } } }] };
}
// twirl: her right arm curved up over her head, her left held a little out (fixed angles, so the arms
// turn with her and never re-solve into a different shape mid-spin)
const TWIRL_ARMS = { upperarmR: { abd: 158, flex: 12 }, forearmR: { flex: 38 }, upperarmL: { abd: 28, flex: 8 }, forearmL: { flex: 30 } };
// round 3: strip rummy's last hand, both arms crossed over her chest (searched joint angles, see rummy_last)
const RUMMY_ARMS_MID = { upperarmR: { flex: 38, abd: 0, twist: 87 }, forearmR: { flex: 88 }, upperarmL: { flex: 24, abd: 4, twist: 50 }, forearmL: { flex: 85 }, chest: { flex: 4 } };
const RUMMY_ARMS = { upperarmR: { flex: 54, abd: 2, twist: 87 }, forearmR: { flex: 94 }, upperarmL: { flex: 39, abd: -2, twist: 63 }, forearmL: { flex: 97 }, chest: { flex: 8 } };
const CHEST_OUT = "chest height, out 3 in, forward 4 in";
JM.add([
  // ---------------------------------------------------------------- everyday
  { name: "idle", group: "Everyday", label: "Stand (breathing)", says: "standing quietly, breathing", seconds: 4, loop: true, face: "neutral",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 2, bones: { chest: { flex: -1.4 }, neck: { flex: 0.8 } }, hips: { up: 0.1 } }] },
  { name: "idle_shift", group: "Everyday", label: "Shift her weight", says: "standing, shifting her weight from foot to foot", seconds: 6, loop: true, face: "neutral",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 1.6, hips: { shift: 1.3, down: 0.15 }, side_lean: -1.5, head_tilt: 3 },
      { t: 3, hips: { shift: 0 }, side_lean: 0, head_tilt: 0 }, { t: 4.6, hips: { shift: -1.3, down: 0.15 }, side_lean: 1.5, head_tilt: -3 }] },
  { name: "look_snow", group: "Everyday", label: "Catch snowflakes", says: "standing with her face turned up and her palms out, catching snowflakes", seconds: 6, loop: true, face: "happy",
    keys: [{ t: 0, pose: "stand", look: "up", elbows: "out", right_hand: "waist height, out 3 in, forward 5 in", left_hand: "waist height, out 3 in, forward 5 in" }, { t: 1.6, head_tilt: 4, hips: { shift: 0.8 } },
      { t: 3, right_hand: "waist height, out 4 in, forward 5 in, up 1.5 in", head_tilt: 0, hips: { shift: 0 } }, { t: 4.6, right_hand: "waist height, out 3 in, forward 5 in", left_hand: "waist height, out 4 in, forward 5 in, up 1.5 in", head_tilt: -4, hips: { shift: -0.8 } }] },
  { name: "stand_B", group: "Everyday", label: "Hands clasped (shy idle)", says: "standing with her hands clasped in front", seconds: 4, loop: true, face: "neutral",
    keys: [{ t: 0, pose: "stand_B", look: "player" }, { t: 2, bones: { chest: { flex: -1.2 } }, head_tilt: 3 }] },
  walk("walk_toward", "Walk toward you", 0, "walks toward you"),
  walk("walk_away", "Walk away", 180, "walks away from you"),
  walk("walk_left", "Walk to your right (3/4)", 45, "walks across the room, turned three-quarters"),
  walk("walk_right", "Walk to your left (3/4)", -45, "walks across the room, turned three-quarters"),
  { name: "turn_around", group: "Walk and turn", label: "Turn around (to the back)", says: "turns around to face away, stepping round", seconds: 1.6, face: "neutral",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.35, turn: 45, right_foot: "home", look: "ahead" }, { t: 0.7, turn: 95, left_foot: "home" },
      { t: 1.05, turn: 145, right_foot: "home" }, { t: 1.4, turn: 180, left_foot: "home" }, { t: 1.6, right_foot: "home" }] },
  { name: "turn_front", group: "Walk and turn", label: "Turn back to face you", says: "turns back round to face you", seconds: 1.6, face: "happy",
    keys: [{ t: 0, pose: "stand", turn: 180, look: "ahead" }, { t: 0.35, turn: 135, left_foot: "home" }, { t: 0.7, turn: 85, right_foot: "home", look: "player" },
      { t: 1.05, turn: 35, left_foot: "home" }, { t: 1.4, turn: 0, right_foot: "home" }, { t: 1.6, left_foot: "home" }] },
  // ---------------------------------------------------------------- sitting
  { name: "sit_down", group: "Sit", label: "Sit down", says: "sits down on a chair or the couch", seconds: 1.6, room: ["chair"], face: "neutral",
    keys: [{ t: 0, pose: "stand", look: "player" },
      { t: 0.5, knees: 40, lean: 18, look: "floor", right_hand: "thigh, forward 1 in", left_hand: "thigh, forward 1 in" },
      { t: 1.2, pose: "sit_lap", lean: 4, look: "player" }, { t: 1.6, lean: 0 }] },
  { name: "sit_idle", group: "Sit", label: "Sit (breathing)", says: "sitting with her hands in her lap", seconds: 4, loop: true, start: "sit", room: ["chair"], face: "neutral",
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 2, bones: { chest: { flex: -1.4 } }, head_tilt: 3 }] },
  { name: "cross_legs", group: "Sit", label: "Cross her legs", says: "crosses her legs, right over left, one hand on her knee", seconds: 1.8, start: "sit", room: ["chair"], face: "flirty",
    keys: [{ t: 0, pose: "sit_lap", look: "player" },
      { t: 0.5, right_foot: "other_knee, down 7 in, forward 6 in, out 2.5 in", step_lift: 0 },
      { t: 1.0, right_foot: "other_knee, down 5 in, forward 2.5 in, in 1 in", step_lift: 0, lean: 3 },
      { t: 1.5, elbows: "out", right_hand: "thigh, up 1.5 in, forward 2 in, in 0.5 in", left_hand: "thigh, up 1 in, forward 0.6 in, in 0.6 in" },
      { t: 1.8, lean: 2 }] },
  { name: "stand_up", group: "Sit", label: "Stand up", says: "gets up from her seat", seconds: 1.5, start: "sit", room: ["chair"], face: "neutral",
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 0.55, lean: 24, right_hand: "thigh, forward 1 in", left_hand: "thigh, forward 1 in", look: "floor" },
      { t: 1.2, pose: "stand", lean: 3, look: "player" }, { t: 1.5, lean: 0 }] },
  // ---------------------------------------------------------------- floor and bed
  { name: "kneel_down", group: "Floor and bed", label: "Kneel down", says: "kneels on the floor", seconds: 1.8, face: "neutral",
    keys: [{ t: 0, pose: "stand", look: "player" },
      { t: 0.7, knees: 70, lean: 12, look: "floor", right_hand: "thigh, forward 1 in", left_hand: "thigh, forward 1 in" },
      { t: 1.5, kneel: true, lean: 2, look: "player", right_hand: "thigh, up 2.5 in, forward 1 in", left_hand: "thigh, up 2.5 in, forward 1 in" }, { t: 1.8, lean: 0 }] },
  { name: "kneel_up", group: "Floor and bed", label: "Get up off her knees", says: "gets up from kneeling", seconds: 1.6, start: "kneel", face: "neutral",
    keys: [{ t: 0, pose: "kneel", look: "player", right_hand: "thigh, up 2.5 in, forward 1 in", left_hand: "thigh, up 2.5 in, forward 1 in" },
      { t: 0.7, kneel: false, knees: 70, lean: 14, look: "floor" }, { t: 1.4, pose: "stand", look: "player" }, { t: 1.6 }] },
  { name: "lie_down", group: "Floor and bed", label: "Lie down on the bed", says: "sits on the edge of the bed and lies down on her side", seconds: 2.6, room: ["bed"], start: "sit", face: "neutral", feet0: { R: [-0.8, 0], L: [0.8, 0] },
    keys: [{ t: 0, pose: "sit", sit: "bed", look: "player", right_hand: "thigh, forward 1 in", left_hand: "thigh, forward 1 in" },
      { t: 0.6, right_hand: "seat_side, down 1 in, out 2 in" },
      { t: 1.9, pose: "lie", right_hand: "ear, up 4 in, out 1 in", left_hand: "hip, forward 1.5 in, down 1 in", look: "player" },
      { t: 2.6, face: "sleepy" }] },
  { name: "sleep", group: "Floor and bed", label: "Sleep", says: "asleep on her side", seconds: 5, loop: true, room: ["bed"], start: "lie", face: "blink",
    keys: [{ t: 0, pose: "lie", right_hand: "ear, up 4 in, out 1 in", left_hand: "hip, forward 1.5 in, down 1 in", look: "player" },
      { t: 2.5, bones: { chest: { flex: -1.8 } } }] },
  { name: "get_up", group: "Floor and bed", label: "Get up from the bed", says: "sits up from lying on the bed", seconds: 2.4, room: ["bed"], start: "lie", face: "sleepy", feet0: { R: [-0.8, 0], L: [0.8, 0] },
    keys: [{ t: 0, pose: "lie", right_hand: "ear, up 4 in, out 1 in", left_hand: "hip, forward 1.5 in, down 1 in", look: "player" },
      { t: 0.8, left_hand: "belly, forward 4 in, down 2 in" }, { t: 1.2, right_hand: "seat_side, down 1 in, out 2 in" },
      { t: 2.0, pose: "sit", sit: "bed", right_hand: "thigh, forward 1 in", left_hand: "thigh, forward 1 in", face: "happy" }, { t: 2.4 }] },
  // ---------------------------------------------------------------- reaching and handling (props come in phase 7)
  { name: "reach_high", group: "Reach and handle", label: "Reach up to a high shelf", says: "stretches up on tiptoe to a high shelf", seconds: 2.4, room: ["counter", "shelf"], face: "neutral",
    keys: [{ t: 0, pose: "stand", turn: 180, look: "ahead" },
      { t: 0.8, tiptoe: 1, right_hand: "high_shelf", left_hand: "counter_top, out 2 in", look: "up" },
      { t: 1.6, right_hand: "high_shelf, left 3 in" },
      { t: 2.4, pose: "stand", look: "ahead" }] },
  // round 1c: she kneels, then sits back on her heels (key "heels": her knees stay on the floor, close together; round 1b's
  // hip offsets splayed them); the thing lies in front of her and out to her right, further out for bigger things
  // ({spread} = its half-width) so her knees never come down on it; her hand goes down onto it ({top} = how high it
  // stands on the floor), closes on it, and it lifts with her hand from there, held out clear of her body
  { name: "pick_up", group: "Reach and handle", label: "Pick something up off the floor", says: "kneels and picks something up from the floor", seconds: 3.2, face: "neutral",
    props: [{ id: "$item", steps: [{ t: 0, at: "floor, forward 10 in, out {spread + 6} in" }, { t: 1.6, hold: "right" }] }],
    keys: [{ t: 0, pose: "stand", look: "floor" },
      { t: 0.6, knees: 70, lean: 12, look: "floor", right_hand: "thigh, forward 2 in, out 1 in", left_hand: "thigh, forward 1.5 in, out 0.6 in" },
      { t: 1.05, kneel: true, lean: 30, right_hand: "floor, forward 10 in, out {spread + 6} in, up {top + 4} in", left_hand: "thigh, up 2 in, forward 1.5 in" },
      { t: 1.35, heels: 1, lean: 70, right_hand: "floor, forward 10 in, out {spread + 6} in, up {top + 1.5} in" },
      { t: 1.6, right_hand: "floor, forward 10 in, out {spread + 6} in, up {top} in", ease: "out" },
      { t: 2.0, heels: 0, lean: 4, right_hand: "waist height, out {spread + 3} in, forward {spread + 4} in", look: "player" },
      { t: 2.6, kneel: false, knees: 70, lean: 14 }, { t: 3.2, pose: "stand", right_hand: "waist height, out 1 in, forward 5 in", look: "player" }] },
  { name: "put_down", group: "Reach and handle", label: "Put something on the counter", says: "sets something down on the counter", seconds: 1.8, room: ["counter"], face: "neutral",
    props: [{ id: "$item", steps: [{ t: 0, hold: "both" }, { t: 1.05, drop: true }] }],
    keys: [{ t: 0, pose: "stand", turn: 180, elbows: "out", right_hand: "waist height, in {6 - spread} in, forward 5 in", left_hand: "waist height, in {6 - spread} in, forward 5 in", look: "ahead" },
      { t: 0.8, right_hand: "counter_top, right {spread - 2.3} in", left_hand: "counter_top, left {spread - 2.3} in", lean: 10, look: "down" },
      { t: 1.1 }, { t: 1.8, pose: "stand", turn: 180, look: "ahead" }] },
  // round 1c: her free hand waits at her side while she holds the thing out (going to her heart it passed through a big
  // thing like a record); once you've taken it, it goes to her heart
  { name: "hand_over", group: "Reach and handle", label: "Hand you something", says: "holds something out to you and lets you take it", seconds: 2.6, face: "happy",
    props: [{ id: "$item", steps: [{ t: 0, hold: "right" }, { t: 1.4, hide: true }] }],
    keys: [{ t: 0, pose: "stand", look: "player", right_hand: "waist height, out 1 in, forward 5 in" },
      { t: 0.7, right_hand: "player.hand, up 2 in", lean: 4 },
      { t: 1.4 }, { t: 1.9, right_hand: "waist height, out 1 in, forward 4 in", left_hand: "heart, up 1.2 in, forward 2.2 in, out 0.4 in", lean: 1 }, { t: 2.6, pose: "stand" }] },
  // phase 7: holding things (opts.item = the prop in her hand(s))
  { name: "hold_item", group: "Reach and handle", label: "Hold something (one hand)", says: "stands holding something in one hand", seconds: 4, loop: true, face: "neutral",
    props: [{ id: "$item", hold: "right" }],
    keys: [{ t: 0, pose: "stand", look: "player", right_hand: "waist height, in 2.5 in, forward 4.5 in", left_hand: "hip, up 1 in, forward 0.5 in" },
      { t: 2, bones: { chest: { flex: -1.4 } }, head_tilt: 3 }] },
  { name: "hold_item_both", group: "Reach and handle", label: "Hold something (both hands)", says: "stands holding something in both hands in front of her", seconds: 4, loop: true, face: "neutral",
    props: [{ id: "$item", hold: "both" }],
    // round 1b: each palm sits at the held thing's side ({6 - spread}: spread = palm distance from her middle, from its shape)
    keys: [{ t: 0, pose: "stand", look: "player", elbows: "out", right_hand: "waist height, in {6 - spread} in, forward 5 in", left_hand: "waist height, in {6 - spread} in, forward 5 in" },
      { t: 2, bones: { chest: { flex: -1.4 } }, head_tilt: 3 }] },
  // Christmas (22 Dec): hanging things on the tree beside her, her back to you: one high up, then one lower down
  { name: "trim_tree", group: "Reach and handle", label: "Trim the Christmas tree", says: "stretches up and hangs something on the Christmas tree", seconds: 3.6, room: ["counter", "shelf"], face: "happy",
    keys: [{ t: 0, pose: "stand", turn: 180, look: "ahead" },
      { t: 0.4, right_hand: "waist height, in 1 in, forward 5 in", left_hand: "waist height, in 1 in, forward 5 in", look: "down" },
      { t: 1.1, tiptoe: 1, right_hand: "high_shelf, right 7 in", left_hand: "chest, out 2 in, forward 6 in", look: "up", lean: 3 },
      { t: 1.6, right_hand: "high_shelf, right 5 in" },
      { t: 2.2, tiptoe: 0, right_hand: "shoulder height, out 7 in, forward 7 in", left_hand: "chest, out 1 in, forward 7 in", look: "ahead", lean: 4 },
      { t: 2.7, right_hand: "shoulder height, out 5 in, forward 8 in" },
      { t: 3.6, pose: "stand", look: "ahead", lean: 0, right_hand: "rest", left_hand: "rest" }] },
  // Christmas (22 Dec): a wrapped present, held up to her ear and shaken
  { name: "shake_present", group: "Reach and handle", label: "Shake a present", says: "holds the present up by her ear and gives it a little shake", seconds: 3, face: "happy",
    props: [{ id: "$item", hold: "both" }],
    keys: [{ t: 0, pose: "stand", look: "player", elbows: "out", right_hand: "waist height, in {6 - spread} in, forward 5 in", left_hand: "waist height, in {6 - spread} in, forward 5 in" },
      { t: 0.7, right_hand: "chest, out {spread - 1} in, forward 6 in, down 2.2 in", left_hand: "chest, out {spread - 1} in, forward 6 in, down 2.2 in", head_tilt: 9 },
      { t: 0.95, right_hand: "chest, out {spread - 1} in, forward 6 in, down 0.8 in", left_hand: "chest, out {spread - 1} in, forward 6 in, down 3.6 in" },
      { t: 1.2, right_hand: "chest, out {spread - 1} in, forward 6 in, down 3.6 in", left_hand: "chest, out {spread - 1} in, forward 6 in, down 0.8 in" },
      { t: 1.45, right_hand: "chest, out {spread - 1} in, forward 6 in, down 0.8 in", left_hand: "chest, out {spread - 1} in, forward 6 in, down 3.6 in" },
      { t: 1.7, right_hand: "chest, out {spread - 1} in, forward 6 in, down 2.2 in", left_hand: "chest, out {spread - 1} in, forward 6 in, down 2.2 in", look: "player", face: "beaming" },
      { t: 2.2 }, { t: 3, right_hand: "waist height, in {6 - spread} in, forward 5 in", left_hand: "waist height, in {6 - spread} in, forward 5 in", head_tilt: 0, face: "happy" }] },
  { name: "show_item", group: "Reach and handle", label: "Show you something", says: "proudly holds up what she has to show you", seconds: 2.6, face: "happy",
    props: [{ id: "$item", hold: "right" }],
    keys: [{ t: 0, pose: "stand", look: "player", right_hand: "waist height, in 2.5 in, forward 4.5 in", left_hand: "hip, up 1 in, forward 0.5 in" },
      { t: 0.7, right_hand: "chest, out 3.5 in, forward 7 in, down 2 in", elbows: "out", face: "beaming", head_tilt: 5 },
      { t: 1.8 }, { t: 2.6, right_hand: "waist height, in 2.5 in, forward 4.5 in", elbows: null, head_tilt: 0, face: "happy" }] },
  // ---------------------------------------------------------------- with him
  { name: "wave", group: "With him", label: "Wave", says: "a friendly wave", seconds: 1.8, face: "happy",
    keys: [{ t: 0, pose: "stand", look: "player" },
      { t: 0.45, right_hand: "eye height, out 4 in, forward 2 in" },
      { t: 0.75, right_hand: "eye height, out 1 in, forward 3 in" }, { t: 1.05, right_hand: "eye height, out 5 in, forward 2 in" },
      { t: 1.35, right_hand: "eye height, out 1 in, forward 3 in" }, { t: 1.8, pose: "stand" }] },
  { name: "blow_kiss", group: "With him", label: "Blow a kiss", says: "kisses her fingertips and blows the kiss to you", seconds: 1.8, face: "kiss",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.5, right_hand: "mouth, forward 2 in, out 3 in, down 0.6 in" }, { t: 0.7 },
      { t: 1.1, right_hand: "chin, forward 6 in, out 5 in, down 1 in", face: "wink", lean: 3 }, { t: 1.8, pose: "stand", face: "happy" }] },
  { name: "hug", group: "With him", label: "Hug", says: "puts her arms round your neck and hugs you", seconds: 2.8, face: "happy",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.5, right_hand: "player.shoulder", left_hand: "player.shoulder", look: "player" },
      { t: 1.0, right_hand: "player.neck, out 2 in", left_hand: "player.neck, out 2 in", tiptoe: 1, lean: 6, press: "player", face: "bashful", head_tilt: 4 },
      { t: 1.9 }, { t: 2.2, right_hand: "player.shoulder, out 3 in, down 3 in", left_hand: "player.shoulder, out 3 in, down 3 in", tiptoe: 0, lean: 2, head_tilt: 0 }, { t: 2.8, pose: "stand", face: "happy" }] },
  { name: "kiss", group: "With him", label: "Kiss (on tiptoe)", says: "goes up on tiptoe, hands behind her back, for a kiss", seconds: 2.6, face: "kiss",
    keys: [{ t: 0, pose: "stand", look: "player", face: "happy" }, { t: 0.7, pose: "hands_behind", tiptoe: 1, lean: 5, look: "player_eyes", face: "kiss" },
      { t: 1.9 }, { t: 2.6, pose: "stand", look: "player", face: "bashful" }] },
  { name: "curtsy", group: "With him", label: "Curtsy", says: "a small, shy curtsy", seconds: 1.6, face: "bashful",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.12, grab: { right: true, left: true } },
      { t: 0.4, right_hand: "hip height, out 5 in, up 1 in", left_hand: "hip height, out 5 in, up 1 in", right_foot: "behind left heel", look: "player",
        tight: { right_hand: "hip height, out 1.6 in, up 0.6 in, forward 0.4 in", left_hand: "hip height, out 1.6 in, up 0.6 in, forward 0.4 in" } },
      { t: 0.9, knees: 35, lean: 10, head_tilt: -8, look: "floor" },
      { t: 1.35, grab: { right: false, left: false } },
      { t: 1.6, pose: "stand", right_foot: "home", face: "happy", look: "player" }] },
  { name: "nod_yes", group: "With him", label: "Nod yes", says: "nods yes", seconds: 1.2, face: "happy",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.25, nod: 14 }, { t: 0.45, nod: -2 }, { t: 0.7, nod: 12 }, { t: 1.2, nod: 0 }] },
  { name: "shake_no", group: "With him", label: "Shake her head no", says: "shakes her head", seconds: 1.3, face: "pouty",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.25, shake: 18 }, { t: 0.5, shake: -18 }, { t: 0.75, shake: 14 }, { t: 1.0, shake: -8 }, { t: 1.3, shake: 0 }] },
  { name: "beckon", group: "With him", label: "Beckon (come here)", says: "beckons you over with a curl of her finger", seconds: 2.0, loop: true, face: "flirty",
    keys: [{ t: 0, pose: "stand", look: "player", right_hand: "chest height, out 2 in, forward 7 in", left_hand: "hip, up 1 in, forward 0.5 in", hips: { shift: 0.8 } },
      { t: 0.5, right_hand: "chest height, out 2 in, forward 4 in, up 1 in" }, { t: 1.0, right_hand: "chest height, out 2 in, forward 7 in" },
      { t: 1.5, right_hand: "chest height, out 2 in, forward 4 in, up 1 in" }] },
  { name: "shy_sway", group: "With him", label: "Shy sway", says: "hands behind her back, swaying shyly", seconds: 3, loop: true, face: "bashful",
    keys: [{ t: 0, pose: "hands_behind", look: "player", twist: 8, head_tilt: 5 }, { t: 1.5, twist: -8, head_tilt: -4, look: "floor" }] },
  // ---------------------------------------------------------------- housework (mimed until props, phase 7)
  { name: "stir_bowl", group: "Housework", label: "Stir a mixing bowl", says: "stirs a mixing bowl cradled in her arm", seconds: 1.6, loop: true, face: "happy",
    props: [{ id: "mixing_bowl", hold: "left" }, { id: "wooden_spoon", hold: "right" }],
    // round 1b: hands further apart (the left hand cradles the bowl's far side, the right stirs from higher up)
    keys: [{ t: 0, pose: "stand", elbows: "out", look: "left_hand", left_hand: "waist height, in 3 in, forward 5 in", right_hand: "waist height, up 2 in, in 3 in, forward 6 in" },
      { t: 0.4, right_hand: "waist height, up 2 in, in 4.2 in, forward 7 in" }, { t: 0.8, right_hand: "waist height, up 2 in, in 3.4 in, forward 8 in" },
      { t: 1.2, right_hand: "waist height, up 2 in, in 2.4 in, forward 7 in" }] },
  // round 1c: the saucepan stands on the stove top in the middle of a burner (it was on the old stand-in pot, near her
  // tummy); her hand circles above it holding the spoon near its end ("forward" here = further onto the stove)
  { name: "stir_pot", group: "Housework", label: "Stir a pot on the stove", says: "stirs a pot on the stove (from behind)", seconds: 1.6, loop: true, room: ["stove"], face: "happy",
    props: [{ id: "saucepan", steps: [{ t: 0, at: "stove, left 1.5 in, forward 3 in, down 3.6 in" }] }, { id: "wooden_spoon", hold: "right", aim: "saucepan" }],
    keys: [{ t: 0, pose: "stand", turn: 180, look: "down", left_hand: "counter_top, out 4 in", right_hand: "stove, left 1.5 in, forward 1.8 in, up 5 in", lean: 6 },
      { t: 0.4, right_hand: "stove, left 2.7 in, forward 3 in, up 5 in" }, { t: 0.8, right_hand: "stove, left 1.5 in, forward 4.2 in, up 5 in" }, { t: 1.2, right_hand: "stove, left 0.3 in, forward 3 in, up 5 in" }] },
  { name: "wipe_counter", group: "Housework", label: "Wipe the counter", says: "wipes the counter in circles (from behind)", seconds: 2, loop: true, room: ["counter"], face: "neutral",
    props: [{ id: "dishcloth", hold: "right" }],
    keys: [{ t: 0, pose: "stand", turn: 180, look: "down", left_hand: "counter_top, out 5 in", right_hand: "counter_top, right 1 in", lean: 8 },
      { t: 0.5, right_hand: "counter_top, right 4 in, back 1.5 in" }, { t: 1.0, right_hand: "counter_top, right 1 in, back 3 in" }, { t: 1.5, right_hand: "counter_top, left 2 in, back 1.5 in" }] },
  { name: "dust", group: "Housework", label: "Dust (feather duster)", says: "dusts a shelf beside her with quick little flicks", seconds: 1.6, loop: true, face: "happy",
    props: [{ id: "duster", hold: "right" }],
    keys: [{ t: 0, pose: "stand", look: "player", head_tilt: -4, right_hand: "shoulder height, out 5 in, forward 4 in", left_hand: "hip, up 1 in, forward 0.5 in" },
      { t: 0.4, right_hand: "shoulder height, out 8 in, forward 3 in, up 1 in" }, { t: 0.8, right_hand: "shoulder height, out 5 in, forward 4 in" },
      { t: 1.2, right_hand: "shoulder height, out 8 in, forward 3 in, down 1 in" }] },
  { name: "sweep", group: "Housework", label: "Sweep the floor", says: "sweeps the floor with a broom", seconds: 1.8, loop: true, face: "neutral",
    props: [{ id: "broom", hold: "both" }],
    // round 1b: hand places picked so the gap between her hands stays nearly the same through the stroke
    // (it changed by 4 in, so her upper hand slid up and down the handle)
    keys: [{ t: 0, pose: "stand", look: "floor", elbows: "out", right_hand: "hip height, in 5 in, forward 7 in", left_hand: "waist height, up 3 in, in 4 in, forward 6 in", lean: 8, twist: 4 },
      { t: 0.9, right_hand: "hip height, in 4 in, forward 8 in", left_hand: "waist height, up 2 in, in 5 in, forward 7 in", twist: -4 }] },
  { name: "sew", group: "Housework", label: "Sew (embroidery hoop)", says: "sits sewing an embroidery hoop in her lap", seconds: 2, loop: true, start: "sit", room: ["chair"], face: "down",
    props: [{ id: "embroidery_hoop", hold: "left" }, { id: "needle_thread", hold: "right" }],
    // round 1b: the needle hand stays in front of the fabric (it dipped behind it); her left hand holds the hoop's rim
    keys: [{ t: 0, pose: "sit", left_hand: "lap, left 3 in, forward 3 in, up 1 in", right_hand: "lap, right 1 in, forward 5.2 in, up 2.8 in", look: "lap" },
      { t: 0.6, right_hand: "lap, right 1 in, forward 5.2 in, up 5.2 in" }, { t: 1.0 }, { t: 1.6, right_hand: "lap, right 1.5 in, forward 5.2 in, up 2.8 in" }] },
  { name: "knit", group: "Housework", label: "Knit", says: "sits knitting", seconds: 1.2, loop: true, start: "sit", room: ["chair"], face: "down",
    props: [{ id: "yarn_ball", steps: [{ t: 0, at: "lap, left 3.5 in, forward 1 in", side: "left" }] }, { id: "knitting_needle", key: "needleR", hold: "right" }, { id: "knitting_needle", key: "needleL", hold: "left" }, { id: "knitting", hold: "both" }],
    keys: [{ t: 0, pose: "sit", left_hand: "lap, left 1.5 in, forward 4 in, up 3 in", right_hand: "lap, right 1.5 in, forward 4 in, up 3 in", look: "lap" },
      { t: 0.3, right_hand: "lap, right 0.5 in, forward 5 in, up 3.5 in" }, { t: 0.6, right_hand: "lap, right 1.5 in, forward 4 in, up 3 in" },
      { t: 0.9, left_hand: "lap, left 0.5 in, forward 5 in, up 3.5 in" }, { t: 1.2, left_hand: "lap, left 1.5 in, forward 4 in, up 3 in" }] },
  // ---------------------------------------------------------------- reactions (the approved reaction poses, now moving)
  { name: "jump_joy", group: "Reactions", label: "Jump for joy", says: "jumps up with her arms in the air", seconds: 1.4, face: "beaming",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.3, knees: 45, lean: 8, right_hand: "waist height, out 3 in", left_hand: "waist height, out 3 in" },
      { t: 0.55, knees: 0, lean: 0, hips: { up: 3 }, air: true, right_hand: "above_head height, out 3 in", left_hand: "above_head height, out 3 in", ease: "out" },
      { t: 0.8, hips: {}, air: false, ease: "in" }, { t: 0.95, knees: 30 }, { t: 1.4, pose: "stand" }] },
  { name: "surprised", group: "Reactions", label: "Surprised (hands to mouth)", says: "gasps with her hands to her mouth", seconds: 1.6, face: "surprised",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.3, elbows: "front", right_hand: "chin, forward 1.8 in, down 0.4 in, out 0.3 in", left_hand: "chin, forward 2.2 in, down 0.6 in, out 0.3 in", lean: -4, ease: "snappy", right_foot: "step back 2 in" },
      { t: 1.2 }, { t: 1.6, lean: -4 }] },
  { name: "pouty", group: "Reactions", label: "Pouty (arms crossed)", says: "crosses her arms and pouts, looking away", seconds: 1.6, face: "pouty",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.3, elbows: "out", right_hand: "waist height, in 3 in, forward 4 in", left_hand: "waist height, in 3 in, forward 4.5 in" },
      { t: 0.6, pose: "arms_crossed", hips: { shift: 1 }, look: "left", head_tilt: 6, twist: 6 },
      { t: 1.6 }] },
  { name: "flowers", group: "Reactions", label: "Smell the flowers", says: "holds the flowers to her chest and smells them", seconds: 2.6, face: "happy",
    props: [{ id: "bouquet", steps: [{ t: 0, hold: "both" }, { t: 0.3, hold: "right" }, { t: 2.3, hold: "both" }] }],
    keys: [{ t: 0, pose: "stand", look: "player", elbows: "out", right_hand: "waist height, in 5.5 in, forward 5.5 in, up 0.6 in", left_hand: "waist height, in 5 in, forward 5 in" },
      // the hand swings out in front first and comes up to her face from there (straight up it cut across her bust,
      // and the pushes made the arm speed up and wobble); it keeps moving through the swing-out point
      { t: 0.5, right_hand: "chest height, in 2 in, forward 7.5 in", ease: "in" },
      { t: 0.9, ease: "out", right_hand: "chin, forward 3.5 in, down 4 in", left_hand: "bust_r, down 3.4 in, forward 2.4 in, out 1.2 in", look: "floor", face: "blink", head_tilt: 4 },
      { t: 1.7 }, { t: 2.1, right_hand: "chest height, in 2 in, forward 7.5 in", ease: "in" }, { t: 2.6, ease: "out", right_hand: "waist height, in 5.5 in, forward 5.5 in, up 0.6 in", left_hand: "waist height, in 5 in, forward 5 in", look: "player", face: "beaming", head_tilt: 0 }] },
  { name: "chocolates", group: "Reactions", label: "Chocolates (delighted)", says: "holds the box of chocolates and bounces on her toes", seconds: 2, face: "beaming",
    props: [{ id: "chocolate_box", hold: "both" }],
    keys: [{ t: 0, pose: "stand", look: "player", elbows: "out", right_hand: "waist height, in {6 - spread} in, forward 6 in", left_hand: "waist height, in {6 - spread} in, forward 6 in" },
      { t: 0.5, look: "floor", face: "happy" }, { t: 0.8, tiptoe: 1, look: "player", face: "beaming" }, { t: 1.1, tiptoe: 0 }, { t: 1.4, tiptoe: 1 }, { t: 2.0, tiptoe: 0 }] },
  { name: "twirl", group: "Reactions", label: "Twirl", says: "twirls round once with one arm up", seconds: 1.8, face: "happy",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.35, right_hand: "rest", left_hand: "rest", bones: TWIRL_ARMS },
      { t: 0.6, turn: 90, right_foot: "home", look: "ahead" }, { t: 0.85, turn: 180, left_foot: "home" }, { t: 1.1, turn: 270, right_foot: "home" },
      { t: 1.35, turn: 360, left_foot: "home", look: "player" }, { t: 1.45, bones: TWIRL_ARMS }, { t: 1.8, pose: "stand", turn: 360, right_foot: "home" }] },
  { name: "sway_dance", group: "Reactions", label: "Sway dance (side steps)", says: "a happy little side-to-side dance, stepping right then left", seconds: 2.4, loop: true, face: "happy",
    keys: [
      { t: 0, pose: "stand", look: "player", right_hand: CHEST_OUT, left_hand: CHEST_OUT },
      { t: 0.6, right_foot: "step right 5 in", step_span: [0, 0.6], hips: { shift: -2.4, down: 0.4 }, side_lean: 3, head_tilt: -5,
        right_hand: "shoulder height, out 5 in, forward 3 in", left_hand: "chest height, out 1 in, forward 5 in" },
      { t: 1.2, left_foot: "step right 5 in", step_span: [0, 0.6], hips: { shift: -5, down: 0 }, side_lean: 0, head_tilt: 0, right_hand: CHEST_OUT, left_hand: CHEST_OUT },
      { t: 1.8, left_foot: "step left 5 in", step_span: [0, 0.6], hips: { shift: -2.6, down: 0.4 }, side_lean: -3, head_tilt: 5,
        left_hand: "shoulder height, out 5 in, forward 3 in", right_hand: "chest height, out 1 in, forward 5 in" },
      { t: 2.4, right_foot: "step left 5 in", step_span: [0, 0.6], hips: { shift: 0, down: 0 }, side_lean: 0, head_tilt: 0, right_hand: CHEST_OUT, left_hand: CHEST_OUT }] },
  // ---------------------------------------------------------------- her clothes (phase 5: hands that hold the cloth)
  { name: "lift_hem", group: "Clothes", label: "Lift her skirt a little", says: "takes the sides of her skirt and lifts the hem a little, shyly", seconds: 3, face: "bashful",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.15, grab: { right: true, left: true } },
      { t: 0.9, right_hand: "belly height, out 3.5 in, forward 1.5 in", left_hand: "belly height, out 3.5 in, forward 1.5 in", head_tilt: 6, look: "floor",
        tight: { right_hand: "hip height, down 3.5 in, out 3 in, forward 1.2 in", left_hand: "hip height, down 3.5 in, out 3 in, forward 1.2 in" } },
      { t: 1.9, look: "player", face: "flirty" }, { t: 2.5, pose: "stand" }, { t: 2.8, grab: { right: false, left: false } }] },
  { name: "lift_hem_high", group: "Clothes", label: "Lift her skirt up high", says: "gathers her skirt in both hands and lifts it up to her waist, blushing (a pencil skirt she rolls up instead; only at Head over heels, otherwise just to mid-thigh)",
    seconds: 3.6, face: "bashful", tier: 3, hike: "waist",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.15, grab: { right: true, left: true } },
      { t: 0.7, right_hand: "belly height, out 4 in, forward 2 in", left_hand: "belly height, out 4 in, forward 2 in", look: "floor", head_tilt: 6,
        tight: { right_hand: "hip height, down 3.5 in, out 3 in, forward 1.2 in", left_hand: "hip height, down 3.5 in, out 3 in, forward 1.2 in" } },
      { t: 1.4, right_hand: "waist height, up 1.5 in, out 4.5 in, forward 3 in", left_hand: "waist height, up 1.5 in, out 4.5 in, forward 3 in", elbows: "out", look: "player", face: "flirty",
        tight: { right_hand: "hip height, up 1.4 in, out 2.6 in, forward 1.2 in", left_hand: "hip height, up 1.4 in, out 2.6 in, forward 1.2 in", elbows: null } },
      { t: 2.6, right_hand: "waist height, up 1.5 in, out 4.5 in, forward 3 in", left_hand: "waist height, up 1.5 in, out 4.5 in, forward 3 in", elbows: "out",
        tight: { right_hand: "hip height, up 1.4 in, out 2.6 in, forward 1.2 in", left_hand: "hip height, up 1.4 in, out 2.6 in, forward 1.2 in", elbows: null } },
      { t: 3.2, pose: "stand" }, { t: 3.5, grab: { right: false, left: false } }] },
  { name: "skirt_swish", group: "Clothes", label: "Swish her skirt", says: "holds out her skirt and swishes it side to side", seconds: 2.7, face: "happy",
    keys: [{ t: 0, pose: "stand", look: "player", grab: { right: true, left: true } },
      { t: 0.3, right_hand: "hip height, out 5 in, up 1 in", left_hand: "hip height, out 5 in, up 1 in" },
      { t: 0.9, twist: 14, hips: { shift: 1.2 }, right_hand: "hip height, out 5 in, forward 3 in", left_hand: "hip height, out 5 in, back 2 in" },
      { t: 2.1, twist: -14, hips: { shift: -1.2 }, right_hand: "hip height, out 5 in, back 2 in", left_hand: "hip height, out 5 in, forward 3 in" },
      { t: 2.7, twist: 0, hips: { shift: 0 }, right_hand: "hip height, out 5 in, up 1 in", left_hand: "hip height, out 5 in, up 1 in" }] },
  { name: "smooth_skirt", group: "Clothes", label: "Smooth her skirt (sitting)", says: "smooths her skirt down over her knees", seconds: 2.2, start: "sit", room: ["chair"], face: "neutral",
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 0.4, right_hand: "thigh, forward 0.5 in", left_hand: "thigh, forward 0.5 in", look: "floor" },
      { t: 0.55, grab: { right: true, left: true } }, { t: 1.4, right_hand: "knee, up 1.5 in", left_hand: "knee, up 1.5 in", elbows: "out" },
      { t: 1.5, grab: { right: false, left: false } }, { t: 1.85, right_hand: "thigh, forward 0.5 in", left_hand: "thigh, forward 0.5 in", elbows: "out" },
      { t: 2.2, pose: "sit_lap", look: "player" }] },
  // ---------------------------------------------------------------- poses
  { name: "model_A", group: "Poses", label: "Pose: hand behind her head", says: "poses with one hand on her hip and one behind her head", seconds: 3, loop: true, face: "flirty",
    keys: [{ t: 0, pose: "model_A", look: "player" }, { t: 1.5, hips: { shift: 1.1 }, side_lean: -4, head_tilt: 8 }] },
  { name: "model_B", group: "Poses", label: "Pose: hands on hips", says: "poses with both hands on her hips", seconds: 3, loop: true, face: "happy", feet0: { R: [0, 1.5] },
    keys: [{ t: 0, pose: "hands_on_hips", look: "player", hips: { shift: -1 }, side_lean: 2 }, { t: 1.5, hips: { shift: -1.3 }, head_tilt: -4 }] },
  { name: "stretch", group: "Poses", label: "Stretch (arms up)", says: "stretches her arms up high", seconds: 2.4, face: "sleepy",
    keys: [{ t: 0, pose: "stand", look: "player" }, { t: 0.45, right_hand: "shoulder height, out 7 in, forward 1 in", left_hand: "shoulder height, out 7 in, forward 1 in" }, { t: 0.9, right_hand: "high height, in 1 in, back 1 in", left_hand: "high height, in 1 in, back 1 in", tiptoe: 1, lean: -4, look: "up" },
      { t: 1.5 }, { t: 2.4, pose: "stand", face: "happy", look: "player" }] },
  // ---------------------------------------------------------------- phase 8 round 2: the lead-up scenes (the approved 8 Dec scene art)
  // scene: true lets the skirt go past the everyday limits (the game only plays these inside the gated lead-ups).
  // Key fields: flip 0..1 (back of a full skirt flipped up over her hips), roll 0..1 (skirt rolled to her waist),
  // hair "up" (gathered off her shoulders), shoulders "R"/"both" (dress slipped off her shoulder). Non-looping scene
  // moves hold their last frame until the fade.
  ...[["counter", 0, 48], ["table", 3.6, 36]].flatMap(([where, up, lean]) => {
    const R = `counter_top, right 4 in, forward 2 in${up ? `, up ${up} in` : ""}`, L = `counter_top, left 4 in, forward 2 in${up ? `, up ${up} in` : ""}`;
    const room = where === "counter" ? ["counter"] : [];
    return [
      { name: "bend_" + where, group: "Scenes", label: `Bend over the ${where} (lead-up)`, says: `turns her back to him, hesitates, then leans forward over the ${where} with her palms flat on it`,
        seconds: 2.8, room, face: "bashful", scene: true,
        keys: [{ t: 0, pose: "stand", turn: 180, look: "ahead" },
          { t: 0.8, lean: lean * 0.3, look: "down", right_hand: "waist height, in 2 in, forward 5 in", left_hand: "waist height, in 2 in, forward 5 in", elbows: "out" },
          { t: 1.3, lean: lean * 0.3 },                     // a shy little pause before she leans right over
          { t: 2.2, lean, right_hand: R, left_hand: L, elbows: null }, { t: 2.8, lean }] },
      { name: "hike_" + where, group: "Scenes", label: `Flip her skirt up (over the ${where})`, says: `bent over the ${where}, reaches back and, blushing, flips her skirt up over her hips`,
        seconds: 3.2, room, face: "bashful", scene: true,
        keys: [{ t: 0, pose: "stand", turn: 180, look: "down", lean, right_hand: R, left_hand: L, flip: 0 },
          { t: 0.9, lean, right_hand: "seat_side, out 2 in, forward 1.5 in", twist: -10 },
          { t: 1.1, lean, flip: 0.05 },
          { t: 2.0, lean, right_hand: "waist, out 2 in, back 1 in", twist: -6, flip: 1 },
          { t: 2.7, lean, right_hand: R, twist: 0, look: "aside" }, { t: 3.2, lean, flip: 1 }] }];
  }),
  // sitting on the counter: the seated pose drawn up on the counter's edge (the game lifts her: perch_up), feet off the floor
  { name: "perch_up", group: "Scenes", label: "Lifted onto the counter", says: "is lifted up onto the kitchen counter and sits on its edge, holding his shoulders",
    seconds: 1.8, face: "surprised", scene: true, rise: [0.35, 1.15],
    keys: [{ t: 0, pose: "stand", look: "player" },
      { t: 0.45, right_hand: "shoulder height, out 2 in, forward 5 in", left_hand: "shoulder height, out 2 in, forward 5 in", elbows: "out", tiptoe: 1, look: "player" },
      { t: 1.25, pose: "sit_lap", sit: "seat", right_hand: "thigh, forward 1.5 in", left_hand: "thigh, forward 1.5 in", tiptoe: 0 },
      { t: 1.8, pose: "sit_lap", face: "bashful" }] },
  { name: "perch_down", group: "Scenes", label: "Hop down off the counter", says: "slides down off the counter onto her feet",
    seconds: 1.4, face: "bashful", start: "sit", scene: true, rise: [0.2, 1.0], riseDown: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 0.5, right_hand: "thigh, forward 1 in", left_hand: "thigh, forward 1 in", lean: 10 },
      { t: 1.1, pose: "stand", lean: 2 }, { t: 1.4, lean: 0 }] },
  { name: "perch", group: "Scenes", label: "Sit on the counter", says: "sits on the edge of the counter, knees together, hands in her lap, very pink",
    seconds: 4, loop: true, start: "sit", room: ["chair"], face: "bashful", scene: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 2, bones: { chest: { flex: -1.4 } }, head_tilt: 4 }] },
  { name: "part_knees", group: "Scenes", label: "Knees parted (on the counter)", says: "lets him part her knees, her skirt rolled up to her waist, hands resting on her knees",
    seconds: 2.6, start: "sit", room: ["chair"], face: "bashful", scene: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player", roll: 0 },
      { t: 0.7, elbows: "out", look: "aside", head_tilt: 4 },
      { t: 1.8, right_foot: "step right 1.6 in", left_foot: "step left 1.6 in", step_lift: 0, right_hand: "thigh, up 1.4 in, forward 3.4 in, out 0.4 in", left_hand: "thigh, up 1.4 in, forward 3.4 in, out 0.4 in", elbows: null, roll: 1 },
      { t: 2.6, look: "player", head_tilt: 5, roll: 1 }] },
  // the strap: her dress slips off her right shoulder (her left hand eases it down), bodice rolled to the top of her bra
  { name: "strap", group: "Scenes", label: "Slip her dress off one shoulder", says: "shyly slides her dress off her right shoulder, down to the top of her bra",
    seconds: 2.8, face: "bashful", scene: true,
    keys: [{ t: 0, pose: "stand_B", look: "player" },
      { t: 0.8, right_hand: "shoulder, forward 1.2 in, in 0.3 in", elbows: "out", look: "aside" },
      { t: 1.3, right_hand: "shoulder, down 3 in, out 0.8 in, forward 1 in", shoulders: "R" },
      { t: 2.2, pose: "stand_B", elbows: null, look: "player" }, { t: 2.8 }] },
  // kneeling, she gathers her hair up off her shoulders and ties it back (hands far back behind her head)
  { name: "tie_hair", group: "Scenes", label: "Tie her hair up (kneeling)", says: "kneeling, gathers her hair up off her shoulders and ties it back, glancing up at him",
    seconds: 2.6, start: "kneel", face: "bashful", scene: true,
    keys: [{ t: 0, pose: "kneel", look: "player" },
      { t: 0.6, right_hand: "chin height, out 3 in, forward 3 in", left_hand: "chin height, out 3 in, forward 3 in", elbows: "out" },
      { t: 1.1, right_hand: "ear, back 0.5 in", left_hand: "ear, back 0.5 in", elbows: "out", head_tilt: -4 },
      { t: 1.35, hair: "up" },
      { t: 1.7, right_hand: "behind_head", left_hand: "behind_head", elbows: "out", head_tilt: 0 }, { t: 2.6 }] },
  // afterwards: a soft glow, standing shyly (after_B: her dress still off her shoulders, bra showing; day dresses only)
  { name: "after_glow", group: "Scenes", label: "Afterwards (glowing)", says: "stands with her hands clasped, flushed and glowing, a little dishevelled",
    seconds: 4, loop: true, face: "glow",
    keys: [{ t: 0, pose: "stand_B", look: "player", head_tilt: 3 }, { t: 2, bones: { chest: { flex: -1.6 } }, head_tilt: 5 }] },
  // ---------------------------------------------------------------- phase 8 round 3: tease dance, strip rummy, undress beats (approved 8 Dec art)
  // tease dance: hands behind her head, hips rocking side to side, feet planted (the approved tease_sway frames, v2: hips read as swaying)
  { name: "tease_sway", group: "Scenes", label: "Tease dance (hips swaying)", says: "dances slowly for him, hands behind her head, hips rocking side to side, blushing",
    seconds: 2.6, loop: true, face: "bashful", scene: true,
    keys: [{ t: 0, pose: "stand", look: "player", right_hand: "behind_head", left_hand: "behind_head", elbows: "out", right_foot: "planted", left_foot: "planted",
        hips: { shift: 1.6, down: 0.35 }, side_lean: -2.5, head_tilt: 5 },
      { t: 0.65, hips: { shift: 0, down: 0.1 }, side_lean: 0, head_tilt: 0, look: "player" },
      { t: 1.3, hips: { shift: -1.6, down: 0.35 }, side_lean: 2.5, head_tilt: -5, look: "player" },
      { t: 1.95, hips: { shift: 0, down: 0.1 }, side_lean: 0, head_tilt: 0 },
      { t: 2.6, hips: { shift: 1.6, down: 0.35 }, side_lean: -2.5, head_tilt: 5 }] },
  // then she draws the side of her skirt up her thigh with her left hand, the right still behind her head (day dresses;
  // the game uses hands-on-hips for nightwear, like the approved art). Everyday skirt limits: mid-thigh, never higher.
  { name: "tease_hem", group: "Scenes", label: "Tease: skirt drawn up her thigh", says: "keeps one hand behind her head and, very shyly, draws the side of her skirt up her thigh",
    seconds: 3.2, face: "bashful",
    keys: [{ t: 0, pose: "stand", look: "player", right_hand: "behind_head", left_hand: "behind_head", elbows: "out", right_foot: "planted", left_foot: "planted",
        hips: { shift: 1.6, down: 0.35 }, side_lean: -2.5, head_tilt: 5 },
      { t: 0.7, left_hand: "rest", hips: { shift: 1.2, down: 0.3 } },
      { t: 0.85, grab: { left: true } },
      { t: 2.0, left_hand: "waist height, up 0.5 in, out 4.4 in, forward 2 in", look: "player", head_tilt: 7,
        tight: { left_hand: "hip height, down 3.5 in, out 3 in, forward 1.2 in" } },
      { t: 2.7, look: "player" }, { t: 3.2 }] },
  // strip rummy: sitting on the couch, her cards fanned in both hands low in front of her (the approved cards pose)
  { name: "rummy_cards", group: "Scenes", label: "Strip rummy: holding her cards", says: "sits on the couch holding her hand of cards low in front of her, peeking at him over them",
    seconds: 4, loop: true, start: "sit", room: ["chair"], face: "flirty", scene: true,
    props: [{ id: "playing_cards", hold: "both" }],
    keys: [{ t: 0, pose: "sit_lap", look: "player", elbows: "out", right_hand: "lap, up 2.6 in, forward 3.4 in, left 0.5 in", left_hand: "lap, up 2.6 in, forward 3.4 in, right 0.5 in" },
      { t: 1.4, look: "player", head_tilt: 4 }, { t: 2.6, look: "player", head_tilt: 0, bones: { chest: { flex: -1.2 } } }, { t: 4, bones: { chest: { flex: 0 } } }] },
  // ordinary games at the dining table (24 Dec): the table's edge hides everything below her bust, so her hands work above it
  { name: "table_cards", group: "Scenes", label: "At the table: holding her cards", says: "sits at the table holding her hand of cards up in front of her, looking them over",
    seconds: 4, loop: true, start: "sit", room: ["chair"], face: "neutral", scene: true,
    props: [{ id: "playing_cards", hold: "both" }],
    keys: [{ t: 0, pose: "sit_lap", look: "player", elbows: "out", right_hand: "belly, up 5.5 in, forward 7 in, left 0.5 in", left_hand: "belly, up 5.5 in, forward 7 in, right 0.5 in" },
      { t: 1.4, head_tilt: 4 }, { t: 2.6, head_tilt: 0, bones: { chest: { flex: -1.2 } } }, { t: 4, bones: { chest: { flex: 0 } } }] },
  // her left hand comes round her side, over the table's edge (the game lays it over the table: tablehand.js), slides the
  // checker (the game moves it between 0.85 and 1.25 s) and goes back to her lap the same way
  { name: "table_move", group: "Scenes", label: "At the table: moves a checker", says: "reaches over the board and moves one of her checkers",
    seconds: 2.1, start: "sit", room: ["chair"], face: "neutral", scene: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 0.4, elbows: "out", left_hand: "belly, up 7 in, out 5 in, forward 6 in", look: "player", head_tilt: 3 },
      { t: 0.8, left_hand: "belly, out 3 in, forward 7 in", lean: 3, nod: 3 }, { t: 1.25, left_hand: "belly, forward 7 in, down 0.5 in", lean: 3, nod: 3 },
      { t: 1.65, left_hand: "belly, up 7 in, out 5 in, forward 6 in", lean: 0, nod: 0, head_tilt: 0 }, { t: 2.1, pose: "sit_lap", look: "player" }] },
  { name: "table_cheer", group: "Scenes", label: "At the table: claps", says: "sits at the table and claps her hands, delighted",
    seconds: 2.2, start: "sit", room: ["chair"], face: "beaming", scene: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player" },
      { t: 0.45, elbows: "out", right_hand: "belly, up 7 in, out 2.4 in, forward 7 in", left_hand: "belly, up 7 in, out 2.4 in, forward 7 in", head_tilt: 4 },
      { t: 0.63, right_hand: "belly, up 7 in, out 0.6 in, forward 7 in", left_hand: "belly, up 7 in, out 0.6 in, forward 7 in" }, { t: 0.81, right_hand: "belly, up 7 in, out 2.4 in, forward 7 in", left_hand: "belly, up 7 in, out 2.4 in, forward 7 in" },
      { t: 0.99, right_hand: "belly, up 7 in, out 0.6 in, forward 7 in", left_hand: "belly, up 7 in, out 0.6 in, forward 7 in" }, { t: 1.17, right_hand: "belly, up 7 in, out 2.4 in, forward 7 in", left_hand: "belly, up 7 in, out 2.4 in, forward 7 in" },
      { t: 1.35, right_hand: "belly, up 7 in, out 0.6 in, forward 7 in", left_hand: "belly, up 7 in, out 0.6 in, forward 7 in" }, { t: 1.6, head_tilt: 0 }, { t: 2.2, pose: "sit_lap", look: "player" }] },
  // after losing a hand: she sets her cards face down on her knee, wriggles out of the piece shyly, then picks them up again
  { name: "rummy_shed", group: "Scenes", label: "Strip rummy: takes a piece off", says: "sets her cards down, blushing, slips the piece off and puts it aside, then picks her cards back up",
    seconds: 2.4, start: "sit", room: ["chair"], face: "bashful", scene: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player" }, { t: 0.6, lean: 3, look: "player", head_tilt: 6, right_hand: "thigh, forward 2.5 in, out 0.4 in", left_hand: "thigh, forward 2.5 in, out 0.4 in" },
      { t: 1.5, lean: 4, right_hand: "thigh, forward 1.5 in", left_hand: "thigh, forward 1.5 in", look: "player" }, { t: 2.4, pose: "sit_lap", lean: 0, look: "player" }] },
  // the last hand (person 19 Dec, card: "bra off, both arms crossed"): she folds both arms across her chest, and only then
  // does her bra come off (key field bra: "off", sticky), unhooked under her arms. The crossed arms are fixed joint angles
  // (searched so the no-nipple check repaints nothing; the forearms overlap on purpose, one in front of the other). Holds until the fade.
  { name: "rummy_last", group: "Scenes", label: "Strip rummy: the last hand", says: "lost the last hand: she crosses both arms over her chest and slips her bra off underneath them, scarlet",
    seconds: 3.2, start: "sit", room: ["chair"], face: "bashful", scene: true,
    keys: [{ t: 0, pose: "sit_lap", look: "player" },
      { t: 0.6, left_hand: "rest", right_hand: "rest", head_tilt: 6, bones: { upperarmL: RUMMY_ARMS_MID.upperarmL, forearmL: RUMMY_ARMS_MID.forearmL, chest: RUMMY_ARMS_MID.chest, upperarmR: { flex: 20, abd: 0, twist: 87 }, forearmR: { flex: 70 } } },
      { t: 1.0, bones: { upperarmL: RUMMY_ARMS.upperarmL, forearmL: RUMMY_ARMS.forearmL, upperarmR: RUMMY_ARMS_MID.upperarmR, forearmR: RUMMY_ARMS_MID.forearmR } },
      { t: 1.5, bones: RUMMY_ARMS, armSep: 0.05 },      // (person 20 Dec) an edge where one forearm crosses the other, once they are crossed
      { t: 2.0, look: "player", head_tilt: 4 },
      { t: 2.6, bra: "off" }, { t: 3.2 }] },
  // the undress beats (approved undress_1 / undress_A / undress_B): her dress slips off both shoulders, then she holds the
  // neckline at the top of her bust (A), or holds it there with one forearm across her chest (B). The 3D body's no-nipple
  // check sets how low the neckline may go (OFF_Y_BOTH), so A and B share the line. Hold until the fade.
  { name: "undress_slip", group: "Scenes", label: "Undress: off both shoulders", says: "shyly eases her dress off both shoulders and holds it up at her bust",
    seconds: 3.4, face: "bashful", scene: true,
    keys: [{ t: 0, pose: "stand_B", look: "player" },
      { t: 1.0, right_hand: "shoulder, down 1 in, forward 2.2 in", left_hand: "shoulder, down 1 in, forward 2.2 in", elbows: "out", look: "player" },
      { t: 1.7, right_hand: "shoulder, down 3 in, out 0.6 in, forward 1 in", left_hand: "shoulder, down 3 in, out 0.6 in, forward 1 in", shoulders: "slip" },
      { t: 2.6, right_hand: "bust, down 0.4 in, out 1.6 in, forward 1.4 in", left_hand: "bust, down 0.4 in, out 1.6 in, forward 1.4 in", elbows: null, look: "player" }, { t: 3.4 }] },
  { name: "undress_A", group: "Scenes", label: "Undress: holding the neckline", says: "lets the dress fall a little lower, holding the neckline at her bust, peeking up at him",
    seconds: 2.4, face: "flirty", scene: true,
    keys: [{ t: 0, pose: "stand_B", look: "player", right_hand: "bust, down 0.4 in, out 1.6 in, forward 1.4 in", left_hand: "bust, down 0.4 in, out 1.6 in, forward 1.4 in", shoulders: "slip" },
      { t: 0.5, look: "player", head_tilt: 5 },
      { t: 1.3, right_hand: "bust, up 1.6 in, out 0.6 in, forward 1.6 in", left_hand: "bust, up 1.6 in, out 0.6 in, forward 1.6 in", shoulders: "both" },
      { t: 2.0, look: "player" }, { t: 2.4 }] },
  { name: "undress_B", group: "Scenes", label: "Undress: forearm across her chest", says: "lets the dress fall a little lower and holds it there with her forearm across her chest, blushing",
    seconds: 2.6, face: "bashful", scene: true,
    keys: [{ t: 0, pose: "stand_B", look: "player", right_hand: "bust, down 0.4 in, out 1.6 in, forward 1.4 in", left_hand: "bust, down 0.4 in, out 1.6 in, forward 1.4 in", shoulders: "slip" },
      { t: 0.6, left_hand: "rest", look: "player", head_tilt: 5 },
      { t: 1.4, right_hand: "bust_l, up 1.4 in, forward 1.8 in", shoulders: "both" },
      { t: 2.1, look: "player" }, { t: 2.6 }] },
]);
// ---------------------------------------------------------------- phase 8 round 4b (21 Dec): her things, fetched when he asks
// She walks to where a thing is kept, turns to the furniture behind her, takes it (put_down's reach, in reverse),
// turns back, carries it while she walks, and puts it back the same way. Both hands for most things; one hand
// (her right, left arm swinging) for a record. Turning keys = turn_around / turn_front; reach keys = put_down's.
const HOLD2 = { elbows: "out", right_hand: "waist height, in {6 - spread} in, forward 5 in", left_hand: "waist height, in {6 - spread} in, forward 5 in" };
const HOLD1 = { right_hand: "waist height, in 2.5 in, forward 4.5 in" };
const TURN_AWAY = [[0.35, 45, "right_foot"], [0.7, 95, "left_foot"], [1.05, 145, "right_foot"], [1.4, 180, "left_foot"]];
const TURN_BACK = [[0.35, 135, "left_foot"], [0.7, 85, "right_foot"], [1.05, 35, "left_foot"], [1.4, 0, "right_foot"]];
function turnKeys(at, list, extra) { return list.map(([t, turn, foot], i) => Object.assign({ t: +(at + t).toFixed(2), turn, [foot]: "home" }, i === 1 ? extra : {})); }
function takeUp(hands) {
  const two = hands === "both", hold = two ? HOLD2 : HOLD1;
  const reach = two ? { right_hand: "counter_top, right {spread - 2.3} in", left_hand: "counter_top, left {spread - 2.3} in" } : { right_hand: "counter_top, right 2 in" };
  return { name: two ? "take_up" : "take_up_one", group: "Reach and handle", label: two ? "Take something off the furniture behind her" : "Take something off the furniture (one hand)",
    says: "turns to the table behind her, picks something up and turns back to you with it", seconds: 4.6, room: ["counter"], face: "neutral",
    // the thing shows in her hands from the moment they close on it (the room's own art of it goes at that moment too)
    props: [{ id: "$item", steps: [{ t: 0, hide: true }, { t: 2.3, hold: hands }] }],
    keys: [{ t: 0, pose: "stand", look: "player" }].concat(turnKeys(0, TURN_AWAY, { look: "ahead" }), [
      { t: 1.6, right_foot: "home" },
      Object.assign({ t: 2.2, lean: 10, look: "down" }, reach), { t: 2.45 },
      Object.assign({ t: 2.95, lean: 0, look: "ahead" }, hold)], turnKeys(2.95, TURN_BACK, { look: "player" }), [{ t: 4.6, left_foot: "home", look: "player" }]) };
}
function putBack(hands) {
  const two = hands === "both", hold = two ? HOLD2 : HOLD1;
  const reach = two ? { right_hand: "counter_top, right {spread - 2.3} in", left_hand: "counter_top, left {spread - 2.3} in" } : { right_hand: "counter_top, right 2 in" };
  return { name: two ? "put_back" : "put_back_one", group: "Reach and handle", label: two ? "Put something back on the furniture behind her" : "Put something back (one hand)",
    says: "turns round and puts the thing back where it's kept, then turns back to you", seconds: 4.6, room: ["counter"], face: "neutral",
    // set down at 2.3 s; from 2.5 s the room's own art of it shows again
    props: [{ id: "$item", steps: [{ t: 0, hold: hands }, { t: 2.3, drop: true }, { t: 2.5, hide: true }] }],
    keys: [Object.assign({ t: 0, pose: "stand", look: "player" }, hold)].concat(turnKeys(0, TURN_AWAY, { look: "ahead" }), [
      { t: 1.6, right_foot: "home" },
      Object.assign({ t: 2.2, lean: 10, look: "down" }, reach), { t: 2.45 },
      { t: 2.95, lean: 0, look: "ahead", right_hand: "rest", left_hand: "rest", elbows: null }], turnKeys(2.95, TURN_BACK, { look: "player" }), [{ t: 4.6, left_foot: "home", pose: "stand", look: "player" }]) };
}
// carrying while she walks: the walk's legs and hips; the holding hand(s) stay where hold_item(_both) has them
function carryWalk(base, hands) {
  const w = JM.byName[base], two = hands === "both", hold = two ? HOLD2 : HOLD1;
  const keys = w.keys.map(k => { const n = Object.assign({}, k, hold);
    if (k.bones) { n.bones = Object.assign({}, k.bones); delete n.bones.upperarmR; delete n.bones.forearmR; if (two) { delete n.bones.upperarmL; delete n.bones.forearmL; } if (!Object.keys(n.bones).length) delete n.bones; }
    return n; });
  return Object.assign({}, w, { name: base.replace("walk_", "carry_") + (two ? "" : "_one"), label: w.label + (two ? ", carrying something" : ", carrying something in one hand"),
    says: w.says + ", carrying something", keys, props: [{ id: "$item", hold: hands }] });
}
// hanging the wash (22 Dec, second version): small moves the game strings together at the clothesline (washStep in game.js):
// she takes a piece out of the basket beside her, carries it to its place on the line, pegs it up, and later takes it down
// and drops it back in the basket. The hanging piece on the line is room art; in her hands it's the bundle "wash_bundle".
// 45 = three-quarters toward the basket (screen right, like walk_left), 180 = facing the line, 315 = walking back along it.
const WASH_HOLD = { elbows: "out", right_hand: "waist height, in 1.2 in, forward 5 in", left_hand: "waist height, in 1.2 in, forward 5 in" };
const washArms = (r, l) => ({ upperarmR: { flex: r[0], abd: r[1], twist: r[2] }, upperarmL: { flex: l[0], abd: l[1], twist: l[2] }, forearmR: { flex: r[3] }, forearmL: { flex: l[3] } });
// (she stands a little to the right of the piece and reaches over to it, so you see it hanging from her hands, not hidden behind her)
const W_R = [156, -30, -15, 14], W_L = [148, 13, 15, 26], W_RIN = [152, -30, -20, 8], W_LIN = [148, 6, 15, 24];      // right / left arm: at its end of the piece, or slid in to its peg
const WASH_UP = washArms(W_R, W_L), WASH_PEG_R = washArms(W_RIN, W_L), WASH_PEG_L = washArms(W_R, W_LIN), WASH_FRONT = washArms([80, -28, -10, 24], [64, 14, 15, 50]);
const WASH_HELD = washArms([16, -2, 25, 74], [16, -2, 25, 74]);
const WASH_REST = { upperarmR: { flex: 6, abd: 6 }, upperarmL: { flex: 6, abd: 6 }, forearmR: { flex: 12 }, forearmL: { flex: 12 } };
const BASKET = d => ({ right_hand: `shin height, in 1.2 in, forward ${d} in`, left_hand: `shin height, in 1.2 in, forward ${d} in` });
function washBasket(take) {
  const stoop = [Object.assign({ t: 0.7, turn: 62, knees: 45, lean: 48, look: "floor" }, { right_hand: "thigh height, in 1.2 in, forward 9 in", left_hand: "thigh height, in 1.2 in, forward 9 in" }), Object.assign({ t: 1.1, turn: 66, knees: 82, lean: 74, look: "floor" }, BASKET(11)), Object.assign({ t: 1.4 }, BASKET(11))];
  return { name: take ? "wash_take" : "wash_drop", group: "Housework", fps: 12, label: take ? "Take a piece out of the wash basket" : "Drop a piece into the wash basket",
    says: take ? "bends down to the wash basket and takes a wet piece out" : "bends down and drops the dry wash into the basket", seconds: 2.4, face: "neutral",
    props: [{ id: "wash_bundle", steps: take ? [{ t: 0, hide: true }, { t: 1.2, hold: "both" }] : [{ t: 0, hold: "both" }, { t: 1.2, hide: true }] }],
    keys: [Object.assign({ t: 0, pose: "stand", turn: 45, look: "ahead" }, take ? {} : WASH_HOLD)].concat(stoop,
      [Object.assign({ t: 2.05, turn: 45, knees: 4, lean: 0, look: "ahead" }, take ? WASH_HOLD : { right_hand: "rest", left_hand: "rest" }), { t: 2.4 }]) };
}
JM.add([washBasket(true), washBasket(false),
  // her hands are on the piece all the way: it hangs between them (10 px either side of its middle) as they come up to the
  // line, one hand and then the other slides in to push its peg on, and only then does she let go (drawWash in game.js)
  { name: "wash_clip", group: "Housework", fps: 12, label: "Peg a piece on the line", says: "lifts the wash up to the clothesline and pegs it, one end and then the other", seconds: 4.2, room: ["shelf"], face: "neutral",
    props: [{ id: "wash_bundle", steps: [{ t: 0, hold: "both" }, { t: 0.5, hide: true }] }],
    keys: [Object.assign({ t: 0, pose: "stand", turn: 180, look: "ahead" }, WASH_HOLD),
      { t: 0.5, right_hand: null, left_hand: null, elbows: null, bones: WASH_FRONT, look: "up" },
      { t: 1.2, tiptoe: 1, bones: WASH_UP, look: "up" }, { t: 1.5, bones: WASH_UP }, { t: 1.8, bones: WASH_PEG_L }, { t: 2.05, bones: WASH_PEG_L },
      { t: 2.35, bones: WASH_UP }, { t: 2.65, bones: WASH_PEG_R }, { t: 2.9, bones: WASH_PEG_R }, { t: 3.4, tiptoe: 0, bones: WASH_FRONT, look: "ahead" }, { t: 3.9, bones: WASH_REST }, { t: 4.2 }] },
  { name: "wash_unpin", group: "Housework", fps: 12, label: "Take a piece off the line", says: "reaches up, unpegs the dry wash and gathers it in", seconds: 4.2, room: ["shelf"], face: "neutral",
    props: [{ id: "wash_bundle", steps: [{ t: 0, hide: true }, { t: 3.4, hold: "both" }] }],
    keys: [{ t: 0, pose: "stand", turn: 180, look: "ahead", bones: WASH_REST }, { t: 0.5, bones: WASH_FRONT, look: "up" }, { t: 1.1, tiptoe: 1, bones: WASH_UP, look: "up" },
      { t: 1.4, bones: WASH_PEG_L }, { t: 1.65, bones: WASH_PEG_L }, { t: 1.95, bones: WASH_UP }, { t: 2.25, bones: WASH_PEG_R }, { t: 2.5, bones: WASH_PEG_R }, { t: 2.75, bones: WASH_UP },
      { t: 3.3, tiptoe: 0, bones: WASH_FRONT, look: "ahead" }, { t: 3.8, bones: WASH_HELD }, { t: 4.2 }] },
]);
// turning on the spot between two of those, with or without the bundle: wash_turn_<from>_<to>[_h], little steps of at most 50 degrees
JM.add([[45, 180], [180, 45], [180, 315], [315, 180], [45, 315], [315, 45], [45, 0], [0, 45], [315, 360], [0, -45]].flatMap(([a, b]) => [false, true].map(h => {
  const n = Math.ceil(Math.abs(b - a) / 50), hold = h ? WASH_HOLD : {}, keys = [Object.assign({ t: 0, pose: "stand", turn: a, look: "ahead" }, hold)];
  for (let i = 1; i <= n; i++) keys.push({ t: +(i * 0.32).toFixed(2), turn: Math.round(a + (b - a) * i / n), [(i % 2) === (b > a ? 1 : 0) ? "right_foot" : "left_foot"]: "home" });
  keys.push({ t: +(n * 0.32 + 0.2).toFixed(2), left_foot: "home", right_foot: "home" });
  return { name: `wash_turn_${a}_${b}${h ? "_h" : ""}`, group: "Housework", fps: 12, label: "Turn at the clothesline", says: "turns round by the clothesline", seconds: +(n * 0.32 + 0.3).toFixed(2), face: "neutral",
    props: h ? [{ id: "wash_bundle", hold: "both" }] : undefined, keys };
})));
// her elbows stay up above the table's edge and her forearms slope down onto the cloth, so no part of her goes through the
// table; fwd 0..1 = how far the cloth has been fed, up = her hands lifted off it to reach back
const SEW = (fwd, up) => ({ bones: { upperarmR: { flex: 14 + 14 * fwd, abd: -6, twist: 30 }, upperarmL: { flex: 14 + 14 * fwd, abd: -6, twist: 30 }, forearmR: { flex: 66 - 20 * fwd + 8 * up }, forearmL: { flex: 66 - 20 * fwd + 8 * up } } });
JM.add([
  // the cloth on the table is a prop, so her hands lie on it and her lap is behind it; the game draws that strip over the table
  // she feeds it along (hands slide forward, the machine runs), then lifts her hands back for the next bit (the machine waits)
  { name: "sew_guide", group: "Housework", label: "Sew at her machine", says: "sits at her sewing machine, both hands guiding the cloth under the needle", seconds: 3.2, loop: true, start: "sit", room: ["chair"], face: "neutral",
    props: [{ id: "sewing_cloth", steps: [{ t: 0, at: "table, back 5.4 in, down 4 in" }] }],
    keys: [Object.assign({ t: 0, pose: "sit", lean: 5, look: "table, up 6 in" }, SEW(0, 0)), Object.assign({ t: 2.1, lean: 6.5, ease: "both" }, SEW(1, 0)),
      Object.assign({ t: 2.45 }, SEW(0.7, 1)), Object.assign({ t: 2.8, lean: 5 }, SEW(0, 0.7)), Object.assign({ t: 3.05 }, SEW(0, 0)), Object.assign({ t: 3.2 }, SEW(0, 0))] },
]);
// ---- home upgrades (22 Dec): the television, the hi-fi, the vanity and the stand mixer
JM.add([
  // she watches the set (to her left = your right): settles, leans in a little at the good part, a hand to her mouth, then easy again
  { name: "watch_tv", group: "At home", label: "Watch television", says: "sits watching the television, leaning in at the good parts", seconds: 7, loop: true, start: "sit", room: ["chair"], face: "happy",
    keys: [{ t: 0, pose: "sit_lap", look: "left" }, { t: 1.6, bones: { chest: { flex: -1.4 } }, head_tilt: 3 }, { t: 2.8, lean: 4, look: "left", head_tilt: 0 },
      { t: 3.8, lean: 5, face: "beaming" }, { t: 5.0, lean: 4 }, { t: 6.2, lean: 0, pose: "sit_lap", look: "left", face: "happy" }, { t: 7, pose: "sit_lap", look: "left" }] },
  // at the vanity (the game turns her to the mirror): long strokes down her right side
  { name: "brush_hair", group: "At home", label: "Brush her hair", says: "sits brushing her hair in long, slow strokes", seconds: 2.8, loop: true, start: "sit", room: ["chair"], face: "happy",
    props: [{ id: "hairbrush", hold: "right" }],
    keys: [{ t: 0, pose: "sit_lap", look: "ahead", elbows: "out", right_hand: "ear, up 1.5 in, out 1.9 in, forward 0.5 in" },
      { t: 1.3, right_hand: "shoulder, up 3 in, out 1.2 in, forward 0.5 in", head_tilt: -5, ease: "both" },
      { t: 1.8, right_hand: "shoulder, up 3 in, out 4.4 in, forward 1 in", head_tilt: -2 },
      { t: 2.8, right_hand: "ear, up 1.5 in, out 1.9 in, forward 0.5 in", head_tilt: 0 }] },
  // at the stand mixer (to her right on the counter): one hand on its head, the other steadying herself on the counter
  { name: "use_mixer", group: "At home", label: "Run the stand mixer", says: "stands at the counter minding the stand mixer (from behind)", seconds: 3, loop: true, room: ["counter"], face: "happy",
    keys: [{ t: 0, pose: "stand", turn: 180, look: "right", left_hand: "counter_top, out 3 in", right_hand: "counter_top, right 9 in, up 13 in", lean: 4 },
      { t: 1.0, lean: 6, look: "right", head_tilt: 4 }, { t: 1.6, right_hand: "counter_top, right 9 in, up 13.6 in" }, { t: 2.2, lean: 5 }, { t: 3, lean: 4, head_tilt: 0, right_hand: "counter_top, right 9 in, up 13 in" }] },
  // at the hi-fi (chest high, on the console radio): she sets the record down and lowers the needle
  { name: "play_record", group: "At home", label: "Put on a record", says: "puts a record on the hi-fi and lowers the needle (from behind)", seconds: 3.6, face: "happy", room: ["shelf"],
    keys: [{ t: 0, pose: "stand", turn: 180, look: "ahead" }, { t: 0.7, right_hand: "chest height, in 1 in, forward 9 in", left_hand: "chest height, in 1 in, forward 9 in", look: "down" },
      { t: 1.5, right_hand: "chest height, in 1 in, forward 9 in, down 1 in", left_hand: "chest height, in 1 in, forward 9 in, down 1 in" },
      { t: 2.2, right_hand: "shoulder height, in 1 in, forward 9 in", left_hand: "chest height, in 1 in, forward 8 in, down 1 in" }, { t: 2.9, right_hand: "chest height, in 1.5 in, forward 9 in" }, { t: 3.6, pose: "stand", look: "ahead" }] },
]);
JM.add([takeUp("both"), takeUp("right"), putBack("both"), putBack("right")]
  .concat(["walk_toward", "walk_away", "walk_left", "walk_right"].flatMap(b => [carryWalk(b, "both"), carryWalk(b, "right")])));
})(typeof window !== "undefined" ? window : globalThis);
