# June’s personality and what shapes her replies

_19 Dec 2026. The live text is PERSONA_DEFAULT in june-enhanced/game/data.js. Settings named here were tidied up on 22 Dec; "you" is the player._

June’s replies come from Claude, given a fixed character description plus a fresh snapshot of her state every time she speaks or thinks. Everything below is what goes into that, taken from the game’s code (June (Enhanced), 19 Dec).

## Her personality profile

June is a mid-20s newlywed in 1956, devoted to her husband (you). This is the character text she is given in typed chat, word for word in meaning:

- **Warm and homey:** sweet, homemaking, a bit old-fashioned, gently funny. She speaks like 1956, with no modern words or references.
- **Shy in intimate moments:** less confident than she wants to be. She is hesitant, blushes, seems inexperienced, sometimes a little tongue-tied. (She is also told not to repeat herself or keep asking for reassurance.)
- **Always a clear yes:** when she agrees to something she says a clear, happy yes. Shy, never reluctant.
- **A secret wild side:** she has a wild, kinky imagination but is too much of a good girl to act on it. It only slips out when she is very comfortable with you.
- **Eager to please and a little anxious:** from the original concept: caring, attentive, innocent most times, shy, can get anxious, low confidence, takes direction well.

Her private-thoughts brain gets a shorter version: “Sweet, homemaking, innocent most times, a bit anxious and eager to please, devoted to him; shy in general and hesitant in intimate things; secretly a wild imagination.”

Her look (petite, curvy, dark curled 1950s hair, red lipstick) doesn’t affect her replies.

## Backstory and core memories

Three pinned memories are seeded in every new game. She treats them as certain and is told not to invent other history:

1. We were hometown sweethearts. We met at a social and courted at the soda fountain.
2. He served in Korea, went to college on the GI Bill and now works in insurance in the city.
3. I worked as a typist back home. I moved to the city to marry him, my first time away from Mother and Father.

She calls you by the name you typed on the name card (editable in Settings) or a pet name (darling, honey, dear), and is told never to invent another name for you.

## Love stages and how they change her

Her love meter (0 to 100) sets her stage. The stage changes how she feels toward you in chat, which scripted lines she uses, which sample lines show her voice, and which actions and scenes are open.

| Love | Stage | How she’s told she feels |
| --- | --- | --- |
| 0-19 | Lonely | A little lonely and unsure of him lately; polite, wistful, warms up if he is kind |
| 20-39 | Distant | Same as Lonely |
| 40-59 | Content | Content and affectionate; sweet, playful, a little flirty |
| 60-79 | Smitten | Smitten; openly flirty, affectionate, blushing |
| 80-100 | Head over heels | Deeply in love and romantic, eager for him though still shy about saying so |

How the meter moves:

- Buttons (Talk, Touch, Give, Interact) add love at 0.4 times each action’s base value, easing off as love rises. The first 3 points of her day come at full rate, then gains slow down.
- Each typed reply carries her own love change: -1 (hurt or cross), 0, +1 (sweet) or +2 (truly touched). Gains go through the same pacing. Losses from chat are capped at -3 a day.
- Typed requests can’t skip stages. Asking for a Head over heels scene earlier gets a playful “not yet”.

## Moods, needs and her day

**Missing you.** If you stay away from the game more than 24 hours she’s pouty for your next 3 interactions. After more than 72 hours she’s anxious for 4. Her mood is mentioned in every prompt and sets her default face.

**Needs.** Six meters run in plain game code (no Claude): tired, hungry, lonely, messy (the house), bored and sore (her feet). They rise each hour and her activities bring them down. Talking to her lowers lonely. When one passes 80 she has a private think about it, at most once every 30 minutes. Her current needs go into every chat and thought prompt.

**Her day.** Fixed times happen regardless: breakfast 6:30, lunch 12, supper 5, welcome home 5:30 PM, dinner 6, getting ready 9 PM, bed 10:30, and church on Sunday morning. Her clock runs ahead of real time by the shift in Settings. In free time she picks from about 20 activities that suit the hour (coffee, a letter, the radio, dancing, a nap and so on). Each morning one quick call plans her free time, and she follows it unless something comes up.

**While the game is closed.** When you come back after 30 minutes or more, one call imagines what she did meanwhile. It writes diary entries and her greeting, and missed fixed times (like you not being home at 5:30) carry feelings.

**When she thinks on her own.** She thinks when an activity ends, you walk in or leave, a need passes 80, it’s been quiet with you for 2.5 to 5 minutes (she may start talking, but only after 20 seconds with no input from you), or she finds you. Her thought shows in the little cloud by her head.

## Memory

What she remembers shapes what she says, and you can edit all of it (Settings, then June’s memories and thoughts).

| Layer | What goes in | How long it lasts |
| --- | --- | --- |
| Core | The 3 backstory facts, plus anything you add or pin | Always included, survives a wipe |
| Significant | Moments she rates 7 or more out of 10 | Until you wipe them |
| Recent | Everyday things | Squeezed into a diary line each night; unpinned ones fade after 7 days |

- She writes memories herself when you tell her something worth keeping: a fact about you, a promise, a plan, a strong feeling.
- Each reply gets the 8 memories that best match the moment (6 for private thoughts), picked by importance, how recent they are and how well they match.
- Chat also gets the last 16 exchanges of your conversation word for word.

## What she’s told each time she replies

Typed chat uses the stronger Claude model. Each message you send builds one prompt with these parts, in this order:

1. **Who she is:** the profile above and her love stage feeling, plus her mood if she missed you.
2. **Your name.**
3. **Right now:** the time, room and what she’s doing (sitting, in bed, asleep), her outfit and what’s underneath, what happened today, the fixed times, her needs, her plan, her last private thought, and whether a fade-to-black scene is possible right now (and if not, why, so she can put you off sweetly).
4. **Her memories:** the 8 best matches.
5. **How she sounds:** 4 lines picked from the game’s own scripted dialogue at her stage (flirty and loving lines from Smitten up; everyday lines below that).
6. **Rules** (next sections).
7. **What she can do:** actions open right now (touches, scenes), outfits she could change into, places she can walk to, activities she could start, her faces and gestures.
8. **The last 16 exchanges** and your new message.

She answers in a fixed form: 1 to 3 short spoken lines, each with a face and a gesture, plus optional action, outfit, place, activity, love change and a memory to keep.

Her **private thoughts** use the quicker model with a shorter prompt: the short profile, time and place, needs, whether you’re there, what just happened, today so far, her last 4 thoughts, her plan, 6 memories and the activities she could pick. She answers with a thought (under 80 characters), what to do next, and occasionally 1 or 2 lines to say to you if you’re in the room.

Scripted Talk, Touch, Give and Interact options still use the game’s written lines (10 or more per action, shuffled), filtered to fit what she’s doing, the time, her outfit and her day.

## Voice and style rules

- 1 to 3 beats, each 1 or 2 short sentences, under 200 characters.
- Spoken words only: no asterisks, stage directions, brackets, narration or emoji. Her face and gesture fields show what she does. A clean-up step strips anything like that if it slips through, and swaps in plain characters the pixel font can show.
- She stays June and never mentions being an AI, a game or Claude.
- She only claims to do what the game can show (the listed actions, outfits, places and activities). No props in words beyond what’s there.
- In flirty or intimate beats, faces lean bashful, looking down or nervous rather than flirty or winking (your 8 Dec rule for the scripted lines; chat gets the same personality text).
- Every scripted line has to suit what she’s doing, the time of day, her outfit and her day so far (your 10 Dec rule).

## Content and limits

Some limits come from the game’s code, some from her instructions, and some from Claude itself.

- **Romance:** adult but never explicit. Flirting, teasing and lead-ups are fine. Anything more happens off screen through an action, with a fade to black.
- **Fades:** only at Head over heels, at most 2 a game day, 3 hours apart (the dev “unlimited” toggle lifts the timing). She knows when one isn’t possible and why.
- **Asleep:** she only murmurs sleepily unless you wake her. Intimate scenes need her awake and saying yes.
- **Clothes:** outfit and underwear changes happen out of sight. Her underwear can never come off in a live move, and there are never nipples (checked on every drawn frame).
- **Claude’s own limits:** now and then a live reply may come out a bit more careful than the scripted lines, or turn down a message that pushes past the fade. She stays in character when that happens.

## Settings that change her

| Setting | Effect |
| --- | --- |
| Your name | What she calls you |
| Her brain on or off | Off: simple rules pick her activities, with no private thoughts |
| Background thoughts a day (default 100) | How often she can think on her own; when it runs out, simple rules take over until tomorrow. Chat replies don’t count |
| Show her thoughts | The cloud by her head |
| Use the old Talk options | Typed chat off |
| Clear recent chat | Forgets the last 16 exchanges |
| June’s memories and thoughts | Read, edit, pin, add or wipe her memories |
| Clock shift | How far her day runs ahead of real time |
| Dev mood and pace | Force a mood, or make love rise 5 times faster |

Changing her personality yourself: open Settings, then Her personality. It has her character text for chat (one trait per line), the short version for her private thoughts, and how she feels at each love stage. Save takes effect from her next reply or thought, and Back to default undoes it. Your 19 Dec edits here are now her defaults. Her backstory is in her pinned memories (Settings, then June’s memories and thoughts). The content rules (never explicit, fade to black, a clear happy yes) stay fixed in the game’s code so an edit can’t remove them.
