import java.lang.reflect.*;
import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;
import be.drefsante.boarding_game.dice.Dice.BloodbowlDice;

public class DrefsanteD17Oracle extends DrefsanteActionOracle {
 static class TurnBoard extends FullBoardModel {
  final int turn;
  TurnBoard(int turn){this.turn=turn;}
  @Override public int getTurn(Team team){return turn;}
 }
 static void initTurn(int turn){
  a=team("A",left);b=team("B",right);
  for(Player p:left)p.setTeam(a);for(Player p:right)p.setTeam(b);a.setHome(true);b.setHome(false);
  board=new TurnBoard(turn);board.setLeftTeam(a);board.setRightTeam(b);board.setSelectedTeam(a);board.setMode(FullBoardModel.Mode.PLAY);board.removeBallFromPitch();
  presenter=new FullBoardPresenter(board,false,0);
  for(var entry:positions.entrySet())board.addPawn(entry.getKey(),entry.getValue());
 }
 static Object dialog(Team team)throws Exception{
  Class<?> type=Class.forName("be.drefsante.bloodbowl.ai.DialogAI");
  Field uf=sun.misc.Unsafe.class.getDeclaredField("theUnsafe");uf.setAccessible(true);
  Object ai=((sun.misc.Unsafe)uf.get(null)).allocateInstance(type);
  for(Field q:type.getDeclaredFields()){q.setAccessible(true);if(q.getName().equals("presenter"))q.set(ai,presenter);else if(q.getName().equals("utilities"))q.set(ai,presenter.getUtilities());else if(q.getType()==Team.class)q.set(ai,team);}
  return ai;
 }
 static void stock(Team team,int stock)throws Exception{
  if(team.getReroll()==stock)return;
  for(Method m:Team.class.getMethods())if(m.getName().equals("setReroll")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{int.class})){m.invoke(team,stock);if(team.getReroll()==stock)return;}
  for(Field q:Team.class.getDeclaredFields())if(q.getType()==int.class&&q.getName().toLowerCase().contains("reroll")){q.setAccessible(true);int old=q.getInt(team);q.setInt(team,stock);if(team.getReroll()==stock)return;q.setInt(team,old);}
  throw new IllegalStateException("native reroll stock cannot be initialized");
 }
 static void context(int mode)throws Exception{
  for(Field q:FullBoardPresenter.class.getDeclaredFields())if(q.getType()==FullBoardPresenter.Context.class){
   q.setAccessible(true);
   if(mode>0)q.set(presenter,new FullBoardPresenter.Context[]{null,FullBoardPresenter.Context.THROW_TEAM_MATE,FullBoardPresenter.Context.LANDING_AT_DESTINATION,FullBoardPresenter.Context.BLOOD_LUST}[mode]);
   return;
  }
  throw new AssertionError("context field absent");
 }
 static void ordinary(int side,int turn,int stock,int mode,boolean thrower,int ball)throws Exception{
  reset();int dx=side==0?1:-1,x=side==0?10:15,y=7;
  add(new String[]{"P","a",""+side,""+x,""+y,"4","3","standing","NOT_DONE",thrower?"ThrowTeamMate":"-","0"});
  add(new String[]{"P","friend",""+side,""+(x+dx),""+y,"4","3","standing","NOT_DONE","-","0"});
  add(new String[]{"P","enemy",""+(1-side),""+(x-dx),""+y,"4","3","standing","NOT_DONE","-","0"});
  initTurn(turn);Team team=player("a").getTeam();board.setSelectedTeam(team);stock(team,stock);context(mode);
  if(ball>0){
   int target=switch(ball){case 1,5->y*26+x;case 2,6->y*26+x+dx;case 3->(y+1)*26+x+dx;case 4->y*26+x+3*dx;case 7->y*26+x-dx;default->throw new AssertionError();};
   board.setBallLocation(target);
   if(ball>=5)board.setPlayerWithBall(player(ball==5?"a":ball==6?"friend":"enemy"));
  }
  Object ai=dialog(team);Method m=ai.getClass().getMethod("askForReroll",Player.class);
  System.out.println("ORD|"+side+"|"+turn+"|"+stock+"|"+mode+"|"+thrower+"|"+ball+"|"+m.invoke(ai,player("a")));
 }
 static String skills(int mask,String... names){
  List<String> s=new ArrayList<>();for(int i=0;i<names.length;i++)if((mask&(1<<i))!=0)s.add(names[i]);return s.isEmpty()?"-":String.join(",",s);
 }
 static String names(List<?> faces){return String.join(",",faces.stream().map(f->((Enum<?>)f).name()).toList());}
 static void block(int am,int dm,boolean same,boolean carrier,int layout)throws Exception{
  reset();boolean blitz=layout%2==1,edge=layout>=2;
  add(new String[]{"P","a","0","10",edge?"1":"7","4","3","standing",blitz?"BLITZ":"BLOCK",skills(am,"Block","Wrestle","Tackle"),"0"});
  add(new String[]{"P","d",same?"0":"1",edge?"10":"11",edge?"0":"7","4","3","standing","NOT_DONE",skills(dm,"Block","Wrestle","Dodge"),"0"});
  add(new String[]{"P","e","1","20","7","4","3","standing","NOT_DONE","-","0"});
  initTurn(4);Player att=player("a"),def=player("d");
  if(carrier){board.setBallLocation(def.getSquareId());board.setPlayerWithBall(def);}
  boolean surf=Lrb6Rules.getIsPushingOutOfPitch(att,att.getSquareId(),def,!blitz,presenter.getUtilities());
  Object ai=dialog(a);Class<?> type=ai.getClass();
  Method priorities=type.getDeclaredMethod("getBestPrioritiesAttacker",Player.class,Player.class);priorities.setAccessible(true);
  Method choose=type.getDeclaredMethod("askWhichDice",List.class,Player.class,Player.class,boolean.class);choose.setAccessible(true);
  Method reroll=type.getMethod("askRerollForBlock",List.class,Player.class,Player.class,boolean.class);
  System.out.println("BLOCK|"+am+"|"+dm+"|"+same+"|"+carrier+"|"+layout+"|"+surf+"|"+names((List<?>)priorities.invoke(ai,att,def)));
  BloodbowlDice[] faces={BloodbowlDice.ATTACKER_DOWN,BloodbowlDice.BOTH_DOWN,BloodbowlDice.PUSHED,BloodbowlDice.DEFENDER_STUMBLES,BloodbowlDice.DEFENDER_DOWN};
  List<List<BloodbowlDice>> sets=new ArrayList<>();
  for(var x:faces){sets.add(List.of(x));for(var y:faces){sets.add(List.of(x,y));for(var z:faces)sets.add(List.of(x,y,z));}}
  for(boolean chooser:new boolean[]{false,true}){
   Object d=dialog(chooser?a:b);
   for(List<BloodbowlDice> set:sets){
    int selected=(Integer)choose.invoke(d,set,att,def,chooser);
    boolean r=(Boolean)reroll.invoke(d,set,att,def,chooser);
    System.out.println("DICE|"+chooser+"|"+names(set)+"|"+selected+"|"+r);
   }
  }
 }
 static void install(Team team)throws Exception{
  Object ai=dialog(team),dp=presenter.getDialogPresenter();
  Method get=dp.getClass().getDeclaredMethod("getDialoger",Team.class);get.setAccessible(true);
  for(Field q:dp.getClass().getDeclaredFields()){
   if(Modifier.isStatic(q.getModifiers()))continue;q.setAccessible(true);
   if(q.getType()!=Object.class&&q.getType().isInstance(ai))q.set(dp,ai);
   else if(Map.class.isAssignableFrom(q.getType())&&q.get(dp) instanceof Map map&&q.getGenericType().getTypeName().contains("Dialog"))map.put(team,ai);
  }
  if(get.invoke(dp,team)!=ai)throw new IllegalStateException("native DialogAI not installed");
 }
 static void selectActor(Player p)throws Exception{
  for(Class<?> c=FullBoardPresenter.class;c!=null;c=c.getSuperclass()){
   for(Field q:c.getDeclaredFields())if(q.getName().equals("pawnSelected")&&q.getType()==Player.class){q.setAccessible(true);q.set(presenter,p);return;}
   for(Method m:c.getDeclaredMethods())if(m.getName().equals("setPawnSelected")&&Arrays.equals(m.getParameterTypes(),new Class<?>[]{Player.class})){m.setAccessible(true);m.invoke(presenter,p);return;}
  }
  throw new IllegalStateException("selected pawn property absent");
 }
 static void seed(int... faces)throws Exception{
  Field field=be.drefsante.boarding_game.dice.Dice.class.getDeclaredField("generator");field.setAccessible(true);
  Random nativeRandom=(Random)field.get(null),probe=new Random();
  for(long s=0;s<5000000;s++){probe.setSeed(s);boolean match=true;for(int f:faces)if((int)(probe.nextDouble()*6+1)!=f){match=false;break;}if(match){nativeRandom.setSeed(s);return;}}
  throw new IllegalStateException("no seed for requested dice prefix");
 }
 static void chain(int mode,int stock,boolean spent,boolean chooser,boolean carrier,int set,int d,int e,int h)throws Exception{
  reset();
  add(new String[]{"P","a","0","10","7","4","3","standing","BLOCK",skills(mode,"Pro","Loner"),"0"});
  add(new String[]{"P","d","1","11","7","4","3","standing","NOT_DONE","-","0"});
  initTurn(4);Player att=player("a"),def=player("d");selectActor(att);stock(a,stock+(spent?1:0));if(spent)a.useReRoll();if(a.getReroll()!=stock)throw new AssertionError("stock fixture");if(spent&&a.canReroll(a))throw new AssertionError("spent reroll fixture");if((mode&4)!=0)att.usesSkill(Skills.Skill.Pro);install(a);
  if(carrier){board.setBallLocation(def.getSquareId());board.setPlayerWithBall(def);}
  List<BloodbowlDice> faces=switch(set){
   case 0->List.of(BloodbowlDice.ATTACKER_DOWN);
   case 1->List.of(BloodbowlDice.PUSHED);
   case 2->List.of(BloodbowlDice.ATTACKER_DOWN,BloodbowlDice.DEFENDER_DOWN);
   case 3->List.of(BloodbowlDice.BOTH_DOWN,BloodbowlDice.PUSHED);
   default->throw new AssertionError();
  };
  seed(d,e,h);
  boolean retry=presenter.askRerollForBlock(faces,chooser,att,def);
  System.out.println("CHAIN|"+mode+"|"+stock+"|"+spent+"|"+chooser+"|"+carrier+"|"+set+"|"+d+"|"+e+"|"+h+"|"+retry+"|"+a.getReroll()+"|"+((mode&1)!=0&&!att.hasSkillNotUsed(Skills.Skill.Pro))+"|"+a.canReroll(a));
 }
 public static void main(String[] args)throws Exception{
  for(int side=0;side<2;side++)for(int turn=1;turn<=8;turn++)for(int stock=0;stock<=8;stock++)for(int mode=0;mode<4;mode++)for(boolean thrower:new boolean[]{false,true})for(int ball=0;ball<8;ball++)ordinary(side,turn,stock,mode,thrower,ball);
  for(int am=0;am<8;am++)for(int dm=0;dm<8;dm++)for(boolean same:new boolean[]{false,true})for(boolean carrier:new boolean[]{false,true})for(int layout=0;layout<4;layout++)block(am,dm,same,carrier,layout);
  for(int mode:new int[]{0,1,2,3,5,7})for(int stock:new int[]{0,1,4})for(boolean spent:new boolean[]{false,true})for(boolean chooser:new boolean[]{false,true})for(boolean carrier:new boolean[]{false,true})for(int set=0;set<4;set++)for(int d:new int[]{1,6})for(int e:new int[]{1,6})for(int h:new int[]{1,6})chain(mode,stock,spent,chooser,carrier,set,d,e,h);
 }
}
