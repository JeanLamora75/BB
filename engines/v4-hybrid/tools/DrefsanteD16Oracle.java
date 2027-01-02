import java.util.*;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.FFAIProxy;

public class DrefsanteD16Oracle extends DrefsanteActionOracle {
 static String paths(Utilities u,Player p){
  var j=new StringJoiner(",");
  for(var c:u.getPossibleMoves(p))j.add(c.caseId+":"+c.getParcoursSize()+":"+c.getParcoursProbability());
  return j.toString();
 }
 static String flags(){return player("a").isCheminsMisAJour+"|"+player("c").isCheminsMisAJour+"|"+player("b").isCheminsMisAJour;}
 static Field field(Class<?> cls,String name)throws Exception{var f=cls.getDeclaredField(name);f.setAccessible(true);return f;}
 static int buffer(Utilities u,String name)throws Exception{return ((Map<?,?>)field(Utilities.class,name).get(u)).size();}
 static String buffers(Utilities u)throws Exception{return buffer(u,"oppositeNeighbourPlayersBufferForSelectedTeam")+"|"+buffer(u,"oppositeNeighbourPlayersBufferForUnSelectedTeam");}
 static String neighbors(Utilities u,Player p,int q){return u.getOppositeNeighbourPlayersBuffer(p,q).stream().map(DrefsanteActionOracle::id).collect(java.util.stream.Collectors.joining(","));}
 static void neighborMatrix(Utilities u,String tag){
  for(int side=0;side<2;side++)for(int q=0;q<390;q++)
   System.out.println("NEIGHALL|"+tag+"|"+side+"|"+q+"|"+neighbors(u,player(side==0?"a":"b"),q));
 }
 static void warm(Utilities u)throws Exception{
  for(String id:new String[]{"a","c","b"})u.getPathsToGoToSquare(player(id),player(id).getSquareId());
  neighbors(u,player("a"),player("a").getSquareId());
  neighbors(u,player("b"),player("b").getSquareId());
 }
 static void update(Player p,boolean prone,boolean used)throws Exception{
  var proxy=new FFAIProxy(presenter);
  Class<?> cls=Arrays.stream(FFAIProxy.class.getDeclaredClasses()).filter(c->c.getSimpleName().equals("P")).findFirst().orElseThrow();
  Constructor<?> ctor=cls.getDeclaredConstructors()[0];ctor.setAccessible(true);
  Object[] args=new Object[ctor.getParameterCount()];
  for(int i=0;i<args.length;i++){Class<?> k=ctor.getParameterTypes()[i];args[i]=k==boolean.class?false:k==int.class?0:k==FFAIProxy.class?proxy:null;}
  Object data=ctor.newInstance(args);
  field(cls,"isActivePlayer").setBoolean(data,false);
  field(cls,"isUsed").setBoolean(data,used);
  field(cls,"isProne").setBoolean(data,prone);
  field(cls,"remainingMoveWithoutGFI").setInt(data,p.getMove());
  field(cls,"remainingMoveWithGFI").setInt(data,p.getNbrGoingForIt());
  field(cls,"skills").set(data,new ArrayList<Skills.Skill>());
  var m=FFAIProxy.class.getDeclaredMethod("updatePlayer",Player.class,cls,boolean.class,boolean.class);m.setAccessible(true);m.invoke(proxy,p,data,false,false);
 }
 static void emit(Utilities u,String tag,int from,int to)throws Exception{
  var j=new StringJoiner(",");
  for(boolean ball:new boolean[]{false,true})for(boolean diagonal:new boolean[]{false,true})j.add(""+u.getMinMovementToGoToCase(ball,from,to,diagonal));
  System.out.println("GEOM|"+tag+"|"+j);
  for(String id:new String[]{"a","c","b"})System.out.println("MOVES|"+tag+"|"+id+"|"+paths(u,player(id)));
 }
 static void scenario(int x,int y,int ma)throws Exception{
  reset();int dx=x<13?1:-1,dy=y<7?1:-1;
  add(new String[]{"P","a","0",""+x,""+y,""+ma,"3","standing","NOT_DONE","-","0"});
  add(new String[]{"P","c","0",""+(x+3*dx),""+y,""+ma,"3","standing","NOT_DONE","-","0"});
  add(new String[]{"P","b","1",""+(x+dx),""+(y+dy),""+ma,"3","standing","NOT_DONE","-","0"});
  init();var u=presenter.getUtilities();int from=y*26+x,to=(y+2*dy)*26+x+2*dx;
  int oldB=player("b").getSquareId();
  System.out.println("BOARD|"+x+"|"+y+"|"+ma);
  warm(u);emit(u,"initial",from,to);neighborMatrix(u,"initial");
  System.out.println("SCOPE|warm|"+flags()+"|"+buffers(u));
  u.cleanCached();
  System.out.println("SCOPE|geometry|"+flags()+"|"+buffers(u));
  emit(u,"geometry",from,to);
  update(player("a"),true,false);
  System.out.println("SCOPE|player|"+flags()+"|"+buffers(u));
  System.out.println("STALEPATH|initial|b|"+paths(u,player("b")));
  // The proxy only dirties a. Recompute the dependent opponents before comparing the new state.
  update(player("b"),false,false);update(player("c"),false,false);
  emit(u,"prone",from,to);neighborMatrix(u,"prone");
  update(player("a"),false,false);
  System.out.println("STALEPATH|prone|b|"+paths(u,player("b")));
  update(player("b"),false,false);update(player("c"),false,false);
  emit(u,"standing",from,to);
  update(player("a"),false,true);
  System.out.println("SCOPE|used|"+flags()+"|"+buffers(u));
  emit(u,"used",from,to);
  update(player("a"),false,false);emit(u,"usedRestored",from,to);
  warm(u);
  presenter.movePawn(player("b"),(y+dy)*26+x+3*dx);
  System.out.println("SCOPE|move|"+flags()+"|"+buffers(u));
  System.out.println("STALE|"+u.getMinMovementToGoToCase(false,from,to,true)+"|"+neighbors(u,player("a"),from));
  u.clearBuffersBecauseOnePlayerHasMoved();
  System.out.println("SCOPE|neighbors|"+flags()+"|"+buffers(u));
  System.out.println("NEIGH|moved|"+neighbors(u,player("a"),from)+"|"+neighbors(u,player("b"),oldB));
  u.cleanCached();update(player("b"),false,false);
  emit(u,"moved",from,to);neighborMatrix(u,"moved");
  // Recalculate all three paths from scratch, with a different Utilities object.
  for(String id:new String[]{"a","c","b"})player(id).isCheminsMisAJour=false;
  var fresh=new Utilities(board);emit(fresh,"fresh",from,to);
  board.setBallLocation((y+dy)*26+x+dx);
  u.cleanCached();u.clearBuffersBecauseOnePlayerHasMoved();
  for(String id:new String[]{"a","c","b"})update(player(id),false,false);
  emit(u,"ball",from,to);
  for(String id:new String[]{"a","c","b"})player(id).isCheminsMisAJour=false;
  emit(new Utilities(board),"ballFresh",from,to);
  System.out.println("END");
 }
 public static void main(String[] args)throws Exception{
  for(int[] p:new int[][]{{7,5},{0,0},{25,14}})for(int ma:new int[]{2,4,6})scenario(p[0],p[1],ma);
 }
}
