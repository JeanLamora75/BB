import java.lang.reflect.*;
import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;

/** Observational integration probe, separate from runtime decision code. */
public class DrefsanteReceiverDecisionStudy extends DrefsanteReceiverStudy {
 static boolean repeatProbe=false,autonomyProbe=false,thresholdProbe=false;
 static void autonomousFixture(int side,int k){
  reset();int sign=side==0?1:-1,end=side==0?25:0;
  int cd=k==7?8:k==8?21:17;
  putD06Actor("a",side,end-cd*sign,7,6,k==8?1:3,k==8?"-":"Pass");
  if(k!=11){
   int rd=k==2?10:k==6?12:k==9?0:k==8?2:3;
   putReceiver(side,end-rd*sign,7,6,k==1?2:k==7?4:k==8?1:3,k==5?"No Hands":k==7?"Catch":"-");
   if(k==3||k==9)player("r").setMoveStatus(Player.Move.DONE);
   if(k==4)player("r").setStatus(Player.Status.KNOCKED_DOWN);
   if(k!=8&&k!=9){
    int bd=k==6?11:k==1?6:k==10?3:4;
    putD06Actor("b",side,end-bd*sign,9,6,k==1?4:3,k==0||k==1?"Catch":"-");
    if(k==12)player("b").setMoveStatus(Player.Move.DONE);
   }
   if(k==12)player("r").setStatus(Player.Status.STUNNED);
  }
  init();board.setSelectedTeam(side==0?a:b);
  Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
 }
 static String actionDetails(Object action)throws Exception{
  if(action==null)return "-";
  var fields=new ArrayList<String>();
  for(Method m:action.getClass().getMethods()){
   Class<?> t=m.getReturnType();
   if(m.getParameterCount()!=0||!m.getName().startsWith("get")||m.getDeclaringClass()==Object.class)continue;
   if(!(t.isEnum()||t.isPrimitive()||Player.class.isAssignableFrom(t)||Number.class.isAssignableFrom(t)))continue;
   try{fields.add(m.getName()+"="+observableValue(m.invoke(action)));}
   catch(ReflectiveOperationException ignored){}
  }
  Collections.sort(fields);
  return action.getClass().getSimpleName()+":"+String.join(",",fields);
 }
 static void decision(Method method,int side,int layout,double threshold,boolean flag,int turn)throws Exception{
  if(autonomyProbe)autonomousFixture(side,layout);else fixture(side,layout);
  Team team=side==0?a:b;
  board.setLeftTurn(turn);
  board.setRightTurn(turn);
  boolean turnSet=board.getTurn(team)==turn;
  if(!turnSet)throw new IllegalStateException("native turn setup failed");
  var ai=new DrefsanteAI(team);ai.setPresenter(presenter);
  var ctx=new ActionAndException();
  var args=new ArrayList<Object>();
  for(Class<?> type:method.getParameterTypes()){
   if(type==ActionAndException.class)args.add(ctx);
   else if(type==Player.class)args.add(player("a"));
   else if(type==double.class)args.add(threshold);
   else if(type==float.class)args.add((float)threshold);
   else if(type==boolean.class)args.add(flag);
  }
  String key=method.getName()+"|"+side+"|"+layout+"|"+turn+"|"+turnSet+"|"+threshold+"|"+flag;
  try{
   Object value=method.invoke(ai,args.toArray());
   var selected=value instanceof ActionAndException result?result:ctx;
   var action=selected.getAction();
   String path=action==null||action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(","));
   if(path.isEmpty())path="-";
   System.out.println((thresholdProbe?"D069_THRESHOLD|":autonomyProbe?"D069_NATIVE|":repeatProbe?"D068_REPEAT|":"D067_NATIVE|")+key+"|"+actor(action)+"|"+path+"|"+actionDetails(action)+"|"+ids(selected.getExceptions())+"|"+ids(selected.getExceptionsExceptBlock())+"|"+ids(selected.getExceptionsExceptReceive()));
  }catch(InvocationTargetException e){
   System.out.println("D067_UNSUPPORTED|"+key+"|"+e.getCause().getClass().getSimpleName()+"|"+String.valueOf(e.getCause().getMessage()));
  }
 }
 public static void main(String[] args)throws Exception{
  fixture(0,1);
  for(Class<?> type:List.of(Team.class,board.getClass()))
   Arrays.stream(type.getMethods()).filter(m->m.getName().toLowerCase().contains("turn")||m.getName().toLowerCase().contains("round")).forEach(m->System.out.println("D067_TURN_API|"+type.getSimpleName()+"|"+signature(m)));
  var methods=Arrays.stream(DrefsanteAI.class.getDeclaredMethods()).filter(m->{
   String n=m.getName().toLowerCase();
   return n.equals("moveplayerwithball")||n.equals("move")||n.contains("pass")||n.contains("handoff")||n.contains("receiver");
  }).sorted(Comparator.comparing(DrefsanteReceiverStudy::signature)).toList();
  for(Method method:methods)System.out.println("D067_ENTRY|"+signature(method));
  for(Method method:methods){
   String n=method.getName().toLowerCase();
   if(!(n.equals("moveplayerwithball")||n.contains("pass")||n.contains("handoff")))continue;
   if(!supported(method)){System.out.println("D067_BINDING_REQUIRED|"+signature(method));continue;}
   method.setAccessible(true);
   boolean threshold=Arrays.stream(method.getParameterTypes()).anyMatch(t->t==double.class||t==float.class);
   boolean flag=Arrays.asList(method.getParameterTypes()).contains(boolean.class);
   for(int side=0;side<2;side++)for(int layout:List.of(1,3,7,9,10,89,90,95,98,100))
    for(int turn:new int[]{4,8})for(double p:threshold?new double[]{.6,.95}:new double[]{.95})
     for(boolean f:flag?new boolean[]{false,true}:new boolean[]{false})decision(method,side,layout,p,f,turn);
  }
  // Same overload, same threshold, same turn and fresh equivalent boards.
  // This isolates native handoff path ordering from overload/threshold changes.
  Method repeated=DrefsanteAI.class.getDeclaredMethod("movePlayerWithBall",ActionAndException.class,double.class);
  repeated.setAccessible(true);
  repeatProbe=true;
  for(int side=0;side<2;side++)for(int layout:List.of(7,9,90))
   for(int i=0;i<8;i++)decision(repeated,side,layout,.95,false,8);
  repeatProbe=false;autonomyProbe=true;
  Method simplest=DrefsanteAI.class.getDeclaredMethod("doSimplestPassLastTurn",Player.class,ActionAndException.class);
  simplest.setAccessible(true);
  for(int side=0;side<2;side++)for(int layout=0;layout<=12;layout++)for(int turn:new int[]{4,8}){
   decision(repeated,side,layout,.95,false,turn);
   decision(simplest,side,layout,.95,false,turn);
  }
  thresholdProbe=true;
  for(int side=0;side<2;side++)for(double minimum:new double[]{.5,.6,.7,.75,.95})decision(repeated,side,1,minimum,false,4);
 }
}
