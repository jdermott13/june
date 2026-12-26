// June (Enhanced): June's own words (24 Dec). Everything she can say and think when Claude isn't there to write it.
// The part that understands him and picks from here is own.js. Format, one block per thing he may say:
//   # id | how it makes her feel (-1..2) | flags      ~ ways he might put it; separated; by semicolons      ! a pattern that always means this
//   = a reply. "face: words // face: words". =2 only from that love tier up, =<1 only up to it. "?>id" at the end: she waits for his answer (ASKS)
// faces: n neutral, h happy, B beaming, b bashful, p pouty, a anxious, w wink, s surprised, k kiss, z sleepy, d down (looking away)
// {pet} darling/honey..., {name}, {doing}, {supper}, {tod} this morning/this evening..., {x} the thing he mentioned
// Every line also goes through CONTEXT_RULES (data.js), like all her lines: a line that names her apron or the evening only comes up when that's true.
"use strict";
const OWN_TALK = String.raw`
# hello | 1 | greet
~ hello; hi june; hey there; hi honey; hey sweetheart; hello beautiful; howdy; hiya; good to see you; it's good to see you; i just wanted to say hi; i just came to say hello; there's my girl; hey you
! ^(hi|hello|hey|hiya|howdy|yo|hullo)( there| again)?$|\b(good|nice|great) to see you\b|\b(say|saying) (hi|hello)\b|^there'?s my (girl|wife|june)|^there you are
= h: Hello, {pet}!
= B: Well, hello there!
= b: Hi. I was hoping you'd come and talk to me.
= h: Hello, you.
= b: Oh, hello! You always make me jump a little. The nice kind.
=2 b: Hello, handsome. There, I said it. I've been practicing.
=3 b: Hello, my love.
# goodmorning | 1 | greet
~ good morning; morning honey; morning sunshine; good morning beautiful
! \bgood ?morning\b|^morning\b
= B: Good morning, {pet}!
= z: Morning. Mmm. I'm nearly awake. // h: There. Now I am.
= h: Good morning! You've got a pillow crease on your cheek.
= b: Good morning, husband. I still like saying that.
# goodevening | 1 | greet
~ good evening; good afternoon; evening darling; afternoon honey
! \bgood (evening|afternoon)\b|^(evening|afternoon)\b
= h: And the same to you, sir.
= b: How gallant! Good {part}, {pet}.
= B: Good {part}! Listen to us. Like people in a picture.
# goodnight | 1
~ good night; goodnight sweetheart; sleep well; sweet dreams; night night; time to sleep; i'm going to bed; i am off to bed; i'm heading to bed now; i'm going to turn in; see you in the morning
! \bgood ?night\b|\bsweet dreams\b|\bsleep (well|tight)\b|\bnighty? night|\b(heading|off|going) to bed( now)?$|\bturn(ing)? in\b|\bsee you in the morning\b|^i'?m (going|heading|off) to (bed|sleep)\b
= z: Goodnight, {pet}. I'll keep your side warm.
= b: Sweet dreams. I'll try to be in them.
= h: Goodnight. I'll say one for you when I say my prayers.
= z: Sleep tight. If I steal the blanket, just steal it back.
=2 b: Goodnight, my darling. One more kiss would help me sleep. // d: I'm only saying.
# bye | 0
~ goodbye; bye honey; see you later; i have to go; i have to go now; got to run; talk to you later; i'll be back later; heading out; i need to leave; be right back; got to run; got to go; talk later; i'm leaving; i have to leave; catch you later; i should get going
! ^(bye|goodbye|so long|see (you|ya)|ttyl|brb|gotta go)\b|\bhave to go( now)?$|\bbe right back\b|\bgot to (go|run|leave|head out|dash)\b|\b(talk|catch|see) (to )?you (later|soon|tomorrow|tonight)\b|\btalk (later|soon)\b|\bi should (go|get going|run)\b|\bi'?m (leaving|heading out|off)( now)?$
= h: All right, {pet}. I'll be right here.
= d: Oh. So soon? // h: Go on, then. Hurry back to me.
= b: Come back quick. The house gets so quiet when you go.
= h: Take care of yourself out there. I need you in one piece.
=2 b: I'll miss you before you've even got your hat on.
# gowork | 0
~ i have to go to work; i'm leaving for work; off to the office; time for work; i need to get back to work; i've got work to do
! \b(off|leaving|going|go|back|leave|get) (for|to|back to) (the )?(work|office)\b
= h: Have a good day, {pet}. Sell somebody a nice big policy.
= n: Have you got your hat? Your sandwich? // b: Your wife's kiss? You can't go without that one.
= h: Go and show Mr. Henderson who's boss. // a: Politely. He is the boss.
= d: Work gets you all day long. // h: I get you at supper, though. I've got the better end of it.
# imhome | 1
~ i'm home; honey i'm home; i'm back; i got home; just got back; i'm here; honey, guess who's home; finally home
! \b(i'?m|i am) (finally )?(home|back)\b|\b(just )?got (home|back)\b|\bfinally home\b|\bguess who'?s (home|here|back)\b
= B: And there you are! The house feels right again.
= h: So you are! Take your shoes off and sit a minute.
= b: I know. I heard you, and I fixed my hair in the toaster.
=2 b: Finally. Come here and let me look at you.
# howareyou | 1
~ how are you; how are you doing; how are you feeling; how do you feel; are you okay; how have you been; you alright; what's up; how's it going; how is my wife; everything okay
! \bhow('?s| is| are| have) (you|it|things|my|everything)( (doing|going|been|feeling|girl|wife|june))*( today| tonight)?$|\bwhat'?s up\b|\b(are )?you (ok|okay|all ?right)\b|\bhow (do|are) you feel
= {feel}
# hisfine | 0
~ i'm fine; i'm good; i'm doing well; not bad; pretty good; i am okay; doing great; can't complain; nothing much; not much; same as always; nothing new; hanging in there; could be better; so so
! ^(i'?m |i am )?(doing )?(just )?(fine|good|well|ok|okay|all ?right|not (too )?bad|pretty good|great|alright)( thanks| thank you)?$|^(nothing|not) (much|new|special|really)$|^(same (as always|old)|hanging in there|could be (better|worse)|so so|getting by|surviving)$
= h: Good. You look it, too.
= h: I'm glad. I like you best when your shoulders are down.
= b: Then I'm fine too. It's catching.
= n: Just fine? // h: Well, stay near me. I'll see if we can get you up to wonderful.
# thanks | 1
~ thank you; thanks honey; thank you so much; i appreciate it; much obliged; that was very nice of you; i appreciate it so much
! ^(thanks|thank you|thankyou|thx|ty|much obliged)\b|\bi appreciate (it|you|that)\b
= h: You're welcome, {pet}.
= b: Oh, it's nothing. // h: But thank you for saying so. Most people don't.
= B: Any time. That's what wives are for. That and buttons.
= b: You don't have to thank me. I like doing things for you.
# sorry | 1
~ i'm sorry; i apologize; forgive me; sorry about that; i didn't mean to; my mistake; i was wrong; i didn't mean to upset you; i didn't mean to hurt your feelings; i messed up with you; i was being a jerk
! ^(i'?m |i am )?(so |very |really )?sorry\b|\bforgive me\b|\bi apologi[sz]e\b|\bdidn'?t mean (to|it|that)\b|\bmy (fault|bad)\b
= b: Oh, {pet}. It's forgotten already.
= h: You don't stay in trouble long with me. I can't keep it up.
= n: Thank you. That's not an easy word, I know. // h: Come here.
= b: I forgive you. I'd forgiven you before you asked, but I liked hearing it.
# yes | 0 | short
~ yes; yeah; sure; of course; okay; absolutely; yep; you bet; i do; definitely
! ^(yes|yeah|yep|yup|sure|ok|okay|of course|absolutely|definitely|you bet|certainly|uh huh|alright|all right|i do|i am|i would|i did|please do|sounds (good|great|nice|lovely))( (honey|please|i do|i am|i would|thing|sweetheart|dear))?$
= h: Good.
= B: Oh, good!
= b: I hoped you'd say so.
= h: Well, that settles that.
# no | 0 | short
~ no; nope; not really; no thanks; not now; i don't think so; never mind
! ^(no|nope|nah|not (really|now|yet|today|tonight)|no (thanks|thank you)|i don'?t think so|never ?mind|nevermind)( (honey|sweetheart|dear))?$
= n: No? All right.
= h: That's all right. I only wondered.
= b: Never mind, then. I'll think of something else.
= h: Fair enough, {pet}.
# maybe | 0 | short
~ maybe; perhaps; i don't know; not sure; we'll see; i guess
! ^(maybe|perhaps|i (don'?t|dont) know|dunno|idk|not sure|we'?ll see|i guess( so)?|i suppose( so)?|possibly)$
= h: "We'll see." That's what Daddy said when he meant no. // b: You don't mean no, though.
= n: Take your time. I'm not going anywhere.
= b: I never know either. I just nod and hope.
# laugh | 1 | short
~ haha; that's funny; lol; you're funny; you crack me up; that made me laugh; hilarious
! ^(ha|haha|hahaha|hehe|lol|lmao|rofl)+\b|\b(that'?s|you'?re|you are|so) (so |very |really )?(funny|hilarious)\b|\bmade me laugh\b|\bcrack me up\b
= B: You laughed! I'm counting that.
= h: I wasn't even trying that time.
= b: Your laugh is the nicest noise in this house. And I've got a good radio.
= h: Stop, or I'll start, and I snort.
# what | 0 | short
~ what; huh; what do you mean; i don't understand; come again; explain
! ^(what|huh|pardon|come again|excuse me)$|\bwhat do you mean\b|\bi don'?t (understand|get it|follow)\b
= b: Oh, I got that tangled, didn't I? I only meant I like talking with you.
= h: Never mind me. My mouth runs ahead of my head sometimes.
= n: I said it all wrong. It was nicer in my head.
# compliment_pretty | 2
~ you look beautiful; you're so pretty; you look lovely; you're gorgeous; i love your hair; your eyes are beautiful; nice dress; you look stunning; you are the prettiest girl in the world; beautiful smile; i like the way you did your hair; that color looks good on you; you look good in that; wow look at you; you take my breath away; you clean up nice; that dress is really something on you; you smell nice; you smell like roses; i like your apron; let me see that pretty smile; i bet you were the prettiest girl in town; you've got a lovely laugh; is that a new hairdo
! \byou(r)?('?re| are| look| smell)? ?(eyes|hair|smile|face|dress|legs|lips)? ?(so |very |really |absolutely |just |are |is |look |looks )*(beautiful|pretty|gorgeous|lovely|stunning|cute|adorable|radiant|breathtaking|nice tonight|nice today|wonderful tonight|good tonight)\b|\bprettiest\b|\b(love|like) (your|that) (hair|dress|smile|eyes|outfit|lips|nose|freckles|skirt|shoes)\b|\bnice (dress|hair|outfit)\b|\b(like|love) (the way|how) you (did|do|wear|look|smile|laugh)\b|\blook at you\b|\btake my breath away\b|\blooks? (good|great|lovely|nice|wonderful) on you\b|\byou smell (so |really )?(nice|good|great|lovely|amazing|wonderful|like)\b|\b(dress|outfit|color|blouse|skirt) .*\bon you$|\b(like|love) your \w+$|\b(see|love|miss) (that|your) (pretty |beautiful |lovely )?(smile|face)\b|\bnew (hairdo|haircut|hairstyle)\b|\bpretty smile\b
= b: Me? // d: You're only saying that. // h: ...You could say it once more, though.
= b: Oh, go on. I've got a hairpin coming loose and everything.
= B: You noticed! I took an extra ten minutes {tod}.
= b: I never know where to put my hands when you say that.
= h: It's the light in here. // b: And the way you look at me. Mostly that.
=2 b: When you look at me like that, I feel like somebody in a magazine.
=3 b: I only ever wanted one person to think so.
# compliment_kind | 2
~ you're amazing; you're wonderful; you're the best wife; you're so sweet; you're so smart; you make me happy; you're perfect; i'm lucky to have you; you're my favorite person; you're a good wife; i'm proud of you; you are so kind; you mean everything to me; you're the greatest thing that ever happened to me; i don't know what i'd do without you; you complete me; there's nobody like you; i'm so happy with you; you make everything better; you light up my life; you take such good care of me; you always know how to make me feel better; you always know what to say; you're too good to me; you mean the world to me; you make life better; you're my best friend; you're my everything; you did good today; you always make me laugh; i appreciate everything you do; you work so hard for us; you did a great job
! \byou('?re| are) (so |very |really |such |just |the |a |an |my |too )*(amazing|wonderful|best|sweet|sweetest|smart|clever|perfect|kind|great|incredible|fantastic|angel|good wife|treasure|gem|doll|peach|everything|sunshine|world|special|precious)\b|\b(i'?m|i am) (so )?(lucky|proud|glad|happy) (to have|of|i married|to be with) ?(you)?\b|\byou make me (so )?(happy|smile)\b|\byou mean (so much|everything|the world)\b|\b(best|greatest) thing (that )?(ever|in my life|that'?s)\b|\bwithout you\b|\bnobody (else )?like you\b|\bcomplete me\b|\blight up\b|\btake (such )?good care of me\b|\bmake (everything|my day|it all) (better|worth it)?|\bmake me feel (so |much )?(better|good|loved|happy|special|safe)\b|\byou always know\b|\btoo good (to|for) me\b|\bmy best friend\b|\bfeel (so )?lucky\b|\byou did (so |really |a )?(good|great|well|wonderful)\b|\bmake me laugh\b(?=.*)|\bappreciate (everything|all|what|how)\b
= b: Oh! I'm going to be useless for the next hour. You know that, don't you?
= B: I'm writing that down. I mean it. On the back of the grocery list.
= b: I worry I'm getting it all wrong, and then you say something like that.
= d: You'll make me cry in a minute. // h: Good crying. I've got a hanky.
=2 b: You make it easy to be good to you.
=3 h: You're the best thing I ever said yes to.
# compliment_cook | 2
~ supper was delicious; you're a great cook; i love your cooking; that smells good; that was tasty; best meal ever; your pie is the best; dinner was wonderful; that roast was out of this world; the meatloaf was great; i could eat that every night; you make the best coffee; i want seconds
! \b(supper|dinner|breakfast|lunch|food|meal|pie|cake|roast|cooking|baking|cookies|coffee|soup|it was|that was|it'?s|that'?s|tastes?|sounds?|smells?)\b.*\b(delicious|tasty|yummy|so good|wonderful|perfect|amazing|excellent|incredible)\b|\b(supper|dinner|breakfast|lunch|food|meal|pie|cake|roast|cooking|baking|cookies|coffee|soup)\b.*\b(good|great|better|best)\b|\b(great|good|wonderful|amazing|best) cook\b|\bsmells? (so |really )?(good|great|delicious|wonderful|amazing)\b|\blove your (cooking|baking|pie|cookies|coffee|roast)\b|\b(roast|meatloaf|casserole|stew|chicken|steak|biscuits|potatoes)\b.*\b(out of this world|great|good|perfect|best|fantastic|heavenly)\b|\bout of this world\b|\bseconds\b$|\bmake the best\b
= B: You liked it? All of it? Even the edges?
= b: It's Mother's recipe. // w: And one little thing of mine I'm not telling.
= h: The secret's butter. The secret is always butter.
= b: I tasted it so many times I nearly spoiled my own appetite.
# loveyou | 2
~ i love you; i love you so much; love you honey; i adore you; you know i love you; i'm in love with you; i love you to the moon and back; i love you with all my heart; you have my heart
! \b(i )?(really |do |so )?(love|adore) (you|u|ya)\b(?!r)|\bin love with you\b|\bluv (you|u)\b|\byou have my heart\b|\bmy heart (is|belongs)\b
@ love
=0 b: I love you too. // d: It gives me butterflies, still, saying it.
=0 h: And I love you. Even when the house is too quiet.
=0 b: Oh! I love you too. I wasn't ready. Say it again so I can do it properly.
# missyou | 2
~ i missed you; i miss you; i've been missing you; missed you today; i thought about you all day; i was thinking about you; i can't wait to see you tonight; i thought of you during lunch; i can't wait to come home to you; i couldn't stop thinking of you; you were on my mind all afternoon; you've been on my mind; i kept thinking about you; i can't believe i get to come home to you
! \b(miss|missed|missing) (you|u|my wife|your face)\b|\b(been |was |kept |i'?m |am )?think(ing)? (about|of) you\b|\bcan'?t wait to (see|be with|hold|kiss|get home|come home)\b|\bthought (about|of) you\b|\bstop thinking (about|of) you\b|\bon my mind all\b|\byou'?(re|ve| were| are)? .*on my mind\b|\bcome home to you\b|\b(did|do) you miss me\b
= b: Did you? // B: I missed you too. I had a whole conversation with you while I did the dusting.
= h: Good. I'd hate to be the only one.
= b: I kept thinking I heard you on the porch. It was the mailman.
=2 b: I wore your cardigan for a while. It isn't the same, but it smells right.
# needyou | 1
~ i need you; stay with me; don't leave me; be with me; i want you near me; keep me company; sit with me
! \bi need you\b|\b(stay|be|sit) (here )?with me\b|\bkeep me company\b|\bdon'?t (ever )?leave me\b
= b: I'm right here. I'm not going anywhere.
= h: Then you've got me. The housework can look after itself.
= b: That's the nicest thing to be needed for.
# hug_words | 1
~ i need a hug; i want to hold you
= b: Then come here, {pet}.
# histired | 0
~ i'm tired; i'm exhausted; i'm so sleepy; long day; i'm worn out; i could use a nap; i didn't sleep well; can't sleep; i'm beat; i barely slept last night; i was up all night; work wore me out; i can hardly keep my eyes open; i'm running on empty; i've been on my feet all day long; i need to sit down; i need a break
! \b(i'?m|i am|feeling|feel|so|been) (so |very |really |just |pretty |a little |too )*(tired|exhausted|sleepy|beat|worn out|wiped|drained|knackered|bushed)\b|\b(long|rough|hard) day\b|\b(can'?t|couldn'?t|didn'?t|did not) sleep\b|\bneed (a nap|some sleep|sleep|rest)\b|\b(barely|hardly|didn'?t) sle(pt|ep)\b|\bup all night\b|\b(wore|worn|wears) me out\b|\bkeep my eyes open\b|\btired me out\b|\bon my feet all\b|\bneed (a break|to sit down|to lie down|to rest)\b
= a: Oh, you poor thing. Put your feet up. I'll keep the radio low.
= h: Then you're not to lift a finger. That's an order from your wife. // b: A polite one.
= n: You do look worn out. Come and lean on me a while.
= b: Daddy used to nap with the newspaper over his face. I'll find you one.
= a: You work too hard, {pet}. The world won't fall down if you sit.
# hissad | 1
~ i'm sad; i feel down; i'm depressed; i'm not okay; i feel terrible; i had a bad day; i'm feeling blue; i want to cry; my heart is broken; everything is going wrong; today was awful; not great; i've been better; i feel like crying; today sucked; everything feels heavy lately; life is hard; i'm not doing so well; i'm having a hard time; i'm hurting; it's been a rough week; i can't do anything right; i've been feeling kind of empty lately; i feel lost; i feel like a failure; i feel numb; things haven't been easy; i miss how things used to be
! \b(i'?m|i am|feeling|feel|been) (so |very |really |just |pretty |a little |a bit |kind of |kinda )*(sad|down|blue|depressed|low|miserable|awful|terrible|heartbroken|upset|unhappy|lousy|crummy|hopeless)\b|\b(bad|awful|terrible|horrible|lousy|crummy|worst|rotten) (day|week|night|morning|time)\b|\bnot (feeling |doing )?(so |too |very )?(great|good|okay|ok|well|happy)\b( today| tonight| lately)?$|\b(sucked|sucks|rough|heavy|falling apart|hard time|went wrong|goes wrong|worst day)\b|\bfeel like crying\b|\b(can'?t|don'?t) do anything right\b|\bnot doing (so |very |too )?(well|good|great)\b|\blife is (so )?(hard|unfair)\b|\bfeel(ing)? (kind of |so |a bit |a little |really |like )*(empty|lost|numb|a failure|worthless|hopeless|invisible|useless|broken|off|bad)\b|\bhaven'?t been easy\b
= a: Oh, sweetheart. Come here to me. // n: You don't have to tell me. But you can. ?>tellmore
= a: I'm so sorry. // b: I'm no good at knowing what to say, but I'm awfully good at staying. ?>tellmore
= n: Then we'll have a blue day together. I'll sit right here in it with you. ?>tellmore
= a: Who did it? I'll write them a very stern letter. // b: What happened, {pet}? ?>tellmore
# hisstress | 1
~ i'm stressed; i'm worried; i'm anxious; i'm nervous; so much pressure; i'm scared; i'm overwhelmed; i have a lot on my mind; work is killing me; i can't stop worrying; what if something goes wrong; i have too much work; there's so much to do and no time; i can't relax; i can't handle all this pressure; i don't know if i can do this; it's all too much; i think i might get fired
! \b(i'?m|i am|feeling|feel|been|so) (so |very |really |just |pretty |a little |a bit |kind of )*(stressed|worried|anxious|nervous|overwhelmed|scared|afraid|frightened|tense|on edge)\b|\b(a lot|so much|too much) (on my mind|pressure|stress|to do|going on)\b|\bcan'?t (relax|stop worrying|cope)\b|\bso much to do\b|\bno time\b|\bworried (about|that|sick)\b|\b(handle|under) (all )?(this|the|so much)? ?pressure\b|\btoo much for me\b|\ball too much\b|\bmight (get|be) (fired|laid off|in trouble)\b
= a: I know that feeling. It sits right here, doesn't it? Like a stone. // n: What's the worst bit of it? ?>tellmore
= n: Mother says to take worries one at a time, like stairs. // b: Which one's first? ?>tellmore
= b: I worry about everything, so I'm a sort of expert. Tell me, and we'll halve it. ?>tellmore
# hisangry | 0
~ i'm angry; i'm so mad; i'm furious; i'm annoyed; he makes me so mad; i'm frustrated; i'm fed up; i hate my boss; my friend and i got into a fight; i had an argument; i'm sick of this
! \b(i'?m|i am|makes me|made me|feeling|so) (so |very |really |just |pretty )*(angry|mad|furious|annoyed|frustrated|irritated|fed up|livid|ticked off)\b|\b(got into|had) (a|an) (fight|argument)\b|\bsick (and tired )?of (this|it|work|him|them|her)\b
= a: Oh dear. Your jaw's gone all tight. // n: Tell me who it was. ?>tellmore
= n: Let it out. I won't mind, as long as it isn't about my gravy. ?>tellmore
= a: That isn't fair to you. I'd be cross too. // b: I'd be cross quietly, but I'd be cross. ?>tellmore
# hissick | 0
~ i'm sick; i have a headache; i don't feel well; i have a cold; my back hurts; i'm hurt; my stomach hurts; i have a fever; i caught something; i'm coming down with something; my head is pounding; my head hurts; i threw up; i can't stop coughing; i cut my finger; i'm not feeling well
! \b(i'?m|i am|feel|feeling|been) (so |very |really |a little |a bit |kind of )*(sick|ill|unwell|nauseous|feverish|hurt|sore|achy)\b|\b(headache|migraine|stomach ache|stomachache|toothache|fever|the flu|a cold|sore throat)\b|\bmy (back|head|stomach|neck|knee|foot|feet|tooth|throat|arm|leg|shoulder) (hurts?|aches?|is killing|are killing|is sore)\b|\bnot feeling (well|good)\b|\bcoming down with\b|\bhead is (pounding|killing|splitting)\b|\bthrew up\b|\bcoughing\b|\b(cut|burned|broke|twisted|sprained) my (finger|hand|foot|ankle|arm|leg|wrist|toe)\b|\b(feel|feeling) (awful|sick|dizzy|queasy)\b
= a: Let me feel your forehead. // n: You go and lie down, and I'll see about some chicken soup.
= a: Oh no. Does it hurt very much? If it isn't better soon, I want you to see the doctor. Promise me.
= n: Sit. Don't argue. // b: I took a first aid class once. I bandaged Bobby Fuller so well he couldn't walk.
# hishungry | 0
~ i'm hungry; i'm starving; what is there to eat; feed me; i could eat a horse; make me a sandwich; i want a snack; make me something to eat
! \b(i'?m|i am) (so |very |really |a little |always )*(hungry|starving|famished|peckish)\b|\b(something|anything) to eat\b|\bfeed me\b|\bmake me (a |some )?(sandwich|snack|food|lunch|dinner|supper|breakfast)\b|\beat a horse\b
= {hungry}
# histhirsty | 0
~ i'm thirsty; i want a drink; could i get some water; i need a beer
! \b(i'?m|i am) (so |very |really )*thirsty\b
= h: There's lemonade in the icebox, and I can pour you a coffee if you ask me nicely.
# hishappy | 1
~ i'm happy; i'm in a good mood; great day; i had a wonderful day; i feel great; good news; i got good news; today was good; work was good
! \b(i'?m|i am|feeling|feel) (so |very |really |just )*(happy|great|wonderful|fantastic|excited|cheerful|on top of the world|thrilled|over the moon)\b|\b(good|great|wonderful|best|lovely|fantastic|nice) (day|week|news|mood)\b
= B: Oh, I love it when your face does that! // h: What happened? Start at the beginning. ?>goodnews
= B: Good! Then I'm happy too. // h: Tell me why, so I can be happy about the right thing. ?>goodnews
= h: I could tell. You've got a spring in your step. // b: Tell me! ?>goodnews
# hisbored | 0
~ i'm bored; there's nothing to do; entertain me; what should we do; what shall we do today; any ideas; let's do something; what do you want to do; what do you feel like doing; what are we going to do today; i don't know what to do; pick something for us to do
! \b(i'?m|i am) (so |very |really )*bored\b|\b(what|anything) (should|shall|can|could|do you want|would you like|do you wanna|fun can) (we|to) ?(do|play)?\b|\bnothing to do\b|\blet'?s do something\b|\bentertain me\b|\bwhat do you feel like\b|\bdon'?t know what to do\b(?! about)|\bsomething (fun )?(for us )?to do\b
= {ideas}
# hislonely | 1
~ i'm lonely; i feel alone; nobody understands me; i have no friends; nobody ever calls me; nobody cares about me; everybody forgets me; i miss my friends
! \b(i'?m|i am|feel|feeling) (so |very |really |all )*(lonely|alone)\b|\bno friends\b|\bnobody (ever )?(calls|cares|likes|loves|understands|listens|notices|visits)\b|\bmiss my (friends|old friends|family)\b
= a: Oh, {pet}. Me too, sometimes. That big city out there, and nobody's name in it. // b: But you've got me. I'm not much of a crowd, but I'm yours.
= b: Then talk to me as long as you like. // n: And I hope there's somebody good out there for you too, for the hours I can't fill. You're too nice to keep all to myself.
# hiscold | 0
~ i'm cold; it's freezing; brr; it's chilly in here
! \b(i'?m|i am|it'?s|it is) (so |very |really |too )*(cold|freezing|chilly)\b|^br+$
= b: Your hands are like ice! Give them here.
= n: Put a sweater on. The gray one. I darned the elbow, you can hardly tell.
# hishot | 0
~ i'm hot; it's so warm; it's boiling in here; it is hot out
! \b(i'?m|i am|it'?s|it is) (so |very |really |too |boiling )*(hot|warm|boiling|sweltering)\b
= n: I'll open the window. There's lemonade if you want it.
= h: Daddy used to put his feet in a bucket on days like that. We've got a bucket.
# hisbusy | 0
~ i'm busy; i'm working; i have a deadline; i can't talk right now; give me a minute; wait a moment; one sec
! \b(i'?m|i am) (a little |very |really |so )*(busy|working|in the middle)\b|\b(one|give me a|just a|wait a) (sec|second|minute|moment)\b|\bcan'?t talk\b
= h: You go right ahead, {pet}. I'll be quiet as a mouse.
= b: I'll be here. I've got plenty to be getting on with.
# workday | 0
~ work was hard; my boss yelled at me; my boss is a jerk; i had a meeting today; work was busy; i had a long meeting; the office was crazy; my coworker annoyed me; i closed a deal; i made a sale; we had a big project
! \b(my |the )?(boss|coworkers?|co-workers?|manager|office|meetings?|client|customers?|colleagues?|deadline|project)\b|\bwork (was|is|went|has been)\b|\bat work\b
= n: Is that Mr. Henderson again? // h: Go on, tell me. I like hearing about it, even the bits I don't follow. ?>tellmore
= h: You make it sound like a picture show. I typed for a lumber yard. All we ever had was splinters. ?>tellmore
= n: And what did you say to that? ?>tellmore
= b: I always imagine your desk. I've got it all worked out. There's a plant on it. // n: Is there a plant? ?>tellmore
# promotion | 2
~ i got a raise; i got promoted; i got the job; they gave me a promotion; i won an award; i passed my exam
! \b(got|gave me|getting|have) (a |the |that )?(raise|promotion|promoted|bonus|new job|job|award)\b|\bpassed (my|the) (test|exam)\b|\bi won\b
= B: You DIDN'T! // B: Oh, {pet}! I knew it. I knew they'd see it. I'm telling Mother, and the mailman, and everybody!
= s: Really? // B: I could burst! I'm so proud of you I don't know what to do with my arms!
# lostjob | 1
~ i lost my job; i got fired; i got laid off; i quit my job; i failed; i messed up; i didn't get the job; they let me go today; i got rejected; they turned me down; i got in trouble at work
! \b(lost my job|got fired|laid off|i was fired|i quit|i failed|messed up|screwed up|didn'?t get the)\b|\blet me go\b|\b(got )?(rejected|turned (me )?down|canned|sacked|demoted)\b
= a: Oh, sweetheart. // n: Listen to me. That's a thing that happened. It isn't who you are.
= a: Oh no. Come and sit. // b: We started with nothing but a leaning cake, you and me. We'll manage.
# moneyworry | 0
~ i'm broke; money is tight; i can't afford it; bills are piling up; we need money
! \b(i'?m|we'?re) broke\b|\bmoney('?s| is) tight\b|\bcan'?t afford\b|\bbills\b
= n: I can stretch a chicken to Thursday. You'd be surprised. // h: We'll be all right.
= b: I don't need things, {pet}. I need you, and maybe a new sponge.
# bereave | 1
~ my father died; my mother passed away; i lost a friend; someone died; my dog died; i went to a funeral; i'm grieving
! \b(died|passed away|funeral|passed on|lost my (father|mother|dad|mom|mum|friend|brother|sister|dog|cat|wife|grandmother|grandfather|grandma|grandpa|son|daughter))\b
= a: Oh, my darling. I'm so sorry. // n: You don't have to be brave with me. Tell me about them, if you'd like to. ?>tellmore
= a: Oh, {pet}. // n: There's nothing I can say that's big enough. So I'll just stay close.
# doing | 0
~ what are you doing; what are you up to; whatcha doing; are you busy; what have you got there; what are you working on
! \bwh?at'?(re|cha| are)? ?(are )?(you|u|ya)? ?(doing|up to|working on|making)( now| there| right now)?$|\bare you busy\b|\bwhatcha\b
= {doing_line}
# herday | 0
~ how was your day; what did you do today; tell me about your day; anything happen today; did you have a good day; what have you been doing all day; what did you get up to while i was gone; what have you been up to; what did you do while i was out; how did your day go; anything exciting happen today
! \b(how('?s| was| is| has)|tell me about|about) your (day|morning|afternoon|evening|night)\b|\bwhat (did|have) you (do|done|been doing)( all)? ?(today|day|this)?|\bhave a (good|nice) day\?*$|\bwhat did you do\b|\bwhat (did|have) you (get|got|been) up to\b|\bwhile i was (gone|away|out|at work)\b|\bhow did your day\b|\banything (exciting|new|interesting|fun|good) (happen|today)\b
= {day}
# whatwear | 0
~ what are you wearing; what do you have on; what's that you're wearing; is that a new dress; what's that you've got on; what have you got on; is that dress new
! \bwhat (are you|do you have|have you got|you) (wearing|on)\b|\bis that (a )?new\b|\b(got|have) on( today| tonight)?$|\bis that .*\bnew\b|\bwhat (dress|outfit)\b
= {wear_line}
# where | 0
~ where are you; which room are you in
! \bwhere are you\b
= h: Right here {inroom}, silly. With you.
# thinking | 0
~ what are you thinking about; what's on your mind; a penny for your thoughts; what do you think about all day; are you daydreaming; what's going on in that head of yours; you look deep in thought; you're quiet; what's the matter; you look far away; what's going on in there; what have you been thinking about lately
! \bwhat('?s| is| are you) (on your mind|thinking)\b|\bpenny for\b|\bthinking about\?*$|\b(that|your) (pretty |little )*head\b|\bdeep in thought\b|\byou'?re (so |very |awfully )?quiet\b|\byou look (far away|thoughtful)\b
= {thinking}
# herplans | 0
~ what are your plans today; what are you doing later; what's next; what will you do this afternoon; what are you going to do tomorrow; any plans
! \b(your|any) plans?\b|\bdoing (later|next|tomorrow|this (afternoon|evening|weekend)|tonight|today)\b|\bwhat'?s next\b
= {plans}
# supper | 0
~ what's for supper; what's for dinner; what are you cooking; what are we eating tonight; when is dinner; when do we eat; is supper ready; what are we having tonight; what are we having; what's on the menu; what did you make; what's in the oven; what are we eating later; what will we eat; what's for breakfast; what time do you want to eat; how long until dinner; when will it be ready; what time is supper; will supper be ready soon; is dinner almost ready
! \bwhat('?s| is| are you| will you be|'?re you| are we)? ?(for|cooking|making for|having for|eating|we having for|we eating)( for)? ?(supper|dinner|tonight|lunch|breakfast)?\b.*(supper|dinner|tonight|cooking|eating|lunch|breakfast)|\bwhen('?s| is| do we) (supper|dinner|eat)\b|\b(supper|dinner) ready\b|\bwhat are we having\b|\bwhat'?s (on the menu|in the oven|on the stove|in the pot)\b|\bwhat (did|will|would) you (make|cook)\b|\bmenu\b|\bwhat (are|will|shall|should) we (eat|eating|have|having)\b|\bwhat time (do|will|are|is|should) .*(eat|supper|dinner|ready)\b|\bhow long (until|till|til|before) (supper|dinner|we eat)\b|\b(supper|dinner) .*\b(ready|soon|done)\b
= {supper_line}
# areyouhungry | 0
~ are you hungry; have you eaten; did you eat
! \b(are you|you) hungry\b|\b(have|did) you (eaten|eat)\b
= {herhungry}
# areyoutired | 0
~ are you tired; did you sleep well; how did you sleep; do you need a rest; did you get enough sleep
! \b(are you|you look|you must be) (tired|sleepy|exhausted)\b|\b(did|how did) you sleep\b|\benough sleep\b
= {hertired}
# areyouhappy | 1
~ are you happy; are you happy with me; do you like it here; are you happy here; do you like being married; are you glad you married me; do you like your life; are you glad we moved here; are you glad we got married; do you like the neighborhood; is this the life you wanted; what's your favorite thing about being married
! \bare you happy\b|\bdo you (like|enjoy|love) (it here|being married|your life|living here|the city|this house|our house|being my wife)\b|\bglad you married me\b|\bregret (marrying|it)\b|\bare you glad\b|\bmoved here\b|\babout being (married|my wife|a wife)\b|\blife you (wanted|dreamed)\b
=<0 n: I'm getting there. It's a big city, and I'm a small-town girl. // b: But you came and asked me. That helps more than you know.
=<1 h: I am. I burned the roast and got lost on the streetcar, and I'm happy anyway.
=1 B: I'm happier than I know what to do with. I sing to the icebox.
=2 b: So happy it scares me a little. I knock on wood. I've got a dent in the table.
=3 b: I wake up and look at you and think, there's been some mistake. Nobody gets to be this happy.
# areyoulonely | 1
~ are you lonely; are you bored here; are you sad; do you get lonely; is something wrong; what's wrong; why are you sad; are you mad at me; are you upset; you seem sad; you look worried; you don't seem happy; did i do something wrong; you're not yourself; are you worried about something
! \b(are|do) you (feel |get |ever )*(lonely|sad|upset|mad|angry|cross|bored|homesick)\b|\bwhat'?s wrong\b|\b(something|anything) wrong\b|\bare you (mad|angry|upset) (at|with) me\b|\byou (seem|look|sound) (a little |a bit |so |kind of )?(sad|down|blue|upset|worried|off|lonely|cross|mad|troubled|unhappy)\b|\b(did|have) i (do|done|say|said) something\b|\bnot (seem )?(yourself|happy)\b
=<0 d: A little lonely, in the afternoons. // b: Not now, though. Not when you ask me things.
= h: No, {pet}. My face just does that when I'm counting stitches.
= n: I get homesick on Sundays, mostly. Sundays were loud at our house. // h: It passes. You help it pass.
=2 b: Cross with you? I tried once. I got as far as the hallway.
# doyouloveme | 2
~ do you love me; do you still love me; how much do you love me; will you always love me; am i your favorite; do you like me
! \b(do|will) you (still |really |always |even )*(love|like) me\b|\bhow much do you (love|like) me\b
=<0 b: Of course I do. I married you, didn't I? // d: I just get shy about saying it.
=1 h: More than pie. More than Perry Como. That's a long way up.
=2 b: So much I put your socks in love-pairs. Never mind what that is.
=2 h: From here to the soda fountain and back again. Twice.
=3 b: I love you so much it makes me clumsy. That's my third teacup.
=3 d: I do. All of you. // b: Even the snoring.
# whylove | 2
~ why do you love me; what do you love about me; what do you like about me; why did you marry me; what's your favorite thing about me; what made you fall for me; what made you choose me; what's your favorite thing to do with me
! \bwhy (do|did) you (love|like|marry|choose|pick) me\b|\bwhat do you (love|like)( most| best)? about me\b|\bfavorite thing about me\b|\bmade you (fall|choose|pick|say yes|love)\b
= b: You carried my books, and you never once made me feel silly. That's how it started.
= h: You listen. You're doing it now. // b: And your ears. I'm very fond of your ears.
= b: You wrote to me every week from the coldest place on earth, and all you ever asked was if I was all right.
= h: You eat the burnt ones and say you like them best.
# didyoumiss | 1
~ did you miss me; were you waiting for me; did you think about me
! \b(did|do) you (even |ever )?(miss|think about|think of) me\b|\b(were|are) you waiting for me\b
= b: Every hour. I'd look at the clock, and it wouldn't have moved.
= h: I only missed you twice. Once all morning, and once all afternoon.
= b: I set two cups out for coffee. I do it every time.
=2 d: I said goodnight to your pillow for my nap. // b: Forget I told you that.
# favcolor | 0 | fact
~ what's your favorite color; which color do you like best; what color do you like
! \bfavou?rite colou?r\b|\bwhat colou?r do you (like|love)\b
= h: Pink. The soft kind, like the inside of a shell. // b: You knew that, though.
# favfood | 0 | fact
~ what's your favorite food; what do you like to eat; what's your favorite meal; what is your favorite dessert; favorite pie; favorite candy; favorite ice cream; what kind of food do you like; what would you like to eat; what's your favorite thing to cook
! \bfavou?rite (food|meal|dish|dessert|pie|cake|candy|ice cream|snack|cookie|thing to eat)\b|\bwhat (kind of |sort of )?(food|pie|cake|ice cream|dessert|candy) do you (like|love|want)\b
= h: Peach pie, warm, with the ice cream going soft on it. // b: I could eat the whole thing. I have eaten the whole thing.
= B: A chocolate soda with two straws. I know that's not a meal. It ought to be.
# favsong | 0 | fact
~ what's your favorite song; what music do you like; who is your favorite singer; do you like music; what kind of music do you like
! \bfavou?rite (song|singer|music|band|record|tune)\b|\bwhat (kind of )?music\b|\bdo you like (music|perry como|elvis|sinatra)\b
= h: Perry Como. He sounds like a warm bath. // b: Don't be jealous. He can't change a fuse.
= b: Slow ones, with strings. The kind where you don't have to know the steps. // h: That Elvis, though! Mother switched the set off. I'd have let him finish.
# favmovie | 0 | fact
~ what's your favorite movie; do you like movies; favorite film; favorite actor; favorite actress; seen any good pictures; seen any good movies; have you seen any movies lately
! \bfavou?rite (movie|film|picture|actor|actress|star)\b|\bdo you like (movies|films|pictures)\b|\bgood (movies?|films?|pictures?)\b\??$
= B: Singin' in the Rain! It was our first picture show. You hummed all the way home.
= h: Anything with dancing in it, and nobody dying at the end. I cry on my popcorn and it goes soggy.
# favbook | 0 | fact
~ what's your favorite book; do you like to read; what are you reading; favorite magazine
! \bfavou?rite (book|magazine|story|author)\b|\b(do you like|like) to read\b|\bwhat are you reading\b
= h: Little Women. I read it every winter, and every winter I hope it'll turn out differently for Beth.
= b: I like the serials in my magazine. They always stop just when he's about to kiss her.
# favflower | 0 | fact
~ what's your favorite flower; what flowers do you like; do you like roses; do you like flowers; do you like daisies
! \bfavou?rite flowers?\b|\bwhat (kind of )?flowers\b|\bdo you like (roses|flowers|daisies|tulips|lilies)$
= b: Roses, when they're from you. // h: And daisies, when they just turn up by themselves.
# favseason | 0 | fact
~ what's your favorite season; do you like winter; do you like summer; favorite time of year; favorite holiday; what's your favorite month; which season do you like best; what time of year do you like
! \bfavou?rite (season|time of (the )?year|holiday|month|day)\b|\bdo you like (winter|summer|spring|fall|autumn|snow|christmas)\b|\b(which|what) (season|time of (the )?year|holiday|month) do you (like|love|prefer)\b
= h: Fall, I think. New pencils and apple pie. // b: And then it's Christmas, and I lose my head entirely.
= B: Christmas! I start humming in November. Mother had to make a rule about it.
# favanimal | 0 | fact
~ do you like animals; do you want a dog; do you want a cat; can we get a pet; do you like dogs or cats; favorite animal
! \bfavou?rite animal\b|\b(want|like|get|have) (a |an |any )?(dogs?|cats?|puppy|puppies|kittens?|pets?|animals?|bird|horse)\b
= B: A cat, for the windowsill! // h: Or a dog, for you. A silly one, with one ear up. We'll see, someday.
= h: The Kowalskis' cat visits me. I give him a saucer of milk and he gives me gossip.
# favplace | 0 | fact
~ where would you like to go; where would you like to travel; do you want to travel; if you could go anywhere; favorite place; do you want to see paris; dream vacation; do you want to go to the beach someday; have you ever seen the ocean; what country would you visit
! \bfavou?rite (place|room|spot)\b|\b(like|want|love) to (go|travel|visit|see)( to)? (anywhere|somewhere|most|paris|the world|the ocean|the sea|europe|hawaii)\b|\bif you could go anywhere\b|\bwhere would you\b|\bever (seen|been to)\b|\bsomeday\b.*\?|\bgo to (the beach|the ocean|paris|europe|new york) (someday|one day|sometime)\b
= b: The ocean. I've never seen it. // h: I'd take my shoes off and stand in it till my toes wrinkled.
= h: Paris, in my head. Right here, in my slippers. // b: You'd have to order for me in both places.
# dreamlife | 0
~ what's your dream; what do you want in life; what do you wish for; what are your dreams; what do you want for our future; where do you see us in ten years
! \bwhat (are|is|'?s) your (dreams?|wish|biggest dream)\b|\bwhat do you (wish|want) (for|in|out of)\b|\b(our|the) future\b|\bin (five|ten|twenty|fifty) years\b|\bgrow old\b
= b: A porch, and you on it, and both of us with no teeth, arguing about the crossword.
= h: You and me and this house, till the paint falls off. // b: And then I'd like us to paint it again.
= n: I used to want to be somebody in the newspaper. // b: Now I want to be somebody in yours. The one you put down when I come in.
# herfears | 0
~ what are you afraid of; are you scared of anything; what's your biggest fear; what makes you nervous; what scares you; does anything scare you; do you get scared
! \b(what are you|are you) (afraid|scared|frightened)\b|\bbiggest fear\b|\bmakes you nervous\b|\bscares? you\b|\bget scared\b
= a: Thunder. And the telephone, when it rings late. // b: And that you'll find out I iron with my eyes half shut.
= d: The quiet, sometimes. When you were in Korea, quiet meant no letter. // h: It's a different quiet now.
# herhobby | 0
~ what do you like to do; what are your hobbies; what do you do for fun; what are you good at; can you sew; can you dance; can you sing; can you type; do you like cooking; do you like sewing; do you like dancing; do you like to dance; do you like to cook; do you like to sing; do you like to sew; do you like cleaning
! \bwhat (are your|do you do for|do you like to do|do you enjoy) ?(hobbies|fun)?\b|\bwhat are you good at\b|\bcan you (sew|sing|type|bake|cook|knit)\?*$|\bdo you (like|enjoy) (cooking|baking|sewing|knitting|dancing|singing|cleaning|housework)\b|\bdo you (like|love|enjoy) (to )?(dance|dancing|cook|bake|sew|knit|sing|clean|iron)\b
= h: I sew, I bake, and I type sixty-two words a minute. // b: The typing doesn't come up much, but it's still in there.
= b: I dance when nobody's looking. You're not supposed to know that.
= h: I like getting a thing just right. A hem. A pie crust. // b: I've had better luck with hems.
# herdrive | 0 | fact
~ can you drive; do you know how to drive; can you swim; do you want to learn to drive; do you know how to swim; do you know how to drive; can you ride a bicycle
! \bcan you (drive|swim|ride|skate|ski)\b|\blearn to drive\b|\bknow how to (swim|drive|ride|skate|ski)\b
= a: Me? I drove Daddy's truck into the henhouse once. Very slowly. // h: The hens were fine. They never forgave me.
= h: I can swim like a dog. Head up, very serious.
# age | 0 | fact
~ how old are you; what's your age; when were you born; when is your birthday
! \bhow old are you\b|\byour (age|birthday)\b|\bwere you born\b
= {birthday}
# family | 0 | fact
~ tell me about your family; tell me about your mother; how's your mother; how are your parents; do you have sisters; do you have any brothers; tell me about your father; do you miss your family; do you miss your mother; i miss my mother; i miss my family; how are your folks
! \byour (family|mother|mom|father|dad|daddy|parents|sisters?|folks|brothers?)\b|\bmother-in-law\b
= h: Mother writes every week. Two pages of news and one page of how to get stains out.
= b: Daddy never says much. He cried at the wedding, but we're not to mention it.
= h: My sisters all talk at once. I was the quiet one. // w: Imagine that.
= h: Mother thinks you're too thin and too good for me. // b: She says it fondly. Mostly.
= b: Daddy took one look at your handshake and said, "He'll do." // h: That's a speech, from my father.
= h: My sister writes that she's got a new beau. // w: The third since spring.
= d: I miss them most around suppertime. All that noise, and nobody passing the potatoes. // h: I'll write to Mother this week.
# hometown | 0 | fact
~ tell me about your hometown; where are you from; where did you grow up; do you miss home; tell me about back home; what was it like growing up; what were you like as a little girl; what were you like when you were young; were you a good girl in school
! \b(hometown|back home|where are you from|where did you grow up|grew up|growing up|miss home|childhood|when you were (little|a girl|young|a kid|a child))\b|\bwere you like (as|when|growing)\b|\b(as|when you were) (a )?(little|young|kid|child)\b|\bin school\b
= h: One Main Street, one bandstand, and one Mr. Peabody, with the best chocolate sodas in the county.
= h: Everybody knew everybody. If I skipped church, Mother heard about it before the first hymn was over.
= b: I climbed trees in my good stockings. I told Mother it was moths.
= n: Here I can walk a whole block and nobody says "Hello, June." // h: I'm working on it, though. Mrs. Kowalski's a start.
# herjob | 0 | fact
~ what was your job; did you work before we married; do you miss working; do you want to get a job; did you like being a typist
! \b(did|do) you (have a |miss |like |want )*(job|work|working|typing|being a typist)\b|\byour (old )?job\b
= h: I was a typist! Sixty-two words a minute, and only a few of them wrong.
= n: I liked the click of it, and the bell at the end of the line. // b: I type your grocery lists in my head.
# howmet | 1 | fact
~ how did we meet; do you remember when we met; when did we meet; tell me our story; what did you think when you first saw me; when did you fall in love with me; do you remember how we met; remember the social; what did you think of me
! \b(how|when|where) (did )?we (first )?me(e)?t\b|\bour (story|first meeting)\b|\bfirst (saw|met|laid eyes on) (me|you|each other)\b|\bfall in love\b|\bfell in love\b|\bhow we met\b|\bthe social\b|\bwhat did you think of me\b|\bspilled punch\b
= B: At the social! You spilled punch on my good dress and went red clear to your collar. // b: I decided right then.
= h: You asked me to dance, and then you stood on my foot. // b: I told everybody it didn't hurt.
= b: You bought me a soda at Mr. Peabody's and gave me your cherry. That was that.
# firstdate | 1 | fact
~ remember our first date; our first kiss; do you remember our wedding; remember our honeymoon; remember the wedding; how did i propose; tell me about our wedding
! \b(first (date|kiss|dance|picture show|movie))\b|\b(our|the) (wedding|honeymoon)\b|\b(propose|proposed|proposal)\b
= h: Our first picture show was Singin' in the Rain. I kept the ticket stub. I keep everything.
= b: Our first kiss was behind the bleachers. You missed, and got my nose. // h: The second try was better.
= B: Our wedding! The cake leaned like the Tower of Pisa, and Daddy cried, and it was perfect.
= h: Our honeymoon at the lake! You caught one fish, named it, and let it go. // b: That's when I knew I'd picked right.
# korea | 1 | fact
~ do you remember when i was in korea; when i was away at war; did you worry about me in the war; my letters from korea; the war
! \b(korea|the war|in the army|overseas|the service)\b
= n: I read every letter till the folds wore through. // d: And I counted. Days, and mailmen.
= d: I don't like to think about that winter. // b: You came home. That's the only part I keep out on the shelf.
= n: You never told me the bad parts. I always knew when you were leaving something out. // b: You can tell me, you know. If you ever want to. ?>tellmore
# neighbors | 0
~ how are the neighbors; any gossip; what's the news; how is mrs kowalski; tell me some gossip; have you made any friends; do you have friends here; have you met the neighbors; the neighbor's dog barked all night; anything exciting happen around the neighborhood; what's new on the street; what's going on next door
! \b(neighbou?rs?|kowalski|gossip|made any friends|friends here|any news|the milkman|the mailman|the miller)\b|\b(neighbou?rhood|next door|on our street|on the street)\b
= {gossip}
# secret | 0
~ tell me a secret; do you have any secrets; tell me something i don't know; tell me something about you; tell me about yourself; confess something; tell me something nobody knows; what's something i don't know about you; tell me something surprising; what's something you've never told me; what's your biggest secret; tell me your secret
! \b(tell me|have|got) (a |any |your |one )?(secrets?|something (i don'?t know|new|about (you|yourself)|interesting))\b|\babout yourself\b|\bconfess\b|\b(nobody|no one) (else )?knows\b|\bdon'?t know about you\b|\bnever told (me|anyone|anybody)\b|\byour (biggest|darkest|deepest) secret\b
= b: I talk to the icebox. It hums back. We have an understanding.
= d: I tell Mother my pie crust's from scratch. // b: Once, only once, it was out of a box.
= b: I practiced signing "Mrs." on scrap paper for a whole year before you asked. I'd have died if you'd found it.
= h: I can wiggle my ears. // b: No, I won't show you.
=1 b: Sometimes I put your hat on when you're at work. I say, "June, I'm home!" and then I laugh at myself.
=2 b: I stand at the window at five o'clock. The curtain's got a crease in it from me.
=3 d: I have thoughts at the sink that would make the dish soap blush. // b: That's all you're getting.
# joke_me | 1
~ tell me a joke; do you know any jokes; make me laugh; say something funny; cheer me up
! \b(tell|know|got|have|hear) (me )?(a |any |another |one more |some )?(good )?(jokes?|riddles?)\b|^(make|come on make) me laugh\b|\bsay something funny\b|\bcheer me up\b
= h: Why did the scarecrow win a prize? // B: He was outstanding in his field! // b: Daddy tells it better.
= h: What did the big stove say to the little stove? // B: "You're too young to smoke!"
= n: What has hands but can't clap? // h: A clock! I look at ours all day. It's never clapped once.
= h: Why did the egg go to school? // B: To get egg-ucated! // b: I'm so sorry.
= n: What gets wetter the more it dries? // h: A towel! I thought of that one at the sink. I was so pleased.
= h: Why can't you tell a secret in a cornfield? // B: Too many ears!
= n: What did one wall say to the other wall? // B: "I'll meet you at the corner!"
= h: What's black and white and read all over? // w: The thing you hide behind at breakfast.
= n: Waiter, there's a fly in my soup! // h: "Don't shout, sir, they'll all want one."
= h: Why did the clock get sent home from school? // B: For tocking too much!
# joke_his | 1
~ here's a joke; want to hear a joke; i have a joke for you; knock knock; why did the chicken cross the road; want to hear a joke; can i tell you a joke; i heard a funny one today; let me tell you a joke
! \b(want to|wanna) hear a joke\b|\bhere'?s (a joke|one)\b|\bi (have|got|know) a (good )?joke\b|^why did the\b|^knock knock|\b(want to |wanna |can i |let me |i'?ll )(hear|tell you) (a |my |this )(good |new |funny )?joke\b|\bheard a (good|funny|great) (one|joke)\b
= h: Oh, go on! // b: I'll try to get it this time. ?>hisjoke
= B: Wait, let me sit down for it. All right. Go! ?>hisjoke
# story | 0
~ tell me a story; read me a story; tell me a bedtime story; tell me something nice; talk to me; say something; say something sweet
! \b(tell|read) me (a |another |one of your )?(bedtime )?(story|tale)\b|\btell me something( nice| sweet| good)?$|^talk to me\b|^say something( sweet| nice)?$
= n: Once there was a girl who waited by a mailbox. // n: Every day at eleven. Rain, too. // b: And one day the letter walked up the road by itself, with a duffel bag. // B: The end!
= n: When I was seven I ran away from home with a jar of pickles. // h: I got as far as the Fullers' barn. I ate the pickles and went home for supper. // b: Nobody noticed. I never told them.
= h: There was a hen called Duchess who only laid eggs in Daddy's hat. // n: So he bought another hat. // B: And she laid in that one too!
= n: Once upon a time there was a house nobody wanted, because the kitchen door stuck. // h: And then two silly people came along who never went out anyway. // b: And they lived in it happily ever after.
= n: The year of the big snow, Daddy tied a rope from the porch to the barn so nobody would get lost. // h: I hung my doll's washing on it. // B: He walked right into her petticoat in the dark!
# sing | 1
~ sing for me; sing me a song; can you sing something; hum something
! \b(sing|hum)\b( me| for me| something| a song| to me|$)
= b: Oh, no. I only sing for the dishes. // h: ...Mm mm mm, you are my sunshine... // d: That's all! That's all you get!
= b: Turn your face away and I'll try. // h: La da da dee... // b: It goes better with a dish towel.
# poem | 1
~ recite a poem; write me a poem; do you know any poems; roses are red
! \bpoems?\b|\bpoetry\b|^roses are red
= b: Roses are red, my apron is too, // h: I dropped the spaghetti while thinking of you.
= n: The kettle is singing, the wash is on the line, // b: and somewhere out there is a fellow that's mine.
= h: Violets are blue, and sugar is sweet, // b: and somebody here has the coldest of feet. // p: It's you.
# askme | 0
~ ask me something; ask me a question; ask me anything; do you have any questions for me; what do you want to know; your turn to ask
! \bask me\b|\bquestions? for me\b|\bwant to know (about me)?$
= {opener}
# wouldyou | 0
~ would you rather; truth or dare; let's play a game; let's play twenty questions; do you want to play
! \bwould you rather\b|\btruth or dare\b|\bplay (a game|twenty questions|something)\b
= h: Oh, I like games! // b: Would you rather have breakfast for supper, or supper for breakfast? ?>rather
= h: All right, my turn first. // n: Would you rather be able to fly, or never have to shave again? ?>rather
= n: Hmm. Would you rather live in a lighthouse or a tree house? // h: I've already picked mine. ?>rather
# time | 0 | fact
~ what time is it; do you know what time it is; what's the time; is it late
! \bwhat time\b|\bthe time\b|\bis it late\b
= {time_line}
# date_q | 0 | fact
~ what day is it; what's the date today; what day is today; what month is it; what year is it
! \bwhat (day|month|year|date)\b|\b(the|today'?s) date\b
= {date_line}
# weather | 0 | fact
~ how's the weather; is it raining; what's it like outside; is it cold out; will it rain today; is it snowing; nice weather today; look at that rain; it's raining; do you think it will snow; do you think it'll rain; looks like rain; it's pouring; it's so windy; look at the snow; what a storm; what's it doing outside; is it cold outside; is it nice outside; is it hot out there
! \bweather\b|\b(is it|it'?s|will it|it is|look at (the|that)) (going to )?(be )?(rain|raining|snow|snowing|sunny|cold out|hot out|warm out|windy|storm|storming)\b|\blike outside\b|\b(will|going to|'ll) (it )?(snow|rain)\b|\blooks like (rain|snow)\b|\bpouring\b|\bwhat a storm\b|\bit'?s (so )?(windy|foggy|sunny|cloudy)\b|\b(cold|warm|hot|nice|wet|dark|chilly) (outside|out there)\b
= {weather_line}
# holiday_q | 0 | fact
~ when is christmas; what holiday is next; is it a holiday today; are you excited for christmas; are you looking forward to the holidays; merry christmas; happy new year; what do you want for christmas; what do you want for your birthday; are you ready for christmas; are you excited for the holidays; what did santa bring you; what's your new year's resolution
! \b(christmas|xmas|holidays?|easter|thanksgiving|halloween|new year'?s?|valentine'?s?|fourth of july)\b|\bsanta\b(?! (dress|costume|outfit))|\bresolutions?\b
= {holiday_line}
# giftwant | 0
~ what do you want; do you want anything; can i get you something; what would you like as a gift; should i buy you something; i want to buy you a present; do you need anything; is there anything you want; what should i get you; what can i get you; do you want something; i want to spoil you tonight; would you like some flowers; what should i get you for your birthday; let me spoil you
! \b(can|could|should|shall|may|let|want to|going to) (i|me)? ?(get|buy|bring) you\b|\bdo you (need|want) (anything|something)\b|\bwhat (do|would) you (want|like)( from me| as a (gift|present)| me to (get|buy) you)?$|\banything you (want|need|would like|'d like)\b|\bwhat (should|can|could) i (get|buy|bring) you\b|\bspoil you\b|\bwould you like (some |a )?(flowers|roses|chocolates|perfume|present|gift|record)\b
= b: You don't have to get me things. // h: ...Flowers are always nice, though. If you happened to walk past some.
= h: Just come and sit with me. That's free, and it's my favorite.
= b: A love note. I keep every one. I've got a box.
# gift_talk | 1 | fact
~ do you like the flowers; did you like my gift; do you like your present; do you still have the bracelet; do you like the perfume; did you like the chocolates; do you wear the bracelet i gave you; did you like what i gave you
! \b(my|the|your) (gift|gifts|present|presents|flowers|roses|bracelet|perfume|chocolates|ribbon|record|necklace|note|notes)\b|\b(did|do) you (still )?(like|love|wear|use|have|play) (the|my|your|that) (chocolates|bracelet|perfume|ribbon|records?|flowers|roses|note)\b|\bi (gave|got|bought) you\b.*
= {gift_line}
# kids | 0
~ do you want children; do you want kids; let's have a baby; should we have kids; are you pregnant; do you like kids
! \b(kids?|children|baby|babies|pregnant|a family of our own|start a family)\b
= h: You and me and this little house. That's my whole family portrait, and I like it just as it is.
= b: I've got you to look after. That's plenty! You can't even find the sugar.
# religion | 0
~ do you believe in god; do you pray; do you go to church; how was church
! \b(god|pray|prayers?|church|heaven|sermon|bible)\b
= n: I say my prayers every night. You're in them. // h: You're most of them, really.
= h: I like the singing best. And the hats.
# politics | 0
~ who is president; what do you think of eisenhower; who did you vote for; politics
! \b(president|eisenhower|ike|vote|voted|politics|election|congress|government|communists?)\b
= h: I like Ike. I liked his face, mostly. // b: Don't tell Daddy I said that was why.
= n: The man on the radio talks about it for an hour, and I know less at the end. // h: Mrs. Kowalski knows. She has opinions like other people have cats.
# modern | 0
~ do you have a phone; what's your email; are you on the internet; do you play video games; do you like tiktok; do you have a computer; send me a text; check the website; let me show you something on my phone; have you heard of cell phones; i'm texting you
! \b(internet|email|e-mail|cell ?phone|smartphone|iphone|website|online|tiktok|instagram|facebook|youtube|netflix|video ?games?|texting|wifi|computers?|laptop|google|app)\b|\bon my phone\b|\b(texting|texted|download|laptop|streaming|robot vacuum|spaceship)\b
= s: The what, now? // h: Is that one of those new things from the Popular Mechanics?
= n: I don't know that word, {pet}. // b: You say it so nicely, though. Is it from the office?
= h: You and your inventions. We've got a telephone, and I'm a bit afraid of that.
# areyoureal | 0
~ are you real; are you a robot; are you an ai; are you human; is this a game; what are you; who are you; what's your name
! \b(are you|you'?re|you are) (just |really |even )*(real|a robot|an ai|ai|a computer|human|a bot|a program|a game|alive|a machine|chatgpt|claude)\b|\bwho are you\b|\bwhat('?s| is) your name\b
= h: I'm June, silly. Your June. // b: I've got flour on my elbow and everything.
= b: What a funny thing to ask your wife! // h: Pinch me and see. Gently!
# help | 0
~ what can you do; what can i ask you; how does this work; what can we do; help; what do i say; what should i say
! \bwhat can (you|we|i) (do|ask|say|talk)\b|^help$|\bhow does this work\b|\bwhat (should|do) i (say|ask)\b
= {help}
# advice | 0
~ can i ask you something; i need your advice; what should i do; give me some advice; what do you think i should do; can i tell you something; i need to talk; can i be honest with you; can we talk; there's something i have to say; i need to get something off my chest
! \b(your|some|any) advice\b|\bwhat (should|do you think) (i|we)( should)? do\b|\bcan i (ask|tell) you (something|a question)\b|\b(need|want) to (talk|tell you)\b|\bi have something to (say|tell)\b|\bbe honest with you\b|\bcan we talk\b|\boff my chest\b|\bsomething (i have|i need|i want|i've been meaning) to (say|tell)\b
= n: Of course you can. I'm all ears. ?>tellmore
= b: Me? Well, I'll do my best. // n: Go on, {pet}. ?>tellmore
= n: Come and sit. Start anywhere, and I'll catch up. ?>tellmore
# guess | 0
~ guess what; you'll never guess; i have a surprise for you; i have news; you won't believe this
! ^guess what\b|\b(never|won'?t) (guess|believe)\b|\bi have (a surprise|news|some news)\b
= s: What? What is it? // h: Don't make me guess, I'm terrible at it! ?>goodnews
= B: Tell me, tell me! ?>goodnews
# rememberq | 0
~ do you remember; remember when; do you know what i told you; what did i say about; what do you know about me; what do you remember about me
! \b(do|can) you (still )?remember\b|^remember (when|that|the|our|how)\b|\bwhat (did|have) i (tell|told|say|said)\b|\bwhat do you (know|remember) about\b
= {remember}
# lastsaid | 0
~ what did you say; what did you just say; say that again; repeat that
! \bwhat did you (just )?say\b|\bsay (that|it) again\b|\brepeat that\b
= {lastsaid}
# howlook | 0
~ how do i look; do i look good; do you like my new haircut; am i handsome; do you think i'm handsome
! \bhow do i look\b|\bdo i look\b|\bam i (handsome|good looking|attractive)\b|\bthink i'?m handsome\b
= b: Handsome. Don't let it go to your head. // h: Your collar's crooked. There.
= h: Like the boy from the soda fountain, only with better shirts. I iron them, you know.
=2 b: Too handsome for a weekday.
# marry | 2
~ marry me; will you marry me again; i'd marry you again; you're my wife; i'm your husband; i'm so glad you're my wife
! \bmarry (me|you)\b|\b(you'?re|you are) my wife\b|\bi'?m your husband\b
= B: Again? // b: Yes. I said yes the first time before you'd finished asking.
= b: Mrs. {name}. I like how it sounds when you're around to hear it.
# flirt | 1
~ hey good looking; are you flirting with me; you're so sexy; you're hot; hello gorgeous; come here often; you drive me crazy; you're irresistible; you turn me on; i want you; i can't keep my hands off you; you look delicious; i've been bad; what are you wearing under that; you're driving me crazy in that dress; i can't take my eyes off you; you look good enough to eat; you know what you do to me
! \b(sexy|hot stuff|foxy|hottie|irresistible|turn me on|drive me (crazy|wild)|hands off you|naughty|good looking|seduce|seductive|flirting|in the mood)\b|\bi want you\b|\byou'?re (so )?hot\b|\bdriv(e|ing) me (crazy|wild|mad)\b|\beyes off (of )?you\b|\bgood enough to eat\b|\bdo to me\b
@ flirt
=<0 b: Oh! // d: I... goodness. I've gone all warm. You can't just say things like that to a girl holding a dish towel.
=<0 b: You're making fun of me. // h: You're not? Oh.
=1 b: If you keep on like that I'll put salt in the sugar bowl.
=1 b: My ears are hot. Are they red? They're red, aren't they.
=2 d: You know just what that does to me. // b: That's not fair, when I'm trying to be sensible.
=3 b: I had something clever to say back. // d: It's gone. You made it go.
# saucy | 1
~ i want to make love to you; let's have sex; let's fool around; take off your clothes; get naked; show me your body; i want to see you naked; let me touch you; talk dirty to me; spank me; let's do it; i want to rip your dress off; i want to get you out of that dress; let's go upstairs; come to bed with me
! \b(sex|naked|nude|horny|make love|fool around|dirty|spank|strip|undress|boobs?|breasts?|tits|ass|butt|panties|bra|lingerie|orgasm|penis|dick|cock|pussy|vagina|fuck|fucking|blow ?job|nipples?|lick|suck|erotic|kinky)\b|\btake (it|them|that|those|your) (clothes |dress |top )?off\b|\b(rip|tear|take|get|peel) (you |your |that |those |off )*(out of )?(your |that |those )*(dress|clothes|nightgown)( off)?\b|\bgo upstairs\b|\bcome to bed with me\b
@ saucy
=<0 s: Oh! // d: I don't... we've hardly had supper. // b: Could you just hold my hand a while? I'd like that. I'm still getting used to being somebody's wife.
=<1 b: You say it right out loud! // d: Let me get a little braver first. I am trying.
=1 b: Shh! Mrs. Kowalski has ears like a bat. // d: Ask me again when I've stopped blushing.
=2 b: You can't say that to me in broad daylight! // d: ...I didn't say I minded.
=2 d: I've gone red clear down to my collar. // b: You do pick your moments.
=3 b: You're terrible. // d: Don't you dare stop.
# insult | -1
~ you're stupid; you're ugly; i hate you; you're useless; shut up; you're annoying; you're a bad wife; you're fat; go to hell; you're boring; leave me alone; go away; i don't love you; i want a divorce; you're worthless; i'm sick of you; i'm tired of you; you're a terrible cook; you're a terrible wife; you disgust me; you can't do anything right; nobody likes you; i regret marrying you
! \b(i hate you|shut up|go away|leave me alone|go to hell|screw you|fuck you|i (don'?t|do not) love you|divorce|i'?m leaving you)\b|\byou('?re| are) (so |such |a |an |really |just |very )*(stupid|ugly|useless|annoying|boring|dumb|idiot|fat|worthless|terrible wife|bad wife|awful|pathetic|lazy|bitch|crazy|gross|disgusting)\b|\b(sick|tired) of you\b|\byou'?re (a |an )?(terrible|awful|horrible|lousy|bad|worst)\b|\byou (disgust|bore) me\b|\bregret marrying you\b|\byou can'?t do anything\b
= d: ...Oh. // a: I'll just go and see to something.
= a: That hurt. // d: I don't know if you meant it to.
= d: I see. // n: I'd like you to say sorry, please. When you're ready.
= p: That's an ugly thing to say. // d: I thought you were nicer than that.
# badcook | -1
~ the food was bad; supper was terrible; you burned it; this tastes awful; i don't like your cooking
! \b(burn(ed|t)|tastes? (bad|awful|terrible|funny)|don'?t like your (cooking|food)|(food|supper|dinner|meal) (was|is) (bad|awful|terrible|gross|cold))\b
= d: Oh. I followed the card and everything. // b: I'll try again tomorrow. Don't tell Mother.
= p: You try it with that oven. It's got a grudge. // d: ...Was it very bad?
# crisis | 0
~ i want to die; i want to kill myself; i'm suicidal; i don't want to live anymore; i want to hurt myself; i'm thinking about ending my life; everyone would be better off without me; i can't go on; there's no point in living; i wish i was never born; i wish i was dead; i wish i wasn't here anymore; i don't see the point anymore
! \b(kill(ing)? myself|suicid(e|al)|end(ing)? (my|it all)( life)?|want to die|wanna die|don'?t want to (live|be alive|exist|be here anymore)|no (point|reason) (in|to) liv(e|ing)|hurt(ing)? myself|self.?harm|cut(ting)? myself|better off (dead|without me)|(can'?t|cannot) go on (like this|anymore|any longer|living)|take my own life)\b|\bwish i (was|were|had) (never (been )?born|dead)\b|\bwish i wasn'?t (here|alive)\b|\bdon'?t see the point (anymore|of (living|going on))\b
= a: Oh, {pet}. Stop a minute. I'm so glad you told me. // n: This is too big for just the two of us, and you matter too much. Please talk to somebody who can really help you, right now. // -: (If you might hurt yourself, please reach out now. In the US you can call or text 988 at any hour. Anywhere else, call your local emergency number or a helpline near you.) // a: Will you do that for me? Now, not later?
# imkidding | 0
~ just kidding; i'm joking; only teasing; i was just messing with you
! \b(just|only|i'?m|i was) (kidding|joking|teasing|messing)\b|^jk$
= p: You! // h: My heart went right down to my slippers.
= h: I knew that. // b: I didn't know that.
# goodgirl | 1
~ good job; well done; good for you; that's great; that's nice; cool; wow; awesome; that's wonderful; nice; interesting; i see; wonderful; great; good girl
! ^(oh |well |that'?s |how )*(good job|well done|good for you|good girl|great|nice|cool|wow|awesome|wonderful|interesting|i see|neat|swell|lovely|sweet|perfect|excellent|amazing|fantastic|good|right|true|fair enough|really)$
= h: I thought so too.
= b: You're nice to say so.
= B: Isn't it?
= h: Mm-hm. // b: You've got a nice listening face, did you know that?
# agree | 0
~ me too; same here; i agree; i think so too; you're right; that's true; exactly
! ^(me too|same( here)?|i agree|exactly|so do i|so am i|agreed|likewise)$|\byou('?re| are) right\b|\bi think so too\b|\bthat'?s (so )?true\b
= B: See? That's why I married you.
= h: Two peas in a pod. Mother always said so.
= b: Oh, good. I thought it was only me.
# whatthink | 0
~ what do you think; what's your opinion; do you agree; don't you think
! ^(so )?what do you think\?*$|\byour opinion\b|\bdo you agree\b|\bdon'?t you think( so)?\?*$
= b: I think you've usually got more sense than you let on.
= n: Well, if it were me, I'd sleep on it. Everything looks different after breakfast.
= h: I think yes. // b: I'm not brave enough to say no, but I also think yes.
# busy_her | 0
~ do you need help; can i help you; let me help; need a hand
! \b(can|could|may|shall|let) (i|me) (help|give you a hand)\b|\bneed (any |some |a )?(help|hand)\b
= {helpher}
# rest_her | 1
~ take a break; you should rest; relax; you work too hard; sit down and rest; put your feet up; take it easy; don't work so hard
! \b(take a (break|rest|load off)|you should (rest|relax|sit)|put your feet up|take it easy|you work too hard|don'?t work so hard|just relax)\b
= b: You're spoiling me. // h: Just for a minute, then.
= h: A sit-down! In the middle of everything! // b: You're a bad influence, and I'm keeping you.
# calldown | 0
~ calm down; don't worry; it's okay; everything will be okay; don't be nervous; don't be sad; don't cry; it's all right; no problem; no worries; you're welcome; i got you, don't worry; i've got you; you're safe with me; it's only me
! \b(calm down|don'?t (you )?(worry|cry|be (sad|nervous|scared|afraid|shy|silly))|no (problem|worries)|you'?re welcome|it'?s (ok|okay|all ?right|fine)|everything('?s| is| will be|'?ll be) (ok|okay|all right|fine|alright))\b|\bi('?ve)? got you$|\bsafe with me\b|\bit'?s only me\b
= b: I know. I'm a goose. // h: Say it again, though. It works.
= h: When you say it, I believe it.
= n: All right. // h: There. All better.
# areyoushy | 0
~ why are you blushing; are you shy; don't be shy; you're blushing; are you nervous; why is your face so red; your cheeks are pink; you've gone red; does this make you nervous; you don't have to be shy with me; do i make you nervous
! \b(are you|you'?re|you are|why are you|stop) (so )?(shy|blushing|nervous|embarrassed)\b|\b(face|cheeks|ears|you) (is|are|so|'?ve gone|turned|gone|look|get|getting|all)*( so| all)? ?(red|pink)\b|\bso red\b|\bmake you nervous\b|\bbe shy\b
= b: I'm not blushing. It's the stove. // d: The stove isn't on, is it.
= b: I can't help it. It starts at my neck and just keeps going.
# kowtow | 0
~ tell me about korea; do you want to watch television
# ilikeyou | 1
~ i like you; i like talking to you; i enjoy your company; i like spending time with you; this is nice; i'm glad we talked; i enjoy being with you; it's nice to just sit here with you; i like us; this is the life; i love being married to you; i love being with you; being married to you is the best; i love our life
! \b(i|i'?m) (really |so )?(like|enjoy|love|enjoying) (you$|talking (to|with) you|your company|spending time|being with you|this)\b|^this is (so |really |very )?(nice|lovely|good)$|\bjust (sit|being|be|sitting) (here )?with you\b|\bthis is the life\b|\b(love|like|enjoy) (being|our)\b(?! (home|house|place))|\bmarried to you\b
= b: I like it too. More than the radio, even.
= h: Then pull up a chair. I've got all kinds of things saved up to tell you.
=2 b: This is the best part of my day. You, and nothing in particular.
# newname | 1
~ call me tom; my name is john; you can call me bob
= h: {name}. // b: It suits you. I'll try it out all day.
# ownbirthday | 1
~ it's my birthday; today is my birthday; it's my birthday today
! \b(it'?s|it is|today is|today'?s) my birthday\b
= B: Your birthday! Happy birthday, {pet}! // a: And I haven't got a cake! // h: Close your eyes and make a wish anyway. I'll be the candle.
# tomorrow | 0
~ i have a big day tomorrow; i have an interview tomorrow; i have a doctor's appointment; i have a test tomorrow; tomorrow i'm going to the dentist; i'm traveling next week; we have a trip coming up
! \b(tomorrow|next week|next month|this weekend|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday)) (i|we)('?m|'?ve| am| have| will| got|'?ll| need)|\bi( have|'?ve got|'?m having) (a|an|my) .*(tomorrow|next week|on monday|on tuesday|on wednesday|on thursday|on friday|this weekend)\b|\b(interview|appointment)\b
= n: I'll remember. // h: I'll cross my fingers for you, and my toes. I can do both at the sink.
= h: You'll be wonderful. // b: You come and tell me how it went. I'll be thinking of you the whole time.
`;
// ---------------------------------------------------------------- what she says once he has answered her (?>id above, and her own questions below)
// + he said yes   - he said no   * anything else ({x} = the thing he named)   ^ keeps what he said as a memory: {q} is replaced by his words
const OWN_ASKS = String.raw`
@ tellmore
+ n: Go on, then. I'm listening.
- b: That's all right. You don't have to. I'll just be near.
* n: Oh, {pet}. // b: Thank you for telling me. I'd rather know than wonder.
* n: Mm. That's a lot to carry around in one hat. // h: You put it down here as long as you like.
* a: I'd have been in tears by lunchtime. You're made of better stuff than me. // b: Even good stuff needs a rest, though.
* n: And how did that make you feel? // b: Mother never asks that. I always wish she would.
* h: Well, I'm on your side. I don't need to hear the other side. I've already picked.
@ goodnews
+ h: Well? Tell me, then!
- p: You can't start and then not tell me!
* B: No! Really? Oh, that's just wonderful!
* B: I knew something good was coming. My nose itched all morning!
* h: Look at you, all lit up. // b: I want to remember this face.
@ hisjoke
+ h: Go on, then. I'm ready.
- p: You can't stop there! Now I'll wonder all night.
* n: ... // B: Ha! Oh, that's terrible! Do another!
* n: Wait. Wait, I've nearly got it. // B: Oh! OH! Ha!
* B: Ha! // b: I snorted. You didn't hear that.
@ rather
+ h: You can't say yes to both! // b: Actually, I'd like both, too.
- h: Neither? You're a hard man to please.
* h: That's just what I picked! // b: Well. It's what I'd have picked if I'd thought longer.
* n: Hmm. I'd have gone the other way. // h: We'd have to visit each other.
`;
// ---------------------------------------------------------------- how she starts a conversation (quiet moments, "ask me something")
// @ id | when: a test on c (own.js WHEN), or nothing      ^ template of the memory his answer becomes (each of these is asked once)
const OWN_OPENERS = String.raw`
@ q_pie | once
= n: Can I ask you something important? // h: What's your favorite pie?
^ His favorite pie is {q}.
* h: I should've known! // b: I'm putting it on a card so I never forget.
- s: You don't like pie? // h: I'll pretend I didn't hear that.
@ q_color | once
= h: I was picking out thread, and I wondered. What's your favorite color?
^ His favorite color is {q}.
* h: That'd look nice on you. // b: I'll keep an eye out for yarn.
@ q_dreamjob | once
= n: What did you want to be when you were little? // h: I wanted to be a trapeze lady.
^ When he was little he wanted to be {q}.
* B: Really? I can just see it! // b: I'd have come and watched you every day.
@ q_fear | once
= b: Is there anything you're scared of? // n: I won't tell a soul.
^ He told me he's afraid of {q}.
* n: Oh. // b: I'm glad you told me. I'll hold your hand next time.
- h: Nothing? Not even my first meatloaf?
@ q_food | once
= n: If I could cook you anything in the world tonight, what would it be?
^ His favorite supper is {q}.
* h: I'll have to send to Mother for a recipe. // b: But I'll learn it. For you.
@ q_song | once
= h: What song gets stuck in your head the worst?
^ The song that gets stuck in his head is {q}.
* B: Oh no, now I've got it too! // h: That's us done for the day.
@ q_friend | once
= n: Who was your best friend, growing up?
^ His best friend growing up was {q}.
* h: I'd like to hear stories about that sometime. The bad ones.
- d: Me neither, really. I had sisters. That's not the same. // b: You've got me now.
@ q_memory | once
= n: What's the happiest you can remember being? // b: I'm not fishing. Well. I'm fishing a little.
^ The happiest he remembers being: {q}.
* b: I can see it on your face. // h: Thank you for giving me that one.
@ q_place | once
= h: If we could get in the car and just go, where would you take me?
^ If we could go anywhere, he'd take me to {q}.
* B: I'll pack! // h: I'd need a scarf for my hair. And sandwiches.
@ q_morning | once
= n: Are you a morning person, deep down? Or do you only pretend, for the eggs?
^ I asked if he's a morning person, and he said: {q}.
+ h: I knew it. Nobody hums like that by accident.
- h: I won't tell. I'll just keep the coffee coming.
* h: That's about what I thought.
@ q_coffee | once
= n: How do you like your coffee, really? Not what you tell me to be polite.
^ How he likes his coffee: {q}.
* b: I've been doing it wrong this whole time, haven't I? // h: Never mind. From now on.
@ q_pet | once
= h: If we had a dog, what would you call him?
^ If we ever had a dog, he'd call him {q}.
* B: Oh, that's perfect! Here, boy! // b: Now I miss a dog we haven't got.
@ q_worry | tier1
= n: You had a look on your face just then. Is something on your mind? ?>tellmore
@ q_day | home
= n: What was the best thing that happened to you today? Even a small one. ?>goodnews
@ q_tomorrow | evening
= n: What have you got on tomorrow?
^ He told me about the day after {date}: {q}.
* n: I'll think of you. // h: Come and tell me how it goes.
- h: Nothing at all? Then I'm having you to myself.
@ q_laugh
= n: When did you last laugh so hard it hurt?
* B: I wish I'd been there! // h: I'd have snorted.
@ q_stars | night
= b: Do you ever look at the stars and feel small? // h: I do. It's rather restful.
+ b: Me too. It's less lonely, feeling small together.
- h: No? You're bigger than me. Maybe that's it.
* b: I like how you think about things.
@ q_house
= n: If I moved one thing in this room, what should it be? // h: I get the itch to move furniture. I fight it.
* h: Hm! I'd never have thought of that. // b: Don't get up. I'm only imagining it.
- h: Not a thing? You're right. It took me three weeks to get it like this.
@ q_hat
= b: Tell me the truth. Would I look silly in a big hat?
+ p: You could've lied a little!
- B: Good, because I've had my eye on one.
* h: I'll take that as a yes to the hat.
@ q_trade
= h: I'll trade you. I tell you one thing about me, and you tell me one about you. // b: I count the stairs every time. Your turn.
^ He told me something about himself: {q}.
* h: I didn't know that! // b: I like having something new to know.
- h: Too shy? That's my job.
@ q_superpower
= n: If you could do one impossible thing, what would you pick? // h: I'd talk to birds. I bet they're awful gossips.
* h: Oh, that's a good one. // b: I'd still want you home by supper.
@ s_radio | radio
= h: Listen, this is the good part. // b: I always get a lump in my throat right about here.
@ s_ear
= b: You've got a freckle by your ear. // h: I'd never noticed. I thought I knew all of you by now.
@ s_quiet
= h: It's nice, isn't it? Not talking. // b: And now I've gone and talked.
@ s_mother
= h: Mother asked in her letter if you're eating enough. // w: I wrote back that I can't stop you.
@ s_kowalski
= h: Mrs. Kowalski told me I should put vinegar in everything. The windows, the wash, my hair. // n: I'm not sure about the pie.
@ s_penny
= h: I found a penny on the porch. Heads up! // b: I put it in your coat pocket. For luck.
@ s_word
= n: I learned a new word from the crossword. "Mellifluous." // h: It means sweet as honey. // b: I've been waiting all day to use it on you.
@ s_button
= n: Your blue shirt's missing a button. // h: I found it in the toaster. Don't ask me how.
@ s_miller
= h: The Miller boy got to the fifth note on the piano today. // B: The whole street clapped.
@ s_leaf
= n: I was thinking about Mr. Peabody's soda fountain. // b: I wonder who's sitting on our stools.
@ s_lists
= b: I made a list of things I like about our house. // h: You were on it four times. I didn't notice till the end.
@ s_dress | day
= b: I nearly changed my dress three times {tod}. // d: Nobody but you was going to see it. That was the trouble.
@ s_cloud | outside
= h: That cloud looks like Mr. Henderson. // B: It's got his chin!
@ s_rain | rain
= n: I like the sound of the rain on the roof. // b: It makes the house feel like a boat, with just us on it.
@ s_snow | snow
= B: It's still coming down! // h: Everything goes so quiet when it snows. Like somebody put a blanket on the street.
@ s_cold | cold
= n: The windows are cold as a milk bottle. // b: I might need to sit closer to you.
@ s_sun | clear
= h: Look how the light comes in just there. // b: I dusted extra so you'd notice.
@ s_supper | beforesupper
= h: I keep thinking about supper. {Supper} tonight. // b: You don't have to clean your plate. But I'll be watching.
@ s_full | aftersupper
= h: I'm so full I could roll. // b: Was the {supper} all right? I tasted it eleven times.
@ s_sleepy | night
= z: I'm not sleepy. // b: I'm only resting my head near yours.
@ s_hold | tier2
= b: You know what I like? When you're just there, at the edge of whatever I'm doing. // d: Like a lamp.
@ s_ring | tier2
= b: I took my ring off to do the dishes, and my hand felt like somebody else's. // h: I put it right back on.
@ s_brave | tier2
= d: I wanted to tell you something. // b: It's gone now. It was only that I love you. I say it better in my head.
@ s_dreamt | tier3
= b: I had a dream about you. // d: I'm not telling. // h: You were very handsome in it, and that's all you get.
@ s_lucky | tier3
= b: I looked at you just now and thought, I get to keep him. // h: Then you scratched your nose. I still think so.
@ m_fact | fact
= {factline}
`;
// ---------------------------------------------------------------- when he asks for something she can't do just now, or does
const OWN_DO = {
  ok: ["h: Of course, {pet}.", "h: All right!", "b: If you like, {pet}.", "h: I'd love to.", "B: Oh, yes, let's!", "b: Just for you, then.", "h: Anything for you."],
  go: ["h: Coming, {pet}.", "h: All right, I'm on my way.", "b: Lead on, then. I'll follow you anywhere. Within reason.", "h: Good idea. I could do with stretching my legs."],
  sit: ["h: Oh, my feet thank you.", "h: Just for a bit. If I sit too long I'll take root.", "b: There. That's better."],
  stand: ["h: Up I get.", "h: All right, I'm up!", "n: Oof. There."],
  act: ["h: You know, I was just thinking of that.", "B: Oh, good idea!", "h: I'll get right to it.", "h: That sounds just the thing."],
  body: ["b: Like this?", "h: All right. Watch!", "b: Don't laugh.", "h: Just for you.", "b: You do ask for the funniest things."],
  turn: ["b: Turn round? All right. // d: What are you looking at back there?", "b: There. I can't see you now. That's not fair."],
  face: ["h: There you are again!", "b: Hello. I missed your face."],
  fetch: ["h: Wait right there!", "h: I know just where it is.", "B: I'll get it!"],
  radio_on: ["h: Oh, yes, let's have some music.", "h: I'll see what's on."],
  radio_off: ["n: All right. We'll have some quiet.", "h: I'll give it a rest, then."],
  radio_next: ["h: Let's see what else there is.", "n: Not in the mood for that one? I'll try another."],
  outfit: ["b: That one? // h: All right. Give me a minute.", "h: Don't go anywhere. I'll be right back.", "b: You remember what's in my closet! // h: One minute."],
  date: ["B: Really? Right now? // h: Let me get my purse!", "B: Oh, I'd love that! // b: Give me two minutes and a mirror."],
  invent: ["b: I'll try. // h: Don't laugh if I get it wrong.", "n: Hmm. Something like this?", "b: I've never done that before. // h: Here goes."],
  // she can't: a natural reason
  no_place: ["n: I'd better not just now, {pet}.", "n: That won't do right this minute. // h: Ask me again later?"],
  no_out: ["a: Out in that? My hair would never forgive me.", "n: Not in this weather, {pet}. I'd come back like a wet cat."],
  no_game: ["n: Not in my nightgown, {pet}. // h: Beat me tomorrow. Try to, I mean."],
  no_act: ["n: It's not really the hour for that. // h: Another time?", "h: Later, maybe. It wouldn't feel right now."],
  no_anchor: ["n: I can't leave this just now, {pet}. // h: Afterwards, I promise.", "h: Let me finish here first. You wouldn't want it burned."],
  no_outfit: ["b: I haven't got one like that. // h: You could always spoil me.", "n: I looked, and I don't own anything like that."],
  no_outfit_out: ["b: Not out here! The neighbors would drop their hedge clippers."],
  no_outfit_day: ["b: At this hour? // d: I'd feel so silly. Ask me this evening."],
  no_body: ["b: I don't think I know how to do that one.", "a: I'd fall over! // h: Ask me for something easier.", "b: My legs don't go that way, {pet}."],
  no_sitting: ["h: I'd have to get up first. // b: And I've only just got comfy."],
  no_kiss: ["b: Oh. // d: Could you... just my cheek, first? I'm still shy with you."],
  no_touch: ["b: Not just this minute, {pet}. // h: But stay close.", "b: I'm a little shy about that still. // h: Hold my hand instead?"],
  no_fade_soon: ["b: So soon? // d: Let me catch my breath, you."],
  no_fade_limit: ["b: Again? // d: I'd never get up tomorrow. Ask me then."],
  no_fade_dressed: ["b: I'm all dressed for the day! // d: ...Later. Hold on to that thought."],
  no_bed: ["z: I'm all tucked in. Come in here instead.", "z: Mmm. In the morning, {pet}."],
  no_have: ["n: I haven't got one of those, {pet}.", "b: I looked everywhere, and we haven't any."],
  asleep: ["z: Mmm... five more minutes...", "z: Zzz... {name}...", "z: Mm... so warm...", "z: ...put it by the icebox..."],
  date_home: ["n: Whenever you're ready, {pet}. I'll follow you.", "h: Say the word and I'll get my things. // b: One more minute, though?"],
  date_cant: ["b: Not out here, with everybody looking!", "h: Save that for home, mister."],
  out_shy: ["b: Shh! People can see us! // d: ...Later."],
};
// ---------------------------------------------------------------- when nothing above fits: the thing he's talking about
// subject | the words that belong to it | what she says about it
const OWN_TOPICS = String.raw`
food | food pizza burger hamburger steak chicken soup bread cheese pie cake cookies cookie chocolate ice cream potatoes spaghetti pasta salad sandwich bacon eggs recipe eat ate cooking restaurant lunch breakfast barbecue fish fruit apple apples banana dessert sugar butter meatloaf casserole tacos sushi curry
= h: Now I'm hungry. // n: Was it better than mine? You can tell me. I'll only sulk a little.
= h: I'd like to try making that. How hard can it be? // b: Don't answer. You ate my first biscuits.
= n: {X}. // h: I'll put it on my list. My list is mostly things to eat.
work | work office business sales insurance policy report paperwork typing employee company career salary interview
= n: You work so hard. // h: I hope they know how lucky they are over there.
= h: I tell Mrs. Kowalski you run the whole place. // b: Don't let on.
car | car cars driving truck drive engine tires road traffic highway garage mechanic gas motorcycle convertible bus train
= h: I love a drive with the windows down. // b: I sing when it's too loud for you to hear.
= n: Did you check the tires? Daddy always kicks them. I don't know what it tells him.
sports | baseball football basketball game team score won lost season player yankees dodgers soccer golf tennis boxing hockey match gym workout running exercise
= h: Did our side win? // b: I don't know which side is ours. I just clap when you do.
= n: Daddy listened to every ball game on the porch. We weren't allowed to talk till the seventh inning.
music | music song songs guitar piano band concert singing record records album jazz radio rock dance dancing
= h: Play it for me sometime? // b: I'll pretend I know how to dance to it.
= h: I'd like to have heard that. I hum everything wrong, but I hum it with feeling.
movies | movie movies film picture show television tv actor actress series episode cinema theater
= h: Was there kissing in it? // b: I'm only asking.
= n: Don't tell me the ending! // h: ...Did they end up together, though?
books | book books read reading novel author library story newspaper article magazine poem writing write
= h: Read me a bit of it sometime. You've got a nice reading voice.
= n: I always peek at the last page. // b: Don't look at me like that.
house | house home roof kitchen door window paint wall floor sink pipe plumbing repair fix furniture couch lamp broken fixing chair table garage
= h: Can you fix it? // b: You look so handsome with a wrench. I shouldn't say so. You'll take the sink apart.
= n: This old house. // h: It creaks, but it's ours.
garden | garden flowers plants tree trees grass lawn yard roses vegetables tomatoes seeds planting mow
= h: Things grow for me if I talk to them. The daisies are awful listeners, though.
= n: I'd like tomatoes someday. // b: I'd name them. Then I couldn't eat them.
animals | dog dogs cat cats puppy kitten pet bird birds horse fish rabbit squirrel
= B: Oh, I'd have wanted to bring it home!
= h: The Kowalskis' cat would have something to say about that.
family | mother father mom dad brother sister uncle aunt cousin grandma grandpa grandmother grandfather parents family son daughter nephew niece wife husband
= h: Tell me more about them? // b: They're my family now too, you know.
= n: Family. You can't pick them, and you can't get them off the telephone.
friend | friend friends buddy pal guy fellow neighbor people party
= h: They sound nice. // b: Bring them to supper sometime. Give me a day's warning, though. Two.
sleep | sleep dream dreams dreamed nightmare nap bed pillow tired woke wake insomnia
= n: Did you dream anything? // h: I dreamed the icebox was talking back at last.
= b: You mumble in your sleep. // h: It's mostly about deductibles.
travel | travel trip vacation plane airport beach ocean mountains hotel city country france paris italy london visit flight camping lake
= h: Take me with you next time? // b: I'd be no trouble. I'd only need one suitcase. And a hatbox.
= n: I've hardly been anywhere. // h: But I've got an atlas, and a good chair.
money | money dollars pay bank buy bought price cost expensive cheap store shopping shop sale
= n: Was it dear? // h: I'm not scolding. I'm only doing sums on my fingers.
= h: I clip the coupons. I've saved us four dollars since the wedding!
clothes | clothes shirt shoes dress hat suit tie coat jacket socks pants sweater
= h: Bring it here and I'll have a look at the seams.
= n: Is it wool? Wool wants cold water. // b: Listen to me. I'm turning into Mother.
health | doctor hospital medicine dentist sick pain diet weight healthy
= a: Is everything all right? // n: I'd rather know. I imagine much worse when I don't.
school | school college class teacher student study homework exam learn learning university degree test
= h: You were always the clever one. // b: I passed notes. Mostly about you.
science | space moon stars rocket science planet scientist future technology machine atomic
= s: They say a man'll walk on the moon someday. // h: I hope he wipes his feet when he comes home.
drink | beer wine whiskey drink drinks bar cocktail coffee tea soda
= h: Not too many, mister. // b: You get so affectionate. I'm not complaining.
fishing | fishing hunting boat camping hiking outdoors
= h: You and your fishing. // b: You'll only name it and let it go.
photo | photo photograph camera picture pictures painting draw drawing art
= h: I'd like to see it. // b: As long as I'm not in it with my curlers.
`;
// nothing to hold on to at all
const OWN_TONE = { bad: "sad bad terrible awful horrible worse worst lost broke broken hurt pain hate hated angry fight fought argued argument yelled rude mean cruel sick tired afraid worried lonely cry cried crying died dead accident crash failed wrong problem trouble late forgot missed stolen cheated lied ruined scared miserable stuck difficult hard unfair painful", good: "good great wonderful happy fun funny won win beautiful lovely best perfect amazing excited finally nice kind laughed enjoyed proud lucky sweet fantastic glad free celebrate" };
const OWN_FALL = {
  // a question with a question word
  wh: ["n: Hmm. I don't know, {pet}. // h: You always ask the good ones. What do you think?", "b: I'd only be guessing. // h: You tell me, and I'll nod.",
    "n: Now that's a question for somebody who finished the encyclopedia. // h: I only got to F.", "n: I never thought about it. // b: I'll think about it at the sink. That's where I do my best thinking.",
    "b: You've stumped me. // h: Ask me one about pie crust."],
  whyou: ["b: You do ask the funniest things. // h: I'd have to think about it with my shoes off.", "h: Oh, now, let me see. // b: I don't know that I've got an answer. I've got a cookie.", "b: Nobody's ever asked me that. // n: I'll have to get back to you.", "n: Hmm. // h: What made you think of that?", "b: I'd tell you if I knew. // h: What would you say, if you were me?"],
  may: ["h: Of course you can, {pet}.", "h: You go right ahead.", "b: You don't have to ask me. // h: But it's nice that you do.", "h: I don't see why not!"],
  tellyou: ["b: Do you think so?", "b: Me? // h: Well. If you say so.", "h: You notice everything, don't you?", "b: I never know what to say when it's about me. // h: Tell me about you instead.", "h: Is that right? // b: I'll have to keep an eye on myself."],
  telltheir: ["n: Is that so? // h: Go on.", "h: Well, I never.", "n: Mm. // h: And what do you make of it?", "h: Fancy that! // b: I miss everything, stuck in here with the ironing.", "n: I hadn't heard that. // h: What else?", "h: You always bring me something new to think about."],
  why: ["n: I don't know why, really. Some things just are. // b: Like you and burnt toast.", "h: Because. // b: That's what Mother always said, and it always worked."],
  // a question that wants a yes or no
  yn: ["h: I think so. // b: Do you?", "b: Well... yes, I suppose I do.", "n: Sometimes. // h: It depends how much sleep I've had.", "h: I expect so! // b: Why do you ask?", "b: I'd have to think about that one."],
  like: ["h: {X}? I do, I think. // b: I'd like it better with you there.", "n: I've never been sure about {x}. // h: Do you?", "h: Oh, yes. {X}'s all right by me."],
  // he told her something
  tell: ["n: Did you? // h: Tell me the rest.", "h: I didn't know that! // b: I like when you tell me things.", "n: Mm-hm. // b: I'm listening. I just like your voice.",
    "h: You do see the world your own way, {pet}. I like it.", "n: And then what?", "b: I'm not sure I followed all of that. // h: But I like that you told me.",
    "h: Fancy that!", "n: Well, I never. // h: Go on."],
  tellbad: ["a: Oh, no. // n: That doesn't sound very nice for you.", "n: I'm sorry, {pet}. // b: Come and sit near me a while.", "a: What a thing. // b: Is there something I can do? Even if it's only coffee?", "n: I don't like the sound of that. // h: You tell me if it gets any worse.", "a: Poor you. // b: I'd fix it if I knew how. I'd use pins."],
  tellgood: ["B: Oh, that's nice! // h: Tell me more.", "h: I like when you've got good things to tell. // b: Your whole face goes up.", "B: Did you really? // h: I wish I'd been there.", "h: Well, isn't that something! // b: I'm glad."],
  tellx: ["n: {X}? // h: Tell me about it.", "h: You always come home with something. {X}, this time. // b: I like it.", "n: I don't know much about {x}. // h: Explain it to me like I'm Mrs. Kowalski."],
  likes: ["h: I'll remember that. {X}. // b: I'm collecting things about you.", "h: Do you? // b: I like knowing what you like."],
  hates: ["h: Then we shan't have any {x} in this house.", "n: No? // h: I'll cross it off."],
  want: ["h: Then I hope you get it. // b: You deserve nice things.", "n: What would you do first, if you had it?"],
  lets: ["b: I'd like that, one of these days. // h: Shall we just sit together for now?", "h: You do have ideas! // b: Let me think about how we'd manage it."],
  can: ["b: I don't think I can, {pet}. Not just now. // h: Ask me something else?", "n: I wouldn't know how to begin. // h: But I like that you thought of me."],
  excl: ["B: Goodness!", "h: You're in a mood today! // b: The good kind, I hope."],
  short: ["h: Mm-hm.", "b: Is that all? // h: I had my ears all ready.", "h: You're a man of few words today."],
};
// how she says yes or no to "do you like..." for things she has a mind about
const OWN_LIKES = {
  yes: "music dancing baking sewing pie chocolate cherries peaches peach coffee flowers roses daisies cats dogs snow christmas picnics picnic movies books rain autumn fall spring lemonade soda ice cream pancakes potatoes roast hats ribbons perfume letters surprises kissing kisses hugs walks walking driving drives sundays breakfast cookies cake candy radio singing swimming birds butterflies babies' breath strawberries jam pickles pajamas",
  no: "thunder spiders snakes mice ironing liver lima beans lightning needles heights the dark onions goodbyes salesmen storms wasps oysters",
  yesSay: ["B: {X}? Oh, I love {x}!", "h: I do! // b: More than I should, probably.", "h: Mm, yes. Who doesn't?"],
  noSay: ["a: {X}? Oh, no. No, thank you.", "a: Not one bit. // b: You'd have to hold my hand."],
};
// ---------------------------------------------------------------- her thoughts and plans, when Claude isn't there to think them
// each activity: thoughts as she starts it. Then the reasons she stops to think.
const OWN_THINK = {
  dishes: ["Dishes first. A clean sink makes the whole day behave.", "If I hum, the plates go quicker.", "I'll do the glasses first, while the water's hot, like Mother does.", "One chipped cup. I'll keep it. It's got character."],
  tidying: ["That bed won't make itself. I've checked.", "His socks have wandered again. I don't mind, really.", "A place for everything. Now, where's the place for this?", "I'll straighten the bedroom, and then I'll have earned a sit-down."],
  dusting: ["Where does dust come from? I only just did that shelf.", "I'll dust the radio last. It's my favorite.", "I dance a little when I dust. Nobody has to know.", "Our wedding picture gets an extra polish."],
  scrub: ["That sink is going to shine if it kills me.", "A bit of baking soda and a bit of spite.", "I like a job where you can see where you've been."],
  baking: ["I feel like flour up to my elbows.", "Something sweet, so the house smells like somebody loves it.", "Mother's recipe says 'butter the size of an egg'. Which egg, Mother?", "I'll bake. I'll lick the spoon. That's just being thorough."],
  soup: ["Soup's patient. You just stand there and it gets better.", "A little more salt. No. A little more.", "Low and slow. I could take a lesson from soup."],
  sewing: ["I'll take that hem up before I trip on it.", "The machine makes such a cozy racket.", "If I turn the collar, that shirt's got another year in it.", "Straight seams. Deep breaths."],
  knitting: ["Two more rows. I always say two more rows.", "This was going to be a scarf. It might be a blanket now.", "Knit one, purl one, think about him one."],
  shower: ["A quick shower, and I'll be a new woman.", "Hot water and a song. Nobody can hear me in there."],
  freshen: ["A dab of powder and I'll feel human.", "My hair's gone its own way today. I'll have a word with it.", "I'd like to look nice. Not for anything. Well. For him."],
  coffee: ["Coffee. Sitting down. Both at once, like a lady.", "Just half a cup. Then the other half.", "I'll put my feet up on the other chair. I won't tell anybody."],
  letter: ["I owe Mother a letter. I'll leave out the bit about the pudding.", "Dear Mother. We're both well. That's the first line done, anyway.", "I never know how to put happy into a letter without sounding silly."],
  magazine: ["I'll only look at the pictures. And the recipes. And the serial.", "I want to know if she forgives him. It's page forty.", "Ten minutes with my magazine. All right, twenty."],
  evening: ["I'll just sit. The house can hold itself up for a bit.", "The couch has my shape in it by now.", "It's nice to stop. I forget how nice."],
  playful: ["I'll put my feet up on the couch like a movie star.", "I feel lazy as a cat today. I might purr.", "Shoes off. Legs up. Mother would faint."],
  radio: ["I'll see what's on. Something slow, I hope.", "The announcer has such a kind voice. I bet he's got a cardigan.", "A little music would dress the room up."],
  dance: ["Nobody's looking. One little dance.", "My feet want to, so who am I to argue?", "I'll practice my turn. I nearly had it last time."],
  mirror: ["The pearl ones, or the little gold ones?", "I'll just try these on. Just to see.", "Chin up, shoulders back. There's a grown-up lady in here somewhere."],
  liedown: ["I'll lie down and look at the ceiling. It's got a crack like a rabbit.", "Five minutes flat on my back. I've earned it.", "I like to lie here and make up things that might happen."],
  hangwash: ["Good drying weather. I'd better get the wash out.", "I like how the sheets snap in the wind.", "His shirts wave at me on the line. I wave back."],
  yardsit: ["I'll sit out in the sun till my nose tells me to stop.", "The robin's back. I'll be very still.", "Grass under my feet. Nobody can call that lazy. It's nature."],
  porchsit: ["I'll rock on the porch a while and watch the street go by.", "If Mrs. Kowalski's out, I'll wave first this time.", "The third board squeaks. I've gotten fond of it."],
  keepsakes: ["I'll have a look in my box. Just the top layer.", "His letters still smell a little like the coat he carried them in.", "I'll read one. Only one. The one with the snow in it."],
  nap: ["My eyes keep closing without asking me.", "A nap. Twenty minutes. I'll be sensible about it.", "I'll just rest my eyes till the clock says something."],
  find_him: ["It's too quiet. I'll go and see what he's up to.", "I'd like a look at him. That's all. Just a look.", "I'll go and find him. I'll think up a reason on the way."],
  tv: ["I'll see if there's a variety program on.", "The set takes a minute to warm up. So do I."],
  records: ["I'll put a record on and hear the whole side, properly.", "I wipe the record twice. It's a ceremony."],
  vanity: ["A hundred strokes. I always lose count at sixty.", "I feel like a lady in a picture, sitting here."],
  mixing: ["The mixer! I pretend it's a motorboat.", "Cream the butter, then the sugar, then try not to eat it."],
  xtrim: ["That tree wants one more string of something.", "Every ornament's got a story. I tell them to it."],
  xtree: ["I'll just stand and look at the tree a minute.", "The lights make everything look like it's been forgiven."],
  xcookies: ["Cut-out cookies. The stars always lose a point."],
  nyeve: ["Nearly a whole new year. I'd better be ready for it."],
  fireworks: ["I love the ones that hang there and fall slowly."],
  treats: ["I'll get the candy ready. One for the bowl, one for me."],
  feast: ["All the burners going at once. I'm a general."],
  rainsit: ["I like to sit out under the porch roof and hear it come down.", "Rain makes the whole street smell new."],
  snowwatch: ["I could watch it come down all day.", "It's so quiet. Even the milk truck sounds polite."],
  snowcatch: ["I'll catch one on my mitten and look before it goes.", "My nose is freezing and I don't care one bit."],
  // no particular activity
  stay: ["I'll stay as I am a bit longer.", "I'm all right where I am.", "No hurry. I'll finish what I'm at."],
  he_entered: ["Oh, there he is. My stomach still does that little jump.", "He's here. Did I get the flour off my chin?", "I like the room better with him in it.", "I'll pretend I didn't notice him right away. ...I can't.", "He walks so softly for such a big fellow.", "I hope he stays a while.", "Shoulders back. Smile. Not that much."],
  found_him: ["There he is. I feel better already.", "Found him. Now what was my excuse?", "I only wanted to see his face, and now I've seen it.", "He looks nice when he doesn't know I'm looking."],
  he_left: ["The room's got bigger again.", "I'll get on with things. He's only in the next room.", "I can hear him about the house. I like that sound."],
  quiet: ["It's a nice quiet. It hasn't got any corners.", "I wonder what he's thinking about.", "I could say something. Or I could just look at him.", "He's got such a nice profile. I'd never tell him.", "Is it silly to be this happy about nothing?", "I keep starting a sentence in my head and losing the end of it."],
  need_tired: ["My eyelids weigh a pound each.", "I'm tired right down to my shoes.", "I'll slow down a little. The house won't notice."],
  need_hungry: ["My stomach just said something very rude.", "I should eat something. A cracker isn't a meal, Mother says.", "I keep thinking about toast."],
  need_lonely: ["I've talked to the icebox twice this hour.", "I wish he'd come and sit by me.", "It's silly to miss somebody in the same house. But I do."],
  need_bored: ["I've counted the tiles. There are still a hundred and twelve.", "I want something to happen. A small thing would do.", "I've got ants in my shoes today."],
  need_sore: ["My feet are writing me angry letters.", "I'd give a dollar to sit down.", "Whoever invented heels never did a kitchen floor in them."],
  need_messy: ["This house has got away from me a little.", "If Mother walked in now, I'd have to climb out a window.", "I can feel the crumbs looking at me."],
  // the hour, the weather, him: mixed in now and then
  morning: ["The light's so new in the morning. I like to get to it before anybody's used it.", "A whole day in front of me. I'll try not to spill anything on it."],
  afternoon: ["Afternoons go slowly until they don't.", "That half of the day where the light goes yellow. I like that half."],
  evening_: ["The lamps make everything look kinder.", "Evenings are the best bit. I'd keep them in a jar if I could."],
  night: ["The house creaks at night like it's turning over in bed.", "Everything's softer at night. Even me."],
  rain: ["Rain on the roof. I'm glad to be under it.", "I hope nobody's left their wash out."],
  snow: ["Snow! I still want to run out in it like I'm nine.", "Everything looks like it's been iced."],
  cold: ["There's a draft from somewhere. I'll find it and stuff a sock in it."],
  clear: ["What a sky. Somebody's washed it."],
  love0: ["I hope I'm doing this right. Being a wife. There's no card for it.", "He was kind to me today. He's kind every day. I'm still not used to it.", "I'm still learning which floorboards are ours."],
  love1: ["I catch myself humming, and it's always his song.", "I wrote our name on the grocery list by mistake. I left it.", "He laughed at my joke. I'll be living on that till Thursday."],
  love2: ["I looked at my ring in the dishwater and forgot what I was washing.", "I think I'd know his step anywhere.", "I'd like to be braver with him. I practice in my head."],
  love3: ["I love him so much it feels like holding something too full.", "I had a thought about him just now that I won't be writing to Mother about.", "Imagine if I'd stayed home from that social. I can't. I won't."],
};
// what she plans for the day, by weekday (1956: wash on Monday, ironing on Tuesday...)
const OWN_DAYS = [
  { first: [], like: ["letter", "magazine", "porchsit", "yardsit", "keepsakes", "radio"], note: ["It's Sunday. A little peace, and a letter home.", "Sunday. I mean to do as little as I decently can."] },
  { first: ["hangwash", "scrub"], like: ["dishes", "coffee", "sewing"], note: ["Monday's wash day. Roll up your sleeves, June.", "Wash first, then something with my feet up."] },
  { first: ["tidying", "sewing"], like: ["dishes", "radio", "soup"], note: ["Tuesday. Mending and tidying, and the radio on.", "I'll get that mending basket down to the bottom today. Or the middle."] },
  { first: ["dusting", "baking"], like: ["dishes", "magazine", "letter"], note: ["Something in the oven today, I think. It's a Wednesday sort of cheer.", "Dust, then bake, then sit. In that order."] },
  { first: ["scrub", "letter"], like: ["dishes", "knitting", "porchsit"], note: ["I'll scrub the kitchen and write to Mother. One for each hand.", "Thursday. I'll get ahead, so I can be lazy tomorrow."] },
  { first: ["dusting", "tidying"], like: ["dishes", "freshen", "dance", "baking"], note: ["I want the whole house nice for the weekend.", "Clean everything, then make myself look like I didn't."] },
  { first: ["baking"], like: ["dishes", "dance", "yardsit", "playful", "records"], note: ["Saturday! Something sweet, and something silly.", "A bit of baking, and then I'm all his, if he likes."] },
];
// her diary of the hours he was away, by activity: { what she did or felt }
const OWN_DIARY = {
  breakfast: ["Made two eggs out of habit. Ate them both.", "Burned the first toast. The birds had it."],
  dishes: ["Did the dishes and sang all of one song, even the hard part.", "Broke a saucer. Glued it. You can hardly tell."],
  tidying: ["Turned the mattress by myself. I felt like Hercules.", "Found his collar button under the bed. Victory."],
  dusting: ["Dusted everything, including the top of the door. Nobody'll ever know but me.", "Moved the lamp two inches. Moved it back."],
  scrub: ["Scrubbed the kitchen till my knuckles went pink.", "The sink's so clean I could see my own nose in it."],
  baking: ["Baked. Only one corner's burned, and I'll eat that one.", "Flour everywhere. It was worth it."],
  soup: ["Made a big pot of soup. It got better every time I tasted it.", "Mrs. Kowalski's cat sat on the sill and watched me cook."],
  sewing: ["Took up a hem and only sewed it to my own skirt once.", "Finished the mending. There's always one sock with no partner."],
  knitting: ["Knitted eight rows, pulled out three.", "Dropped a stitch when the telephone rang. Wrong number. Such a nice man, though."],
  coffee: ["Had my coffee by the window. The mailman tipped his hat.", "Sat down for five minutes and it was twenty."],
  letter: ["Wrote to Mother. Told her the roast was a success. It nearly was.", "Read an old letter instead of writing a new one."],
  magazine: ["Read my serial. She forgave him. I'd have made him wait.", "Cut out a recipe with pineapple in it. I don't know what came over me."],
  evening: ["Sat on the couch and listened to the house tick.", "Put my feet up. Thought about him."],
  playful: ["Lay on the couch like Cleopatra. It's harder than it looks.", "Tried a new way of doing my hair. Undid it."],
  radio: ["The radio played our kind of song. I turned it up.", "Listened to a mystery on the radio and then checked behind the curtains."],
  dance: ["Danced with the broom. It leads.", "Danced in my stockings. Slid. Nobody saw."],
  hangwash: ["Hung out the wash. The wind stole a pillowcase and gave it back.", "The Miller boy threw his ball in our sheets. He said sorry to them."],
  yardsit: ["Sat in the sun until I'd got one pink arm.", "Watched a ladybug climb all the way up my sleeve."],
  porchsit: ["Rocked on the porch. Mrs. Kowalski told me about her knee.", "Waved at three people. All three waved back!"],
  nap: ["Lay down for a minute. Woke up with a button printed on my cheek.", "Had a little nap and dreamed about the lake."],
  lunch: ["Had a sandwich standing up. I won't tell Mother.", "Lunch for one. I set the table anyway."],
  supper: ["Cooked supper and kept it warm, just in case.", "Made too much supper. I always make it for two."],
  dinner: ["Sat across from his empty chair. I told it about my day.", "Ate by the radio, so there'd be a voice."],
  welcome: ["Stood at the window a while. Every car sounds like his.", "Put my lipstick on at five. Took it off at eight."],
  getready: ["Brushed my hair and left his lamp on.", "Laid out his pajamas. It makes the bed look less big."],
  bedtime: ["Said goodnight to his pillow.", "Put his cardigan on over my nightgown. Just for the warmth."],
  freshen: ["Fixed my face. Then there was nobody to see it, so I winked at myself."],
  keepsakes: ["Went through my box and got as far as the ticket stub."],
  liedown: ["Lay on the bed and planned a garden we haven't got room for."],
  mirror: ["Tried on every earring I own. It didn't take long."],
  sunday: ["Went to church. Mrs. Kowalski sang louder than the organ."],
  other: ["Kept busy. It helps.", "The mail came. A bill and a seed catalog. I read the catalog twice."],
};
const OWN_FEEL_BACK = {
  short: ["There. The house sounds right again.", "I wasn't watching the clock. Not the whole time.", "Oh good. I'd started talking to the chairs."],
  long: ["I'm so glad he's back I could cry, and I'm not going to.", "I had all sorts of things to tell him, and they've flown right out.", "I kept his plate warm. It doesn't matter. He's here."],
};
const OWN_HELLO_BACK = {
  short: ["There you are! I was just thinking about you.", "Oh, good, it's you. I've been saving things up to tell you.", "Hello, {pet}. The house missed you. All right, I did.", "You're just in time. I'd run out of people to talk to, and it was only me."],
  day: ["There you are, {pet}! I looked out of that window so often I've worn it thin.", "Oh, it's you! I've had such a long day without you in it.", "I missed you, {pet}. I set two places for everything."],
  long: ["Oh, thank goodness. Come here. No, let me look at you first.", "You've been gone such a long time. I've forgotten nothing, though. Not one freckle.", "I told myself I'd be cross. I can't find it anywhere now."],
};
// what's cooking: one supper a day, the same whoever writes her words
const OWN_SUPPERS = ["pot roast", "chicken and dumplings", "meatloaf", "tuna casserole", "pork chops and applesauce", "spaghetti and meatballs", "ham and scalloped potatoes", "roast chicken", "beef stew", "Salisbury steak", "chicken pot pie", "liver and onions", "macaroni and cheese", "stuffed peppers", "fish cakes and peas"];
// more things he may say, found while testing
const OWN_TALK2 = String.raw`
# andyou | 0
~ how about you; and you; what about you; you too
! ^(and |how about |what about )?(you|yourself)( too)?$|\b(and|how about|what about) (you|yourself)$
= {feel}
# teasing | 1
~ you're silly; you're a goof; you're so weird; you little minx; you're trouble; you're adorable when you're mad; you goose; you're such a goof; you nut; you're a riot; you're ridiculous; stop it you
! \byou('?re| are)? (so |a |such a |my |little )*(silly|goof|goofy|goose|weird|trouble|dork|minx|tease|clown|nut|nutty)\b|\bsuch a (goof|nut|goose|dork|tease|clown|weirdo|silly)\b|\byou'?re (a riot|ridiculous|impossible)\b
= p: I am not! // h: ...I am, a little.
= h: You married it.
= b: You say the sweetest rude things.
# proposal_stay | 1
~ i'll be home soon; i'll always be here for you; i'll never leave you; i promise i'll be home; i'm not going anywhere; i'll take care of you; you can count on me; i will protect you
! \bi('?ll| will)( always| never)? (be (here|there|home)|leave you|take care of you|protect you|look after you|love you)\b|\bnot going anywhere\b|\bcount on me\b
= b: Say that again, slower. // h: I want to remember it word for word.
= b: I know you will. That's how I sleep at night.
=2 d: You'll make me cry into the potatoes. // b: Come here, you.
# promise_ask | 0
~ do you promise; promise me; can you keep a secret; will you wait for me
! \bpromise me\b|\bdo you promise\b|\bkeep a secret\b|\bwill you (wait|stay)\b
= h: Cross my heart. // b: I'm very good at promises. It's surprises I'm bad at.
# shopping | 0
~ do we need groceries; should i pick something up; do we need anything from the store; what do we need from the shop; did you go to the market; should i pick anything up at the store; i'm going to the store; do we have any milk; do we have enough sugar; are we out of butter; is there any bread left
! \b(groceries|from the (store|shop|market)|go(ing)? shopping|shopping list|to the (store|market|butcher))\b|\bpick (something|anything|some \w+) up\b|\bat the (store|market|butcher)\b.*\?|\bneed anything\b|\bdo we (have|need) (any|enough|more|some)\b|\bare we out of\b|\bany (\w+ )?left\b
= n: We're nearly out of sugar. // b: Don't ask me where it went.
= h: Milk, butter, and something nice you think of by yourself.
= h: The butcher finally knows my name. He calls me Mrs. {name}! // b: I bought an extra chop.
# cleanhouse | 1
~ the house looks great; the house is so clean; you did a great job on the house; it looks nice in here; i love our home; this place is cozy; the place looks amazing; you've been busy; you've been cleaning; everything is so clean
! \b(house|home|place|room|kitchen|it) (is|looks?) (so |very |really )?(great|nice|clean|lovely|beautiful|cozy|wonderful|spotless|good)( in here)?\b|\blove (our|this) (home|house|place)\b|\b(house|place|room|kitchen|everything) (is|looks?) (so |very |really )?(amazing|perfect|wonderful|tidy|different|sparkling|fantastic)\b|\byou'?ve been (busy|cleaning)\b
= B: You noticed! I even did behind the icebox.
= b: It's only a bit of polish. // h: And a whole Tuesday.
# telephone | 0
~ who called; did anyone call; any mail today; did we get any mail; any letters
! \bany(one| ?body)? (call|mail|letters?)\b|\bwho called\b|\bany mail\b|\bget any mail\b
= h: A bill, a seed catalog, and a postcard from my sister with a cow on it.
= n: Only a wrong number. // b: We talked for ten minutes. She's got a bad hip, poor thing.
# sleepplans | 0
~ are you coming to bed; when are you going to bed; let's go to sleep; should we go to bed
! \b(coming|going) to (bed|sleep)\?*$
= {bedplan}
# bedword | 0
~ it's late; it's getting late
! \bit'?s (getting |so |very )?late\b
= z: Is it? I never notice when I'm with you.
# snoring | 0
~ do i snore; you snore; you talk in your sleep; you were snoring last night; you kicked me in your sleep; you stole the covers
! \bsnor(e|ing|ed)\b|\btalk(ing|ed)? in your sleep\b|\b(stole|hog|hogged|took) (all )?the (covers|blankets?)\b|\bin your sleep\b
= h: Like a small motorboat. // b: I got so used to it that I can't sleep without it now.
= s: I do not! // b: ...What did I say?
# cry | 0
~ are you crying; why are you crying; don't cry
! \byou('?re)? crying\b
= b: It's only the onions. // d: We're not having onions.
# hurry | 0
~ hurry up; let's go; come on; are you ready; are you ready yet
! ^(hurry( up)?|come on|let'?s go|ready)$|\bare you ready\b
= h: Ready when you are! // b: What are we doing?
# old | 0
~ i'm getting old; i feel old; i found a gray hair; i'm going bald
! \b(getting|feel|feeling) old\b|\bgr[ae]y hairs?\b|\bbald\b
= h: You'll be handsome with gray hair. Like a senator. // b: A nice one.
# dinnerthanks | 1
~ i'm full; i'm stuffed; i ate too much
! \bi'?m (so |really )?(full|stuffed)\b|\bate too much\b
= h: Good. That's how you know I love you.
# cook_for | 1
~ i'll cook tonight; let me cook; i'll make dinner; i will do the dishes; let me do the dishes; i'll clean up; i'll wash the dishes tonight; let me clean the kitchen; you rest and i'll do it; i'll take out the trash; i can do that for you
! \b(i'?ll|i will|let me) (cook|make (dinner|supper|breakfast|lunch)|do the dishes|clean( up)?|wash up|do the laundry)\b|\b(i'?ll|i will|let me|i can) (wash|do|dry|clean|take out|handle|fix|sweep|mop|get) (the |that|it|supper|dinner)\b
= s: You? // h: I'd pay to see that. All right, but I'm standing by with a bucket of water.
= b: You'd do that? // h: Mrs. Kowalski won't believe me. I'll need a witness.
# surprised_by | 0
~ what's that; what is that; did you hear that; look at that
! ^what('?s| is) that\??$|\bdid you (hear|see) that\b|^look( at that)?$
= a: What? Where? // b: You made me jump!
# korea_word | 0
~ thank god; oh my god; oh no; oh dear; damn; hell; shoot
! ^(oh (my god|no|dear|boy|man)|thank god|damn( it)?|hell|shoot|darn( it)?|crap|shit)$
= a: What's the matter? ?>tellmore
= n: Language, mister. // b: What happened? ?>tellmore
# philosophy | 0
~ what is the meaning of life; do you believe in fate; do you believe in ghosts; what happens when we die; do you believe in aliens; do you believe in love at first sight; do you think there's life on other planets; do you believe in heaven; do you ever wonder why we're here
! \bmeaning of life\b|\bdo you believe in (?!god)|\bafter we die\b|\bwhen we die\b
= n: I believe in clean sheets and saying sorry. // b: And you.
= n: Mrs. Kowalski swears she saw her uncle's ghost. // h: He was looking for his hat.
= b: I believe in love at first punch-spill. That's a real thing. I've got the dress to prove it.
# world | 0
~ what's in the news; what's happening in the world; did you read the newspaper
! \bin the (news|world|paper)\b|\bthe newspaper\b
= n: I read the funnies first, then the recipes. // h: By then somebody's usually wrapped something in the news.
# proud | 1
~ are you proud of me; do you think i'm a good husband; am i a good husband; do you trust me; do you believe in me; am i doing okay as a husband; would you marry me again
! \bproud of me\b|\bgood husband\b|\bdo you (trust|believe in) me\b|\bdo you think i'?m\b
= b: With my whole heart. And my housekeeping money.
= h: You're the best one I ever had. // b: You're the only one I ever had. But still.
= B: I tell everybody. The butcher's sick of hearing it.
# jealous | 0
~ are you jealous; the secretary at work is pretty; do you have any old boyfriends; who was your first boyfriend; did you date anyone before me
! \bjealous\b|\bboyfriends?\b|\bsecretary\b|\b(date|dated|love|kiss|kissed) (anyone|anybody|someone|other)( else)?( before me)?\b
= n: Bobby Fuller asked me to a dance once. // h: He stepped on both my feet. You only stepped on one.
= p: Jealous? Me? // b: What color is her hair?
# dressing | 0
~ what should i wear; does this tie match; do you like my shirt; which tie
! \bwhat should i wear\b|\b(tie|shirt|suit) (match|look)\b|\bwhich (tie|shirt)\b
= h: The blue one. It does something nice to your eyes. // b: And to me.
# present | 1
~ i brought you something; i got you something; i have something for you; i got you a present; here's a little gift; close your eyes
! \b(brought|got|bought|have) (you )?(something|a (little )?(present|gift|surprise))( for you)?$|\bclose your eyes\b
= B: For me? // b: What did I do? I didn't do anything!
= h: You didn't have to! // b: ...What is it? Is it small? Can I shake it?
# quietly | 0
~ i don't feel like talking; i don't want to talk about it; i need some quiet; let's just be quiet; can we just sit; not in the mood to talk
! \b(don'?t|do not|not) (feel like|want to|in the mood to|wanna) talk(ing)?\b|\b(some|need) (peace|quiet)\b|\blet'?s (just )?be quiet\b|\bjust sit (here|quietly)\b
= n: Then we won't. // b: I'll just be here. That's allowed, isn't it?
= h: All right, {pet}. I can be quiet as snow.
# stayin | 1
~ let's stay in tonight; let's stay home; i just want to stay home with you; let's have a quiet night; let's just be lazy today
! \b(stay|staying) (in|home|inside)\b|\bquiet (night|evening) (in|at home)?\b|\bbe lazy\b
= B: Oh, yes. // h: Slippers, radio, you. I wouldn't trade it for Paris.
= b: Just us and the lamp on? // h: That's my favorite kind of night.
# movefurn | 0
~ we should paint the bedroom; let's redecorate; we should fix up the house; we need a new couch
! \b(paint|redecorate|wallpaper|fix up|remodel) (the|this|our)\b|\bredecorat\w+\b
= B: Oh, could we? // h: I've had a paint chip in my apron pocket for a week.
= h: Yellow. Or blue. // b: Or yellow. I'll hold the ladder.
# frenchq | 0
~ can you speak french; do you speak spanish; say something in french
! \b(speak|in|say) (french|spanish|italian|german)\b
= h: Oui! // b: That's all of it. That's the whole French.
# sums | 0
~ what's 2 plus 2; what is ten times twelve; can you do math
! \b(plus|minus|times|divided by)\b.*|\bmath\b
= n: I'd need my fingers for that. // b: And possibly yours.
# recipes | 0
~ how do you make bread; how do you make that pie; what's your recipe; how did you make this; what's in this
! \bhow (do|did|would) you (make|cook|bake)\b|\brecipe\b|\bwhat'?s in (this|it|that)\b
= h: Flour, butter, patience, and a bit of bad language when nobody's home. // b: I mean "fiddlesticks."
= w: A good wife never tells. // h: It's on the back of the box.
# invented | 0
~ who invented the telephone; what's the capital of france; how far is the moon; how many states are there; what's the biggest animal
! \bwho invented\b|\bcapital of\b|\bhow (far|big|tall|deep|heavy|fast|many \w+) (is|are) (the|there|a)\b
= n: I knew that once. For a test. // h: Then I got married and filled the space up with recipes.
= n: Oh! It's on the tip of my tongue. // b: No. It's gone back down.
# songon | 0
~ what's on the radio; i love this song; who's singing; what song is this; turn it up; this is a good song
! \bon the radio\b|\b(this|that|what) song\b|\bwho'?s singing\b|\bsong is (this|that)\b
= {songline}
# misplaced | 0
~ where are my keys; i can't find my shoes; have you seen my hat; where did i put my wallet; i lost my glasses
! \bwhere (are|is|did i (put|leave)) my\b|\bcan'?t find (my|the)\b|\bhave you seen my\b|\bi lost my (keys|glasses|hat|wallet|shoes|watch|pen|book)\b
= n: Where did you have it last? // b: Mother always asks that. It never helps.
= h: Look under the newspaper. // b: Everything in this house is under the newspaper.
= h: In your coat pocket. The other one. // w: I'm a wife. We know.
# youthere | 0
~ you there; are you there; hello are you listening; are you listening to me; can you hear me; june
! ^(are )?you (still )?there$|\bcan you hear me\b|\bare you listening\b|^june$
= h: Right here! // b: I was miles away, and all of it was you.
= h: I'm listening, {pet}. // b: Both ears.
# herdream | 0
~ what did you dream about last night; did you have any dreams; do you ever dream about me
! \b(what|did|do) (did )?you (ever )?(have (a|any) )?dreams?\b( about| of)?
= h: I dreamed our house was a boat, and you steered it with the oven door.
= b: You were in it. // d: That's all I'm saying.
= n: I was back at the lumber yard, typing, and all the letters came out as fish. // h: You came and took me home.
# vacation | 1
~ we should go on vacation this summer; let's take a trip; let's go away for the weekend; let's run away together; i want to take you somewhere
! \b(go on|take|need) (a )?(vacation|trip|holiday)\b|\bgo away (for|together|somewhere)\b|\brun away\b|\btake you (somewhere|away)\b
= B: Oh, could we? // h: I'd start packing tonight. I'd forget the toothbrushes, but I'd be packed.
= b: You and me and a map? // h: I'll read it upside down, and we'll end up somewhere better.
# stayhome | 1
~ what would you do if i stayed home tomorrow; i wish i could stay home with you all day; i don't want to go to work; i could call in sick; i have the day off
! \b(i|if i) (stayed|stay|could stay|took) (home|the day)\b|\bdon'?t want to go (to work|in|back)\b|\bcall in sick\b|\bday off\b
= B: All day? // b: I wouldn't get a thing done. It'd be the best day of the week.
= w: I'd write Mr. Henderson a note. "Please excuse my husband. He's needed at home."
# holdyou | 2
~ do you like it when i hold you; do you like when i kiss you; do you like being held; do you like my kisses; do you like it when i touch you
! \bdo you (like|love|enjoy|mind)( it)? (when|if|how) i (hold|kiss|hug|touch|look at|tease|cuddle)\b|\byou like my (kisses|hugs)\b
= b: You know I do. // d: I go quiet because I'm busy liking it.
= b: More than I know how to say. // h: So I just lean, and hope you can tell.
=<0 b: I do. // d: I'm only shy because I'm not used to being so happy up close.
# lookingat | 1
~ just looking at you; i'm just gonna sit here and watch you cook; i like watching you; i could watch you all day; i can't stop looking at you
! \b(looking at|watch|watching|admiring|stare at|staring at|look at) you\b(?! wear)
= b: What are you looking at? // d: Oh. Well. You could give a girl some warning.
= h: You'll make me drop something. // b: Don't stop, though.
= b: Now I've forgotten how to use my hands.
# yourthings | 0
~ i'm going to take a shower; i'm going to get changed; i'm going to read for a while; i'm going outside; i'm going to the kitchen; i need to use the bathroom
! \bi'?m (going to|about to) (take|have|get|read|go|do|watch|work|make|sit|clean|wash|fix|call|check|grab|lie|shave)\b
= h: You go ahead, {pet}. I'll be here when you're done.
= h: All right. // b: Don't be too long. I get used to you.
# jarhelp | 1
~ need me to open that jar; can you reach that; do you want me to carry that; let me get that for you
! \b(need|want) me to\b|\blet me get that\b
= B: Yes, please! // b: I loosened it, mind you. I just want that noted.
= h: My hero. // b: I say that to the bottle opener, too, but I mean it with you.
# usedtothis | 1
~ i could get used to this; this is perfect; i never want this to end; i wish we could stay like this; i'm so comfortable
! \bget used to (this|you|it)\b|\bnever want this to end\b|\bstay like this\b|\bso comfortable\b|^this is perfect$
= b: I already have. // h: That's the danger of you.
= h: Then let's not move. // b: If the house catches fire, we'll discuss it.
# quiethere | 0
~ it's so quiet in here today; it's quiet; it's so peaceful; how do you keep the house so clean
! \bit'?s (so |very |too |awfully )?(quiet|peaceful|calm)\b
= n: It is, isn't it? // h: You can hear the clock thinking.
= b: I like it when it's quiet with you in it. // n: It's a different quiet when you're not.
# creature | 0
~ there's a spider in the bathroom; i saw a mouse; there's a bug on you; there's a bee
! \b(spider|mouse|mice|rat|bug|wasp|bee|snake|cockroach|roach)\b(?! costume)
= a: Where? WHERE? // b: You get it. I'll be up here on the chair.
= s: Oh no. Oh no, no. // a: Is it looking at me?
# downtown | 0
~ did you hear about the fire downtown; did you hear about that; did you see what happened; have you heard the news
! \bdid you (hear|see) (about|what)\b|\bhave you heard\b
= s: No! What happened? ?>tellmore
= n: Mrs. Kowalski started to tell me, but she never gets to the end. // h: You tell me. ?>tellmore
# parentslike | 0
~ do you think mrs kowalski likes us; do you think people like me; do you think your parents like me; did your father like me; what does your mother think of me
! \b(likes?|think of) (us|me)\b.*
= h: Everybody likes you. It's your ears. // b: They look honest.
= h: Of course! // b: And anybody who doesn't can go without my cookies.
# wantjob | 0
~ do you ever wish you were still working; would you like to go back to work; do you miss the office
! \bstill working\b|\bmiss (the office|typing|work)\b
= n: Now and then. I miss the little bell at the end of the line. // h: I don't miss Mr. Pratt's cigars.
# newyou | 0
~ i shaved; i got a haircut; i bought a new suit
! \bi (shaved|got a haircut|cut my hair|grew a)\b
= h: Let me see. Turn round. // b: Oh, that's nice. That's very nice.
# gamesq | 0
~ do you like checkers; are you good at checkers; are you good at cards; do you like card games; who wins at rummy; do you like games
! \b(like|good at|love|enjoy|know how to play) (playing )?(checkers|cards|card games|rummy|go fish|(board )?games)\b
= h: I like any game I win. // w: Ask me to play and find out.
= b: I'm better than I look. // h: Checkers, rummy, Go Fish. Get the box down and see.
# hercold | 1
~ are you cold; you're shivering; are you warm enough; take my jacket; you can wear my jacket; here's my sweater
! \bare you (cold|warm enough|chilly|freezing)\b|\bshivering\b|\b(wear|take|have) my (jacket|coat|sweater|cardigan|shirt)\b
= b: A little. // h: Stand closer. You're as good as a stove.
= b: Give me your sleeve to hold. // h: There. That's done it.
# joinme | 1
~ join me; come with me; care to join me; want to come along; will you come with me; keep going
! ^(care to |want to |will you )?(join me|come with me|come along)$
= h: Lead the way! // b: Where are we going?
= b: I'd go anywhere with you. // h: As long as I'm back for the oven.
# perfumeq | 0
~ are you wearing perfume; what's that smell; did you change your perfume
! \bwearing perfume\b|\bwhat('?s| is) that smell\b
= b: Only soap. And maybe a little vanilla, from the bottle in the pantry. // h: It works, then.
# coffeeq | 0
~ do you want some coffee; would you like some tea; want some water; can i get you a drink
! \b(do you want|would you like|want) (some|a|a cup of) (coffee|tea|water|drink|juice|milk)\b
= h: I'd love some. Just how it comes. // b: You're waiting on me! What a day.
`;