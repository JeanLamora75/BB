import java.util.*;
import java.util.stream.Collectors;
import java.nio.file.*;
import java.lang.reflect.*;
import be.drefsante.bloodbowl.ai.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.*;

public class DrefsanteActionOracle {
 static final Map<String,Player> players=new LinkedHashMap<>();
 static final Map<String,ActionAndException> contexts=new LinkedHashMap<>();
 static final List<Player> left=new ArrayList<>(),right=new ArrayList<>();
 static final Map<Player,Integer> positions=new IdentityHashMap<>();
 static final StartingRoster.RosterTeam RACE=StartingRoster.RosterTeam.HUMAN;
 static FullBoardModel board; static FullBoardPresenter presenter;static Team a,b;
 static Player player(String id){return id.equals("~")?null:Objects.requireNonNull(players.get(id),id);}
 static String id(Player p){return p==null?"~":p.getName();}
 static String ids(Collection<Player> ps){return ps.stream().map(DrefsanteActionOracle::id).sorted().collect(Collectors.joining(","));}
 static List<Player> targets(String s){return s.equals("*")?null:s.equals("-")?new ArrayList<>():new ArrayList<>(Arrays.stream(s.split(",")).map(DrefsanteActionOracle::player).toList());}
 static Team team(String name,List<Player> roster){return new Team(name,RACE,new ArrayList<>(roster),0,0,0,0,0,false,false,0,new ArrayList<>());}
 static void reset(){
  players.clear();contexts.clear();left.clear();right.clear();positions.clear();
 }
 static void add(String[] f){
  Player p=new Player("Human","Lineman",f[1],players.size()+1,Integer.parseInt(f[5]),3,Integer.parseInt(f[6]),8,"G","ASP",RACE);
  if(!f[9].equals("-"))for(String sk:f[9].split(","))p.addSkill(Skills.Skill.valueOf(sk.replace(" ","").replace("and","And")));
  p.resetSkillNotUsed();
  p.setStatus(switch(f[7]){case "standing"->Player.Status.OK;case "prone"->Player.Status.KNOCKED_DOWN;case "stunned"->Player.Status.STUNNED;default->throw new IllegalArgumentException(f[7]);});
  p.setMoveStatus(Player.Move.valueOf(f[8]));p.isBoneHeadRollDone=f[10].equals("1");
  players.put(f[1],p);(f[2].equals("0")?left:right).add(p);
  int x=Integer.parseInt(f[3]),y=Integer.parseInt(f[4]);if(x>=0)positions.put(p,y*26+x);
 }
 static void init(){
  a=team("A",left);b=team("B",right);
  for(Player p:left)p.setTeam(a);for(Player p:right)p.setTeam(b);a.setHome(true);b.setHome(false);
  board=new FullBoardModel();board.setLeftTeam(a);board.setRightTeam(b);board.setSelectedTeam(a);board.setMode(FullBoardModel.Mode.PLAY);board.removeBallFromPitch();
  presenter=new FullBoardPresenter(board,false,0);
  for(var entry:positions.entrySet())board.addPawn(entry.getKey(),entry.getValue());
 }
 @SuppressWarnings("unchecked") static String reasons(ActionAndException x)throws Exception{
  Field field=ActionAndException.class.getDeclaredField("reasons");field.setAccessible(true);
  Map<Player,String> map=(Map<Player,String>)field.get(x);
  return map.entrySet().stream().map(e->id(e.getKey())+"="+e.getValue()).sorted().collect(Collectors.joining(","));
 }
 static void mutation(String[] f)throws Exception{
  String context=f[2],op=f[3],actor=f[4],why=f[5],ret="-";
  if(op.equals("reset"))contexts.put(context,new ActionAndException());
  else if(op.equals("fork"))contexts.put(context,new ActionAndException(null,contexts.get(actor).getExceptions()));
  else{
   var x=Objects.requireNonNull(contexts.get(context),context);
   switch(op){
    case "add"->ret=Boolean.toString(x.addException(player(actor),why));
    case "block"->x.addExceptionButNotForBlock(player(actor),why);
    case "receive"->x.addExceptionButNotForReceive(player(actor),why);
    case "merge"->x.addException(contexts.get(actor));
    case "release"->x.removeException(player(actor));
    case "rawRemove"->x.getExceptions().remove(player(actor));
    case "addAll"->x.addException(targets(actor),why);
    case "blockAll"->x.addExceptionButNotForBlock(targets(actor),why);
    case "clearBlockSnapshot"->x.getExceptionsExceptBlock().clear();
    case "clear"->x.clearException();
    case "inspect"->{}
    default->throw new IllegalArgumentException(op);
   }
  }
  var x=contexts.get(context);
  System.out.println("ORACLE|X|"+f[1]+"|"+ret+"|"+ids(x.getExceptions())+"|"+ids(x.getExceptionsExceptBlock())+"|"+ids(x.getExceptionsExceptReceive())+"|"+reasons(x));
 }
 static void blocks(String[] f){
  board.setMode(switch(f[2]){case "play"->FullBoardModel.Mode.PLAY;case "blitzStarting"->FullBoardModel.Mode.BLITZ_STARTING_PHASE;case "setup"->FullBoardModel.Mode.SETUP;default->FullBoardModel.Mode.QUICK_SNAP;});
  Team team=f[6].equals("0")?a:b;board.setSelectedTeam(team);
  List<Player> target=targets(f[4]);boolean stab=f[3].equals("1");
  List<Player> available=UtilitiesAI.getPlayersAvailableForBlock(presenter,team,target,stab);
  available.removeAll(contexts.get(f[5]).getExceptionsExceptBlock());
  List<String> opportunities=new ArrayList<>();
  for(Player p:available)for(Player q:presenter.getBlockUtilities().getCanBlockPlayers(p))
   if(target==null||target.contains(q))opportunities.add(id(p)+">"+id(q)+">"+p.isProne());
  System.out.println("ORACLE|B|"+f[1]+"|"+available.stream().map(DrefsanteActionOracle::id).collect(Collectors.joining(","))+"|"+String.join(",",opportunities));
 }
 @SuppressWarnings("unchecked") static void blitz(String[] f)throws Exception{
  Utilities u=presenter.getUtilities();
  Method m=Utilities.class.getDeclaredMethod("getPossibleParcoursToPlayer",Player.class,Player.class,Player.Move.class);
  m.setAccessible(true);
  Player actor=player(f[2]),target=player(f[3]);
  Set<CaseProbability> paths=(Set<CaseProbability>)m.invoke(u,actor,target,Player.Move.BLITZ);
  List<CaseProbability> ordered=new ArrayList<>(paths);
  ordered.sort(Comparator.comparingInt(c->c.caseId));
  for(CaseProbability c:ordered){
   String path=c.getPathWithDestination().stream().map(Object::toString).collect(Collectors.joining(":"));
   System.out.println("ORACLE|R|"+f[1]+"|"+c.caseId+"|"+c.getParcoursSize()+"|"+c.getParcoursProbability()+"|"+c.getLeapDestination()+"|"+path);
  }
  System.out.println("ORACLE|COUNT|"+f[1]+"|"+ordered.size());
 }
 public static void main(String[] args)throws Exception{
  for(String raw:Files.readAllLines(Path.of(args[0]))){String line=raw.trim();if(line.isEmpty()||line.startsWith("#"))continue;
   String[] f=line.split("\\|",-1);
   switch(f[0]){case "S"->reset();case "P"->add(f);case "I"->init();case "X"->mutation(f);case "B"->blocks(f);case "R"->blitz(f);default->throw new IllegalArgumentException(line);}
  }
 }
}
