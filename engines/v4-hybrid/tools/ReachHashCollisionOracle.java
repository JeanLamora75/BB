import be.drefsante.bloodbowl.model.utilities.*;
public class ReachHashCollisionOracle {
 public static void main(String[] args){
  var paths=new PathsToGoToASquare();
  int warmup=args.length==0?0:Integer.parseInt(args[0]);
  for(int k=0;k<warmup;k++)System.identityHashCode(new Object());
  for(int i=1;i<=12;i++){
   var p=new Parcours(new Parcours(i),100-i,0.8);
   p.setAcceptable(true);paths.addParcours(p);
  }
  for(var p:paths)System.out.print(p.getFirstSquare()+",");
  System.out.println(" shortest="+paths.getShortestPath().getFirstSquare()+" exact="+paths.getPathOfSize(2).getFirstSquare());
 }
}
