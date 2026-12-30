import java.util.*;
import be.drefsante.bloodbowl.model.utilities.*;
public class ReachHashCollisionOracle {
 public static void main(String[] args){
  var paths=new PathsToGoToASquare();
  int warmup=args.length==0?0:Integer.parseInt(args[0]);
  for(int k=0;k<warmup;k++)System.identityHashCode(new Object());
  boolean capture=args.length>1&&args[1].equals("json");
  var ids=new HashMap<Integer,Integer>();
  var hashes=new ArrayList<Integer>();var ranks=new ArrayList<Integer>();var orders=new ArrayList<List<Integer>>();
  for(int i=1;i<=12;i++){
   var p=new Parcours(new Parcours(i),100-i,0.8);
   ids.put(p.getFirstSquare(),i-1);
   p.setAcceptable(true);paths.addParcours(p);
   if(!capture)continue;
   var order=new ArrayList<Integer>();
   for(var q:paths){
    int id=ids.get(q.getFirstSquare());order.add(id);
    if(id==i-1){hashes.add(q.hashCode());ranks.add(System.identityHashCode(q));}
   }
   orders.add(order);
  }
  if(capture){
   System.out.println("{\"label\":\"parcours-"+warmup+"\",\"hashes\":"+hashes+",\"ranks\":"+ranks+",\"orders\":"+orders+",\"shortest\":"+ids.get(paths.getShortestPath().getFirstSquare())+",\"exact\":"+ids.get(paths.getPathOfSize(2).getFirstSquare())+"}");return;
  }
  for(var p:paths)System.out.print(p.getFirstSquare()+",");
  System.out.println(" shortest="+paths.getShortestPath().getFirstSquare()+" exact="+paths.getPathOfSize(2).getFirstSquare());
 }
}
