# June: Game Design Document

_6 Dec 2026. Written before building began. Where it differs from docs/DECISIONS.md or the game itself, those win (for example: hosting, church social, fade limits, dropped upgrades)._

## Overview

June is a private, Tamagotchi-inspired companion game for iPhone. You are married to June, a 1950s housewife, and you share a small two-bedroom, one-bath house in 1956 America. The game runs in real time: you earn money while you're away, and June's mood, routine and affection change with the clock and with how you treat her.

- **Player:** one person (the owner), on their own iPhone. Not for distribution.
- **Core loop:** open the game, find June wherever she is in the house, use Talk, Touch, Give and Interact, spend money on gifts, outfits, dates and home upgrades, and raise her love from Lonely to Head over heels.
- **Content boundaries:** adult romance and sexual themes are allowed. Sex is never depicted: it is implied or fades to black. No nudity: lingerie is the limit, and a base underwear layer is always on in every pose and outfit. June is always drawn and written as a clearly adult woman in her mid-20s.
- **Who builds it:** Claude creates all code, art, writing and audio. The owner makes the decisions.

## Platform and technical setup

The game is a web app added to the iPhone home screen. It needs no Mac, no App Store and no developer account.

| Topic | Decision |
| --- | --- |
| Install | Open the game's link in Safari, then Share > Add to Home Screen. It opens full screen with its own icon and works offline. |
| Orientation | Portrait only, played one-handed. |
| Screen | A 180 x 320 pixel canvas, scaled up crisply to fill the phone. |
| Saves | Stored on the phone. Home-screen web apps are exempt from Safari's 7-day data clearing. |
| Backups | A Back up button saves a small file (for example to iCloud Drive). Restore loads it back. |
| Notifications | None. The game only speaks when opened. |
| Clock cheating | Not guarded against. |
| Hosting | A private host with a login in front of it, so only the owner can open it. |

## Time, money and the love meter

June's day runs 9 hours ahead of real time by default. The shift is a setting and can be changed.

### The shifted clock

| June's time | What it means |
| --- | --- |
| 4 PM to 5:30 PM | She's getting ready for you to come home. |
| 5:30 PM to 1 AM | You're home: welcome, dinner, evening, bedtime. |
| 1 AM to 7 AM | She's asleep. |
| 7 AM to 4 PM | Breakfast, then you're at work and she's home alone. |

### Money

- You earn pay around the clock, as a well-paid 1956 insurance man: about $7,000 a year, which is roughly $0.80 per real hour or $19 per day.
- Pay builds up while the game is closed and is collected when you open it.
- Prices follow 1956 values (approximate, from memory, to be checked before building): a house dress $6, a nightgown $5, a lingerie set $12, flowers $2, perfume $15, a record $1.50, a television $180.

### Love meter

Love runs from 0 to 100 in five stages. Lonely and Distant share the same options.

| Love | Stage |
| --- | --- |
| 0 to 19 | Lonely |
| 20 to 39 | Distant |
| 40 to 59 | Content |
| 60 to 79 | Smitten |
| 80 to 100 | Head over heels |

- **Gains:** talking, touching, gifts, meals together, dates. Repeating the same action loses effect, and gifts count most when she's low.
- **Drift:** after 12 hours away, love slowly drifts down. It never forces a game over: June never leaves.
- **Neglect moods:** after a day or two away she's pouty. After three or more days she's anxious and needy, and the reunion has its own dialogue.
- **"Not right now":** at any stage she may playfully put something off because of the moment ("The roast will burn!"). It's never a cold refusal.
- **Milestones:** first "I love you" from her, first anniversary, first date, and so on. The game never ends.

## June

June is a 25-year-old newlywed: sweet, shy and eager to please, and far from home for the first time.

### Look

- **Build:** short and petite, curvy, with an ample chest and hips and a slightly soft, pudgy figure. Adult proportions are enforced by the art checker.
- **Hair:** dark brown and shoulder length, with short curled bangs and big rolled curls at the ends.
- **Face:** round and soft, with full rosy cheeks, fair skin, blue-grey eyes, winged liner and classic red lipstick.

### Personality

Sweet, caring, loving and attentive. She's eager to please and playful, and her teasing is innocent. She's also shy, timid and bashful. She looks to you for validation, can get anxious or unsure of herself, depends on you, and takes direction well, but she lacks confidence.

### Backstory

- **Setting:** 1956, a small house in an American city.
- **How you met:** you were hometown sweethearts who met at a church social.
- **While you were away:** you served in Korea, then went to college on the GI Bill. June worked as a quiet typist in town and wrote you letters. The letters can appear as keepsakes in the study.
- **Now:** you landed an office job in insurance and came home to marry her. This house is the first place she's lived away from her parents, which is why she leans on you so much.

## The house

The house has eight areas, each drawn as a flat stage-set scene. Larger rooms have two views, and the arrows step through views and rooms in order.

| Area | Views | Main things to use |
| --- | --- | --- |
| Kitchen | Stove side, sink side | Stove, sink, icebox, kitchen radio |
| Dining room | 1 | Dinner table, china cabinet |
| Living room | Couch side, radio side | Couch, armchair, radio (later TV, record player) |
| Bedroom | Bed side, vanity side | Bed, wardrobe, vanity |
| Bathroom | 1 | Shower and tub, mirror |
| Study and sewing room | 1 | Desk, sewing machine, keepsake box (her letters) |
| Front porch | 1 | Porch steps (later a porch swing), front door |
| Backyard | 1 | Clothesline, lawn chairs (later a patio) |

June walks between rooms on her own schedule. Talk > "Come here" calls her to whatever room you're in.

## Daily schedule

June follows a weekday routine in her own (shifted) time, with weekend variations.

| June's time | Where she is | What happens |
| --- | --- | --- |
| 6:30 to 8 AM | Kitchen, dining room | She makes breakfast and sees you off to work. |
| 8 AM to 12 PM | All over the house | Chores: laundry, dusting, the clothesline. |
| 12 to 1 PM | Kitchen | Her lunch. She's surprised and thrilled if you "come home on your lunch break." |
| 1 to 4 PM | Study, living room | Sewing, letters, radio serials. |
| 4 to 5:30 PM | Bedroom, kitchen | Freshening up and fixing her hair, then starting supper. |
| 5:30 to 6 PM | Front door, porch | Welcome home: she wants to hear about your day. |
| 6 to 7 PM | Dining room | Dinner together. |
| 7 to 9 PM | Living room, porch, study | Evening together: radio, cuddling, sewing. |
| 9 to 10:30 PM | Bathroom, bedroom | Bath or shower, then nightgown. |
| 10:30 PM to 1 AM | Bedroom | Bedtime and intimacy, then asleep. |
| 1 to 6:30 AM | Bedroom | Asleep. You can watch her sleep or wake her gently. |

- **Weekends:** on Saturday she does baking and yard work, and is at her most playful. On Sunday morning she wants to go out (church, then a date).
- **Outfits** follow the routine: a house dress and apron by day, freshened up for your homecoming, a nightgown after her bath. You can ask her to change at any time.

## Interactions by love stage

Each button opens a short menu that shows only what makes sense in that room, at that time, for her current stage. Everything unlocked at a lower stage stays available, and the first time something unlocks it plays a special bashful first-time scene. At higher stages June also starts things herself.

### Lonely and Distant

- **Talk:** ask about her day, compliment her cooking, reassure her, apologize for being away, call her to the room.
- **Touch:** hug, kiss on the cheek, hold her hand, stroke her hair.
- **Give:** flowers, chocolates.
- **Interact:** eat a meal she made, read the paper, listen to the radio, help with the dishes.

### Content

- **Talk:** flirt, say "I love you," reminisce about home and her letters, plan a date, ask her to change into another everyday outfit.
- **Touch:** kiss on the lips, cuddle on the couch, arm around her waist, slow dance to the radio, rub her feet.
- **Give:** dresses, perfume, jewelry, records.
- **Interact:** go on an anytime date, sit together on the porch, backyard picnic, ask her to mend your shirt in the sewing room.

### Smitten

- **Talk:** tease her, whisper something naughty, ask her to model a new outfit, ask her to sit on your lap, call her to the bedroom.
- **Touch:** playful slap on the butt, hold her from behind while she cooks, kiss her neck, pull her onto your lap, make out, shoulder massage.
- **Give:** nightgowns, slips, stockings and garters.
- **Interact:** go on a weekend date, run her a bath, turn down the bed, tuck her in, turn on the shower and call her in to keep you company.

### Head over heels

- **Talk:** ask her to change into lingerie, invite her into the shower, suggest an early night, ask her what she wants tonight and let her lead.
- **Touch:** undress her down to her lingerie, caress her, kiss her all over, carry her to bed, and intimate lead-ups (oral and other acts are implied, never shown) that fade to black.
- **Give:** lingerie sets, baby dolls, sheer robes.
- **Interact:** shower together (steam, then fade), bedroom scenes (fade to black, then "Later..." with afterglow cuddling and talk). She also starts things herself: she greets you at the door in something new, slips into the study, or pulls you to bed.

Fade-to-black scenes have no daily limit. Home upgrades add more options at each stage (see the next section).

## Outfits, gifts, upgrades and dates

There are 10 outfits at launch, all period-correct except that bullet bras are left out. Her plain underwear is the base layer and is always on.

### Outfits

| # | Outfit | Stage needed | Start owned |
| --- | --- | --- | --- |
| 1 | Floral house dress with apron | Any | Yes |
| 2 | Gingham house dress | Any | Yes |
| 3 | Sunday best (fitted dress, gloves) | Any | Yes |
| 4 | Flannel nightgown | Any | Yes |
| 5 | Cardigan and capri pants | Content | No |
| 6 | Swing date dress | Content | No |
| 7 | Satin slip | Smitten | No |
| 8 | Short satin robe | Smitten | No |
| 9 | Lace bra, garter belt and stockings | Head over heels | No |
| 10 | Sheer baby doll | Head over heels | No |

### Small gifts

Flowers, chocolates, perfume, jewelry and records. Each one gives love and gets a reaction line. Some she keeps on display in the house.

### Home upgrades

Big purchases with lasting effects. Each one changes the house and unlocks new interactions.

| Upgrade | Approx. 1956 price | What it unlocks |
| --- | --- | --- |
| Television | $180 | Evening shows cuddled on the couch, and her favorite programs to talk about |
| Hi-fi record player | $90 | Slow dancing, and records become better gifts |
| Porch swing | $25 | Porch cuddling and evening talks |
| Vanity with mirror | $60 | Getting-ready scenes, and asking her to dress up for you |
| New sewing machine | $100 | She sews you surprises and makes new outfits herself |
| Bigger bed | $150 | More bedroom scenes |
| New bathtub | $200 | Baths together |
| Backyard patio | $120 | Cookouts and evening scenes under the stars |

### Dates

Dates happen off-screen: one illustrated still and a short scene, then you're home again. Each costs money and raises love.

- **Anytime:** diner, drive-in movie, ice cream parlor, an evening walk.
- **Weekend only:** church and a Sunday drive, a dance hall, a lakeside picnic, a nice restaurant.

## Art direction

The art is retro color pixel art, drawn entirely in code by Claude with the pipeline carried over from the owner's earlier game (`art-pipeline/`).

- **View:** dollhouse style, with each room a flat stage set seen straight on.
- **June's size:** about 150 pixels tall on the 180 x 320 canvas (roughly half the screen), with a face about 20 pixels wide. There are no pop-up close-ups: her expressions show on the room sprite.
- **The player is never drawn.** Kisses and touches show through June's reaction, such as leaning in, closing her eyes or blushing, plus small effects like hearts.
- **Palette:** 1950s pastels. Mint `#A8D6C4`, pink `#F0B0B8`, butter yellow `#FAE296`, turquoise `#5AB4B4`, warm wood `#C49668`, cream `#F8F0DC`, with warm dark-brown outlines.
- **Lighting** follows June's clock: soft morning light, plain afternoon, golden evening, and blue night with warm lamp glow.
- **Paper-doll outfits:** her body is drawn once per pose, and each outfit is a layer fitted over it. The base underwear layer can't be removed.
- **Expressions (about 10):** neutral, happy, beaming, bashful (blush, eyes down), pouty, anxious, teasing wink, flirty (half-lidded), surprised, kiss face, sleepy.
- **First poses:** standing, walking, cooking at the stove, sitting (chair and couch), sewing, lying in bed, sleeping, leaning in for a kiss, modeling an outfit.
- **Quality checks:** every image passes the automatic checker before review (no stray pixels, clean outlines, adult proportions, coverage in every pose and outfit). Reviews come as one sheet with lettered options. Each correction becomes a permanent rule.
- **Swappable art:** every image is a separate file, so an artist or asset pack can replace any of it later.

The layout and size were chosen from `art-pipeline/reference/layout_mockup_v1.png`, option B.

## UI, audio and privacy

The screen has three bands: a status bar, the room scene, and the dialogue box with four buttons.

- **Status bar:** June's day and time, your money, and her love as hearts.
- **Room scene:** the room name in the corner and left and right arrows to change views and rooms. Tapping June also opens Talk.
- **Dialogue box:** text only, with her name in pink.
- **Buttons:** Talk, Touch, Give and Interact, in pink, peach, butter yellow and mint. Each opens a short contextual list. Locked options stay hidden so new ones feel like a surprise.
- **Settings:** clock shift, sound on or off, Back up, and Restore.
- **Audio:** original period-style music, mostly playing from the radio in the room, plus small sound effects. It starts muted.
- **Privacy:** the home-screen name and icon are safe for work (for example "June" with a little house icon). No passcode or quick-hide screen.

## Build order and final decisions

The game is built in three milestones. Each one is playable on the phone before the next starts.

1. **June and one evening.** June's look approved, then the kitchen, dining room, living room and bedroom, 4 outfits, the clock, money, the love meter and about 40 interactions.
2. **The whole house.** All 8 areas, all 10 outfits, small gifts, dates, backups and music.
3. **Upgrades and depth.** Home upgrades, milestones, neglect moods and more dialogue at every stage.

### Final decisions

- **Hosting:** a private host with a login in front of it (for example Cloudflare Pages with free Cloudflare Access), so only the owner can open it.
- **Player visibility:** the player is never drawn. Touches and kisses show through June's reactions and small effects.
- **Weekend dates:** they're available on the game's weekend and on one weekday "day off" (Wednesday by default, changeable in Settings).
- **1956 prices:** checked against real sources before building.
