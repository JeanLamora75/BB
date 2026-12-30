import java.util.*;
// Native Java oracle. IDs identify unique non-Comparable objects; ranks
// are observed identity hashes, not guessed from insertion or path scores.
public class HashSetOrderOracle {
 static final class Key {
  final int id,hash;
  Key(int id,int hash){this.id=id;this.hash=hash;}
  public int hashCode(){return hash;}
 }
 static int raw(int spread){return spread^(spread>>>16);}
 static void emit(String label,int[] spread){
  var set=new HashSet<Key>();var hashes=new ArrayList<Integer>();var ranks=new ArrayList<Integer>();
  var orders=new ArrayList<List<Integer>>();
  for(int i=0;i<spread.length;i++){
   var k=new Key(i,raw(spread[i]));hashes.add(k.hash);ranks.add(System.identityHashCode(k));
   set.add(k);orders.add(set.stream().map(x->x.id).toList());
  }
  System.out.println("{\"label\":\""+label+"\",\"hashes\":"+hashes+",\"ranks\":"+ranks+",\"orders\":"+orders+"}");
 }
 static int[] split(int low,int high){
  var values=new ArrayList<Integer>();
  for(int i=0;i<Math.max(low,high);i++){
   if(i<low)values.add(128*i);
   if(i<high)values.add(128*i+64);
  }
  for(int i=1;i<=38;i++)values.add(i);
  for(int i=0;i<6;i++)values.add(128*(i+30)+(i%2)*64);
  return values.stream().mapToInt(i->i).toArray();
 }
 public static void main(String[] args){
  emit("distinct-collisions",java.util.stream.IntStream.range(0,20).map(i->i*64).toArray());
  emit("equal-hash",new int[24]);
  emit("both-trees",split(8,8));
  emit("one-list",split(5,12));
  emit("one-side",split(14,0));
  emit("high-side",split(0,14));
  emit("signed",java.util.stream.IntStream.range(0,30).map(i->(i%2==0?Integer.MIN_VALUE:0)+(i/2)*64).toArray());
  var random=new Random(987654321L);
  for(int i=0;i<12;i++){
   int[] hashes=new int[120];
   for(int j=0;j<hashes.length;j++)hashes[j]=random.nextInt(4)==0?random.nextInt():random.nextInt(20)*64;
   emit("mixed-"+i,hashes);
  }
 }
}
