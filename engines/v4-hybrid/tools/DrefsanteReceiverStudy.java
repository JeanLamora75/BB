import java.lang.reflect.*;
import java.util.*;
import java.util.stream.Collectors;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;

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
 static void fixture(int side,int layout){
  reset();
  int sign=side==0?1:-1,end=side==0?25:0,x=end-8*sign,y=7;
  put("a",side,x,y,3,"Pass");
  if(layout!=0)put("r",side,layout==3?end:end-3*sign,y+(layout==4?1:0),3,layout==5?"Catch":"-");
  if(layout==2)put("e",1-side,end-2*sign,y,3,"-");
  if(layout==4)player("r").setMoveStatus(Player.Move.DONE);
  if(layout==6)put("b",side,end-4*sign,y-2,3,"Catch");
  init();board.setSelectedTeam(side==0?a:b);
  Player carrier=player("a");board.setBallLocation(carrier.getSquareId());board.setPlayerWithBall(carrier);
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
 public static void main(String[] args)throws Exception{
  if(args.length!=1)throw new IllegalArgumentException("CatchUtilities class name required");
  describe(Class.forName(args[0]));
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
   for(int side=0;side<2;side++)for(int layout=0;layout<7;layout++)
    for(double threshold:hasThreshold?new double[]{.6,.95}:new double[]{.95})
     for(boolean flag:hasFlag?new boolean[]{false,true}:new boolean[]{false})
      for(String target:hasPlayer?new String[]{"a","r","-"}:new String[]{"-"})
       probe(method,side,layout,threshold,flag,target);
  }
 }
}
