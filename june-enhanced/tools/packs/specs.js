// what gets drawn ahead: [phase, move, extra]. phase 0 = every day, all day; 1 = the rest of her moves; 2 = carrying her things
const SKIP=/^(undress|tease|hike|bend_|lift_hem|perch|rummy_shed|rummy_last)|^(strap|part_knees|after_glow)$/;       // scenes and skirt lifts: drawn on the device, as before
const ITEM=/^(carry_|take_up|put_back|hold_item|show_item|hand_over)/;
const CORE=["idle","walk_away","walk_toward","walk_left","walk_right","turn_front","turn_around","sit_down","stand_up","sit_idle","stand_B","idle_shift","stir_pot","stir_bowl","wipe_counter","dust","sleep"];
const LOOK=["watch_tv","stir_bowl","sew","sew_guide","knit"],BACK=["idle","stand_B","idle_shift","sit_down","stand_up","kneel_down","kneel_up","model_A","twirl","sway_dance","dust","brush_hair"];
const NIGHT=["nightgown","nightshirt"];
const DAY=["housedress","gingham","sunday_navy","sunday_turquoise","christmas","santa","wintercoat","shirtwaist","sundress","blouse","swing","capris","witch","cat","cowgirl","bee","princess"];
function specs(outfit,LIB){const out=[],add=(p,move,x)=>out.push([p,Object.assign({move,outfit,phys:.5,yaw:0},x||{})]);
 const lib=LIB.filter(m=>!/^own_/.test(m.name)&&!SKIP.test(m.name)&&m.source!=="june").map(m=>m.name);
 for(const m of lib){if(ITEM.test(m))continue;if(/^wash_/.test(m)&&NIGHT.includes(outfit))continue;const p=CORE.includes(m)?0:1;
  if(m==="stir_pot")add(p,m,{hide:["saucepan"]});else add(p,m);
  if(LOOK.includes(m))add(p,m,{look:"player"});if(BACK.includes(m))add(m==="idle"||m==="stand_B"||m==="sit_down"||m==="stand_up"?0:1,m,{yaw:180});}
 for(const m of LIB)if(m.source==="pre-built"&&!m.recipe.steps.some(q=>SKIP.test(q.move)))add(1,m.name,{def:m});
 add(1,"take_up_one");
 const both=["take_up","put_back","hold_item_both","carry_away","carry_toward","carry_left","carry_right"],one=["take_up_one","put_back_one","hold_item","show_item","carry_away_one","carry_toward_one","carry_left_one","carry_right_one"];
 for(const m of both.concat("flowers"))add(2,m,{item:"bouquet"});for(const m of both.concat("chocolates"))add(2,m,{item:"chocolate_box"});
 for(const m of both.filter(m=>m!=="put_back").concat("hand_over"))add(2,m,{item:"coffee_cup"});
 for(const it of ["record","perfume"])for(const m of one)add(2,m,{item:it});
 if(["christmas","santa","housedress","sunday_turquoise"].includes(outfit)){for(const m of both.filter(m=>m!=="put_back").concat("hand_over"))add(2,m,{item:"gift_green"});for(const m of both.filter(m=>m!=="put_back").concat("shake_present"))add(2,m,{item:"gift_red"});}
 return out;}
module.exports={CORE,specs,NIGHT,DAY,OUTFITS:["housedress","nightgown","gingham","sunday_navy","christmas","sunday_turquoise","wintercoat","santa","nightshirt","shirtwaist","sundress","blouse","swing","capris","hol_nye","hol_newyear","hol_valentine","hol_patrick","hol_april","hol_easter","hol_memorial","hol_birthday","hol_july4","hol_anniversary","hol_veterans","hol_thanksgiving"]};
