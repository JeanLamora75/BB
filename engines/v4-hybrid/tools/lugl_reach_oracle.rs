// Copy to upstream src/bin/lugl_reach_oracle.rs at pinned commit f5c107d.
use blood_bowl_rl::{actions::reach,game::*,roster::{TeamDef,PlayerDef}};
fn team(name:&str)->TeamDef {
 TeamDef{name:name.into(),race:"Human".into(),rerolls:2,value:0,
 players:(0..11).map(|i|PlayerDef{name:format!("{name}{i}"),position:"Lineman".into(),ma:6,st:3,ag:3,pa:3,av:9,skills:0,skill_names:vec![],captain:false}).collect()}
}
fn main(){
 set_rules(Rules::bb2016());
 let mut gs=GameState::new(&team("A"),&team("B"),1,false);
 for p in &mut gs.players {p.pos=None;p.status=Status::Reserve;p.flags=0;}
 gs.grid.fill(-1);
 gs.ball=Ball::Out;
 let scenario=std::env::args().nth(1).unwrap_or_else(||"empty".into());
 let origin=if scenario=="edge"{Pos::new(0,0)}else{Pos::new(7,5)};
 gs.players[0].pos=Some(origin);
 gs.players[0].status=Status::Standing;
 gs.players[0].ma=2;
 gs.grid[origin.idx()]=0;
 match scenario.as_str(){
 "empty"|"edge"=>{},
 "sprint"=>gs.players[0].skills=skill::SPRINT,
 "dense"=>{
 gs.players[0].ma=5;gs.players[0].skills=skill::DODGE|skill::SURE_FEET;
 for (id,x,y) in [(11,7,6),(12,8,5),(13,9,7),(14,5,4)] {
 let q=Pos::new(x,y);gs.players[id].pos=Some(q);gs.players[id].status=Status::Standing;gs.grid[q.idx()]=id as _;
 }
 },
 "marked"|"dodge"|"distracted"=>{
 let q=Pos::new(7,6);
 gs.players[11].pos=Some(q);gs.players[11].status=Status::Standing;gs.grid[q.idx()]=11;
 if scenario=="dodge"{gs.players[0].skills=skill::DODGE;}
 if scenario=="distracted"{gs.players[11].flags=flag::DISTRACTED;}
 },
 "surefeet"=>gs.players[0].skills=skill::SURE_FEET,
 "prone"=>{gs.players[0].ma=4;gs.players[0].status=Status::Prone;},
 "loose"=>gs.ball=Ball::Loose(Pos::new(8,5)),
 _=>panic!("unknown scenario")
 }
 let r=reach(&gs,0);
 for i in 0..NSQ {
 if r.best[i]>0.0 {
 let path=r.path_to(Pos::from_idx(i)).iter().map(|p|p.idx().to_string()).collect::<Vec<_>>().join(":");
 println!("{},{},{:08x},{}",i,r.best_k[i],r.best[i].to_bits(),path);
 }
 }
}
