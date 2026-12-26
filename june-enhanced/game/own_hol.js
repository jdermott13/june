// June (Enhanced): more of her own words for the holidays and special days (24 Dec, asked for by the person). Faces as in own_talks.js.
// "# hello <day>"  the first thing she says that day      "# day <day>"  her hellos for the rest of it
// "# eve <day>"    the day before, once                   "# gift <day>" the first present of the day
// "# on <day>", "# near <day>"  her thoughts on the day, and in the few days before it
// "# greet <activity>", "# react <action> 0", "# missed"  as in own_stock.js; missed = he wasn't there at midnight
// The day lines can come at any waking hour and in any room, so they name neither (or the hour is checked by a rule below).
const OWN_HOL = String.raw`
# hello newyear_eve
B: Happy New Year's Eve! // h: I've got the streamers up, and I've only got one stuck to me.
h: It's the very last page of the calendar. // b: I'm a bit sorry to see it go. It had you all over it.
b: Is it too early to be excited about midnight? // h: Never mind. I already am.
h: Tonight we stay up. // n: I've had a talk with my eyelids about it.
# hello newyear
B: Happy New Year! // b: You're the first thing I've looked at in it. I planned it that way.
h: Good morning, brand new year! // b: It looks a lot like the last one. I'm glad. I liked that one.
h: Black-eyed peas for luck, and you for everything else. // B: Happy New Year, darling!
b: I made three resolutions, and two of them are about you. // h: Happy New Year!
# hello valentine
b: Happy Valentine's Day. // d: I was going to say it with a flourish, and then I went shy.
B: Be mine! // h: It says so on the little candy heart. It's very bossy.
h: Happy Valentine's Day, sweetheart! // b: There's a heart on the cake, a heart on the door, and one right here that's going like a drum.
b: I loved you before it was on the calendar. // h: But isn't it nice to have a day for it?
# hello patrick
B: Top of the morning! // n: I don't know what it's the top of. // h: Happy St. Patrick's Day!
h: Look up in the kitchen. Shamrocks! // b: My scissors hand's never been so tired. Happy St. Patrick's Day!
h: Happy St. Patrick's Day, me boyo. // b: ...I won't do the accent again. I heard it, too.
# hello april
n: Your shoe's untied. // B: April Fool! // b: ...Oh. It really is untied.
n: I've sold the couch. // B: April Fool! // h: Your face!
w: I'm not going to play any tricks on you today. // h: Not one. // B: ...See, now you'll worry all day. That's the trick!
# hello easter
B: Happy Easter! // h: There are five eggs hidden, and I've already forgotten where I put one of them.
h: Happy Easter, darling. // w: I'll say "warmer" and "colder," but only if you ask nicely. There are five eggs.
h: The Easter Bunny's been! // b: She's about my size, and she's got dye up to her wrists. She hid five eggs.
# hello memorial
n: The flag's out. // b: It's a quiet sort of day, isn't it? I'm glad you're in it.
n: I've been thinking about all the mothers today. // b: And how yours and I got our letters. Stay near me a bit?
b: I just want to look at you a minute. // n: There are people who'd give anything to. I don't forget it.
# hello july4
B: Happy Fourth! // h: There's pie and there's bunting, and there'll be bangs at a quarter to nine.
h: Happy birthday to the whole country! // b: I didn't know what to get it, so I made a pie.
B: It's the Fourth of July! // h: I'm going to jump at every single firecracker, and I'm going to love it.
# hello halloween
w: Boo. // b: Was that good? I've been practicing on the coatrack. Happy Halloween!
h: Happy Halloween! // a: Don't creep up on me today. // b: Well. You can creep up a little.
h: The pumpkins are out, and the candy's in the bowl. // b: Most of it's in the bowl.
# hello veterans
b: Good day, soldier. // h: I know, I know, no fuss. I only put the flag out and made your favorite coffee.
b: Thank you for coming home. // h: There. I say it once a year, and then I'll leave you be.
h: I stood up straight and saluted the flag this morning. // b: Mrs. Kowalski saluted back.
# hello thanksgiving
B: Happy Thanksgiving! // p: No picking at the turkey. // w: I've counted the crispy bits.
h: Happy Thanksgiving, darling. // b: I started my list of what I'm thankful for, and I ran out of envelope.
B: The turkey's done! // h: I told it to be brave, and it was. Happy Thanksgiving!
# hello birthday
B: Guess who's having a birthday! // b: It's me. I couldn't wait for you to guess.
b: You put up a banner. // h: Nobody ever put my name up anywhere before. It looks so important.
h: I woke up, and I was older, and there were balloons. // B: I recommend it!
# hello anniversary
B: Happy anniversary, husband! // b: I still get a shiver when I say that. The husband part.
h: On this day, you said "I do," and I said it before the minister had finished asking. // b: Happy anniversary, darling.
b: I've been humming the wedding march since I woke up. // h: Happy anniversary. I'd walk down it all over again.
# hello xmaseve
B: It's Christmas Eve! // h: I've wrapped everything that holds still.
h: Merry Christmas Eve! // b: I'm so excited I put the salt in the icebox.
b: Listen. // h: Doesn't it sound different out there? It always does, on Christmas Eve.
# hello christmas
B: Merry Christmas, darling! // b: I've been awake since it was dark, waiting for it to be polite to say so.
B: It's Christmas! It's Christmas! // h: I'm a grown woman. It's Christmas!
b: Merry Christmas. // h: Whatever's under that tree, I've already got the big one.
# day newyear_eve
h: There's not much left of this year. // b: Come and help me use it up.
n: I've been trying to remember January. // h: You were in it. That's all I've got.
h: I taught myself to say "Happy New Year" with a cracker in my mouth. // b: It was a slow minute.
b: I'm going to stay awake if I have to prop my eyes open with clothespins.
h: What shall we do differently next year? // b: I can't think of much.
h: I love a day with a party at the end of it, even if it's only a party of two.
n: I had one more thing to do this year. // h: Oh, here you are. That was it.
# day newyear
h: I wrote the date, and I got the year right! // B: On the first try!
b: So far, so good. // h: It's a very clean year. I've only dripped on it once.
h: They say what you do today, you'll do all year. // b: So come here and be nice to me.
n: I've kept all my resolutions so far. // w: I've been very careful not to do anything.
h: Hello, New Year's husband. // b: You look exactly like last year's. Oh, good.
n: I'm eating black-eyed peas for luck. // b: I had thirty. I wanted to be sure.
z: I haven't had a wink since last year. // h: Last year! It's still funny!
# day valentine
b: Oh, it's my valentine! // h: I'd know him anywhere.
h: Have a candy heart. // b: That one says "Cutie Pie." I didn't pick it out on purpose. I did.
b: I've been in love all day. // h: It's very hard to dust like this.
h: I found another paper heart in my pocket. // b: Here. It must be yours.
b: I keep looking at the clock and then at you. // d: I don't know why. I'm not going anywhere.
h: Mother always said, "Marry somebody who'd send you a valentine in July." // b: I think I did.
B: Kiss me, it's the law today!
# day patrick
w: I still don't see any green on you. // h: I'm only pointing it out.
h: I looked for a four-leaf clover, and I found a dandelion. // b: I made the wish anyway.
n: Is there any Irish in you? // h: There will be after supper.
h: I'm feeling lucky. // b: But I felt like that yesterday, and it wasn't even St. Patrick's Day.
b: If there's gold at the end of that rainbow, I'd like new kitchen curtains.
h: I tried a jig. // n: The knickknacks didn't care for it.
# day april
n: There's something on your back. // B: No, there isn't! April Fool!
a: What did you do? // n: You've got a look. // h: You'd better not have done anything to my sugar.
b: I can't think of another trick. // h: Just pretend I got you. Go on. Gasp.
n: I've decided to become a sailor. // B: ...I can't keep it up! April Fool!
p: I put a rubber egg in the carton, and I forgot. // h: I tried to crack it for five minutes.
w: I'd check your coat pockets, if I were you. // h: There's only a note in there. A nice one.
# day easter
h: Hippity hop. // b: I don't know why I said that. It's the day for it.
h: I hid those eggs so well I impressed myself. // b: I nearly drew myself a map.
h: I've eaten the ears off my chocolate rabbit. // b: He can't hear me coming back for the rest.
b: I like Easter. // h: Everything's got a second chance and a new hat.
n: Egg salad tomorrow. // n: And the next day. // h: I may have dyed too many.
h: I do like an Easter hat. // b: On some of them, the whole garden's come along.
# day memorial
b: There you are. // n: I was sitting with my thoughts. They're better company with you.
n: I've left the radio low today. // b: It seemed right.
b: Tell me about one of them, if you want to. // n: Or don't, and I'll just sit by you.
n: I keep counting how lucky I am. // b: I don't get to the end of it.
n: The whole street's got its flags out. // b: Nobody said a word about it. They just all did.
# day july4
s: Was that a bang? // h: ...It was the icebox. I'm a bit jumpy.
h: Have some pie, for your country. // b: Have two. Be a patriot.
B: Hello, Yankee Doodle!
h: I've waved my little flag at two cars and a dog.
h: I can smell everybody's hot dogs. // b: I'm going to burst from looking forward to things.
b: I like that the whole town looks up at the same time tonight.
h: Doesn't everybody look nice in red, white and blue? // b: Even the pie.
# day halloween
s: Oh! // b: Don't walk so quietly today! My heart's in my hair.
n: Did you hear that? // a: That scratching? // h: ...It was the broom. I leaned it there myself.
h: How many caramels are left? // w: No, don't count them. Please don't count them.
h: The littler pumpkin looks worried. // b: I told him it's only one night.
w: Trick or treat? // h: I'll have the treat. It's you. You can put me down as easy to please.
b: I told myself a ghost story, and now I can't go in the pantry.
n: That cat of Mrs. Kowalski's has been sitting on our wall all day, on purpose. // h: He knows what day it is.
# day veterans
b: I'm not making a fuss. // h: I'm only standing here being proud, very quietly.
h: The mailman saw the flag and asked was it for you. // b: I said yes before he'd finished.
b: You never talk about it much. // n: That's all right. I just want you to know I know.
b: I got out your picture in your uniform. // h: You look so young, and your hat's too big.
h: Can I hold your arm a minute? // b: No reason. I'm showing off.
# day thanksgiving
h: I'm thankful for elastic. // b: Ask me why after the pie.
h: The parade was on, and I waved at a balloon. // b: It was only polite.
n: If anybody asks, the cranberry sauce is supposed to be shaped like the can.
b: I set two places, and it looked like a lot of love for one turkey.
h: I've thought of another thing. // b: I'm thankful for your ears. They're very nice ears.
b: It smells like home. // h: The old one and the new one, both at once.
h: Wishbone or drumstick? // w: Choose carefully. It says a lot about a man.
# day birthday
B: It's still my birthday! // h: I checked.
h: You have to be nice to me today. // b: You're always nice to me. All right, carry on.
b: One of the balloons has been following me around. // h: I think it's shy.
h: I had cake for breakfast. // b: Nobody stopped me. That's what being grown up is.
b: I don't feel older. // n: My knees do. // h: But I don't.
h: Mother telephoned, and Daddy got on and said "Well, happy birthday," and got off again. // b: That's a speech, for Daddy.
b: I don't want a thing. // h: I look around, and it's all here already. There's even a banner.
# day anniversary
b: Hello, groom. // h: You clean up very well.
h: I tried to remember what we had to eat that day. // b: I can't. I only remember your tie.
b: Do you remember the rice? // h: I was finding it in my shoes for a week.
h: If we were getting married right now, I'd be late. // b: I'd have stopped to look at you.
b: Mrs. Kowalski asked me what the secret was. // h: I said, "He laughs at my gravy."
b: I read our vows over. // d: I'd still sign them.
B: Still married! // h: I just like to check.
# day xmaseve
h: I can't sit still. // b: I've fluffed that wreath four times.
s: Don't go in there! // b: ...I'm wrapping. Close your eyes and turn around.
h: They're singing on the radio, and I'm singing in here. // b: I think I'm a bar ahead.
b: I love tonight more than tomorrow, nearly. // h: It's all still going to happen.
h: I put out a cookie for Santa. // w: And one for his helper, if he'd like to taste it now.
n: Did you ever notice how quiet it gets? // b: The whole street knows what night it is.
# day christmas
B: Merry Christmas again! // h: I'm going to say it every time you walk in.
b: Is there anything nicer than a day with nothing in it but this?
h: I'm full of cookies and good will. // b: Mostly cookies.
h: There's a bow stuck to you. // b: Leave it on. I'm keeping what's underneath.
b: I telephoned home, and they all shouted at once. // h: I couldn't hear a word. It was lovely.
h: Come and sit in the wrapping paper with me. // b: I'm not ready to be tidy yet.
z: I'm so happy I'm sleepy.
# eve newyear_eve
h: Tomorrow's the last day of the whole year. // b: I want to be all caught up on kisses before it's over.
n: I'm finding out if I can still stay up till midnight. // z: So far, no. // h: I've got till tomorrow.
# eve valentine
b: I need to know if you like pink cake. // h: No reason! It's only a question about cake.
w: If you find a bit of red paper on the floor, you didn't.
# eve patrick
h: I've got a cabbage the size of a hatbox. // w: Tomorrow you'll find out why.
h: Lay out something green for tomorrow. // b: Don't say I didn't warn you.
# eve april
w: Sleep well tonight. // h: That's all I'm saying. Sleep well, and tap your eggs tomorrow.
h: What's the date tomorrow? // B: Oh, nothing! No reason!
# eve easter
h: My fingers are six different colors. // b: It's Easter tomorrow, and I've been at the dye.
w: If you hear somebody creeping about in the night, it's a rabbit. // h: A rabbit in slippers.
# eve memorial
n: I ironed the flag for tomorrow. // b: I went slowly. It seemed the right way to do it.
# eve july4
B: It's the Fourth tomorrow! // h: I've been stirring lemonade for the whole army.
h: I've got the bunting over my arm and nails in my pocket. // b: I'd like somebody tall, about now.
# eve halloween
h: Halloween tomorrow! // a: I've already scared myself twice, just getting ready.
w: You'll never guess what I'm going to be. // b: Don't guess! I'd tell you!
# eve veterans
b: Tomorrow's your day, you know. // h: I'll be very quiet about it. I'll only hum.
# eve thanksgiving
a: The turkey's bigger than I remembered. // h: We keep looking at each other.
h: I've made the pies ahead. // w: If one of them has a slice missing tomorrow, I'd like you to know it was the mice.
# eve birthday
b: I'm not saying anything about tomorrow. // h: I'm just standing here, not saying it.
h: This is my last day of being this old. // b: I think I did it pretty well.
# eve anniversary
b: Tonight, the night before, I couldn't eat a thing. // h: Daddy had my supper.
h: Tomorrow you'd better remember something. // w: I'll give you a hint. I wore white.
# eve christmas
h: One more sleep! // b: I know. I'm a married woman. One more sleep!
# gift birthday
b: Oh, you shouldn't have! // h: I was hoping you would, though.
s: A present, too? // b: The cake was a present. You're a present. I'm going to run out of thank-yous.
b: I'm going to open it slowly. // h: ...That was slowly!
# gift anniversary
b: You remembered. // h: I'd have forgiven you if you hadn't. By suppertime.
b: Something from my husband, on our day. // d: I'm going to need a minute.
# gift valentine
b: For your valentine? // h: That's me! I'm her!
b: My heart just went thump. // h: Put your hand here. Did you hear it?
# on newyear_eve
A whole year, and I hardly broke anything important.
I'm going to be wide awake at midnight. I'm going to be. I'll just rest one eye.
I hope I do it right when the clock strikes. What if I sneeze?
The champagne's sitting in there in its bucket like a guest who's come early.
Somewhere it's already next year. That makes me feel dizzy.
If I could keep one day from this year, I'd have to have a very big jar.
I sweep the old year out the back and let the new one in the front. Grandma's orders.
# on newyear
It's so new it squeaks.
I'm not going to worry this year. I'll start worrying about that tomorrow.
Every calendar in the world has got a clean first page today.
I'd like this one to be just like the last one, only with better pie crust.
It's a quiet sort of day. Everybody's being careful with it.
# on valentine
Everywhere I look, there's a heart, and I'm the one who put it there.
He's my valentine every day. Today I'm just allowed to say it louder.
If I eat one more candy heart, I'll start talking like one.
I'd have married him without the flowers. The flowers don't hurt, though.
I thought of the first valentine I ever wanted to send him. I didn't dare.
# on patrick
The whole house smells of cabbage, and I've decided that's lucky.
I'm not Irish. I'm only wearing it.
If I met a leprechaun, I'd ask him about drapes.
I cut out a shamrock with my tongue between my teeth. It came out better.
# on april
I'd be a terrible spy. I'd tell them before they asked.
I should have put a rubber mouse in his hat. I'd have felt so bad about it, though.
He's being very quiet. On the first of April. I don't like it.
I tricked myself. I set a trap, forgot, and walked right into it.
# on easter
There's an egg somewhere even I can't find. We'll smell it in May.
The tulips are all leaning the same way, like they're listening.
Six chocolate eggs, and it isn't even evening.
Everything looks scrubbed today. Even the sidewalk.
I've never kept a straight face so long as when he looks near one of my hiding places.
# on memorial
I'll say their names tonight. The ones he told me. I'd like somebody to.
It's a pretty day. That makes it harder, somehow.
I hold his hand a little tighter today. I don't think he minds.
There's a mother on every street who isn't having a holiday.
# on july4
I can hear a band practicing, a long way off. The drum's very keen.
Red, white and blue. Blueberries, strawberries, whipped cream. I'm a genius.
I won't cover my ears this year. ...I'll only cover one.
Mrs. Kowalski's cat's under the porch already. He's got the right idea.
It's nice, a birthday where everybody's invited.
# on halloween
Every creak in this house has saved itself up for today.
I'm not afraid of ghosts. I'm afraid of them being behind me.
The candle makes his crooked smile wobble. I like him better crooked.
I looked under the bed. Just my slipper. It gave me quite a turn.
The candy bowl and I have an understanding.
# on veterans
I wonder if he thinks about it today. I won't ask. I'll just stand close.
I'd like to thank whoever was next to him over there.
His old coat's still in the closet. I gave it a little pat.
He'd say he only did his job. I know better.
# on thanksgiving
I've thanked the Lord, the butcher, and the oven, in that order.
Too many potatoes. There's no such thing. There might be such a thing.
I'm so full of thanks I might need a bigger apron.
Mother's got everybody around her table today. I've got everybody around mine, too. He's one.
I'd like to be remembered for my stuffing.
# on birthday
I wonder if anybody can tell by looking.
I'm going to wear the paper hat until it falls apart.
It's silly to love a balloon this much.
I made my wish early, in case I forget it by the candles.
I hope Mother's having cake, too. She did most of the work.
# on anniversary
I can still hear Mother sniffling in the front pew.
He was so pale at the altar, I wanted to give him my chair.
I got rice down my back and a husband. It was a very good day.
I'd like to go back and stand in the doorway, and watch us being so nervous.
My ring's got a scratch on it now. I like it better.
# on xmaseve
I'll listen for bells. I know. I'll listen anyway.
There's one present I haven't hidden well enough. I'll hide it again.
The whole street's gone quiet, and every window's got a light in it.
I ate the gingerbread man's hat. He'll look better without it.
I can't wait to see his face tomorrow. I'll be watching him and not my own.
# on christmas
I've saved every ribbon. I look like a maypole.
There's cinnamon in the air and paper in my hair.
I don't want to turn a single light off today.
Nobody's got anywhere to be. The whole world's in its slippers.
I thought I'd miss home today. And I do, a little. But I'm in it.
# near newyear_eve
b: Will you stay up with me on New Year's Eve? // h: I'm asking early, so I'm first on the list.
I'd better finish everything I said I'd do this year. ...I'd better finish some of it.
h: It's almost a whole new year. // n: Have we used up all of this one?
# near newyear
I ought to think up a resolution I can keep. "Eat more pie." There.
# near valentine
I've got red paper in my shoes, my sewing basket, and I think my hair.
w: I'm baking something pink soon. // h: That's not a clue. Yes, it is.
# near patrick
I've got to find a cabbage with a nice personality.
# near april
I'd like to play one trick on him. A kind one. One he'd laugh at right away.
# near easter
h: Do you think you're a good egg hunter? // w: I'm only asking for the rabbit.
Lilac ribbon or yellow ribbon? It's a very serious hat.
# near memorial
I'll write to his mother this week. She'll be thinking of it, too.
# near july4
I've put my name down for blueberries. The whole street wants blueberries.
h: I hope it's clear for the fireworks. // b: I've been having a word with the sky.
# near halloween
n: What do you do when you hear a noise on Halloween? // b: I hold on to you. That's my whole plan.
The wind's been practicing its moaning.
# near veterans
b: I got the flag down from the closet. // h: It's nearly your day, whether you like it or not.
I'll starch the flag, and I'll make him something he likes, and I won't say a word. Hardly a word.
# near thanksgiving
h: White meat or dark? // n: I'm writing it down. I'm writing everything down.
I dreamed the turkey came to the door and asked for me by name.
# near birthday
I'm not hinting. I left that catalog open on the table by accident. Twice.
I hope nobody goes to any trouble. I hope somebody goes to a little trouble.
# near anniversary
I got the wedding picture down and dusted us both.
I want to surprise him on our day. I'll have to not tell him. That's the hard part.
# near christmas
w: Somebody's been near the presents. // h: The tag's facing the other way. I notice these things.
I've gone to the mailbox twice for cards. I've got them all lined up like a choir.
# greet nyeve
z: I'm awake! // h: I was only checking the inside of my eyelids.
h: Come sit! There's an orchestra on, and everybody sounds so dressed up.
b: I'm saving you a seat and a kiss. // h: You can have the seat now.
n: What time is it? // h: What time is it now? // B: How about now?
h: I took my shoes off. // b: They'll go back on for midnight. I want to be tall enough.
b: I've been going over the year. // h: You come up quite a lot.
h: I practiced the countdown. // b: I got it right going down. Going up, I'm hopeless.
# greet fireworks
B: Look! Look up! // h: Oh, the gold ones, they come down like a willow tree!
s: Oh! // b: I only jumped a little. Stand behind me.
h: Quick, come here! // b: I didn't want to see the good ones without you.
h: I like the one that goes "fweee." // B: There! That one!
b: They light up your whole face. // h: I'm missing half of them.
B: Ooooh! // h: Go on, you have to say it, too. It's the rule. Ooooh!
h: You can hear the whole street go "ahhh." // b: And then one dog.
# greet treats
h: You're just in time! We're nearly out of caramels. // b: I may have been testing them.
s: Oh! It's you! // b: I nearly gave you a caramel. // h: Here, have a caramel.
B: Somebody came as a mailbox! // h: He couldn't bend, so I had to post the candy in.
b: One of them said, "Thanks, lady." // h: I looked behind me for the lady.
a: That tall one didn't say a word. // n: He only held out his bag. // h: ...He said "God bless you" when I sneezed, so I think he's all right.
h: Hold the bowl a minute? // b: I've been brave with both hands, and one of them's tired.
b: Every time the gate squeaks, I jump. // h: And every time, it's somebody very short.
# greet feast
B: There you are! // h: Sit, before the gravy gets a skin on it.
h: I don't know where to put anything. // b: There's a bowl of beans on my chair.
b: I'd like to say grace first. // h: It's a long one this year. You're in it.
h: Take a bit of everything. // b: And then take a bit more of everything, so nothing feels left out.
B: Look at that bird! // b: I did that. Me! I want to have my picture taken with it.
h: Pass the potatoes. // b: I just like saying it. It sounds like a holiday.
# react hol_toast 0
h: To us! // b: Clink softly. They're the good glasses. They're the only glasses.
b: To all the ordinary days. // h: Those are the ones I like best.
B: Ooh, it tickles! // h: I feel very worldly. I've got hiccups.
# react hol_resolve 0
h: I'm going to learn to parallel park. // n: First I'm going to learn to drive.
b: I'm going to say hello first to one new person a week. // h: Out loud. The dog doesn't count.
h: I'm going to finish what I start. // b: I've got half a list of ways to do it.
# react hol_bemine 0
B: Yes! // b: I wrote it on my hand this morning, in case you asked. See? "Yes."
b: You already won me, you know. // h: But I'll be won again. I don't mind a bit.
# react hol_bday 0
b: You sang! // B: You sang all of it! Even the high part! Nearly!
h: Thank you, darling. // b: I like how it sounds when you say it. Like it's good news.
# react hol_anniv 0
b: And they said I'd never get you to hold still long enough. // h: Happy anniversary, my darling.
h: I'd pick you again. // b: Out of the whole church. Out of the whole town. I'd point right at you.
b: Happy anniversary. // d: I was so scared that day, and I haven't been scared of it since.
# react hol_eastertalk 0
h: That one's got stripes. // b: That one was meant to have stripes. // n: That one's had an accident.
b: You really like them? // h: Onion skins! That's what makes the brown ones. Grandma taught me.
# react hol_remember 0
n: We could light a candle. // b: We don't have to say anything. We could just light it.
b: I'm so proud of you. // n: And I'm sorry for all of them. I didn't know a person could be both at once.
# react hol_picnic 0
h: Mother's potato salad, and ants, and the band playing the same three songs. // b: And you, across the blanket, pretending not to look.
h: You won me a tin whistle at the ring toss. // b: I drove everybody mad with it until August.
# react hol_thanks 0
b: I'm thankful for the sound of you wiping your feet. // h: It's a funny thing to love. I love it.
b: I had a big list, and now you're looking at me, and it's just the one thing.
h: I'm thankful you like dark meat. // B: We'd never have lasted otherwise!
# missed
B: Happy New Year! // p: You're late for it! // h: It's still very fresh, though. Come and have some.
b: I kissed the clock at midnight, since you weren't by. // h: It wasn't the same. Happy New Year, darling.
h: It came in so quietly. // b: I told it to wait for you, but you know how they are. Happy New Year!
`;
const HOL_DAY = {};          // her hellos for the rest of a special day: { day: [lines] } (filled from "# day" in own.js, said in greet)
CONTEXT_RULES.push(
  { re: /top of the morning|Good morning, brand new year/i, ok: c => c.min >= H(4) && c.min < H(11, 30) }, { re: /Is it too early to be excited|There's not much left of this year/i, ok: c => c.min >= H(4) },
  { re: /There will be after supper|bangs at a quarter to nine|looks up at the same time tonight|Ask me why after the pie/i, ok: c => c.min >= H(4) && c.min < H(15) },
  { re: /it isn't even evening/i, ok: c => c.min < H(17) }, { re: /every window's got a light in it/i, ok: c => c.min >= H(17) || c.min < H(1) },
  { re: /been in love all day|sitting on our wall all day/i, ok: c => c.min >= H(13) }, { re: /Tonight we stay up|I love tonight more than tomorrow/i, ok: c => c.min >= H(4) },
  { re: /burst from looking forward/i, ok: c => c.min >= H(4) && c.min < H(20, 40) },
  { re: /The parade was on/i, ok: c => c.min >= H(11) }, { re: /I'll say their names tonight/i, ok: c => c.min < H(20) });
