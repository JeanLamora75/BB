import java.lang.reflect.*;
import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;

/** Defensive branch probes on fresh boards with the actual opponent carrying the ball. */
public class DrefsanteD08Oracle extends DrefsanteTacticalOracle {
 static int mirror(int side,int x){return side==0?x:25-x;}
 static void actor(String id,int side,int x,int y,int st,String skills,int active){
  put(id,side,mirror(active,x),y,st,skills);
 }
 static void fixture(int side,int layout,int turn){
  reset();
  int[] cx={13,3,7,10,5,2,18,8,2,11,6,0};
  int[] ax={9,5,6,9,10,2,14,4,5,8,3,3};
  actor("carrier",1-side,cx[layout],7,layout==4?4:3,layout==7?"Block,Dodge":"-",side);
  actor("a",side,ax[layout],layout==5?8:7,layout==4?2:3,layout==7?"Block,Tackle":"Block",side);
  actor("b",side,Math.min(24,cx[layout]+3),11,3,layout==6?"Guard":"-",side);
  if(layout!=0){
   actor("receiver",1-side,Math.max(0,cx[layout]-3),3,3,layout==9?"Catch":"-",side);
   if(layout==4||layout==7||layout==10)actor("screen",1-side,cx[layout]+1,8,3,"Guard",side);
   if(layout==3||layout==8)actor("c",side,Math.max(0,cx[layout]-1),9,3,"-",side);
  }
  if(layout==5)player("a").setStatus(Player.Status.KNOCKED_DOWN);
  if(layout==6)player("a").setMoveStatus(Player.Move.DONE);
  if(layout==10)player("receiver").setStatus(Player.Status.STUNNED);
  init();board.setSelectedTeam(side==0?a:b);
  board.setLeftTurn(turn);board.setRightTurn(turn);
  Player carrier=player("carrier");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
 }
 static String details(Object action)throws Exception{
  if(action==null)return "-";
  List<String> fields=new ArrayList<>();
  for(Method m:action.getClass().getMethods()){
   Class<?> t=m.getReturnType();
   if(m.getParameterCount()!=0||!m.getName().startsWith("get")||m.getDeclaringClass()==Object.class)continue;
   if(!(t.isEnum()||t.isPrimitive()||Player.class.isAssignableFrom(t)||Number.class.isAssignableFrom(t)))continue;
   try { Object value=m.invoke(action);
    fields.add(m.getName()+"="+(value instanceof Player p?id(p):String.valueOf(value))); } catch(ReflectiveOperationException ignored) {}
  }
  Collections.sort(fields);return String.join(",",fields);
 }
 static void probe(Method method,int side,int layout,int turn,boolean excluded,double threshold)throws Exception{
  fixture(side,layout,turn);
  var ai=new DrefsanteAI(side==0?a:b);ai.setPresenter(presenter);
  var ctx=new ActionAndException();if(excluded)ctx.addException(player("a"),"fixture");
  List<Object> args=new ArrayList<>();
  for(Class<?> type:method.getParameterTypes()){
   if(type==ActionAndException.class)args.add(ctx);
   else if(type==Player.class)args.add(player("carrier"));
   else if(type==double.class)args.add(threshold);
   else if(type==float.class)args.add((float)threshold);
   else throw new IllegalStateException("Unsupported native parameter: "+type);
  }
  String key=method.getName()+"|"+side+"|"+layout+"|"+turn+"|"+excluded+"|"+threshold;
  try{
   Object value=method.invoke(ai,args.toArray());
   var result=value instanceof ActionAndException x?x:ctx;
   var action=result.getAction();
   String route=action==null||action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(","));
   System.out.println("D08_NATIVE|"+key+"|"+(action==null?"-":action.getType())+"|"+(action==null?"-":id(action.getPlayer()))+"|"+route+"|"+details(action)+"|"+ids(result.getExceptions())+"|"+ids(result.getExceptionsExceptBlock())+"|"+ids(result.getExceptionsExceptReceive()));
  }catch(InvocationTargetException e){
   throw new IllegalStateException("D08 native probe failed: "+key,e.getCause());
  }
 }
 static void direct(String kind,int side,int layout,int turn,boolean excluded,double threshold,int wanted)throws Exception{
  fixture(side,layout,turn);
  Team team=side==0?a:b;
  var ai=new DrefsanteAI(team);ai.setPresenter(presenter);
  var ctx=new ActionAndException();if(excluded)ctx.addException(player("a"),"fixture");
  Player carrier=player("carrier");
  var u=presenter.getUtilities();
  Method m=kind.equals("pressure")?DrefsanteAI.class.getDeclaredMethod("movePlayerNextBallToBotherBallCarrier",ActionAndException.class,double.class,int.class):
    DrefsanteAI.class.getDeclaredMethod("blockOrBlitzAction",ActionAndException.class,Player.class,double.class,double.class);
  m.setAccessible(true);
  var result=(ActionAndException)(kind.equals("pressure")?m.invoke(ai,ctx,threshold,wanted):m.invoke(ai,ctx,carrier,.88,threshold));
  var action=result.getAction();
  var path=action==null?null:action.getPath();
  String route=path==null?"-":path.stream().map(Object::toString).collect(Collectors.joining(","));
  double probability=Double.NaN;
  if(path!=null&&path.size()>1&&action.getType().toString().equals("MOVE_AND_FINISH")){
   var q=u.getPathsToGoToSquare(action.getPlayer(),path.get(path.size()-1));
   if(q!=null)probability=q.getBestParcoursProbability();
  }
  System.out.println("D08_STAGE|"+kind+"|"+side+"|"+layout+"|"+turn+"|"+excluded+"|"+threshold+"|"+wanted+"|"+(action==null?"-":action.getType())+"|"+(action==null?"-":id(action.getPlayer()))+"|"+route+"|"+details(action)+"|"+ids(result.getExceptions())+"|"+ids(result.getExceptionsExceptBlock())+"|"+ids(result.getExceptionsExceptReceive())+"|"+probability+"|"+UtilitiesAI.isCanReachTDInOneTurn(carrier,u)+"|"+UtilitiesAI.isLastTeamToPlay(team,presenter)+"|"+u.getNumberTotalOppositeTacklingZone(carrier));
 }
 static void residualFixture(int side,int k,int turn){
  reset();
  actor("carrier",1-side,k>=12?new int[]{2,5,8,12}[k%4]:k%3==0?16:k%3==1?11:7,k>=12?(k%2==0?1:13):7,3,"-",side);
  actor("a",side,5+k%3,6,3,k%4==0?"Block":"-",side);
  actor("b",side,9,10,3,k%4==1?"Tackle":"-",side);
  actor("receiver",1-side,2+k%5,3,3,k%4==0?"Catch":"-",side);
  if(k%2==1)actor("r2",1-side,4,11,3,"Dodge",side);
  if(k%4==2)actor("c",side,3+k%5,4,3,"-",side);
  if(k%4==3)player("a").setStatus(Player.Status.KNOCKED_DOWN);
  if(k==8)player("receiver").setStatus(Player.Status.STUNNED);
  if(k==9)player("a").setMoveStatus(Player.Move.DONE);
  init();board.setSelectedTeam(side==0?a:b);
  board.setLeftTurn(turn);board.setRightTurn(turn);
  Player carrier=player("carrier");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
 }
 static boolean repeating=false;
 static void residual(String kind,int side,int k,int turn,boolean excluded)throws Exception{
  residualFixture(side,k,turn);
  var ai=new DrefsanteAI(side==0?a:b);ai.setPresenter(presenter);
  var ctx=new ActionAndException();if(excluded)ctx.addException(player("a"),"fixture");
  Method m=kind.equals("receiver")?DrefsanteAI.class.getDeclaredMethod("moveNextOppositeReceiverPlayer",ActionAndException.class,double.class):
    DrefsanteAI.class.getDeclaredMethod("movePlayerToImproveDefensivePosition",ActionAndException.class,double.class,Player.class);
  m.setAccessible(true);
  if(!repeating&&kind.equals("position")&&k==13&&turn==4&&excluded){
   Method squares=DrefsanteAI.class.getDeclaredMethod("getSquaresToDefend",int.class);
   Method friendly=DrefsanteAI.class.getDeclaredMethod("getUncoveredByTackleSquares",List.class);
   Method enemy=DrefsanteAI.class.getDeclaredMethod("getUncoveredByEnemyTackleSquares",List.class);
   squares.setAccessible(true);friendly.setAccessible(true);enemy.setAccessible(true);
   for(int radius=1;radius<=3;radius++){
    Object raw=squares.invoke(ai,radius),free=friendly.invoke(ai,raw),eligible=enemy.invoke(ai,free);
    System.out.println("D09_COVER_TRACE|"+side+"|"+radius+"|"+raw+"|"+free+"|"+eligible);
   }
  }
  var result=(ActionAndException)(kind.equals("receiver")?m.invoke(ai,ctx,.95):m.invoke(ai,ctx,.88,null));
  var action=result.getAction();
  var path=action==null?null:action.getPath();
  String route=path==null?"-":path.stream().map(Object::toString).collect(Collectors.joining(","));
  System.out.println((repeating?"D08_REPEAT|":"D08_RESIDUAL|")+kind+"|"+side+"|"+k+"|"+turn+"|"+excluded+"|"+(action==null?"-":action.getType())+"|"+(action==null?"-":id(action.getPlayer()))+"|"+route+"|"+details(action)+"|"+ids(result.getExceptions())+"|"+ids(result.getExceptionsExceptBlock())+"|"+ids(result.getExceptionsExceptReceive()));
 }
 static void throwFixture(int side,int k){
  reset();
  if(k>=12){
   actor("carrier",1-side,4,7,3,"-",side);
   actor("thrower",side,7,7,5,"ThrowTeamMate",side);
   actor("ammo",side,7,8,2,"RightStuff",side);
   actor("ammo2",side,7,6,2,"RightStuff",side);
   if(k==13||k==14)player("ammo").setMoveStatus(Player.Move.DONE);
   if(k==12||k==14)player("ammo2").setMoveStatus(Player.Move.DONE);
   init();board.setSelectedTeam(side==0?a:b);
   board.setLeftTurn(4);board.setRightTurn(4);
   Player carrier=player("carrier");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   return;
  }
  actor("carrier",1-side,k%3==2?7:4,7,3,"-",side);
  actor("thrower",side,8+k%3,7,5,k==10?"-":k%4==1?"ThrowTeamMate,StrongArm":k%4==2?"ThrowTeamMate,AlwaysHungry":"ThrowTeamMate",side);
  actor("ammo",side,8+k%3+(k%2==0?0:3),8,2,k==11?"-":"RightStuff",side);
  if(k%4==3)actor("screen",1-side,9,6,3,"-",side);
  if(k==8)player("ammo").setStatus(Player.Status.KNOCKED_DOWN);
  if(k==9)player("thrower").setMoveStatus(Player.Move.DONE);
  init();board.setSelectedTeam(side==0?a:b);
  board.setLeftTurn(4);board.setRightTurn(4);
  Player carrier=player("carrier");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
 }
 static void throwProbe(int side,int k,boolean safe,boolean excluded)throws Exception{
  throwFixture(side,k);
  var ai=new DrefsanteAI(side==0?a:b);ai.setPresenter(presenter);
  var ctx=new ActionAndException();if(excluded)ctx.addException(player("thrower"),"fixture");
  Method m=DrefsanteAI.class.getDeclaredMethod("throwPlayerOnBallCarrier",ActionAndException.class,Player.class,boolean.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,ctx,player("carrier"),safe);
  var action=result.getAction();
  var path=action==null?null:action.getPath();
  String route=path==null?"-":path.stream().map(Object::toString).collect(Collectors.joining(","));
  System.out.println((repeating?"D08_THROW_REPEAT|":"D08_THROW|")+side+"|"+k+"|"+safe+"|"+excluded+"|"+(action==null?"-":action.getType())+"|"+(action==null?"-":id(action.getPlayer()))+"|"+route+"|"+details(action)+"|"+ids(result.getExceptions()));
 }
 static void throwProbabilityFixture(int side,int k){
  reset();
  actor("carrier",1-side,4,7,3,"-",side);
  String[] skills={"ThrowTeamMate","ThrowTeamMate,StrongArm","ThrowTeamMate,AlwaysHungry","ThrowTeamMate,Accurate","ThrowTeamMate,ExtraArms","ThrowTeamMate,Stunty","ThrowTeamMate,NervesOfSteel","ThrowTeamMate,StrongArm,Accurate,AlwaysHungry"};
  String[] traits={"BoneHead","ReallyStupid","WildAnimal","TakeRoot","BoneHead,ReallyStupid","WildAnimal,TakeRoot","ReallyStupid,AlwaysHungry","BoneHead,WildAnimal,TakeRoot"};
  actor("thrower",side,8,7,5,k>=16?"ThrowTeamMate,"+traits[k%8]:skills[k%8],side);
  actor("ammo",side,k>=24?10:8,8,2,"RightStuff",side);
  if(k%2==1)actor("screen",1-side,9,6,3,"-",side);
  if(k>=8)actor("presence",1-side,10,7,3,"DisturbingPresence",side);
  init();board.setSelectedTeam(side==0?a:b);
  board.setLeftTurn(4);board.setRightTurn(4);
  Player carrier=player("carrier");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
 }
 static void throwProbabilityProbe(int side,int k,boolean expanded,boolean sunny)throws Exception{
  if(expanded)throwProbabilityFixture(side,k);else throwFixture(side,k);
  if(sunny)board.setWeather(be.drefsante.bloodbowl.presenter.Lrb6Rules.Weather.SUNNY);
  var u=presenter.getUtilities();
  var tool=u.getProbabilitiesTool();
  Player thrower=player("thrower"),ammo=player("ammo"),carrier=player("carrier");
  int origin=thrower.getSquareId();
  for(int target:new int[]{carrier.getSquareId(),origin-1,origin+1,origin-26,origin+26,origin-7,origin+7}){
   var band=u.getPassUtilities().getPassType(thrower,origin,target,true);
   boolean allowed=!band.toString().equals("NONE");
   double activation=tool.getProbabilityToActivate(thrower,false,true);
   int modifier=allowed?be.drefsante.bloodbowl.presenter.Lrb6Rules.getAgilityModifier(thrower,null,be.drefsante.bloodbowl.presenter.Lrb6Rules.AgilityRollType.THROW_TEAM_MATE,target,origin,false,false,u).getModifier():0;
   double probability=tool.getProbabilityToThrowPlayer(thrower,origin,ammo,target);
   System.out.println("D08_THROW_PROBABILITY|"+side+"|"+k+"|"+expanded+"|"+sunny+"|"+origin+"|"+target+"|"+band+"|"+activation+"|"+modifier+"|"+thrower.hasSkill.AlwaysHungry+"|"+probability);
  }
 }
 public static void main(String[] args)throws Exception{
  for(String name:List.of("moveActionWhenOtherHasBall","moveWhenOtherIsAboutToScore")){
   var methods=Arrays.stream(DrefsanteAI.class.getDeclaredMethods()).filter(m->m.getName().equals(name)).toList();
   if(methods.isEmpty())throw new IllegalStateException("Missing native method "+name);
   for(Method method:methods){
    System.out.println("D08_SIGNATURE|"+method);method.setAccessible(true);
    int count=0;
    boolean threshold=Arrays.stream(method.getParameterTypes()).anyMatch(t->t==double.class||t==float.class);
    for(int side=0;side<2;side++)for(int layout=0;layout<12;layout++)for(int turn:new int[]{4,8})for(boolean excluded:new boolean[]{false,true})
     for(double p:threshold?new double[]{.3,.4,.88}:new double[]{.4}){probe(method,side,layout,turn,excluded,p);count++;}
    System.out.println("D08_COMPLETED|"+name+"|"+count);
   }
  }
  for(int side=0;side<2;side++)for(int layout=0;layout<12;layout++)for(int turn:new int[]{4,8})for(boolean excluded:new boolean[]{false,true}){
   direct("pressure",side,layout,turn,excluded,.99,1);
   direct("pressure",side,layout,turn,excluded,.99,4);
   direct("pressure",side,layout,turn,excluded,.6,1);
   direct("carrierCombat",side,layout,turn,excluded,.8,0);
   direct("carrierCombat",side,layout,turn,excluded,.4,0);
   residual("receiver",side,layout,turn,excluded);
   residual("position",side,layout,turn,excluded);
  }
  for(int side=0;side<2;side++)for(int k=0;k<16;k++)for(boolean safe:new boolean[]{false,true})for(boolean excluded:new boolean[]{false,true})throwProbe(side,k,safe,excluded);
  for(int side=0;side<2;side++)for(int k=0;k<12;k++)throwProbabilityProbe(side,k,false,false);
  for(int side=0;side<2;side++)for(int k=0;k<32;k++)for(boolean sunny:new boolean[]{false,true})throwProbabilityProbe(side,k,true,sunny);
  for(int side=0;side<2;side++)for(int k=12;k<16;k++)for(int turn:new int[]{4,8})for(boolean excluded:new boolean[]{false,true})residual("position",side,k,turn,excluded);
  repeating=true;
  for(int side=0;side<2;side++)for(int k:new int[]{0,1,3,4,6,7,12,13,14,15})for(boolean safe:new boolean[]{false,true})for(int rep=0;rep<12;rep++)throwProbe(side,k,safe,false);
  for(int side=0;side<2;side++)for(int layout=0;layout<12;layout++)for(boolean excluded:new boolean[]{false,true})for(int rep=0;rep<24;rep++)residual("receiver",side,layout,4,excluded);
  for(int side=0;side<2;side++)for(int rep=0;rep<24;rep++)residual("position",side,13,4,true);
 }
}
