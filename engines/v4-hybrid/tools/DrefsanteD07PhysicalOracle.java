import java.lang.reflect.*;
import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;

/** Compare the actual native deterministic physical modifiers, not a second V4 formula. */
public class DrefsanteD07PhysicalOracle extends DrefsanteD07SpecialOracle {
 static int modifier(Object result)throws Exception{
  Field field=result.getClass().getDeclaredField("modifier");field.setAccessible(true);return field.getInt(result);
 }
 public static void main(String[] args)throws Exception{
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
}
