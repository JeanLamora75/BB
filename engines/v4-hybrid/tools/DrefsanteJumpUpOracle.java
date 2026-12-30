import java.util.Random;
import java.lang.reflect.*;
import be.drefsante.boarding_game.dice.Dice;
import be.drefsante.bloodbowl.model.Player;
import be.drefsante.bloodbowl.presenter.*;

public class DrefsanteJumpUpOracle {
 public static void main(String[] args) throws Exception {
  Field generator=Dice.class.getDeclaredField("generator"); generator.setAccessible(true);
  Method roll=Lrb6Rules.class.getDeclaredMethod("rollAgility",Player.class,FullBoardPresenter.class,Lrb6Rules.AgilityRollType.class,int.class,boolean.class,boolean.class);
  roll.setAccessible(true);
  for(int ag=1;ag<=6;ag++){
   DrefsanteActionOracle.reset();
   DrefsanteActionOracle.add(new String[]{"P","a","0","5","7","6",""+ag,"prone","BLOCK","JumpUp","0"});
   DrefsanteActionOracle.add(new String[]{"P","b","1","6","7","6","3","standing","NOT_DONE","-","0"});
   DrefsanteActionOracle.init();
   Player p=DrefsanteActionOracle.player("a");
   StringBuilder bits=new StringBuilder();
   for(int die=1;die<=6;die++){
    final int d=die;
    generator.set(null,new Random(){public double nextDouble(){return (d-.5)/6;}});
    GenericRollResult result=(GenericRollResult)roll.invoke(null,p,DrefsanteActionOracle.presenter,Lrb6Rules.AgilityRollType.JUMP_UP,p.getSquareId(),false,false);
    bits.append(result.isRollSuccessfull()?"1":"0");
   }
   System.out.println("ORACLE|"+ag+"|"+bits);
  }
 }
}
