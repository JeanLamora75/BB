import java.lang.reflect.*;
import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.*;

/** Black-box study: records selected actions and public signatures from the supplied JAR.
 * No reference implementation is imported into the V4 runtime. */
public class DrefsanteReceiverStudy extends DrefsanteTacticalOracle {
 static String signature(Method m){
  return m.getName()+"("+Arrays.stream(m.getParameterTypes()).map(Class::getName).collect(Collectors.joining(","))+")->"+m.getReturnType().getName();
 }
 static void describe(Class<?> type){
  Arrays.stream(type.getDeclaredMethods()).filter(m->!m.isSynthetic())
   .sorted(Comparator.comparing(DrefsanteReceiverStudy::signature))
   .forEach(m->System.out.println("D06_SIGNATURE|"+type.getSimpleName()+"|"+signature(m)));
 }
 static String actor(Object action)throws Exception{
  if(action==null)return "-";
  for(String name:List.of("getPlayer","getActingPlayer","getPlayerToMove","getActor")){
   try{
    Object value=action.getClass().getMethod(name).invoke(action);
    if(value instanceof Player p&&players.containsValue(p))return id(p);
   }catch(NoSuchMethodException ignored){}
  }
  return "?";
 }
 static void putReceiver(int side,int x,int y,int ma,int ag,String skills){
  Player p=new Player("Human","Lineman","r",players.size()+1,ma,3,ag,8,"G","ASP",RACE);
  if(!skills.equals("-"))for(String sk:skills.split(","))p.addSkill(Arrays.stream(Skills.Skill.values()).filter(v->v.name().equalsIgnoreCase(sk.replace(" ",""))).findFirst().orElseThrow());
  p.resetSkillNotUsed();p.setStatus(Player.Status.OK);p.setMoveStatus(Player.Move.NOT_DONE);
  players.put("r",p);(side==0?left:right).add(p);positions.put(p,y*26+x);
 }
 static void putD06Actor(String id,int side,int x,int y,int ma,int ag,String skills){
  Player p=new Player("Human","Lineman",id,players.size()+1,ma,3,ag,8,"G","ASP",RACE);
  if(!skills.equals("-"))for(String sk:skills.split(","))p.addSkill(Arrays.stream(Skills.Skill.values()).filter(v->v.name().equalsIgnoreCase(sk.replace(" ",""))).findFirst().orElseThrow());
  p.resetSkillNotUsed();p.setStatus(Player.Status.OK);p.setMoveStatus(Player.Move.NOT_DONE);
  players.put(id,p);(side==0?left:right).add(p);positions.put(p,y*26+x);
 }
 static void fixture(int side,int layout){
  reset();
  if(layout>=129){
   int k=layout-129,sign=side==0?1:-1,end=side==0?25:0,y=7,rd=3;
   int gap=k==23?15:(k>=24&&k<=26)?10:k==33?11:7,cd=rd+gap;
   String aSkill=switch(k){
    case 11,12,22->"Pass,Safe Throw";case 18->"Pass,Accurate";case 19->"Pass,Strong Arm";
    case 20->"Pro";case 21->"Pass,Nerves of Steel";case 23->"Hail Mary Pass";
    case 24->"Pass,Sure Feet";case 25->"Pass,Sprint";case 26->"Pass,Sure Feet,Sprint";default->"Pass";
   };
   String rSkill=switch(k){
    case 13->"Extra Arms";case 14,15->"Nerves of Steel";case 16,28->"Diving Catch";
    case 17->"Pro";case 27->"Catch,Extra Arms";default->"-";
   };
   putD06Actor("a",side,end-cd*sign,y,1,3,aSkill);
   putReceiver(side,end-rd*sign,y,6,3,rSkill);
   if(k>=1&&k<=12){
    int ey=k==2?6:k==3?5:7;
    String skill=k==5?"Catch":k==6?"No Hands":k==9||k==12?"Very Long Legs":"-";
    putD06Actor("e",1-side,end-6*sign,ey,6,k==4?4:3,skill);
    if(k==7)player("e").setStatus(Player.Status.KNOCKED_DOWN);
    if(k==8)player("e").setStatus(Player.Status.STUNNED);
    if(k==10)putD06Actor("e2",1-side,end-5*sign,y+1,6,4,"Catch");
   }
   if(k==14||k==15||k==28)putD06Actor("e",1-side,end-(rd-1)*sign,y,6,3,"-");
   if(k==21)putD06Actor("e",1-side,end-(cd+1)*sign,y,6,3,"-");
   if(k==29)putD06Actor("e",1-side,end-(rd-2)*sign,y,6,3,"Disturbing Presence");
   if(k==30)putD06Actor("e",1-side,end-(cd+2)*sign,y,6,3,"Disturbing Presence");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   if(k==15)board.setWeather(Arrays.stream(Lrb6Rules.Weather.values()).filter(v->v.name().replace("_","").contains("RAIN")).findFirst().orElseThrow());
   if(k==31)board.setWeather(Arrays.stream(Lrb6Rules.Weather.values()).filter(v->v.name().contains("SUN")).findFirst().orElseThrow());
   if(k>=32)board.setWeather(Lrb6Rules.Weather.BLIZZARD);
   return;
  }
  if(layout>=113){
   int k=layout-113,sign=side==0?1:-1,end=side==0?25:0,y=7,gap=14+k%8;
   put("a",side,end-(gap+2)*sign,y,3,k>=8?"Pass":"-");
   putReceiver(side,end-2*sign,y,6,3,"-");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   return;
  }
  if(layout>=101){
   int k=layout-101,sign=side==0?1:-1,end=side==0?25:0,y=7,gap=8+k%6;
   put("a",side,end-(gap+2)*sign,y,3,k>=6?"Pass":"-");
   putReceiver(side,end-2*sign,y,6,3,"-");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   return;
  }
  if(layout>=89){
   int k=layout-89,sign=side==0?1:-1,end=side==0?25:0,y=7;
   int cd=20,rd=k==11?5:2,bd=new int[]{11,12,13,14,13,12,13,12,13,12,13,14}[k];
   put("a",side,end-cd*sign,y,3,"Pass");
   putReceiver(side,end-rd*sign,y,6,3,"-");
   put("b",side,end-bd*sign,y,3,k==0||k==4||k==6||k==7||k==8?"Catch":k==1||k==5?"Pass":"-");
   if(k==6)player("b").setMoveStatus(Player.Move.DONE);
   if(k==7)player("b").setStatus(Player.Status.KNOCKED_DOWN);
   if(k==9||k==10)put("c",side,end-10*sign,y+2,3,"Catch");
   if(k==8)put("e",1-side,end-(bd-1)*sign,y,3,"-");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   return;
  }
  if(layout>=81){
   int k=layout-81,sign=side==0?1:-1,end=side==0?25:0;
   int d=(k==3||k==4||k==6)?1:0,y=(k==2||k==3||k==6)?0:(k==4||k==7)?14:7;
   put("a",side,end-(d+3)*sign,y,3,k>=6?"-":"Pass");
   putReceiver(side,end-d*sign,y,6,k==0?2:k==1?4:3,(k==2||k==3)?"Catch":"-");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   if(k==4||k==5)board.setWeather(Arrays.stream(Lrb6Rules.Weather.values()).filter(v->v.name().replace("_","").contains("RAIN")).findFirst().orElseThrow());
   return;
  }
  if(layout>=69){
   int k=layout-69,d=k/4,y=new int[]{0,1,7,14}[k%4],sign=side==0?1:-1,end=side==0?25:0;
   put("a",side,end-(d+3)*sign,y,3,"Pass");
   putReceiver(side,end-d*sign,y,6,3,"-");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   return;
  }
  if(layout>=39){
   // Factorial positioning probe, independent of previous stationary matrix:
   // MA 3..7, two distances beyond rush range, three lateral lanes.
   int k=layout-39,ma=3+k/6,d=ma+3+k%2;
   int sign=side==0?1:-1,end=side==0?25:0,y=new int[]{3,7,11}[(k%6)/2];
   put("a",side,end-12*sign,7,3,"Pass");
   putReceiver(side,end-d*sign,y,ma,3,"-");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   return;
  }
  if(layout>=12){
   int sign=side==0?1:-1,end=side==0?25:0,y=7,k=layout-12;
   put("a",side,end-12*sign,y,3,"Pass");
   // 0..9: receiver distances around the ordinary movement/rush boundary.
   int d=k<10?k+3:7;
   int ma=k==10?4:k==11?8:6;
   int ag=k==12?2:k==13?4:3;
   String skills=k==14?"Catch":k==15?"No Hands":k==20?"Dodge":"-";
   putReceiver(side,end-d*sign,d==12?y+1:y,ma,ag,skills);
   if(k==16)player("r").setStatus(Player.Status.KNOCKED_DOWN);
   if(k==17)player("r").setStatus(Player.Status.STUNNED);
   if(k==18)player("r").setMoveStatus(Player.Move.DONE);
   if(k==19||k==20)put("e",1-side,end-(d-1)*sign,y,3,"-");
   if(k==21||k==22)put("b",side,end-5*sign,y+2,3,k==21?"Catch":"-");
   if(k==22)put("c",side,end-3*sign,y-2,3,"Catch");
   init();board.setSelectedTeam(side==0?a:b);
   Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   if(k==23)board.setWeather(Arrays.stream(Lrb6Rules.Weather.values()).filter(v->v.name().replace("_","").contains("RAIN")).findFirst().orElseThrow());
   return;
  }
  int sign=side==0?1:-1,end=side==0?25:0,x=end-(layout>=7?12:8)*sign,y=7;
  put("a",side,x,y,3,layout==10?"-":"Pass");
  int distance=layout==3?0:layout==7?7:layout==8?10:layout==9?8:layout==10?1:3;
  if(layout!=0)put("r",side,end-distance*sign,y+(layout==4?1:0),3,layout==5||layout==9?"Catch":"-");
  if(layout==2)put("e",1-side,end-2*sign,y,3,"-");
  if(layout==4)player("r").setMoveStatus(Player.Move.DONE);
  if(layout==6)put("b",side,end-4*sign,y-2,3,"Catch");
  if(layout==9)put("e",1-side,end-7*sign,y,3,"-");
  if(layout==11)put("e",1-side,end-2*sign,y+1,3,"-");
  init();board.setSelectedTeam(side==0?a:b);
  Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
  if(layout==11)board.setWeather(Arrays.stream(Lrb6Rules.Weather.values()).filter(v->v.name().replace("_","").contains("RAIN")).findFirst().orElseThrow());
 }
 static boolean supported(Method method){
  int contexts=0;
  for(Class<?> type:method.getParameterTypes()){
   if(type==ActionAndException.class)contexts++;
   else if(type!=Player.class&&type!=boolean.class&&type!=double.class&&type!=float.class)return false;
  }
  return contexts==1&&method.getParameterCount()<=4;
 }
 static void probe(Method method,int side,int layout,double threshold,boolean flag,String target)throws Exception{
  fixture(side,layout);
  var ai=new DrefsanteAI(side==0?a:b);ai.setPresenter(presenter);
  var context=new ActionAndException();
  if(layout==36)context.addException(player("r"),"study reservation");
  if(layout==37)context.addExceptionButNotForReceive(player("r"),"study reservation");
  if(layout==38)context.addExceptionButNotForBlock(player("r"),"study reservation");
  List<Object> args=new ArrayList<>();
  for(Class<?> type:method.getParameterTypes()){
   if(type==ActionAndException.class)args.add(context);
   else if(type==Player.class)args.add(players.get(target));
   else if(type==double.class)args.add(threshold);
   else if(type==float.class)args.add((float)threshold);
   else if(type==boolean.class)args.add(flag);
  }
  String key=side+"|"+layout+"|"+threshold+"|"+flag+"|"+target;
  try{
   Object value=method.invoke(ai,args.toArray());
   var selected=value instanceof ActionAndException result?result:context;
   var action=selected.getAction();
   String path=action==null||action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(","));
   if(path.isEmpty())path="-";
   System.out.println("D06_OBS|"+key+"|"+actor(action)+"|"+path+"|"+ids(selected.getExceptions())+"|"+ids(selected.getExceptionsExceptBlock())+"|"+ids(selected.getExceptionsExceptReceive()));
  }catch(InvocationTargetException e){
   Throwable cause=e.getCause();
   System.out.println("D06_PROBE_UNSUPPORTED|"+key+"|"+cause.getClass().getSimpleName()+"|"+String.valueOf(cause.getMessage()));
  }
 }
 static Object getUtility(Class<?> type)throws Exception{
  for(Object owner:List.of(presenter,presenter.getUtilities())){
   for(Method method:owner.getClass().getMethods()){
    if(method.getParameterCount()==0&&type.isAssignableFrom(method.getReturnType())&&method.getName().startsWith("get"))
     return method.invoke(owner);
   }
  }
  return null;
 }
 static String observableValue(Object value){
  if(value==null)return "null";
  if(value instanceof Number||value instanceof Boolean||value instanceof String||value instanceof Enum<?>)return String.valueOf(value);
  if(value instanceof Player p)return id(p);
  return value.getClass().getSimpleName();
 }
 static String resultSummary(Object value)throws Exception{
  if(value==null)return "null";
  List<String> data=new ArrayList<>();
  for(Method getter:value.getClass().getMethods()){
   if(getter.getParameterCount()!=0||getter.getDeclaringClass()==Object.class||!getter.getName().startsWith("get"))continue;
   Class<?> t=getter.getReturnType();
   if(t.isPrimitive()||Number.class.isAssignableFrom(t)||Player.class.isAssignableFrom(t)){
    try{data.add(getter.getName()+"="+observableValue(getter.invoke(value)));}
    catch(InvocationTargetException ignored){data.add(getter.getName()+"=unavailable");}
   }
  }
  Collections.sort(data);
  return value.getClass().getSimpleName()+":"+String.join(",",data);
 }
 static void catchProbe(Class<?> type,int side,int layout)throws Exception{
  for(String name:List.of("getProbabilityToCatchBall","getBestProbabilityToPass","getBestProbabilityToHandoff","getBestProbabilityToPassThenHandoff","getBestProbabilityToHandoffThenPass")){
   Method method=type.getDeclaredMethod(name,Player.class);
   method.setAccessible(true);
   for(String target:List.of("a","r")){
    // Isolate every observation so one method's lazy cache cannot influence
    // the next method or target; this is a fresh board, not a reused result.
    fixture(side,layout);
    if(!players.containsKey(target))continue;
    Object utility=getUtility(type);
    if(utility==null)throw new IllegalStateException("D06 CatchUtilities getter unavailable");
    try{
     Object value=method.invoke(utility,player(target));
     System.out.println("D06_CATCH|"+side+"|"+layout+"|"+name+"|"+target+"|"+resultSummary(value));
    }catch(InvocationTargetException e){
     System.out.println("D06_CATCH_UNSUPPORTED|"+side+"|"+layout+"|"+name+"|"+target+"|"+e.getCause().getClass().getSimpleName());
    }
   }
  }
 }
 static void relayLegProbe(Class<?> type,int side,int layout,String owner,String target)throws Exception{
  for(String name:List.of("getBestProbabilityToPass","getBestProbabilityToHandoff")){
   fixture(side,layout);
   Player carrier=player(owner);
   board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
   Method method=type.getDeclaredMethod(name,Player.class);method.setAccessible(true);
   Object utility=getUtility(type);
   try{
    Object value=method.invoke(utility,player(target));
    System.out.println("D06_LEG|"+side+"|"+layout+"|"+owner+"|"+target+"|"+name+"|"+resultSummary(value));
   }catch(InvocationTargetException e){
    System.out.println("D06_LEG_UNSUPPORTED|"+side+"|"+layout+"|"+owner+"|"+target+"|"+name+"|"+e.getCause().getClass().getSimpleName());
   }
  }
 }
 static void selfHandoffProbe(Class<?> type,int side,int layout)throws Exception{
  fixture(side,layout);
  Player carrier=player("r");
  board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
  Method method=type.getDeclaredMethod("getBestProbabilityToHandoff",Player.class);method.setAccessible(true);
  Object value=method.invoke(getUtility(type),carrier);
  System.out.println("D06_SELF_HANDOFF|"+side+"|"+layout+"|"+resultSummary(value));
 }
 static void specialProbe(Class<?> type,int side,int layout)throws Exception{
  for(String name:List.of("getProbabilityToCatchBall","getBestProbabilityToPass","getBestProbabilityToHandoff","getBestProbabilityToPassThenHandoff","getBestProbabilityToHandoffThenPass")){
   try{
    fixture(side,layout);
    Method method=type.getDeclaredMethod(name,Player.class);method.setAccessible(true);
    Object utility=getUtility(type);
    Object value=method.invoke(utility,player("r"));
    System.out.println("D06_SPECIAL|"+side+"|"+layout+"|"+name+"|"+resultSummary(value));
   }catch(Exception e){
    Throwable cause=e instanceof InvocationTargetException?e.getCause():e;
    System.out.println("D06_SPECIAL_UNSUPPORTED|"+side+"|"+layout+"|"+name+"|"+cause.getClass().getSimpleName()+"|"+cause.getMessage());
   }
  }
 }
 public static void main(String[] args)throws Exception{
  if(args.length!=1)throw new IllegalArgumentException("CatchUtilities class name required");
  Class<?> utilityType=Class.forName(args[0]);
  describe(utilityType);
  for(int side=0;side<2;side++)for(int layout:List.of(1,2,3,4,5,6,7,9,10,11,12,15,18,21,24,25,26,27,28,29,30,31,32,33,34,35))catchProbe(utilityType,side,layout);
  for(int side=0;side<2;side++)for(int layout=69;layout<101;layout++)catchProbe(utilityType,side,layout);
  for(int side=0;side<2;side++){
   for(int layout=101;layout<129;layout++)relayLegProbe(utilityType,side,layout,"a","r");
   for(int layout:List.of(89,97,98,99)){
    relayLegProbe(utilityType,side,layout,"b","r");
    relayLegProbe(utilityType,side,layout,"a","b");
    if(layout>=98)relayLegProbe(utilityType,side,layout,"c","r");
   }
  }
  for(int side=0;side<2;side++)for(int layout=129;layout<163;layout++)specialProbe(utilityType,side,layout);
  for(int side=0;side<2;side++)for(int layout:List.of(1,9,31,32,143,144,157,158))selfHandoffProbe(utilityType,side,layout);
  List<Method> methods=Arrays.stream(DrefsanteAI.class.getDeclaredMethods())
   .filter(m->m.getName().equals("moveReceiverInSafeTouchDownArea")).toList();
  if(methods.isEmpty())throw new IllegalStateException("receiver study entry point unavailable");
  for(Method method:methods){
   System.out.println("D06_ENTRY|"+signature(method));
   // Explore parameter values without asserting a semantic meaning for unknown flags.
   if(!supported(method)){System.out.println("D06_BINDING_REQUIRED|"+signature(method));continue;}
   method.setAccessible(true);
   boolean hasThreshold=Arrays.stream(method.getParameterTypes()).anyMatch(t->t==double.class||t==float.class);
   boolean hasFlag=Arrays.asList(method.getParameterTypes()).contains(boolean.class);
   boolean hasPlayer=Arrays.asList(method.getParameterTypes()).contains(Player.class);
   for(int side=0;side<2;side++)for(int layout=0;layout<69;layout++)
    for(double threshold:hasThreshold?(layout>=39?new double[]{.95}:layout>=12?new double[]{.6,.95,1.0}:new double[]{.6,.95}):new double[]{.95})
     for(boolean flag:hasFlag?new boolean[]{false,true}:new boolean[]{false})
      for(String target:hasPlayer?new String[]{"a","r","-"}:new String[]{"-"})
       probe(method,side,layout,threshold,flag,target);
  }
 }
}
