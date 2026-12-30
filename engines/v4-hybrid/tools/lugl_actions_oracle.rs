// Compile in the original upstream Rust project at f5c107d.
use blood_bowl_rl::{actions::{all_actions,legal_actions},game::*,roster::{TeamDef,PlayerDef}};
fn team(name:&str)->TeamDef {
 TeamDef{name:name.into(),race:"Human".into(),rerolls:2,value:0,
 players:(0..11).map(|i|PlayerDef{name:format!("{name}{i}"),position:"Lineman".into(),ma:6,st:3,ag:3,pa:3,av:9,skills:0,skill_names:vec![],captain:false}).collect()}
}
fn skill_bits(codes:&str)->u128 {
 codes.split(',').fold(0,|bits,code|bits|match code{
 ""|"-"=>0,"Dodge"=>skill::DODGE,"Sure Feet"=>skill::SURE_FEET,"Sprint"=>skill::SPRINT,"Guard"=>skill::GUARD,
 _=>panic!("unsupported fixture skill {}",code)
 })
}
fn num(s:&str)->i32{s.parse().unwrap()}
fn main(){
 set_rules(Rules::bb2016());
 let input=std::fs::read_to_string(std::env::args().nth(1).expect("fixture path")).unwrap();
 let mut scenario="";
 let mut gs=GameState::new(&team("A"),&team("B"),1,false);
 for line in input.lines().map(str::trim).filter(|l|!l.is_empty()&&!l.starts_with('#')){
  let f:Vec<_>=line.split('|').collect();
  match f[0]{
   "S"=>{
    scenario=f[1];
    gs=GameState::new(&team("A"),&team("B"),1,false);
    for p in &mut gs.players{p.pos=None;p.status=Status::Reserve;p.flags=0;p.activated=false;}
    gs.grid.fill(-1);gs.active=num(f[2]) as usize;gs.game_over=f[7]=="1";gs.weather=if f[6]=="1"{4}else{0};
    gs.ball=match f[3]{"out"=>Ball::Out,"held"=>Ball::Held(num(f[4]) as usize),"loose"=>Ball::Loose(Pos::new(num(f[4]),num(f[5]))),_=>panic!("invalid ball")};
    gs.teams[gs.active].blitz_used=f[8]=="1";gs.teams[gs.active].pass_used=f[9]=="1";gs.teams[gs.active].handoff_used=f[10]=="1";
   },
   "P"=>{
    let id=num(f[1]) as usize;let q=Pos::new(num(f[2]),num(f[3]));
    let p=&mut gs.players[id];p.pos=Some(q);p.ma=num(f[4]);p.st=num(f[5]);p.ag=6-num(f[6]);
    p.status=match f[7]{"standing"=>Status::Standing,"prone"=>Status::Prone,"stunned"=>Status::Stunned(0),_=>panic!("unknown posture")};
    p.activated=f[8]=="1";p.flags=if f[9]=="1"{flag::DISTRACTED}else{0};p.skills=skill_bits(f[10]);gs.grid[q.idx()]=id as _;
   },
   "E"=>{
    for (mode,actions) in [("reduced",legal_actions(&gs)),("all",all_actions(&gs))]{
     for c in actions{
      let (kind,pid,target,path)=match c.action{
       Action::EndTurn=>("endTurn",None,None,vec![]),
       Action::Move{pid,path}=>("move",Some(pid),None,path),
       Action::Block{pid,target}=>("block",Some(pid),Some(target),vec![]),
       Action::Blitz{pid,target,path}=>("blitz",Some(pid),Some(target),path),
       Action::Pass{pid,target,path}=>("pass",Some(pid),Some(target),path),
       Action::HandOff{pid,target,path}=>("handoff",Some(pid),Some(target),path),
       a=>panic!("unexpected BB2016 action {:?}",a)
      };
      println!("{}|{}|{}|{}|{}|{}|{:08x}",scenario,mode,kind,pid.map(|v|v.to_string()).unwrap_or_default(),
       target.map(|v|v.to_string()).unwrap_or_default(),
       path.iter().map(|p|p.idx().to_string()).collect::<Vec<_>>().join(":"),c.p_move.to_bits());
     }
    }
   },
   _=>panic!("invalid fixture line {:?}",line)
  }
 }
}
