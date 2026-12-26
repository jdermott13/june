// June (Enhanced): longer talks and the small stories of her own life (24 Dec), for when Claude isn't there. Read by own.js ("longer talks").
// One block per talk:
//   # id | love | what it's about (for "where were we") | flags: self = she may start it, once = only one time ever
//   ~ ! ?  as in own_lines.js: what he may say to start it        % intent[:good|bad] > node: an old subject that opens this talk instead
//   1 = a line of step 1 (several: she picks one); 1[flag] = only if that choice was made, 1[!flag] = only if not       0 = how she starts it herself (else 1)
//   1 & her side of it, when he asks "what about you?"
//   1 > yes,go: 2 | +flag | ^memory with {q}      what he answers -> next step. yes no good bad go (why? really? and then?) /pattern/ * (anything else)
//   $ arc number | how she'd put it later (also what Claude is told)       a chapter of a story: told a day or two apart, in order
// RULES: nothing here may claim something he said or did, or something the game would show. No children. 1956.
"use strict";
const OWN_TALKS = String.raw`
# t_work | 1 | your day at work
~ ask me about my day; ask me how work was; do you want to hear about my day; do you want to hear about work; i want to tell you about my day; let me tell you about my day; can i tell you about work
% workday:good > 5
% workday:bad > 4
% workday > 1
1 = n: Start at the beginning. // h: Was it a good day or a bad one?
1 = h: I want all of it. // n: First, though. Good day, or bad day?
1 > /\b(busy|long|crazy|hectic|nonstop|swamped)\b/: 3
1 > /\b(boring|slow|quiet|dull|nothing|same|usual|ordinary|so so|okay|fine|alright)\b/: 6
1 > good,yes: 5
1 > bad,no: 4
1 > *: 2
2 = n: Mm-hm. // h: And who was there? I like to know who's in the picture.
2 = h: Wait, let me get it straight in my head. // n: Was this before lunch or after?
2 > /\b(boss|henderson|manager)\b/: 7
2 > *: 8
3 = a: My goodness. Did you even get to eat your lunch?
3 > yes: 9
3 > no: 10
3 > *: 8
4 = a: Oh, {pet}. // n: Was it a person, or was it just one of those days?
4 > /\b(person|somebody|someone|boss|he|she|they|coworker|customer|client|henderson|guy|man|woman|people)\b/: 7
4 > /\b(day|days|everything|both|all|just)\b/: 11
4 > *: 11
5 = B: I knew it! You came at me with your shoulders up. // h: What was the best bit?
5 & h: My best bit? The mail came early, and the bread rose. // b: I'm easily pleased. So what was yours?
5 > *: 12 | ^A good thing at his work: {q}
6 = h: Those are my favorite kind. // n: Did anybody say anything funny, at least?
6 & h: Nobody here but me, and I'd heard all my jokes. // n: So? Did anybody?
6 > no: 13
6 > yes,go: 14
6 > *: 12
7 = p: I don't like the sound of that one bit. // n: What did you say back?
7 > no: 15
7 > /\b(nothing|kept quiet|didn't say|walked away|bit my tongue)\b/: 15
7 > /\b(told|said|yelled|shouted|quit|stood up|gave him)\b/: 16
7 > *: 16
8 = n: I see. // b: I don't, quite. But I like how you tell it. How did it end up?
8 > good: 12
8 > bad: 11
8 > *: 12
9 = h: Good. Then I won't have to write to Mr. Henderson. // n: And is it all done now, or is there more of it tomorrow?
9 > /\b(done|over|finished)\b/: 13
9 > yes,no,*: 11
10 = p: No lunch! // h: A man can't sell insurance on an empty stomach. What do you do instead, just go without?
10 > *: 11
11 = b: Well, they've had you all day, and now it's my turn. // h: Do you want to talk it out, or do you want me to take your mind off it?
11 > /\b(talk|out|vent|listen)\b/: 17
11 > /\b(mind|off|distract|forget|second|latter)\b/: 18
11 > yes: 17
11 > no,*: 18
12 = B: I'm so proud I could pop. // b: I'm going to tell Mrs. Kowalski, and I'm going to make it a little bigger.
12 = h: I'd have liked to be a fly on that wall. // b: A nice fly. With a hat.
12 = h: There. Now I've got it all pictured. // b: You tell a day better than the radio does.
13 = h: Then we'll have to make our own fun. // b: I've got a joke about a hen, and I'm not afraid to use it.
13 = b: A quiet day and home again. // h: That's what I'd order, if days came off a menu.
14 = h: Well, don't keep it to yourself!
14 > *: 19
15 = n: That took more backbone than shouting. // b: I'd have cried in the coat closet. I did, once, at the lumber yard.
15 = b: You're a gentleman. // p: I'm not. Give me the telephone.
16 = s: You did? // B: Oh, I'd have paid a nickel to see their face. // b: Two nickels.
16 = h: Good for you! // b: I'd have thought of that at about four in the morning.
17 = n: Then I'm all ears. Go on. // b: I won't fix it unless you ask me to.
17 > *: 20 | ^He told me about work: {q}
18 = h: All right. // b: Did you know Mr. Tuttle once delivered a live turtle? It had a stamp on it. // h: See? You're already thinking about the turtle.
19 = B: Ha! // h: You ought to be on the radio. // b: I'd be the lady who laughs too soon.
20 = n: That's a rotten thing to have to carry home. // b: But you carried it here, and that's the right place for it. // h: Feel any lighter?
20 > yes,good: 21
20 > no,bad,*: 22
21 = b: Good. // h: I'll put the kettle on and we'll call that day finished.
22 = b: Then we'll just sit under it together a while. // n: Two's easier than one.

# t_listen | 1 | what's been bothering you
~ i need someone to talk to; i just need to vent; can i talk to you about something; i need to get something off my chest; something's been bothering me; i've had something on my mind; i need your ear; can you just listen
! \b(off my chest|need to vent|need (someone|somebody) to talk to|on my mind lately)\b
% hisstress > 1
% hissad > 2
1 = n: Then sit by me. // b: Is it something that happened, or something that might?
1 > /\b(might|may|could|will|going to|tomorrow|future|worried|worry|soon|what if)\b/: 3
1 > /\b(happened|happen|did|was|already|today|yesterday|both)\b/: 4
1 > no: 9
1 > *: 4
2 = a: Oh, sweetheart. // n: Is it a big one, or a lot of little ones?
2 > /\b(big|one|huge|large)\b/: 4
2 > /\b(little|lot|small|many|both|everything|all)\b/: 5
2 > no: 9
2 > *: 4
3 = n: The might-happens are the worst. They haven't got edges. // b: What's the worst it could be?
3 > no: 9
3 > *: 6 | ^He's been worried about this: {q}
4 = n: Tell me. I won't say a word till you're through.
4 > no: 9
4 > *: 7 | ^He told me what was on his mind: {q}
5 = b: That's like carrying peas in your hands. // h: Give me one. Just the first one you can reach.
5 > no: 9
5 > *: 7 | ^One of the things weighing on him: {q}
6 = a: Yes. I can see why that'd keep you up. // n: And if it did happen, would we still have each other?
6 > yes: 10
6 > no: 11
6 > *: 10
7 = n: Oh, {pet}. // b: Do you want me to help you fix it, or do you just want company in it?
7 = b: Thank you for telling me. // n: Is there something to be done about it, or is it the kind you just have to feel?
7 > /\b(company|feel|just|listen|hold|neither|nothing|stay)\b/: 8
7 > /\b(fix|help|done|both|advice|idea)\b/: 12
7 > yes: 12
7 > no,*: 8
8 = b: Then I'll stay right here and be warm at you. // n: You don't have to be cheerful for me.
8 = n: All right. No fixing. // b: Just me, and you, and it. It's outnumbered.
9 = b: That's all right. // n: I'll keep the door open, and you come in when you like.
10 = h: Then it isn't the end of the world. // b: It's only a bad Tuesday. We can do a bad Tuesday.
11 = p: Now, you listen. You're not getting rid of me over that. // b: I've unpacked.
12 = h: Well, I'm no genius, but I'm fresh to it. // n: What's the very smallest piece you could do first?
12 > /\b(don't know|dunno|not sure|no idea|nothing)\b/: 13
12 > *: 14
13 = n: Then that's the first piece. Sleep on it. // b: Things look smaller with toast in front of them.
14 = B: There! That's something you can hold in one hand. // h: Do that one, and come and tell me, and we'll look at the next.

# t_mother | 1 | Mother
% hermother > 1
0 = n: I've been thinking about Mother. // b: I do something just like her, and it gives me a turn. Do you ever catch yourself being your father?
0 > yes: 6
0 > no: 7
0 > *: 6
1 = h: She's small, and quick, and always right. // b: She was afraid I'd marry a man who didn't eat. What did you think, when you first met her?
1 & h: Me? I've been scared of her for twenty-four years. // b: It's the nice kind. So what did you think?
1 > /\b(scared|scary|afraid|terrified|nervous|frighten|frightened|intimidat\w*|tough|strict)\b/: 2
1 > good,/\b(nice|sweet|lovely|kind|liked|loved|great|wonderful|like you|pretty)\b/: 3
1 > *: 4
2 = B: Ha! Good. She'd be so pleased. // h: She practiced that look in the hall mirror. Did she give you the second helping test?
2 > yes: 5
2 > *: 8
3 = b: Did you? // h: She'd never let on, but she kept the good butter back for you. Did you notice?
3 > yes: 5
3 > *: 8
4 = n: That's about what everybody says. // h: She warms up. It takes her about as long as a cast iron pan. Do you think I'm like her?
4 > yes: 9
4 > no: 10
4 > *: 10
5 = B: And you ate it! // h: That's when she started calling you "that nice boy" instead of "him."
6 = h: Which bit? The voice, or the way of standing? // b: With me it's the dishcloth. I flick it.
6 > *: 11
7 = h: You wait. // b: One day you'll sneeze, and it'll be him.
8 = h: She puts a second helping down without asking, and watches. // b: Everybody who ever left some is still spoken of.
9 = p: Hey! // h: ...Well, I've got the chin. // b: If I turn out like her altogether, you'll be well fed and never win an argument.
10 = b: Not even the chin? // h: I'd like the pie hand, please, and I'll leave the temper in the drawer.
11 = h: I like that. // b: It's nice, isn't it? Like they lent us something and we never gave it back.

# t_sisters | 1 | my sisters
% hersisters > 1
1 = h: There's a whole noisy lot of them, and I'm the littlest. // b: The littlest gets the wishbone, and nothing else. Were you the one who got away with things, or the one who got caught?
1 & b: Me? Caught. Every time. // h: I go pink. It's like a doorbell. And you?
1 > /\b(away|never caught|got away)\b/: 2
1 > /\b(caught|trouble|blamed)\b/: 3
1 > /\b(only|no (brothers|sisters|siblings))\b/: 4
1 > *: 5
2 = w: I knew it. It's those innocent eyes. // h: What's the worst thing you never got caught for?
2 > no: 6
2 > *: 7 | ^He never got caught for this: {q}
3 = b: Oh, me too! // h: We'd have been terrible partners in crime. What did they catch you at?
3 > no: 6
3 > *: 7 | ^He once got caught at this: {q}
4 = s: All that quiet! // n: I can't imagine it. Was it lonely, or was it lovely?
4 > /\blone\w*\b/,bad: 8
4 > *: 9
5 = h: Mm. // b: One of mine once told Mother the cat ate a whole cake. We hadn't got a cat.
6 = h: I'll get it out of you. // b: I've got pie, and I've got all winter.
7 = B: You didn't! // h: Oh, my sisters would have voted you in on the spot.
7 = s: And you look so respectable in a tie! // h: I'll take it to my grave. Or to Mrs. Kowalski. One of them.
8 = b: Well, you've got a whole crowd of us now. // h: Wait till they all telephone at once. You'll pray for lonely.
9 = b: I'd have liked an hour of that. // h: One hour. Then I'd have gone looking for somebody to argue with.

# t_daddy | 1 | Daddy
% herfather > 1
1 = h: He doesn't say much, and he means all of it. // n: He cried at the wedding, you know. He said it was the flowers. Did you see?
1 > yes: 2
1 > no: 3
1 > *: 2
2 = b: He'd never forgive us for knowing. // n: He told Mother he wasn't losing me, he was only lending me. // h: You're overdue.
3 = b: He turned round to look at a wall. // h: He's a great one for looking at walls. What sort of things make you cry? You can tell me.
3 & b: Me? Weddings, brass bands, and onions. // h: Dogs, if they're old. And you?
3 > no: 4
3 > *: 5 | ^What makes him cry: {q}
4 = h: Never? // b: Then I'll do it for the both of us. I've got plenty.
5 = b: Thank you. // n: I don't think less of you. I think a good deal more.

# t_met | 2 | the night we met
% howmet > 1
0 = h: I was thinking about the social. // b: Did you know, I nearly didn't go?
0 > yes: 2
0 > *: 2
1 = B: At the social! You spilled punch on my good dress, and went red clear to your collar. // w: Now tell me the truth. Did you do it on purpose?
1 > yes: 3
1 > no: 4
1 > *: 4
2 = n: I had a run in my stocking, and I sat on the bed and said, "I'm not going." // h: And my sister said, "Suit yourself, there's cake." // b: So I owe you to cake. What made you go?
2 > *: 5 | ^Why he went to the social the night we met: {q}
3 = s: You rascal! // B: That was my good dress! // b: ...It was worth the dress.
4 = h: That's what makes it so sweet. // b: You looked at that cup like it had betrayed you. What did you think of me? That first minute?
4 & b: Me? I thought, he's got kind eyes and terrible aim. // h: Your turn.
4 > *: 6 | ^What he thought when he first saw me: {q}
5 = h: Well, whatever it was, I'd like to send it a thank-you card. // b: Think of it. You could have stayed home, and I'd have married Bobby Fuller and died of boredom.
6 = b: Oh. // d: You never told me that before. // b: I'm going to keep that one.
6 = b: And there I was, thinking you were only looking at the stain.

# t_letters | 2 | our letters
% myletters > 1
0 = b: Can I tell you something about the letters? // n: When you were in Korea. I had a system.
0 > no: 5
0 > *: 1
1 = h: I read each one three times. Once fast, to see you were alive. // b: Once slow, for the words. And once out loud, very quiet, to hear how you'd say it. Did you save mine till night, or read them right away?
1 > /\b(right away|away|immediately|at once|fast|first|soon)\b/: 2
1 > /\b(night|saved?|waited|later|kept)\b/: 3
1 > *: 4
2 = h: I'd have been cross if you hadn't. // b: I pictured you tearing the envelope with your teeth, like in the pictures.
3 = b: Oh, that's much better than I pictured. // n: All day in your pocket. I think I'd have sat up straighter, writing, if I'd known.
4 = n: I used to wonder where you were when you opened them. // d: I never asked, because I thought it might be somewhere awful.
4 > /\b(awful|it was|bad|cold|mud|muddy)\b/: 6
4 > *: 7
5 = b: All right. // h: I'll keep it for a rainy night, and an extra blanket.
6 = n: I thought so. // b: Then I'm glad they were there. Even the silly ones about the hens.
7 = b: Well. You're somewhere warm now. // h: And I can just turn my head and tell you about the hens.

# t_lake | 2 | the lake
% honeymoon > 1
0 = h: Do you know what I miss? The lake. // b: Do you ever think about that little cabin?
0 > yes: 1
0 > no: 5
0 > *: 1
1 = h: You caught one fish, and named it, and let it go. // b: I've been trying to remember what you called him. Do you?
1 > no: 2
1 > yes: 6
1 > *: 3 | ^The fish he caught on our honeymoon was called: {q}
2 = h: Neither do I! That poor fish. // b: He'll be telling his friends about us, and we can't even send a card. // n: If we went back, what's the first thing you'd want to do?
2 > *: 4
3 = B: That was it! // h: I knew it was something dignified. If we went back, what's the first thing you'd do?
3 > *: 4
4 = b: I'd sit on the end of that dock with my feet in, and not be shy this time. // h: Well. Less shy.
5 = p: You don't? // h: It's all right. I think about it enough for two. I've worn it soft.
6 = h: Well, go on! What was it?
6 > *: 3 | ^The fish he caught on our honeymoon was called: {q}

# t_house | 1 | what we'd do to the house
~ let's talk about the house; what would you change about the house; what do you want to do with the house; let's dream about the house; what should we do to the house; let's make plans for the house
% redecorate > 1
% movefurn > 1
0 = h: Let's pretend we've got a hundred dollars, just for the house. // n: Which room gets it?
0 > /\b(bed ?room)\b/: 2
0 > /\bkitchen\b/: 3
0 > /\b(living|sitting|front) ?room\b/: 4
0 > /\b(yard|garden|porch|outside|outdoors)\b/: 5
0 > *: 6
1 = B: Oh, yes, let's! // n: Only pretend, for now. Which room would you start with?
1 & h: The kitchen. I've drawn it on the back of a flour bag. // b: But I asked you.
1 > /\b(bed ?room)\b/: 2
1 > /\bkitchen\b/: 3
1 > /\b(living|sitting|front) ?room\b/: 4
1 > /\b(yard|garden|porch|outside|outdoors)\b/: 5
1 > *: 6
2 = b: The bedroom? // h: I'd keep the blue. It's like waking up inside a nice day. What would you put in it?
2 > /\bbed\b/: 7
2 > *: 8 | ^For the bedroom, he'd like: {q}
3 = B: My kitchen! // h: I'd have a shelf just for jars, and somewhere for you to sit where I won't trip on you. What color?
3 & h: Yellow! Or no, keep it white, and I'll be the yellow. // n: What would you say?
3 > *: 9 | ^He'd do the kitchen in: {q}
4 = h: Oh, somewhere to put my feet and your newspaper. // n: Would you want it smart, for company, or comfy, for us?
4 > /\b(comfy|comfortable|us|cozy|second)\b/: 10
4 > /\b(smart|company|fancy|nice|first)\b/: 11
4 > *: 10
5 = B: Yes! Beans up the fence, and roses by the step. // n: Flowers or vegetables, if you could only have one?
5 > /\b(flowers?|roses)\b/: 12
5 > /\b(veg\w*|tomato\w*|beans|food)\b/: 13
5 > *: 12
6 = h: I hadn't thought of that one! // n: And what's the very first thing you'd change?
6 > *: 8 | ^What he'd change in the house first: {q}
7 = b: A bigger one? // h: I'd never find you. I'd have to send out a search party.
8 = h: I can see it. // b: I've put it on the list. The list is on the icebox, and it's called "Someday."
8 = B: You've got a good eye! // h: I'll save the trading stamps. We'll have it by 1970.
9 = h: I like that! // b: I'd be afraid to cook in it. I'd just stand there and be proud.
10 = b: That's just what I'd say. // h: Company can sit on the hard chair. That's how you get your evenings back.
11 = h: Well, look at you! // b: I'd have to dust it with my good gloves on. But I'd like that, twice a year.
12 = h: I knew there was a romantic under that hat. // b: I'd put some by your side of the bed, and not say why.
13 = h: A practical man! // b: I'd name the tomatoes, and then you'd have to eat them without me.

# t_free | 1 | what we'd do with a year off
~ what would you do with a year off; if we could go anywhere; let's daydream; let's dream a little; where would you go if you could go anywhere; let's plan a big trip
0 = b: Let's play a game. // h: Somebody gives us a whole year, and all our train fares. Where do we go first?
1 = h: Ooh, I'm good at this. // n: Say we've got a whole year, and all our fares paid. Where first?
0 > no: 2
0 > *: 3 | ^If they had a year to travel, he'd go first to: {q}
1 > no: 2
1 > *: 3 | ^If they had a year to travel, he'd go first to: {q}
2 = h: Home? // b: You could go anywhere, and you'd stay here? That's either very sad or the sweetest thing I ever heard.
3 = B: Oh, yes! // n: And would you want to see everything, or find one little place and stay put?
3 & b: I'd want one little place. // h: With a balcony, and a lady downstairs who disapproves of us. And you?
3 > /\b(everything|all|see|travel|both)\b/: 4
3 > /\b(one|little|place|stay|put|small)\b/: 5
3 > *: 5
4 = h: Then you carry the map, and I'll carry the sandwiches. // b: We'd be back in a week, wanting our own pillows. What would you miss most, from here?
4 > *: 6
5 = b: I knew I married the right one. // n: What would you miss most, from here?
5 > *: 6
6 & h: My stove. It took me weeks to understand it. // b: And you? What would you miss?
6 = b: Me too. // h: Well, we'd better have a trial run. Shut your eyes. There. We're off.
6 = h: That's how you know it's a home. // b: It pulls at your sleeve.

# t_rather | 1 | our silly game
~ let's play would you rather; let's play a silly game; let's be silly; ask me silly questions; ask me something silly
0 = h: Quick! Don't think! Would you rather be able to fly, or talk to animals?
1 = B: All right! No thinking allowed. // h: Would you rather fly, or talk to animals?
0 > /\b(fly|flying|wings)\b/: 2
0 > /\b(talk|animals?|speak)\b/: 3
0 > *: 4
1 > /\b(fly|flying|wings)\b/: 2
1 > /\b(talk|animals?|speak)\b/: 3
1 > *: 4
2 = h: You'd be home from the office in two minutes! // b: With bugs in your teeth. Next! Would you rather always sing instead of talking, or always dance instead of walking?
2 & a: Not fly. I get dizzy on the step stool. // h: So? Sing or dance?
2 > /\bsing\w*\b/: 5
2 > /\bdanc\w*\b/: 6
2 > *: 7
3 = B: Me too! I'd ask the cat what his trouble is. // n: Next! Would you rather always sing instead of talking, or always dance instead of walking?
3 > /\bsing\w*\b/: 5
3 > /\bdanc\w*\b/: 6
3 > *: 7
4 = p: That's not an answer, that's a politician. // h: Next! Would you rather always sing, or always dance?
4 > /\bsing\w*\b/: 5
4 > /\bdanc\w*\b/: 6
4 > *: 7
5 = B: Selling insurance in song! // h: "Oh, your roof may fall..." // w: Last one. Would you rather have me for a wife, or a million dollars?
5 > /\b(you|wife|june)\b/: 8
5 > /\b(million|dollars|money|cash)\b/: 9
5 > *: 10
6 = B: Down the church aisle! Into the bank! // h: Mr. Henderson would faint. // w: Last one. Me for a wife, or a million dollars?
6 > /\b(you|wife|june)\b/: 8
6 > /\b(million|dollars|money|cash)\b/: 9
6 > *: 10
7 = h: You're no fun, and I like you anyway. // w: Last one, and be careful. Me, or a million dollars?
7 > /\b(you|wife|june)\b/: 8
7 > /\b(million|dollars|money|cash)\b/: 9
7 > *: 10
8 = b: Right answer. // h: I was going to say I'd have understood. I wouldn't have.
9 = p: Hmph! // h: Well, I hope it can cook. // b: ...You're smiling. You're teasing me.
10 = h: You're stalling, mister. // b: I'll take that as "you, June, of course." Thank you.

# t_supperplan | 1 | our perfect supper
~ let's plan a dinner party; let's plan a menu; what would be the perfect supper; let's talk about food; if you could eat anything
0 = h: I'm planning the perfect supper. In my head, so it can't burn. // n: What do we start with?
1 = B: My favorite subject! // h: We'll build it from the top. What do we start with?
0 > no: 2
0 > *: 3
1 > no: 2
1 > *: 3
2 = h: Straight to the point! // n: What's the main thing, then?
2 > *: 4
3 = h: Oh, very elegant. // n: Now the main thing. And don't say meatloaf just to be kind.
3 > /\bmeat ?loaf\b/: 5
3 > *: 4 | ^For the perfect supper he'd have: {q}
4 = h: With gravy? I hear gravy. // n: And who's at the table? You can have anybody, alive or not.
4 & b: I'd have Clark Gable, and I'd drop everything I carried. // h: Who would you have?
4 > /\b(just|only) (you|us|me and you|the two)\b|^(you|us)\b|\bnobody\b|\bno one\b/: 6
4 > *: 7 | ^He'd invite to the perfect supper: {q}
5 = b: You said it anyway. // h: I'm going to frame that. And who's at the table? Anybody at all.
5 > /\b(just|only) (you|us|me and you|the two)\b|^(you|us)\b|\bnobody\b|\bno one\b/: 6
5 > *: 7
6 = b: Just us? // h: Then I'll use the good plates and the short candles, so I can see you. What's for dessert?
6 > /\byou\b/: 9
6 > *: 8
7 = s: At my table? // a: I'd have to wash the curtains! // h: And for dessert?
7 > /\byou\b/: 9
7 > *: 8
8 = B: Perfect. // b: I'm full, and we haven't had a bite. That's the cheapest supper I ever made.
9 = b: ...You're terrible. // d: I walked right into that one.

# t_future | 2 | when we're old
% growold > 1
0 = b: Do you ever think about us being old? // h: I do. I think I'll be marvelous at it.
0 > no: 2
0 > *: 1
1 = h: I want two rocking chairs, close enough to bump. // n: What will you be like, do you think? Grumpy, or sweet?
1 > /\b(grumpy|grump|cranky|grouch\w*|mean)\b/: 3
1 > /\b(sweet|nice|kind)\b/: 4
1 > *: 5
2 = h: Well, don't. You're far too good-looking to waste it. // b: I'll do the planning. I've got us down for a porch.
3 = h: You'll shake your cane at the milkman. // b: And I'll follow behind and give him a cookie, to make up for it. What will I be like?
3 > *: 6
4 = b: You'll be the one all the ladies fuss over. // p: I'll have to keep my eye on you. What will I be like?
4 > *: 6
5 = h: You'll be just the same, with more eyebrows. // n: And me? What'll I be like?
5 > *: 6 | ^How he pictures me when I'm old: {q}
6 = b: I hope so. // h: As long as you still look up when I come in. That's all I really want out of it.
6 = h: Ha! You'll have to put up with me to find out. // b: I'd like that. The finding out.

# t_town | 1 | the city and back home
% homesick > 1
0 = n: It's funny. I still listen for the noon whistle. // b: Do you miss home, ever? The town, I mean.
1 = b: A little. Mostly at supper, and Sundays. // n: Do you miss it? The town?
0 > yes: 2
0 > no: 3
0 > *: 2
1 > yes: 2
1 > no: 3
1 > *: 2
2 = n: What do you miss?
2 & h: Knowing everybody's dog by name. // b: What do you miss?
2 > /\b(peabody|soda|fountain|ice cream)\b/: 4
2 > /\b(quiet|trees|river|stars|fields|sky)\b/: 5
2 > *: 6 | ^What he misses about our home town: {q}
3 = h: You've gone all city on me! // n: What's the best thing about here, then?
3 > /\b(you|us|our house|home)\b/: 7
3 > *: 8
4 = B: Oh, Mr. Peabody's! // h: He gave me extra whipped cream if I looked sad. I got very good at looking sad.
5 = b: Me too. // n: Here the sky's got a lid on it. But I found one good star, over the Millers' chimney. I'll share it.
6 = b: I'd forgotten that. // h: When we go back, that's the first thing we'll do. Before Mother even gets our coats off.
7 = b: That's not the city. That's just me. // h: ...That's the right answer, though.
8 = h: I'll give you that. // b: I like that nobody here knows I once fell in the baptism font. Well. You do, now.

# t_dance | 1 | dancing
~ teach me to dance; let me teach you to dance; what kind of dancing do you like; let's talk about dancing; are you a good dancer
0 = h: I read how to do the mambo, in a magazine. It had little black footprints. // n: Do you like dancing, really? Or do you only do it for me?
1 = h: I count under my breath. // n: Tell the truth, though. Do you like it, or do you only do it for me?
0 > /\b(for you|only for|just for)\b/: 2
0 > yes: 3
0 > no: 2
0 > *: 3
1 > /\b(for you|only for|just for)\b/: 2
1 > yes: 3
1 > no: 2
1 > *: 3
2 = b: I knew it! And you've never once complained. // h: What do you think about, while you're doing it?
2 > /\b(you|feet|foot|toes|stepping|counting|count)\b/: 4
2 > *: 5
3 = B: I'm so glad. // n: Slow ones or fast ones?
3 & b: Slow. // d: You can hide your face in somebody's collar. // h: And you?
3 > /\bslow\w*\b/: 6
3 > /\bfast\w*\b/: 7
3 > *: 6
4 = h: Me too! We're both down there counting. // b: No wonder we bump heads.
5 = h: Ha! // b: Well, I think it's the nicest thing anybody does for me, with a face like that on it.
6 = b: I hoped so. // d: You breathe right by my ear. I lose count, and I don't even mind.
7 = B: You'll shake my hairpins loose! // h: The last fast one, I found one in my shoe.

# t_serial | 1 | who stole the necklace
~ make up a story with me; let's make up a story; let's write a story; let's tell a story together
0 = h: Help me with something. I'm making up a mystery, and I'm stuck. // n: A lady's necklace is gone. Was it the butler, the niece, or the dentist?
1 = B: Oh, let's! // n: A rich lady wakes up, and her necklace is gone. Who took it? The butler, the niece, or the dentist?
0 > /\bbutler\b/: 2
0 > /\bniece\b/: 3
0 > /\bdentist\b/: 4
0 > *: 5
1 > /\bbutler\b/: 2
1 > /\bniece\b/: 3
1 > /\bdentist\b/: 4
1 > *: 5
2 = n: The butler. Everybody always says the butler. // h: But why? Did he need the money, or did he do it for love?
2 > /\b(love|romance|heart)\b/: 6
2 > *: 7
3 = s: The niece! With those big innocent eyes! // h: And where did she hide it? In the piano, or in the pudding?
3 > /\b(pudding|cake|food)\b/: 8
3 > *: 9
4 = B: The dentist! // n: Nobody ever suspects a dentist. Did he hide it somewhere clever?
4 > /\b(tooth|teeth|mouth|filling)\b/: 10
4 > *: 9
5 = s: Them! I never even thought of that. // h: And where did they hide it? In the piano, or in the pudding?
5 > /\b(pudding|cake|food)\b/: 8
5 > *: 9
6 = b: For the cook! // h: He couldn't tell her, so he stole a necklace instead. Men will do anything but say it. Do they catch him, or do they run away together?
6 > /\b(run|away|together|escape|free)\b/: 11
6 > *: 12
7 = n: Poor man. She paid him in advice. // h: Do they catch him, or does he get away with it?
7 > /\b(away|free|escape|no)\b/: 11
7 > *: 12
8 = B: And her uncle breaks a tooth on it! // h: Case closed. I'd listen to that every week.
9 = n: And nobody finds it, till one night somebody hears a little clink... // a: Oh, I've scared myself. // h: You're good at this!
10 = s: In somebody's tooth! // B: And every time they smile, it flashes! Oh, that's the best one I ever heard!
11 = b: Good. I like it when they get away. // h: They open a little hat shop by the sea. The end.
12 = h: The inspector has him by the collar. // b: And the cook waits for him. Ten years. With a pie. The end.

# t_brave | 1 | being brave
% herfears > 1
0 = b: Can I ask you something serious? // n: What's the bravest thing you ever did?
0 & b: Me? I telephoned the butcher and complained. // h: My knees shook for an hour. What's yours?
0 > no: 2
0 > /\b(korea|war|army)\b/: 3
0 > /\b(you|marry\w*|married|propos\w*|ask\w* you)\b/: 4
0 > *: 5 | ^The bravest thing he ever did: {q}
1 = a: Thunder, spiders, and the telephone when it rings late. // n: What about you? What gives you the shivers?
1 > no: 6
1 > *: 7 | ^What scares him: {q}
2 = n: You don't think so? // b: I can name three, and I've only been married to you a little while. But you'd go red.
3 = n: I thought you might say that. // b: You don't have to tell me any of it. I just like you to know that I know.
4 = s: Me? I'm the bravest thing you ever did? // b: ...Were you very scared?
4 > yes: 8
4 > *: 9
5 = B: Weren't you afraid? // h: I'd have fainted, and then I'd have fainted again on the way home.
6 = h: Nothing at all? // w: I'll remember that, next time there's something in the bathtub with legs.
7 = b: Oh, I'd never have guessed. // h: All right. You do my spiders, and I'll do that one for you.
8 = b: So was I. // h: Think of it. Two scared people in good shoes.
9 = b: Well, you hid it nicely. // h: Your ears gave you away, though. They always do.

# t_young | 1 | when you were small
~ do you want to know what i was like as a kid; ask me about my childhood; what were you like as a little girl; what were you like as a child; tell me about when you were little
0 = h: I'd like to have known you when you were ten. // n: What were you like?
1 = h: Skinned knees, and always up a tree I couldn't get down from. // n: What were you like at ten?
0 & h: Skinned knees, and up a tree. // b: You first, though.
0 > /\b(shy|quiet|bookish|scared|timid|lonely)\b/: 2
0 > /\b(wild|trouble|loud|bad|naughty|terror|mischie\w*|brat|handful)\b/: 3
0 > *: 4 | ^What he was like at ten: {q}
1 > /\b(shy|quiet|bookish|scared|timid|lonely)\b/: 2
1 > /\b(wild|trouble|loud|bad|naughty|terror|mischie\w*|brat|handful)\b/: 3
1 > *: 4 | ^What he was like at ten: {q}
2 = b: Oh, I'd have sat next to you. // h: I'd have talked the whole time, and you'd have been too polite to move. What did you like to do best?
2 > *: 5 | ^What he liked best when he was small: {q}
3 = B: I knew it! It's still in there. I see it when there's pie. // h: What's the worst scrape you got into?
3 > no: 6
3 > *: 5 | ^A scrape he got into when he was small: {q}
4 = h: I can see him. He's got a cowlick. // n: And what did you like best in the world?
4 > *: 5 | ^What he liked best when he was small: {q}
5 = b: I like that boy. // h: Tell him he does all right. He gets the girl.
5 = B: Ha! // b: I wish I had a picture of that. I'd put it on the mantel, if we had a mantel.
6 = w: I'll write to your mother, then. // h: Mothers keep records.

# t_job | 1 | having a job again
% wantjob > 1
% lumberyard > 1
0 = n: I found myself typing on the tabletop. With my fingers, I mean. // b: Would you think it was silly, if I wanted a little job someday?
1 = h: Sixty-two words a minute, and never one coffee ring on an invoice. // b: Would you mind, if I wanted to do a little typing again someday?
0 > /\b(not at all|wouldn't mind|don't mind|not silly|do it|go for it|great|proud|should)\b/: 2
0 > no: 2
0 > yes: 3
0 > *: 4
1 > /\b(not at all|wouldn't mind|don't mind|do it|go for it|great|proud|should)\b/: 2
1 > no: 2
1 > yes: 3
1 > *: 4
2 = B: Really? // b: I thought you'd say, "What about supper?" What do you think I'd be good at?
2 > /\btyp\w*\b/: 5
2 > *: 6 | ^A job he thinks I'd be good at: {q}
3 = d: Oh. // n: Is it the supper, or is it me being gone?
3 > *: 7
4 = n: I don't mean now. // b: I just like knowing the door isn't locked.
5 = h: I'm awfully fast! // b: And I only cry on the carbons a little.
6 = b: You think so? // h: I'm going to stand up straighter for the rest of the day.
7 = b: Well. It was only a thought. // h: You'd miss me by ten in the morning. I'd miss me, too.

# t_stars | 1 | wishes
~ let's make a wish; if you had three wishes; let's talk about wishes; what would you wish for
0 = b: If you found a lamp, and a genie came out, what's your first wish?
1 = b: Three wishes? // h: I'd be careful. It always goes wrong with sausages. What's yours? Just the first one.
0 & b: Mine's this. Only longer. // h: Now yours.
0 > /\b(money|rich|million|dollars|gold)\b/: 2
0 > /\b(you|us|this|nothing|already)\b/: 3
0 > *: 4 | ^His first wish would be: {q}
1 > /\b(money|rich|million|dollars|gold)\b/: 2
1 > /\b(you|us|this|nothing|already)\b/: 3
1 > *: 4 | ^His first wish would be: {q}
2 = h: Sensible! // n: And what's the first thing you'd buy?
2 > /\b(you|june)\b/: 5
2 > *: 6
3 = b: You'd waste a wish on that? // d: You've got it already, silly. // b: Say it again, though.
4 = b: That's a good one. // h: I won't tell anybody. It only works if one person knows, and I'm the one.
5 = b: For me? // h: I'd have been happy with the lamp. It'd look nice by the couch.
6 = h: I'd have guessed that. // b: And then I'd say, "Where are we going to put it?" and you'd make that face.

# t_love | 2 | how you knew
~ when did you know you loved me; when did you know; how did you know i was the one; do you know when i fell in love with you; ask me when i fell in love with you
0 = b: When did you know? // d: About me, I mean. That it was me.
1 = b: You were walking me home, and it rained, and you put your hat on me instead of you. // h: Your hair went flat. I thought, well, that's that. When did you know?
0 & b: Me? You gave me your cherry at the soda fountain. // h: I'm not a complicated girl. Your turn.
0 > /\b(first|right away|moment|saw|social|punch|instantly)\b/: 2
0 > /\b(korea|letters?|war|away)\b/: 3
0 > /\b(don't know|not sure|always|dunno)\b/: 4
0 > *: 5 | ^When he knew he loved me: {q}
1 > /\b(first|right away|moment|saw|social|punch|instantly)\b/: 2
1 > /\b(korea|letters?|war|away)\b/: 3
1 > /\b(don't know|not sure|always|dunno)\b/: 4
1 > *: 5 | ^When he knew he loved me: {q}
2 = b: That early? // h: You might have said! I wasted a whole week being mysterious.
3 = n: From all that way away. // b: I used to put my hand flat on the paper, where yours had been. Maybe you felt it.
4 = b: I like that. // h: Like you looked down, and there it was, and it had been there a while.
5 = b: Oh. // d: Give me a minute. // b: ...Nobody ever told me a nicer thing, and I was listening for it.

# t_good | 1 | your good news
% hishappy > 1
% promotion > 2
1 = B: Look at that face! // h: Did something happen, or is it just one of those lucky days?
1 > /\b(just|lucky|no reason|nothing)\b/,no: 3
1 > yes,go: 4
1 > *: 5 | ^Something good that happened to him: {q}
2 = B: You did it! // s: Say it again, slowly! // h: What did they say, exactly? I want the words.
2 > *: 5 | ^His good news at work: {q}
3 = h: Those are the best! You didn't even have to do anything. // b: Stand close. I want some to rub off.
4 = h: Well, tell me, before I burst!
4 > no: 6
4 > *: 5 | ^Something good that happened to him: {q}
5 = B: Oh, {pet}! // h: Who else have you told? Or am I the first?
5 > /\b(you|first|nobody|no one|just you|only you)\b/,yes: 7
5 > *: 8
6 = p: You can't do that to a person! // h: I'll guess. I'll be at it all night.
7 = b: I'm the first? // B: That's nearly better than the news!
8 = h: Then I'm late, and I'll have to be twice as loud. // B: Hooray!

# t_any | 0 | things
~ talk to me; tell me something; let's talk; i just want to talk; let's have a conversation; i want to talk to you; let's chat; keep talking; what do you want to talk about
! ^(come (on )?and )?(just )?talk (to|with) me\b|^let'?s (just )?(talk|chat)( a (while|bit))?$|^i (just )?(want|wanted|feel like) (to talk|talking)( (to|with) you)?$
1 = {talk_any}

# t_news | 0 | the news
~ any news; what's the news on the street; have you heard anything lately; did anything interesting happen; got any stories; what's going on with you lately; tell me what's been going on; what's been happening around here; how's mrs kowalski doing; any news from home
! ^(so )?(any|got any|have you got any|what'?s the) (news|gossip|stories)( (for me|today|lately|from home|on the street))?$|\bwhat'?s been (going on|happening)\b
% herday > 1
% whatsnew > 1
% neighbors > 1
1 = {life_news}

# l_kow1 | 1 | Mrs. Kowalski's cake pan
$ kow 1 | n: Mrs. Kowalski isn't speaking to me. It's about her cake pan. She says I gave it back with a dent.
1 = a: Mrs. Kowalski isn't speaking to me. // n: She says I gave her cake pan back with a dent in it. It had the dent when I got it! // a: Should I say I'm sorry anyway?
1 > /\b(sorry|apologi\w*|say it|be nice|peace)\b/,yes: 2 | +saidsorry
1 > /\b(tell her|truth|stand|didn't do|not your fault|don't)\b/,no: 3 | +stoodup
1 > *: 4
2 = n: Mother would say so, too. // b: I'll do it. I'll practice on the icebox first. // h: "Mrs. Kowalski, I am sorry about your pan." How was that?
2 > *: 5
3 = s: Just tell her straight out? // b: I've never told anybody anything straight out. // h: I'll have to put on lipstick for it.
4 = n: Hmm. // b: It's a very small dent. You could hide a pea in it.
5 = b: You're a kind man. // h: The icebox didn't clap at all.

# l_kow2 | 1 | the cake pan
$ kow 2 | h: I had it out with Mrs. Kowalski about the pan. It turns out her cat knocked it off the shelf.
1[saidsorry] = h: I said I was sorry to Mrs. Kowalski! // s: And she went quiet, and then she said the cat might have knocked it off the shelf. // p: Might have!
1[stoodup] = B: I did it! I told Mrs. Kowalski it wasn't me. Over the fence, in my lipstick. // h: She looked at the pan. She looked at the cat. // n: The cat looked away.
1 = h: Mrs. Kowalski came to the fence about the pan. // s: It was the cat! He knocked it off the shelf, and she only just remembered the crash. Should I let her off?
1 > yes: 2
1 > no: 3
1 > *: 2
2 = b: I think so, too. // h: Besides, she looked so sorry. And she's got the good nutmeg.
3 = w: Just for a day or so? // h: I'll be very polite at her. That'll teach her.

# l_kow3 | 1 | what Mrs. Kowalski brought
$ kow 3 | h: Mrs. Kowalski and I have made it up. She told me about her husband, and how he used to whistle for her at the gate.
1 = h: Mrs. Kowalski brought over a poppy seed roll, to make up. // b: And then she sat and told me about Mr. Kowalski. He used to whistle for her at the gate. // d: I never knew that.
1 > *: 2
2 = b: She still listens for it. She laughed when she said it, but she does. // n: Would you whistle for me? Not now. Just sometimes?
2 > yes: 3
2 > no: 4
2 > *: 3
3 = b: Thank you. // h: Any tune. I'll know it's you, because it'll be flat.
4 = h: You can't whistle? // b: Then rattle the gate. I'm not particular.

# l_let1 | 1 | the mystery letter
$ let 1 | h: Mr. Tuttle's got a letter in his bag with no name on it. Just "To the lady with the yellow curtains." Three houses on our street have got yellow curtains!
1 = h: Mr. Tuttle's got a mystery! // n: It's a letter, and all it says on it is "To the lady with the yellow curtains." // s: There are three houses with yellow curtains! What would you do, if you were Mr. Tuttle?
1 > /\b(open|read)\b/: 2
1 > /\b(ask|knock|all three|each|every)\b/: 3
1 > /\b(return|back|sender|throw|post office)\b/: 4
1 > *: 5
2 = s: Open it! That's against the law! // w: I said the very same thing, though.
3 = h: That's what I told him. // b: But he's shy, and one of them's got a goose.
4 = p: And never know? // b: I'd lie awake till I was sixty.
5 = h: I'll tell him. // b: He keeps it in his top pocket. That's where he puts the important ones.

# l_let2 | 1 | the yellow curtains
$ let 2 | n: Two of the yellow-curtain ladies say the letter isn't theirs. That only leaves Miss Alder, at number nineteen, who never gets any mail at all.
1 = n: About the letter. // h: Two of the yellow-curtain ladies say it isn't theirs. That leaves Miss Alder, at number nineteen. // b: Mr. Tuttle says she never gets any mail. Not even seed catalogs. Do you think it's a love letter?
1 > yes: 2
1 > no: 3
1 > *: 2
2 = B: So do I! // b: He says the envelope smells of shaving soap. I didn't ask how close he had to get.
3 = n: What, then? A bill? // h: Nobody ever sent a bill to a pair of curtains.

# l_let3 | 1 | Miss Alder's letter
$ let 3 | B: The letter was for Miss Alder! It was from the man who tunes the pianos. He's been walking past her window for a year.
1 = B: It was hers! The letter! // h: It's from the man who tunes the pianos. He's been walking past her curtains for a whole year, and he never knew her name. // b: Should she write back?
1 > yes: 2
1 > no: 3
1 > *: 2
2 = h: I think so, too! // b: Mr. Tuttle's offered to carry it himself, and he won't even charge the stamp.
3 = n: You think it's too forward? // b: You spilled punch on a stranger, mister. That was forward.

# l_let4 | 1 | Miss Alder and the piano man
$ let 4 | B: Miss Alder and the piano tuner are walking out together. She hasn't even got a piano!
1 = B: They're walking out together! Miss Alder and the piano man! // h: Mrs. Kowalski saw them, arm in arm, slow as anything. // b: And do you know the best part? She hasn't even got a piano.
1 > *: 2
2 = b: It makes me want to be nice to everybody. // h: Aren't you glad we did it the quick way, though? With the punch?
2 > *: 3
3 = b: Me too.

# l_jin1 | 1 | the jingle contest
$ jin 1 | h: There's a jingle contest on the back of the soap flakes. First prize is a trip to New York. I'm trying to write one.
1 = h: There's a contest on the back of the soap flakes! // n: You write a jingle, and first prize is a trip to New York City. // b: Do you think I could? Me?
1 > yes: 2
1 > no: 3
1 > *: 2
2 = B: All right, then, I will! // n: Do you think it ought to be funny, or sweet?
2 > /\b(funny|silly|laugh)\b/: 4 | +funny
2 > /\b(sweet|nice|pretty|romantic)\b/: 5 | +sweet
2 > *: 4 | +funny
3 = p: Well! // h: Now I'll have to do it just to show you. That's how my sisters got me to jump off the shed.
4 = h: Funny! // b: What rhymes with "suds"? Besides "duds." And "crud." I can't say "crud" to a soap company.
5 = b: Sweet. // h: Something about a clean pillowcase, and somebody nice on it.

# l_jin2 | 1 | my jingle
$ jin 2 | h: I've finished my soap jingle and I'm going to mail it.
1[funny] = b: I've finished my jingle. Don't laugh. No, wait, do laugh. // h: "Tom got jam on his Sunday duds. I got it out with Whitely Suds!" // b: Well?
1[sweet] = b: I've finished my jingle. Sit still. // h: "Soft as a whisper, white as a dove. Wash it with Whitely, and wash it with love." // b: Well?
1 = b: I've finished my jingle. // h: "Don't you fret and don't you frown. Whitely Suds won't let you down." // b: Well?
1 > good,yes,/\b(love|great|perfect|cute|funny|win|winner|haha|ha|lovely|mail|send)\b/: 2
1 > bad,no: 3
1 > *: 2
2 = B: You mean it? // h: Then it's going in the mail before I lose my nerve. // b: I've already licked the stamp.
3 = p: Hmph. // h: Well, it's going anyway. I've already licked the stamp.

# l_jin3 | 1 | the soap company
$ jin 3 | b: The soap company wrote back. I didn't win the trip. I got an honorable mention, on real letterhead.
1 = b: The soap company wrote back. // d: I didn't win the trip. // h: But I got an honorable mention! On real letterhead! "Dear Mrs." and everything. Is that silly, being proud of that?
1 > no: 2
1 > yes: 3
1 > *: 2
2 = B: I'm going to press it in the encyclopedia. Under F. // b: For "famous."
3 = p: You're teasing. // h: I'm still proud. You'll have to talk to Miss Honorable Mention with more respect.

# l_sis1 | 1 | my sister Dot
$ sis 1 | n: My sister Dot wrote. She wants to cut off all her hair and go to work in Chicago, and she hasn't told Mother.
1 = s: I had a letter from my sister Dot! // n: She wants to cut off all her hair and go to work in Chicago. // a: And she hasn't told Mother. She wants to know what I think! What do I say?
1 > /\b(go|do it|should|good for her|yes|let her|chicago)\b/,yes: 2 | +dotgo
1 > /\b(tell (her |your )?mother|tell mother|honest|mother)\b/: 3 | +dottell
1 > /\b(stay|wait|don't|no|think)\b/,no: 4 | +dotwait
1 > *: 3 | +dottell
2 = h: That's what I want to say, too! // b: I did it, didn't I? I got on a train. Only I had you at the other end.
3 = n: You're right. She'd better. // a: I'd just like to be in another state when she does. // h: Oh! I am.
4 = n: That's sensible. // b: But I know Dot. You tell her to wait, and she's already got her hat on.

# l_sis2 | 1 | Dot and Mother
$ sis 2 | a: Dot told Mother about Chicago. Mother didn't say a word. She just started cooking.
1[dotgo] = a: I wrote to Dot and told her to go. And now she's told Mother! // n: Mother didn't say one word. She just started cooking. // a: Does that mean she's angry, or does it mean yes?
1 = a: Dot told Mother about Chicago. // n: Mother didn't say one word. She just started cooking. // a: What do you think it means? Angry, or yes?
1 > /\b(angry|mad|upset|cross)\b/: 2
1 > *: 3
2 = a: That's what I thought. // h: But then Dot said there were sandwiches in it. Nobody makes angry sandwiches.
3 = b: I hope so. // n: She did the same when I left. Three pies, and not a word. // h: It took me till the second pie to understand it.

# l_sis3 | 1 | Dot in Chicago
$ sis 3 | B: Dot's in Chicago! She works the switchboard at a hotel, and she's cut her hair, and Mother says it suits her.
1 = B: Dot did it! She's in Chicago! // h: She works the switchboard at a hotel. She says she's talked to a man who knows Frank Sinatra's barber. // b: And she cut her hair, and Mother says it suits her!
1 > *: 2
2 = b: I'm so proud I could squeak. // n: Would you like me with short hair?
2 > yes: 3
2 > no: 4
2 > *: 4
3 = s: You would? // b: I'll think about it. I'd have to find somewhere else to hide my hairpins.
4 = h: Good. // b: I'd only sit in the bathroom and hold the bits.

# l_cat1 | 1 | the missing cat
$ cat 1 | a: Mrs. Kowalski's cat has been gone two nights. She leaves a saucer out for him.
1 = a: The Kowalskis' cat is missing. // n: Two nights now. She calls him from the step, and it's the saddest thing. // a: Where would you look, if you were a cat?
1 > /\b(tree|roof|attic|up)\b/: 2
1 > /\b(food|fish|butcher|kitchen|eat|milk)\b/: 3
1 > /\b(garage|shed|cellar|basement|under|car|porch)\b/: 4
1 > *: 5
2 = n: Up high. I'll tell her to look up. // h: Everybody looks under things. Nobody ever looks up.
3 = h: That's just how he thinks. // b: That cat's never followed anything but his stomach.
4 = n: Somewhere dark and warm. // h: I'll tell her to try the sheds. All the way along.
5 = n: That's clever. I'll tell her. // b: I'll leave something out for him, too. Just in case he's forgotten which house.

# l_cat2 | 1 | where the cat was
$ cat 2 | B: They found the cat! He was in the Millers' laundry basket, and he'd put on weight.
1 = B: They found him! The cat! // h: He was at the Millers', in the laundry basket, fat as butter. They'd been calling him Gerald. // s: He's had a whole other family!
1 > *: 2
2 = h: Mrs. Kowalski doesn't know whether to kiss him or spank him. // n: What would you do, if you found out I was called Gerald down the street?
2 > *: 3
3 = B: Ha! // b: Don't worry. I only answer to June. And to "honey," and "where's my hat."

# l_cat3 | 1 | who keeps the cat
$ cat 3 | h: Mrs. Kowalski and the Millers are sharing the cat. He goes to the Millers' on Tuesdays.
1 = h: It's settled, about the cat. // n: The Millers have him Tuesdays, and Mrs. Kowalski has him the rest. She made them sign something. // b: He's the only one on the street with two suppers and a contract.
1 > *: 2
2 = h: I told her my husband could write him a policy. // b: What would you charge, to insure a cat?
2 > *: 3
3 = h: That much! // b: Well, he has got nine lives. I suppose it adds up.

# l_book1 | 1 | my library book
$ book 1 | h: I'm reading a murder mystery from the library. A man's been found dead in a locked greenhouse.
1 = h: I got a murder out of the library. // a: There's a man dead in a greenhouse, and it's locked from the inside! // n: Who do you think did it? The gardener, or the wife?
1 > /\bgardener\b/: 2 | +gard
1 > /\bwife\b/: 3 | +wife
1 > *: 4
2 = n: That's what I thought. He's got muddy boots. // h: But he's a gardener. If they were clean, I'd really worry.
3 = p: Why's it always the wife? // h: ...She has been awfully calm about it, though.
4 = s: Ooh. I hadn't looked at it that way. // h: I'll keep an eye out for that, and tell you.

# l_book2 | 1 | the greenhouse murder
$ book 2 | a: Now there's a second body in my library book, and it's the gardener.
1[gard] = a: You remember you thought it was the gardener? // s: He's dead! In chapter nine! Under the orchids! // h: So now who?
1[wife] = a: My murder's got worse. // s: Now the gardener's dead, too! Under the orchids! // w: And the wife's bought a new hat. Do you still think it's her?
1 = a: My library book's got worse. // s: Now the gardener's dead, too! Under the orchids! // n: Who does that leave?
1 > *: 2
2 = n: Hmm. // a: I only read it in the daytime. And I don't read it near the plants.

# l_book3 | 1 | who did it
$ book 3 | B: I finished the murder. It was the doctor all along! He had a key in his hollow cane.
1[wife] = B: I finished it! // h: It wasn't the wife! It was the doctor! He'd got a key in his hollow cane. // w: She only bought the hat because she liked it. You owe her an apology.
1 = B: I finished it! // s: It was the doctor! All along! He'd got a key in his hollow cane! // p: And I peeked at the last page, and I still didn't believe it. Did you guess?
1 > yes: 2
1 > no: 3
1 > *: 3
2 = w: You did not. // h: You're as bad as Daddy. He always knew it after.
3 = h: Me neither! // b: I'll never trust a man with a cane again. Or a greenhouse.

# l_corn1 | 1 | the corner house
$ corn 1 | n: A young couple moved into the corner house. She's called Betty, and she looks as lost as I did.
1 = h: Somebody's moved into the corner house! // n: A young couple. She was standing in the yard, holding a lamp, like she didn't know where to put it. // b: I know just how that feels. Should I go and say hello, or is it pushy?
1 > /\b(hello|go|say|do it|nice|not pushy|should)\b/,yes: 2 | +went
1 > no: 3
1 > *: 2 | +went
2 = b: You're right. I'll take something. // h: You can't be pushy with a pie in front of you. It's a rule.
3 = n: You think I should wait a bit? // b: I'll wave, then. A good big one. I'll work up to words.

# l_corn2 | 1 | Betty at the corner house
$ corn 2 | h: I've met Betty from the corner house. She put salt in the coffee, she was so nervous, and I drank it.
1 = B: I met her! The corner-house lady. She's called Betty. // h: She was so nervous she put salt in the coffee, and I drank it. All of it. // b: She found out after, and we laughed till we had to sit down on a box. Was that the right thing, drinking it?
1 > *: 2
2 = b: Mrs. Kowalski ate my first biscuits, and never said a word. // h: So I suppose I was just passing it along.

# l_corn3 | 1 | my friend Betty
$ corn 3 | b: Betty and I telephone each other now. I've got a friend here. A real one of my own.
1 = b: Can I tell you something silly? // h: Betty telephoned. Not for sugar, or anything. Just to talk. // b: I think I've got a friend here. One I made all by myself.
1 > *: 2
2 = b: I was so homesick when we came. I didn't want you to know how much. // h: I just thought you'd like to hear it's better.

# l_vio1 | 1 | my African violet
$ vio 1 | a: Mrs. Kowalski gave me a cutting off her violet, in a jelly jar, and I'm sure I'm going to kill it.
1 = a: Mrs. Kowalski's trusted me with a bit off her violet. It's in a jelly jar. // n: It's one leaf. She says it's older than I am, in a way. // a: I'm sure I'm going to kill it. What do plants like?
1 > /\b(water|rain)\b/: 2
1 > /\b(sun|light|window)\b/: 3
1 > /\b(talk|sing|music|love)\b/: 4
1 > *: 5
2 = a: But not too much! She said that twice, with her finger up. // h: I'm giving it sips. Like an invalid.
3 = h: That's what I thought. // b: I turn the jar a little every day, so it doesn't get a stiff neck.
4 = B: That's what I do! // b: I say good morning to it. I'd feel rude, not.
5 = h: I'll try that. // b: It's only a leaf. It can't tell me if I'm wrong.

# l_vio2 | 1 | the violet's name
$ vio 2 | B: My violet's got roots! Tiny white ones. I've called it something, because you ought to, if it's going to stay.
1 = B: It's got roots! The violet! Little white ones, like whiskers! // h: So it's staying. // n: It ought to have a name. What do you think?
1 > no: 2
1 > *: 3 | ^He named my violet cutting: {q}
2 = h: Then I'll call it Leaf. // b: It's not clever, but it's true.
3 = B: That's perfect! // b: It suits it. It perked right up when I said it.

# l_vio3 | 1 | the violet
$ vio 3 | h: My violet's got two brand new leaves, and Mrs. Kowalski says I've got the touch.
1 = B: Two new leaves! On my violet! // h: Mrs. Kowalski put on her glasses to look, and she said, "You've got the touch." // b: I've never had the touch of anything before. Well. Typing.
1 > *: 2
2 = b: I think it's just that I was afraid for it. // h: Things seem to do all right, if you're a bit afraid for them.
`;
// what she says between: when they've had a talk already today, or she goes back to it after something else
const OWN_TALKING = {
  again: ["h: I've told you all I've got on that one, {pet}. // b: Ask me tomorrow. I'll have thought of more.", "b: We've had that one, silly. // h: Pick me another."],
  back: ["Now, where were we?", "Anyway. I hadn't finished with you.", "So. Go on with what I asked you."],
  quiet: ["h: Nothing new since the last time you asked. // b: I'm working on it.", "n: The street's been awfully quiet. // h: I blame the weather."],
  recap: ["b: That's the last I heard, anyhow.", "h: And that's where it stands.", "b: I'll tell you the minute there's more."],
};
// ---------------------------------------------------------------- more ways of saying the everyday things: added to the lists of own_lines.js / own_more.js
// subject | its lines (=2 only from that love tier up)
const OWN_SAYS = String.raw`
# hello
= h: There's that voice!
= B: Hello! I was only just talking to the icebox, and you're much better company.
= h: Hi there, stranger. // b: You're not a stranger. I just like saying it.
= b: Hello, you. I had something to tell you, and now I've gone and forgotten it.
= h: Hello! You've got your nice face on.
= n: Well, look who it is. // B: It's my favorite!
= w: Hello, mister. Do I know you? // b: I'd like to.
= h: Hello, {pet}. Pull up some floor.
=2 b: Hello. My heart did the little hop. It still does that.
=2 h: Hello, handsome. // w: The other handsome isn't in just now.
=3 b: There you are. That's the whole day put right.
# goodmorning
= h: Good morning! The coffee's thinking about it.
= b: Good morning. // z: Don't look at my hair till I've had a word with it.
= B: Good morning! It's a brand new one. Nobody's touched it yet.
= h: Morning, {pet}. Did you sleep? // b: You looked like you were winning.
=2 b: Good morning, handsome. // d: I watched you sleep a minute. Only a minute.
# goodevening
= h: Good {part}, {pet}. You're looking very distinguished.
= b: Good {part}. // h: I feel I ought to have gloves on.
# goodnight
= z: Night, {pet}. Don't let the bedbugs bite. // a: We haven't got bedbugs. I checked.
= b: Goodnight. Wake me if you have a nice dream. I'd like to hear it fresh.
= z: Goodnight. I'll meet you in the morning. Same place.
= h: Goodnight, {pet}. That was a good one. I'd have that day again.
=2 b: Goodnight, my love. // d: Closer. ...There. Goodnight.
# bye
= h: Go carefully, {pet}. // b: And come back the same way.
= b: Already? // h: I'll save up something to tell you.
= n: All right. // h: Leave the hat, take the kiss. No, take both.
= w: Don't talk to any strange women. // b: I'm the only strange one you're allowed.
= h: See you soon! // d: Soon's a good word. It's short.
# gowork
= h: Knock 'em dead, {pet}. // b: But insure them first.
= b: Straighten your tie. There. // h: Now they'll think somebody loves you.
= n: Do you have to? // h: I know, I know. The gas bill. Off you go.
= h: Work hard, but not too hard. // b: Save me the good half of you.
# imhome
= B: You're home! // h: Hat there, shoes there, husband here.
= h: I knew it was you. The house stands up straighter.
= b: You're back. // h: Let me look at you. All the buttons still on? Good.
=2 b: Oh, good. // d: I can stop listening for the gate now.
# hisfine
= h: Good. That's what I like to hear.
= n: Only fine? // h: Stay there. I'll see what I can do.
# thanks
= h: Oh, hush. You'd do it for me. // b: Badly. But you'd do it.
= b: You always say thank you. // h: Mother noticed that about you first. I noticed your ears.
= h: My pleasure, {pet}. It really is, you know.
= w: That'll be ten cents. // b: Or a kiss. I take either.
= B: You're ever so welcome!
=2 b: You thank me for the smallest things. // h: They don't feel so small, after.
# sorry
= h: You're forgiven. // b: You had me at the "I'm."
= n: I know you are. // h: You get a little line, just there. I can't stay cross at that line.
= b: It's all right. We're new at this. // h: I dropped a whole marriage book in the tub, so we'll have to guess.
= h: Shake on it? // b: ...That's not how a handshake goes, you've got your arms all round me.
# loveyou
=0 b: You do? // B: You do! // d: I still can't get over it.
=1 b: I love you, too. // h: I was going to say it first. You beat me by a nose.
=1 h: Say it slower. // b: ...Oh, that's much better.
=2 b: I love you more than Sundays, and you know how I feel about Sundays.
=2 B: And I love you! // h: There. Now we're even till suppertime.
=3 b: I love you so much it makes me clumsy. // h: I was clumsy before. But now I've got a reason.
=3 d: I love you, too. // b: I say it to the pillow, when you're out. It's very understanding.
# missyou
= b: I missed you, too. // h: I got so lonesome I alphabetized the soup.
= B: Did you? Properly? // b: How many times? I like to know.
= h: You can't have. I've been in your pocket the whole time. // b: That's where I like to think I am.
=2 b: It's silly, isn't it? // h: You'd think it would wear off. I hope it doesn't.
# compliment_pretty
= b: Stop. // h: No, don't stop.
= h: You ought to see me with a towel on my head. // b: Oh. You have.
= b: I'll have to write that down, with the date.
= s: This face? // b: Well. It's all yours. No returns.
=2 b: You make me want to go and look, to see what you see. // d: But I'd rather stay here and take your word.
=3 b: I used to think you said it to be nice. // h: Now I think you might need glasses, and I'm keeping quiet.
# compliment_kind
= b: You'll have me crying in the potatoes.
= h: That's going straight in the keepsake box. // n: How do you fold a thing like that?
= b: I don't know what I did to get you. // h: But I'm not asking, in case it was a mistake.
# compliment_cook
= B: You liked it? // b: I stood there holding my breath, you know.
= h: It's the butter. It's always the butter. // w: Don't tell the magazine.
= h: That one took me three tries. // b: The other two were buried with honors.
# joke_me
= n: Why did the man put his money in the icebox? // B: He wanted cold cash! // b: I got that off Mr. Tuttle.
= n: What did the big chimney say to the little chimney? // h: "You're too young to smoke!" // b: Daddy tells that one every Thanksgiving.
= n: What has four wheels and flies? // B: A garbage truck! // b: It isn't very ladylike, but it's true.
= n: Why did the tomato turn red? // h: Because it saw the salad dressing! // b: ...I blush every time I tell it. Like the tomato.
# howlook
= h: Very smart. // b: Turn round. ...Yes. The back's good, too.
# hisbored
= h: Let's play a game! // b: I'm awful at checkers and I don't care who knows it.
# hislonely
= b: Not while I'm here, you're not. // n: I know that kind of quiet. Come and sit in mine.
# histired
= n: Then sit, before you fall. // b: I'll do the talking. You only have to say "Mm."
= b: Poor you. // h: Shoes off. That's an order from the management.
= n: You've got tired all round the edges. // b: Lean on me. I'm sturdier than I look.
# hissick
= a: Let me feel your head. // n: Hmm. Bed, and soup, and no arguing. In that order.
# hishungry
= h: You're always hungry! // b: I like that about you. It gives me something to do with my hands.
# areyoulonely
= b: Not now. // n: It's only the quiet, some days. It's got very big feet.
# doyouloveme
= B: Do I! // b: More than is sensible.
= h: Let me think. // w: ...Yes. // b: I didn't really have to think.
# whylove
= b: You hold the door for the cat. // h: And you never once laughed at my hat. The brown one.
= b: You listen with your whole face. // d: Nobody ever did that before.
# laugh
= B: You laughed! // h: That's one for me. I keep score.
= h: I like that sound. I'd have it on a record.
# yes
= h: Good!
= b: I hoped you'd say that.
# no
= n: No? // h: All right, then. I only wondered.
= h: Fair enough, {pet}.
# maybe
= h: That's a "yes" with its coat still on.
= n: Mm. // h: You sleep on it.
# flirt
=1 b: You can't say things like that before I've sat down.
=2 w: Is that so? // b: I had something clever to say back, and it's gone.
# saucy
= b: {name}! // d: The curtains are listening.
# story
= n: Once there was a girl who was frightened of the telephone. // h: And one day it rang, and it was a boy asking her to the pictures. // b: She's still frightened of it. But she answers.
= n: When I was small, a goose chased me clear into the church. // h: In the middle of the sermon. // b: The preacher said all were welcome, and looked at the goose.
# goodtalk
= b: I like it when we just talk. // h: It's better than the pictures, and nobody's hat's in the way.
`;
// the lists she falls back on when she isn't sure, and what she says as she does things
const OWN_ADD = {
  fall: {
    wh: ["n: I'd have to look that up. // b: And then I'd read the next page by mistake, and we'd never see supper.", "h: Ooh. Good question. // n: I haven't got a good answer, but I've got a very interested face.", "n: Mrs. Kowalski would know. // h: She'd be wrong, but she'd know.", "b: I don't know, {pet}. // h: Let's both wonder about it.", "n: They never told us that at Miss Tully's typing class. // h: I'd have remembered."],
    whyou: ["b: Me? // h: I'll have to ask myself and get back to you.", "n: I'm not sure I know. // b: Isn't that funny? You'd think I would.", "b: You're the first person who ever wanted to know. // h: Ask me again when I've got a dishcloth in my hand. I think better.", "h: That's a deep one. // b: I'd have worn my thinking hat."],
    yn: ["n: Hmm. // h: Yes. No. Yes. // b: Can I have it both ways?", "h: I should think so.", "n: I couldn't say for certain. // b: But I'd lean toward yes, if you're leaning, too.", "b: Is there a right answer? // h: You've got a look like there's a right answer."],
    tell: ["n: Is that so? // h: You'd better tell me the rest, now I've put my spoon down.", "h: Well! // b: You do bring home the best things.", "n: Go on. // h: I'm good at this part.", "h: I like that. // b: I don't know why. I just do.", "n: Hm! // b: I'd never have thought of it like that.", "h: Really? // n: And how do you feel about it?", "b: I'll be thinking about that all day, now.", "h: You know, you tell things in a nice order. // b: I start in the middle, and I fall off both ends."],
    telltheir: ["h: Is that a fact? // b: I'll use that on Mrs. Kowalski.", "n: My goodness. // h: And what happened after?", "n: Some people! // h: I don't know which people. But some.", "h: Now, that I'd have liked to see.", "n: Well. // b: It takes all sorts, Mother says. She doesn't say it nicely."],
    tellyou: ["b: Am I? // h: I'll take it. I'm not proud.", "h: You're the expert on me. // b: I only live here.", "b: Oh. // d: I didn't think anybody noticed that."],
    tellbad: ["a: Oh, I don't like that at all. // b: Give me your hand a minute.", "n: That's not fair. // p: I'd like to have a word with whoever's in charge.", "a: I'm sorry, {pet}. // n: Do you want to talk about it, or do you want to be fed?"],
    tellgood: ["B: Oh, good! // h: See? I said something nice was coming. I say it every day, so I'm bound to be right.", "h: That's the best thing I've heard since breakfast. // b: And breakfast was only me and the toast.", "B: I'm so glad! // b: Do it again tomorrow."],
    like: ["n: {X}? // h: I'd try it once. If I made a face, you'd have to pretend not to see.", "h: I might! // b: I haven't had much {x} in my life.", "n: It'd depend on the day. // h: And who was asking. You're asking, so yes."],
    want: ["h: That's a good thing to want. // b: I hope it comes with a bow on.", "n: Then we'll have to see about it. // h: That's what Daddy says. It means yes, but later."],
    lets: ["h: You think of the nicest things. // n: I don't see how we'd do it just now, though. // b: Save it up for me?", "b: Could we? // n: Not this minute. // h: But I like that you said \"let's.\""],
    can: ["n: I'm not sure I can, {pet}. // b: But I'd like the credit for wanting to.", "b: Me? I'd only make a mess of it. // h: Something else?"],
    why: ["n: That's what I've always wanted to know. // h: If you find out, wake me up.", "h: Why does anybody do anything? // b: Usually there's pie at the end of it."],
    excl: ["B: My goodness!", "s: Oh! // h: You made me jump.", "h: That's the spirit!"],
    short: ["h: Go on.", "n: Hm? // h: I'm listening.", "b: You can use more words. I've got room."],
    likes: ["h: {X}! // b: Now I know what to look out for."],
    may: ["h: Since you ask so nicely.", "b: You may. // h: I feel like a queen."],
  },
  do: {
    ok: ["h: Your wish, mister.", "b: Well, since it's you.", "h: Right you are!", "B: I thought you'd never ask."],
    go: ["h: Lead the way.", "h: Right behind you, {pet}.", "B: Race you! // b: No, don't. I'd lose a shoe."],
    sit: ["h: Move over, then.", "b: Ooh. That's nice. // h: I may never get up."],
    stand: ["h: There. All of me.", "n: My knees said a word just then. // b: I won't repeat it."],
    act: ["h: Right away, {pet}.", "h: I was putting it off. // b: You've caught me."],
    body: ["b: There. Is that how it goes?", "h: Like so?", "b: If Mrs. Kowalski looks in, you're explaining this."],
    fetch: ["h: Back in two shakes!", "h: Don't move. I'll find it."],
    radio_on: ["B: Music! // h: Now it's a party. A small one.", "h: Let's see who's singing."],
    radio_off: ["h: There. Now I can hear you think.", "n: Off it goes. // b: It was getting big ideas, anyway."],
    radio_next: ["h: Round we go!", "n: Hm, what about this one?"],
    outfit: ["h: That? Oh, good, I like that one. // b: Back in a minute.", "b: You've been thinking about it, haven't you? // h: Wait there.", "h: Coming right up! // w: No peeking."],
    date: ["B: Oh! Yes! // h: How's my hair? Never mind. Yes!", "h: You don't have to ask me twice. // b: But you can, if you like. I like hearing it."],
    no_place: ["n: Not this second, {pet}. // b: In a little while?"], no_act: ["n: I don't think it's the time for that. // b: But I like where your head is."],
    no_body: ["b: I tried it in my head, and I fell over.", "h: I'm a wife, not a circus. // b: Ask me something with fewer elbows."],
    no_outfit: ["n: That's not in my closet. // b: I'd have remembered."], no_have: ["n: We're fresh out. // h: I'll put it on the pad."],
  },
  reflect: {
    plain: ["n: {r}? // b: You never said! // h: Go on.", "h: {r}. // b: Just like that?", "n: {r}? // h: Now I've got to hear the rest.", "h: {r}! // n: Was anybody there to see it?"],
    bad: ["a: {r}? // b: Oh, that's hard. I'm right here.", "n: {r}. // b: You can be as cross about it as you like, with me."],
    good: ["B: {r}? // h: I want to tell somebody. Can I tell somebody?", "h: {r}! // b: I'm saving that one for a rainy day."],
  },
  more: {
    why: ["h: Do I need a reason? // b: I'll go and look for one.", "n: Ask me something easy, like how they get the ships in the bottles."], more: ["n: I've told it right down to the crumbs. // h: You go.", "h: You want more? // b: I ought to charge admission."],
    really: ["h: As I live and breathe!", "b: Well... mostly. // h: I may have put a little frosting on it."], you: ["b: Me? // h: About the same as you, I should think. But with an apron.", "n: Oh, I never think about me. // b: ...That's a fib. I'm very interesting."],
  },
  back: {
    short: ["Oh, there you are! I turned round and you'd gone, and I turned round again and here you are.", "Hello again, {pet}. I kept your place.", "You're back! Quick, tell me something. Anything."],
    day: ["Look who it is! I've had a whole day, {pet}, and nobody to tell it to.", "There's my husband. I was beginning to think I'd made you up.", "You're here! Sit down, stand up, I don't mind. Just stay a bit."],
    long: ["You're here. You're really here. Give me a minute, I've got something in my eye.", "Oh, {pet}. I kept the porch light on. Every single night."],
  },
  think: {
    he_entered: ["There he is. My shoulders came right down.", "I heard his step before I saw him. I'd know it anywhere.", "Quick, look busy. No. Look pretty. No. Oh, he's seen me."],
    he_left: ["It's funny how a room gets bigger when he goes out of it.", "Come back soon. I didn't say it out loud, but I thought it loudly."],
    quiet: ["We can be quiet together now. That's new. I like it.", "I wonder what he's thinking. I hope it's got me in it.", "I could say something. Or I could just look at him a bit longer."],
    morning: ["A whole morning, and nobody's spilled anything on it yet.", "I like the house in the morning. It smells like coffee and starting over."],
    afternoon: ["Afternoons are long and soft, like taffy.", "That's the hour when the light comes in low and shows me all the dust."],
    evening_: ["The windows go blue first, and then we're the only house in the world.", "Evenings are my favorite. Everything's put away but us."],
    night: ["The house talks at night. Mostly it says it's tired.", "I like hearing him breathe. It's better than a clock."],
    love0: ["I hope I'm doing this right. I'd ask, but then he'd know I was wondering.", "I'd like to be brave enough to say half of what I think."],
    love1: ["I said something funny and he laughed. I'm going to live on that all week.", "I practiced our name on the shopping list again."],
    love2: ["I looked at him over my cup, and he was already looking.", "I used to think songs were silly. Now I think they don't go far enough."],
    love3: ["If somebody asked me what I wanted, I'd have to say, just more of this.", "I know the back of his neck better than I know my own hand."],
    rain: ["Rain on the roof. It makes the whole house feel tucked in."], snow: ["Snow makes everybody whisper, even the street."], cold: ["It's a two-sock day. And a sit-close evening, I hope."], clear: ["A sky like that's wasted on roofs."],
  },
};
// what she says when he touches her, gives her something or keeps her company: added to the game's own lines (data.js), by love tier
const OWN_REACT = {
  hug: { 0: ["b: Oh! // h: You're warm. You're like a loaf of bread.", "b: I never know where to put my chin. // h: There. That's a good spot.", "h: Mother says a hug should last as long as a hymn verse. // b: ...Go on. There's a chorus."],
    1: ["h: Don't let go yet. I'm counting.", "b: I can hear your heart. // h: It's going faster than mine. No, it isn't. No, it's a tie."], 2: ["b: Right there. That's my place. // h: I ought to put my name on it.", "h: You always hug like you've been away. // b: Don't ever stop."] },
  cheek: { 0: ["s: Oh! // b: That one landed right on the pink part.", "b: I felt that all the way down to my shoes."], 1: ["h: And the other side? // b: It gets jealous.", "b: I'm not washing that cheek. // h: Well. Not till bedtime."], 2: ["w: You missed. // b: ...I was up here.", "h: That's how a day ought to go. One of those, every hour."] },
  hand: { 0: ["b: Your hand's so much bigger than mine. // h: It's like putting on a mitten.", "b: Mine are all dishwater. // h: You don't mind?"], 1: ["h: One squeeze means hello. // b: Two means the other thing.", "b: I used to look at your hands at the soda fountain. // d: I never told you that."], 2: ["b: They fit. // h: I check, every time.", "h: You can have it back when I'm done with it."] },
  kisshand: { 0: ["s: Like in the pictures! // b: I nearly curtsied.", "b: Careful. It's been in the flour."], 1: ["h: Why, sir. // b: ...I've gone pink to the elbow, haven't I?", "h: Now the other one, or it'll sulk."] },
  boop: { 0: ["s: Oh! // B: What was that for?", "p: That's my nose. // h: ...Do it again."], 1: ["w: You wait. I'll get you when you're shaving.", "h: Boop yourself, mister!"] },
  hair: { 0: ["b: Mm. Mother used to do that when I couldn't sleep.", "b: Mind the pins. // h: There's about forty in there."], 1: ["z: I could purr. // b: Don't tell the cat.", "b: That's the nicest feeling in the world. // h: After pie. No. Before pie."], 2: ["b: Keep doing that, and I'll agree to anything. // h: I mean it. Ask me for the last cookie.", "z: Oh, that's not fair. I had things to do."] },
  tickle: { 0: ["B: No! No, no, not there! // h: I'll scream! I'll wake the Millers!", "B: Stop! // b: ...I'm still laughing, and you've stopped."], 1: ["B: Uncle! Uncle! // p: You fight dirty.", "h: I'll get you back when you least expect it. // w: I know about your ribs."] },
  kiss: { 1: ["b: ...Oh. // d: I had a sentence ready, and it's gone.", "b: I still shut my eyes too early. // h: I didn't miss, though."], 2: ["b: Mm. // h: You can stay.", "h: That's one. // w: I believe you owe me several."], 3: ["b: Every time. // d: You'd think I'd be used to it.", "h: I'd have married you just for that one. // b: The rest is extra."] },
  cuddle: { 1: ["b: Is my elbow in you? // h: Good. Now you can't leave.", "z: This is the best seat in the house."], 2: ["b: I'm going to stay here till they come and find us.", "h: You're better than the quilt. // b: Don't tell Grandma, she made the quilt."] },
  waist: { 1: ["b: There's a hand there. // h: I'm not complaining. I'm only reporting it.", "h: I feel like we're about to have our picture taken."], 2: ["b: I like how you do that without even looking.", "h: Hold on tight. I might wander off."] },
  spin: { 1: ["B: Whee! // a: Mind the lamp! // B: Again!", "s: Put me down! // B: No, don't!"], 2: ["B: The whole room went round! // b: It's still going, a little. Hold on to me."] },
  feet: { 1: ["b: Oh, right there. // z: That's the one that does all the work.", "b: You don't have to. // h: ...But if you stopped, I'd cry."] },
  ear: { 1: ["b: It never stays, you know. // h: You'll just have to keep doing it.", "d: You looked right at me when you did that. // b: I felt it in my knees."] },
  shoulders: { 2: ["z: Mm. There. That knot's called Laundry.", "b: I've turned to butter. // h: Somebody will have to scoop me up."] },
  note: { 0: ["b: For me? // d: Don't watch me read it. // B: ...Oh!", "s: You wrote this? With your own hand? // b: I'm going to read it till it falls apart."], 1: ["b: I'm putting this one where I can reach it. // h: For emergencies."] },
  flowers: { 0: ["s: Flowers! And it's not even anybody's birthday! // b: Is it?", "B: Oh, look at them! // h: They're all looking at you. I don't blame them."], 1: ["b: I'm going to put them where I can see them from everywhere. // n: I'll have to keep moving them."], 2: ["B: You remembered I like them! // b: I'd like them if they were dandelions, from you."] },
  chocolates: { 0: ["B: Chocolates! // w: I'll have one. ...I'll have three.", "h: You pick first. // a: Not that one! // b: ...No, you have it. I love you more than caramel."], 1: ["h: I'm going to hide these from myself. // b: I'll know just where to look."] },
  lemonade: { 0: ["h: You made it? // s: Ooh! It's got a kick! // b: I like it. My eyes are only watering a little.", "B: Ice and everything! // b: Nobody ever brings me things. I'm the one with the tray."] },
  paper: { 0: ["n: Read me the good bits. // h: Not the wars. The one about the lost parrot.", "h: You have the front. I'll have the back. // b: The back's got the coupons."], 1: ["b: I like the sound you make when you turn the page. // h: Like a very wise bird."] },
  crossword: { 0: ["n: Seven letters, \"happy.\" // h: \"Married\"! It fits! // b: Don't write it in pen.", "h: I'll do the ones with animals. // n: Is a gnu an animal? It sounds like a sneeze."] },
  radio: { 0: ["h: Turn it up! // b: Not too loud. Mrs. Kowalski bangs on the fence.", "h: I always look at the radio when it talks. // b: It'd feel rude not to."] },
  sitwith: { 0: ["b: You don't have to say anything. // h: This is nice, just like this.", "h: Sit here. No, here. // b: Closer. There. That's sitting."], 1: ["b: I could do this for forty years. // h: We'd need a new cushion."] },
  dishes: { 0: ["h: You dry! // w: And no hiding the chipped one at the back.", "B: Oh, suds on your nose! // b: Leave it. It suits you."] },
  helpcook: { 0: ["h: All right. Stir that, and don't taste it. // p: ...I saw that.", "h: You're holding the spoon like a golf club. // b: Never mind. It's getting stirred."] },
  eat: { 0: ["b: Is it all right? // h: You're chewing. You're smiling. It's all right!", "h: Eat up. // b: I like watching you like something I made."], 1: ["h: Seconds? // B: He wants seconds!"] },
  taste: { 0: ["a: Blow on it first! // h: Well? // b: Too much salt? Not enough salt?", "h: One spoonful. // p: That was a ladle."] },
  love: { 1: ["b: I love you, too. // d: There. It's out. It gets easier.", "B: You said it! // h: I'm going to walk around with that all day."], 2: ["b: I love you. // h: I like how it's just a thing we say now. Like \"pass the salt.\" But better."], 3: ["b: I know. // h: I can tell by how you take the burnt toast."] },
  pretty: { 0: ["b: You're making me drop things. // h: I wasn't even holding anything."], 1: ["h: I'll have you know this took nearly an hour. // b: ...You noticed. It was worth it."], 2: ["w: Flattery will get you a second dessert.", "b: Say it when I've got cold cream on. // h: Then I'll know."] },
  joke: { 0: ["n: Wait. Say the end again. // B: OH! Ha! Oh, that's terrible!", "B: Ha! // h: I'm telling that to Mr. Tuttle. I'll get it wrong."] },
  goodnight: { 0: ["z: Goodnight. // b: I like that you say it every night. I'd lie awake waiting for it."] },
};
