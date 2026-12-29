// javac -cp bloodbowl-0.8.jar ReachOracle.java
// java -cp bloodbowl-0.8.jar:. ReachOracle
import be.drefsante.bloodbowl.model.utilities.*;
public class ReachOracle {
 static Parcours path(int size,double prob,boolean leap,int base){
  Parcours p=new Parcours();
  for(int i=0;i<size-(leap?1:0);i++) p=new Parcours(p,base+i,prob);
  if(leap)p.setDestinationOfLeap(base+1);
  p.setProb(prob);p.setAcceptable(true);p.setBest(true);
  if(p.sizeWithLeap()!=size)throw new IllegalStateException("size "+p.sizeWithLeap());
  return p;
 }
 public static void main(String[] args){
  for(int n:new int[]{2,3,4})for(double prob:new double[]{.79995,.7998,.8,.9})for(boolean leap:new boolean[]{false,true}){
   PathsToGoToASquare paths=new PathsToGoToASquare();
   paths.addParcours(path(3,.8,true,10));
   boolean accepted=paths.isPotentiallyBestParcoursOfThisSize(path(n,prob,leap,20));
   Parcours old=paths.iterator().next();
   System.out.printf(java.util.Locale.ROOT,"%d,%.5f,%b,%b,%b,%b%n",n,prob,leap,accepted,old.isAcceptable(),old.isBest());
  }
 }
}
