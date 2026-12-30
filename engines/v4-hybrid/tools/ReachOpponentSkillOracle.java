import java.util.*;
import be.drefsante.bloodbowl.model.*;
import be.drefsante.bloodbowl.model.utilities.*;
import be.drefsante.bloodbowl.presenter.Lrb6Rules.Weather;
public class ReachOpponentSkillOracle {
 public static void main(String[] args){
 var race=StartingRoster.RosterTeam.HUMAN;
 var p=new Player("Human","Lineman","Oracle",1,2,3,3,8,"G","ASP",race);
 var e=new Player("Human","Lineman","Enemy",2,2,3,3,8,"G","ASP",race);
 var a=new Team("A",race,new ArrayList<>(List.of(p)),0,0,0,0,0,false,false,0,new ArrayList<>());
 var b=new Team("B",race,new ArrayList<>(List.of(e)),0,0,0,0,0,false,false,0,new ArrayList<>());
 p.addSkill(Skills.Skill.Dodge);p.resetSkillNotUsed();e.addSkill(Skills.Skill.valueOf(args[0]));e.resetSkillNotUsed();
 p.setTeam(a);e.setTeam(b);a.setHome(true);b.setHome(false);
 var board=new FullBoardModel();board.setLeftTeam(a);board.setRightTeam(b);board.setSelectedTeam(a);board.setMode(FullBoardModel.Mode.PLAY);board.setWeather(Weather.GOOD);board.removeBallFromPitch();
 var u=new Utilities(board);board.addPawn(p,u.getSquareId(5,7));
 board.addPawn(e,u.getSquareId(6,7));var moves=u.getPossibleMoves(p);System.out.println("count="+moves.size()+" MA="+p.getMove());
 for(var m:moves)System.out.println(m.caseId+","+m.getParcoursSize()+","+m.probability);
 }
}
