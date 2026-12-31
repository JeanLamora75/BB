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
 }
}
