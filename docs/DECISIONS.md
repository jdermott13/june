# Decisions and rules

What the game's owner decided, and the defaults Claude picked that nobody objected to, gathered from the project's notes on 26 Dec 2026. The game and the newest dated section in `june-enhanced/README.md` win if something here is out of date.

## The game
- June (Enhanced) is the only game being worked on. The first version was set aside on 19 Dec 2026.
- A web page for a phone held upright, 180 x 320 game pixels. No notifications. Text only: no voice for June.
- The player is never drawn. The app's name and icon stay safe for work. The icon is the house at dusk (27 Dec 2026).
- It must work without Claude as fully as possible.
- Turned down, so don't offer them again: a photo album, a list of messages she didn't understand, plain rummy, June inventing her own objects, the porch swing and patio, milestones, Mother's and Father's Day.

## Content
- Adult romance is fine. Sex is never shown: scenes lead up to a fade to black.
- Underwear is always painted, checked on every frame. A partial reveal is allowed only in the planned scenes (undressing, the last hand of strip rummy), and never nipples.
- Fade scenes: Head over heels only, at most 2 a game day, 3 hours apart. Not while she's asleep. She must be awake and clearly say yes.
- Outfit and underwear changes happen out of sight.
- Below Head over heels, a live move lifts a skirt to mid-thigh at most.
- Everything about dates, holidays, the shop and the shower is sweet and romantic only. Bought and holiday outfits offer no private scenes or skirt lifts; she changes first.
- Outdoors: she never goes out in nightwear or lingerie by herself. If asked, nightwear from Smitten and lingerie from Head over heels; she's mortified, then scolds you jokingly.
- No children or pregnancy, ever. Trick-or-treaters are heard, never seen.

## June
- Mid-20s, petite and curvy, dark brown shoulder-length hair. Sweet, eager to please, shy, a little anxious, low on confidence.
- In intimate moments she is hesitant, embarrassed and inexperienced, shown in her lines and face (bashful, looking down, nervous). Still always a clear, happy yes.
- She has a wild imagination that slips out only when she's very comfortable.
- Backstory: hometown sweethearts who met at a social; he served in Korea, went to college on the GI Bill and works in insurance; she was a typist; she moved to the city to marry him. Birthday 9 June, anniversary 10 November (both can be changed in Settings).
- She must not repeat herself or end lines the same way ("Is that alright?").
- She answers what was actually said.
- She knows every gift came from him, and words, memories and pictures of a gift must match.

## Her body, words and movement
- She never teleports; she walks. Body and words always agree.
- She keeps facing the way she was asked to until told otherwise, up to 3 minutes.
- If her hands are full, she says so, puts the thing back, then does what was asked.
- Front, back and three-quarter views only. No side views.
- Body movement defaults to Gentle.
- She should never look like a still picture, on dates too.

## Her mind
- Fixed times: breakfast 6:30, lunch 12, supper 5, welcome home 5:30 PM, dinner 6, getting ready 9, bed 10:30, church on Sunday. The rest she chooses.
- Her day runs 9 hours ahead of real time unless Settings says otherwise.
- Memory has three layers: core (kept), significant (kept until wiped) and recent (fades after about a week).
- Up to 100 background thoughts a real day; typed chat isn't counted.
- Thoughts show as a small cloud, opened with a tap. She starts talking only after 20 seconds without input.
- Her thoughts know everything her speech knows. Looking through the rooms is not leaving or coming home.
- Claude writes her answers to touches, gifts and activities; the written line is the fallback after 9 seconds.
- Typed chat moves love by -1 to +2 a message, losses at most 3 a day.
- Freeze June (Settings > Calendar): she stands still and nothing about her fades, while the clock and pay go on.

## New moves
- She makes new moves only from approved pieces: 1 to 3 approved moves, up to 3 upper-body gestures, a face and a speed.
- One asked for in chat plays right away if it passes every check. It stays a draft, and she uses it by herself only once it's approved.
- At most 12 new ones a day.

## Art
- Follow what is already approved. Fixes are subtle and natural.
- The first game's rule was hand-drawn poses, never bent or generated. June (Enhanced) uses the 3D body instead.
- Short neck, no seams at joints, underwear clearly a different colour from skin, collarbones as short broken lines.
- Blush sits 1 pixel higher when she smiles. Every face changes at least two of eyes, brows and mouth.
- Skirts are gathered with folds. Every outfit has shoes; bare feet only in lingerie. Every bedtime outfit is a little sexy.
- Hems, leg openings and waistbands are smooth curves. A 1-pixel wiggle reads as a mistake.
- Holiday outfits: straps reach over her shoulders, each has its own skirt shape, and nothing puffs out at the waist or hips.
- Seen from behind, arms are behind her body with a dark edge, and shoulders flow into the arms.
- Date scenery matches the rooms: about 35 flat colours in 3 to 4 tones, crisp dark lines, no blur, soft light or dithering. No visibly simple shapes, no odd overlaps, no pixel gaps.
- Light snow lies in soft patches, not speckles.
- Food and things are taken from where they really are in the picture.

## The house
- An open dollhouse front with no doors. The bathroom door exists only for the shower moment.
- Arrow order: porch, living room, bedroom, bathroom, sewing room, dining room, kitchen, backyard, and round again.
- White kitchen walls with aqua tiles; pink stripes and a mint couch in the living room; a powder-blue bedroom; a mint and black bathroom.
- Seats are low (43 pixels). Her feet stand on row 153 of her own picture.
- Windows never move when furniture is rearranged.
- Shower: she hums behind a closed curtain, isn't visible, and shoos you out before and after. She doesn't invite you in.

## Dates, days and seasons
- Eight places. Walk, ice cream, diner and drive-in any day; country drive, picnic, ballroom and restaurant on weekends and the weekday off (a setting).
- One date a day. The dress is fixed, because it's in the picture.
- Special days should have something to do, with a reward: five eggs win a free date, and the keepsake case holds one treasure for each big day.
- June counts down New Year's herself; no box in the air.
- Christmas decorations from 1 December to 1 January. Snow every 22 to 25 December. The Fourth of July, Halloween and Easter stay dry.
- Seasons follow the calendar unless Settings holds one.
- Winter coat on to go out in the cold, but never over a Halloween costume.

## Money and shopping
- Pay is $7,000 a year, all day long. Prices are 1956 prices; the hi-fi, vanity, Christmas presents, ballroom and gas are estimates.
- Deliveries take an hour. With the new Singer she sews from patterns in about 20 hours.

## Games
- Checkers and Go Fish at the dining table, nothing at stake. Her checkers skill follows yours. Strip rummy is the only rummy.

## Sound
- Off until turned on. Music comes from the radio or hi-fi: original or old public-domain tunes.

## Menus and wording
- Settings: June, Calendar, Sound, Save. Dev: Time, June, Testing. One line per control, and each tab fits a phone.
- Captions under the room speak to the player, never in June's own words.

## Known and left as is
- `p4_checkall.js` lists seven moves with small notes; they were looked at and approved.
- In undressing, her hands stop at her chest instead of her shoulders, and the Sunday dress keeps its collar and pearls. In the tease dance, full skirts pull sideways more than up.
- Pack pictures cover everyday moves in 26 outfits. Scenes, lingerie, costumes, dates and moves made in chat are drawn on the phone the first time.
- The television has no sound.
