// June (Enhanced): more she understands, what she brings up of what he told her, and the year going round (24 Dec, round 4). Read by own.js.
"use strict";
// same format as own_lines.js / own_more.js
const OWN_TALK4 = String.raw`
# watchthing | 0
~ wanna watch something; want to watch something; let's watch something; can we watch something tonight; let's see what's on
! ^(wanna|want to|let'?s|can we|do you want to) (watch|see) (something|anything|a show)\b
= h: Yes! You pick, and I'll talk all the way through it. // b: I'll try not to.
= h: Something with singing. // b: Or something with a dog. I'm easy.
# shaving | 0
~ i cut myself shaving; i nicked myself shaving; i cut my chin; i nicked my chin
! \b(cut|nicked) my (chin|face|cheek)\b|\bnicked myself\b|\b(cut|nicked) myself (while |when i was )?(shaving|cooking|slicing|chopping|peeling|on (the|a|some) (can|tin|paper|glass|edge|nail|fence|thorns?))
= a: Oh! Let me see. // h: It's only a nick. Hold this on it, and look brave.
= h: You've got a bit of paper stuck to you. // b: You look like a parcel. A handsome one.
# whatperfume | 0
~ what perfume is that; what are you wearing that smells so good; is that a new perfume; what's that scent; what is that smell on you
= b: It's only soap, and a bit of vanilla. // h: I put some behind my ears, off the spoon.
= h: Do you like it? // b: I put it on for you, and then I thought you hadn't noticed.
# coldcoffee | 0
~ this coffee is cold; my coffee's cold; the coffee got cold; my coffee went cold; my tea is cold
! \b(coffee|tea|supper|dinner|food|soup)('?s| is| got| went| has gone| gone)( gone)? (cold|lukewarm)\b
= h: Then it's been waiting for you as long as I have. // b: Give it here. I'll warm it up.
= n: Is it? // h: You talked too long. It was a good story, though.
# imwet | 0
~ i'm soaked; i'm soaking wet; i'm drenched; i got caught in the rain; i got rained on; i'm wet through; my shoes are wet
! \b(soaked|drenched|soaking wet|wet through|dripping wet)\b|\bcaught in the rain\b|\brained on\b
= s: You're dripping! // h: Stand on the mat. Don't move. Now, coat, hat, shoes, and then me.
= a: You'll catch your death! // b: Come here. You look like something the Kowalskis' cat would leave.
# whocalled | 0
~ who was that on the phone; who called; who was on the phone; who were you talking to; who was that
! \bwho (was|is|called|were you|are you) ?(that |it |talking to |speaking to )?(on|to)? ?(the )?(tele)?(phone)?$
= n: Only a wrong number. // h: We had a lovely talk.
= h: Mrs. Kowalski. // b: She wanted to know if I was busy, and then she told me about her knees.
# friendmoving | 1
~ my best friend is moving away; my friend is moving away; my friend moved away; my brother is moving away; my buddy moved out of town
! \bmy .{2,20}\b(is moving|moved|'s moving|are moving) (away|out of town|to )
= n: Oh, {pet}. That leaves a hole, doesn't it? // b: I know that one. I was the one who moved.
= n: It's a long way to go for a cup of coffee. // h: You write to him. I'll do the envelopes. I've got the hand for it.
> h: It isn't the same, but it isn't nothing. // b: Some of my best friends are made of paper.
# hisfamcalled | 0
~ my brother called; my mom called; my dad called; my sister called me; i talked to my mother today; i talked to my brother; i heard from my sister; my mother telephoned
! \b(my|the) (mom|mother|dad|father|brother|sister|parents|folks|grandma|uncle|aunt|cousin) (called|phoned|telephoned|rang|wrote)\b|\bi (talked|spoke) (to|with) my (mom|mother|dad|father|brother|sister|parents|folks|uncle|aunt|cousin)\b
= h: Did they? How are they? // b: Did you say hello from me?
= h: Oh, good! // n: What's the news? Is everybody well?
= n: I like it when your people call. // h: You talk louder, and your home comes back in your voice.
# toocute | 1
~ stop being so cute; quit being so adorable; how are you this cute; you can't be this cute; it's illegal to be that cute
! \b(stop|quit) being (so )?(cute|adorable|pretty|beautiful|sweet)\b
= b: I wasn't doing it on purpose! // h: ...What was I doing? I'll do it again.
= h: I can't. It's stuck this way. // b: Mother warned me.
# ruined | 0
~ i swear; i swear to you; i swear it's true; honest to goodness; cross my heart
! ^i swear( (it|to you|to god|on my mother))?( (is|it'?s) true)?$|^cross my heart|^honest( to goodness)?$
= h: I believe you. // b: You've got an honest hat.
= w: On a stack of cookbooks? // h: All right, then.
# marryagain | 2
~ would you marry me again; would you still marry me; if you could do it over would you marry me; would you do it all again; marry me again
! \b(marry|do) (me|it|it all) (all )?(over )?again\b|\bstill marry me\b
= B: Tomorrow! // h: Same dress, same cake. // b: Only this time I'd eat something. I was too nervous, and it was my own wedding.
= b: In a heartbeat. // h: I'd be quicker, too. I made you wait at the door, and I was only looking for my other glove.
# marriedbest | 1
~ what's your favorite thing about being married; what's the best part of being married; what do you like about being married; what do you like best about marriage; what's the best thing about being a wife
! \b(favou?rite|best|nicest|hardest|worst|toughest|strangest) (thing|part|bit) (about|of) (being )?(married|marriage|a wife|living together|living with me)\b
= n: The hardest part's the quiet, when you're out. // b: The best part's the noise of you coming back.
= b: Somebody to tell. // h: Before, if a funny thing happened, I had to save it for the mailman.
= h: The best bit's your cold feet. No, that's the worst bit. // b: I get them mixed up.
# petname | 0
~ what would you name a dog; what would you call a cat; what should we name the dog; if we got a cat what would you name it; what would you name our pet
! \bwhat (would|should|will|shall) (you|we) (name|call) (a|the|our|it|him|her)\b
= h: Gravy. // b: I've had it picked out for years. I can just hear myself calling it out of the back door.
= n: Something dignified. Winston. // h: And then he'd eat a slipper, and we'd have to say it anyway.
# whowins | 0
~ who's going to win; who's going to win the ball game; who do you think will win; who should i bet on; which team do you like
! \bwho('?s| is| do you think|'?ll| will).{0,20}\b(win|winning)\b
= h: The ones with the nicest socks. // b: That's how I pick. I'm right about half the time.
= n: Daddy says never bet on anything that can trip. // h: But I'd say yours. Whichever's yours.
# lostbet | 0
~ i lost a bet; i lost money at cards; i lost five dollars; i lost at poker; i lost some money; i bet on the wrong team
! \bi lost (a|the|my|that|some|five|ten|twenty|\d+) ?(bet|dollars?|bucks|money|at (cards|poker))\b|\blost at (cards|poker)\b
= p: How much? // n: No, don't tell me. // h: ...Tell me. I'll only imagine more.
= h: Well, somebody has to, or nobody'd ever win. // b: No dessert for a week. All right, a small one.
# wonsome | 1
~ i won five dollars; i won ten bucks; i won at poker; i won the bet; i won a bet; i found a dollar; i found a dollar on the street; i found some money; i found a quarter; i found five dollars
! \bi (won|found) (a|the|my|some|five|ten|twenty|\d+)?\s?(bet|dollars?|bucks|money|quarter|dime|nickel|penny|at (cards|poker))\b|\bi won at (cards|poker)\b
= B: You did! // h: We're rich! What'll we do with it? // b: I vote pie.
= h: Look at you, Mr. Rockefeller! // b: Put it in the coffee can, quick, before it gets ideas.
# ticket | 0
~ i got a speeding ticket; i got a parking ticket; i got pulled over; a policeman stopped me; the police pulled me over
! \b(speeding|parking) ticket\b|\bpulled (me )?over\b
= a: Oh no! How fast were you going? // h: Were you hurrying home? // b: ...Then I'm half to blame. I'll pay it in pie.
= p: You'll have us in the paper! // n: Was he nice about it, at least?
# rudeperson | 1
~ someone was rude to me today; a man was rude to me; somebody yelled at me; the clerk was rude; people are so rude; some guy cut me off; somebody was mean to me
! \b(some ?(one|body|guy|man|lady|woman)|a (man|guy|lady|woman|stranger|customer)|the (clerk|cashier|waiter|bus driver)|people|he|she) (was|were|is|are) (so |very |really |just )?(rude|mean|nasty|awful|horrible)\b|\bcut me off\b
= p: Who? // n: Some people get up on the wrong side of everything. // b: It isn't about you. You're lovely.
= p: Point them out to me. // h: I'd give them such a look. I've been working on it, in the mirror.
# lifeshort | 1
~ life is short; time goes by so fast; we don't have forever; life goes by so quickly; you only live once
! \blife('?s| is| goes) (too |so |very )?(short|by|fast)\b|\bonly live once\b
= n: It is, isn't it? // b: Then let's not waste this bit. Come and stand near me.
= b: Then we'd better have dessert first. // h: I've always thought so.
# lostlife | 1
~ i don't know what i'm doing with my life; i don't know what to do with my life; i feel like i'm going nowhere; i feel like i'm wasting my life; i have no direction; what am i doing with my life; i'm not where i thought i'd be
! \b(doing|do) with my life\b|\bwasting my life\b|\bgoing nowhere\b|\bno direction\b|\bwhere i thought i'?d be\b
= n: I don't think anybody does, {pet}. // b: They only walk like they do. What did you think it would look like, by now? ?>tellmore
= n: You get up, and you're kind, and you come home to me. // b: That isn't nothing. That's most of it. What's missing? ?>tellmore
# hissecret2 | 1
~ i have a secret; do you want to know a secret; want to hear a secret; can i tell you a secret; i have to confess something; i have a confession; i have a confession to make; i've got a secret; i need to confess something; i need to get something out in the open; i've been keeping something from you
! \bi('?ve| have| need| got| want)( got)? (a (secret|confession)|to (confess|come clean))\b|\bkeeping (something|a secret) from you\b
= b: You have? // n: Go on. I'll sit down first. ?>tellmore
= n: Is it a big one? // h: Whisper it, if that's easier. ?>tellmore
# hislied | 0
~ i lied to you; i wasn't honest with you; i didn't tell you the truth; i told you a lie; i haven't been honest
! \bi (lied|told (you )?a (lie|fib)|fibbed)\b|\b(wasn'?t|haven'?t been|not been) (honest|truthful)\b|\bdidn'?t tell (you )?the truth\b
= d: Oh. // n: What about? I'd rather have it now, all in one go. ?>tellmore
= n: Thank you for saying so. That's the hard half. // b: Now tell me the other half. ?>tellmore
# canbehonest | 0
~ can i be honest with you; can i tell you the truth; to be honest; can i be frank; honestly though
! \bcan i be (honest|frank|straight)\b
= n: Always. // b: I might go pink, but I won't run off. ?>tellmore
# messedwork | 1
~ i messed up at work; i made a mistake at work; i screwed up at work; i botched the meeting; i forgot something important at work; i blew it with a client
! \b(messed up|screwed up|made a mistake|botched|blew it|slipped up)\b.*\b(work|office|meeting|client|boss|job|sale)\b
= a: Oh, that sick feeling. // n: I once typed "Dear Sir" as "Dead Sir," and it went out in the mail. // h: The world didn't stop. He even wrote back.
= n: Will anybody remember it in a month? // b: I won't. And I remember everything.
# otherfired | 1
~ a guy at work got fired; they fired somebody today; my friend got fired; they're letting people go at work; my coworker got laid off; there are going to be layoffs
! \b(guy|man|fella|friend|buddy|coworker|co-worker|somebody|someone|people|he|she|they|secretary)\b.*\b(got fired|was fired|got laid off|were laid off|getting laid off|lost (his|her|their) job)\b|\bletting people go\b|\blayoffs\b
= a: Oh, how awful for them. // n: Has he got a wife? I'll send something. A casserole says it better than a card.
= n: Poor thing. // a: Your job's all right, though? // b: I'm not worried. I'm only asking.
# loudneigh | 0
~ the neighbors are loud; the neighbors are so noisy; the neighbors kept me up; what are the neighbors doing over there; those neighbors are at it again
! \b(neighbou?rs?|millers|next door)\b.*\b(loud|noisy|noise|racket|kept (me|us) (up|awake)|shouting|yelling)\b
= h: That's Mr. Miller and his piano. // n: He's been on the same tune since we moved in. I've started rooting for him.
= n: I'd bang on the wall, but there isn't one. // h: It's all lawn.
# dontmiss | 0
~ do you miss being single; do you miss your old life; do you miss living at home; do you miss being on your own
! \bmiss (being single|your old life|being on your own|your freedom)\b
= h: Single? I shared a bed with a sister who kicked. // b: This is much better. You only steal the blanket.
= b: Not for a minute. // h: Well. One minute. When you left your wet towel on my hat.
# laughjoke | 0
~ laugh at my joke; you didn't laugh; why aren't you laughing; that was a joke; you're supposed to laugh
! \b(laugh at my|you didn'?t laugh|supposed to laugh|aren'?t you laughing|that was a joke)\b
= n: ...Was that the end? // B: Oh! Ha! Ha ha! // b: How was that?
= h: Give me a minute. I get them on the stairs, mostly.
# cheerup | 1
~ cheer up; don't be sad; don't cry; chin up; turn that frown upside down; don't be blue
! ^(please )?(cheer up|chin up|don'?t (be sad|be blue|cry|be down|worry|be upset))\b
= b: I'm all right. // h: See? You only had to come and say so.
= h: There. Is that better? // b: It's hard to be glum with you looking at me like that.
# madme | 0
~ are you mad at me; are you angry with me; are you upset with me; are we okay; did i upset you; what did i do wrong
! \bare (you|we) (still )?(mad|angry|cross|upset)( (at|with) (me|each other))?$|\bdid i (upset|hurt|offend) you\b|\bwhat did i do( wrong)?$
= s: At you? // h: No! That's just my thinking face. It needs work.
= h: Not a bit. // b: If I were, you'd know. I'd be washing up very loudly.
= b: No, {pet}. I tried being cross with you once. I got as far as the hallway.
# whatswrong | 0
~ what's wrong; what's the matter; is something wrong; is everything alright; what's bothering you; are you upset about something; tell me what's wrong
! ^(so |hey )?(what'?s|is something|is anything) (wrong|the matter|bothering you|troubling you|up with you)( (june|honey|sweetheart|baby|darling|love))?$
= b: Nothing, really. // n: I just went a bit quiet. It's nice that you noticed.
= n: Oh, it's only a little thing. // h: And it's got smaller since you asked.
# moveover | 0
~ scoot over; move over; budge up; make room; is there room for me; make some room for me; shove over
! ^(scoot|move|budge|shove|slide) (over|up)( a (bit|little))?$|\bmake (some )?room\b|\broom for (me|one more)\b
= h: There's always room for you. // b: I saved the warm bit.
= h: There. // b: Closer than that. I moved over, I didn't move out.
# wishluck | 1
~ wish me luck; i need some luck; cross your fingers for me; say a prayer for me; send me good luck
! \bwish me luck\b|\bcross your fingers\b|\bneed (some |a little )?luck\b
= B: Good luck! // h: You won't need it. But I'll knock on wood anyway. I've got a whole table.
= k: There. That's a lucky one. // b: They're all lucky, but I put a bit extra in that.
# cheers | 0
~ cheers; bottoms up; here's to us; here's to you; let's make a toast; a toast
! ^(cheers|bottoms up|here'?s to (us|you|love|the .+)|(let'?s )?(make |have )?a toast)$
= h: Cheers! // b: To us, and to nobody dropping anything.
= b: To you. // h: And to whoever left that punch bowl so near the edge.
# beerwine | 0
~ do we have any beer; is there any wine; got any beer; do we have whiskey; is there anything to drink; do we have anything stronger
! \b(any|some|the) (beers?|wine|whiske?y|bourbon|gin|scotch|liquor)\b.*\??$
= n: There's one bottle, at the back, behind the milk. // h: I was going to put it in the stew. But you can have it.
= h: There's cooking sherry. // b: I had a sip once. I sang.
# becareful | 0
~ be careful; watch out; watch your step; careful; look out; mind your step; don't hurt yourself; don't burn yourself
! ^(please )?(be careful|careful|watch out|watch your step|look out|mind your step|don'?t (hurt|burn|cut) yourself)( (honey|june|sweetheart|darling|baby))?$
= h: I am! // b: ...I am now.
= s: What? Where? // h: Oh. Thank you. I'd have walked right into it.
# goodluckout | 0
~ i told you so; i warned you; see i was right; i was right; told you
! ^(see|ha|well)?,? ?(i )?(told you( so)?|warned you|was right)( (about .+|again))?$
= p: Don't look so pleased. // h: ...All right. You were right. Look pleased.
= h: You were. I'll say it once. // b: I hope you were listening, because that was it.
# whatothers | 0
~ if you could be anyone who would you be; if you could be somebody else; who would you trade places with; if you could switch lives with anyone
! \bif you could (be|trade|switch).*\b(anyone|anybody|someone|somebody|places|lives)\b
= n: A lady who arranges flowers for a big hotel. // b: But I'd want to come home to you, so it'd have to be a hotel nearby.
= b: For a day? Grace Kelly. // h: She'd have to do my ironing, though. Fair's fair.
# ifaman | 0
~ what would you do if you were a man; if you were a man; what if you were a man for a day
= h: I'd put my hands in my pockets! Real pockets! // b: That's as far as I've got.
= h: I'd get a haircut for sixty cents, and be ready in four minutes. // p: You don't know how good you've got it.
# youlate | 0
~ you're late; what took you so long; where have you been; i've been waiting; there you are at last
! ^you'?re late\b|\bwhat took you( so long)?\b|\bi'?ve been waiting( for you)?$
= b: Am I? // h: I had to go back for my other earring, and then I couldn't find the first one.
= h: I'm worth waiting for. // b: Say I'm worth waiting for.
# knowsongs | 0
~ do you know any songs; what songs do you know; do you know this song; can you sing; do you like to sing
! \b(know|sing) any songs\b|\bcan you sing\b|\blike to sing\b
= h: All the first lines! // b: I get as far as the chorus, and then I hum with confidence.
= b: I was in the church choir. // h: They put me at the back, next to the radiator, so it'd even out.
# laundryq | 0
~ did you wash my blue shirt; is my shirt clean; where's my clean shirt; did you do the laundry; are my shirts done; do i have any clean socks; is my suit pressed
! \b(is|are|did|do|have|has) .*\b(shirts?|socks|suit|pants|trousers|laundry|wash)\b.*\b(clean|done|washed|pressed|ironed|dry)\b|\bdid you (wash|iron|press|do) (my|the) (blue |white |good )?(shirts?|socks|suit|pants|laundry|wash)\b
= h: It's hanging up, clean as a whistle. // b: I did the collar twice.
= n: Second drawer. // h: The one that sticks. Lift and pull.
# tasty | 1
~ this is delicious; it's delicious; this is so good; this tastes amazing; this is really good; that was delicious; mmm delicious; yum; mmm
! ^(this|it|that|supper|dinner|breakfast|lunch|everything)( is|'s| was| tastes| tasted) (so |really |absolutely |just )?(delicious|tasty|good|amazing|wonderful|scrumptious)$|^(yum+|mm+m)( yum)?$
= B: Is it? Really? // b: I'll remember this one. I'll write "yes!" next to it in the book.
= h: Then there's more of it. // b: There's always more of it. I can't cook small.
# cookiethief | 0
~ who ate all the cookies; who ate the last piece; where did all the cookies go; somebody ate the pie; what happened to the cookies
! \bwho (ate|took|finished|had) (all )?(the|my) (last )?\w+
= n: I couldn't say. // w: But there's a crumb on your collar.
= b: ...I had one. // d: And then I had the ones next to it.
# eggshow | 0
~ how do you like your eggs; how do you want your eggs; how do you take your eggs; i'll have eggs please; can i have eggs; two eggs please; how do you take your coffee
! \bhow do you (like|want|take) your (eggs|coffee|tea|steak|toast)\b|\b(i'?ll have|can i have|i want|i'd like) .{0,10}(eggs|toast|bacon|pancakes|coffee)( please)?$
= h: Sunny side up, for me. // b: So there's something smiling at me before my coffee.
= h: Anything so long as somebody else made it. // b: But I'll make them. You'd only find shell.
# pizzaplan | 0
~ can we have pizza tomorrow; can we have steak tomorrow; can you make spaghetti tomorrow; can we have something different for dinner; i'd like chicken for dinner; let's have pancakes for supper
! \bcan (we|you|i) (have|make|cook|get) .{3,24}\b(tomorrow|for (dinner|supper|lunch|breakfast)|sometime|this week|again)\b
= h: I'll put it on the pad! // b: I've got to use up what's in the icebox first, or it'll start paying rent.
= n: I'd have to look up how. // h: But I like a dare.
# sweatercold | 0
~ do you need a blanket; do you want a blanket; are you warm enough; should i get you a blanket; can i get you a sweater
! \b(need|want|get you|bring you|fetch you) (a|another|your|my) (blanket|sweater|cardigan|shawl|quilt|jacket|coat)\b|\bwarm enough\b
= b: I'd rather have you. // h: You're better than a blanket. You bend.
= h: Share one with me? // b: That way we've each got a warm side.
# sleptlate | 0
~ you slept late; you slept in; someone slept in; you're up late; about time you got up; look who's finally up
! \byou (slept (late|in)|overslept)\b|\bfinally (up|awake)\b|\btime you got up\b
= b: Did I? // h: The pillow wouldn't let go of me.
= s: What time is it? // h: Well, the house is still standing. I needn't have hurried.
# upearly | 0
~ you're up early; what are you doing up; you're awake already; why are you up so early; you got up early
! \byou('?re| are) (up|awake) (early|already)\b|\bup so early\b
= h: The birds started it. // b: I like having a bit of the day before anybody else has touched it.
= n: I woke up, and then I couldn't think how to do it backwards.
# rakedleaves | 1
~ i raked the leaves; i raked the yard; i cleaned the gutters; i shoveled the snow; i shoveled the walk; i trimmed the hedge; i swept the porch; i washed the car; i fixed the sink; i fixed the door; i fixed the lamp; i took out the trash
! \bi('?ve| have)? ?(just )?(raked|shovel+ed|swept|trimmed|washed|waxed|fixed|repaired|painted|cleaned out|took out|unclogged|oiled) (the|our) \w+
= B: You did? All of it? // h: Come here, you big handsome handyman.
= h: I saw! Well, I heard. There was some language. // b: Thank you, {pet}.
= b: I married a useful one! // h: I'm going to walk past it all day, just to admire it.
# seasonlove | 0
~ i can't wait for spring; i can't wait for summer; summer can't come soon enough; i hate winter; i'm tired of winter; i'm sick of the snow; i hate the cold; i love the fall; i love summer; i love the snow; winter is too long
! \b(hate|tired of|sick of|love|can'?t wait for|miss) (the )?(winter|summer|spring|fall|autumn|snow|cold|heat)\b|\b(winter|summer|spring)('?s| is| can'?t) (too long|come|coming)\b
= h: I like them best when they're nearly over, or nearly here. // b: It's the middles that drag.
= n: Mother says wishing for the next one uses up this one. // h: But I've been thinking about lemonade, myself.
# humid | 0
~ it's so humid; it's sticky out; it's so muggy; what a scorcher; it's too hot to move; nice breeze; that breeze feels good
! \b(humid|muggy|sticky out|scorcher)\b|\bbreeze\b
= n: My hair knows about the weather before the radio does. // h: Today it's got plenty to say.
= h: Stand here. You get a bit of air just here. // b: I found it with my knees.
# teachwaltz | 1
~ teach me the waltz; teach me how to waltz; teach me how to dance; show me how to dance; i don't know how to dance
! \b(teach|show) me (how )?(to |the )?(dance|waltz|jitterbug|foxtrot|mambo|steps?)\b|\bdon'?t know how to dance\b
= h: It's only a box! Forward, side, together. // b: And if you get lost, you just hold on, and sway. That's my favorite bit anyway.
= b: You put your hand here. // d: ...And then I forget the rest. // h: One, two, three!
# hardwinter | 0
~ they say its going to be a cold winter; they say it's going to be a hot summer; they say it's going to snow; they're calling for rain; the paper says it will snow; the radio said rain tomorrow
! \b(they|the (paper|radio|news|man on the radio))('?re)? (say|says|said|calling for|call for)\b.*\b(winter|summer|snow|rain|storm|cold|hot|sun|sunny)\b
= n: Daddy goes by the caterpillars. // h: He says they've never once needed a radio.
= h: Then I'll get the good blankets down. // b: And you'll have to sit close. It's only sensible.
# russians | 0
~ what do you think of the russians; do you worry about the bomb; do you worry about the russians; are you afraid of the bomb; do you think there will be another war; are you scared of the atom bomb
! \b(russians?|communists?|the reds|the bomb|atom(ic)? bomb|h-bomb|another war|cold war)\b
= a: I try not to. They had us practice getting under a desk once, and I got stuck. // b: Can we talk about something with a tune to it?
= n: Some nights. // b: And then I hear you snoring, and I think, well, nothing too bad could happen with that going on.
# happyword | 0
~ what's a five letter word for happy; what's a four letter word for love; help me with the crossword; i'm stuck on the crossword; what's a six letter word for
! \b(three|four|five|six|seven|eight|nine|\d) letter word\b|\b(stuck on|help me with|help with) (the|this|my) (crossword|puzzle)\b
= h: "Merry"! // n: Does it fit? If it doesn't, write it small.
= n: Is there a Q in it? // h: It's never the one I want. But I always ask, in case it's a Q.
# icanbeat | 0
~ i bet i can beat you; you can't beat me; i'll beat you; think you can beat me; you're going down; i'm going to win
! \b(i can|i'?ll|you can'?t|think you can|i'?m (going to|gonna)) (beat|win)\b
= w: Those are big words from a man who peeks. // h: Loser does the dishes.
= h: Oh, you think so? // b: I've got three sisters' worth of tricks up this sleeve.
# youcheat | 0
~ you cheated; you're cheating; are you cheating; no fair; that's not fair you cheated; stop cheating; you peeked
! \byou('?re)? (cheat(ed|ing|er)?|peek(ed|ing)?)\b|\bstop cheating\b|^no fair\b
= s: I never! // b: ...I saw one card. It was facing me. That's its fault.
= p: I did not. // w: I was being observant.
# iletyou | 0
~ i let you win; i was going easy on you; best two out of three; i want a rematch; rematch; double or nothing
! \b(let you win|going easy on you|two out of three|rematch|double or nothing)\b
= w: Of course you did. // h: You let me win all the way to the bottom, with your tongue sticking out.
= B: You're on! // h: Name your game, mister.
# gonnaget | 1
~ i'm gonna get you; i'm coming to get you; you better run; you'd better run; here i come; catch me if you can; you can't catch me; run
! \b(gonna|going to|coming to) get you\b|\b(you'?d )?better run\b|^here i come\b|\bcatch me\b
= B: No! No, you don't! // h: I've got a wooden spoon, and I'm not afraid of it!
= B: Eek! // b: ...You're supposed to chase me now. I've done my half.
# boo | 0
~ boo; gotcha; made you look; surprise
! ^(boo+|gotcha|got you|made you look|surprise|ta ?da)$
= s: Oh! // h: You! // b: Feel that. My heart's going like a sewing machine.
= p: You rotten thing. // h: ...Do it again, I'll be ready.
# pullfinger | 0
~ pull my finger; go on pull my finger
! \bpull my finger\b
= n: I had a grandfather, {name}. // h: I'm not pulling anything.
# myteeth | 0
~ i have something in my teeth; is there something on my face; do i have something on my face; is there something in my teeth; do i have something in my teeth
! \bsomething (in|on|between) my (teeth|face|chin|nose|shirt|hair)\b
= h: Hold still. // b: ...There. No, it was only your face. I like it there.
= h: A bit of supper. // b: I'd have told you. In an hour or so.
# bigring | 1
~ i should have bought you a bigger diamond; i wish i could buy you a better ring; someday i'll buy you a bigger ring; i wish the diamond was bigger; i wish i could give you more; i wish i could give you everything; you deserve a bigger ring
! \b(bigger|better|nicer) (diamond|ring|stone)\b|\bwish i could (give|buy|get) you (more|everything|better|nicer)\b
= b: A bigger one would only get caught in the dough. // h: This one's just right. It winks at me.
= n: More what? // b: I've got you, and a stove that works most days. I wouldn't know where to put more.
# pickedthese | 1
~ i picked these for you; i brought you flowers; these are for you; this is for you; here i got this for you; i brought you something
! \b(these|this|they)('?re| are| is|'s) for you\b|\bpicked (these|this|them|some .+) for you\b|\bi (brought|bought|got) you (some |a |an )?(flowers?|roses|candy|chocolates?|book|card|treat)\b
= B: For me? // b: You were out there, and you thought of me? // h: Put it in my hand, then! ("Give" is right there.)
= b: Oh, you didn't have to. // h: Come on, then. Let me have it properly.
# gottickets | 1
~ i got us tickets; i bought tickets; i made a reservation; i made us a reservation; i booked a table; i have plans for us; i made plans for us
! ^i('?ve)? ?(just |already )?(got|bought|have|booked|made) (us )?(some |a |two )?(tickets|reservations?|table|plans)\b
= B: You did? For us? // h: When? // b: I'll need an hour, and I'll say I need ten minutes.
= s: Tickets to what? // B: Don't tell me. No, tell me. No! // h: Just tell me what shoes.
# asurprise | 0
~ it's a surprise; i can't tell you yet; i can't tell you it's a surprise; you'll have to wait; you'll see; wait and see; not telling
! ^(it'?s a surprise|you'?ll (see|have to wait|find out)|wait and see|i('?m)? (can'?t tell( you)?( yet)?|not telling( you)?)|my lips are sealed)\b
= p: That's cruel. // h: Is it bigger than a breadbox?
= b: Oh, I'm no good at waiting. // h: I'll be good. I'll only ask four more times.
# bobbyfuller | 0
~ who's bobby fuller; tell me about bobby fuller; bobby fuller asked about you; do you still think about bobby fuller; i saw bobby fuller; what happened to bobby fuller
! \bbobby( fuller)?\b
= h: He carried my books for one week, and dropped them in a puddle. // b: That's the whole romance.
= w: Are you jealous of Bobby Fuller? // h: He sells tractors now. He kept the frog.
= b: He married a girl who likes frogs. // h: So it all came out right in the end.
# strangers | 0
~ don't talk to strangers; lock the door when i leave; be safe while i'm gone; i worry about you when i'm gone; i worry about you here alone; stay safe
! \btalk to strangers\b|\bi worry about you\b|\b(be|stay) safe\b
= b: I'll be all right. I've got a rolling pin and Mrs. Kowalski. // h: I don't know which one I'd be more afraid of.
= h: I keep the chain on. // b: But it's nice, being worried about. Don't stop altogether.
# hismilkman | 0
~ the milkman was looking at you; that man was staring at you; every guy looks at you; that guy was flirting with you; the butcher likes you
! \b(milkman|butcher|mailman|man|guy|fella|waiter)\b.*\b(looking|staring|smiling|winking|flirting|likes|sweet on)\b.*\b(you|at you)\b
= s: At me? // h: He was looking to see if I'd put the bottles out. // b: ...Were you jealous? Just a little?
= h: Let him look. // b: I only ever look back at one.
# noalone | 0
~ are you okay being alone all day; are you alright by yourself all day; do you get lonely when i'm at work; will you be okay alone; do you mind being alone
! \b(being |be |get |here )?(alone|by yourself|lonely)\b.*\b(all day|when i'?m|while i'?m|at work|gone)\b
= n: The mornings go quick. // b: It's three o'clock that's long. But then it's four, and then it's nearly you.
= h: I've got the radio, and the icebox, and Mrs. Kowalski's opinions. // b: I don't mind it so much, now I know you're coming back.
# visitparents | 0
~ when are we visiting your parents; when can we see your family; should we visit your parents; let's visit your parents; let's go see your folks; do you want to go visit your mother
! \b(visit(ing)?|see(ing)?) your (parents|folks|family|mother|mom|father|sisters)\b
= B: Could we? // h: Mother would start cooking the minute she heard, and not stop till we'd gone.
= b: When you can get the days off. // h: It's eleven hours on the train, and I know a sandwich for every one of them.
# hisupbringing | 1 | 
~ my parents fought a lot; my parents didn't get along; my dad drank; my dad was never around; my father was hard on me; my mother was strict; we didn't have much money growing up; i didn't have a happy childhood; my dad left when i was young; i grew up poor
! \bmy (dad|father|mom|mother|parents|folks) (left|drank|fought|was never|were never|never|used to (yell|hit|fight)|was (hard|strict|mean|cold))\b|\bgrew up poor\b|\bdidn'?t have much( money)? growing up\b
= n: I didn't know that. // b: You turned out so gentle. You must have done that all by yourself.
= n: Oh, {pet}. // b: Then we'll do it differently here. We're allowed. It's our house.
> b: You don't have to tell me the rest. // n: But I've got all evening, if you ever want to.
# badstudent | 0
~ i was a terrible student; i dropped out of school; i hated school; i was bad at math; i got bad grades; i never finished school; i skipped school; i flunked out
! \b(terrible|bad|awful|lousy) (student|at (school|math|spelling))\b|\bdropped out\b|\b(bad|terrible) grades\b|\bflunked\b|\bskipped school\b|\bhated school\b
= h: And look at you now! // b: They never do give a prize for the right things.
= w: I'd have let you copy. // b: I'd have charged you a soda.
# hissport | 0
~ i played football in high school; i was in the band; i ran track; i used to play baseball; i was on the team; i was in the choir; i sang in the choir; i was in the school play
! \bi (was in|was on|played|ran|used to play|sang in) (the |a |on )?(football|baseball|basketball|band|track|team|choir|school play|orchestra|marching band|trumpet)\b
= h: I'd have come to every one. // b: I'd have worn your colors, and cheered in all the wrong places.
= B: You never told me that! // h: Have you still got the sweater? // b: I'd wear it to do the dishes.
# anniversarydeath | 1
~ today is the anniversary of my dad's death; my dad died a year ago today; it's been a year since my mom passed; today is my grandfather's birthday and i miss him; i still miss my dad; i miss my mom since she passed
! \b(anniversary of my .+ (death|passing)|(died|passed( away)?|gone) .*\b(years? ago|today)|been .* since my .+ (died|passed|left us))\b
= n: Oh, {pet}. // b: Then we'll keep today soft. What would they have been doing, on a day like this? ?>tellmore
= b: I'll light a candle, and you tell me something about them. // n: Anything. Even a small thing. ?>tellmore
# warfriends | 1
~ i lost friends in korea; i lost a buddy in the war; my friend died in korea; i still think about the war; i still have dreams about the war; i can't talk about it; i don't like to talk about the war; i can't talk about the war
! \b(lost|buried) (some |a |my )?(friends?|buddy|buddies|men|pals?)\b.*\b(korea|war|over there)\b|\bstill (think|dream) about (the war|korea|it over there)\b|\bdreams? about (the war|korea)\b|^i can'?t talk about (it|the war|korea)$
= n: You don't have to say any of it. // b: But if a name ever wants saying, say it to me. I'll remember it with you.
= n: I know. I hear you, some nights. // b: I just put my hand on your back till it passes. I never knew if you knew.
# iwasrude | 0
~ i was rude to you; i was short with you; i shouldn't have said that; i shouldn't have yelled; i'm sorry i snapped; i was mean to you; i was a jerk to you; i lost my temper
! \bi (was|'?ve been) (so |a bit |a little )?(rude|short|mean|cross|a jerk|awful)( to| with) you\b|\bshouldn'?t have (said|yelled|snapped|shouted|done) ?(that|at you|it)?\b|\blost my temper\b
= n: It stung a bit. // b: But you came and said so. That's the part I'll remember.
= b: It's all right. // h: I burned your toast on purpose, so I think we're even.
# yougoodlisten | 1
~ you're a good listener; you're easy to talk to; i can tell you anything; i can talk to you about anything; you always listen to me; you really listen
! \b(good|great|wonderful) listener\b|\beasy to talk to\b|\b(can )?(tell|talk to) you (about )?anything\b|\balways listen\b
= b: I like the sound of you. // h: It's better than any program, and there's no soap in the middle.
= b: That's the nicest thing to be good at. // h: I've had practice. The icebox goes on and on.
# whereallmylife | 1
~ where have you been all my life; how did i ever find you; what did i do before you; how did i live without you; what would i do without you
! \bwhere have you been all my life\b|\b(how did i|what did i|what would i) (ever )?(find you|do (before|without) you|live without you)\b
= h: Four streets away, up a tree. // b: You never looked up.
= b: Waiting for somebody to spill something on me.
# foralways | 2
~ forever and always; to the moon and back; until death do us part; always and forever; you and me forever; till the end of time; we'll be together forever
! ^(forever( and (always|ever))?|always( and forever)?|to the moon and back|till (death|the end of time).*|you and me (forever|always))$
= b: Always. // d: That's a big word, and I'm not even scared of it.
= b: Yes. // h: And then a bit longer, because we'll be late for that, too.
# tattoos | 0
~ do you have any tattoos; have you got a tattoo; do you like tattoos; would you get a tattoo; do you have any scars; do you have a birthmark
! \b(tattoos?|birthmark|scars?)\b
= s: Me? A tattoo? Like a sailor? // h: I've got a freckle that looks like Ohio. // b: That's the wildest thing about me.
= h: I've got a scar on my knee from the shed roof. // b: I tell people it's from ballet.
# makesyousad | 0
~ what makes you sad; when was the last time you cried; do you cry a lot; what makes you cry; what upsets you
! \bwhat makes you (sad|cry|blue)\b|\blast time you cried\b|\bdo you cry\b
= n: One glove on the sidewalk. // b: I always think about the other one, at home, waiting.
= b: Goodbyes, and brass bands. // h: And that one song about the dog. I have to leave the room.
# helptie | 1
~ can you help me with my tie; tie my tie; fix my collar; straighten my tie; is my tie straight; how's my tie; can you button this; fix my tie
! \b(my|this) (tie|collar|cuff ?links?|bow ?tie)\b
= h: Chin up. Over, round, and through. // b: ...I go slowly on purpose, you know.
= h: Stand still. // b: There. Now everybody'll know you've got somebody.
# needhelp | 0
~ i need your help; can you help me; can you help me with something; could you give me a hand; give me a hand; i need a favor; can you do me a favor; do me a favor
! ^(hey |june |honey )?(can|could|will) you (please )?(help me( (out|with something))?|give me a hand|do me a favou?r)( please)?$|^(i need|do me) (your help|a favou?r|a hand|some help)$
= h: Of course! // n: What is it? Does it want holding, stirring, or sewing?
= h: You only have to ask. // b: I'd have come even if you hadn't. I heard you sigh.
# wheregot | 0
~ where did you get that; where did you buy that; is that new; when did you get that; how long have you had that
! ^(where|when) did you (get|buy|find) (that|this|it|those)\b|^is (that|this) new$
= h: Woolworth's! // b: Or Mother's attic. Everything I own is one or the other.
= n: This? I've had it since the flood. // h: But it's nice of you to notice it now.
# howworks | 0
~ how does that work; how does this work; how do you do that; how did you do that; how do you make it do that
! ^how (does|do|did) (that|this|it|you|they) (work|do (that|it|this))$
= n: You push the one side, and hope on the other. // h: That's how most things work here.
= w: Trade secret. // b: ...I don't really know. I just keep doing it till it comes out right.
# itbroke | 0
~ it's broken; this is broken; it doesn't work; it stopped working; it's stuck; it won't open; it won't close; it fell apart
! ^(it|this|that)('?s| is| has| just)? (broken?|stuck|doesn'?t work|stopped working|won'?t (open|close|start|work|budge|turn)|fell apart|jammed)\b
= n: Did you jiggle it? // h: You've got to jiggle it. It likes to be asked.
= h: Give it a thump. A kind one. // b: That's how I got the oven to love me.
# itworks | 1
~ it works; it's working; i got it working; i fixed it; that did it; all fixed; good as new
! ^(it works|it'?s (working|fixed)|i (fixed|got) it( working)?|that did it|all fixed|good as new|there we go)( now| again)?$
= B: You did it! // h: I knew you would. I only hid the good vase in case.
= B: Hooray! // b: I love it when you roll your sleeves up. Is there anything else we could break?
# oops | 0
~ oops; whoops; uh oh; oh no; my bad; darn it; darn; dang it; shoot
! ^(oops(ie)?|whoops|uh ?oh|oh no|darn( it)?|dang( it)?|shoot|drat|rats)$
= a: What? What was it? // h: Is it on the floor, or is it on you?
= s: Uh-oh. // h: That's my word. I use it twice a day.
# blessyou | 0
~ bless you; gesundheit; god bless you
! ^(god )?bless you$|^gesundheit$
= b: Thank you. // h: It's the pepper. It's always the pepper.
# achoo | 0
~ achoo; i keep sneezing; excuse me; pardon me; i burped
! ^(achoo+|excuse me|pardon me)$|\bkeep sneezing\b
= h: Bless you! // b: You sneeze just like Daddy. They could hear him in the next county.
= h: Excused.
# hooray | 1
~ hooray; yay; yippee; woohoo; hurray; whoopee; hip hip hooray
! ^(hoo?ray|hurrah|yay+|yippee|woo ?hoo+|whoopee|hip hip hoo?ray)$
= B: Hooray! // h: What are we cheering? I don't mind. I'll cheer first and ask after.
= B: Yippee! // b: I haven't said that out loud since I was nine.
# gross | 0
~ gross; eww; yuck; that's disgusting; that's gross; ick; nasty
! ^((that|this|it)('?s| is) (so )?)?(gross|eww*|yuck+y?|disgusting|ick+y?|nasty)$
= s: What? // a: Is it moving? // h: Don't show me. ...Show me.
= h: Don't make that face, it'll stick. // b: That's what happened to Uncle Walt.
# shh | 0
~ shh; hush; be quiet; quiet; psst; listen; lean in i want to whisper
! ^(sh+h*|hush( now)?|quiet( please)?|psst+|listen)$
= b: What? // d: What are we listening for?
= b: (She leans in close.) // d: Go on. I won't tell.
# aww | 1
~ aww; aw; that's adorable; how sweet; that's cute; so sweet
! ^(a+w+w*|how (sweet|cute|adorable)|(that|this)('?s| is) (so )?(adorable|cute|precious))$
= b: Don't you "aww" me. // h: ...No, go on. I like it.
= b: You've gone all soft round the eyes.
# whoiswho | 0
~ who's mrs kowalski; who is mr henderson; who's mr tuttle; who is mr peabody; who are the millers; who's miss tully
! ^who('?s| is| are) (mrs?\.? |miss |the )?(kowalski|henderson|tuttle|peabody|millers?|tully|dot|betty|gerald|miss alder)\b
= {whois}
# samold | 0
~ same old same old; same as always; nothing new; nothing to report; the usual; not much; nothing much; not a lot
! ^(same (old|as (always|ever|usual)).*|(the|just the) usual|nothing (new|much|to report|special)|not (much|a lot))( (today|really|happened))*$
= h: That's not the worst kind. // b: I like the old same old. It's got you in it.
= h: Then I'll make something up for you. // b: You wrestled a bear on the streetcar. There. How was it?
# lovelife | 1
~ i love our life; i love our life together; i love coming home to you; i love our little house; this is all i ever wanted; i have everything i need; i'm so happy with you
! \bi love (our (life|little (house|life|home))|coming home( to you)?)\b|\beverything i (need|ever wanted)\b|\ball i ever wanted\b
= b: So do I. // d: I get scared to say it too loud. It might hear us, and get ideas.
= b: Even the drain? // h: I love it, too. Even the drain.
# saygoodthing | 0
~ say something nice; say something nice to me; compliment me; tell me something good; tell me something nice about me; make me smile; make me feel better
! \b(say|tell me) something (nice|good|sweet)( (about|to) me)?$|^compliment me$|\bmake me (smile|feel better)\b
= b: You're the only person who ever asks me a second question. // h: Everybody else stops at one.
= h: You've got good hands and a terrible hat. // b: I love them both.
= b: When you come in, the whole house breathes out. // d: So do I.
# goodmarriedmorning | 0
~ how was the store; how was the market; did you go to the store; did you go shopping; what did you buy; what did you buy today; did you get groceries
! \bhow was (the )?(store|market|shopping)\b|\bdid you (go to the (store|market)|go shopping|get (the )?groceries)\b|\bwhat did you (buy|get)( today| at the (store|market))?$
= h: Eggs, and flour, and I only stopped at the hat counter to look. // b: I looked for twenty minutes.
= n: Everything's gone up a penny. // h: But the butcher threw in a soup bone, because I asked after his wife.
# spareme | 0
~ i'm not hungry; i already ate; i don't want to eat; i'm on a diet; i'll skip dinner
! \bi('?m| am) not (that |very |really )?hungry\b|\bi already ate\b|\bskip (dinner|supper|lunch)\b
= n: Not even a little? // b: I'll put a plate over it. It'll be there if you change your mind at ten.
= a: Are you coming down with something? // h: You've never said that to me before.
# imstayhome | 1
~ i'm staying home today; i took the day off; i have the day off; no work today; i don't have to work today; i called in sick; i get to stay home with you
! \b(took|have|got|taking) the day off\b|\bno work today\b|\bdon'?t have to work today\b|\bstaying home today\b|\bcalled in sick\b
= B: All day? // h: Oh, I had chores planned. // b: I've just unplanned them.
= B: A whole day of you! // b: I don't know where to start. Sit there. No, there. No, by me.
# hisbored2 | 0
~ this is boring; that's boring; you're boring; i'm bored of this; i'm tired of this
! ^(this|that|it)('?s| is| was) (so |really )?boring$
= h: Then we'll have to spice it up. // b: I can balance a spoon on my nose. For about a second.
# missedspot | 0
~ you missed a spot; you missed a bit; there's still a spot there
= p: Where? // h: ...That's not a spot. That's character.
= n: Did I? // h: Here's the cloth. You've got such good eyes.
# haspockets | 0
~ that dress has pockets; does it have pockets; do you have pockets
! \bpockets\b
= B: I put them in myself! // h: There's a hanky, a clothespin, and half a cookie. I'm ready for anything.
# weekflies | 0
~ can you believe it's thursday already; where did the week go; where did the time go; this week went fast; it's almost the weekend; the week is dragging
! \bwhere (did|does|has) the (day|week|month|year|time)\b|\b(can you believe|i can'?t believe) it'?s (already )?(\w+day|\w+ber|january|february|march|april|may|june|july|august|noon|midnight|late)\b
= n: I know! I only just got the sheets dry. // h: Somebody's been skipping days.
= h: The good weeks go like that. // b: I must have been happy. I wasn't counting.
# whotaughtcook | 0
~ who taught you to cook; how did you learn to cook; where did you learn to cook; did your mother teach you to cook; who taught you to sew; how did you learn to sew
! \b(who taught you|how did you learn|where did you learn) (how )?to (cook|bake|sew|knit)\b
= h: Mother. She never measured a thing, so I learned to watch her hands. // b: Mine still do it differently. I burn it with more feeling.
= n: I had to stand on a crate to reach. // h: My first biscuits, Daddy used to hold the barn door open.
# lifesaver | 1
~ you're a lifesaver; you saved my life; you saved the day; you're my hero; you're a peach
! \byou'?re (a |my |an )?(life ?saver|hero|peach|gem)\b|\bsaved (my life|the day)\b
= b: It was nothing. // h: Say it a bit louder, though. I'd like the house to hear.
= h: I'll put it on my calling card. // b: "Mrs. June. Saves days. Also hems."
# whocalled2 | 0
~ did anybody call while i was out; did anyone call for me; any calls; any messages for me; did the phone ring; did anyone come by
! \b(did|has) (any ?(one|body)|somebody) (call|called|phone|phoned|ring|come by|stop by|been by)\b|^any (calls|messages)\b
= n: Only a man selling brushes. // h: I said we had a brush.
= h: Mrs. Kowalski, twice. // b: The second time was to say she'd already told me.
# hatprice | 0
~ how much was that hat; how much was that dress; how much did you spend; what did that cost; was it expensive
! \bhow much (was|were|is|are|did) (that|the|those|this|it|you)\b|\bhow much did you (spend|pay)\b|\bwas (it|that) expensive\b
= w: Which answer do you want? // b: It was on sale. Everything's on sale if you wait and look sad.
= n: Less than it was last week. // h: So really, I've saved us money.
# feellucky | 1
~ i feel lucky; i'm feeling lucky; i'm so lucky; i'm a lucky man; it's my lucky day
! \b(feel|feeling|so|am|a) lucky( man| guy| fella| day)?\b|\bmy lucky day\b
= b: I'm the lucky one. // h: But let's not argue. We'll split it.
= h: Then buy a raffle ticket, quick! // b: ...Or just stay here and sit on it.
# lipstickcollar | 0
~ is that lipstick on my collar; there's lipstick on my collar; you got lipstick on me; you left lipstick on my cheek; is that your lipstick
! \blipstick on (my|me)\b|\byour lipstick\b
= h: It had better be mine! // b: It is. I know that kiss anywhere.
= w: Leave it on. // b: Then they'll all know at the office that you're spoken for.
# meatloafin | 0
~ what do you put in your meatloaf; what's in this; what's in your meatloaf; what's the secret ingredient; what did you put in this; how did you make this
! \bwhat (do|did) you put in\b|\bwhat'?s in (this|your|the) ?(\w+)?$|\bsecret ingredient\b
= w: It's a secret. // h: It's onion soup out of a packet. You're not to tell Mother.
= b: Everything I had left, and a bit of nerve. // h: And an egg, to hold it to its promise.
# outofgas | 0
~ we're almost out of gas; we need gas; the car needs gas; i ran out of gas; the tank is empty; i have to fill up the car
! \b(out of|need|needs|low on|get|got) (some )?gas\b
= n: Then coast down the hill, like Daddy. // h: We all had to lean forward. He swore it helped.
= h: Get the man to do the windows, too. // b: I like when they do the windows. It's like being in a fishbowl.
# paperstolen | 0
~ somebody stole my newspaper; where's the paper; have you seen the newspaper; where's my newspaper; the paper didn't come; did the paper come
! \b(where'?s|seen|stole|took|has) (my|the|our) (news)?paper\b|\bdid the paper come\b|\bpaper didn'?t come\b
= n: Is it in the hedge? // h: That boy throws like he's cross at us.
= w: Look under the cat next door. // h: He only reads the fish advertisements.
# sangshower | 0
~ i sang in the shower; i was singing in the shower; did you hear me singing; i sing in the shower; were you listening to me sing
! \b(sang|sing|singing) in the (shower|bath|tub|car)\b|\bhear me sing(ing)?\b
= h: I heard! // b: I sat on the stairs with the laundry. You've got a lovely wobble on the high one.
= B: Do it again, with the door open! // h: I'll do the drum on the hamper.
# newshoes | 0
~ i need new shoes; my shoes are worn out; there's a hole in my shoe; i need a new suit; i need a new coat; i need some new clothes; i need a new tie
! \bneed (a |some )?new (shoes|suit|coat|tie|clothes|hat|shirts?|pants|belt|socks)\b|\bshoes are worn\b
= h: Can I come? // b: I like it when the man measures your foot, and you look so serious.
= n: They've been good to you, the old ones. // h: I'd thank them, and then I'd put them out for the Millers' dog.
# planswkend | 0
~ do we have plans this weekend; do we have any plans; do we have plans tonight; what are we doing this weekend; are we doing anything saturday; are we busy tonight
! ^(do|have) we (have|got) (any |some )?plans\b|\bare we (doing anything|busy|free)\b|\bwhat are we doing (this|on|for|tonight|tomorrow|saturday|sunday)\b
= h: Only each other. // b: I could write it on the calendar, if you like. In red.
= n: Not a thing. // h: Isn't it wonderful? I'd hate for anybody to spoil it.
# youwin | 1
~ you win; you won; congratulations you won; you beat me; you got me; okay you win; i give up; i surrender; i lost
! ^(ok |okay |all right |alright |fine )?(you (win|won|beat me|got me)|i (give up|surrender|lost))( again)?$
= B: I did? // h: What did I win? Is it you? I've already got one of those. I'll take another.
= h: Say it again, slowly. // b: I want to remember what your face did.
# heardsing | 1
~ i heard you singing; i heard you humming; i like it when you sing; i caught you singing; were you singing
! \b(heard|caught|hear|love hearing|like hearing) you (sing|singing|hum|humming|whistle|whistling)\b|\bwere you (singing|humming)\b
= s: You didn't! // b: ...Which part? Please say it wasn't the high part.
= b: That was for the dishes. // h: They never complain.
# sleptlastnight | 0
~ how did you sleep last night; how did you sleep; did you sleep okay; sleep well; did you sleep good
! \bhow did you sleep\b|\bdid you sleep\b|^(did you )?sleep (well|ok|okay|good)$
= h: Like a log. // b: Well. Like a log somebody kept stealing the blanket off.
= n: I woke up once, and listened to you breathe. // b: Then I went straight back.
# youscaredme | 0
~ you scared me; you startled me; you made me jump; don't sneak up on me; i didn't hear you come in
! \byou (scared|startled|frightened|spooked) me\b|\bmade me jump\b|\bsneak up on me\b|\bdidn'?t hear you\b
= h: Me? I'm about as scary as a teacup! // b: I'll hum next time. Like a cat with a bell.
= b: I'm sorry! // h: ...You did a very good jump, though.
# favthingido | 1
~ what's your favorite thing i do; what do i do that you like; what's something i do that you love; what do you like most about what i do
! \bfavou?rite thing (that )?i do\b|\bi do that you (like|love)\b
= b: You put your hand flat on the door when you leave, like you're telling the house to wait. // h: I don't think you know you do it.
= b: You always look for me first. // h: Before the mail, before supper. I've noticed.
# howchurch | 0
~ how was church; how was the sermon; what was the sermon about; did you go to church
! \bhow was (church|the (sermon|service))\b|\bsermon\b|\bdid you go to church\b
= h: Long. // b: But the hats were very good.
= n: It was about patience. // h: I nearly didn't make it to the end.
# lickspoon | 0
~ can i lick the spoon; can i lick the bowl; let me lick the spoon; can i have the beaters; save me the bowl
! \blick(ing)? the (spoon|bowl|beaters?|batter|pan|plate)\b|\bthe beaters\b
= h: We'll share. You take the spoon, I'll take the bowl. // b: I've got the better half, you'll notice.
= p: That's the cook's pay! // h: ...All right. One lick. I'm counting.
# growling | 0
~ my stomach is growling; my stomach's rumbling; did you hear my stomach
! \bstomach('?s| is|s been)? ?(growling|rumbling|grumbling|talking)\b|\bhear my stomach\b
= h: I heard it from here! // n: There's bread and jam. Go on, before it calls the police.
# sunsetlook | 0
~ come look at the sunset; look at the sunset; look at that sky; what a beautiful sunset; the sunset is beautiful; look at the sky
! \bsunset\b|\blook at (that|the) sky\b
= h: Oh, it's showing off. // b: Stand still a minute. We'll be the only two people who saw it from just here.
= b: I always think somebody ought to clap.
# mynewshirt | 0
~ do you like my new shirt; what do you think of my new shirt; do you like my tie; do you like my new hat; i bought a new shirt; i got a new suit; how does this shirt look
! \b(like|think of|about) my (new )?(shirt|tie|hat|suit|coat|shoes|sweater|jacket|haircut)\b|\bi (bought|got) (a |some )?new (shirt|tie|hat|suit|coat|shoes|sweater|jacket)\b
= h: Turn round. // b: ...Yes. Very much. I'd have picked it myself.
= B: Look at you! // h: You look like the man on the package.
# clockwrong | 0
~ i think the clock is wrong; the clock is slow; the clock stopped; the clock is fast; is that clock right
! \bclock('?s| is| has)? (wrong|slow|fast|stopped|off|right|broken)\b|\bthat clock right\b
= n: It runs a bit fast. // h: I like it that way. It gets you home sooner.
# tellhoneymoon | 1
~ tell me about the lake; do you remember the lake; tell me about our honeymoon; do you remember our honeymoon; i was thinking about the lake; i miss the lake
! \b(the lake|our honeymoon)\b
= h: You rowed us round in a circle for an hour, and said it was on purpose. // b: I named all the fish. Not one of them came when I called.
= b: It rained on our second day, and we didn't mind at all. // d: ...I'd better talk about the fish.
# understandme | 2
~ nobody understands me like you do; you understand me; you're the only one who understands me; you get me; you know me so well; you know me better than anyone
! \byou (really |always |just )?(understand me|get me|know me( so)?( well| better)?)\b|\bunderstands me like you\b
= b: I've been studying. // h: You're my best subject.
= b: You make more sense than you think you do.
# lastpiece | 0
~ do you want the last piece; you can have the last piece; do you want the last one; you take the last one; want to split it; let's share it
! \bthe last (piece|one|bite|slice|cookie)\b|\b(split|share) (it|this|that)\b
= n: No, you have it. // b: ...Unless you were going to cut it in half. Then I'd have the big half.
= h: That's true love, that is. // b: Half each. I'll cut, you choose.
# youdidnthave | 1
~ you didn't have to do that; you shouldn't have; you didn't need to do that; you didn't have to go to all this trouble
! \byou (didn'?t (have|need) to|shouldn'?t have)( do (that|this|it|all this))?$|\ball this trouble\b
= b: I wanted to. // h: That's the only kind of thing I'm any good at.
= h: Hush, and enjoy it.
# gotsun | 0
~ i got sunburned; i have a sunburn; my nose is burned; i got too much sun
! \bsunburn(ed|t)?\b|\btoo much sun\b
= a: Oh, you're pink as a ham! // n: Cold tea on a cloth. That's what Mother does. Come here, and don't yell.
# lookedfwd | 0
~ let's get out of the house; let's get out of here; let's go somewhere; let's go do something; i want to go out and do something
! ^let'?s (get out of (the house|here)|go (somewhere|out and|do something))\b
= B: Yes! Anywhere! // h: Tell me where, and I'll find my gloves. (Ask her out by name: a walk, a drive, the diner, the pictures.)
= h: I'm half out the door. // b: Where to? A walk, or somewhere with chairs? (Ask her out by name: a walk, a drive, the diner, the pictures.)
# birthdaysoon | 0
~ it's my birthday next week; my birthday is coming up; my birthday's tomorrow; it's my birthday tomorrow; it's my birthday soon; my birthday is next month
! \bmy birthday('?s| is)? (is )?(coming|tomorrow|next|soon|in |this (week|month|weekend|saturday|sunday))\b|\bit'?s my birthday (tomorrow|next|soon|this (weekend|saturday|sunday)|in )
= B: Is it? // h: What day, exactly? Tell me the date, and I'll put it on the calendar. // b: And what kind of cake? I need time to ruin the first one.
# inviteneigh | 0
~ let's invite the neighbors over; let's have the kowalskis over; invite mrs kowalski for coffee; we should have the millers over; let's have people over; let's have a party
! \b(invite|have|ask) (the |mrs?\.? )?(neighbou?rs?|kowalskis?|millers?|people|some people|some friends|everybody) (over|round|for)\b|\b(have|throw) a party\b
= a: Here? With that couch? // h: ...All right. I'll make the little sandwiches with no crusts. It makes people behave.
= h: I'd like that. // n: But we'd need two more chairs that match. Or one more that doesn't, so it looks on purpose.
# goodidea | 0
~ that's a good idea; good idea; great idea; what a good idea; that's a great idea; sounds like a plan; sounds good; that sounds nice
! ^(that'?s |what )?a? ?(good|great|swell|wonderful|fine|terrific) (idea|plan)$|^(that )?sounds (good|great|nice|fine|lovely|like a plan)( to me)?$
= B: I have them, you know. About once a week. // b: I ought to write them down.
= h: Good! // b: I wasn't sure till you said so.
# ohword | 0
~ oh; oh really; oh i see; oh wow; wow; holy cow; goodness; oh my; my goodness
! ^(oh|oh my|wow|oh wow|gee|gosh|golly|holy (cow|smokes|moly)|(oh )?my (goodness|word)|goodness( me)?)$
= h: Is that a good "oh"? // b: I can never tell with you. You do it with your eyebrows.
= b: I know!
# feelstuck | 1
~ i feel stuck; i'm stuck in a rut; i'm in a rut; i feel trapped; every day is the same; i need a change
! \b(feel|feeling|i'?m) (stuck|trapped)\b|\bin a rut\b|\bneed a change\b|\bevery day('?s| is) the same\b
= n: Every day the same shape? // b: We could change one small thing. Walk the other way round the block. Have breakfast for supper. ?>tellmore
= n: Stuck how? // b: Tell me, and I'll push. ?>tellmore
# tellmorepls | 0
~ tell me more; go on tell me; keep going; go on i'm listening; what happened next; then what happened
! ^(tell me more|keep (going|talking)|what happened (next|then|after( that)?)|then what happened|go on,? i'?m listening)$
= h: More? You really want more? // b: Nobody ever wants more. ...Ask me something, and I'll never stop.
= b: That's all of it that's true. // h: I could make up the rest.
# sugarforgot | 0
~ you forgot the sugar; you forgot the salt; you forgot the butter; this needs salt; it needs more salt; you forgot something
! \byou forgot (the|my|to|something)\b|\bneeds (more |some |a little )?(salt|sugar|pepper|butter)\b
= s: Did I? // h: I got as far as the cupboard, and then the radio said something interesting.
= p: Oh, fiddle. // h: Pass me the jar. We'll pretend it's the next step.
# redyours | 1
~ red is your color; blue is your color; you should wear red more often; you look good in blue; that's your color
! \b(is|that'?s) your colou?r\b|\byou look (good|nice|great|lovely|pretty) in (red|blue|pink|green|yellow|white|black)\b|\bwear (red|blue|pink|green|yellow|white|black) more\b
= b: Is it? // h: Then I'll wear it till it falls off.
= h: Mother always said I'd clash. // b: I like your eyes better than Mother's.
# teachlock | 0
~ you're warm; you're so warm; you're nice and warm; you're like a little furnace
! ^you'?re (so |nice and |very )?warm\b|\blittle furnace\b
= b: It's the oven. I've soaked it up all day. // h: You can have some.
# whatbreakfast | 0
~ what's for breakfast; what are we having for breakfast; is breakfast ready; what do you want for breakfast; can you make breakfast
! \bbreakfast\b
? \b(what|what's|ready|can you make|is there|when)\b
= h: Eggs, and toast, and the good jam. // b: I cut the toast in triangles. It tastes better with corners.
= n: Oatmeal, if I'm being sensible. // h: Pancakes, if you talk me into it.
# lampon | 0
~ can you turn the lamp on; turn on the lamp; turn on the light; it's dark in here; can you get the light
! \b(turn|switch|put) (on )?(the|a) (lamp|lights?)( on)?\b|\bdark in here\b
= h: It comes on by itself when it gets dark, nearly. // b: That's me. I like to do it before anybody has to ask.
# inpicture | 0
~ who's that in the picture; who is that in the photo; is that you in the picture; who are they in that picture; is that our wedding picture
! \b(in|on) (the|that|this) (picture|photo|photograph|frame|wall)\b
= h: That's us, silly! // b: You've got your chin up, and I've got my eyes shut. It's my favorite.
# ouryear | 1
~ i think it's going to be a good year; this will be a good year; it's going to be our year; next year will be better; i have a good feeling about this
! \b(good|great|better|our) year\b|\bgood feeling about\b
= b: I think so, too. // h: I had a feeling in my left elbow. It's nearly always right.
= h: Then I'll order the big calendar.
# bossout | 0
~ my boss is out sick; my boss is on vacation; the boss was gone today; mr henderson was out today; my boss quit; we got a new boss
! \b(boss|mr\.? henderson)( is|'s| was) (out|away|gone|on vacation|off|sick)\b
= w: Then who's minding you? // h: I hope you put your feet up on something of his.
= n: Oh, is it a bad one? // h: ...Was it a very quiet day? Did anybody sing?
# hathate | 0
~ i don't like that hat; that hat is ridiculous; i don't like that dress; that hat looks silly; what is that thing on your head
! \b(don'?t like|hate) (that|your|this) (hat|dress|apron|outfit|scarf)\b|\b(hat|dress|apron) (is|looks) (silly|ridiculous|funny|awful|ugly)\b
= p: It took me three weeks to talk myself into it! // h: ...All right. It does look a bit like a pudding.
= h: Good, more for me. // b: What would you like better? You can always say.
# followed | 0
~ i think someone's following me; somebody's watching the house; there's a man outside; i saw someone in the yard; there's someone outside
! \bfollowing me\b|\bwatching (the house|us)\b|\b(someone|somebody|a man|man) (outside|in the yard|at the window)\b
= a: Who? // n: Come in, and put the chain on. I'll stand behind you with the rolling pin.
# favgirl | 1
~ how's my favorite girl; how's my best girl; there's my best girl; hello my favorite girl; there's my favorite lady; how's my girl
! \bmy (favou?rite|best|special|number one) (girl|gal|lady|wife|woman)\b
= h: She's very well, now you're asking. // b: She'd be even better a bit nearer.
= b: I hope there's only the one!
# maketea | 0
~ could you make me some tea; make me some tea; can i have some tea; make me a cup of tea; i'd love a cup of tea; is there any coffee left; can you make coffee; make me some coffee
! \b(make|get|fix|pour|have|bring|love|like) (me |us )?(some |a cup of |a |another )(cup of )?(tea|coffee|cocoa)\b
= h: Kettle's on. // b: I know how you like it. Too hot, and then forgotten on the arm of the couch.
= h: Coming up! // b: Say "Sure, honey" if it's good, and nothing at all if it isn't.
# mycooking | 0
~ do you like my cooking; how's my cooking; am i a good cook; did you like what i made; how was my cooking
! \bmy cooking\b|\bam i a good cook\b
= n: I like that you clap when it's done. // h: The eggs were very... brave.
= h: I ate it all, didn't I? // b: I'd have eaten the plate. You made it for me.
# beingtall | 0
~ do you like being tall; are you tall; how tall are you; you're so short; you're so small; you're tiny; am i taller than you
! \bhow tall\b|\bbeing (tall|short|small)\b|\byou'?re (so |very )?(short|small|tiny|little|tall)\b|\btaller than\b
= h: I'm five foot four, in shoes. // b: I like it. I fit right under your chin.
= p: I'm not small. // h: The shelves are high.
# flourmess | 0
~ you're getting flour everywhere; you're making a mess; you got flour on the floor; look at this mess; what a mess; you made a mess
! \b(making|made|what|look at (this|that|the)) (a |such a )?mess\b|\bflour (everywhere|all over|on the)\b
= h: It's only a mess if you stop halfway. // b: I'm nowhere near halfway.
= b: I know, I know. // h: Lift your feet, you're making tracks.
# traffictell | 0
~ you should've seen the traffic; you should have seen it; you should've been there; i wish you'd been there; i wish you could have seen it
! \byou should('ve| have) (seen|been|heard)\b|\bwish you('d| had| could have) (been|seen)\b
= h: Then tell it to me properly. // b: Do the faces, too.
# weekendcoming | 0
~ i can't wait for the weekend; is it friday yet; i need a weekend; tgif; thank god it's friday; only two more days
! \b(can'?t wait|ready) for the weekend\b|\bis it (friday|the weekend) yet\b|\bneed a weekend\b|\bthank (god|goodness) it'?s friday\b
= h: Two whole mornings with you in them! // b: I've got nothing planned, and I've planned it very carefully.
# customerman | 0
~ i lost my temper with a customer; i lost my temper at work; i yelled at a coworker; i snapped at my boss; i got into it with a guy at work
! \b(lost my temper|yelled|snapped|got into it)\b.*\b(customer|work|coworker|boss|client|guy|fella|him|her|them)\b
= n: You? // b: Then they must have had it coming, or you must be very tired. Which is it? ?>tellmore
= n: Will you say sorry, or will they? // h: I'd send a pie, but I don't want to reward it.
# waterhot | 0
~ is the water hot; is there any hot water; did you use all the hot water; there's no hot water; the water's cold
! \b(hot water|water('?s| is)? (hot|cold|ready))\b|\bis the water\b
= b: There's some. // d: ...There was more, before I washed my hair.
= h: Give it a minute, and don't stand under it bravely.
# whatifpoor | 1
~ what if we go broke; what if we lose the house; what if i lose everything; would you love me if i was poor; would you still love me if i was poor; what if i lost my job
! \bwhat if (we|i) (go broke|lose|lost|went broke)\b|\b(love|stay with|want) me if i (was|were|had no|got|lost|went)\b
= b: Then we'd have beans, and each other. // h: I like beans.
= n: I didn't marry the paycheck. // h: I married the man who gave me his cherry. You can't repossess that.
`;
// the people she knows, when he asks who they are
const OWN_WHO = [[/kowalski/, ["h: Next door! With the cat, and the opinions. // b: She was the first person here who was nice to me.", "n: Our Mrs. Kowalski? // h: She's lived next door since before the street had trees."]], [/henderson/, ["h: He's your boss, silly! // n: Don't tell me you've forgotten him. Lucky you.", "n: The one who signs your paycheck. // h: I always picture him with a very big desk and very small feet."]], [/tuttle/, ["h: The mailman! // b: He walks like he's carrying eggs.", "h: He's the mailman. He used to put your letters in his top pocket, so I'd get them first."]], [/peabody/, ["B: From the soda fountain! // b: You gave me your cherry there. He saw the whole thing.", "h: The soda fountain, back home. He'd put a second scoop in, if you looked at the floor and sighed."]], [/miller/, ["h: Over the road, with the piano. // n: He plays. She closes the windows.", "n: The Millers? They've got the big hedge. // h: And the fence your ball would go over, if you had a ball."]], [/tully/, ["n: She taught me to type. // h: She had a ruler, and she wasn't afraid of it.", "h: Miss Tully! She put a cloth over our hands so we couldn't peek at the keys."]],
  [/dot/, ["h: My sister Dot! // b: The one who argues. She gets it from all of us.", "n: She's the next one up from me. // h: She taught me to whistle and got me blamed for it."]], [/betty/, ["h: The lady at the corner house. // b: She's new. I was new once. It's not so long ago.", "n: From the corner house. // h: She's got a lovely laugh, once you get it started."]], [/gerald/, ["w: That's the cat. // h: It's a long story, and he comes out of it very well fed."]], [/alder/, ["n: Miss Alder, at number nineteen, with the yellow curtains. // b: She waters her geraniums in her good gloves."]]];
// ---------------------------------------------------------------- what she brings up again, some days after he told her
// [what the memory looks like, her lines]   {v} = the part in brackets, turned round to him ("my dog" -> "your dog")
const OWN_RECALL = [
  [/^His favorite (?:food|supper|dinner|meal|dish) is (.{3,40}?)\.?$/, ["h: I've been reading up on {v}. // b: Don't get your hopes up. Well. Get them up a little.", "n: I asked Mother about {v}. // h: She sent two pages, and a warning."]],
  [/^His favorite pie is (.{3,30}?)\.?$/, ["h: I haven't forgotten. {V}. // b: It's on a card, and the card's on the icebox.", "n: If somebody were to make a pie. // h: {V}, wasn't it?"]],
  [/^His favorite color is (.{3,20}?)\.?$/, ["h: I saw some yarn, and I thought of you. // b: {V}. I remembered.", "b: I keep noticing {v} everywhere, since you told me. // h: It's like you've gone round the house with a brush."]],
  [/^His favorite (?:song|music) is (.{3,40}?)\.?$/, ["h: I caught myself humming your song. {V}. // b: I've got the tune nearly half right."]],
  [/^His favorite (?!food|supper|dinner|meal|dish|pie|color|song|music)([a-z ]{3,20} is .{3,40}?)\.?$/, ["n: Your favorite {v}. // h: See? I keep it all. I could take a test on you."]],
  [/^His (dog|cat|horse|bird)'s name is (.{2,24})\.$/, ["h: How's {2}? // b: Give an ear scratch from me."]],
  [/^His (brother|sister|mother|father|grandmother|grandfather|friend|best friend|boss|uncle|aunt|cousin)'s name is (.{2,24})\.$/, ["n: How's {2} getting along? // b: Your {1}, I mean. I like knowing who's who. ?>howwent", "h: I was thinking about your {1}. {2}. // n: Have you heard anything? ?>howwent"]],
  [/^He told me: "(?=.*\bmy (brother|sister|mother|mom|father|dad|grandmother|grandma|grandfather|grandpa|friend|best friend|uncle|aunt|cousin)\b)(?!.*\b(died|passed|dead|killed|hate|funeral|when i was|used to|growing up)\b)(.{8,110})"$/i, ["n: How's your {1} getting on? // b: I've been wondering, since you told me. ?>howwent", "n: I keep thinking about your {1}. // h: Is there any news? ?>howwent"]],
  [/^He told me: "(?=.*\b(?:when i was|used to|grew up|growing up|as a kid|as a boy)\b)(?!.*\b(died|dead|hit|hurt|drank|left|poor|war|korea)\b)(.{10,80})"$/i, ["b: I like to think about what you told me. // h: {B}. // b: I can just see it.", "h: I was picturing you, before I knew you. // b: {B}. I wish I'd been there."]],
  [/^He (?:likes|loves) (.{3,40})\.$/, ["h: I saw something about {v} in the paper, and I thought of you. // b: I nearly cut it out.", "n: You like {v}. // h: I've got a whole page on you by now, in my head."]],
  [/^He promised me: "(.{4,80})"$/, ["w: I haven't forgotten what you promised, you know. // h: \"{V}.\" // b: I'm only mentioning it."]],
  [/^He once got caught at this: (.{4,60})$/, ["h: I was thinking about you getting caught. // b: \"{V}.\" I laughed out loud, and frightened the cat."]],
  [/^He never got caught for this: (.{4,60})$/, ["w: I've still got your secret. // h: \"{V}.\" // b: I haven't told a soul. I nearly told the icebox."]],
  [/^If they had a year to travel, he'd go first to: (.{3,40})$/, ["h: I looked it up in the atlas. {V}. // b: It's about as long as my thumb from here."]],
  [/^For the perfect supper he'd have: (.{3,40})$/, ["n: I've been thinking about that perfect supper of yours. {V}. // h: I'd want a week's notice, and a bigger pan."]],
  [/^What he misses about our home town: (.{3,50})$/, ["b: I've been missing it too, now. {V}. // h: You've got me started."]],
  [/^What he was like at ten: (.{3,50})$/, ["h: I keep thinking about you at ten. // b: I'd have liked him. I like how he turned out."]],
  [/^What he liked best when he was small: (.{3,50})$/, ["b: I thought about what you liked best, when you were small. {V}. // h: I'd have brought you some. Or taken you. Whichever it is."]],
  [/^What he thought when he first saw me: (.{3,60})$/, ["b: I keep taking out what you said, about the first time you saw me. // d: I've nearly worn it through."]],
  [/^When he knew he loved me: (.{3,60})$/, ["b: I thought about it again today. When you knew. // d: I had to put the plate down."]],
  [/^What he'd change in the house first: (.{3,40})$/, ["h: I've been looking at the house with your eyes. {V}. // n: Now I can't stop seeing it."]],
  [/^(?:He'd do the kitchen in|For the bedroom, he'd like): (.{3,30})$/, ["h: I asked at the paint counter, only to look. // b: {V}. I've got the little card in my apron pocket."]],
  [/^He's been worried about this: (.{4,80})$/, ["n: That thing you were worried about. // b: Is it any smaller? ?>better"]],
  [/^One of the things weighing on him: (.{4,80})$/, ["n: You told me what was weighing on you. // b: How is it now? Any lighter? ?>better"]],
  [/^A good thing at his work: (.{4,80})$/, ["h: I told Mrs. Kowalski about your good day at work. // b: I may have made it a bit bigger. She was very impressed."]],
  [/^He named my violet cutting: (.{2,24})$/, ["B: {V}'s got a new leaf! // h: The violet. You named it, so I thought you'd want to be told."]],
];
// ---------------------------------------------------------------- the year going round: her thoughts and things she says, by month, and by holiday
const OWN_YEAR = {
  think: {
    1: ["The tree's down, and the room looks like it's forgotten something.", "January. Everybody's being good, and nobody's enjoying it.", "I've kept my resolution four days. I'm not saying which one.", "The seed catalog's come. I've read it like a novel.", "It's dark by five. It makes the lamps feel important."],
    2: ["February's short, thank goodness. It knows it isn't wanted.", "I've named the radiators. The loud one's Harold.", "I want to see something green that isn't a couch.", "The light's staying a minute longer. I noticed. Nobody else did.", "Soup again. I don't mind. It's a month made for soup."],
    3: ["The wind's got hold of March and won't give it back.", "There's a crocus! One. It looks very brave and a bit silly.", "I want to open every window and beat every rug.", "Mud on the step again. That's how I know it's nearly spring.", "I nearly went out without a coat. Nearly."],
    4: ["April can't make up its mind. I know the feeling.", "The birds are at it before the milkman.", "It smells like mud and green. I love it. I'd wear it.", "I saw the first robin, and I said hello, out loud.", "Spring cleaning. I found three buttons, a dime, and a shoe that isn't ours."],
    5: ["Everybody's got their windows open. I can hear four radios.", "The lilacs are out. The whole street's gone soft in the head.", "I hung the winter coats away. They looked relieved.", "It's warm enough for bare arms. I feel like I've been let out.", "May's the nicest month. It hasn't asked anybody for anything."],
    6: ["The evenings go on forever now. I keep forgetting to start supper.", "Strawberries! I ate a third of them standing up.", "It's June. I always feel a bit like it's my month.", "The first firefly. I called out, and there wasn't anybody to see it but me.", "I shelled peas on the step and thought about nothing at all."],
    7: ["It's too hot to be cross. It's too hot to be anything.", "I put my wrists under the cold tap and thought about lakes.", "Somebody's cutting grass. That's what July sounds like.", "I've got the shades down and the ice tray out. I'm winning.", "The tar's gone soft on the road. I lost a heel in it."],
    8: ["August just sits there, like a dog on a porch.", "The tomatoes have all come at once. I'll be giving them to strangers.", "Everybody's gone to the seashore but us and Mrs. Kowalski's cat.", "The crickets have started. They always sound like the end of something.", "I'd give a dollar for a breeze. All right, a nickel."],
    9: ["I still want to buy pencils in September.", "There's an edge on the morning. I got my cardigan out and said sorry to it.", "The light's gone gold, like it's been steeped.", "Apples. That's supper, dessert, and breakfast seen to.", "It's back-to-business weather. Even the clock sounds brisk."],
    10: ["The maple's gone red, all in one night, like it heard something.", "Somebody's burning leaves. I could stand in that smell all day.", "I want to put cinnamon in everything. I may have done it to the peas.", "The wind keeps knocking, and it's never anybody.", "It's stocking weather again. My knees are glad."],
    11: ["All the trees have given up at once. It looks tidy.", "I've started a list for Thanksgiving, and a list of my lists.", "It gets dark so early. I have the lamp on before the peas are done.", "It's gray as a dishpan out there. I like it. It makes the stove look friendly.", "I'm knitting faster. Christmas is coming, and somebody's only got one mitten."],
    12: ["I've hidden something, and now I can't find it.", "I keep smelling oranges, and I haven't bought any yet. It's just December.", "I sing the carols at the sink. The plates come out cleaner.", "Everybody's carrying parcels, and nobody will say what's in them.", "December, in our own house. I keep having to stop and look at it."],
  },
  // from Christmas Day to the end of the year
  after: { think: ["There's one gingerbread man left, and we've been avoiding each other's eyes.", "I'm saving the ribbon. All of it. Mother would be proud.", "That funny little week at the end of the year, when nobody knows what day it is.", "Turkey soup, turkey pie, turkey surprise. I'm the one who's surprised."], say: ["h: I've still got tinsel in my hair, and I can't find it. // b: Can you see it?", "b: I like this week. // h: It's like the year's taken its shoes off."] },
  say: {
    1: ["h: I made a resolution to be neater. // b: It's going very well, if you don't open that cupboard.", "n: It's so dark out. // h: I say we go to bed at seven, like bears."], 2: ["n: Isn't it a long winter? // b: I don't mind it, in here.", "h: The seed catalog says anybody can grow a melon. // b: It hasn't met me."],
    3: ["h: Did you hear that wind? // n: It took Mrs. Kowalski's good tablecloth clear to the Millers'. // B: She chased it in her slippers!", "B: There's a crocus up by the step! // h: Mind where you put your big feet."], 4: ["h: I'm spring cleaning. // w: If you sit still too long, I'll wash you.", "n: Take an umbrella, and leave your coat. // h: No. Take the coat. // b: Oh, take both, it's April."],
    5: ["h: Smell that? It's the lilacs. // b: I'd like to leave the windows open all night.", "B: It's warm enough to eat outside! // h: Let's have supper on the step, like tramps."], 6: ["b: It's still light. // h: Doesn't it feel like getting away with something?", "h: I saw a firefly! // b: I made a wish on it. I don't know if that's how they work."],
    7: ["n: It's too hot to cook. // h: How do you feel about a supper of watermelon?", "z: I'm melting. // h: Tell me about snow. Go slowly."], 8: ["n: We've got forty tomatoes. // a: Forty! // h: How do you feel about tomatoes?", "b: Listen to those crickets. // n: It means the summer's got its hat on, ready to go."],
    9: ["h: I got the blankets down. They smell like cedar and last year. // b: Come and smell.", "h: I'm making applesauce. // b: And apple pie, and apple butter. I got carried away at the stand."], 10: ["B: The maple's gone red! // h: Come and look at it with me, before it changes its mind.", "h: I like a chill in the air. // b: It gives me an excuse to steal your sweater."],
    11: ["n: It gets dark so early now. // b: I put the porch light on, so you'll see it from the corner.", "h: How many potatoes is too many potatoes? // b: I'm only asking. It's for Thanksgiving."], 12: ["w: Don't look in the hall closet. // h: There's nothing in there. // b: But don't look.", "h: I've been humming the same carol for three days. // b: Help me. Give me another one."],
  },
  near: {          // the days before a holiday
    valentine: ["b: I'm making something out of red paper, and you're not to ask.", "I've cut out eleven hearts, and one of them's nearly even."], patrick: ["h: Have you got anything green? // w: I'm allowed to pinch you if you haven't."], april: ["w: Mind the sugar bowl on the first of April. // b: I'm not saying anything."],
    easter: ["h: I'm saving up eggs. // b: I've got plans for them, and a good deal of blue dye.", "I want a new ribbon on my Easter hat. Something with ideas."], memorial: ["n: The flags are going up along the street. // b: I always go quiet, when I see them."], july4: ["B: It's nearly the Fourth! // h: I jump at every bang, and I wouldn't miss one."],
    halloween: ["h: I've been carving a pumpkin in my head. // b: It's better looking than the real one'll be.", "I bought the Halloween candy early. That was a mistake. I'll have to buy it again."], thanksgiving: ["a: A whole turkey. It's a lot of bird to be alone with. // h: I've been practicing on the chicken.", "The turkey's bigger than the pan. I'll think about that tomorrow."],
    christmas: ["B: It's nearly Christmas! // b: I've been awake since five, wrapping things in my head.", "I've checked the presents twice. Nobody's moved them. I sort of hoped he'd peeked."], newyear: ["h: It's nearly a new year. // b: I'd like to order another one just like this, please."], birthday: ["b: Somebody's got a birthday coming. // w: I'm not saying who. She's about my height."], anniversary: ["b: Do you know what day's coming? // h: I'm not going to say. I'm only going to hum the wedding march at you."],
  },
  on: {            // the day itself
    newyear: ["A whole new year, and I haven't spilled anything on it yet.", "I wrote the new year right on the first try. I'll get it wrong all January."], valentine: ["I feel like the inside of a candy box.", "Red suits this house. I ought to do it more often."], patrick: ["Everything's green but me.", "I put on a jig on the radio, and my feet had opinions."],
    april: ["I've been looking at the salt and the sugar, and thinking.", "I don't trust anybody today. Not even the milk."], easter: ["I keep finding blue dye on my elbows.", "Eggs in the parlor. Mother would call that hospitality."], memorial: ["The flags are so quiet when there's no wind.", "I put a flower in a glass today, for the ones who didn't get to come home."],
    july4: ["I've got butter on the corn and a flag in the geraniums. I'm ready.", "Somebody down the street couldn't wait. Bang! I dropped a spoon."], halloween: ["I've eaten three out of the candy bowl. It's only quality control.", "The pumpkin's looking at me. I made him, and I'm still nervous."], veterans: ["He came home. I think about that all day today, and then a bit more.", "I ironed the flag. It didn't seem like enough, but it was something."],
    thanksgiving: ["The whole house smells of sage. I could lean on it.", "I'm thankful for the oven behaving. And him. Him first."], birthday: ["I'm a whole year older, and I still can't whistle with my fingers.", "I got to wake up and be the birthday. It's very nice in here."], anniversary: ["I looked at our wedding picture so long I nearly burned the toast.", "I'd do it all again, leaning cake and all."],
    christmas: ["It's Christmas. I keep saying it to the furniture.", "Paper everywhere, and I don't even want to pick it up."], xmaseve: ["Everything's wrapped but me.", "The house is holding its breath. So am I."],
  },
  // what she's inclined to do in the season, and how she thinks of the day (beside the weekday's own)
  plan: {
    1: { like: ["knitting", "soup", "letter"], note: ["A January day. Soup, and something woolly in my lap.", "I'll put the last of Christmas away properly, and then sit down with the seed catalog."] }, 2: { like: ["sewing", "baking", "magazine"], note: ["I'll bake something, just to put some color in February.", "A gray sort of day. I'll make it cozy from the inside."] },
    3: { like: ["scrub", "dusting", "tidying"], note: ["It's nearly spring. I want to see the bottom of every cupboard.", "I'll shake out the rugs, if the wind doesn't shake me first."] }, 4: { like: ["dusting", "hangwash", "porchsit"], note: ["Spring cleaning. One room at a time, and no crying.", "I'll do the windows, and then look out of them."] },
    5: { like: ["yardsit", "porchsit", "hangwash"], note: ["Everything open today, windows and all.", "The chores can come outside with me, or they can wait."] }, 6: { like: ["yardsit", "porchsit", "dance"], note: ["A long, light day. I'll do things slowly and mean it.", "Strawberries first. Then we'll see."] },
    7: { like: ["porchsit", "yardsit", "shower"], note: ["Chores before ten, and then I'm not moving till supper.", "Shades down, iced tea out, shoes off. That's the plan."] }, 8: { like: ["porchsit", "shower", "magazine"], note: ["I'll do something about all these tomatoes.", "It's an August sort of day. I'll sit near things and call it work."] },
    9: { like: ["sewing", "baking", "tidying"], note: ["Fresh start. Everything in rows, like a new pencil box.", "Applesauce today. I've got a mountain to get through."] }, 10: { like: ["baking", "porchsit", "knitting"], note: ["Something with cinnamon, and a walk to the maple and back.", "I'll get the quilts out and air the summer off them."] },
    11: { like: ["knitting", "soup", "baking"], note: ["Get ahead of the dark. Chores first, lamp on, then knitting.", "I'm counting plates for Thanksgiving, and hoping they add up."] }, 12: { like: ["baking", "knitting", "letter"], note: ["Cards to write, cookies to cut, secrets to keep.", "I'll wrap something and hide it somewhere I'll remember this time."] },
  },
  planOn: { newyear: ["A slow day, and good luck for supper."], valentine: ["Something pink in the oven, and my good dress on by five."], patrick: ["Corned beef, and find something green to wear."], april: ["Behave. Or don't. It's the first of April."], easter: ["Hide the eggs well, but not so well I find one in June."], memorial: ["A quiet day. Flowers out, flag out, and think of them."], july4: ["Potato salad, lemonade, and a good place for the fireworks."], halloween: ["Pumpkin, candy bowl, costume. In that order."], veterans: ["Something he likes for supper, and I won't make a fuss about why."], thanksgiving: ["The bird goes in early. Everything else gets out of its way."], birthday: ["It's my birthday. I'm not dusting a thing."], anniversary: ["Look at the pictures, find my something blue, and be ready early."], christmas: ["It's Christmas. The only plan is him."], xmaseve: ["Stockings, carols, and try not to shake the presents."] },
  // only when it's true out there: [words, when]
  when: [[/\b(hot|melting|tar's|watermelon|cold tap|warm enough|bare arms|breeze|let's have supper on the step)\b/i, (w, c) => !w || (!w.wet && !w.cold)], [/\b(dark by five|dark so early|dark out|porch light)\b/i, (w, c) => c.min > 16 * 60], [/\b(crickets?|firefly|still light|evenings go on)\b/i, (w, c) => c.min > 17 * 60 && c.min < 21 * 60], [/\bgray as a dishpan|gray sort of day\b/i, w => !w || w.cover > 0.5], [/\b(crocus|robin|lilacs|cutting grass|maple|burning leaves|birds are at it|smells like mud|come and look)\b/i, (w, c) => !c.night && (!w || !w.wet)], [/\bnearly went out without\b/i, w => !w || w.kind !== "snow"]],
};
