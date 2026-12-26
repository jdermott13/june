# June (Enhanced) research and plan

_12 Dec 2026. The plan June (Enhanced) was built from. Later changes are in docs/DECISIONS.md (for example: welcome home is 5:30 PM, June does not invent props)._

## Summary

June (Enhanced) is feasible. It's the biggest build in this project so far, and it splits cleanly into a brain and a body that can be built one after the other.

- **Her brain** is Claude, reached through the preview's built-in "ask Claude" feature on your own plan. The game describes the scene to her in text and hands her a fixed set of tools (walk, use, say, think, make a move, make a prop). The game's own code enforces every rule, so she can only ask for things the rules allow.
- **Her body** becomes a 3D jointed skeleton dressed in the same smooth shaded forms her sprite is already built from. It's drawn as pixel art every frame. Because the art is drawn fresh from forms and not made by bending finished pixels, new poses stay clean, with no jaggy rotated limbs.
- **New moves** are written by her brain as goals ("right hand to the top shelf, look at you, smile"). A solver turns the goals into joint angles inside human limits. Automatic checks catch collisions, falls and rule breaks. She then looks at pictures of the result and fixes it before it's saved for reuse.
- **Clothing** comes in three kinds: painted on (underwear, stockings), fitted (bodices, sleeves) and loose simulated cloth (skirts, aprons, robes) that her hands can grab.
- **Props** are objects she describes in a structured form: their shape, material, where to hold them and what they do. The game builds and draws them, and checks that they fit 1956 and her size.

The main cost: every hand-painted scene in the current game (the bend-overs, rummy laps, counter roll, strap slip, tease hem) has to be rebuilt on the puppet and its cloth. Her look also has to be re-approved in the new body.

The first build step checks two unknowns before anything big gets built: whether the "ask Claude" feature works in the Claude iPhone app, and how much of your plan it uses.

## Decisions settled

These were agreed in the thread on 12 Dec 2026 and are not reopened here.

| Topic | Decision |
| --- | --- |
| Name | June (Enhanced), a separate copy of the June game (v4.3). The main game is not changed. |
| Talk | Typed chat replaces the Talk buttons. Claude answers as June, in character. |
| Order | Typed Talk first, then her brain making her own decisions. |
| Content | Same as the main game: flirting, teasing and lead-ups to a fade to black, nothing explicit. |
| Schedule | Breakfast, the lunch visit and the 7 PM welcome home stay fixed. Everything else she chooses from options that suit the time of day. |
| While away | When the game opens, she simulates what her day would have been while it was closed. |
| Memory | Three layers (core, significant, recent). Recent memories get summarised and fade. Stored on Claude's side, not just the browser. |
| Memory controls | A Memory screen: read her memories, pin some to survive a wipe, add new permanent ones, wipe everything else. |
| Love | Typed conversation can raise or lower her love meter. |
| Buttons | Touch, Give and Interact stay. Typing can also start the existing scenes, under the current rules and limits. |
| Initiative | She sometimes starts conversations herself. |
| Models | A lighter, faster Claude for background decisions. A stronger Claude for talking to you. |
| Thought bubble | Yes, as a toggle, so you can watch her reasoning. |
| Voice | None. |
| Seeing | She gets a written description of the scene, not a picture (except for checking her own poses, below). |
| Body | Puppet for everything: June is rebuilt as a jointed puppet, and all her movement is live. The hand-drawn art rule is waived for this branch. |
| Main-game art fixes | Copied into the branch every so often, not automatically. |

## Her brain

June's brain is a loop: the game describes what's happening, Claude decides, and the game carries it out under its own rules. This follows two well-tested research designs. [Generative Agents](https://ar5iv.labs.arxiv.org/html/2304.03442) (Stanford, 2023) supplies the memory, daily planning and reflection. [Voyager](https://arxiv.org/html/2305.16291v2) (2023) supplies the saved skill library and the try, check and fix loop.

### What she perceives

Each time she thinks, the game sends a short written snapshot:

- the time, day and weather, and which room she's in
- what's in reach, with what each thing can do ("couch: sit, lie down, nap"; "radio: on, off, change station")
- her own state: outfit, what she's holding, mood, love level, and her needs (below)
- whether you're there, what you just said or did, and today's events so far
- the memories that matter right now (see Memory)

### Her needs (cheap, no Claude)

A few simple meters run in plain game code, the way [The Sims](https://blueagate.vercel.app/study-notes/game-development/artificial-intelligence/smart-objects) does it: energy, hunger, missing you, tidiness of the house, boredom and comfort. Objects advertise which needs they satisfy. The meters give her reasons ("I'm restless, I'll bake") without spending usage, and they show in the thought bubble.

### When she thinks

She thinks only when something happens, not nonstop:

- you type to her or press a button
- you walk into her room, or leave it
- she finishes an activity, or a fixed anchor arrives (breakfast, the lunch visit, the 7 PM welcome home)
- a need crosses a threshold
- each morning, when she plans her day: 5 to 8 rough blocks around the anchors, re-planned when something interrupts

### Her tools

She acts only through tools the game defines and checks:

| Tool | What it does |
| --- | --- |
| go\_to | Walk to a room or a spot (couch, stove, dresser) |
| use | Use an object for one of its listed actions |
| do\_move | Play a saved move from her library |
| make\_move | Invent a new move (see Animation language) |
| make\_prop | Invent a new object (see Props) |
| say | Speak a line, with a face |
| think | Write the thought bubble text |
| change\_outfit | Pick clothes (she changes out of sight, as now) |
| start\_scene | Ask to start an existing scene (rummy, tease dance, a fade). The game checks love tier, fade limits and timing, and can say no |
| remember | Write a memory, rated 1 to 10 for importance |

Love changes come back as a small number on each typed reply (-3 to +3). The game caps and paces them with the same daily limits the main game uses.

### Two Claudes

- **Quick model:** background choices, planning, offline catch-up and memory tidying.
- **Stronger model:** talking with you, and creating new moves and props.

### While the game is closed

When you open the game, one catch-up call writes what her day would have been since you left. It covers what she did, when, and in what outfit, honouring the fixed anchors and her needs. That becomes diary entries and small changes around the house (dishes done, a new book on the couch). Missed anchors carry feelings: if you weren't home at 7 she noticed.

### Memory

Three layers, as agreed. Each memory gets an importance score from 1 to 10 when it's written. It's recalled by a mix of importance, how recently it came up and how well it matches the moment (the Generative Agents recipe).

- **Core:** permanent facts (names, the wedding, firsts, things you add). Always included.
- **Significant:** moments rated 7 or more. Kept until you wipe them.
- **Recent:** everyday things. Each night while she sleeps, a tidy-up call squeezes the day into a diary summary. Recent items fade after about a week unless something brings them back up.

The Memory screen lets you read all three layers, pin anything so it survives a wipe, type new permanent memories, edit or delete one, and wipe everything that isn't pinned. Memories are saved on Claude's side, so they survive clearing the browser.

### Thought bubble

A toggle shows the think text above her head, plus a small log you can scroll.

## Her body

June is rebuilt as a 3D skeleton wearing smooth 3D forms, drawn as pixel art in the browser every frame. Today's sprite is already made of forms (ellipsoids, tapered capsules, torso slices) that are lit from the upper left, snapped to her colour ramps and outlined in code (`art-pipeline/src/forms.py`, `june_pose.py`). The rebuild keeps that look and moves it from a flat 2D rig to a real 3D one, ported from Python to JavaScript so it runs in the game.

### Why 3D and not a flat 2D puppet

- She can bend toward you, kneel, turn three-quarters and lie down without a special hand-made sprite for each.
- What's in front is worked out per pixel by depth. The manual "draw this arm in front" flags go away, and so do arms poking through her body.
- The front and back views come from one body, so they always match.
- Collisions and balance can be checked in real space.

### The skeleton

About 22 bones: pelvis, lower spine, chest, neck, head, and on each side the collarbone, upper arm, forearm, hand, thigh, shin, foot and toes. Hands get a few shapes instead of finger bones (open, relaxed, fist, pinch, point, holding, flat on a surface). At her size a hand is 3 to 5 pixels, so this is enough. On top of that sit the spring bones from your earlier project: hair sway and bust movement that follow how her body actually moves, so every move gets them for free.

### Body physics

Her soft parts move on their own, driven by how her body actually moves, so every move gets them with no extra work. This builds on the bust and hair springs from your earlier project, made 3D.

| Part | What it does |
| --- | --- |
| Bust | A damped spring on each side, moving up and down, side to side and in and out, with a slight lag between the two. It bounces on steps, hops and the dance, sways when she turns, and settles naturally. |
| Rear and hips | A softer, slower spring that shakes a little on footfalls, sitting down and hops. |
| Thighs and belly | Very light, mostly visible on landings and sitting down. |
| Hair | Chains of points per curl and lock that swing, lift when she turns and settle. The fringe only sways back, so it never covers her face. |
| Squish on contact | Soft forms flatten slightly where they press on something: thighs and rear on a seat, bust in a hug, cheek on a pillow. |

- Strength is tuned per part (stiffness, damping, how far it can move). There's a Settings slider from off to bouncy, defaulting to natural.
- At 84 by 160 pixels, natural movement is about 1 to 3 pixels. Big bounces like the hop or the dance can be posed a little extra, the way the earlier project did for its run.
- Clothing follows: painted-on layers move with the skin, and loose cloth reacts to the body under it.
- The content checks run on every frame after the physics, so no movement can break the coverage or no-nipple rules.

### Joint limits

Every joint has a hard limit from medical range-of-motion data and a softer natural limit for everyday moves (about 85% of the range). Twisting limits (forearm, hip and spine rotation) are kept too. Values are the standard adult ranges from [WikEM's joint table](<https://wikem.org/wiki/Joint_ROM_(Table)>) (Luttgens and Hamilton, 1997).

| Joint | Range used (degrees) |
| --- | --- |
| Neck | bend forward 60, back 75, sideways 45, turn 80 |
| Spine (whole trunk) | bend forward 50, back 25, sideways 25, twist 30 |
| Shoulder | forward 180, back 50, out to the side 180, across 50, twist 90 each way |
| Elbow | bend 140, never past straight |
| Forearm | turn palm down 80, palm up 80 |
| Wrist | up 60, down 60, sideways 20 and 30, kept at most 20 off straight when holding things (your rule R-WRIST) |
| Hip | forward 100 (more with the knee bent), back 30, out 40, across 20, twist 40 and 50 |
| Knee | bend 150, never past straight |
| Ankle | point 20, flex 30 |

### The solver

Her brain mostly gives goals, not angles, and the solver works out the joints:

- **Reaching:** arms and legs use exact two-bone math. The spine and neck use [FABRIK](https://perso.liris.cnrs.fr/alexandre.meyer/teaching/master_charanim/M2_3_video_IK_Procedurale/FABRIK.pdf), a fast reaching method that handles joint limits and several targets at once (both hands and the head).
- **No passing through herself:** each body part also has a simple collision capsule. Every frame, each pair is tested ([capsule test](https://wickedengine.net/2020/04/capsule-collision-detection/)) and pushed apart until nothing overlaps. Furniture and props get collision boxes too.
- **Balance:** her centre of mass must sit over her feet, or be supported by something she's touching (sitting, leaning on the counter, lying down). An unbalanced pose gets fixed by shifting her hips or stepping.
- **Feet stay put:** planted feet don't slide, and she never floats or sinks into the floor. That's the classic failure of AI-made motion that the [Re2MoGen paper](https://arxiv.org/html/2604.17807) measures and corrects.

### Drawing her

- Every frame runs the same steps as today: depth, surface direction, light from the upper left, snap to her ramps, contact shadows, coloured outline. That's per pixel on an 84 by 160 sprite.
- To keep it fast on an iPhone, a move's frames are drawn once in the background when it's first used, then reused. If that's still too slow, the drawing moves to the phone's graphics chip (WebGL).
- **Her face** stays pixel art laid onto the head, not 3D. Your locked front expressions are reused exactly. New three-quarter and side faces get drawn once if she's allowed to turn (open question). The head still moves in whole pixels for small tilts so her face never shimmers.
- **Locked look check:** like your earlier project's rest-pose proof, the new body's front standing pose must match her locked sprite as closely as possible. It goes to you for approval before anything else is built on it.

### Your art rules that carry over as automatic checks

Separating outline where similar colours overlap (R-SEP), face at least 80% visible (R-FACEVIS), wrist rule (R-WRIST), held objects sitting in the hand (P-GRIP), no hair gap under the chin (P-NECK), raised arms growing out of the shoulder, blush 1 px higher on smiles, and no stray pixels or pinholes. Each becomes a check that runs on every frame of every move.

## Seeing herself

She checks her own moves in two ways: automatic checks on every frame, and a look at pictures of the result whenever she creates something new.

**1. Automatic checks (free, every frame).** Plain code tests each frame for:

- joints inside their limits
- no body part through another, through furniture or through a prop
- balance, feet planted, nothing floating or sunk into the floor
- face visible, wrist straight while holding, hands actually on what they hold
- clothing coverage and the content rules (see Content)
- your art checks (stray pixels, pinholes, separating outlines)

Small problems get fixed automatically (nudge a hip, pull an arm back inside its limit). Big ones go back to her with a plain description ("left hand passes through the counter at 0.6 s").

**2. Looking at herself (when a new move or prop is made).** The preview's ask-Claude feature can take pictures, so the game sends her a contact sheet of the new move:

- the key frames at 4x size, from the front and from the side, so depth mistakes show
- each limb tinted its own colour, so she can tell left from right
- faint trails showing where the hands and feet travel

She compares it with what she meant ("does this read as a curtsy? Is anything awkward?") and fixes the move, up to 3 rounds. This copies the [ArtiMo](https://arxiv.org/html/2608.20699v1) research setup, which found that tinted limbs and motion trails make small mistakes visible, and that a few critique rounds catch wrong directions and wrong sizes. The same picture check runs on new props and new outfit combinations the first time they're used.

Picture checks use more of your plan than text, so they run only at creation time. Once a move passes, it's saved and replays for free.

## Clothing

Each garment is one of three kinds, picked by how it moves on a real body.

| Kind | Examples | How it works |
| --- | --- | --- |
| Painted on | Base underwear, lingerie sets, stockings, garters | Painted onto her body forms, like today's `Cover` pieces. It follows every bend exactly and has no physics. |
| Fitted | Dress bodices, blouses, sleeves, waistbands, shoes | A thin shell over her body forms with a little slack. It creases at elbows and waist but holds its shape. |
| Loose cloth | Skirts, aprons, robe, chemise, nightgown, sash ends | Simulated cloth: a grid of points joined by springs that swing, drape, fold and collide. |

### How loose cloth works

Loose cloth uses [Position Based Dynamics](https://alecjacobson.com/seminar/mueller-et-al-2007.pdf) (Müller and others, 2007), the standard game method. It's built on [Jakobsen's Verlet cloth](https://gamedeveloper.com/programming/advanced-character-physics) from Hitman, and it stays stable at any frame rate.

- A skirt is a ring of hanging point-chains, around 16 around by 8 down, pinned at her waist.
- Each step: gravity, then a few rounds of keeping the points at their set distances, resisting bending, and pushing them out of her legs, the furniture and props.
- Settings per fabric (cotton, wool, satin, sheer nylon) control stiffness, weight and swing.
- The cloth surface is then drawn like her body: shaded from its folds, snapped to the garment's colour ramp and outlined, so it stays pixel art.

### Her hands on her clothes

Garments have grab points: hem, waist, straps, buttons, zip, apron ties, sash. A move can say "left hand pinches the hem and lifts to the waist", and the cloth point locks to her fingers while the rest drapes naturally. That's how lifting a hem, smoothing a skirt as she sits, untying an apron or slipping a strap work. Each garment also has states (worn, loosened, sliding, held, off) so the game always knows what she's wearing.

### Rules that stay the same

- Outfit and underwear changes still happen after she walks out of sight, as you asked for the main game. On-screen undressing only happens inside the scenes that already allow it (strip rummy, the undress beats), under the same rules.
- Each outfit has a light settle step when she changes into it, so it starts already hanging right.
- All 10 outfits plus lingerie, stockings, garters, chemise and robe are converted. The same picture check from "Seeing herself" reviews each one in a few poses before you see it.

## Props and objects

Every object, furniture included, is a "smart object" that carries what it is, how to hold it and what it does. That's The Sims' approach, where objects advertise their uses and the needs they satisfy. When she invents a new prop, she fills in the same form, and the game builds it, checks it and draws it in the same pixel-art style as her body.

### What a prop carries

| Part | Example: a feather duster |
| --- | --- |
| Shape | A thin wooden handle (cylinder) plus a feather head (ellipsoid), with sizes in inches |
| Material | Wood ramp for the handle, a new grey-brown feather ramp, taken from the 1950s palette |
| Weight and feel | Light, rigid handle, feathers sway (small spring) |
| Grip points | Handle end: one-hand wrap grip, feathers pointing away |
| Uses | dust (surfaces: shelf, radio, dresser), tickle (playful, Smitten and up) |
| What a use does | Dusting: house tidiness up, boredom down a little. The working end must touch the surface. |
| States | none (a radio would have on/off and a station) |
| Home spot | Kitchen closet, out of sight |

### Checks before a new prop is accepted

- **Size:** compared against her real height (she's petite, about 5 ft 1 in) and the room furniture. A teacup bigger than her head gets rejected.
- **Period:** must fit a 1956 home (no phones with screens, no plastic that didn't exist). The brain is told this, and the stronger model double-checks.
- **Palette:** colours come from the existing 1950s ramps, or a new ramp in the same style.
- **Holdable:** the grip must fit her hand shapes, and two-handed items must be within her reach.
- **Picture check:** she looks at it in her hand from the front and the side before it's saved.

### Using props

Each use of a prop has a move attached (dusting is a loop of a wrist-led arm sweep with the feathers touching the surface). The first time she uses a new prop, that move is made and checked like any new move, then saved with the prop. Held props stay attached to her grip point, with the rule that the hand closes over the handle (P-GRIP), and they collide with the world like her body does.

### Furniture and rooms

The rooms stay the same flat dollhouse backdrops. Behind each one sits an invisible 3D block-out of the furniture, using the heights already recorded (counter, stove, table, couch seat, bed). That gives her surfaces to lean on, seats to sit on, things to reach and things not to walk through. Furniture advertises its spots and uses the same way props do.

Props she makes are kept in a "Her things" list you can browse and delete from, so the house doesn't fill with junk.

## Animation language

She writes a new move as a short timed list of goals, and the solver and checks turn it into frames. Goals are easier for an AI to get right than raw joint angles. Research on AI-made motion finds AI is weak at exact 3D positions but good at intent, so the strongest systems have it plan a few key points and let solvers do the rest ([Re2MoGen](https://arxiv.org/html/2604.17807) plans only hips, hands and feet; [ArtiMo](https://arxiv.org/html/2608.20699v1) plans timed joint keyframes).

### What a move looks like

A curtsy, as she might write it:

```json
{"name": "curtsy", "says": "a small, shy curtsy", "seconds": 1.6,
 "keys": [
  {"t": 0.0, "pose": "stand"},
  {"t": 0.4, "right_hand": {"grab": "skirt.hem.right", "to": "hip height, out 4 in"},
            "left_hand":  {"grab": "skirt.hem.left",  "to": "hip height, out 4 in"},
            "right_foot": "behind left heel", "look": "player", "face": "bashful"},
  {"t": 0.9, "knees": 35, "lean": 10, "head_tilt": -8, "look": "floor"},
  {"t": 1.6, "pose": "stand", "release": "both", "face": "happy"}
 ]}
```

She can use places on herself ("hip height"), on furniture ("counter edge"), on props ("broom handle") or on you ("your shoulder"). She can also name a few angles directly when that's clearer ("knees 35").

### Motion quality, built in

Between keys, the engine applies classic animation principles automatically, so her moves don't look robotic: ease in and ease out, arcs instead of straight lines, a small wind-up before big moves, follow-through and overlap (hair, bust and cloth keep moving a moment after she stops), and a natural pace (most everyday moves take 0.3 to 1.5 s). Walking, turning and sitting down are built-in moves she can call, not things she reinvents.

### Making and saving a move

1. She writes the move (stronger model).
2. The solver turns goals into joint angles inside the limits.
3. The automatic checks run on every frame and fix small problems.
4. Big problems go back to her in words; she revises.
5. She looks at the contact sheet and revises if it doesn't read right. Steps 4 and 5 run at most 3 rounds.
6. It's saved to her move library with a description. Next time it plays instantly.
7. If it still fails after 3 rounds, she gives up gracefully in character ("I can't quite manage that one!") and does the nearest saved move.

This is Voyager's skill library applied to movement. Moves can call other moves ("twirl" then "curtsy"), so the library grows into bigger routines.

### Speed

A brand-new move takes several Claude calls, so expect roughly 10 to 30 seconds (an estimate, to be measured in the first build step). She covers the wait in character: she says "ooh, let me try" and does a small thinking idle. Anything already in the library plays at once.

### Starter library

I build about 40 base moves so she rarely needs to invent common things: walk, turn, sit and stand on each seat, lie down, sleep, reach high and low, pick up, put down, hand over, hug, kiss, wave, the cooking stir, sewing, knitting, dusting, the dance loop, and all the approved reaction poses recreated on the new body. You review these like today's art reviews. After that, new moves are hers.

### Moves you ask for

When you type "do a twirl", she checks the library first and makes it if it's missing. You can favourite a move she made (it's kept) or reject it (she won't use it again).

## Content and safety rules

The main game's rules carry over unchanged, and they're enforced in two places: in June's character sheet, so she knows them, and in the game's code, so they hold even if her brain gets something wrong.

### Enforced by the game's code

- **Underwear failsafe:** the base underwear (or her lingerie set) is part of the painted-on body layer. No live move, cloth simulation or prop can remove it. The coverage check runs on every frame.
- **No nipples, ever:** her bust forms have no nipple detail to reveal, and the existing R-NONIP check runs on every frame.
- **Partial reveals only in planned scenes:** the tasteful partial reveal stays limited to the existing planned scenes (the undress beats, the rummy last hand). A live move can't produce one.
- **Fades:** a fade only starts through start\_scene, which checks love tier (Head over heels), at most 2 a game day, 3 hours apart, and the dev toggle, the same as the main game.
- **Consent:** intimate actions need her awake and saying yes. The game blocks intimate scenes while she's asleep, as decided for the main game. The "sleepy request" wake-up stays the only morning version.
- **Off-screen changes:** outfit and underwear changes stay out of sight.
- **Gates:** typed requests can't skip love tiers. Asking for a Head over heels scene at Content gets a playful "not yet" from her, not the scene.

### In her character sheet

- Her personality from the concept and your notes: sweet, eager to please, playful, a bit anxious, and shyer and more hesitant in intimate moments, shown in her words and face. She always gives a clear yes when she's willing.
- Secretly very kinky, too much of a good girl to pursue it. Her fantasies are wild but only things the game can show.
- 1956 voice, her backstory, your names, the house and its rules.
- Flirting, teasing and lead-ups to a fade are fine. Anything explicit fades to black.

### When Claude holds back

Now and then a live reply may come out more careful than the scripted lines, or Claude may decline a message that pushes past the fade. The game catches a refusal and swaps in one of her existing in-character lines (a playful "not right now", or a fade where the rules allow), so she never steps out of character on screen.

## Risks and limits

The biggest risk is quality. Moves and props she invents will sometimes look a bit off even after the checks, and the new body has to win back the look you already approved.

| Risk | What could happen | What we do about it |
| --- | --- | --- |
| Her look changes | The 3D body doesn't quite match the locked sprite | A locked-look match test and your approval before anything is built on it |
| Awkward invented moves | Odd timing, stiff poses, a gesture that doesn't read | Goals not angles, automatic checks, picture check, 3 fix rounds, your favourite and reject buttons |
| Hand-painted scenes lost | Bend-overs, rummy laps, counter roll, strap slip and tease hem were hand-painted and won't carry over | Rebuilt on the puppet and cloth, each reviewed by you like today's scenes |
| Only inside the Claude app | The ask-Claude feature needs your signed-in Claude app or browser | The first build step tests the Claude iPhone app. A home-screen version would need a paid API key and a small server, as a later option |
| Usage | Each thought uses some of your plan; new moves and picture checks use the most | She thinks only on events; quick model for background; a daily thought budget in Settings; she falls back to plain game rules when the budget or a rate limit is hit |
| Waiting | Replies take a couple of seconds, new moves longer | In-character filler ("hmm...", a small idle); saved moves play instantly |
| Phone speed | Drawing her fresh every frame may be heavy on an iPhone | Frames drawn once per move and reused; WebGL if needed |
| Character drift | Over long play she could slowly drift from June | The character sheet goes in every call; core memories always included; you can edit memories |

### Open questions for later

- **Turning:** the 3D body could turn three-quarters and side-on, which needs new faces and hair drawn for those angles. My pick: allow three-quarter turns, keep side views out like the main game. To decide when the body is built.
- **Daily thought budget:** a sensible default can only be set once the first build step measures real usage.
- **Prop approval:** should new props appear right away, or wait for your OK in "Her things"? My pick: right away, with delete.

## Build order

The brain comes first because it works with today's sprites, so you can play typed-Talk June after phase 1 while the new body is built behind it. Each phase ends with something you review before the next one starts.

*Diagram: Playable early: chat first, then her body, piece by piece (build order · 9 phases, each ending in something you review)*

Medium effort is fine for phases 0, 1 and 8; high effort for phases 2 to 7\
Phase 0 · Test the unknowns · A tiny test page: ask-Claude on the iPhone app, reply speed, usage per thought · You see the numbers and pick a daily thought budget · Medium effort\
Phase 1 · Branch and typed Talk · Copy of v4.3, typed chat as June, memory and Memory screen, love, thought bubble · You play it, with today's sprites · Medium effort\
Phase 2 · Her own decisions · Needs, daily plans around the anchors, smart objects, offline catch-up, chats · You play it: she runs her own day, still with today's sprites · High effort\
Phase 3 · New 3D body · Skeleton, 3D forms, pixel-art drawing in the game, faces, locked-look match · You approve her look in the new body · High effort\
Phase 4 · Pose solver and starter moves · Reaching, joint limits, no pass-through, balance, springs, about 40 base moves · You review the base moves, like today's art reviews · High effort\
Phase 5 · Clothing · Painted, fitted and cloth garments; all outfits and lingerie; coverage checks · You review each outfit in motion · High effort\
Phase 6 · Inventing moves · Move language, automatic checks, self-view contact sheets, move library · You ask her for new moves and favourite or reject them · High effort\
Phase 7 · Props · Prop form and checks, grips and uses, Her things list, furniture block-outs · You try the props she makes · High effort\
Phase 8 · Scenes rebuilt · Rummy, tease dance, bend-overs, counter, strap and fades on the new body · You review each scene · Medium effort

You can switch to medium effort once you OK this plan, for phases 0 and 1. Switch to high for phases 2 to 7, then back to medium for phase 8 and later tuning. I'll remind you at each switch.

## Sources

- [Generative Agents: Interactive Simulacra of Human Behavior](https://ar5iv.labs.arxiv.org/html/2304.03442) (Park and others, 2023): memory scoring, reflection, daily plans
- [Voyager: An Open-Ended Embodied Agent](https://arxiv.org/html/2305.16291v2) (Wang and others, 2023): skill library, try, check and fix loop
- [Smart objects in The Sims](https://blueagate.vercel.app/study-notes/game-development/artificial-intelligence/smart-objects): objects that advertise uses and needs
- [Joint range of motion table](<https://wikem.org/wiki/Joint_ROM_(Table)>) (WikEM, from Luttgens and Hamilton, 1997): joint limits
- [FABRIK](https://perso.liris.cnrs.fr/alexandre.meyer/teaching/master_charanim/M2_3_video_IK_Procedurale/FABRIK.pdf) (Aristidou and Lasenby): reaching solver with joint limits
- [Capsule collision detection](https://wickedengine.net/2020/04/capsule-collision-detection/) (Wicked Engine): body part overlap test
- [Position Based Dynamics](https://alecjacobson.com/seminar/mueller-et-al-2007.pdf) (Müller and others, 2007): cloth
- [Advanced Character Physics](https://gamedeveloper.com/programming/advanced-character-physics) (Jakobsen, Hitman): Verlet cloth and ragdolls
- [Re2MoGen](https://arxiv.org/html/2604.17807) (2026): AI keyframe planning and fixing foot sliding, floating and floor penetration
- [ArtiMo](https://arxiv.org/html/2608.20699v1) (2026): AI animation with picture critique, tinted parts and motion trails
- [Pixelizing 3D objects](https://medium.com/@elliotbentine/pixelizing-3d-objects-b55ec33328f1) (Bentine): drawing 3D as clean pixel art, snapping to avoid creep
- Your earlier project's notes: `art-pipeline/docs-from-previous-project/RIG_AND_GARMENTS.md` and `ART_RULES.md`
- Claude preview capabilities (ask-Claude with tools and pictures, stored data), checked 12 Dec 2026
