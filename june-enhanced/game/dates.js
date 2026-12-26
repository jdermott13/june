// June (Enhanced): dates (22 Dec 2026). The places, prices, hours and everything she says there. The engine part is in
// game.js ("dates"); the pictures are assets/date_<place>.png + assets/dates.json (June: tools/dates_june.js).
// days: "any" = every day; "weekend" = Saturday, Sunday and his day off (S.dates.dayOff, Settings).
// open: June's clock, [from, last start). cost: dollars for two. wear: the dress in the picture.
// arrive / leave: one is picked per visit. moments: the "Together" buttons (each once per visit).
// chat: her small talk when typed chat isn't available. see: what she can see there (for typed chat).
"use strict";
const DATE_DAYOFF = 3;                         // Wednesday
const DATE_ORDER = ["walk", "icecream", "diner", "drivein", "drive", "picnic", "dance", "dinner"];
const DATES = {
  walk: { label: "An evening walk", name: "Evening walk", at: "on an evening walk", cost: 0, love: 3, tier: 0, days: "any", open: [H(17), H(21)], wear: "housedress", feels: { bored: -30, lonely: -40, sore: 5 },
    see: "your own street at dusk: a purple and peach sky, a thin moon, a glowing street lamp, white picket fences, the neighbours' windows lit up yellow",
    arrive: [
      [[null, "(The street lamps are just coming on. June holds out her hand.)"], ["happy", "Come on, slowpoke. I want to see everybody's windows lit up."], ["bashful", "...You can hold it. My hand, I mean. That's what it's out here for."]],
      [[null, "(The sky has gone all peach and purple over the rooftops.)"], ["surprised", "Oh, look at that sky! It looks like the inside of a seashell."], ["happy", "Let's go the long way round. Twice."]],
      [[null, "(Somewhere down the block, somebody is practicing the piano. Badly.)"], ["wink", "That's the Miller boy. He's been stuck on the same four notes since August."], ["happy", "I sort of love it now."]]],
    moments: [
      { label: "Take her hand", lines: [
        [["bashful", "Oh. Your hand's so warm."], ["neutral", "Back home we only held hands after the last street lamp, so Daddy couldn't see."], ["beaming", "And now we can do it right out here. In front of the whole street!"]],
        [["happy", "There. That's better."], ["bashful", "I walk nicer when you've got hold of me. Isn't that silly?"]]] },
      { label: "Look at the moon", lines: [
        [["neutral", "It's only a sliver tonight."], ["down", "When you were in Korea I used to look at it and think, well, that's one thing we've both got."], ["bashful", "I like it much better from here."]],
        [["happy", "Mother says you're supposed to turn over a coin when you see a new moon."], ["wink", "I haven't got a coin. I'll have to turn you over instead."]]] },
      { label: "Pick your dream house", lines: [
        [["beaming", "That one! With the round window. I'd put a cat in it."], ["neutral", "The window, not the house. Well, both."], ["happy", "But I'd miss ours. Our kitchen knows me."]],
        [["neutral", "Mmm. The blue one has a lovely porch..."], ["bashful", "But it hasn't got you coming up the steps at five thirty. So ours wins."]]] },
      { label: "Give her your jacket", lines: [
        [["surprised", "Oh! You'll be cold."], ["bashful", "It smells like you. Aftershave and paper."], ["wink", "You might not get this back, mister."]],
        [["happy", "It's miles too big. I look like a coat rack."], ["bashful", "...A very happy coat rack."]]] }],
    leave: [
      [["neutral", "There's our porch light. I left it on for us."], ["bashful", "Let's walk extra slow for the last bit."]],
      [["happy", "My feet say home. The rest of me says once more around the block."], ["neutral", "...The feet win. Come on."]]],
    chat: [["happy", "Somebody's having pot roast. Smell that?"], ["neutral", "I like it when it's quiet like this. It isn't lonely quiet. It's the other kind."], ["bashful", "People can see us, you know. ...Good."], ["wink", "Race you to the lamp post! ...No, wait, not in these shoes."], ["happy", "Look, a cat in the window. He's watching us like television."]] },

  icecream: { label: "Ice cream parlor", name: "Ice cream parlor", at: "at the ice cream parlor", cost: 0.75, love: 4, tier: 0, days: "any", open: [H(11), H(21)], wear: "gingham", feels: { bored: -30, lonely: -35, hungry: -25 },
    see: "a pink and white ice cream parlor: a big chocolate soda with two straws and a dish of two scoops on a little marble table, wire heart-back chairs, rows of syrup bottles, doughnuts under a glass dome",
    arrive: [
      [[null, "(A bell jingles over the door. Everything smells like vanilla.)"], ["beaming", "One chocolate soda, two straws. I already ordered. I couldn't help it!"], ["bashful", "Like Mr. Peabody's. Except nobody here knows our mothers."]],
      [[null, "(June has picked the little table by the counter.)"], ["happy", "These chairs have hearts on the backs! Did you see?"], ["wink", "I'm sitting on it very carefully so I don't break its heart."]],
      [[null, "(The boy behind the counter tips his paper hat.)"], ["surprised", "They have peach today. PEACH."], ["anxious", "Oh, but the chocolate... You'd better help me. I'll be here till Tuesday."]]],
    moments: [
      { label: "Share the soda", lines: [
        [[null, "(Two straws. Your noses nearly touch.)"], ["bashful", "You're looking at me."], ["happy", "I'm drinking faster than you, you know. That's what you get for looking."]],
        [["happy", "On three. One, two..."], [null, "(She starts on two.)"], ["wink", "What? I got excited."]]] },
      { label: "Dab her nose with cream", lines: [
        [["surprised", "You did NOT!"], [null, "(She goes cross-eyed trying to see it.)"], ["wink", "Come here. You've got something on your face too. ...You will in a second."]],
        [["surprised", "Oh! In front of the ice cream man!"], ["bashful", "...Is it gone? You're smiling. It isn't gone, is it?"]]] },
      { label: "Give her the cherry", lines: [
        [["beaming", "The cherry? You're giving me the CHERRY?"], ["bashful", "That's how I knew, you know. At Mr. Peabody's. A boy who gives you his cherry is serious."]],
        [["happy", "That's four cherries I've had off you since we married."], ["bashful", "I keep count of the nice things."]]] },
      { label: "Ask about the old days", lines: [
        [["neutral", "I used to save my typing money for one soda on Saturdays."], ["bashful", "And then you started turning up on Saturdays, so I started ironing my good blouse on Fridays."]],
        [["happy", "You had that awful haircut. Your ears stuck out like a sugar bowl."], ["bashful", "I thought you were the handsomest boy in the county. I still think it. The ears helped."]]] }],
    leave: [
      [["down", "All gone. That's the sad noise, the slurpy one."], ["happy", "Take me home before I ask for the peach."]],
      [["happy", "I'm so full I'll have to roll home."], ["bashful", "Thank you, sweetheart. That was just like it used to be. Only better."]]],
    chat: [["happy", "If I had a shop I'd name a sundae after you. It'd have extra nuts."], ["neutral", "That little girl by the door has more on her dress than in her dish."], ["bashful", "My lips are cold. ...I'm only saying."], ["happy", "Vanilla's not plain. It's just shy."], ["surprised", "Twenty-five cents! It was fifteen back home."]] },

  diner: { label: "Diner supper", name: "Diner", at: "at the diner", cost: 2, love: 5, tier: 0, days: "any", open: [H(16, 30), H(21)], wear: "gingham", eats: true, feels: { bored: -30, lonely: -40, hungry: -60, sore: -20 },
    see: "a red booth in a chrome diner at sunset: a hamburger with french fries, a strawberry malt with two straws and coffee on the table, the pink neon DINER sign blinking outside the big window",
    arrive: [
      [[null, "(June slides into the red booth and bounces, just once.)"], ["happy", "I got us the window! You can watch the sign blink."], ["beaming", "And I don't have to wash a single dish. Not ONE."]],
      [[null, "(The waitress calls everybody hon. She calls June hon twice.)"], ["happy", "I like her. She has a pencil in her hair. I always lose mine."], ["neutral", "Do you think they'd tell me what's in the gravy? If I asked nicely?"]],
      [[null, "(The neon hums. Somebody drops a nickel in the jukebox.)"], ["surprised", "Oh, I know this one!"], ["bashful", "I'm not going to sing. ...I might hum."]]],
    moments: [
      { label: "Steal one of her fries", lines: [
        [["surprised", "Hey! I counted those!"], ["wink", "That'll cost you a sip of your coffee. And a compliment."]],
        [["pouty", "You said you weren't hungry. You always say you're not hungry."], ["happy", "I ordered extra. I know who I married."]]] },
      { label: "Pick a jukebox song", lines: [
        [["beaming", "You remembered! They played this one at the social!"], ["bashful", "You stepped on my foot. I told everyone it didn't hurt. It hurt for a WEEK."]],
        [["happy", "Ooh, a slow one. In a diner!"], ["bashful", "My foot's tapping yours under the table. That's not an accident."]]] },
      { label: "Split a slice of pie", lines: [
        [["neutral", "Mmm. It's good. It's very good."], ["anxious", "Is it better than mine?"], ["beaming", "...You took too long, but you got there. Correct answer."]],
        [["happy", "You get the point and I get the crust. That's marriage."], ["bashful", "I read that in a magazine. All right, I made it up."]]] },
      { label: "Tell her about work", lines: [
        [["neutral", "And did Mr. Hodges ever find his hat?"], ["surprised", "He was SITTING on it?"], ["beaming", "Oh, I wish I'd been there. Tell me again, and do his voice."]],
        [["happy", "I like it when you talk about the office. I can see you in there, all serious."], ["bashful", "I'd have typed for you for free, you know."]]] }],
    leave: [
      [["happy", "Leave her a nice tip. She called me hon."], ["bashful", "I'm so spoiled tonight. Take me home, big spender."]],
      [["neutral", "I put a sugar packet in my purse. For the scrapbook."], ["happy", "What? It's not stealing if it's romantic."]]],
    chat: [["happy", "Your tie's in the ketchup. ...No it isn't. Made you look."], ["neutral", "That sign makes everything pink. Even the potatoes."], ["bashful", "This is my favorite kind of fancy. The not fancy kind."], ["wink", "I could eat a whole other hamburger. Don't tell Mother."], ["happy", "Someday I'll learn to carry four plates like that. Think of the time I'd save!"]] },

  drivein: { label: "Drive-in movie", name: "Drive-in", at: "at the drive-in movie", cost: 1.5, love: 6, tier: 1, days: "any", open: [H(19), H(22)], wear: "gingham", feels: { bored: -45, lonely: -45, sore: -20 },
    see: "sitting in the front seat of your convertible with the top down, at a drive-in under the stars (you face the screen and look back at him over your shoulder when you talk): a black and white romance playing on the big screen (a girl waving goodbye to a train, a waltz by the sea under the moon, a kiss at last), rows of parked cars, the speaker on the door, a big box of popcorn, a plaid blanket",
    arrive: [
      [[null, "(The speaker crackles on the car door, and the big screen flickers to life.)"], ["happy", "I got the big popcorn. The BIG one."], ["bashful", "The picture's that way, I know. I just wanted to look at you first."]],
      [[null, "(Stars above, headlights going out one by one.)"], ["beaming", "It's starting! Shh! ...You weren't talking. I was. Shh, me."], ["happy", "I brought the blanket, so scoot close."]],
      [[null, "(You find a spot in the third row.)"], ["happy", "It's a love story. I read about it in my magazine."], ["bashful", "I brought two hankies. One's for you. Don't argue."]]],
    moments: [
      { label: "Put your arm around her", lines: [
        [["wink", "Did you just do the yawn and stretch? We're MARRIED."], ["bashful", "...Do it again. I liked it."]],
        [["bashful", "Mmm. There it is."], ["neutral", "I've been leaning on the door for ten minutes hoping you'd notice I was leaning."]]] },
      { label: "Share the popcorn", lines: [
        [[null, "(Your hands bump in the box.)"], ["bashful", "Oh! Excuse me, sir."], ["wink", "I waited till you reached in. I've been planning it since the newsreel."]],
        [["happy", "Open wide! Ready?"], [null, "(It bounces off your chin.)"], ["surprised", "Hold still! You're a terrible target. Again!"]]] },
      { label: "Watch the sad part", lines: [
        [["anxious", "He's not going to go back for her. He's going to get on that train."], ["surprised", "He went back! He went BACK!"], ["beaming", "I'm not crying. It's the salt."]],
        [["down", "She waited all that time and he didn't even write."], ["bashful", "You wrote. Every week. I've still got every one, you know."]]] },
      { label: "Steal a kiss", lines: [
        [["surprised", "Right in the middle of the picture?"], ["kiss", "Mmm."], ["bashful", "...What did I miss? Never mind. I don't care."]],
        [["bashful", "The people behind us can see."], ["kiss", "Well. Now they've seen."]]] }],
    leave: [
      [["happy", "The end! They always kiss at the end."], ["bashful", "So we have to, too. It's the rules of pictures."]],
      [["sleepy", "Mmf. I wasn't asleep. I was resting my eyes at the screen."], ["happy", "Drive slow, so I can lean on you."]]],
    chat: [["happy", "She's wearing my hat! Well, mine from the dime store."], ["neutral", "You can see the Big Dipper right over the screen. Two shows for one."], ["bashful", "I haven't followed the story at all. Whose fault is that?"], ["wink", "That car over there hasn't watched one minute. I'm just observing."], ["happy", "If they made a picture about us, who'd play you? I'd make them ask you first."]] },

  drive: { label: "Country drive", name: "Country drive", at: "on a drive in the country", cost: 1.5, love: 7, tier: 1, days: "weekend", open: [H(8), H(18, 30)], wear: "sunday_navy", feels: { bored: -45, lonely: -45, sore: -10 },
    see: "a dusty country road: your turquoise and white convertible with the top down, green hills, wildflowers, and a little white church with a steeple on the hill",
    arrive: [
      [[null, "(You pull over where the road looks out on the hills.)"], ["beaming", "Oh, stop here! No, HERE. Look at it all!"], ["happy", "I can smell clover. I forgot about clover."]],
      [[null, "(June climbs out and smooths her Sunday dress. It took a mile of holding on to her hair to get here.)"], ["happy", "Is my hair a bird's nest?"], ["bashful", "You're supposed to say no straight away."]],
      [[null, "(The engine ticks as it cools. A meadowlark starts up.)"], ["neutral", "Listen to that. No icebox humming, no telephone."], ["bashful", "Just you and me and a bird."]]],
    moments: [
      { label: "Visit the little church", lines: [
        [[null, "(It's cool inside, and it smells of old hymnals.)"], ["neutral", "I said a thank you. I won't tell you what for."], ["bashful", "...It was you. I'm no good at secrets."]],
        [["happy", "It looks just like the one back home. Down to the crooked step."], ["bashful", "I nearly tripped on ours, remember? You caught my elbow. All the way down the aisle I thought, he's got me."]]] },
      { label: "Pick her wildflowers", lines: [
        [["beaming", "For me? You climbed a fence!"], ["happy", "You've got a bee on your collar. Don't move. He likes you. So do I."]],
        [["bashful", "Daisies. The free kind are the best kind."], ["wink", "He loves me, he loves me not, he... I'm not finishing. I like where it stopped."]]] },
      { label: "Let her try the wheel", lines: [
        [["surprised", "Me? Drive? The CAR?"], [null, "(It lurches forward about a yard.)"], ["beaming", "I DROVE! Did you see? I drove us all the way to that rock!"]],
        [["anxious", "Which one's the stopping one?"], ["surprised", "Oh! That one. That one's the stopping one."], ["happy", "I think I'll just honk. I'm very good at the honk."]]] },
      { label: "Dream about the future", lines: [
        [["neutral", "When we're old, let's come and sit right here."], ["happy", "You'll have a cane, and I'll have a great big hat."], ["bashful", "And I'll still make you say my hair looks nice."]],
        [["bashful", "Do you ever think we could have a little garden like that farm? With beans up a string?"], ["happy", "You'd build the string part. I'd do the talking to them."]]] }],
    leave: [
      [["neutral", "The shadows are going long. We ought to head back."], ["happy", "Top down, though. My hair's past saving anyhow."]],
      [["bashful", "I'm going to press one of these flowers in the Bible."], ["happy", "So I can find today again whenever I want it."]]],
    chat: [["happy", "That cow's been staring at you. I don't blame her."], ["neutral", "It's so green it almost hums."], ["bashful", "You look like a picture star, leaning on that car."], ["happy", "I counted eleven barns and one very rude goose."], ["neutral", "Mother would say put your hat on. Mother isn't here."]] },

  picnic: { label: "Lakeside picnic", name: "Lake picnic", at: "on a picnic by the lake", cost: 3, love: 7, tier: 1, days: "weekend", open: [H(10), H(18, 30)], wear: "gingham", eats: true, feels: { bored: -45, lonely: -45, hungry: -45, sore: -20, tired: -5 },
    see: "a blue plaid blanket under a willow tree by a lake: a wicker basket, a plate of deviled eggs, a jar of lemonade, a red rowboat and a little dock, pine trees and hills across the water",
    arrive: [
      [[null, "(June smooths the blanket, sits back, then smooths it again.)"], ["happy", "I made deviled eggs. And lemonade. And the other thing's a surprise."], ["bashful", "It's pie. I can't keep a surprise. It's pie."]],
      [[null, "(The willow makes a little green room at the edge of the water.)"], ["beaming", "This is our spot. I've decided. If anyone comes, we'll look very settled."]],
      [[null, "(The lake is glittering. A fish jumps, somewhere past the dock.)"], ["surprised", "Did you see him? He was showing off!"], ["happy", "Like you at the honeymoon. Except you only caught the one."]]],
    moments: [
      { label: "Try a deviled egg", lines: [
        [["anxious", "Well? It's Mother's recipe, but I put in more mustard. Too much mustard?"], ["beaming", "That's your third! I'm writing to Mother!"]],
        [["happy", "I hid the best one at the back for you."], ["pouty", "...I hid it from me, really. I nearly ate it in the car."]]] },
      { label: "Take out the rowboat", lines: [
        [["anxious", "It's wobbling. Is it supposed to wobble?"], [null, "(She grips both your sleeves, and then, slowly, only one.)"], ["beaming", "We're FLOATING. Look at us! We're like a postcard."]],
        [["happy", "You row and I'll point. Left! No, the other left."], ["bashful", "I don't mind going in circles. You're still in front of me."]]] },
      { label: "Feed the ducks", lines: [
        [["beaming", "That one's Gerald. He's the boss of the others, but he's shy about it."], ["surprised", "Gerald! That was my GOOD crust!"]],
        [["happy", "One for you, one for you... don't push!"], ["bashful", "I like them. They go about in twos."]]] },
      { label: "Lie back and find clouds", lines: [
        [["neutral", "That one's a teapot. That one's a... smaller teapot."], ["bashful", "That one's you. No, honestly. It's got your chin."]],
        [["neutral", "I could stay right here till supper."], ["bashful", "Your arm's going to sleep, isn't it. You can say. ...But you didn't move it."]]] }],
    leave: [
      [["down", "The sun's going off the water."], ["happy", "Help me fold the blanket. You take that end and walk to me. That's my favorite part."]],
      [["happy", "We've got half a pie, one egg, and an ant. The ant's staying."], ["bashful", "That was a perfect day, darling. I mean every crumb."]]],
    chat: [["happy", "Take your shoes off! It's not a picnic with shoes on."], ["neutral", "Hear the frogs? They sound like Father clearing his throat."], ["bashful", "The sun's in your hair. I'm not staring."], ["wink", "I dare you to put a toe in. It's freezing. I won't tell you how I know."], ["happy", "An ant got the cake crumb. Good for him. He's got a family."]] },

  dance: { label: "Starlight Ballroom", name: "Dance hall", at: "dancing at the Starlight Ballroom", cost: 4, love: 8, tier: 1, days: "weekend", open: [H(18), H(22)], wear: "sunday_turquoise", feels: { bored: -60, lonely: -50, sore: 12, tired: 8 },
    see: "the Starlight Ballroom: a big band in white jackets with saxophones and trumpets, a mirror ball throwing lights over the polished floor, midnight blue curtains with gold stars",
    arrive: [
      [[null, "(The band strikes up, and the mirror ball scatters light all over June's dress.)"], ["surprised", "Oh my goodness. It's like dancing inside a jewelry box."], ["bashful", "I practiced in the kitchen. With the broom. You're much better looking."]],
      [[null, "(She checks her gloves, her hem, and then you.)"], ["happy", "Everyone looks so elegant!"], ["anxious", "Do I look alright? I pressed this twice."], ["bashful", "...The way you're looking at me, I'll take that as a yes."]],
      [[null, "(Trumpets! June is already bouncing on her toes.)"], ["beaming", "It's a swing number! Quick, before the floor fills up!"]]],
    moments: [
      { label: "Swing dance", lines: [
        [["beaming", "Rock step, triple step... I'm doing it! Don't let go!"], ["surprised", "Whoops! Sorry, sir! Sorry, ma'am!"], ["beaming", "I only kicked TWO people!"]],
        [["happy", "Spin me! Again! AGAIN!"], [null, "(She lands against your chest, laughing, a curl come loose.)"], ["bashful", "The room's still going round. Hold on to me a second."]]] },
      { label: "Slow dance", lines: [
        [[null, "(The lights go low. She fits just under your chin.)"], ["bashful", "This is the part I came for."], ["neutral", "I can hear your heart. It's keeping better time than the drummer."]],
        [["bashful", "At our wedding you counted out loud. One two three, one two three."], ["happy", "You're still doing it. I can feel your lips move. Don't stop."]]] },
      { label: "Fetch her some punch", lines: [
        [["happy", "Oh, bless you. I'm pink as a radish."], ["wink", "A man asked me to dance while you were gone. I showed him my ring. Like a policeman!"]],
        [["happy", "Mmm. It tastes like red."], ["neutral", "Let's sit out just one. I want to watch the ladies' shoes. ...And rest mine."]]] },
      { label: "Request her song", lines: [
        [["surprised", "He said it's for the lady in the turquoise dress. That's ME!"], ["bashful", "Everybody's looking. Oh, dance with me quick, so I can hide in your shoulder."]],
        [["beaming", "This is the one from the kitchen radio! You noticed!"], ["bashful", "You notice everything, and then you act like you didn't."]]] }],
    leave: [
      [["sleepy", "They're playing the last waltz. My poor feet."], ["bashful", "Carry my shoes and I'll love you forever. I was going to anyway."]],
      [["happy", "I'll be humming that all week. You've been warned."], ["bashful", "Thank you for asking me to dance, mister."]]],
    chat: [["happy", "That trumpet player's cheeks! Like a chipmunk!"], ["neutral", "Watch that old couple. They haven't looked at their feet once."], ["bashful", "I want to be them. In fifty years. With you."], ["wink", "You lead. I'll just steer a little."], ["happy", "There's a star on that curtain that's crooked. I like that one best."]] },

  dinner: { label: "A fancy restaurant", name: "Restaurant", at: "at a fancy restaurant", cost: 10, love: 9, tier: 1, days: "weekend", open: [H(18), H(21, 30)], wear: "sunday_turquoise", eats: true, feels: { bored: -45, lonely: -55, hungry: -70, sore: -20 },
    see: "a candlelit restaurant with a white tablecloth: steaks and red wine, a single rose in a vase, red velvet curtains, the city lights and a full moon in the window",
    arrive: [
      [[null, "(A waiter pulls out June's chair. She nearly curtsies.)"], ["surprised", "There are three forks. What are the other two FOR?"], ["bashful", "I'll just do what you do. Don't do anything silly."]],
      [[null, "(The candle flickers. June takes off her gloves, one finger at a time, like in the pictures.)"], ["bashful", "I feel like somebody else tonight. Somebody with a fur coat."], ["happy", "Then you smile and I'm just me. It's nice."]],
      [[null, "(The city glitters in the window behind her.)"], ["neutral", "Look at all those lights. When I first came here they scared me silly."], ["bashful", "Now I think, well, one of those little squares used to be his office, waiting for me."]]],
    moments: [
      { label: "Make a toast", lines: [
        [["bashful", "To us? Just us?"], ["happy", "To the soda fountain, then. And your sticking-out ears."], [null, "(The glasses ring like a tiny bell.)"], ["beaming", "Ooh! Do it again!"]],
        [["neutral", "My turn. To... to coming home at five thirty."], ["bashful", "It's my favorite time there is."]]] },
      { label: "Tell her she's beautiful", lines: [
        [["down", "Oh, stop. It's only the candle."], ["bashful", "...You can say it once more. If you want. I wasn't quite ready."]],
        [["bashful", "I never know what to do with my face when you say that."], ["happy", "So you're getting all of it. The whole blush. Clear down to my pearls."]]] },
      { label: "Give her the rose", lines: [
        [["surprised", "Out of the vase? Can we?"], ["wink", "The waiter saw. He winked. We're criminals."], ["bashful", "I'm keeping it forever."]],
        [["bashful", "It matches my lipstick."], ["neutral", "Nobody ever gave me roses till you. I used to think they were only for ladies in films."]]] },
      { label: "Order dessert", lines: [
        [["anxious", "It's a dollar! For CAKE!"], ["neutral", "...Oh. Oh my. It's worth a dollar."], ["happy", "Quick, taste it, and help me guess what's in it. I'm going to beat them at it."]],
        [["surprised", "It's on FIRE! They set it on fire!"], ["beaming", "On purpose! Can I do that at home?"], ["pouty", "You said no very fast."]]] }],
    leave: [
      [["bashful", "I don't want to blow the candle out. Let's just leave it lit, like we're still here."], ["happy", "Take me home, handsome."]],
      [["happy", "I folded my napkin into a swan. It looks like a sock."], ["bashful", "I'll remember tonight when I'm ninety. Thank you, darling."]]],
    chat: [["neutral", "Should I have my little finger out? I've got it out. It's getting tired."], ["happy", "That lady's hat has an entire bird on it."], ["bashful", "You clean up awfully nice."], ["wink", "I put a roll in my purse. For later. Shh."], ["neutral", "I'd rather look at you than the view. And it's a very good view."]] },
};
// what she says when he asks her out (at home), by love
const DATE_YES = {
  0: [[["surprised", "You want to take me out? Right now? Me?", "gasp"], ["happy", "I'll get my good shoes. Don't change your mind!"]], [["bashful", "It's been a while since we went anywhere."], ["happy", "I'd like that. I'd like that a lot."]]],
  1: [[["beaming", "A date! A real one!", "hop"], ["happy", "Two minutes. Five. Don't look at the clock."]], [["happy", "Oh, yes please! Let me fix my face and find my purse."]], [["surprised", "Now? Oh! Is my hair alright?"], ["beaming", "Never mind, I'll fix it in the car!"]]],
  2: [[["beaming", "You and me? I've been hoping you'd ask all day.", "hop"], ["bashful", "I may have already pressed my dress. Just in case."]], [["bashful", "You still ask me like you're scared I'll say no."], ["happy", "Yes. Yes, yes, yes. I'll get my purse."]], [["happy", "Give me two minutes to put my lipstick on."], ["wink", "And one minute for you to mess it up."]]],
  3: [[["beaming", "I'd go to the hardware store with you and call it a date.", "hop"], ["bashful", "But this is much, much better. Let me get my purse!"]], [["bashful", "My own husband, asking me out. My stomach still does the flip."], ["beaming", "Yes! Always yes."]], [["happy", "Wait for me by the door, like you used to. Hands behind your back."], ["bashful", "And look surprised at how nice I look."]]],
};
// back home, by love. {place} = where they were
const DATE_HOME = {
  0: [[["happy", "I had a lovely time. I really did."], ["bashful", "I'd forgotten how nice it is, just us two."]], [["neutral", "Home again."], ["bashful", "Would you... ask me again sometime?"]]],
  1: [[["beaming", "That was so much fun!"], ["bashful", "You're supposed to walk me to the door. Well, we're through it. So..."], ["kiss", "Goodnight kiss. It counts at any hour."]], [["happy", "My cheeks hurt from smiling. I'm not complaining."]], [["happy", "I'm telling Mother all about it in my next letter."], ["wink", "Most of it."]]],
  2: [[["bashful", "I kept thinking on the way home, that's my husband. That one there."], ["kiss", "Mwah. Thank you, sweetheart."]], [["happy", "Can we keep courting? Even though you've already got me?"], ["bashful", "I like being asked."]], [["beaming", "I still feel all sparkly."], ["bashful", "Don't let me talk about it all week. ...Alright, let me."]]],
  3: [[["bashful", "You know what my favorite part was? Coming home with you after."], ["kiss", "Mwah. That's for the date. The next one's just because."]], [["happy", "I think I fell in love with you again somewhere around the middle."], ["bashful", "It keeps happening. I should see a doctor."]], [["beaming", "Best date I've ever had. I say it every time, and it's true every time."], ["kiss", "I love you, you wonderful man."]]],
};
const DATE_AGAIN = [[["happy", "Again? You've taken me out once today already!"], ["bashful", "Let me have one to dream about first. Ask me tomorrow."]], [["bashful", "Two dates in one day? I'd faint."], ["happy", "Tomorrow, darling. I want to enjoy this one a bit longer."]]];
ACTIONS.push({ id: "date", b: "act", label: "Take her on a date", tier: 0, love: 0, menu: "dates", when: c => c.awake && !c.inBed });
CONTEXT_RULES.push({ re: /taken me on none|owe me a dozen dates/i, ok: c => !(c.seen && c.seen.dated) });
// lines with no face are narration: no name over the box
const dateNarr = l => { if (Array.isArray(l[0])) l.forEach(dateNarr); else if (l[0] === null) { l[2] = l[2] || ""; l[3] = ""; } };
Object.values(DATES).forEach(d => { d.arrive.forEach(dateNarr); d.leave.forEach(dateNarr); d.moments.forEach(m => m.lines.forEach(dateNarr)); });
// ---------------------------------------------------------------- how she moves while you're out (approved move format, like moves.js)
// Every loop starts and ends in the pose of the picture, so any of them can follow any other. The first one is what she does
// while she talks; the others come round now and then when it's quiet. game.js bakes and plays them (dateBody).
const DATE_POSE = {
  walk: { outfit: "housedress", cs: { apron: "off" }, key: { pose: "stand", turn: -24, look: "player", right_hand: "waist height, out 4 in, forward 6 in", left_hand: "hip, down 2 in, forward 1 in", head_tilt: -5 } },
  icecream: { outfit: "gingham", start: "sit", room: ["chair"], key: { pose: "sit_lap", look: "player", head_tilt: 5 } },
  diner: { outfit: "gingham", key: { pose: "stand", look: "player", elbows: "out", right_hand: "chin, down 1.5 in, forward 2 in, out 1 in", left_hand: "waist height, in 3 in, forward 6 in", head_tilt: -6 } },
  drivein: { outfit: "gingham", key: { pose: "stand", turn: 180, look: "ahead", head_tilt: 6, right_hand: "hip, down 2 in, forward 2 in", left_hand: "hip, down 2 in, forward 2 in" } },
  drive: { outfit: "sunday_navy", key: { pose: "stand_B", look: "player", head_tilt: 5 } },
  dance: { outfit: "sunday_turquoise", key: { pose: "stand", turn: 14, look: "player", right_hand: "shoulder height, out 5 in, forward 4 in", left_hand: "chest height, out 3 in, forward 5 in", hips: { shift: -1.5 }, side_lean: 3, head_tilt: -6 } },
  picnic: { outfit: "gingham", start: "kneel", key: { pose: "kneel", look: "player", right_hand: "lap, right 0.4 in, forward 2.5 in, up 1 in", left_hand: "lap, left 0.2 in, forward 3 in, up 1.4 in", head_tilt: 6 } },
  dinner: { outfit: "sunday_turquoise", cs: { gloves: "off" }, key: { pose: "stand", look: "player", elbows: "out", right_hand: "waist height, in 5 in, forward 6 in", left_hand: "waist height, in 4 in, forward 6 in", head_tilt: 5 } },
};
const DATE_BREATH = { chest: { flex: -1.4 }, neck: { flex: 0.8 } };
const DATE_GLANCE = { turn: 220, twist: 30, look: "player", head_tilt: 0 };            // looking back over her shoulder at the drive-in
const DATE_MOVES = {
  walk: [[4, { t: 2, bones: DATE_BREATH, head_tilt: -3 }],
    [6, { t: 1.6, hips: { shift: 1.2, down: 0.15 }, side_lean: -1.5, head_tilt: -1 }, { t: 3, hips: { shift: 0 }, side_lean: 0, head_tilt: -5 }, { t: 4.6, hips: { shift: -1.2, down: 0.15 }, side_lean: 1.5, head_tilt: -8 }]],
  icecream: [[4, { t: 2, bones: DATE_BREATH, head_tilt: 2 }],
    [6, { t: 1.5, side_lean: 2.5, head_tilt: 9 }, { t: 3, side_lean: 0, head_tilt: 3 }, { t: 4.5, side_lean: -2.5, head_tilt: -4 }]],
  diner: [[4, { t: 2, bones: DATE_BREATH, head_tilt: -4 }],
    [6, { t: 1.5, side_lean: 2, head_tilt: -9 }, { t: 3, side_lean: 0, head_tilt: -5 }, { t: 4.5, side_lean: -2, head_tilt: 0 }]],
  drivein: [[4, { t: 2, bones: DATE_BREATH, head_tilt: 3 }],
    [6, { t: 1.6, side_lean: 3, head_tilt: 11 }, { t: 3.4, side_lean: 2.5, head_tilt: 10 }, { t: 4.8, side_lean: 0, head_tilt: 4 }]],
  drive: [[4, { t: 2, bones: DATE_BREATH, head_tilt: 2 }],
    [6, { t: 1.6, hips: { shift: 1.3, down: 0.15 }, side_lean: -1.5, head_tilt: 8 }, { t: 3, hips: { shift: 0 }, side_lean: 0, head_tilt: 4 }, { t: 4.6, hips: { shift: -1.3, down: 0.15 }, side_lean: 1.5, head_tilt: 0 }]],
  // the ballroom: two beats to each side, in time with the band behind her (its loop is 2.4 seconds)
  dance: [[2.4, { t: 1.2, hips: { shift: 1.5, down: 0.3 }, side_lean: -3, head_tilt: 4, right_hand: "shoulder height, out 4 in, forward 4.5 in, down 1.5 in", left_hand: "chest height, out 4 in, forward 5 in, up 1.5 in" }],
    [4.8, { t: 1.2, hips: { shift: 1.8, down: 0.4 }, side_lean: -4, head_tilt: 5, turn: 4 }, { t: 2.4, hips: { shift: -1.8, down: 0.2 }, side_lean: 3, head_tilt: -7, turn: 22 }, { t: 3.6, hips: { shift: 1.5, down: 0.4 }, side_lean: -3, head_tilt: 4, turn: 8 }]],
  picnic: [[4, { t: 2, bones: DATE_BREATH, head_tilt: 3 }],
    [6, { t: 1.5, side_lean: 1, head_tilt: 10 }, { t: 3, side_lean: 0, head_tilt: 4 }, { t: 4.5, side_lean: -1, head_tilt: -3 }]],
  dinner: [[4, { t: 2, bones: DATE_BREATH, head_tilt: 2 }],
    [6, { t: 1.5, side_lean: 2, head_tilt: 9 }, { t: 3, side_lean: 0, head_tilt: 4 }, { t: 4.5, side_lean: -2, head_tilt: -3 }]],
};
function dateMoveDefs(id) {                 // -> { loops: [def...], turn, look }   (turn and look only at the drive-in)
  const P = DATE_POSE[id], def = (name, seconds, loop, keys) => ({ name: `date_${id}_${name}`, label: name, says: "", seconds, loop, start: P.start || "stand", room: P.room, face: "neutral", keys });
  const o = { loops: DATE_MOVES[id].map(([len, ...ks], i) => def("idle" + i, len, true, [Object.assign({ t: 0 }, P.key), ...ks])) };
  if (id === "drivein") {
    o.turn = def("turn", 0.8, false, [Object.assign({ t: 0 }, P.key), Object.assign({ t: 0.45 }, DATE_GLANCE), { t: 0.8 }]);
    o.look = def("look", 4, true, [Object.assign({ t: 0 }, P.key, DATE_GLANCE), { t: 2, bones: DATE_BREATH, head_tilt: 3 }]);
  }
  return o;
}
// ---- her approved moves on a date (22 Dec): which ones fit where, and each move re-made to begin and end in the pose she's in there
const DATE_UPPER = ["nod_yes", "shake_no", "wave", "blow_kiss"];                     // these fit any pose: at a table, kneeling, on a chair
const DATE_STAND_MOVES = ["twirl", "curtsy", "jump_joy", "stretch", "sway_dance", "skirt_swish", "shy_sway", "model_A", "model_B", "beckon", "surprised", "pouty", "turn_around"];          // (no skirt swish at the ballroom: that dress is a narrow one)
const DATE_PRE = 0.4;
const DATE_CAN = {                           // up = she starts out sitting or kneeling and can get up
  walk: { stand: true }, drive: { stand: true }, dance: { stand: true, extra: ["dance_floor"] },
  picnic: { up: "kneeling on the blanket" }, icecream: { up: "sitting on your chair", extra: ["smooth_skirt"] },
  diner: { table: "sitting in the booth, behind the table" }, dinner: { table: "sitting at the table" }, drivein: { glance: "sitting in the front seat" },
};
// a bite she feeds you (22 Dec). Her hand goes to the very dish in the picture (tools/dates_reach.js works out the places from picture points):
// keys = [seconds, where her hand is, what else changes]; props = [what she holds, from, until, which way it points, then which way, when, over how many seconds, by way of]; gone = while the picture shows the
// dish without it (no end: it stays eaten); over = her arm passes over the table (dates.json "over")
const FORK_REST = [-0.7, 0.65, 0.3], FORK_UP = [0.1, -1, 0.45], SPOON_REST = [0.45, 0.9, 0], SPOON_VIA = [-0.35, 0.05, 1], DATE_FEED = {
  picnic: { feed_egg: { hand: "right", other: "thigh, up 2.5 in, forward 1 in", end: 4.1, gone: [0.95], props: [["deviled_egg", 0.95, 2.95]],
    keys: [[0.4, "waist height, out 7.2 in, forward 5 in, up 1.0 in"], [0.8, "waist height, out 5.9 in, forward 8 in, down 13.3 in", {"side_lean":-13,"lean":20,"heels":0.6}], [1, "waist height, out 5.9 in, forward 8 in, down 13.3 in", {"side_lean":-13,"lean":20,"heels":0.6}], [1.9, "waist height, out 8.1 in, forward 8 in, up 1.5 in"], [2.95, "waist height, out 8.1 in, forward 8 in, up 1.5 in"], [3.6, "waist height, out 7.2 in, forward 5 in, up 1.0 in"]],
    says: "takes a deviled egg from the plate beside you and holds it out for him to eat from your fingers" } },
  icecream: { feed_icecream: { hand: "left", other: "thigh, forward 3.5 in, out 1.5 in, up 1.5 in", end: 5.0, gone: [0.7, 4.2], props: [["empty_spoon", 0.7, 0.95, SPOON_REST], ["ice_cream_spoon", 0.95, 3.1, SPOON_REST, FORK_UP, 1.25, 0.7, SPOON_VIA], ["empty_spoon", 3.1, 4.2, FORK_UP, SPOON_REST, 3.25, 0.7, SPOON_VIA]],
    keys: [[0.6, "waist height, out 11.2 in, forward 5 in, up 13.7 in", {"side_lean":4}], [0.95, "waist height, out 11.2 in, forward 5 in, up 13.7 in", {"side_lean":4}], [1.35, "waist height, out 8.6 in, forward 6 in, up 16.6 in", {"side_lean":3}], [2, "waist height, out 8.2 in, forward 8 in, up 3.5 in"], [3.1, "waist height, out 8.2 in, forward 8 in, up 3.5 in"], [3.75, "waist height, out 8.6 in, forward 6 in, up 16.6 in", {"side_lean":3}], [4.1, "waist height, out 11.2 in, forward 5 in, up 13.7 in", {"side_lean":4}], [4.25, "waist height, out 11.2 in, forward 5 in, up 13.7 in", {"side_lean":4}]],
    says: "takes the long spoon out of the ice cream soda and feeds him a spoonful of ice cream" } },
  diner: { feed_fry: { hand: "right", over: 1, end: 3.7, props: [["french_fry", 0.85, 2.7]], keys: [[0.65, "waist height, out 9.8 in, forward 6 in, down 2.9 in", {"side_lean":-4,"lean":6}], [0.9, "waist height, out 9.8 in, forward 6 in, down 2.9 in", {"side_lean":-4,"lean":6}], [1.6, "waist height, out 7.8 in, forward 8 in, up 6.6 in"], [2.7, "waist height, out 7.8 in, forward 8 in, up 6.6 in"]], says: "takes a french fry from your plate and feeds it to him" },
    feed_burger: { hand: "right", over: 1, end: 5.0, gone: [0.65, 4.2], props: [["empty_fork", 0.65, 1.4, FORK_REST], ["bite_fork", 1.4, 3.2, FORK_REST, FORK_UP, 1.6, 0.6], ["empty_fork", 3.2, 4.2, FORK_UP, FORK_REST, 3.4, 0.5]],
      keys: [[0.55, "waist height, in 1.8 in, forward 8 in, down 1.9 in", {"lean":4}], [0.7, "waist height, in 1.8 in, forward 8 in, down 1.9 in", {"lean":4}], [1.2, "waist height, in 0.9 in, forward 8 in, up 1.7 in", {"side_lean":-2,"lean":6}], [1.5, "waist height, in 0.9 in, forward 8 in, up 1.7 in", {"side_lean":-2,"lean":6}], [2.1, "waist height, out 7.8 in, forward 8 in, up 4.9 in"], [3.2, "waist height, out 7.8 in, forward 8 in, up 4.9 in"], [4, "waist height, in 1.8 in, forward 8 in, down 1.9 in", {"lean":4}], [4.25, "waist height, in 1.8 in, forward 8 in, down 1.9 in", {"lean":4}]], says: "picks up your fork, cuts him a bite of your hamburger and feeds it to him" } },
  drivein: { feed_popcorn: { hand: "left", end: 3.7, props: [["popcorn", 0.9, 2.7]], keys: [[0.65, "waist height, out 3.7 in, forward 5 in, up 11.4 in"], [0.95, "waist height, out 3.7 in, forward 5 in, up 11.4 in"], [1.6, "waist height, out 11.4 in, forward 3 in, up 13.2 in"], [2.7, "waist height, out 11.4 in, forward 3 in, up 13.2 in"]], says: "takes some popcorn from the box between you and feeds it to him" } },
  dinner: { feed_steak: { hand: "right", over: 1, end: 5.0, gone: [0.65, 4.2], props: [["empty_fork", 0.65, 1.4, FORK_REST], ["bite_fork", 1.4, 3.2, FORK_REST, FORK_UP, 1.6, 0.6], ["empty_fork", 3.2, 4.2, FORK_UP, FORK_REST, 3.4, 0.5]],
    keys: [[0.55, "waist height, out 0.8 in, forward 8 in, down 5.7 in", {"lean":5}], [0.7, "waist height, out 0.8 in, forward 8 in, down 5.7 in", {"lean":5}], [1.2, "waist height, out 2.5 in, forward 8 in, down 3.8 in", {"side_lean":-2,"lean":8}], [1.5, "waist height, out 2.5 in, forward 8 in, down 3.8 in", {"side_lean":-2,"lean":8}], [2.1, "waist height, out 8.6 in, forward 8 in, up 3.1 in"], [3.2, "waist height, out 8.6 in, forward 8 in, up 3.1 in"], [4, "waist height, out 0.8 in, forward 8 in, down 5.7 in", {"lean":5}], [4.25, "waist height, out 0.8 in, forward 8 in, down 5.7 in", {"lean":5}]], says: "picks up your fork and feeds him a bite of your steak" } },
};
const DATE_MOMENT_MOVE = { "Try a deviled egg": "feed_egg", "Share the popcorn": "feed_popcorn",  "Swing dance": "dance_floor" };          // moments she acts out
const DATE_SAYS = { turn_around: "turns all the way round to show him her dress from the back, then turns back to him", dance_floor: "really dances: side steps, then a twirl, then more side steps (pick this when he asks you to dance)",
  get_up: "gets up and stands (you stay standing until you sit or kneel down again)", settle: "settles back down where you were" };
// what she can do right now: [[name, what it looks like]...]; up = she has got to her feet
function dateMoveList(id, up) {
  const C = DATE_CAN[id], JM = globalThis.JuneMotion, feeds = up ? {} : DATE_FEED[id] || {}, says = n => feeds[n] ? feeds[n].says : DATE_SAYS[n] || (JM.byName[n] || {}).says || n;
  const names = C.glance ? ["nod_yes", "shake_no", "blow_kiss"] : C.table ? DATE_UPPER : C.up && !up ? ["get_up", ...DATE_UPPER, ...(C.extra || [])] : [...(C.up ? ["settle"] : []), ...DATE_UPPER, ...DATE_STAND_MOVES.filter(n => !(n === "skirt_swish" && id === "dance")), ...(C.up ? [] : C.extra || [])];
  return [...names, ...Object.keys(feeds)].map(n => [n, says(n)]);
}
function dateMoveDef(id, name, up) {
  const JM = globalThis.JuneMotion, P = DATE_POSE[id], C = DATE_CAN[id], stand = { pose: "stand", turn: 0, look: "player" }, base = up ? stand : C.glance ? Object.assign({}, P.key, DATE_GLANCE) : P.key;
  const start = up ? "stand" : P.start || "stand", LEAD = id === "dance" ? 0.6 : 0.4, turn0 = base.turn || 0;
  // every move first holds its first pose for DATE_PRE seconds, so her arms and skirt have settled; the game skips that part
  const make = (keys, seconds, face, extra) => Object.assign({ name: `date_${id}_${up ? "up_" : ""}${name}`, label: name, says: "", seconds: +(seconds + DATE_PRE).toFixed(2), loop: false, start, room: P.room, face: face || "neutral",
    keys: [Object.assign({}, keys[0], { t: 0 }), ...keys.map(k => Object.assign({}, k, { t: +(k.t + DATE_PRE).toFixed(3) }))] }, extra);
  if (name === "stand0" || name === "stand1") { const m = JM.byName[name === "stand0" ? "idle" : "idle_shift"]; return Object.assign({}, m, { name: `date_${id}_${name}` }); }
  const shift = (m, t0, first) => m.keys.map((k, i) => Object.assign({}, k, { t: +(k.t + t0).toFixed(3) }, i ? {} : first));
  if (name === "get_up") {
    const m = JM.byName[P.start === "kneel" ? "kneel_up" : "stand_up"], len = m.seconds + LEAD; return make([Object.assign({ t: 0 }, base), ...shift(m, LEAD), { t: +len.toFixed(2) }], len, "neutral");
  }
  if (name === "settle") {
    const m = JM.byName[P.start === "kneel" ? "kneel_down" : "sit_down"], len = m.seconds + LEAD; return make([...shift(m, 0), Object.assign({ t: +len.toFixed(2) }, P.key)], len, "neutral", { start: "stand" });
  }
  if (DATE_UPPER.includes(name)) {             // only her head and arms move: the rest of her stays as she is
    const m = JM.byName[name], keep = {}; if (C.glance) keep.look = "player";
    const keys = m.keys.map(k => { const q = Object.assign({}, k, keep); if (C.glance && q.right_hand) { q.left_hand = q.right_hand; delete q.right_hand; }          // (the hand on your side)
      if (P.start === "kneel" && q.lean) q.lean = 0; if (q.pose) { delete q.pose; delete q.look; return Object.assign({}, base, { nod: 0, shake: 0, lean: base.lean || 0 }, q); } return q; });
    if (P.start === "kneel" && name === "blow_kiss" && !up) keys.forEach((k, i) => { if (i) k.left_hand = "thigh, up 2.5 in, forward 1 in"; });          // her other arm would press into her chest
    if (P.start === "kneel" && name === "blow_kiss" && !up) keys.splice(1, 0, { t: 0.25, right_hand: "waist height, out 5 in, forward 5 in", left_hand: keys[1].left_hand });          // round her chest, not through it
    return make(keys.concat([Object.assign({}, base, { t: +(m.seconds + 0.15).toFixed(2), nod: 0, shake: 0, lean: base.lean || 0 })]), m.seconds + 0.15, m.face);
  }
  const F = !up && (DATE_FEED[id] || {})[name];
  if (F) {
    const h = F.hand + "_hand", oh = F.hand === "left" ? "right_hand" : "left_hand", lean = base.lean || 0, sd = base.side_lean || 0, k0 = P.start === "kneel" ? { heels: 0 } : {};
    const keys = [Object.assign({ t: 0 }, base), Object.assign({ t: 0.3 }, F.other ? { [oh]: F.other } : {})];
    for (const [t, at, x] of F.keys) keys.push(Object.assign({ t, [h]: at, side_lean: sd, lean, face: "happy" }, k0, x || {}));
    keys.push(Object.assign({}, base, k0, { t: F.end, lean, side_lean: sd, face: "happy" })); keys.sort((a, b) => a.t - b.t);
    const props = F.props.map(([id, a, b, point, then, at, blend, via]) => ({ id, steps: [{ t: 0, hide: true }, { t: a + DATE_PRE, hold: F.hand, point }, ...(via ? [{ t: at + DATE_PRE, hold: F.hand, point: via, blend: blend / 2 }, { t: at + DATE_PRE + blend / 2, hold: F.hand, point: then, blend: blend / 2 }] : then ? [{ t: at + DATE_PRE, hold: F.hand, point: then, blend }] : []), { t: b + DATE_PRE, hide: true }] }));
    return make(keys, F.end, "happy", { props, over: !!F.over, gone: F.gone ? F.gone.map(t => t + DATE_PRE) : null, rev: 2 });          // rev: raise it when these must be drawn anew, though nothing else here changed
  }
  if (name === "smooth_skirt") { const m = JM.byName[name], len = m.seconds + LEAD; return make([...m.keys, Object.assign({ t: +len.toFixed(2) }, base)], len, m.face); }
  if (name === "turn_around") {
    const a = JM.byName.turn_around, b = JM.byName.turn_front, t1 = LEAD + a.seconds, hold = 1.8, t2 = t1 + hold, t3 = t2 + b.seconds + LEAD;
    return make([Object.assign({ t: 0 }, base), ...shift(a, LEAD, { turn: 0 }), ...shift(b, t2, {}), Object.assign({ t: +t3.toFixed(2) }, base, { right_foot: "home", left_foot: "home" })], t3, "happy");
  }
  // the standing moves: from her pose into the move, once through (or twice round for the ones that go on), and back
  const parts = name === "dance_floor" ? [["sway_dance", 1], ["twirl", 1], ["sway_dance", 1]] : [[name, JM.byName[name].loop ? 2 : 1]], keys = [Object.assign({ t: 0 }, base)]; let t = up ? 0 : LEAD, turns = 0, face = null;
  if (up) keys.pop();
  for (const [n, times] of parts) { const m = JM.byName[n]; face = face || m.face;
    for (let i = 0; i < times; i++) { keys.push(...shift(m, t, { turn: turns }).map(k => k.turn && turns && k.turn !== turns ? Object.assign(k, { turn: k.turn + turns }) : k)); t += m.seconds; }
    if (n === "twirl") turns += 360;
    if (m.loop && parts.length === 1) keys.push(Object.assign({}, m.keys[0], { t: +t.toFixed(3) }));
  }
  if (name === "skirt_swish") { t += 0.3; keys.push({ t: +t.toFixed(2), grab: { right: false, left: false }, pose: "stand", look: "player" }); }          // she lets go of her skirt first
  if (name === "pouty") { t += 0.4; keys.push({ t: +t.toFixed(2), pose: "stand", look: "player", twist: 0 }); }          // she uncrosses her arms first
  if (name === "curtsy" && turn0) keys[1] = Object.assign(keys[1], { right_foot: "home", left_foot: "home" });
  let end = t + LEAD; if (id === "dance") end = Math.ceil(end / 1.2 - 1e-6) * 1.2;          // she comes back in on the beat
  const last = keys[keys.length - 1]; if (last.t > t - 0.001 && last.t >= t) t = last.t;
  keys.push(Object.assign({ hips: {} }, base, { t: +end.toFixed(2), turn: turn0 + turns, right_foot: "home", left_foot: "home" }));
  const o = []; for (const k of keys) { if (o.length && k.t - o[o.length - 1].t < 0.02) { o[o.length - 1] = Object.assign({}, o[o.length - 1], k, { t: o[o.length - 1].t }); } else o.push(k); }
  return make(o, end, face, JM.byName[parts[0][0]].feet0 && up ? { feet0: JM.byName[parts[0][0]].feet0 } : {});
}
