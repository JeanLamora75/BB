import java.util.*;
import java.util.stream.Collectors;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

/** Direct native comparison of the matching stage, including Guard-only squares. */
public class DrefsanteAssistOracle extends DrefsanteTacticalOracle {
 @SuppressWarnings("unchecked") static void run(int scenario)throws Exception{
  reset();put("a",0,10,7,3,"Block");put("b",1,11,7,3,"-");
  put("c",0,7,6,3,"Guard");put("d",0,8,7,3,"-");put("e",0,8,9,4,"Block");put("f",0,7,8,3,"Dodge");
  put("g",1,14,9,3,"-");
  if(scenario%3==1)player("d").setStatus(Player.Status.KNOCKED_DOWN);
  if(scenario%3==2)player("c").setMoveStatus(Player.Move.DONE);
  init();var u=presenter.getUtilities();
  Map<Integer,Integer> squares=new LinkedHashMap<>(),guard=new LinkedHashMap<>();
  squares.put(6*26+10,1);squares.put(8*26+10,scenario%2==0?2:1);squares.put(8*26+11,1);
  if(scenario%2==0)guard.put(8*26+11,1);
  List<Player> free=new ArrayList<>(List.of(player("c"),player("d"),player("e"),player("f")));
  if(scenario%3==2)free.remove(player("c"));
  Player best=scenario>=3?player("e"):null;
  Method m=UtilitiesAI.class.getDeclaredMethod("matchAssisterAndSquare",Map.class,Map.class,Player.class,Utilities.class,List.class,Player.class);m.setAccessible(true);
  for(var entry:squares.entrySet()){
   System.out.println("ORACLE|Q|"+scenario+"|"+entry.getKey()+"|"+entry.getValue()+"|"+(guard.containsKey(entry.getKey())?1:0));
   for(Player p:free)System.out.println("ORACLE|P|"+scenario+"|"+entry.getKey()+"|"+p.getName()+"|"+u.getPathsToGoToSquare(p,entry.getKey()).getBestParcoursProbability());
  }
  List<Object> out=(List<Object>)m.invoke(null,squares,guard,player("a"),u,free,best);
  for(Object o:out){
   Class<?> c=o.getClass();
   Field square=null,person=null,gain=null;
   for(Field f:c.getDeclaredFields()){if(f.getType()==int.class){if(f.getName().equals("nGain"))gain=f;else square=f;}else if(f.getType()==Player.class)person=f;}
   square.setAccessible(true);person.setAccessible(true);gain.setAccessible(true);
   System.out.println("ORACLE|A|"+scenario+"|"+square.getInt(o)+"|"+id((Player)person.get(o))+"|"+gain.getInt(o));
  }
  System.out.println("ORACLE|N|"+scenario+"|"+out.size());
 }
 public static void main(String[] args)throws Exception{for(int i=0;i<6;i++)run(i);}
}
