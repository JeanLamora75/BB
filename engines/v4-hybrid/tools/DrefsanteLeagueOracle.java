import java.lang.reflect.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.presenter.*;
public class DrefsanteLeagueOracle extends DrefsanteTacticalOracle {
 public static void main(String[] args)throws Exception{
  Method mod=Lrb6Rules.class.getDeclaredMethod("getInjuryResultWithModifier",int.class,int.class,boolean.class,boolean.class,Player.class,Player.class,FullBoardPresenter.class);mod.setAccessible(true);
  for(int d=1;d<=6;d++)for(int u=1;u<=8;u++)for(int count=1;count<=4;count++){
   reset();put("a",0,10,7,3,"-");init();Player p=player("a");int code=d*10+u;
   for(int i=0;i<count;i++)p.addInjury(code);
   System.out.println("LEAGUE|"+code+"|"+count+"|"+p.getMove()+"|"+p.getStrength()+"|"+p.getAgility()+"|"+p.getArmour()+"|"+p.getNumberNigglingInjuries());
  }
  for(int d=1;d<=6;d++)for(int u=1;u<=8;u++){
   reset();put("a",0,10,7,3,"-");init();Player p=player("a");int code=d*10+u;p.addInjury(code);p.resetBeforeMatch();p.resetBeforeMatch();
   System.out.println("NEXT|"+code+"|"+p.getMove()+"|"+p.getStrength()+"|"+p.getAgility()+"|"+p.getArmour()+"|"+p.getNumberNigglingInjuries());
  }
  for(int n=0;n<=4;n++)for(int a=1;a<=6;a++)for(int b=1;b<=6;b++){
   reset();put("a",0,10,7,3,"-");put("e",1,11,7,3,"-");init();
   for(int i=0;i<n;i++)player("e").addInjury(51);
   for(boolean crowd:new boolean[]{false,true}){
    int result=(int)mod.invoke(null,a,b,crowd,false,player("a"),player("e"),presenter);
    System.out.println("MOD|"+n+"|"+a+"|"+b+"|"+result+"|"+(crowd?1:0));
   }
  }
 }
}
