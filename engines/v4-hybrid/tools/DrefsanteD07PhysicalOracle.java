import java.lang.reflect.*;
import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

/** Compare the actual native deterministic physical modifiers, not a second V4 formula. */
public class DrefsanteD07PhysicalOracle extends DrefsanteD07ClosureOracle {
 static void seed(int... faces)throws Exception{
  Field field=be.drefsante.boarding_game.dice.Dice.class.getDeclaredField("generator");field.setAccessible(true);
  Random nativeRandom=(Random)field.get(null);
  Random probe=new Random();
  for(long seed=0;seed<5000000;seed++){
   probe.setSeed(seed);boolean match=true;for(int f:faces)if((int)(probe.nextDouble()*6+1)!=f){match=false;break;}
   if(match){nativeRandom.setSeed(seed);return;}
  }
  throw new IllegalStateException("no seed for requested dice prefix");
 }
 static boolean bool(Object value,String name)throws Exception{Field f=value.getClass().getDeclaredField(name);f.setAccessible(true);return f.getBoolean(value);}
 static int modifier(Object result)throws Exception{
  Field field=result.getClass().getDeclaredField("modifier");field.setAccessible(true);return field.getInt(result);
 }
 public static void main(String[] args)throws Exception{
  compareArmourRolls();
  compareBloodLustRoll();
  comparePassRolls();
  compareEvents();
  compareFeedDialog();
  compareInterceptionGeometry();
  compareInterceptionChoice();
  compareActivationTraits();
  compareInjuryAndReroll();
  compareBlastOrder();
  compareBombChain();
  compareCombinedRerolls();
  compareBloodLustTurnover();
  compareCasualtyChains();
  compareBloodLustChains();
  for(String team:new String[]{"HUMAN","KHEMRI","NECROMANTIC","UNDEAD","VAMPIRE"})for(int stakes=0;stakes<2;stakes++){
   reset();put("a",0,10,7,3,stakes==1?"Stab,Stakes":"Stab");put("e",1,11,7,3,"-");init();
   Team opponent=new Team("B",StartingRoster.RosterTeam.valueOf(team),new ArrayList<>(right),0,0,0,0,0,false,false,0,new ArrayList<>());
   player("e").setTeam(opponent);
   int m=modifier(Lrb6Rules.getArmorRollModifierForStab(player("e"),player("a"),presenter));
   System.out.println("D07_PHYSICAL|stab|"+team+"|"+stakes+"|"+m);
  }
  for(int saw=0;saw<2;saw++)for(int dirty=0;dirty<2;dirty++){
   reset();String sk=saw==1?(dirty==1?"Chainsaw,DirtyPlayer":"Chainsaw"):(dirty==1?"DirtyPlayer":"-");
   put("a",0,10,7,3,sk);put("e",1,11,7,3,"-");init();
   for(int assist=-1;assist<=1;assist++)for(int sum=2;sum<=12;sum++){
    player("a").resetSkillNotUsed();
    int m=modifier(Lrb6Rules.getArmorRollModifierForFoul(player("e"),player("a"),assist,sum,presenter));
    System.out.println("D07_PHYSICAL|foul|"+saw+"|"+dirty+"|"+assist+"|"+sum+"|"+m);
   }
  }
 }

 // Install the real DialogAI in the existing native DialogPresenter, never a substitute decision formula.
 static Object dialogAI(Team team)throws Exception{
  Class<?> type=Class.forName("be.drefsante.bloodbowl.ai.DialogAI");
  Field uf=sun.misc.Unsafe.class.getDeclaredField("theUnsafe");uf.setAccessible(true);
  Object ai=((sun.misc.Unsafe)uf.get(null)).allocateInstance(type);
  for(Field q:type.getDeclaredFields()){q.setAccessible(true);if(q.getName().equals("presenter"))q.set(ai,presenter);else if(q.getName().equals("utilities"))q.set(ai,presenter.getUtilities());else if(q.getType()==Team.class)q.set(ai,team);}
  return ai;
 }
 static void installAI(Team team)throws Exception{
  Object ai=dialogAI(team),dp=presenter.getDialogPresenter();
  Method get=dp.getClass().getDeclaredMethod("getDialoger",Team.class);get.setAccessible(true);
  for(Field q:dp.getClass().getDeclaredFields()){
   if(Modifier.isStatic(q.getModifiers()))continue;q.setAccessible(true);
   if(q.getType()!=Object.class&&q.getType().isInstance(ai))q.set(dp,ai);
   else if(Map.class.isAssignableFrom(q.getType())&&q.get(dp) instanceof Map map&&q.getGenericType().getTypeName().contains("Dialog")){map.put(team,ai);}
  }
  Object actual=get.invoke(dp,team);
  if(actual!=ai)throw new IllegalStateException("native DialogAI was not selected: "+(actual==null?"null":actual.getClass())+" fields="+Arrays.toString(dp.getClass().getDeclaredFields()));
 }
 static void setStock(Team team,int stock)throws Exception{
  if(team.getReroll()==stock)return;
  for(Method m:Team.class.getMethods())if(m.getName().equals("setReroll")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{int.class})){m.invoke(team,stock);if(team.getReroll()==stock)return;}
  for(Field q:Team.class.getDeclaredFields())if(q.getType()==int.class&&q.getName().toLowerCase().contains("reroll")){q.setAccessible(true);int old=q.getInt(team);q.setInt(team,stock);if(team.getReroll()==stock)return;q.setInt(team,old);}
  throw new IllegalStateException("native reroll stock cannot be initialized");
 }
 static void compareCombinedRerolls()throws Exception{
  String[] skills={"-","Pro","Loner","Pro,Loner"};
  for(int mode=0;mode<4;mode++)for(int stock=0;stock<2;stock++)for(int x:new int[]{11,18})for(int d:new int[]{1,6})for(int e:new int[]{1,6})for(int h:new int[]{1,6}){
   reset();put("a",0,10,7,3,skills[mode]);put("e",1,15,7,3,"-");init();board.setBallLocation(x+7*26);select(player("a"));setStock(a,stock);installAI(a);seed(d,e,h);
   boolean ok=presenter.askReroll(player("a"));
   System.out.println("D07_REROLL_CHAIN|"+mode+"|"+stock+"|"+x+"|"+d+"|"+e+"|"+h+"|"+ok+"|"+a.getReroll()+"|"+((mode==1||mode==3)&&!player("a").hasSkillNotUsed(Skills.Skill.Pro)));
  }
 }
 static void compareBloodLustTurnover()throws Exception{
  Field active=Player.class.getDeclaredField("isBloodLustActive");active.setAccessible(true);
  for(int mode=0;mode<12;mode++){
   reset();role("a",10,7,"Vampire","BloodLust");role("b",11,7,"Thrall","-");role("c",13,7,"Vampire","BloodLust");put("e",1,18,8,3,"-");init();
   board.setBallLocation(18+7*26);select(player(mode>=4?"c":"a"));active.setBoolean(player("a"),mode<8);active.setBoolean(player("c"),mode>=2);
   if((mode&1)!=0)player("a").setStatus(Player.Status.KNOCKED_DOWN);
   seed(1,1,1);presenter.setTurnOver();
   System.out.println("D07_LUST_TURNOVER|"+mode+"|"+(presenter.getPion(10+7*26)==player("a"))+"|"+(presenter.getPion(13+7*26)==player("c"))+"|"+active.getBoolean(player("a"))+"|"+active.getBoolean(player("c")));
  }
 }
 static class CasualtyPresenter extends FullBoardPresenter {
  String area="";
  CasualtyPresenter(FullBoardModel b){super(b,false,0);}
  @Override public void sendToReserveArea(Player p){area="reserve";super.sendToReserveArea(p);}
  @Override public void sendToBHArea(Player p){area="bh";super.sendToBHArea(p);}
  @Override public void sendToInjuryArea(Player p){area="injury";super.sendToInjuryArea(p);}
  @Override public void sendToRipArea(Player p){area="rip";super.sendToRipArea(p);}
 }
 static void compareCasualtyChains()throws Exception{
  Method roll=Lrb6Rules.class.getDeclaredMethod("rollCasualty",Player.class,FullBoardPresenter.class,boolean.class);roll.setAccessible(true);
  Field generator=be.drefsante.boarding_game.dice.Dice.class.getDeclaredField("generator");generator.setAccessible(true);
  String[] skills={"-","Decay","Regeneration","Decay,Regeneration"};
  for(int m=0;m<4;m++)for(int bite=0;bite<2;bite++)for(int c:new int[]{11,48,57,68})for(int regen:new int[]{1,6}){
   reset();put("a",0,10,7,3,skills[m]);put("e",1,15,7,3,"-");init();board.setBallLocation(18+7*26);
   CasualtyPresenter cp=new CasualtyPresenter(board);presenter=cp;
   List<Double> values=new ArrayList<>(List.of((c/10-.5)/6,(c%10-.5)/8));
   if((m&1)!=0){values.add((6-.5)/6);values.add((8-.5)/8);}
   if(m>=2)values.add((regen-.5)/6);
   Random old=(Random)generator.get(null);
   generator.set(null,new Random(){int i=0;public double nextDouble(){if(i>=values.size()){if(!cp.area.isEmpty())return .5;throw new IllegalStateException("unexpected native casualty gameplay draw");}return values.get(i++);}});
   try{roll.invoke(null,player("a"),cp,bite==1);}finally{generator.set(null,old);}
   System.out.println("D07_CASUALTY_CHAIN|"+m+"|"+bite+"|"+c+"|"+regen+"|"+cp.area+"|"+(cp.getPion(10+7*26)==player("a")));
  }
 }
 static void compareBloodLustChains()throws Exception{
  Method feed=Lrb6Rules.class.getDeclaredMethod("checkForFeed",Player.class,FullBoardPresenter.class);feed.setAccessible(true);
  Field active=Player.class.getDeclaredField("isBloodLustActive");active.setAccessible(true);
  String[] skills={"BloodLust","BloodLust,Pro","BloodLust,Pro,Loner","BloodLust,Pro,Loner","BloodLust","BloodLust"};
  int[][] dice={{1,1,1},{1,6,6},{1,1,1},{1,1,6,6,1,1,1},{1,6},{1}};
  for(int mode=0;mode<6;mode++){
   reset();role("a",10,7,"Vampire",skills[mode]);role("b",mode==5?13:11,7,"Thrall","-");put("e",1,15,7,3,"-");init();board.setBallLocation(18+7*26);select(player("a"));setStock(a,mode>=1&&mode<=4?1:0);installAI(a);
   Field generator=be.drefsante.boarding_game.dice.Dice.class.getDeclaredField("generator");generator.setAccessible(true);Random old=(Random)generator.get(null);int[] faces=dice[mode];
   generator.set(null,new Random(){int i=0;public double nextDouble(){return ((i<faces.length?faces[i++]:1)-.5)/6;}});
   boolean fed;
   try{Lrb6Rules.tryBloodLustRoll(player("a"),presenter,null);if(mode==2){presenter.setTurnOver();fed=false;}else fed=(boolean)feed.invoke(null,player("a"),presenter);}finally{generator.set(null,old);}
   System.out.println("D07_LUST_CHAIN|"+mode+"|"+fed+"|"+(presenter.getPion(10+7*26)==player("a"))+"|"+active.getBoolean(player("a"))+"|"+player("b").getStatus()+"|"+a.getReroll()+"|"+((mode>=1&&mode<=3)&&!player("a").hasSkillNotUsed(Skills.Skill.Pro)));
  }
 }
 static void seedMixed(int d6,int d8)throws Exception{
  Field field=be.drefsante.boarding_game.dice.Dice.class.getDeclaredField("generator");field.setAccessible(true);
  Random nativeRandom=(Random)field.get(null),probe=new Random();
  for(long i=0;i<5000000;i++){probe.setSeed(i);if((int)(probe.nextDouble()*6+1)==d6&&(int)(probe.nextDouble()*8+1)==d8){nativeRandom.setSeed(i);return;}}
  throw new IllegalStateException("mixed dice seed not found");
 }
 static class EighthTurnBoard extends FullBoardModel {
  @Override public int getTurn(Team team){return 8;}
 }
 static void compareInjuryAndReroll()throws Exception{
  Class<?> type=Class.forName("be.drefsante.bloodbowl.ai.DialogAI");
  Field uf=sun.misc.Unsafe.class.getDeclaredField("theUnsafe");uf.setAccessible(true);
  sun.misc.Unsafe unsafe=(sun.misc.Unsafe)uf.get(null);
  Field util=type.getDeclaredField("utilities"),pres=type.getDeclaredField("presenter");util.setAccessible(true);pres.setAccessible(true);
  Field dice=InjuryRollData.class.getDeclaredField("dice");dice.setAccessible(true);
  Method regen=Lrb6Rules.class.getDeclaredMethod("rollRegeneration",FullBoardPresenter.class,Player.class,int.class,int.class);regen.setAccessible(true);
  for(int bite=0;bite<2;bite++)for(int d=1;d<=6;d++)for(int e=1;e<=8;e++){
   reset();put("a",0,10,7,3,"-");init();seedMixed(d,e);
   Object result=Lrb6Rules.getAndSetCasualtyEffect(player("a"),board,bite==1);
   System.out.println("D07_CASUALTY_DICE|"+bite+"|"+d+"|"+e+"|"+dice.getInt(result));
  }
  for(int d=1;d<=6;d++){
   reset();put("a",0,10,7,3,"Regeneration");init();player("a").addInjury(11);seed(d);
   boolean yes=(boolean)regen.invoke(null,presenter,player("a"),11,0);
   System.out.println("D07_REGEN|"+d+"|"+yes);
  }
  reset();put("a",0,10,7,3,"-");init();Object dialog=unsafe.allocateInstance(type);util.set(dialog,presenter.getUtilities());pres.set(dialog,presenter);
  Method apo=type.getMethod("askForApothecary",Player.class,int.class);
  boolean last=be.drefsante.bloodbowl.ai.UtilitiesAI.isLastTurn(player("a").getTeam(),presenter);
  for(int d=1;d<=6;d++)for(int e=1;e<=8;e++){int code=10*d+e;System.out.println("D07_APO|"+code+"|"+last+"|"+apo.invoke(dialog,player("a"),code));}
  Method igor=type.getMethod("askIgor",Player.class,int.class);
  for(int phase=0;phase<2;phase++){
   if(phase==1){
    EighthTurnBoard end=new EighthTurnBoard();end.setLeftTeam(a);end.setRightTeam(b);end.setSelectedTeam(a);end.setMode(FullBoardModel.Mode.PLAY);
    presenter=new FullBoardPresenter(end,false,0);pres.set(dialog,presenter);util.set(dialog,presenter.getUtilities());
   }
   boolean finalTurn=be.drefsante.bloodbowl.ai.UtilitiesAI.isLastTurn(player("a").getTeam(),presenter);
   for(int d=1;d<=6;d++)for(int e=1;e<=8;e++){int code=10*d+e;System.out.println("D07_IGOR_DIALOG|"+code+"|"+finalTurn+"|"+igor.invoke(dialog,player("a"),code));if(phase==1)System.out.println("D07_APO_EIGHTH|"+code+"|"+finalTurn+"|"+apo.invoke(dialog,player("a"),code));}
  }
  Constructor<?> ctor=InjuryRollData.class.getDeclaredConstructor(int.class,String.class);ctor.setAccessible(true);
  Method keep=type.getMethod("askKeepApothecaryResult",Player.class,InjuryRollData.class,InjuryRollData.class);
  for(int x:new int[]{11,38,57,68})for(int y:new int[]{11,38,57,68})System.out.println("D07_APO_KEEP|"+x+"|"+y+"|"+keep.invoke(dialog,player("a"),ctor.newInstance(x,""),ctor.newInstance(y,"")));
  Method rr=type.getMethod("askForReroll",Player.class);
  Field context=null;
  for(Field q:FullBoardPresenter.class.getDeclaredFields())if(q.getType()==FullBoardPresenter.Context.class){context=q;break;}
  if(context==null)throw new IllegalStateException("native reroll context missing");context.setAccessible(true);
  for(int m=0;m<4;m++)for(int sk=0;sk<2;sk++)for(int x:new int[]{10,11,18}){
   reset();put("a",0,10,7,3,sk==1?"ThrowTeamMate":"-");init();board.setBallLocation(x+7*26);
   if(m!=0)context.set(presenter,new FullBoardPresenter.Context[]{null,FullBoardPresenter.Context.THROW_TEAM_MATE,FullBoardPresenter.Context.LANDING_AT_DESTINATION,FullBoardPresenter.Context.BLOOD_LUST}[m]);
   dialog=unsafe.allocateInstance(type);util.set(dialog,presenter.getUtilities());pres.set(dialog,presenter);
   System.out.println("D07_REROLL_DIALOG|"+m+"|"+sk+"|"+x+"|"+player("a").getTeam().getReroll()+"|"+board.getTurn(player("a").getTeam())+"|"+rr.invoke(dialog,player("a")));
  }
 }
 static class ChainPresenter extends FullBoardPresenter {
  final List<String> hops=new ArrayList<>();
  ChainPresenter(FullBoardModel b){super(b,false,0);}
  @Override public void askToThrowBomb(){hops.add(id(getPlayerWithBomb()));}
 }
 static void compareBombChain()throws Exception{
  for(int m=0;m<3;m++){
   reset();put("a",0,10,7,3,"Bombardier");put("e",1,13,7,3,m==1?"Catch":"-");put("c",0,16,7,3,"-");init();
   ChainPresenter chain=new ChainPresenter(board);presenter=chain;board.setBallLocation(4+7*26);board.setPlayerWithBomb(player("a"));select(player("a"));
   if(m==0)seed(6,6,6,6,6);else if(m==1)seed(6,1,6,6,6,6);else seed(6,6,6,6,1,1,1);
   Lrb6Rules.playerThrowsBomb(player("a"),13+7*26,chain,true);
   if(chain.getPlayerWithBomb()==player("e"))Lrb6Rules.playerThrowsBomb(player("e"),16+7*26,chain,false);
   if(chain.getPlayerWithBomb()==player("c"))Lrb6Rules.playerThrowsBomb(player("c"),20+7*26,chain,false);
   System.out.println("D07_BOMB_CHAIN|"+m+"|"+String.join(",",chain.hops)+"|"+id(chain.getPlayerWithBomb())+"|"+player("e").getStatus()+"|"+player("c").getStatus()+"|"+chain.getBallLocation());
  }
 }
 static void compareBlastOrder()throws Exception{
  Method bomb=Lrb6Rules.class.getDeclaredMethod("bombExplodes",int.class,FullBoardPresenter.class);bomb.setAccessible(true);
  for(int aHit=0;aHit<2;aHit++)for(int eHit=0;eHit<2;eHit++){
   reset();put("a",0,10,8,3,"-");put("e",1,11,6,3,"-");init();board.setBallLocation(18+7*26);
   List<Integer> faces=new ArrayList<>();faces.add(aHit==1?4:3);if(aHit==1){faces.add(1);faces.add(1);}faces.add(eHit==1?4:3);if(eHit==1){faces.add(1);faces.add(1);}
   seed(faces.stream().mapToInt(Integer::intValue).toArray());bomb.invoke(null,11+7*26,presenter);
   System.out.println("D07_MULTI_BLAST|"+aHit+"|"+eHit+"|"+player("a").getStatus()+"|"+player("e").getStatus()+"|"+player("a").getMoveStatus());
  }
 }
 static String flags(Player p)throws Exception{
  var flags=new TreeMap<String,Boolean>();for(Field f:Player.class.getDeclaredFields())if(f.getType()==boolean.class&&f.getName().matches("(?i).*(BoneHead|ReallyStupid|WildAnimal|WideAnimal|TakeRoot|BloodLust|Hypnotize).*")){f.setAccessible(true);flags.put(f.getName(),f.getBoolean(p));}
  return flags.toString().replace(" ","");
 }
 static void compareActivationTraits()throws Exception{
  Method activation=Lrb6Rules.class.getDeclaredMethod("tryActivationRoll",Player.class,FullBoardPresenter.class,boolean.class,Player.class);activation.setAccessible(true);
  System.out.println("D07_ACTIVATION_MOVES|"+Arrays.toString(Player.Move.values()));
  String[] skills={"BoneHead","ReallyStupid","WildAnimal","TakeRoot","BoneHead,ReallyStupid,BloodLust"};
  for(int mode=0;mode<skills.length;mode++)for(int support=0;support<(mode==1||mode==4?3:1);support++)for(int action=0;action<2;action++)for(int die=1;die<=6;die++){
   reset();put("a",0,10,7,3,skills[mode]);
   if(support!=0)put("b",0,10,8,3,support==2?"ReallyStupid":"-");
   put("e",1,11,7,3,"-");init();board.setBallLocation(18+7*26);
   if(action==1)player("a").setMoveStatus(Player.Move.BLITZ);
   select(player("a"));seed(die,die,die);
   boolean ok=(boolean)activation.invoke(null,player("a"),presenter,action==1,null);
   System.out.println("D07_ACTIVATION|"+mode+"|"+support+"|"+action+"|"+die+"|"+ok+"|"+player("a").getMoveStatus()+"|"+player("a").hasTacklingZone()+"|"+flags(player("a")));
  }
 }
 static void compareArmourRolls()throws Exception{
  Method roll=Lrb6Rules.class.getDeclaredMethod("rollArmor",Player.class,boolean.class,Player.class,FullBoardPresenter.class,boolean.class,boolean.class,int.class,boolean.class);roll.setAccessible(true);
  for(int mode=0;mode<3;mode++)for(int d1=1;d1<=6;d1++)for(int d2=1;d2<=6;d2++){
   reset();put("a",0,10,7,3,mode==0?"Stab":mode==1?"DirtyPlayer":"Chainsaw,DirtyPlayer");put("e",1,11,7,3,"-");init();
   player("e").setStatus(mode==0?Player.Status.OK:Player.Status.KNOCKED_DOWN);
   seed(d1,d2);Object r=roll.invoke(null,player("e"),mode!=0,player("a"),presenter,mode==0,mode!=0,0,false);
   System.out.println("D07_PHYSICAL_ROLL|"+mode+"|"+d1+"|"+d2+"|"+bool(r,"isArmorBroken")+"|"+bool(r,"hasDiceDouble"));
  }
 }
 static void compareBloodLustRoll()throws Exception{
  for(int d=1;d<=6;d++){
   lust(12);seed(d);boolean ok=Lrb6Rules.tryBloodLustRoll(player("a"),presenter,null);
   Field f=Player.class.getDeclaredField("isBloodLustActive");f.setAccessible(true);
   System.out.println("D07_LUST_ROLL|"+d+"|"+ok+"|"+f.getBoolean(player("a")));
  }
 }

 static void compareEvents()throws Exception{
  Method bomb=Lrb6Rules.class.getDeclaredMethod("bombExplodes",int.class,FullBoardPresenter.class);bomb.setAccessible(true);
  for(int hit=0;hit<2;hit++){
   reset();put("a",0,10,7,3,"-");put("e",1,11,7,3,"-");init();board.setBallLocation(18+7*26);
   if(hit==0)seed(1,1,3);else seed(1,1,4,1,1);
   bomb.invoke(null,11+7*26,presenter);
   System.out.println("D07_PHYSICAL_EVENT|blast|"+hit+"|"+player("a").getStatus()+"|"+player("e").getStatus()+"|"+player("a").getMoveStatus());
  }
  for(int nohands=0;nohands<2;nohands++){
   reset();put("a",0,10,7,3,"Bombardier");put("e",1,13,7,3,nohands==1?"NoHands":"-");init();board.setBallLocation(18+7*26);presenter.setBombLocation(13+7*26);
   if(nohands==1)seed(1,1);else seed(6);
   boolean caught=Lrb6Rules.tryCatchBall(player("e"),true,presenter,true,false,false,true);
   System.out.println("D07_PHYSICAL_EVENT|catch|"+nohands+"|"+caught+"|"+(presenter.getPlayerWithBomb()==player("e"))+"|"+player("e").getStatus());
  }
  Method feed=Lrb6Rules.class.getDeclaredMethod("checkForFeed",Player.class,FullBoardPresenter.class);feed.setAccessible(true);
  for(int n:new int[]{12,15}){
   lust(n);Field f=Player.class.getDeclaredField("isBloodLustActive");f.setAccessible(true);f.setBoolean(player("a"),true);
   seed(1,1);
   // Headless oracle cannot ask a human to pick a victim. With exactly one
   // Thrall, invoke the actual native injury transition used by askVictimToFeed.
   if(n==12){
    Lrb6Rules.rollInjuryTable(player("b"),presenter,false,player("a"),false,false,true);
    System.out.println("D07_PHYSICAL_EVENT|biteInjury|"+n+"|"+player("b").getStatus());
   }else{
    boolean fed=(boolean)feed.invoke(null,player("a"),presenter);
    System.out.println("D07_PHYSICAL_EVENT|feed|"+n+"|"+fed+"|-|-");
   }
  }
 }

 static void compareInterceptionChoice()throws Exception{
  String[] skills={"-","Catch","Pro","VeryLongLegs","ExtraArms","NoHands","NervesOfSteel","Catch,VeryLongLegs"};
  for(int m=0;m<8;m++)for(int ag=2;ag<=5;ag++)for(int safe=0;safe<2;safe++){
   reset();put("a",0,10,7,3,safe==1?"SafeThrow":"-");Player e=new Player("Human","Lineman","e",players.size()+1,6,3,ag,8,"G","ASP",RACE);
   if(!skills[m].equals("-"))for(String sk:skills[m].split(","))e.addSkill(Skills.Skill.valueOf(sk));
   e.resetSkillNotUsed();e.setStatus(Player.Status.OK);e.setMoveStatus(Player.Move.NOT_DONE);players.put("e",e);right.add(e);positions.put(e,12+7*26);put("f",1,14,8,3,"Catch");
   if(m==6)put("z",0,12,6,3,"-");
   init();board.setBallLocation(18+7*26);
   if(m==5&&ag==2)player("f").setStatus(Player.Status.KNOCKED_DOWN);
   var pass=presenter.getUtilities().getPassUtilities();
   var candidates=new ArrayList<Player>(pass.getInterceptionPlayers(player("a"),10+7*26,18+7*26));
   var best=be.drefsante.bloodbowl.ai.UtilitiesAI.getBestIntercepter(candidates,presenter.getUtilities(),player("a"));
   var prob=new be.drefsante.bloodbowl.model.utilities.ProbabilitiesTool(presenter.getUtilities());
   System.out.println("D07_INTERCEPTION_CHOICE|"+m+"|"+ag+"|"+safe+"|"+(best.isEmpty()?"~":id(best.get(0)))+"|"+prob.getProbabilityToIntercept(player("e"),player("a"))+"|"+prob.getProbabilityToIntercept(player("f"),player("a")));
  }
 }
 static void compareInterceptionGeometry()throws Exception{
  reset();put("a",0,10,7,3,"-");init();
  var pass=presenter.getUtilities().getPassUtilities();
  for(int dx=-13;dx<=13;dx++)for(int dy=-13;dy<=13;dy++){
   if(dx==0&&dy==0)continue;
   for(int border=0;border<5;border++){
    int minX=Math.max(0,-dx),minY=Math.max(0,-dy),maxX=Math.min(25,25-dx),maxY=Math.min(14,14-dy);
    int x=border==0?minX+1:border==1?minX:border==2?maxX:border==3?(minX+maxX)/2:maxX-1;
    int y=border==0?minY+1:border==1?minY:border==2?maxY:border==3?(minY+maxY)/2:maxY-1;
    int endX=x+dx,endY=y+dy;if(endX<0||endX>=26||endY<0||endY>=15||x>=26||y>=15)continue;
    int o=x+y*26,t=endX+endY*26;
    if(pass.getPassType(player("a"),o,t).toString().equals("NONE"))continue;
    var squares=new TreeSet<Integer>(pass.getInterceptionSquares(o,t));
    System.out.println("D07_INTERCEPTION_GEOMETRY|"+o+"|"+t+"|"+squares.stream().map(Object::toString).collect(java.util.stream.Collectors.joining(",")));
   }
  }
 }
 static void compareFeedDialog()throws Exception{
  // Exercise the real AI dialog without opening the headless human UI.
  Class<?> type=Class.forName("be.drefsante.bloodbowl.ai.DialogAI");
  Field uf=sun.misc.Unsafe.class.getDeclaredField("theUnsafe");uf.setAccessible(true);
  sun.misc.Unsafe unsafe=(sun.misc.Unsafe)uf.get(null);
  Field utilities=type.getDeclaredField("utilities");utilities.setAccessible(true);
  Method choose=type.getMethod("askVictimToFeed",Player.class,List.class);
  for(int mode=0;mode<5;mode++)for(int done=0;done<4;done++){
   reset();role("a",10,7,"Vampire","BloodLust");role("b",9,7,"Thrall","-");role("c",11,7,"Thrall","-");init();
   board.setBallLocation((mode==1?8:mode==2?12:18)+7*26);
   if(mode==3||mode==4){Player carrier=player(mode==3?"b":"c");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);}
   if((done&1)!=0)player("b").setMoveStatus(Player.Move.DONE);
   if((done&2)!=0)player("c").setMoveStatus(Player.Move.DONE);
   Object dialog=unsafe.allocateInstance(type);utilities.set(dialog,presenter.getUtilities());
   List<Player> candidates=new ArrayList<>(List.of(player("b"),player("c")));
   int choice=(int)choose.invoke(dialog,player("a"),candidates);
   System.out.println("D07_FEED_DIALOG|"+mode+"|"+done+"|"+id(candidates.get(choice)));
  }
 }
 static void comparePassRolls()throws Exception{
  Method roll=Lrb6Rules.class.getDeclaredMethod("rollPass",Player.class,int.class,FullBoardPresenter.class,boolean.class,Player.class);roll.setAccessible(true);
  for(int mode=0;mode<5;mode++)for(int band=0;band<4;band++)for(int d=1;d<=6;d++){
   reset();String sk=switch(mode){case 1->"Stunty";case 2->"ExtraArms,Accurate";case 3->"StrongArm,NervesOfSteel";default->"-";};
   put("a",0,10,7,3,sk);
   int zones=mode==3?1:mode==4?5:0;
   int[][] neighbours={{9,6},{10,6},{11,6},{9,7},{11,7}};
   for(int z=0;z<zones;z++)put("e"+z,1,neighbours[z][0],neighbours[z][1],3,"-");
   init();board.setBallLocation(18+7*26);
   int target=(10+new int[]{3,5,8,11}[band])+7*26;
   seed(d);PassResult r=(PassResult)roll.invoke(null,player("a"),target,presenter,false,null);
   System.out.println("D07_BOMB_PASS|"+mode+"|"+band+"|"+d+"|"+(r.isFumble()?0:r.isFailed()?1:2));
  }
  for(int d=1;d<=6;d++){
   reset();put("a",0,10,7,3,"HailMaryPass,Pass");init();seed(d);
   PassResult r=(PassResult)roll.invoke(null,player("a"),25+7*26,presenter,true,null);
   System.out.println("D07_BOMB_PASS|5|0|"+d+"|"+(r.isFumble()?0:r.isFailed()?1:2));
  }
 }
}
