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
 // Native complete activation oracle: isolated equal-strength unskilled block.
 if mask==0 && st==3 && ds==3 {
  g.active=0;
  g.ball=Ball::Loose(Pos::new(15,7));
  g.teams[0].rerolls_left=2;
  g.teams[0].reroll_used=false;
  let outcomes=g.outcomes(&Action::Block{pid:0,target:11},0.0,4096);
  assert!(outcomes.len()<4096);
  let total:f64=outcomes.iter().map(|(_,p)|*p).sum();
  assert!((total-1.0).abs()<1e-9);
  // A turnover can reset turn flags; stock remains the consumption witness.
  let retry:f64=outcomes.iter().filter(|(s,_)|s.teams[0].rerolls_left==1).map(|(_,p)|*p).sum();
  assert!((retry-1.0/3.0).abs()<1e-6,"native retry mass {retry}");
  let turnover:f64=outcomes.iter().filter(|(s,_)|s.active!=0).map(|(_,p)|*p).sum();
  assert!((turnover-1.0/9.0).abs()<1e-6,"native turnover mass {turnover}");
  let mut no_retry=g.clone();
  no_retry.teams[0].rerolls_left=0;
  let outcomes=no_retry.outcomes(&Action::Block{pid:0,target:11},0.0,4096);
  let turnover:f64=outcomes.iter().filter(|(s,_)|s.active!=0).map(|(_,p)|*p).sum();
  assert!((turnover-1.0/3.0).abs()<1e-6,"native turnover without retry {turnover}");
  let pushed:f64=outcomes.iter().filter(|(s,_)|
   s.players[0].pos==Some(d) && s.players[11].pos==Some(Pos::new(7,8)) &&
   s.players[0].status==Status::Standing && s.players[11].status==Status::Standing &&
   s.ball==Ball::Loose(Pos::new(15,7)) && s.active==0
  ).map(|(_,p)|*p).sum();
  assert!((pushed-1.0/3.0).abs()<1e-6,"native standing push state {pushed}");
  // Three of six faces knock down the defender; AV9 breaks on 9+.
  let expected=[0.5*26.0/36.0,0.5*10.0/36.0*21.0/36.0,0.5*10.0/36.0*9.0/36.0,0.5*10.0/36.0*6.0/36.0];
  let mut masses=[0.0;4];
  for (s,p) in &outcomes {
   let k=match s.players[11].status {Status::Prone=>0,Status::Stunned(_)=>1,Status::Ko=>2,Status::Cas=>3,_=>continue};
   masses[k]+=p;
  }
  for i in 0..4 {assert!((masses[i]-expected[i]).abs()<1e-6,"native injury category {i}: {}",masses[i]);}
  // A blitz with an empty approach must reproduce the ordinary block physical distribution.
  let blitz=no_retry.outcomes(&Action::Blitz{pid:0,path:vec![],target:11},0.0,4096);
  assert!(blitz.len()<4096);
  let blitz_turnover:f64=blitz.iter().filter(|(s,_)|s.active!=0).map(|(_,p)|*p).sum();
  assert!((blitz_turnover-turnover).abs()<1e-6,"native empty approach blitz turnover {blitz_turnover}");
  // Approach one square from outside the defender tackle zone; MA1 requires a rush to strike.
  for ma in [6,1] {
   let mut approach=no_retry.clone();
   approach.grid[a.idx()]=-1;
   let start=Pos::new(4,7);
   approach.players[0].pos=Some(start);
   approach.players[0].ma=ma;
   approach.grid[start.idx()]=0;
   let branches=approach.outcomes(&Action::Blitz{pid:0,path:vec![a],target:11},0.0,4096);
   assert!(branches.len()<4096);
   let turnover:f64=branches.iter().filter(|(s,_)|s.active!=0).map(|(_,p)|*p).sum();
   let expected=if ma==1 {1.0/6.0+5.0/6.0/3.0} else {1.0/3.0};
   assert!((turnover-expected).abs()<1e-6,"native approach MA{ma} turnover {turnover}");
  }
  // Dodge from one defender tackle zone into another, then strike.
  let mut dodge=no_retry.clone();
  dodge.grid[a.idx()]=-1;
  let start=Pos::new(5,6);
  dodge.players[0].pos=Some(start);
  dodge.grid[start.idx()]=0;
  let branches=dodge.outcomes(&Action::Blitz{pid:0,path:vec![a],target:11},0.0,4096);
  assert!(branches.len()<4096);
  let turnover:f64=branches.iter().filter(|(s,_)|s.active!=0).map(|(_,p)|*p).sum();
  assert!((turnover-2.0/3.0).abs()<1e-6,"native dodge blitz turnover {turnover}");
  // One shared team retry across the rush and strike.
  let mut shared=g.clone();
  shared.grid[a.idx()]=-1;
  let start=Pos::new(4,7);
  shared.players[0].pos=Some(start);
  shared.players[0].ma=1;
  shared.grid[start.idx()]=0;
  let branches=shared.outcomes(&Action::Blitz{pid:0,path:vec![a],target:11},0.0,4096);
  assert!(branches.len()<4096);
  assert!(branches.iter().all(|(s,_)|s.teams[0].rerolls_left>=1));
  let spent:f64=branches.iter().filter(|(s,_)|s.teams[0].rerolls_left==1).map(|(_,p)|*p).sum();
  let turnover:f64=branches.iter().filter(|(s,_)|s.active!=0).map(|(_,p)|*p).sum();
  assert!((spent-4.0/9.0).abs()<1e-6,"native shared retry {spent}");
  assert!((turnover-1.0/6.0).abs()<1e-6,"native shared turnover {turnover}");
  let mut composed=std::collections::BTreeMap::new();
  for (s,p) in &branches {
   let player_key=|id:usize| {
    let q=&s.players[id];
    let status=match q.status {Status::Standing=>"standing",Status::Prone=>"prone",Status::Stunned(_)=>"stunned",Status::Ko=>"ko",Status::Cas=>"cas",_=>"other"};
    format!("{}:{}",status,q.pos.map(|p|p.idx().to_string()).unwrap_or("-".into()))
   };
   let key=format!("{};{};{};{}",player_key(0),player_key(11),s.active!=0,s.teams[0].rerolls_left);
   *composed.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in composed {eprintln!("BLITZ|{key}|{p:.12}");}
  // A composed move followed by a blitz must preserve the untouched loose ball.
  for (s,_) in &branches {
   assert!(s.ball==Ball::Loose(Pos::new(15,7)));
  }
  // Two-step movement with pickup on the final square, no team retry.
  let mut pickup=no_retry.clone();
  pickup.players[11].pos=None;
  pickup.players[11].status=Status::Reserve;
  pickup.grid[d.idx()]=-1;
  let finish=Pos::new(7,7);
  pickup.ball=Ball::Loose(finish);
  let moves=pickup.outcomes(&Action::Move{pid:0,path:vec![d,finish]},0.0,4096);
  assert!(moves.len()<4096);
  let mut move_masses=std::collections::BTreeMap::new();
  for (s,p) in &moves {
   let ball=match s.ball {Ball::Held(0)=>"attacker".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected pickup ball")};
   let key=format!("{};{};{}",s.players[0].pos.unwrap().idx(),ball,s.active!=0);
   *move_masses.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in move_masses {eprintln!("MOVE|{key}|{p:.12}");}
  // Passing over a loose ball does not attempt a pickup until the final square.
  let mut through=pickup.clone();
  through.ball=Ball::Loose(d);
  let branches=through.outcomes(&Action::Move{pid:0,path:vec![d,finish]},0.0,4096);
  assert_eq!(branches.len(),1);
  for (s,p) in &branches {
   assert!(s.ball==Ball::Loose(d));
   eprintln!("MOVETHROUGH|{};loose:{};{}|{p:.12}",s.players[0].pos.unwrap().idx(),d.idx(),s.active!=0);
  }
  // Failure of the last rush before picking up leaves the loose ball untouched.
  let mut fall=pickup.clone();
  fall.players[0].ma=1;
  let branches=fall.outcomes(&Action::Move{pid:0,path:vec![d,finish]},0.0,4096);
  assert!(branches.len()<4096);
  let mut masses=std::collections::BTreeMap::new();
  for (s,p) in &branches {
   let q=&s.players[0];
   let status=match q.status {Status::Standing=>"standing",Status::Prone=>"prone",Status::Stunned(_)=>"stunned",Status::Ko=>"ko",Status::Cas=>"cas",_=>panic!("unexpected mover status")};
   let pos=q.pos.map(|p|p.idx().to_string()).unwrap_or("-".into());
   let ball=match s.ball {Ball::Held(0)=>"attacker".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected fall ball")};
   let key=format!("{status}:{pos};{ball};{}",s.active!=0);
   *masses.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in masses {eprintln!("MOVEFALL|{key}|{p:.12}");}
  // Adjacent unmarked teammate handoff, no team retry.
  let mut hand=pickup.clone();
  hand.players[1].pos=Some(d);
  hand.players[1].status=Status::Standing;
  hand.grid[d.idx()]=1;
  hand.ball=Ball::Held(0);
  let branches=hand.outcomes(&Action::HandOff{pid:0,path:vec![],target:1},0.0,4096);
  assert!(branches.len()<4096);
  let received:f64=branches.iter().filter(|(s,_)|s.ball==Ball::Held(1)&&s.active==0).map(|(_,p)|*p).sum();
  assert!((received-2.0/3.0).abs()<1e-6,"native handoff success {received}");
  let mut hand_masses=std::collections::BTreeMap::new();
  for (s,p) in &branches {
   let ball=match s.ball {Ball::Held(0)=>"a".to_string(),Ball::Held(1)=>"b".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected handoff ball")};
   let key=format!("{};{}",ball,s.active!=0);
   *hand_masses.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in hand_masses {eprintln!("HAND|{key}|{p:.12}");}
  // Unmarked quick pass between adjacent teammates.
  let passes=hand.outcomes(&Action::Pass{pid:0,path:vec![],target:1},0.000001,65536);
  assert!(passes.len()<65536);
  let mut pass_masses=std::collections::BTreeMap::new();
  for (s,p) in &passes {
   let ball=match s.ball {Ball::Held(0)=>"a".to_string(),Ball::Held(1)=>"b".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected pass ball")};
   let key=format!("{};{}",ball,s.active!=0);
   *pass_masses.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in pass_masses {eprintln!("PASS|{key}|{p:.12}");}
  // Short pass with an opponent between passer and receiver.
  let mut intercept=hand.clone();
  intercept.grid[d.idx()]=-1;
  let receiver=Pos::new(9,7);
  let marker=Pos::new(7,7);
  intercept.players[1].pos=Some(receiver);
  intercept.grid[receiver.idx()]=1;
  intercept.players[11].pos=Some(marker);
  intercept.players[11].status=Status::Standing;
  intercept.grid[marker.idx()]=11;
  let passes=intercept.outcomes(&Action::Pass{pid:0,path:vec![],target:1},0.000001,65536);
  assert!(passes.len()<65536);
  let mut masses=std::collections::BTreeMap::new();
  for (s,p) in &passes {
   let ball=match s.ball {Ball::Held(0)=>"a".to_string(),Ball::Held(1)=>"b".to_string(),Ball::Held(11)=>"i".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected pass ball")};
   let key=format!("{};{}",ball,s.active!=0);
   *masses.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in masses {eprintln!("INTERCEPT|{key}|{p:.12}");}
  // Long/bomb ranges and retry priority; preserve joint ball/turnover/stock.
  for (label,x,stock,pass,catch) in [
   ("LONG",13,0,false,false),("BOMB",16,0,false,false),
   ("RETRYTEAM",6,2,false,false),("RETRYSKILL",6,2,true,true)
  ] {
   let mut fixture=hand.clone();
   fixture.grid[d.idx()]=-1;
   let receiver=Pos::new(x,7);
   fixture.players[1].pos=Some(receiver);
   fixture.grid[receiver.idx()]=1;
   fixture.teams[0].rerolls_left=stock;
   fixture.teams[0].reroll_used=false;
   if pass {fixture.players[0].skills|=skill::PASS;}
   if catch {fixture.players[1].skills|=skill::CATCH;}
   let branches=fixture.outcomes(&Action::Pass{pid:0,path:vec![],target:1},0.000001,65536);
   assert!(branches.len()<65536,"{label} capped");
   let mut masses=std::collections::BTreeMap::new();
   for (s,p) in &branches {
    let ball=match s.ball {Ball::Held(0)=>"a".to_string(),Ball::Held(1)=>"b".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected pass ball")};
    let key=format!("{};{};{}",ball,s.active!=0,s.teams[0].rerolls_left);
    *masses.entry(key).or_insert(0.0)+=p;
   }
   for (key,p) in masses {eprintln!("{label}|{key}|{p:.12}");}
  }
  // A carrier rushes before the transfer, using at most one team reroll.
  for (label,x,pass) in [("MOBILEH",8,false),("MOBILEP",10,true)] {
   let mut fixture=hand.clone();
   fixture.grid[d.idx()]=-1;
   let receiver=Pos::new(x,7);
   fixture.players[1].pos=Some(receiver);
   fixture.grid[receiver.idx()]=1;
   fixture.players[0].ma=1;
   fixture.teams[0].rerolls_left=2;
   fixture.teams[0].reroll_used=false;
   let path=vec![d,finish];
   let action=if pass {Action::Pass{pid:0,path,target:1}} else {Action::HandOff{pid:0,path,target:1}};
   let branches=fixture.outcomes(&action,0.000001,65536);
   assert!(branches.len()<65536,"{label} capped");
   let mut masses=std::collections::BTreeMap::new();
   for (s,p) in &branches {
    let q=&s.players[0];
    let status=match q.status {Status::Standing=>"standing",Status::Prone=>"prone",Status::Stunned(_)=>"stunned",Status::Ko=>"ko",Status::Cas=>"cas",_=>panic!("unexpected carrier status")};
    let pos=q.pos.map(|p|p.idx().to_string()).unwrap_or("-".into());
    let ball=match s.ball {Ball::Held(0)=>"a".to_string(),Ball::Held(1)=>"b".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected mobile transfer ball")};
    assert!(s.teams[0].rerolls_left>=1);
    let key=format!("{status}:{pos};{ball};{};{}",s.active!=0,s.teams[0].rerolls_left);
    *masses.entry(key).or_insert(0.0)+=p;
   }
   for (key,p) in masses {eprintln!("{label}|{key}|{p:.12}");}
  }
  // Compare ordered normalized leaf sequences for real production controls.
  // Three leaves force truncation and verify the reweighting on a tight cap.
  for (label,x,eps,cap) in [("PRQ",6,0.01,512),("FNQ",6,0.0001,4096),("PRL",13,0.01,512),("FNL",13,0.0001,4096),("CAPQ",6,0.0,3)] {
   let mut fixture=hand.clone();
   fixture.grid[d.idx()]=-1;
   let receiver=Pos::new(x,7);
   fixture.players[1].pos=Some(receiver);
   fixture.grid[receiver.idx()]=1;
   fixture.teams[0].rerolls_left=2;
   fixture.teams[0].reroll_used=false;
   let branches=fixture.outcomes(&Action::Pass{pid:0,path:vec![],target:1},eps,cap);
   if label=="CAPQ" {assert_eq!(branches.len(),cap);} else {assert!(branches.len()<cap);}
   for (index,(s,p)) in branches.iter().enumerate() {
    let ball=match s.ball {Ball::Held(0)=>"a".to_string(),Ball::Held(1)=>"b".to_string(),Ball::Loose(pos)=>format!("loose:{}",pos.idx()),_=>panic!("unexpected pruned pass ball")};
    eprintln!("{label}|{index};{ball};{};{}|{p:.12}",s.active!=0,s.teams[0].rerolls_left);
   }
  }
  no_retry.ball=Ball::Held(11);
  let outcomes=no_retry.outcomes(&Action::Block{pid:0,target:11},0.000001,65536);
  assert!(outcomes.len()<65536,"carrier enumeration capped");
  let retained:f64=outcomes.iter().filter(|(s,_)|
   s.players[11].status==Status::Standing && s.players[11].pos==Some(Pos::new(7,8)) &&
   s.ball==Ball::Held(11) && s.active==0
  ).map(|(_,p)|*p).sum();
  if (retained-1.0/3.0).abs()>=1e-5 {
   for (s,p) in outcomes.iter().filter(|(s,_)|s.players[11].status==Status::Standing).take(12) {
    eprintln!("retention diagnostic: p={p} active={} pos={:?} ball={:?}",s.active,s.players[11].pos,s.ball);
   }
   panic!("native ball retention {retained}");
  }
  let mut down=0.0;
  for (s,p) in &outcomes {
   if s.players[11].status!=Status::Standing {
    down+=p;
    assert!(s.ball!=Ball::Held(11));
   }
  }
  assert!((down-0.5).abs()<1e-5,"native carrier knockdown {down}");
  let mut ball_masses=std::collections::BTreeMap::new();
  let mut joint=std::collections::BTreeMap::new();
  for (s,p) in &outcomes {
   let key=match s.ball {
    Ball::Held(0)=>"attacker".to_string(),
    Ball::Held(11)=>"defender".to_string(),
    Ball::Loose(pos)=>format!("loose:{}",pos.idx()),
    _=>panic!("unexpected ball state")
   };
   let player_key=|id:usize| {
    let q=&s.players[id];
    let status=match q.status {Status::Standing=>"standing",Status::Prone=>"prone",Status::Stunned(_)=>"stunned",Status::Ko=>"ko",Status::Cas=>"cas",_=>"other"};
    format!("{}:{}",status,q.pos.map(|p|p.idx().to_string()).unwrap_or("-".into()))
   };
   let k=format!("{};{};{};{}",player_key(0),player_key(11),key,s.active!=0);
   *joint.entry(k).or_insert(0.0)+=p;
   *ball_masses.entry(key).or_insert(0.0)+=p;
  }
  for (key,p) in ball_masses {eprintln!("BALL|{key}|{p:.12}");}
  for (key,p) in joint {eprintln!("JOINT|{key}|{p:.12}");}
  assert!((outcomes.iter().map(|(_,p)|p).sum::<f64>()-1.0).abs()<1e-5);
 }
 for ((ad,dd,push),p) in g.block_dist(0,a,11) {println!("{mask}|{st}|{ds}|{}|{}|{}|{:08x}",ad as u8,dd as u8,push as u8,p.to_bits());}
 }}
}
