import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.Lrb6Rules.Weather;
public class ReachBoardCollisionOracle {
 public static void main(String[] args) throws Exception {
 var race=StartingRoster.RosterTeam.HUMAN;
 var p=new Player("Human","Lineman","Oracle",1,5,3,3,8,"G","ASP",race);
 var e=new Player("Human","Lineman","Enemy",2,2,3,3,8,"G","ASP",race);
 var f=new Player("Human","Lineman","Enemy2",3,2,3,3,8,"G","ASP",race);
 var a=new Team("A",race,new ArrayList<>(List.of(p)),0,0,0,0,0,false,false,0,new ArrayList<>());
 var b=new Team("B",race,new ArrayList<>(List.of(e,f)),0,0,0,0,0,false,false,0,new ArrayList<>());
 p.setTeam(a);e.setTeam(b);f.setTeam(b);a.setHome(true);b.setHome(false);
 var board=new FullBoardModel();board.setLeftTeam(a);board.setRightTeam(b);board.setSelectedTeam(a);board.setMode(FullBoardModel.Mode.PLAY);board.setWeather(Weather.GOOD);board.removeBallFromPitch();
 var u=new Utilities(board);board.addPawn(p,u.getSquareId(5,7));board.addPawn(e,u.getSquareId(6,7));board.addPawn(f,u.getSquareId(5,8));
 if(java.util.Arrays.asList(args).contains("Leap")){p.addSkill(Skills.Skill.Leap);p.resetSkillNotUsed();}
 // Run with -Djava.awt.headless=true --add-opens java.base/java.util=ALL-UNNAMED
 var mapField=HashSet.class.getDeclaredField("map");mapField.setAccessible(true);
 var tableField=HashMap.class.getDeclaredField("table");tableField.setAccessible(true);
 boolean details=java.util.Arrays.asList(args).contains("details");
 int trees=0,sets=0;
 var moves=u.getPossibleMoves(p);int max=0,collisions=0,large=0;
 for(var m:moves){var paths=u.getPathsToGoToSquare(p,m.caseId);var table=(Object[])tableField.get(mapField.get(paths.getParcours()));sets++;if(table!=null)for(var bucket:table)if(bucket!=null && bucket.getClass().getName().endsWith("$TreeNode"))trees++;var counts=new HashMap<Integer,Integer>();for(var path:paths)counts.merge(path.hashCode(),1,Integer::sum);for(int n:counts.values()){max=Math.max(max,n);if(n>1)collisions++;if(n>=9)large++;}}
 if(details)for(var m:moves){
  System.out.println("B,"+m.caseId+","+m.getParcoursSize()+","+m.probability);
  var paths=u.getPathsToGoToSquare(p,m.caseId);
  for(var path:paths)if(path.isAcceptable())System.out.println("P,"+m.caseId+","+path.sizeWithLeap()+","+path.getProbability()+","+path.containsLeap()+","+path.hashCode()+","+path.getLeapDestination()+","+path.getSquaresSequence());
 }
 System.out.println("destinations="+moves.size()+" collisionGroups="+collisions+" maxSameHash="+max+" groupsAtLeast9="+large+" sets="+sets+" treeBins="+trees);
 }
}
