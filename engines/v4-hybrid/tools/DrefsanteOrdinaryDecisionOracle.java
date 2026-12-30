import java.util.*;
import java.util.stream.Collectors;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;

/** Compare the real native ordinary branch with stationary candidate lists. */
public class DrefsanteOrdinaryDecisionOracle extends DrefsanteTacticalOracle {
 static void scenario(int n,int aST,int bST,double threshold)throws Exception{
  reset();put("a",0,10,7,aST,"Block");put("b",1,11,7,bST,"-");
  put("c",0,17,7,3,n%4==0?"Block":"-");put("d",1,18,7,3,"-");
  if(n%4==1||n%4==2)put("e",0,7,6,3,"Guard");
  if(n%4==3)put("f",0,15,7,3,"-");
  init();
  var ai=new DrefsanteAI(a);ai.setPresenter(presenter);
  var e=new ActionAndException();var u=presenter.getUtilities();
  List<ProbabilityToBlock> candidates=new ArrayList<>();
  for(String striker:new String[]{"a","c"}){
   Player attacker=player(striker),defender=player(striker.equals("a")?"b":"d");
   var probs=u.getProbabilitiesTool().getProbabilityToBlock(attacker,defender,attacker.getSquareId(),false,true,false,false);
   candidates.add(new ProbabilityToBlock(attacker,defender,probs,false,false,false));
  }
  Method m=DrefsanteAI.class.getDeclaredMethod("getBestBlockOrBlitzAction",ActionAndException.class,double.class,double.class,ProbabilityToBlock.class,List.class,List.class,List.class,List.class);
  m.setAccessible(true);
  var result=(ActionAndException)m.invoke(ai,e,threshold,threshold,null,candidates,new ArrayList<>(),new ArrayList<>(),new ArrayList<>());
  var action=result.getAction();
  System.out.println("ORACLE|D|"+n+"|"+aST+"|"+bST+"|"+threshold+"|"+(action==null?"-|-|-":action.getType()+"|"+action.getPlayer().getName()+"|"+(action.getPath()==null?"-":action.getPath().stream().map(Object::toString).collect(Collectors.joining(",")))));
 }
 public static void main(String[] args)throws Exception{int n=0;for(int a:new int[]{2,3,5})for(int b:new int[]{3,4})for(double t:new double[]{.80,.95})for(int k=0;k<4;k++)scenario(n++,a,b,t);}
}
