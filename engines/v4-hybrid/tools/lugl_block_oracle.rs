// Compile in the original upstream Rust project at f5c107d.
use blood_bowl_rl::{game::*,roster::{TeamDef,PlayerDef}};
fn team(name:&str)->TeamDef {
 TeamDef{name:name.into(),race:"Human".into(),rerolls:2,value:0,
 players:(0..11).map(|i|PlayerDef{name:format!("{name}{i}"),position:"Lineman".into(),ma:6,st:3,ag:3,pa:3,av:9,skills:0,skill_names:vec![],captain:false}).collect()}
}
fn main(){
 set_rules(Rules::bb2016());
 for mask in 0..16 { for (st,ds) in [(3,3),(4,3),(7,3),(3,4),(3,7)] {
 let mut g=GameState::new(&team("A"),&team("B"),1,false);
 for p in &mut g.players {p.pos=None;p.status=Status::Reserve;}
 g.grid.fill(-1);
 let a=Pos::new(5,7);let d=Pos::new(6,7);
 for (id,pos,s) in [(0,a,st),(11,d,ds)] {let p=&mut g.players[id];p.pos=Some(pos);p.status=Status::Standing;p.st=s;p.skills=0;g.grid[pos.idx()]=id as _;}
 if mask&1!=0 {g.players[0].skills|=skill::BLOCK;}
 if mask&2!=0 {g.players[11].skills|=skill::BLOCK;}
 if mask&4!=0 {g.players[11].skills|=skill::DODGE;}
 if mask&8!=0 {g.players[0].skills|=skill::TACKLE;}
 for ((ad,dd,push),p) in g.block_dist(0,a,11) {println!("{mask}|{st}|{ds}|{}|{}|{}|{:08x}",ad as u8,dd as u8,push as u8,p.to_bits());}
 }}
}
