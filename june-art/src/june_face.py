"""June's facial expressions, drawn on top of the locked front view.

The locked look is never touched: an expression is rendered by taking the locked
sprite, wiping only the face features (eyes, brows, cheeks, mouth) back to bare
skin inside the face box, and drawing new features there. "neutral" is the
locked face exactly (checked by lint_expressions.py).

Each expression is a small recipe:
  eyes  -> eye shape (same for both eyes unless "eye_l"/"eye_r" is given)
  brows -> brow rows, inner end to outer end (None = no brow pixel there)
  mouth -> mouth shape
  blush -> cheek blush size
Every shape is a little pixel grid. Columns are absolute canvas columns.

Run:  PYTHONPATH=. python3 june_face.py OUT.png   (quick preview strip)
"""
import sys
import june_front as J

R = J.RAMPS
HR, IR, LP, WH, SK, BL = (R[k] for k in ("hair", "iris", "lip", "white", "skin", "blush"))
CX = int(J.CX)                      # 42; the face mirrors across x = 41.5
EY = 20 + J.HY                      # 22: top row of the open eye
FACE_BOX = (32, 15, 53, 33)         # x0, y0, x1, y1 (exclusive): the only pixels an expression may change

COL = {"L": HR[0], "w": WH[1], "W": WH[2], "v": WH[0],
       "0": IR[0], "1": IR[1], "2": IR[2], "3": IR[3],
       "k": SK[3], "j": SK[4],
       "m": LP[0], "n": LP[1], "o": LP[2], "q": LP[3],
       "t": WH[1], "T": WH[2], "r": BL[1], "p": BL[2], "P": BL[3]}

# ------------------------------------------------------------------ eyes
# 5 columns (the eye body) from viewer-left to viewer-right,
# rows from EY-1 (lash row, 21) downward. The body is translated, not mirrored, for
# the left eye, so the light always comes from the upper left. "flick" is the row of
# the winged-liner pixel just outside the outer corner (mirrored per side), or None.
EYES = {
    "open":    dict(rows=["LLLLL", "wW01w", "v122v", ".233."], flick=EY - 2),        # the locked eye
    "smile":   dict(rows=[".LLL.", "L...L"], flick=EY - 1),                            # closed happy arc  ^
    "down":    dict(rows=[".....", "LLLLL", "v101v", ".223."], flick=EY - 1),          # lids lowered, looking down
    "lidded":  dict(rows=[".kkk.", "LLLLL", "wW01w", ".233."], flick=EY - 1),          # half-lidded, still looking at you
    "aside":   dict(rows=[".....", "LLLLL", "01wwv", "23..."], flick=EY - 1),          # glancing away to the side, lid lowered
    "teary":   dict(rows=["LLLLL", "wW01w", "v1W2v", "W233W"], flick=EY - 2),          # big wet eyes, puppy look
    "worried": dict(rows=["LLLLL", "W01ww", "122wv", ".33.."], flick=EY - 2),          # anxious (v2): open, darting to the side
    "wide":    dict(rows=["LLLLL", "vwwwv", "wW01w", "v122v", ".233."], flick=EY - 3, top=EY - 2),  # surprised (v2): lid raised a row, white above the normal iris
    "closed":  dict(rows=[".....", "L...L", ".LLL."], flick=EY),                       # soft closed lids  u
    "sleepy":  dict(rows=[".....", ".kkk.", "LLLLL", ".222."], flick=EY + 1),          # heavy lids, a sliver of iris
    "shut":    dict(rows=[".....", ".....", "LLLLL"], flick=EY + 1),                   # tight shut (yawn)
}
EYE_X = {"l": 35, "r": 44}          # first column of each eye body
FLICK_X = {"l": 34, "r": 49}

# ------------------------------------------------------------------ brows
# rows for the 5 brow columns, inner end first (right brow x45..49, left x38..34)
BROWS = {
    "rest":    [EY - 5, EY - 5, EY - 5, EY - 5, EY - 4],     # the locked brow
    "lifted":  [EY - 5, EY - 5, EY - 5, EY - 5, None],
    "cross":   [EY - 3, EY - 4, EY - 4, EY - 5, None],       # inner ends pulled down: pouty
    "worried": [EY - 5, EY - 5, EY - 4, EY - 4, None],       # inner ends up: bashful, puppy pout
    "anxious": [EY - 5, EY - 4, EY - 4, EY - 3, None],       # v2: steep, inner ends up, sits on bare skin
    "relaxed": [EY - 4, EY - 4, EY - 4, EY - 4, None],       # lower, soft
}

# ------------------------------------------------------------------ mouths
# grids over columns 38..46, starting at row MY-1 (28); MY = 29 is the lip line
MY = 27 + J.HY
MOUTHS = {
    "grin":   ["m.......m", ".nnnnnnn.", "...oqo..."],                                 # wide closed smile
    "beam":   ["m.......m", ".nnnnnnn.", "..mTTTm..", "...oqo..."],                    # open smile, teeth
    "small":  ["..m...m..", "...nnn...", "........."],                                # small shy smile
    "pout":   [".........", "...nnn...", "..moqom.."],                                 # pushed-out lips
    "wobbly": [".........", "...nn..n.", "..n..nn.."],                                 # wavy, unsure
    "tight":  [".........", "..mnnnm..", "........."],                                 # pressed flat line
    "smirk":  ["........m", "..mnnnn..", "...ooq..."],                                 # one corner up
    "tongue": [".m.....m.", "..nnnnn..", "....qo..."],                    # cheeky tongue tip
    "flirt":  [".m.....m.", "..nnnnn..", "...oqo..."],                                 # full, glossy smile
    "o":      ["...nnn...", "..nmmmn..", "...oqo..."],                                 # small O
    "kiss":   [".........", "...mnm...", "...nqn..."],                                 # puckered
    "yawn":   ["...nnn...", "..nmmmn..", "..nmmmn..", "...oqo..."],                    # tall O
    "soft":   [".........", "...nnn...", "....o...."],                                 # relaxed, slightly parted
    "gentle": [".m.....m.", "..nonnn..", "...oqo..."],                                 # the locked mouth, redrawn
    "grimace": [".........", "..nnnnn..", "..TtTtT..", "..mnnnm.."],                   # v2: clenched "eek" teeth
    "bite":   [".........", "..mnnnm..", "....T...."],                                 # v2: biting her lower lip
    # 8 Dec (wake-up lead-up): her mouth opening wide, three frames. New shapes only; nothing locked changes.
    # v2 (the person: v1 looked inhuman): subtle, her own lip shape, parting a little at a time
    "open1":  [".........", "...nnn...", "...omo...", "........."],                    # lips just parted
    "open2":  [".........", "...nnn...", "..nmmmn..", "...oqo..."],                    # a soft open O
    "open3":  [".........", "...nnn...", "..nmmmn..", "..nmmmn..", "...oqo..."],       # open a little wider
}

# ------------------------------------------------------------------ cheeks
SMILES = {"gentle", "grin", "beam", "small", "tongue", "flirt", "smirk"}


def blush(img, size, bare, lift=0):
    """size: 0 none, 1 the locked blush, 2 rosy, 3 deep (bashful).
    lift: rows to raise it; smiling faces raise it 1 (v2 note: cheeks rise in a smile)."""
    for cx in (36, 47):
        if size == 1:
            cells = {(0, 0): "r", (1, 0): "p", (-1, 0): "p", (0, 1): "p"}
        elif size == 2:
            cells = {(0, 0): "r", (1, 0): "r", (-1, 0): "p", (2, 0): "p", (0, 1): "p", (1, 1): "p"}
        elif size == 3:
            cells = {(dx, dy): ("r" if dy == 0 and dx in (-1, 0, 1) else "p")
                     for dy in (-1, 0, 1) for dx in (-2, -1, 0, 1, 2) if abs(dx) + abs(dy) < 3}
        else:
            cells = {}
        for (dx, dy), ch in cells.items():
            x = cx + (dx if cx > CX else -dx)        # mirrored across the face
            q = (x, 27 + dy - lift)
            if bare.get(q) in SK:
                img[q] = COL[ch]


# ------------------------------------------------------------------ expressions
SWEAT = [((49, 17), "T"), ((49, 18), "3")]     # a little drop at her temple

# eye_l/eye_r: viewer's left/right eye. "letter": A is my recommendation.
EXPRESSIONS = {
    "neutral":   {"A": dict(locked=True, label="Gentle smile (her locked face)"),
},
    "happy":     {"A": dict(eyes="open", brows="lifted", mouth="grin", blush=2, label="Wide closed smile, rosy"),
                  "B": dict(eyes="smile", brows="lifted", mouth="grin", blush=2, label="Smiling eyes, closed smile")},
    "beaming":   {"A": dict(eyes="smile", brows="lifted", mouth="beam", blush=2, label="Eyes shut, open grin"),
                  "B": dict(eyes="open", brows="lifted", mouth="beam", blush=2, label="Eyes open, open grin")},
    "bashful":   {"A": dict(eyes="down", brows="worried", mouth="small", blush=3, label="Eyes down, deep blush"),
                  "B": dict(eyes="aside", brows="worried", mouth="small", blush=3, label="Glancing away, deep blush")},
    "pouty":     {"A": dict(eyes="aside", brows="cross", mouth="pout", blush=2, label="Hmph: looks away, pout"),
                  "B": dict(eyes="teary", brows="worried", mouth="pout", blush=1, label="Puppy eyes, pout")},
    "anxious":   {"A": dict(eyes="worried", brows="anxious", mouth="grimace", blush=0, extra=SWEAT, label="Eek: darting eyes, sweat drop"),
                  "B": dict(eyes="down", brows="anxious", mouth="pout", blush=0, extra=SWEAT, label="Eyes down, pouty frown")},   # v3: frown from pouty (was lip bite)
    "wink":      {"A": dict(eye_l="open", eye_r="smile", brows="rest", mouth="tongue", blush=1, label="Wink, tongue tip"),
                  "B": dict(eye_l="open", eye_r="smile", brows="rest", mouth="smirk", blush=1, label="Wink, smirk")},
    "flirty":    {"A": dict(eyes="lidded", brows="rest", mouth="flirt", blush=2, label="Half-lidded, glossy smile"),
                  "B": dict(eye_l="lidded", eye_r="lidded", brows="rest", mouth="smirk", blush=1, label="Half-lidded, smirk")},
    "surprised": {"A": dict(eyes="wide", brows="lifted", mouth="o", blush=0, label="Wide eyes, small O"),
                  "B": dict(eyes="wide", brows="lifted", mouth="yawn", blush=1, label="Wide eyes, big O")},
    "kiss":      {"A": dict(eyes="closed", brows="relaxed", mouth="kiss", blush=2, label="Eyes closed, puckered"),
                  "B": dict(eye_l="open", eye_r="smile", brows="rest", mouth="kiss", blush=2, label="Wink, puckered")},
    "sleepy":    {"A": dict(eyes="sleepy", brows="relaxed", mouth="soft", blush=1, label="Heavy lids, soft mouth"),
                  "B": dict(eyes="shut", brows="relaxed", mouth="yawn", blush=1, label="Yawning")},
}
ORDER = list(EXPRESSIONS)

# APPROVED 7 Dec 2026 (review v2 picks: 1B 2A 3B 4A 5B with the pout frown, 6B 7B 8A 9A 10A 11A)
CHOSEN = dict(neutral="A", happy="B", beaming="A", bashful="B", pouty="A", anxious="B",
              wink="B", flirty="B", surprised="A", kiss="A", sleepy="A")


def face(name, dress=True):
    """June wearing her approved version of expression `name`."""
    return render(name, CHOSEN[name], dress=dress)
NAMES = {"neutral": "Neutral", "happy": "Happy", "beaming": "Beaming", "bashful": "Bashful", "pouty": "Pouty",
         "anxious": "Anxious", "wink": "Teasing wink", "flirty": "Flirty", "surprised": "Surprised",
         "kiss": "Kiss face", "sleepy": "Sleepy"}


def _eye(img, side, shape):
    sh = EYES[shape]
    x0 = EYE_X[side]
    for i, row in enumerate(sh["rows"]):
        for j, ch in enumerate(row):
            if ch != ".":
                img[(x0 + j, sh.get("top", EY - 1) + i)] = COL[ch]
    if sh["flick"] is not None:
        img[(FLICK_X[side], sh["flick"])] = HR[0]


def _brows(img, kind):
    rows = BROWS[kind]
    for i, y in enumerate(rows):
        if y is None:
            continue
        c = HR[5] if i in (0, 4) else HR[4]
        img[(45 + i, y)] = c
        img[(38 - i, y)] = c


def _mouth(img, kind):
    for i, row in enumerate(MOUTHS[kind]):
        for j, ch in enumerate(row):
            if ch != ".":
                img[(38 + j, MY - 1 + i)] = COL[ch]


_cache = {}


def _base(dress):
    """(locked sprite, the same sprite with bare skin where the face features are)"""
    if dress not in _cache:
        full = J.render(J.build(), dress=dress)
        orig = J.face_details
        J.face_details = lambda img, look: None
        try:
            bare = J.render(J.build(), dress=dress)
        finally:
            J.face_details = orig
        x0, y0, x1, y1 = FACE_BOX
        wiped = dict(full)
        for y in range(y0, y1):
            for x in range(x0, x1):
                if (x, y) in bare:
                    wiped[(x, y)] = bare[(x, y)]
        _cache[dress] = (full, wiped)
    return _cache[dress]


def render(name, option="A", dress=True):
    """June in the locked look wearing expression `name` (option A or B)."""
    full, wiped = _base(dress)
    e = EXPRESSIONS[name][option]
    if e.get("locked"):
        return dict(full)
    img = dict(wiped)
    _eye(img, "l", e.get("eye_l", e.get("eyes")))
    _eye(img, "r", e.get("eye_r", e.get("eyes")))
    _brows(img, e["brows"])
    blush(img, e["blush"], wiped, lift=1 if e["mouth"] in SMILES else 0)
    for q, ch in e.get("extra", ()):          # e.g. a sweat drop
        img[q] = COL[ch]
    _mouth(img, e["mouth"])
    # nose stays as locked
    img[(CX, 24 + J.HY)] = SK[3]; img[(CX + 1, 25 + J.HY)] = SK[2]
    return img


def all_options():
    return [(n, o) for n in ORDER for o in EXPRESSIONS[n]]


if __name__ == "__main__":
    from PIL import Image
    out = Image.new("RGBA", (40 * 11 * 6, 40 * 6 * 2), (90, 90, 96, 255))
    for i, n in enumerate(ORDER):
        for j, o in enumerate(("A", "B")):
            if o in EXPRESSIONS[n]:
                im = J.to_image(render(n, o)).crop((22, 6, 62, 46)).resize((240, 240), Image.NEAREST)
                out.alpha_composite(im, (i * 240, j * 240))
    out.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/faces.png")
