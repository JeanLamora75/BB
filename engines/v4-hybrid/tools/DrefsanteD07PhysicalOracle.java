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
  compareEvents();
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
   seed(1,1);boolean fed=(boolean)feed.invoke(null,player("a"),presenter);
   System.out.println("D07_PHYSICAL_EVENT|feed|"+n+"|"+fed+"|"+(players.containsKey("b")?player("b").getStatus():"-")+"|"+(players.containsKey("b")?player("b").getMoveStatus():"-"));
  }
 }
}
