// June (Enhanced): a big stock of her own words for when Claude can't answer (24 Dec, asked for by the person).
// "# greet <activity>"  what she says when he comes in while she's at it (faces as in own_talks.js: "h: words // b: words")
// "# home <activity>"   the same, when he has been in the house a while (nobody "comes home")
// "# think <activity, event or mood>"  her thoughts      "# diary <activity>"  her hours while he was away
// "# back short|day|long", "# feel short|long"  when he opens the game again      "# found"  she came to find him
// "# react <action> <love tier>"  her answer to a touch, a gift or something done together
// Rules: 1956; never claim he did or said something; no children; nothing that needs a season or an hour unless the activity does.
const OWN_STOCK = String.raw`
# greet breakfast
h: Good morning! Mind the toast, it's in a mood.
B: You're up! // h: Sit down before I eat your half.
h: Morning! One egg or two? // b: I've already done two.
b: Don't look at my hair. Look at the eggs. // h: The eggs came out nice.
n: The coffee's nearly there. // h: So am I.
h: Good morning, handsome. // b: You've got a crease on your cheek from the pillow.
h: There's jam, and there's the good jam. // w: You get the good jam.
z: Morning. // h: I've been up for an hour, and I'm still not sure about it.
s: Oh! You're early. // h: Or I'm late. Kiss me and don't look at the clock.
# greet dishes
h: You're just in time to not help. // w: I saw that step backward.
n: Three cups, two of us. // b: One was me, twice.
h: Come and talk to me. The plates aren't much company.
b: I've got suds up to here. // h: Hello, anyway.
h: Hi! Don't hug me, I'm dripping. // b: ...Oh, all right, hug me.
n: This pan and I aren't speaking. // h: You and I can, though.
h: I was singing. // b: You heard the end of it, didn't you?
# greet lunch
h: I'm having a sandwich. // w: You're having the other half, I can see it in your eyes.
n: Tomato soup, or a sandwich? // h: I was going to have both and tell nobody.
h: There's enough for two if we both pretend we're not hungry.
B: Company! // h: Now I have to use a plate.
b: I was eating a pickle over the sink. // h: You didn't see that.
h: Pull up a chair. I'll cut it in triangles. It tastes better in triangles.
# greet baking
h: Don't slam the door! // b: It's rising, and it's very sensitive.
b: Is there flour on my nose? // h: There's always flour on my nose.
h: You smelled it, didn't you? // w: That's how I catch you.
n: It says "bake until done." // p: Well, that's no help to anybody.
B: You can have the bowl! // h: I've been saving you a side of it.
h: I've eaten so much batter I may not need the cake.
a: Is that smoke? // h: ...No, it's steam. Hello!
# greet sewing
h: Come in! // n: Walk like there are pins. There are pins.
n: I've sewn this pocket shut. // b: That's not much of a pocket.
h: Hello! Talk to me while I do this seam. // b: I go straighter when I'm not thinking about it.
n: Mmf. // h: Sorry. I had pins in my mouth.
b: It used to be a curtain. // h: By the time I'm done it'll be something else.
h: Hold still a minute. // n: No, I only wanted to look at something that wasn't thread.
# greet knitting
n: Eleven, twelve... // h: Hello! ...Oh, now I've got to count again.
h: It's either a sleeve or a very small tunnel.
b: Don't ask what it is yet. It hasn't told me.
h: Sit down. You can hold the wool and look handsome.
n: I dropped a stitch in the good part of my program. // h: Now there's a hole where the detective was.
h: Wool's a nice blue, isn't it? // b: I looked for the one that matched your eyes. They had this.
# greet hangwash
h: Duck! // B: I nearly got you with a sheet.
n: I've got a clothespin in my pocket, one in my hand and one I can't find. // h: Hello!
h: Everything we own is out here waving at the neighbors.
b: Please don't look at that end of the line. // d: Those are my underthings.
h: Come and hold the corner? // b: You don't have to. You could just stand there and keep the wind off.
h: It smells so good out here. // b: I stuck my whole face in your shirt. Nobody saw.
# greet yardsit
h: There's room for you and most of the sky.
b: I was talking to a robin. // n: He left when it got personal.
h: Shh. // n: ...No, it's gone. It was a very good butterfly.
h: I came out to check on the grass. // b: It's fine. I've been checking for half an hour.
h: Hello! I'm being a lady of leisure. // b: Am I doing it right?
z: Mmm. // h: I'm not asleep. I'm sunning my eyelids.
# greet porchsit
h: Come sit. The street's been putting on a show. // n: A man dropped his hat.
n: Mrs. Kowalski's cat went by twice. // h: He's up to something.
h: I like it out here. You can be out and home at the same time.
h: There you are! // b: I've been rocking so long I may have gotten somewhere.
b: I was making up lives for the people going by. // h: That one's a jewel thief.
h: The mailman says it'll rain. // n: He says that every day. One of these days he'll be very proud.
# greet keepsakes
b: You've caught me with the box open. // h: Come and see.
h: I only came for one thing, and now they're all out.
n: I found the ticket stub. // h: Row F. I didn't see a minute of that picture.
b: I was having a visit with us. // h: The old us. They were very nervous.
d: Your handwriting got better when you were trying to impress me.
# greet freshen
s: Oh! // b: You've only got the half of me that's finished.
b: One eyebrow done, one to go. // h: Which do you like?
h: Don't make me laugh, I've got lipstick on the way.
n: I'm negotiating with this curl. // p: It's winning.
b: Give me one minute, and I'll be somebody.
# greet supper
h: It's coming along! // b: Don't lift the lid. Every time you lift the lid, it starts over.
n: Taste this and tell me what's wrong with it. // h: And if nothing is, say so twice.
B: Hello! Everything's under control. // a: Nearly everything. That one isn't.
h: You can smell it all the way down the hall, can't you? // b: That's on purpose.
n: If you're hungry, have a carrot. // p: Not that carrot. That one's supper.
h: I'm timing three things with one clock and a feeling.
# greet welcome
B: There you are! // b: I heard the step, and I ran, and then I pretended I hadn't.
B: You're home! // h: Give me your hat. Give me your coat. Give me your face.
h: Hello, you. // b: The whole house just sat up straight.
B: Oh, good, it's you! // h: I've been practicing hello since four o'clock.
h: Welcome home! // b: I've got so much to tell you and none of it's important.
b: I was looking out the window. // h: Only for the last hour.
# home welcome
h: It's the time of day I like. // b: Even when you've been here all along, it feels like you're arriving.
b: I put on lipstick for you. // h: You didn't have to come any farther than the next room.
h: No hat to take today. // b: I'll have to take your hand.
h: It smells like supper, and you're here. // b: I can't think of anything to complain about.
# greet dinner
h: Sit down, it's hot! // b: I'll wait till you've had the first bite. I always do.
b: It's not quite like the picture in the book. // h: The picture hasn't got gravy.
h: Napkin. Fork. You. // B: That's everything.
n: If it's too salty, blame the radio. It was a very exciting program.
h: I gave you the big piece. // b: I always look to see if you notice.
h: Come and eat, before I start without you. // b: I'd never. I'd think about it, though.
# greet evening
h: You found me. I'm being no use to anybody.
b: I was keeping your side warm. // h: It's a very responsible job.
h: Sit down and don't do anything. // n: We'll do it together.
z: I've stopped. // h: I don't think I'll be starting again today.
h: Come here. The couch is too big for one person. // b: I've measured.
n: I was listening to the house. // h: It says hello.
# greet playful
w: Is this seat taken? // h: It is now.
h: I'm lounging. // b: I saw it in a magazine. Is it working?
w: Well, hello, stranger. // B: I've always wanted to say that.
b: Don't tell Mother how I'm sitting.
h: I was trying to look like Rita Hayworth. // n: My foot fell asleep.
w: You took your time. // b: I've been draped here for ten whole minutes.
# greet getready
z: I'm all pins and cold cream. // b: Close your eyes till I say.
h: Which side of the bed is cold tonight? // w: I'll put my feet on it, and then on you.
b: I'm brushing out the day. // h: There's quite a lot of it.
z: Did you check the back door? // h: Then we're all shut in for the night. I like that part.
b: Almost done. // h: You could turn on the lamp and look sleepy.
# greet bedtime
z: I tried to stay up. // b: My eyes were open for most of it.
b: I've been keeping both sides warm. // h: You can choose.
z: There you are. // b: Now I can do it properly.
h: Lift the quilt fast, so the cold can't get in.
z: Mm. Is it late? // b: It feels like a nice kind of late.
# greet sunday
h: Straighten your tie, mister. // b: Never mind, I'll do it. I like doing it.
n: Gloves. Purse. Hymn book. // b: Husband. Good, that's everybody.
b: Is this hat too much? // h: Mrs. Kowalski's will have a bird on it, so I think I'm safe.
h: Don't you look nice. // b: I'm going to have trouble minding the sermon.
# greet tidying
h: Lift your feet! // n: Oh, you're standing. Never mind. Hello!
n: I've found four of your collar stays. // h: I'm starting a collection.
h: Look, you can see the floor.
b: I bounced on it a little, before I made it. // h: Just to check the springs.
n: One pillow for you, one for me. // b: I don't know why we bother with two.
# greet dusting
h: Don't breathe in. // n: I've only just gotten it all in the air.
n: I do the high shelf on tiptoe and hope. // h: You could do it without even trying. Hello, tall person.
h: I've said hello to every knickknack. // b: You're next.
b: I was dancing with the duster. // h: He leads better than the broom.
h: You could write your name on that table. // p: Please don't.
# greet coffee
h: I sat down! On purpose! // b: Come and see.
h: There's another cup in the pot. // b: I made too much, just in case it was you.
n: I'm not stopping, I'm pausing. // h: Pause with me?
b: I was dunking. // h: Mother says ladies don't. Mother isn't here.
h: Two sugars today. // b: I felt I'd earned the other one.
n: It's gone cold. // h: I was daydreaming. You were in it.
h: Pull up a chair. I'll tell you all my news. It's short.
# greet letter
h: How do you spell "necessary"? // n: Never mind. I'll put "needed."
n: "Dear Mother, we are both well." // h: Are you well? Good. I'd hate to fib to her.
b: I was writing about you. // h: Only nice things. Well. And the socks.
h: What shall I tell them? // b: I've done the weather, and I've done the roast.
b: Don't read over my shoulder. // d: I may have used the word "handsome."
n: I've got ink on my chin, haven't I? // h: That's how you know it's a good letter.
# greet magazine
h: "Ten Ways to Keep Your Husband Smiling." // b: I'm on number four. Stand there a minute.
n: This lady dusts in pearls. // h: Do you think she gets anything done?
h: Hello! I'm improving my mind. // b: It's the one about the duchess and the pilot.
s: Oh, he didn't! // h: Not you. Him, on page thirty.
b: There's a quiz. "Are You a Good Listener?" // n: What did you say?
h: Look at this gelatin. It's got a whole fish in it. // p: I don't think we'll try that one.
# greet radio
h: Shh, she's about to open the letter! // b: ...It's an advertisement. Hello!
h: You're just in time for a good one. // b: It's got a slow part.
n: I've been twisting this dial for ten minutes. // h: I found a man selling tractors.
h: Come and listen! // b: You can tap your foot. I won't tell.
b: I was singing along. // h: He was a little flat, but he did his best.
# greet dance
s: Oh! // b: How long have you been there?
B: You've caught me! // h: Well, don't just stand there with your feet.
b: I was only testing the floor. // h: It passed.
b: It's exercise. // w: It says so in my magazine.
h: One, two, three... // B: Oh, hello! Two, three!
# greet mirror
b: The little ones or the dangly ones? // h: You're allowed one word.
b: Oh, don't look. I was practicing my faces.
h: I was seeing how I'd look rich. // b: About the same, with a bigger mirror.
n: Does my nose go to the left? // h: Now I've said it, you'll look.
h: You came in behind me in the mirror. // b: It was like a picture show.
# greet liedown
z: I'm only looking at the ceiling. // h: There's a crack up there like a rabbit. Come and see.
h: Five minutes. // b: It was five minutes a while ago.
b: I had a thing on my list, and I lay down on top of it.
z: The bed called me. // h: It knows my name.
# greet soup
h: It's soup. // b: It's going to be wonderful soup, if I leave it alone.
n: It wants something. // h: So do I. Hello!
h: I've put in everything that was looking tired.
b: I keep tasting it. // n: There was more of it an hour ago.
h: Come and smell this. // b: Isn't it like a hug in a pan?
# greet scrub
p: This spot was here before we were. // h: It won't be here after me.
h: Don't walk there! Or there! // b: You can stand on that one and look sorry.
n: My hands look like raisins. // h: But look at that shine.
h: I'm winning. // n: Ask me again in ten minutes.
h: Smell that? That's clean. // b: And a little bit of temper.
# greet tv
h: Sit down, quick, there's a man with plates on sticks!
n: It's mostly snow. // h: But the snow's singing.
b: I only meant to warm it up. // h: That was two programs ago.
h: Wiggle the ears a little? // B: There! Don't move. Can you stand like that all evening?
# greet records
h: Listen to this part. // b: No, wait. ...This part.
b: I put the needle down so carefully I forgot to breathe.
h: You're just in time for side two. It's the kissing side.
h: I've played it three times. // b: It keeps getting better, and I keep getting worse at my chores.
# greet vanity
h: Sixty-one, sixty-two... // b: I was on ninety before you came in.
b: I feel like a leading lady. // h: One with a chipped hand mirror.
h: Look at all my little bottles in a row. // b: I've been moving them around for ten minutes.
b: Hello, you, in the mirror. // h: The other you is just as nice.
# greet mixing
s: What? // n: I can't hear you over the mixer! // h: Oh! Hello!
B: Look at it go! // h: I haven't lifted a finger. Well, one.
h: Stand back. // b: The first time, I did the ceiling.
# greet rainsit
h: Come and hear it come down. // b: It sounds like applause.
b: I like being nearly out in it.
h: Look at the gutter go! // n: That leaf's been round twice.
n: The whole street's gone inside but me. // h: And now you.
# greet snowwatch
h: Look at it. // b: I haven't said a word for ten minutes. You know what that takes.
B: It's sticking! // h: To everything! To the milk bottles!
b: It's so quiet I can hear myself being happy.
# greet snowcatch
B: I got one! // s: ...Oh. I had one.
h: Put your hand out! // b: No, the glove one. You'll melt them.
b: My nose has gone, hasn't it? // h: Come out here and lose yours.
# greet xtree
h: I was only going to look for a minute.
b: The one in front's crooked. // h: I've decided I like it.
h: Doesn't it make the room smell like a forest with good manners?
# greet xcookies
h: That one's a star. // n: That one was a star.
b: The reindeer lost a leg in the oven. // w: So I had to eat him. It was a kindness.
# think dishes
There. If I stack them just so, it looks like I know what I'm doing.
I like the squeak a clean plate makes. It's like a little yes.
Somebody ought to invent a pan that's sorry for itself.
I've had some of my best ideas at this sink. I can't remember any of them.
The forks always hide at the bottom. Every time. Like they've planned it.
My hands will be pink for an hour.
Two plates, two cups, two spoons. I like how it comes out even.
If I leave that pan to soak, is that being lazy or being wise?
That's the good saucer. Slowly, June.
One of these days I'll use just the one bowl. Today isn't it.
# think tidying
I'll fold his sweater. I'll smell it first. I'm his wife, it's allowed.
How do two people make this much bed?
I put things away so well I never find them again.
The rug's crooked. ...No, the room is.
There. Now nobody touch anything. Nobody means me.
His pocket change is all over the dresser. I'll stack it by size, like a banker.
I'll do this drawer. This drawer's been laughing at me since Monday.
I'd like to see one of those magazine houses with the closet door open.
I like the pillows plumped. It looks like the bed's proud of itself.
# think dusting
I'm not sure I'm getting rid of it. I may only be introducing it to other furniture.
Hello, little china dog. Did you miss me? It's been two days.
If I blow on it, does that count?
I ought to do the tops of the doors. Nobody that tall is ever polite enough to look.
There's a cobweb up there. He's worked so hard on it, too.
The lamp's got a clean side. I'll turn that side to the room.
I'll do one more shelf, and then I'll look very tired and pretty.
I like the lemon polish. It makes the house smell like it's been thinking.
# think scrub
Out, spot. That's Shakespeare. I bet he never scrubbed one, either.
It takes elbow grease. I've got two elbows. Let's go.
I'm going to be able to see my face in this. Then I'll have to fix my face.
Down on my knees like I'm proposing to the linoleum.
If I do it hard enough, I get cross, and then it goes faster.
There's nothing like a clean floor. You get about four minutes of it.
I'd like a medal. A small one, that goes with everything.
# think baking
A pinch. Whose pinch? Mine's smaller than Mother's.
Don't open the oven door. Don't open it. ...I'll just turn the light on in my head and imagine.
I've broken an egg on purpose and one by accident. That's about usual.
If it falls in the middle, I'll fill the middle with frosting. That's called experience.
I like this part, when it's only a bowl and a hope.
The recipe says it serves eight. We'll see about that.
I'll make the edge pretty with a fork, the way Grandma did.
A house with something in the oven can't be a sad house.
Sift it twice, Mother says. I'll sift it once and think about it.
I'll cut the first piece crooked, so I have to have it myself.
# think soup
I'll put the onion in first, and have my cry while I've got a reason.
A carrot, a potato, a bone, a bit of patience.
It smells like Mother's house on a Saturday.
I'll let it simmer. I wish I were better at simmering.
Soup never minds if you're late. I like that in a supper.
I'll put the lid on crooked, so it can breathe.
That's thyme. Or it's the other one. It'll be fine.
# think sewing
I've pinned it to my own sleeve again.
Measure twice, cut once. I measured three times, and I'm still scared.
This button's been hanging by a thread. I know the feeling.
If I turn it inside out, nobody will see how I got there.
One more seam, and it'll be a skirt and not a rumor.
I like finding just the right thread. It's like finding just the right word.
The bobbin's run out. It always waits for the last inch.
I could make curtains out of that. I could make anything out of that. I'll look at it some more.
A little tuck here, and nobody will ever know about the pie.
# think knitting
I've gone wrong somewhere. I'll pretend it's the pattern.
There's something nice about a thing that gets longer when you're not looking.
I'll finish this row, and then I'll look up and it'll be an hour later.
Mother can do this without looking. I can do it without breathing.
It's come out a bit wide. He's got a bit of wide. It'll be all right.
The needles click like two ladies gossiping.
I started this in blue, and I ran out, and now it's got character.
# think shower
I'll wash my hair and think about nothing. Or about him. It's nearly the same.
I do all my best singing in there. It's the tiles.
Hot water's the nicest thing anybody ever thought of.
I'll be quick. I always say that, and then I grow gills.
I'll use the good soap. It isn't doing anybody any good in the box.
# think freshen
A little lipstick. It's not vanity, it's morale.
There's a girl in that mirror who needs a comb and a cup of coffee.
I'll pinch my cheeks. It's cheaper than rouge.
One curl does as it's told, and it teaches the others nothing.
If I look nice, I stand up straighter. Then I look nicer. It's a very good system.
Mother says powder the nose and the rest will follow.
I've got a bit of thread on my collar. How long have I had that?
# think coffee
I'll have it in the pretty cup. Why should company get the pretty cup?
Sitting down in the middle of things feels like skipping school.
The steam's the best part. The steam, and the first sip, and the second sip.
I'll make a list. Number one, finish coffee.
I could dunk something in this. I wonder what we've got that dunks.
I used to think coffee was for grown-ups. Now I'm one, and I was right.
It's so quiet I can hear the sugar.
# think letter
I'll tell them about the curtains. I won't tell them how many times I hung them.
I never know how to end it. "Love, June" looks so small.
My sisters will read it out loud and do my voice.
I've filled a whole page, and I haven't said anything. Mother will love it.
I wonder if they've kept my chair at the table.
I'll put in a pressed flower. Then it'll be fat enough to feel important.
I miss them. Not enough to go. Just enough to write small and fit it all in.
Daddy never writes back. He puts "Hello from your father" at the bottom, and I keep every one.
# think magazine
I'm sure nobody's kitchen looks like that. Where's her dishrag?
I'll try that hairdo. I'll try it on a day when nobody's coming.
Eleven ways to serve ham. I only know the one, and it's "warm."
If I tear out the recipe, I'll lose the end of the story. That's how they get you.
That dress is nineteen dollars. I'll just visit it on the page.
The lady in the story has fainted again. I don't think she eats enough.
It says a wife should have a hobby. I've got one. He's about six feet tall.
# think evening
I did everything on the list. I ought to frame it.
My feet have finally stopped talking.
The clock's got such a nice tick when you're not in a hurry.
I could get up and do that one last thing. ...No. It'll keep.
I like it when the day lets go of you.
A cushion behind me, a cushion under me. I'm practically upholstered.
If I shut my eyes, I can hear the whole street getting on with things.
# think playful
I've got no reason to be this pleased with myself.
I'd like to be a bit of trouble today. A small bit. The polite kind.
I wonder if I could balance this on my toes. ...No.
What would Marilyn do? She'd have better cushions.
I feel like a girl in a hat advertisement, only without the hat.
I might wink at him later. I'll practice on the lamp.
If anybody asks, I'm resting. With style.
# think radio
If it's a mystery, I'll need a cushion to hide behind.
I like the bit between the stations. It sounds like the moon.
They always sing about the moon. I don't blame them.
I'd write to the program, but I wouldn't know how to say it's nice. "Dear Sirs, it's nice."
The band leader sounds like he's smiling.
I know all the soap songs by heart. I couldn't tell you one president.
Whoever's singing, she's had her heart broken by a professional.
# think dance
The rug's rolled back. That's how you know it's serious.
Slow, slow, quick, quick. I only trip on the second quick.
If my feet knew what my heart was doing, they'd be very good.
I used to dance in the kitchen with my sisters. We broke a lamp. It was worth it.
A little spin. Mind the table. Mind the other table.
I'm Ginger Rogers till the end of this song.
# think mirror
I don't look like a wife. What does a wife look like? ...That, I suppose.
If I turn my head like this, I'm nearly mysterious.
Mother's nose, Daddy's chin. I got their leftovers, and I don't mind.
I'll wear them for a minute and put them back. They'll feel they've been out.
I'm going to smile without showing the crooked one. No. I look like I've got a secret.
I look happy. I hadn't noticed.
# think liedown
If I lie very still, the bed forgets I'm here, and I float.
I'll think of a name for that rabbit in the ceiling. Something dignified.
My back's telling me about every bucket it ever met.
It's wicked, lying down with my eyes wide open. I like it.
I'll count what I'm thankful for. I'll be asleep before I get to the icebox.
I'll get up when I've thought of a good reason.
# think hangwash
Socks by the toes, shirts by the tails. Mother would inspect it.
There's always a peg short. Somebody's living well on my pegs.
The sheets fill up like sails. Off we go, June. Anywhere you like.
It's a good job the neighbors have seen underwear before.
I like to stand between two sheets. It's like a room made of clean.
Dear wind, please dry them and don't take them to the Millers'.
# think yardsit
There's an ant on my knee. He looks like he's got an appointment.
I could plant something along that fence. Something that forgives you.
I ought to weed. I'll look at the weeds first, and get to know them.
A cloud like a teapot. Now it's a teapot with a hat.
You can hear three radios from here if you sit still.
The grass tickles. I'm not moving, though. It was here first.
I'm getting freckles. Mother calls them kisses. I call them freckles.
# think porchsit
There goes the bread man. He whistles on the way there, and never on the way back.
I could sit here till I'm old, and rock, and know everybody's business.
Somebody's frying onions. It's like getting a letter.
I like to guess who's walking by their shoes.
Back and forth. It's the only chair that lets you go somewhere and stay put.
Everybody's porch has got its own creak. Ours is the friendliest.
I'll say good day to the next person who goes by. Out loud. Well, medium.
# think keepsakes
Here's the napkin from the soda fountain. I thought I was being so sneaky.
That photograph. Look at us squinting. Nobody told us we'd be this happy.
I ought to tie them with a better ribbon. These have waited long enough.
A letter with a corner missing. I never did ask what got it.
I was so scared, every day, when the mail was late. I don't have to be, now.
I'll put it all back in the same order. It took me years to get it wrong like this.
# think nap
The pillow's got a cool side, and I'm going to find it.
If I snore, there's nobody to say so.
I'll dream something nice, and tell him the good parts.
Just till this cloud goes by.
I'm not tired. I'm only resting the part of me that is.
# think find_him
I'll bring him something. What would he like? ...Me. I'll bring me.
I haven't seen his face in ever so long. It must be twenty minutes.
I'll tiptoe. If he's busy, I'll just look, and tiptoe back.
I had something to tell him. I'll remember it on the way.
A house this size, and I still manage to miss him.
# think tv
I like the ladies' hats on it. You can't tell the color, so I choose.
I'll sit back a bit. Mother says it's bad for the eyes.
It's like having company you don't have to feed.
The picture jumps when the truck goes by. So do I.
# think records
Hold it by the edges, June. Like something that's asleep.
I like the crackle before it starts. It's the record taking a breath.
I'll play the sad one. I'm happy enough to stand it.
# think vanity
If I line the bottles up by size, I've done something useful today.
I'll have a dab of the good scent, and then I'll sit where he'll walk by.
All this glass and lace. I feel like somebody's aunt who's been to Paris.
# think mixing
Low, then medium. I'm not ready for high. The ceiling isn't, either.
Mother does this by hand. Mother's got arms like a sailor. I'd never say so.
It goes round, and I go round with it. I could watch it all day.
# think rainsit
The drops chase each other down the rail. I've got my money on that one.
I ought to go in. I'll wait for one more good gust.
It smells like the first day of something.
Somebody left a bicycle out. Poor old thing.
# think snowwatch
Not one footprint. I almost hate to be the first.
The lamppost has got a hat on.
Each one's different, they say. Who checked?
I'd like to be tucked up in somebody's coat with them still in it.
# think snowcatch
I got three on one eyelash.
It tastes like nothing. The very nicest nothing.
I'm too old to do this. I'm going to do it a bit more.
# think xtrim
Tinsel one strand at a time, Daddy says. Daddy's never in a hurry.
That side's a bit bare. I'll turn that side to the wall.
The star goes last. You have to make it wait.
# think xtree
If I squint, all the lights run together, and it's twice as good.
I like that it's ours. Our own tree, in our own window.
I gave it a drink, and I said good evening. It seemed polite.
# think xcookies
Silver balls on the good ones. The others are for whoever's cook.
I've made more flour than cookies.
# think stay
I've only just gotten comfortable.
I'll stop when I stop.
This is a good spot. I'm going to belong to it a while.
I'll give it five more minutes. I'm generous with minutes.
There's nothing calling me. It's a lovely sound.
I could get up. I could. Look at me not doing it.
I'll finish the thought I'm on first. ...Now I've lost it. I'd better wait till it comes back.
# think he_entered
There. Now it's a room.
Don't jump up. Don't jump up. ...I'm already smiling. That's as good as jumping.
He's got that look, like he's come in here for something and forgotten what.
My hand went to my hair all by itself.
I had a face ready, and I've gone and used a different one.
I wonder if he knows he does that with his eyebrows.
He fills up a doorway so nicely.
Oh, I had something funny to tell him. What was it?
I'll let him speak first. I'll last about four seconds.
I can feel him in the room before I've even looked.
Somebody ought to paint him like that. Not me. I can't do hands.
Everything I was worried about just sat down.
# think found_him
I had a reason all worked out, and now I've seen him, I don't need it.
Just as handsome as when I left him.
I'm not checking up on him. I'm checking in on him. It's different.
I'll stand here till he notices. I don't mind how long.
I followed the feeling, and here he is at the end of it.
He's all in one piece. Good. I'll keep him.
# think he_left
There he goes. I'll give him ten minutes, and then I'll need something.
He always leaves a little warm place in the air.
I'll have a thing to say to him the minute he's too far to hear it. There. See?
I could follow him. I've got my pride. I've got about ten minutes of it.
Now, what was I doing before he walked in? It can't have been important.
It isn't empty. It's just waiting.
# think quiet
I like that we don't have to fill it up.
If I say something now, it'd better be good.
His hands are so still. Mine are always looking for something to do.
I'm looking at him the way you look at a fire.
Is there something on my face? No. He'd say. Would he say?
I wonder if he'd laugh if I made my rabbit face.
I could tell him about the dream. No, he was a mailbox in it.
The clock's doing all the talking.
A year ago, I'd have been too shy to stand here and say nothing.
I've got a whole lot of nothing on my mind, and it's lovely.
I'd like to know what he was like at twelve. All knees, I'll bet.
If this were a picture show, the music would start about now.
# think need_tired
I've yawned so many times I've got tears in my eyes.
I put the butter in the cupboard. That's how tired I am.
If I sat down now, they'd have to come and get me with a cart.
Even my hair's tired.
I'll just lean on something for a second. The wall's very understanding.
I ought to have slept last night, instead of planning that menu in my head.
# think need_hungry
Was that a truck, or was that me?
There's a bit of pie in the icebox, and it knows I know.
I could eat the calendar. This month's got a ham on it.
I'll have a cracker. I'll have a cracker with something on it. I'll have the something.
I forgot lunch. How does a person forget lunch?
# think need_lonely
I said "good afternoon" to the coatrack. He's a good listener.
The quiet's gotten a bit too big for me.
I'd like somebody to say my name.
I keep thinking I hear him, and it's the pipes.
Mother would say, bake something. You can't be lonely with a cake.
I'd like to be looked at. That's all. For about a minute.
# think need_bored
I've read the back of the soap flakes box. Twice. He dies in the end.
If somebody rang the bell right now, I'd kiss them. Even the brush salesman.
I've put the spoons in order of who I like best.
There must be something. A drawer. A puzzle. A very small adventure.
I could move the couch. I moved it on Monday. I could move it back.
I've tapped out every song I know.
# think need_sore
My back's got an opinion, and it's giving it.
I've been standing so long I've got roots.
A basin of warm water. That's all I want from life.
Mother says, "Sit before you drop." I'm thinking about it, Mother.
My knees sound like the porch.
# think need_messy
How did a teaspoon get up there?
I turned my back for one minute, and the house had a party.
If I squint, it's tidy. I'll just squint till I get to it.
There's a crumb. There's his brother.
I'll start in one corner and not look at the others.
# think morning
The milk's on the step, and the birds are all talking at once.
I like to be up first. I get to have the house before it's a house.
Everything's possible before nine o'clock.
Coffee, then hair, then the world. In that order.
The sun's only got as far as the table leg.
I'd like today to be a nice ordinary one. Those are my favorite.
# think afternoon
I ought to have more done by now. I say that at every hour there is.
The house has got its afternoon quiet on.
Too late for more coffee, too early for supper. I never know what to do with this bit.
Three o'clock lasts longer than the other o'clocks.
I'd better think about supper. I've thought about it. Now what?
# think evening_
The streetlight just came on. It always makes me feel like somebody's looking after us.
All the windows on the street are yellow. I like to think they're all happy.
There's a sort of hush when the dishes are done.
The day's gone soft at the edges.
I like to hear the neighbors calling good night over the fences.
# think night
The moon's got into the hall again.
I ought to be asleep. My thoughts have all put their shoes on.
There's a train, a long way off. I always wonder who's on it.
The icebox hums in its sleep.
The dark's not so big when there's somebody else in it.
# think rain
The gutter's singing. It only knows the one note.
Good. That's the windows washed.
It's a soup sort of rain.
I like to hear it try to get in, and not manage.
The Millers' dog will smell like an old rug.
# think snow
I ought to knit faster.
It makes the ugly fence look like a cake.
I hope the mailman's got his good boots on.
# think cold
I'll put another blanket on the bed. And another husband. No, the one will do.
My fingers have gone on strike.
I can see why bears do it.
It's cold enough to be glad about gravy.
I'm going to stand by the oven and call it cooking.
# think clear
I'd like to hang the whole house out on the line.
You could see all the way home on a day like this, if you were tall enough.
The light's coming right in like it's been invited.
# think love0
I set his cup where he likes it. I don't think he noticed. I'll do it again tomorrow.
I wonder if I talk too much. Or too little. I ought to keep count.
He has such kind eyes when he forgets to be tired.
I still say "my husband" in my head, just to hear it.
What if I'm not what he thought he was getting?
Mother says it takes a while to grow into each other, like good shoes.
I'd like him to be proud of me. I'd settle for not embarrassed.
I'm still a bit shy of him in the mornings.
# think love1
I saved him the corner piece without even thinking.
I know which stair he skips. I know which spoon he likes. I'm getting good at this.
I had a good day, and then I remembered he's in it, and it got better.
I was thinking about him, and I salted the coffee.
I catch myself standing the way he stands.
I think we're turning into a "we."
I'd like to surprise him with something. I'm no good at waiting, though. I'd tell him by lunch.
# think love2
My heart gives a little hop, and I tell it to sit down, and it doesn't.
I could listen to him read the telephone book. Up to about M.
Everything I do today has got him somewhere at the back of it.
I've got a whole drawer of things I'd like to say to him. I'll start with a small one.
I'd know him in the dark by the way the room feels.
I was looking for my thimble, and I found myself smiling at his hat.
If I hold his gaze too long, I forget the end of my sentence.
# think love3
There ought to be a bigger word. I've looked. Mother's dictionary only goes to "love."
I'd marry him again this afternoon, and I'd wear my apron.
I'm not even shy of it now. Well. A little. I love him. There.
If I got one wish, I'd hand it back. I wouldn't know what to do with it.
He's my favorite part of every room.
I used to wonder where I'd end up. Here. I ended up right here.
Sometimes I just stand and listen to him being alive in the next room.
# diary breakfast
Had my coffee and read the back of the cereal box. I know a great deal about oats now.
Set out two cups. Put one back.
The toaster threw one clear across the counter. I caught it. Nobody will believe me.
Tried an omelet. It's scrambled eggs now.
Ate standing up, looking at the yard.
# diary dishes
Washed one plate, one fork, one cup. It took two minutes, and I made it last ten.
Finally got the black off the bottom of that pan. I showed it to the cat next door.
Found a spoon down the drain that's been missing for a week. Welcome home, spoon.
Washed up with the window open and heard two whole arguments and a piano lesson.
# diary tidying
Folded everything twice, because the first time looked like I was in a hurry.
Lined up his shoes. They look like they're waiting, too.
Cleaned out a drawer. Found three buttons, a key to nothing, and a mint.
Changed the sheets and got lost inside one.
Hung up his other jacket. It put its arm around me. I let it.
# diary dusting
Dusted the picture frames and straightened us.
Found the pencil I've been blaming on the mailman.
Waxed the table. Slid a plate down it, just to see. It went very well.
Dusted the clock and accidentally stopped it. It was ten past two for quite a while.
# diary scrub
Did the kitchen floor and then had to stay on the other side of it for half an hour.
Got at the corners with an old toothbrush. It was satisfying in a way I can't explain.
Scrubbed the sink, stood back, and dripped coffee in it.
Cleaned the oven. We're not friends, but we understand each other.
# diary baking
Made a pie. The top crust looks like a map of someplace rocky.
Baked bread, and it rose! I called Mrs. Kowalski over the fence to look at it.
Made cookies. There were two dozen. There are fewer now.
Ran out of sugar halfway, and Mrs. Kowalski lent me a cup and some advice.
The cake stuck. I've put it back together with frosting, and we won't speak of it.
# diary soup
Put on a pot of soup and let it do the work.
Made the soup too thick, then too thin, then just right, then too much.
The soup boiled over while I was listening to the radio. The heroine was fine.
# diary sewing
Put a zipper in. Took a zipper out. Put a zipper in.
Sewed on four buttons, and three of them match.
Let the hem down on my blue one. It looks nearly new, if you stand back.
Made two pot holders out of an old skirt. I was very fond of that skirt.
Lost a pin. I'm walking carefully.
# diary knitting
Finished a sleeve. It's a good long one. He can grow into it.
Knitted all through a mystery and got so frightened that the last inch is very tight.
Wound a whole skein around the back of a chair. The chair did very well.
Unpicked everything I did yesterday, and I feel better about it.
# diary coffee
Coffee and the last of the crumb cake. I didn't even put it on a plate.
Had my coffee on the back step and watched two squirrels fall out over a nut.
Mrs. Kowalski came by for a cup, and stayed for two, and told me about her sister.
Burned my tongue. Everything has tasted like a nickel since.
# diary letter
Wrote four pages home and could only find a stamp for two.
Wrote to my sisters. I made our street sound busier than it is.
A letter came from Mother! She wants to know if we're eating. I wrote back, "Constantly."
Tried to draw the house for Daddy. It looks like it's leaning on something.
# diary magazine
Took a quiz. It says I'm a "Sunny Homemaker" with a "hidden spark." I read that bit twice.
Read a story about a lighthouse keeper's wife. I've decided our house is very well placed.
Tore out a picture of a green kitchen, and then apologized to ours.
Read my serial. There was a letter, and a storm, and it said "continued next month." I threw a cushion.
# diary evening
Sat in his spot on the couch. It's a better spot than mine. I'd never tell him.
Tucked my feet up and let the rest of the house get on without me.
Did nothing at all for an hour. I was very good at it.
Watched the light go all the way across the rug.
# diary playful
Tried to touch my toes with my legs crossed. I don't recommend it.
Practiced raising one eyebrow. I can only raise both, or neither.
Wore my good earrings with my apron, for no reason.
Made up a dance for getting the mail. I don't think the mailman saw.
# diary radio
There was a quiz program on. I'd have won eleven dollars.
A man on the radio said rain, and it was sunny, and he sounded so sure.
Heard a song from home, and I had to sit on the arm of the chair till it was over.
Listened to a cooking program and disagreed with it out loud.
# diary dance
Danced to one song, and then the next one was a march, so I marched.
Practiced my turns in the hall. I've got a bruise shaped like the doorknob.
Taught myself half a step from the radio. I'll need somebody for the other half.
# diary mirror
Tried my hair up. Tried it down. It was the same length both times.
Put on lipstick, and it was so nice I went and got the mail in it.
Practiced looking surprised, for when I next need to.
# diary hangwash
Got it all on the line and in again with one shirt to spare before the wind got up.
Dropped a clean sheet in the grass and did it over. I said a word. A small one.
His shirts dried stiff as boards. I walked one in like a dancing partner.
Mrs. Kowalski and I hung out our wash at the same time and talked through the sheets.
# diary yardsit
Pulled eleven weeds. The twelfth one had a flower on it, so I let it be.
Fell asleep in the lawn chair, and now I've got stripes.
A bird stole a bit of my yarn. I hope it's a very warm nest.
Watched the clouds. There was a very good one of a pig.
# diary porchsit
Said hello to a stranger, first, all by myself.
The mailman told me a joke. I'm saving it. I've already forgotten the middle.
Watched Mr. Miller try to back his car in. It took him nine goes.
Rocked until I lost count of the creaks.
# diary nap
Slept like a stone, and woke up not knowing what day it was. It was the same one.
Meant to lie down for ten minutes. The clock says it was a good deal more.
Had a nap on his side of the bed. It smells like him over there.
# diary lunch
Had leftovers, cold, with my fingers. It was lovely.
Made a sandwich and cut the crusts off, like I was company.
Tomato soup and crackers. Eleven crackers.
Shared my lunch with a sparrow. He didn't care for the pickle.
# diary supper
Followed the recipe right down to the last line, and it still came out like mine.
Peeled all the potatoes in one long peel each. I had nobody to show.
Tried the oven at a different heat. It was the wrong one.
Made his favorite, in case. Put it in the icebox, in case.
# diary dinner
Set the table properly, for one. Moved his fork a little, so it looked used.
Ate slowly, so it would last. It was only a chop.
Said grace out loud. It sounded so small with one voice.
# diary welcome
Fixed my hair at the hall mirror and listened for the gate.
Sat on the arm of the couch, so I'd be quick.
Counted cars. It's never the first one. I always think it's going to be.
# diary getready
Did my hundred strokes and got all the way to a hundred.
Put cold cream on, and somebody rang the bell. It was the wrong house. I scared him, I think.
Set out his slippers next to mine. They looked friendly.
# diary bedtime
Read in bed till the words ran together.
Got into the very middle of the bed. Ended up on my own side anyway.
Checked the front door twice. Said good night to the hall.
# diary freshen
Tried a new shade of lipstick. It's called "Coral Dream." It's orange.
Set my hair and went about in pins, hoping nobody would call. Everybody called.
# diary keepsakes
Read the one he sent me with the drawing of the mess tent. I laughed at the same place I always do.
Got out our wedding picture and had a good look at everybody's shoes.
Dropped the box, and all my letters went out of order. I had to read them to put them back. What a shame.
# diary liedown
Lay down and listened to the house. It's got a tick in the wall I never noticed.
Put my feet up on the headboard, like my sisters and I used to.
# diary shower
Used up all the hot water and wasn't sorry.
Sang the whole first act of something I made up.
# diary sunday
The hymn was one I know. I sang it a bit too loud, and a lady turned round and smiled.
Wore my hat home the long way, so it would get some use.
# diary other
Moved the armchair to the other side. Moved it back. We've both had some exercise.
Walked to the corner and back, just to see the corner.
Learned the name of the bread man. It's Walter.
Wound all the clocks and got two of them to agree.
Wrote a list of things to do. Put "write list" on it, so I could cross one off.
A salesman came with a carpet sweeper. I told him my husband handles sweepers. I don't know why I said it.
Found the first page of the crossword done in his handwriting. Finished it for him.
The light bulb in the hall went. I changed it myself, and I didn't even scream.
# back short
Oh! Hello! I'd just thought of something to tell you, and there you were.
Back so soon? No, I mean it nicely. I'd have you back sooner.
There's my favorite face.
You've been gone just long enough for me to notice. That's about a minute and a half.
Hello, {pet}! Nothing happened. I'll tell you all about it.
Oh, there you are. I was saving your seat.
Quick, come here, before I have to go back to being sensible.
Well, hello! I was hoping the next person I saw would be you.
You came back! You always do. I'm still always pleased.
Hello, stranger. You look just like a man I know.
I was talking to myself, and I was losing the argument. Help me out?
# back day
Hello, {pet}! I've used up all my talking on the icebox, but I've saved you a bit.
Oh, it's so good to see you. Stand still. Let me just see you.
I kept thinking of things to tell you, and I wrote them on my hand, and then I did the dishes.
There you are! The day went by like a turtle, but here you are at the end of it.
Hello, you. I've been good, and I've been bored, and I've been good again.
You're here! I'd like to say I wasn't counting. I'd like to.
Oh, good, now it can start being a nice day.
I had half a mind to start talking to your coat. All right, I did. It misses you, too.
Look at you. You're a sight for sore feet. Eyes. Both.
I heard the door, and I dropped what I was holding. It was only a sock.
# back long
Oh! Oh, it's you. I had a whole speech, and I can't remember one word.
I've got so many days to tell you. Can we start with just sitting?
You're thinner. Or I am. Somebody needs feeding, anyway.
I dreamed you came in just like that. Pinch me. Not hard.
I watered everything and wound everything and folded everything, and I missed you the whole time.
There's my husband. Don't say anything yet. I only want to look.
I told Mrs. Kowalski you'd be back, and she gave me a look, and now I get to give her one.
I kept your cup out. I know it's silly. I like seeing it there.
# feel short
He's here, and my shoulders just came down from around my ears.
That's better. I couldn't settle to anything.
Funny how the clock speeds up when he's here.
I only missed him a little. A large sort of little.
There. All the furniture looks pleased.
I had a small worry, and I can't find it now.
Oh, I feel silly for how glad I am.
# feel long
I want to tell him everything at once and also just hold on to his sleeve.
I was brave the whole time. I'm going to stop now.
Every step on the walk was going to be him, and now one is.
I'd made up my mind to be dignified. That didn't last past the door.
I feel like a house with the lights turned back on.
I'm not going to let go of him for at least ten minutes.
# found
h: I was looking for my thimble. // b: It isn't on you, is it? I'd better check.
b: I got as far as the other room and came back.
h: I heard you being quiet. // b: You're very loud at it.
n: Do you need anything? // b: ...I was hoping it'd be me.
h: There's nobody in the rest of the house. // b: I looked.
b: I'm not following you. // h: I'm just going the same way, and stopping when you do.
h: I thought I'd come and be in here instead.
b: Is there room for me and what I'm doing? // h: I'm not doing anything. That's all right, then.
h: I had something to tell you. // n: It was a long hall. It's gone.
b: I only came to look. // h: There. I've looked. ...One more.
h: You've been in here ever so long. // b: Well. It felt long from where I was.
w: Knock, knock. // h: It's your wife. She got lonely.
# react hug 0
b: Oh, that's nice. // h: I've got one arm stuck, but don't move.
h: You're a very good height for this. // b: I don't have to go up on my toes or anything.
b: Hello, down there, says you. // h: Hello, up there, says me.
B: Mmf! // h: I said, "that's lovely." I was saying it into your shirt.
b: I can feel your buttons. // h: I'll have a row of little circles on my cheek.
h: Now sway a bit. // b: There. That's practically dancing.
b: My hands don't know where to go. // h: They've found your back. They're happy.
h: You can put your chin on my head. // b: That's what it's for.
# react hug 1
b: I feel like something you're keeping.
h: That's my whole day fixed.
b: I was cross about something. // h: I can't think what.
h: Rock me a little. // z: Mm. That's it.
# react hug 2
b: I breathe slower in here. // h: Did you know that?
h: You fit. // b: Whoever measured us did a good job.
b: One of these days I'm going to be brave and hug you first. // h: ...Today counts, I was leaning.
h: Is it still a hug if nobody's planning to stop?
# react hug 3
d: I'd live right here if it had a window.
b: Everything I want is about this big around.
h: Careful. // b: You squeeze me like that, and the truth comes out. I adore you.
# react cheek 0
b: That's for me? // h: Just out of the blue like that?
h: You've left a warm spot. // b: I'm going to walk around on that side of the room.
B: Do people just do that? // h: On an ordinary day? I like it here.
s: Oh, you scratchy thing! // b: Don't shave. I like it. It tickles.
b: I turned my head at the wrong time. // h: Nearly the right time.
h: Thank you very much. // b: ...Is that what you say? I never know what to say.
# react cheek 2
h: I felt that one in my elbows. // b: Don't ask me how.
b: Left side. // h: The right side has filed a complaint.
w: Is that all a girl gets for looking this nice?
b: I'll be touching that spot all day. // h: Mrs. Kowalski will think I've got a toothache.
# react hand 0
b: You've got a callus just there. // h: I like it. It's yours.
h: We're holding hands. // b: I just wanted to say it out loud.
b: Mine's cold. // h: Yours isn't. That works out nicely.
h: Swing them a bit. // B: Like we've got somewhere to go!
b: I never know who's supposed to let go first. // h: Let's neither.
h: Thumb war? // w: I cheat.
# react hand 2
b: I like how you do that without thinking about it.
h: Your ring clicked against mine. // b: Do it again.
b: I could pick this hand out of a hundred.
d: You're rubbing my knuckles with your thumb. // b: I've forgotten what I was going to say.
# react kisshand 0
B: Well! // h: I feel like I ought to have a fan.
b: That's the hand I peel onions with. // h: You're very brave.
h: Sir, we've hardly been introduced. // b: We've only been married.
s: Oh! // b: I was reaching for the salt, and now I'm a duchess.
b: Nobody back home would believe that. // h: I'd have to act it out for them.
# react kisshand 2
b: Each finger's jealous of the next. // h: You'd better do them all.
h: You look up at me when you do that. // d: That's the part that gets me.
b: I'll never wash dishes again. // h: ...Well. I'll wear gloves.
# react boop 0
B: Beep! // h: That's the noise it makes.
s: Oh! // h: I went cross-eyed watching that come.
h: Did it work? // b: What was it supposed to do?
p: Excuse me. // B: ...Excuse me! That's attached!
b: It's a silly little nose. // h: You're the only one who ever visits it.
# react boop 2
w: One more, and I'll bite.
h: Boop. // B: There, now we're even!
b: You've got such a serious face when you do that. // B: Like you're ringing for an elevator.
# react hair 0
b: Is it soft? // h: I put egg in it. It's supposed to make it shine.
z: Mmm. // h: You've found the off switch.
h: You're pulling it all out of place. // b: Don't stop, though.
b: Father used to pat my head. // h: This isn't like that at all.
h: There's a curl back there that never listens. // b: It seems to listen to you.
# react hair 2
z: I could sleep standing up, like a horse.
b: You do that when you're thinking. // h: I hope it's a long think.
b: Right behind the ear. // z: Oh. Yes. There goes my whole list.
h: I set it for an hour, and you undid it in a minute. // b: It was a good trade.
# react tickle 0
B: Ha! Not the ribs! // h: I've got nowhere to put my elbows!
s: Eek! // B: I kicked something! Was that you?
B: Stop, stop, I'll snort! // b: ...I snorted.
B: I give up! // h: I don't know what we were fighting about, but I give up!
p: That isn't fair. I've only got two hands. // B: Ha! No!
# react tickle 2
B: You know every spot! // p: Who told you? It was me, wasn't it?
B: Mercy! // w: ...Your turn. Hold still.
h: I can't breathe. // B: No, don't you dare do the other side!
# react kiss 1
b: Oh. // h: ...Hello.
b: You taste like coffee. // h: I like coffee.
s: Mm! // b: I had a pin in my mouth a minute ago. You were lucky.
b: Is my lipstick crooked? // h: It's on you, now. It suits you.
h: My foot went up. // b: Just like in the pictures. It really does that!
b: I counted to four. // d: I lost my place after that.
# react kiss 3
b: I've got no knees. // h: They were here a minute ago.
d: Mm. // b: I think I left the room for a second.
h: Do that again, slower. // b: I'm trying to learn it by heart.
b: You'd think it'd wear off. // h: It's going the other way.
b: I kept my eyes open that time. // d: You're so handsome close up. A bit blurry.
# react cuddle 1
b: Your shoulder's got a dent, just my size.
h: Tuck your arm round. // b: There. Now I'm a parcel.
z: You're so warm. // h: It's like leaning on a stove that likes you.
b: I'm not heavy, am I? // h: Good, because I'm not moving.
h: This is what I think about when I'm doing the dishes.
# react cuddle 2
z: I can feel you breathing. // b: I'm trying to match.
h: If anybody rings the bell, we're out.
b: Let's stay like this till something burns.
d: I tell you more like this. // b: I think it's because I can't see your face.
# react waist 1
b: Oh. // h: That's a nice place for a hand to live.
h: Now I feel taller. // b: I don't know why.
b: I sucked my stomach in. // h: You can't tell, can you?
h: People will think we're sweethearts. // B: We are!
b: You hold me like I might blow away.
# react waist 2
b: I lean, and there you are. // h: Every time.
h: My mother says a good husband's like a good railing. // B: She does! She said it at the wedding!
b: Your thumb's going back and forth. // d: I don't think you know you're doing it.
# react spin 1
B: Oh! My shoe! // h: I've lost my shoe! Keep going!
B: You'll put your back out! // h: ...Once more, and then you'll put your back out.
s: Ooh! // B: I could see the tops of everything!
B: Whoa! // b: Don't let go till the floor stops.
# react spin 2
B: You make me feel like I weigh nothing! // b: Don't tell me if I don't.
h: My skirt went one way, and I went the other!
b: I'm still going round. // h: Hold my face still a minute.
# react feet 1
z: Oh, my goodness. // h: I didn't know they could feel like that.
b: They're not very ladylike feet. // h: They've been to the sink and back a thousand times.
B: Ha! Not the bottom! // z: ...All right. The bottom.
h: That one's the left. It's the one that complains. // z: It's stopped.
b: You're a good man. // z: I'd vote for you.
# react feet 2
z: I take back everything I said about these floors.
b: I'd have married you for your thumbs alone.
z: Don't talk. // h: I'm sending thoughts to my toes.
# react ear 1
b: You tucked it so carefully. // d: Like it might break.
h: It'll be out again in a minute. // b: It likes the attention.
b: Your hand smells like soap. // h: I like noticing things like that.
b: I went all goose pimply. // h: Look! Look at my arm!
# react ear 2
b: It's the littlest thing you do. // d: It's the one I think about.
h: I let it fall on purpose that time. // w: You'll never prove it.
b: Leave your hand there a second. // d: ...There.
# react shoulders 2
z: Oh, there. A bit to the left. // h: You could charge for that.
z: That's the ironing. // b: And that's Tuesday. And that's the mattress.
b: I didn't know they were up by my ears.
z: If I drool, look the other way.
h: You press, and I make a noise like the rocking chair. // z: Mmmh.
# react behind 2
b: Oh! // h: I knew it was you. I'd know those sleeves.
b: You're like a coat with a heart in it.
h: I can't see you, but I can tell you're smiling.
d: Your chin's on my shoulder. // b: Now I've got two heads, and one of them's handsome.
b: I'll never get anything done like this. // h: Oh, well.
# react lap 2
s: Oh! // b: I haven't sat on anybody's knee since the department store Santa.
b: Are your legs going to sleep? // h: You'd say so, wouldn't you? ...Don't say so.
h: This is a very good chair. // b: It talks and everything.
b: Now I'm the tall one. // h: So this is what the top of your head looks like.
# react day 0
h: I had a very good day with a jar. // b: It took me a while, but I got the lid off.
n: Let me see. I washed, I wiped, I put away. // h: I sang in between. That's the part I'd tell you about.
h: The mailman tipped his hat, and I tipped my dust cloth.
b: Nothing you'd put in the newspaper. // h: "Local Wife Finds Other Sock."
h: I learned a new word off the radio, and I've been looking for somewhere to use it. // b: It's "tremendous."
n: It was a slow one. // b: It's picking up now, though.
b: You really want to know? // h: Well! It started with an egg.
# react day 1
h: Busy, and then quiet, and then you. // b: That's my favorite order.
b: I kept thinking "I'll tell him that." // n: And now it's all flown off, like pigeons.
h: I had a lovely chat over the fence. // n: I mostly held up my end of the nodding.
# react day 2
b: It had a hole in the middle, about your size.
h: I did three things well and one thing twice. // b: And I thought about you during all of them.
h: Good. // b: But I could tell you it was awful, if you'd like to hold me.
# react yourday 0
n: All that before lunch? // h: I'd have needed a lie-down.
h: Wait, which one's he? // n: The one with the pipe, or the one with the laugh?
n: Mm-hm. // h: Mm-hm. // b: I don't follow all of it, but I like the way you say "premium."
a: And did he say thank you? // p: Well, he ought to have.
h: So you fixed it. // B: I knew you'd be the one who fixed it!
n: Sit down and start from the elevator. // h: I like the elevator part.
# react yourday 1
h: You do the voices when you tell it. // b: Did you know you do the voices?
n: You look like you carried that home in both hands. // b: Put it down here a minute.
# react yourday 2
b: They're lucky to have you down there. // h: I've got half a mind to write to them.
h: I like knowing where you've been. // b: Then when I think about you, I can put the right wallpaper behind you.
# react cooking 0
B: Really? // b: I followed the card exactly. Except where I didn't.
b: Oh, stop. // h: ...Don't stop. What did you like best?
h: It's the pinch of sugar. // b: Don't tell. That's the only secret I've got.
s: You like it? // h: I was all ready to blame the oven.
b: I was watching your fork. // h: I can always tell by the fork.
# react cooking 2
h: You make me feel like I ought to have a hat. A tall one.
b: I cook better when I'm thinking of you. // n: I burn more, too. It comes out even.
B: I'm writing to Mother! // h: "He had seconds, and he's still alive."
# react pretty 0
b: Me? // h: In this old thing?
b: I've got a pin sticking out somewhere. // h: You're sweet not to mention it.
b: Oh. // d: ...I don't know what to do with my face now.
h: It must be the light. // b: We've got very flattering light bulbs.
b: You say it like you're surprised. // h: I'm surprised!
p: Now you've made me go all red. // b: I don't go a pretty red. I go like a beet.
# react pretty 1
b: I felt pretty today. // h: I thought I was imagining it.
h: Say it again to the other ear. // b: That one didn't believe it.
# react pretty 2
b: When you say it, I can nearly see it.
h: You're not so bad yourself. // w: I'd have picked you out of a catalog.
# react pretty 3
b: You look at me like that, and I am.
d: I never felt it till you. // b: Not really. Not on the inside.
# react reassure 0
b: Oh. // h: That's just what I needed, and I didn't even ask.
b: You're sure? // h: All right. I'll stop turning it over, then.
n: I get a worry, and I polish it. // b: You just took it right out of my hands.
h: I'm better. // b: I'm a bit silly, but I'm better.
b: You're so steady. // h: It's like having a wall that talks back.
a: I thought I'd done it all wrong. // b: ...Thank you for saying.
# react reassure 1
b: I'll put that away for the next time I get the jitters. // h: It'll keep. It's good quality.
h: How do you always know? // b: Is it my eyebrows?
# react reassure 2
b: When you say it, it stays said.
h: I used to need you to say it twice. // b: Once is plenty now. ...Twice is nice, though.
# react joke 0
n: ...Oh. // h: Oh! // B: Because he's the... oh, that's good!
B: Ha! // b: I laughed before the end. I could tell it was coming.
p: That's dreadful. // B: Tell me another one!
h: I don't get it. // n: No, don't explain it. ...Now I get it! // B: Ha!
B: Oh, my side! // h: You tell it with such a straight face.
# react joke 2
p: I've heard that one. // B: Why am I still laughing?
h: You start smiling before you get there. // b: That's the funniest part.
B: Ha! // w: Don't give up insurance.
# react goodnight 0
z: Good night. // h: Don't let me sleep in. Well. Let me a little.
z: Night. // b: See you in the funny papers.
h: Sweet dreams. // b: Put me in one.
z: Good night, you. // h: You've got the good pillow. I'm being generous.
# react goodnight 2
z: Good night, my love. // b: I like that I get to say that.
b: One for the road. // z: ...Mm. Good night.
h: Wake me if you can't sleep. // b: I'll be no help, but I'll be there.
# react come 0
h: Here I come! // b: I was hoping you'd holler.
h: On my way! Don't go anywhere!
n: Coming! // h: Is it a spider? Tell me if it's a spider!
h: Yoo-hoo, I hear you! Coming!
b: Me? // h: Coming!
# react come 2
B: Coming, handsome!
b: You only had to think it loudly. // h: Coming!
# react note 0
b: You've got such nice handwriting. // h: It leans, like it's in a hurry to get to the end.
d: Oh. // b: Let me just read it again.
B: Mail! // h: And nobody had to lick anything!
b: You put it in an envelope and everything. // h: I'm going to open it very slowly.
b: I'm no good at reading these with you looking. // h: Turn round. ...All right. Oh, turn back!
# react note 2
b: I'm keeping it in my apron, next to the clothespins. // h: That's where I keep all the important things.
d: You say things on paper you don't say out loud. // b: I like both of you.
b: I've read it four times. // h: It gets better in the middle.
# react flowers 0
B: Flowers! // b: Did I forget something? What day is it?
b: Oh, they smell like... // B: Achoo! // h: ...They smell wonderful.
B: You carried those down the street? // b: With everybody looking? For me?
h: I'll need the tall jar. // b: No, I'll need a minute. Then the tall jar.
b: Nobody ever brought me flowers till you. // h: Well, a goat once ate some near me.
# react flowers 2
b: I'll cut the stems and give them sugar water. // h: I want them to last till I'm used to them.
B: They're beautiful! // d: You've got your shy face on. I like that better than the flowers. Don't tell them.
h: One of them's got a bent neck. // b: I'll put her in front.
# react chocolates 0
B: Oh, you didn't! // h: Oh, you did! Which one's the nut one?
b: I'm going to have one a day. // h: I'm going to have today's. And tomorrow's.
n: The little map's missing. // h: We'll have to be explorers.
s: A whole box! // b: I've never had a box that wasn't for sharing. ...I'll share.
# react chocolates 2
h: Open your mouth. // b: ...There. That one was the best one. That's how you know.
w: You're trying to get around me. // h: It's working. Pass the caramel.
# react ribbon 0
b: Oh, it's so pretty. // h: I'll put it on a curl that deserves it.
B: For my hair? // h: I'll have to do something with my hair!
b: You went into a shop with ribbons in it? // B: All by yourself?
h: It's got a nice weight to it. // b: Listen to me. I sound like I sell them.
# react perfume 1
b: Oh. // h: I smell like somebody with a balcony.
s: For me? // a: I'll be scared to use it. // h: ...One dab.
b: Smell my wrist. // h: No, properly. Isn't that something?
b: I'll wear it to do the vacuuming. // h: Why should only fancy people smell nice?
# react perfume 2
b: Now when you smell it, you'll think of me. // d: That's how it works. I read it.
h: Come closer. // w: You can't smell it from all the way over there.
# react bracelet 1
B: Listen to it jingle! // h: You'll always know what room I'm in.
b: I'm going to hold my arm out in front of me all day.
s: Oh, my. // b: Do it up for me? My fingers have gone silly.
b: It's too nice for me. // h: ...I'm not giving it back, though.
# react lemonade 0
B: You brought it to me! // h: I'm not even sick!
h: Mm! // n: Is that... salt? // B: No! No, it's sugar. I had a fright.
b: You put a little slice on the edge. // h: Like a hotel!
h: Sit down and have some. // b: You've got the glass with the cherries. I like that one on you.
# react lemonade 2
b: I'll always pretend it needs one more sip from you first.
h: You remembered I like it sharp. // b: You remember all my little things.
# react paper 0
n: What's the word on page four? // h: I like page four. It's all weddings and lost gloves.
h: Give me the recipes, and I'll give you the ball scores.
b: You laughed. What was it? // h: Read it out. I want one, too.
n: Eggs are up. // h: I don't mean the news. I mean you should see the price.
# react paper 2
b: You rustle, and I rock. // h: We're like an old couple. I like it.
h: Put your feet up by mine. // b: You can tell me what the world's up to. Leave out the bad bits.
# react crossword 0
n: "River in Egypt." // h: Four letters. I know this one! Don't you dare!
h: I'll hold the pencil. // b: You hold the brains.
n: That can't be a "Q." // p: ...Can it be a "Q"?
h: Five letters, "beloved." // b: It isn't "toast." I tried it.
# react crossword 2
h: We make a good team. // b: You know the kings, and I know the fabrics.
b: I peeked at the back. // h: Just the one! It was "zebra," and I'd never have slept.
# react radio 0
h: Oh, I like this one! // b: You hum it low, and I'll hum it high.
n: Shh, shh. // h: ...It's only the weather. But he says it so nicely.
b: Lean your head back and listen. // h: You can almost see the band.
# react radio 2
b: We've got our own little dance hall. // h: And nobody's stepping on me.
h: I'll guess the next song. // n: ...No. That wasn't it. I'll guess the next one.
# react sitwith 0
h: Oh, good, I was hoping. // b: You don't have to entertain me.
b: You just want to sit? // h: With me? I'm very good at it.
h: Let's look at the same thing for a while.
n: I'll scoot over. // b: ...Not that far, though.
# react sitwith 2
b: I like us when we're not doing anything.
h: Our knees are touching. // b: I'm not going to mention it.
z: Mm. This is what the whole day was for.
# react dishes 0
B: A volunteer! // h: Grab that towel before you change your mind.
h: You wash like you're putting out a fire.
h: Pass me the big one. // b: Our hands keep bumping. I don't mind.
n: You missed a bit. // h: ...I'll pretend I did that one.
# react dishes 2
b: It's the only chore I hope lasts.
h: Sing something. // B: No, a clean one. We're doing dishes.
# react helpcook 0
h: Chop that. Smaller. // b: Smaller, darling, not angrier.
B: You've got flour on your ear! // n: How did you do that? We're not using flour.
h: I'll do the hot part. You do the handsome part.
n: You read it out, and I'll do it. // h: Slower. I've only got the two hands.
# react helpcook 2
b: Reach around me for the salt again. // h: We've got plenty of salt. I just liked it.
h: You're getting good at this. // p: Don't get better than me.
# react eat 0
a: Too much pepper? // h: You've gone pink, but you're still going. I'll take that as a yes.
B: You cleaned your plate! // b: I'm going to hang it on the wall.
h: Take your time. // b: I'll just sit here and not stare.
n: The peas got away from me. // h: They're supposed to be green. Pretend they're green.
# react eat 2
b: It tastes better when you're across from me.
h: You always save the best bite till last. // b: And then you give it to me. I've noticed.
# react taste 0
h: Careful, it's hot! // n: ...I said it was hot.
n: More salt, more pepper, or more time? // b: "More" isn't an answer. Well. It's a nice one.
h: Close your eyes and tell me what's in it. // B: Nutmeg! You got the nutmeg!
# react taste 2
b: You've got a little on your lip. // h: Hold still. There.
w: That's your third taste. That's called supper.
# react settable 0
h: Knife faces in. // b: So they don't quarrel, Grandma says.
h: You do glasses. // a: Two hands. ...You're doing it with one. I can't look.
b: Put them close together. // h: It's a silly big table for two people.
# react settable 2
b: I like it when we do the small things.
h: Look at that. We could have the Eisenhowers. // b: I'd rather have you.
# react mend 1
h: How do you lose the same button every time? // b: I'm starting to think you do it to see me.
n: Hold it up. // h: Oh, that's nothing. I've saved worse than that.
b: I like mending your things. // h: It's like looking after you when you're not in them.
h: Two shakes. // n: ...Ten shakes. The needle's hiding.
# react mend 2
b: I put a tiny extra stitch in. // h: That one's not holding anything. It's just for luck.
h: There. Good as new. // w: Better. New didn't have me in it.
# react brush 1
z: Start at the bottom. // h: ...Oh, you know how to do it.
b: It crackles! // h: I'm full of electricity.
z: I can feel that right down my back. // b: Don't count out loud. I don't want to know how many are left.
# react brush 2
b: You're so careful with me.
z: Thirty-one. // h: Oh, let's lose count.
b: I can see your face in the mirror. // d: You bite your lip when you concentrate.
# react tuck 2
z: You did the corners. // h: I'm a letter. Put a stamp on me.
z: Mm. // b: I feel about as looked after as a person can be.
# react love 1
b: Say it once more. // h: I wasn't ready. I want to be looking at you.
b: I love you. // d: My voice went funny. I meant it, though.
s: Oh! // B: I love you, too! I said it so fast I nearly bit my tongue.
b: That's the best three words anybody ever put in a row.
# react love 2
b: I love you. // h: I was just going to say it. You beat me by a second.
b: I love you more than my good dishes. // h: I'd break every one.
d: I love you. // b: It's still so big in my mouth.
# react love 3
b: I love you, too. // d: I love you when you're asleep, and when you're late, and when you hum.
b: I love you. // h: I ought to stitch it on something. I'd put it on everything.
d: I love you so much I get a little scared of it. // b: Hold my hand while I'm scared.
# react home 1
h: The porch at home had a swing. // b: You sat on the very end of it, like it might charge you.
h: I can still smell the drugstore. Syrup and floor wax. // b: And your hair oil.
n: They'll have the storm windows up and down by now, and up again. // h: Daddy never trusts the weather.
b: I'd like to go back and walk down Main Street on your arm. // h: Slowly. So everybody has to look.
# react home 2
b: I thought I'd miss it more. // h: Then you came in, and I was home.
h: Mother's kitchen had a clock shaped like a teapot. // b: I'd like us to have something silly like that, for people to remember.
# react plandate 1
B: A date! // h: I'll need my good shoes and a day to think about it.
b: You're courting me. // h: You've already won, you know.
h: Somewhere with tablecloths. // b: Or somewhere with none at all, and mustard.
# react plandate 2
h: I like the looking-forward nearly as much as the going. // b: Nearly.
b: I'd go to the hardware store with you. // h: I'd wear a hat.
# react letters 0
b: I wrote some of those by flashlight. // h: You can tell. They go uphill.
h: You always put "P.S." // b: The P.S. was the part I read first.
d: I was braver on paper. // b: I'm catching up.
# react letters 2
b: I used to sleep with the newest one under my pillow. // h: The envelope had corners. I didn't care.
h: You wrote "soon" at the bottom of every one. // b: And here's soon.
`;
if (typeof window !== "undefined") window.OWN_STOCK = OWN_STOCK;
