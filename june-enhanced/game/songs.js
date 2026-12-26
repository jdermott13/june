// June (Enhanced): what the radio plays (22 Dec). No recordings: each tune is written out as notes and played live by audio.js.
// All instrumental. "June originals" were written for the game; the rest are old tunes whose copyright has long run out.
// Bars are split by "|". A note is NAME+OCTAVE and an optional /beats (1 beat if left out); "-" is a rest.
// Chords: one or more per bar, sharing it equally. form = the sections in order, "section:lead", + adds a harmony line under it.
"use strict";
window.JuneSongs = (() => {
const S = {};
// ---- The Moonlight Hour: slow dances
S.maple = { title: "Maple Street Moon", by: "June original", bpm: 66, meter: 4, feel: "ballad12",
  A: { ch: "C Am | F G7 | C Am | F G7 | C Am | F Fm | C G7 | C",
    mel: "G4 E5/2 D5 | C5/1.5 A4/.5 B4/2 | G4 E5/2 G5 | F5/1.5 E5/.5 D5/2 | G4 E5/2 D5 | A4 C5 Ab4 C5 | E5/2 D5/2 | C5/4" },
  B: { ch: "F Fm | C C7 | D7 | G7", mel: "F5 C5 D5 Ab4 | G4 C5 E5/2 | F#5 E5 D5 C5 | B4/2 D5 F5" },
  form: ["A:tgtr", "A:sax", "B:strings", "A:sax+", "B:strings", "A:tgtr+"] };
S.stay = { title: "Stay a Little Longer", by: "June original", bpm: 88, meter: 4, feel: "foxtrot",
  A: { ch: "FM7 Dm7 | Gm7 C7 | FM7 Dm7 | Gm7 C7 | F7 | BbM7 Bbm6 | FM7 D7 | Gm7 C7 | F6 Dm7 | Gm7 C7",
    mel: "C5/1.5 A4/.5 F4/2 | Bb4/1.5 G4/.5 E4/2 | C5/1.5 D5/.5 A4/2 | G4/1.5 A4/.5 Bb4/2 | A4 C5 Eb5/2 | D5 F5 Db5/2 | C5/1.5 A4/.5 F#4 A4 | Bb4 A4 G4 E4 | F4/4 | -/4" },
  B: { ch: "BbM7 | Bbm6 | Am7 | D7 | Gm7 | G7 | C7 | C7",
    mel: "D5/3 C5 | Db5/3 C5 | C5 E5 C5 A4 | F#4 A4 C5/2 | Bb4/3 A4 | B4/3 A4 | G4 A4 Bb4 C5 | D5/2 E5/2" },
  form: ["A:vibes", "A:vibes", "B:clar", "A:vibes+"] };
S.porch = { title: "Porch Light Waltz", by: "June original", bpm: 118, meter: 3, feel: "waltz",
  A: { ch: "G | G | Em | Em | Am | D7 | G | D7 | G | G | Em | C | Am | D7 | G | G",
    mel: "B4/2 D5 | D5/3 | B4/2 G4 | B4/3 | C5/2 E5 | D5 C5 A4 | B4/3 | A4/3 | B4/2 D5 | G5/3 | G5 F#5 E5 | E5/3 | C5 D5 E5 | F#4 G4 A4 | G4/3 | -/3" },
  B: { ch: "C | C | G | G | A7 | A7 | D7 | D7 | C | Cm | G | E7 | Am | D7 | G | G",
    mel: "E5/2 G5 | E5/3 | D5/2 B4 | G4/3 | C#5/2 E5 | G5/2 E5 | D5/3 | F#5 E5 D5 | E5/2 G5 | Eb5/2 G5 | D5/2 B4 | G#4/2 B4 | C5 B4 A4 | F#4/2 A4 | G4/3 | -/3" },
  form: ["A:strings", "B:clar", "A:strings+"] };
S.aura = { title: "Aura Lee", by: "old song, 1861", bpm: 76, meter: 4, feel: "foxtrot",
  A: { ch: "G | A7 | D7 | G", mel: "D4 G4 F#4 G4 | A4 E4 A4/2 | G4 F#4 E4 F#4 | G4/4" },
  B: { ch: "G B7 | Em G7 | C Cm | G | G E7 | A7 | D7 | G", mel: "B4 B4 B4/2 | B4 B4 B4/2 | B4 A4 G4 A4 | B4/4 | B4 B4 C5 B4 | A4 E4 A4/2 | G4 F#4 B4 A4 | G4/4" },
  form: ["A:tgtr", "A:tgtr", "B:strings", "A:vibes", "A:vibes", "B:tgtr+"] };
// ---- Dance Party: swing, cha-cha, boogie
S.shuffle = { title: "Kitchen Shuffle", by: "June original", bpm: 160, meter: 4, feel: "swing",
  A: { ch: "Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 | Bb7 | Eb6 Ebm6 | Bb6 F7 | Bb6",
    mel: "F4/.5 G4/.5 Bb4 D5 B4 | C5/.5 Bb4/.5 G4 A4/2 | F4/.5 G4/.5 Bb4 D5 F5 | Eb5/.5 D5/.5 C5 A4/2 | D5/.5 F5/.5 Ab5 F5/.5 D5/.5 Bb4 | G4/.5 Bb4/.5 Eb5 Gb5/.5 Eb5/.5 Bb4 | D5 Bb4 C5 A4 | Bb4/2 -/2" },
  B: { ch: "D7 | D7 | G7 | G7 | C7 | C7 | F7 | F7",
    mel: "F#5/1.5 D5/.5 A4 C5 | D5/3 - | F5/1.5 D5/.5 B4 D5 | G5/3 - | E5/1.5 C5/.5 Bb4 C5 | E5/3 - | Eb5 C5 A4 C5 | F5/2 -/2" },
  form: ["A:clar", "A:clar", "B:mute", "A:clar", "A:vibes", "A:mute", "B:clar", "A:clar+"] };
S.saints = { title: "When the Saints Go Marching In", by: "traditional", bpm: 176, meter: 4, feel: "swing",
  A: { ch: "F | F | F | F | F | F | F | C7 | C7 | F | F7 | Bb | Bb | F | F C7 | F",
    mel: "- F4 A4 Bb4 | C5/4 | - F4 A4 Bb4 | C5/4 | - F4 A4 Bb4 | C5/2 A4/2 | F4/2 A4/2 | G4/4 | - A4 A4 G4 | F4/3 F4 | A4/2 C5/2 | C5 Bb4/3 | -/2 A4 Bb4 | C5/2 A4/2 | F4/2 G4/2 | F4/4" },
  form: ["A:mute", "A:clar", "A:sax", "A:mute+"] };
S.chacha = { title: "Cha-Cha at Eight", by: "June original", bpm: 118, meter: 4, feel: "chacha",
  A: { ch: "Am | Am | E7 | E7 | E7 | E7 | Am | Am",
    mel: "A4 C5/.5 B4/.5 A4 E4 | A4/2 -/2 | B4 D5/.5 C5/.5 B4 G#4 | B4/2 -/2 | G#4 B4/.5 A4/.5 G#4 E4 | D5/1.5 C5/.5 B4 G#4 | A4 C5/.5 E5/.5 A5 E5 | C5/.5 B4/.5 A4 -/2" },
  B: { ch: "Dm | Dm | Am | Am | E7 | E7 | Am | A7",
    mel: "F5 D5/.5 E5/.5 F5 A5 | F5/2 D5/2 | E5 C5/.5 D5/.5 E5 A5 | E5/2 C5/2 | D5 B4/.5 C5/.5 D5 E5 | D5/.5 C5/.5 B4 G#4/2 | A4 C5 E5 C5 | A4/2 -/2" },
  form: ["A:mute", "A:mute", "B:clar", "A:mute", "B:strings", "A:mute+"] };
S.icebox = { title: "Icebox Boogie", by: "June original", bpm: 158, meter: 4, feel: "boogie",
  A: { ch: "G7 | G7 | G7 | G7 | C7 | C7 | G7 | G7 | D7 | C7 | G7 | D7",
    mel: "G4/.5 B4/.5 D5 E5 D5 | F5/.5 E5/.5 D5 B4 G4 | G4/.5 B4/.5 D5 E5 D5 | F5/1.5 D5/.5 G4/2 | C5/.5 E5/.5 G5 A5 G5 | Bb5/.5 A5/.5 G5 E5 C5 | G4/.5 B4/.5 D5 E5 D5 | B4 G4 -/2 | A4/.5 C5/.5 D5 F#5 D5 | G4/.5 C5/.5 E5 Bb4 G4 | B4 D5 G4/2 | -/2 D5/.5 C5/.5 A4" },
  B: { ch: "G7 | C7 | G7 | G7 | C7 | C7 | G7 | G7 | D7 | C7 | G7 | G6",
    mel: "D5/.5 D5/.5 - D5/.5 B4/.5 - | E5/.5 E5/.5 - E5/.5 C5/.5 - | D5/.5 D5/.5 - F5/.5 D5/.5 B4 | G4/2 -/2 | E5/.5 E5/.5 - G5/.5 E5/.5 - | Bb4/.5 C5/.5 E5 G5/2 | D5/.5 D5/.5 - F5/.5 D5/.5 B4 | G4/2 -/2 | F#5/1.5 D5/.5 A4/2 | E5/1.5 C5/.5 G4/2 | B4/.5 D5/.5 F5 D5 B4 | G4/2 -/2" },
  form: ["A:piano", "B:sax", "A:sax", "B:tgtr", "A:sax+"] };
// ---- Hometown Favorites
S.sunday = { title: "Back Home Sunday", by: "June original", bpm: 100, meter: 4, feel: "country",
  A: { ch: "D | D | G | D | D | Bm | A7 | A7 | D | D7 | G | Gm | D | A7 | D | D",
    mel: "F#4 A4 A4/2 | D5 A4 F#4/2 | G4 B4 B4 A4 | F#4/4 | F#4 A4 A4/2 | D5 C#5 B4/2 | E4 F#4 G4 B4 | A4/4 | F#4 A4 A4/2 | D5 E5 F#5/2 | E5 D5 B4 G4 | Bb4/4 | A4 D5 F#4 A4 | G4 E4 C#4 E4 | D4/4 | -/4" },
  form: ["A:gtr", "A:clar", "A:gtr+"] };
S.range = { title: "Home on the Range", by: "old song, 1870s", bpm: 104, meter: 3, feel: "waltz",
  A: { ch: "F | F | F7 | Bb | Bb | F | G7 | C7 | C7 | F | F7 | Bb | Bbm | F | C7 | F | F",
    mel: "-/2 C4 | C4 F4 G4 | A4/2 F4/.5 E4/.5 | D4 Bb4 Bb4 | Bb4/2 A4/.5 Bb4/.5 | C5 F4 F4 | F4 E4 F4 | G4/3 | -/2 C4 | C4 F4 G4 | A4/2 F4/.5 E4/.5 | D4 Bb4 Bb4 | Bb4/2 Bb4/.5 Bb4/.5 | A4/1.5 G4/.5 F4 | E4/1.5 F4/.5 G4 | F4/3 | -/3" },
  B: { ch: "F | C7 | F | F | F | G7 | C7 | C7 | F | F7 | Bb | Bbm | F | C7 | F | F",
    mel: "C5/3 | Bb4/1.5 A4/.5 G4 | A4/3 | -/2 C4/.5 C4/.5 | F4 F4 F4 | F4 E4 F4 | G4/3 | -/2 C4 | C4/.5 F4/.5 G4 G4 | A4/2 F4/.5 E4/.5 | D4 Bb4 Bb4 | Bb4/2 Bb4/.5 Bb4/.5 | A4/1.5 G4/.5 F4 | E4/1.5 F4/.5 G4 | F4/3 | -/3" },
  form: ["A:gtr", "B:strings", "A:clar", "B:gtr+"] };
S.clementine = { title: "Oh My Darling, Clementine", by: "old song, 1884", bpm: 112, meter: 3, feel: "waltz",
  A: { ch: "F | F | F | F | C7 | C7 | F | C7 | F",
    mel: "-/2 F4/.5 F4/.5 | F4 C4 A4/.5 A4/.5 | A4 F4 F4/.5 A4/.5 | C5/1.5 C5/.5 Bb4/.5 A4/.5 | G4/2 G4/.5 A4/.5 | Bb4 Bb4 A4/.5 G4/.5 | A4 F4 F4/.5 A4/.5 | G4 C4 E4/.5 G4/.5 | F4/3" },
  form: ["A:gtr", "A:clar", "A:gtr", "A:vibes", "A:strings", "A:gtr+"] };
S.susanna = { title: "Oh! Susanna", by: "old song, 1848", bpm: 176, meter: 4, feel: "country",
  A: { ch: "D | D | D | D | A7 | D | D | D A7 | D",
    mel: "-/3 D4/.5 E4/.5 | F#4 A4 A4/1.5 B4/.5 | A4 F#4 D4/1.5 E4/.5 | F#4 F#4 E4 D4 | E4/3 D4/.5 E4/.5 | F#4 A4 A4/1.5 B4/.5 | A4 F#4 D4/1.5 E4/.5 | F#4 F#4 E4 E4 | D4/4" },
  B: { ch: "G | G | D | A7 | D | D | D A7 | D",
    mel: "G4/2 G4/2 | B4 B4/2 B4 | A4 A4 F#4 D4 | E4/3 D4/.5 E4/.5 | F#4 A4 A4/1.5 B4/.5 | A4 F#4 D4/1.5 E4/.5 | F#4 F#4 E4 E4 | D4/4" },
  form: ["A:gtr", "B:gtr", "A:clar", "B:clar", "A:piano", "B:gtr+"] };
// ---- The Christmas Hour (December only)
S.jingle = { title: "Jingle Bells", by: "old song, 1857", bpm: 176, meter: 4, feel: "swing", bells: 1,
  A: { ch: "G | G | G | C | C | D7 | D7 | G | G | G | G | C | C | D7 | D7 | G",
    mel: "D4 B4 A4 G4 | D4/3 D4/.5 D4/.5 | D4 B4 A4 G4 | E4/4 | E4 C5 B4 A4 | F#4/4 | D5 D5 C5 A4 | B4/4 | D4 B4 A4 G4 | D4/4 | D4 B4 A4 G4 | E4/3 E4 | E4 C5 B4 A4 | D5 D5 D5 D5 | E5 D5 C5 A4 | G4/2 D5/2" },
  B: { ch: "G | G | G | G | C | G | A7 | D7 | G | G | G | G | C | G | D7 | G",
    mel: "B4 B4 B4/2 | B4 B4 B4/2 | B4 D5 G4/1.5 A4/.5 | B4/4 | C5 C5 C5/1.5 C5/.5 | C5 B4 B4 B4/.5 B4/.5 | B4 A4 A4 B4 | A4/2 D5/2 | B4 B4 B4/2 | B4 B4 B4/2 | B4 D5 G4/1.5 A4/.5 | B4/4 | C5 C5 C5/1.5 C5/.5 | C5 B4 B4 B4/.5 B4/.5 | D5 D5 C5 A4 | G4/4" },
  form: ["A:clar", "B:mute", "A:vibes", "B:clar+"] };
S.silent = { title: "Silent Night", by: "old carol, 1818", bpm: 84, meter: 3, feel: "carol",
  A: { ch: "C | C | C | C | G7 | G7 | C | C | F | F | C | C | F | F | C | C | G7 | G7 | C | C | C | G7 | C | C",
    mel: "G4/1.5 A4/.5 G4 | E4/3 | G4/1.5 A4/.5 G4 | E4/3 | D5/2 D5 | B4/3 | C5/2 C5 | G4/3 | A4/2 A4 | C5/1.5 B4/.5 A4 | G4/1.5 A4/.5 G4 | E4/3 | A4/2 A4 | C5/1.5 B4/.5 A4 | G4/1.5 A4/.5 G4 | E4/3 | D5/2 D5 | F5/1.5 D5/.5 B4 | C5/3 | E5/3 | C5 G4 E4 | G4/1.5 F4/.5 D4 | C4/3 | -/3" },
  form: ["A:cel", "A:strings+"] };
S.halls = { title: "Deck the Halls", by: "old carol", bpm: 152, meter: 4, feel: "swing", bells: 1,
  A: { ch: "F | F | C7 F | C7 F | F | F | C7 F | C7 F | C7 | F C7 | F | C | F | F | Bb F | C7 F",
    mel: "C5/1.5 Bb4/.5 A4 G4 | F4 G4 A4 F4 | G4/.5 A4/.5 Bb4/.5 G4/.5 A4/1.5 G4/.5 | F4 E4 F4/2 | C5/1.5 Bb4/.5 A4 G4 | F4 G4 A4 F4 | G4/.5 A4/.5 Bb4/.5 G4/.5 A4/1.5 G4/.5 | F4 E4 F4/2 | G4/1.5 A4/.5 Bb4 G4 | A4/1.5 Bb4/.5 C5 G4 | A4/.5 B4/.5 C5 D5/.5 E5/.5 F5 | E5 D5 C5/2 | C5/1.5 Bb4/.5 A4 G4 | F4 G4 A4 F4 | D5/.5 D5/.5 D5/.5 D5/.5 C5/1.5 Bb4/.5 | A4 G4 F4/2" },
  form: ["A:clar", "A:cel", "A:mute+"] };
S.joy = { title: "Joy to the World", by: "old carol, 1839", bpm: 104, meter: 4, feel: "carol", bells: 1,
  A: { ch: "C | C G7 | F G7 | C | C | C | C | G7 | C F | C G7",
    mel: "C5 B4/.75 A4/.25 G4/1.5 F4/.5 | E4 D4 C4/1.5 G4/.5 | A4/1.5 A4/.5 B4/1.5 B4/.5 | C5/3 C5 | C5/.5 B4/.5 A4/.5 G4/.5 G4/.75 F4/.25 E4/.5 C5/.5 | C5/.5 B4/.5 A4/.5 G4/.5 G4/.75 F4/.25 E4/.5 E4/.5 | E4/.5 E4/.5 E4/.5 E4/.25 F4/.25 G4/1.5 F4/.25 E4/.25 | D4/.5 D4/.5 D4/.5 D4/.25 E4/.25 F4/1.5 E4/.25 D4/.25 | C4/.5 C5 A4/.5 G4/.75 F4/.25 E4/.5 F4/.5 | E4 D4 C4/2" },
  form: ["A:cel", "A:strings", "A:mute+"] };
S.wish = { title: "We Wish You a Merry Christmas", by: "traditional", bpm: 160, meter: 3, feel: "waltz", bells: 1,
  A: { ch: "G | G | C | A7 | D7 | B7 | Em | C D7 | G",
    mel: "-/2 D4 | G4 G4/.5 A4/.5 G4/.5 F#4/.5 | E4 E4 E4 | A4 A4/.5 B4/.5 A4/.5 G4/.5 | F#4 D4 D4 | B4 B4/.5 C5/.5 B4/.5 A4/.5 | G4 E4 D4/.5 D4/.5 | E4 A4 F#4 | G4/2 D4" },
  B: { ch: "G | D7 | A7 | D7 | G D7 | G | C D7 | G",
    mel: "G4 G4 G4 | F#4/2 F#4 | G4 F#4 E4 | D4/2 A4 | B4 A4 G4 | D5 D4 D4/.5 D4/.5 | E4 A4 F#4 | G4/3" },
  form: ["A:cel", "B:clar", "A:mute", "B:strings", "A:clar+"] };
S.auld = { title: "Auld Lang Syne", by: "traditional", bpm: 84, meter: 4, feel: "foxtrot",
  A: { ch: "C7 | F | C7 | F F7 | Bb | F | C7 | Dm C7 | F",
    mel: "-/3 C4 | F4/1.5 F4/.5 F4 A4 | G4/1.5 F4/.5 G4 A4 | F4/1.5 F4/.5 A4 C5 | D5/3 D5 | C5/1.5 A4/.5 A4 F4 | G4/1.5 F4/.5 G4 A4 | F4/1.5 D4/.5 D4 C4 | F4/3 D5" },
  B: { ch: "F | C7 | F F7 | Bb | F | C7 | Dm C7 | F",
    mel: "C5/1.5 A4/.5 A4 F4 | G4/1.5 F4/.5 G4 D5 | C5/1.5 A4/.5 A4 C5 | D5/3 D5 | C5/1.5 A4/.5 A4 F4 | G4/1.5 F4/.5 G4 A4 | F4/1.5 D4/.5 D4 C4 | F4/4" },
  form: ["A:strings", "B:sax", "A:clar", "B:strings+"] };

const STATIONS = [
  { id: "moon", name: "Moonlight Hour", kind: "slow dances", songs: ["maple", "stay", "porch", "aura"] },
  { id: "party", name: "Dance Party", kind: "swing, a cha-cha and a boogie", songs: ["shuffle", "chacha", "saints", "icebox"] },
  { id: "home", name: "Hometown Favorites", kind: "country tunes and old songs", songs: ["sunday", "range", "susanna", "clementine"] },
  { id: "xmas", name: "Christmas Hour", kind: "Christmas carols", songs: ["jingle", "silent", "halls", "joy", "wish"], when: d => d.getMonth() === 11 && d.getDate() <= 26 },
  { id: "newyear", name: "New Year's Hour", kind: "New Year's music", songs: ["auld", "maple", "shuffle", "stay"], when: d => (d.getMonth() === 11 && d.getDate() > 26) || (d.getMonth() === 0 && d.getDate() === 1) },
];
return { SONGS: S, STATIONS, on: d => STATIONS.filter(s => !s.when || s.when(d)) };
})();
