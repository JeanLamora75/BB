const labels={standing:'Debout',prone:'À terre',stunned:'Sonné',reserve:'Réserve',ko:'KO',injured:'Blessé',ejected:'Expulsé',lineman:'Trois-quarts',thrower:'Lanceur',catcher:'Receveur',blitzer:'Blitzeur','black-orc':'Orque noir',wardancer:'Danseur de guerre',move:'Déplacement',block:'Blocage',blitz:'Blitz',pass:'Passe',handoff:'Transmission',foul:'Agression',pickup:'Ramassage',catch:'Réception',dodge:'Esquive',leap:'Saut',gfi:'Mouvement supplémentaire',finished:'Terminé',setup:'Placement',bonus:'Tour bonus',landing:'Retombée',normal:'Tour normal',rain:'Pluie',blizzard:'Blizzard',sun:'Soleil',nice:'Clément',heat:'Chaleur','match-start':'Début du match','match-end':'Fin du match','turn-start':'Début du tour','turn-end':'Fin du tour','half-start':'Changement de mi-temps','touchdown':'Touchdown','turnover':'Turnover','action-start':'Action déclarée','dice-roll':'Jet de dé','dice-reroll':'Relance','block-roll':'Dés de blocage','block-reroll':'Relance de blocage','pass-roll':'Jet de passe','pass-completed':'Passe complétée','interception-success':'Interception réussie','injury':'Blessure','knockdown':'Mise à terre','ejection':'Expulsion','kickoff-draw':'Engagement','move-committed':'Déplacement effectué','check-pending':'Jet en attente','ball-picked-up':'Ballon ramassé','ball-caught':'Ballon réceptionné','ball-landed':'Ballon au sol','ball-released':'Ballon libéré','drive-ready':'Placement terminé','score-committed':'Score enregistré','turn-clock-committed':'Horloge mise à jour','injury-resolved':'Blessure résolue','dice-rerolled':'Dé relancé','push-committed':'Repoussement effectué'};
export const label=v=>Object.hasOwn(labels,v)?labels[v]:String(v);
export const value=v=>v===null||v===undefined?'Non mesuré':typeof v==='object'?JSON.stringify(v):String(v);
const make=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
export function table(target,columns,rows){
 const wrapper=make('div');wrapper.className='table-wrap';const t=make('table'),head=make('thead'),tr=make('tr');
 for(const [name] of columns){const th=make('th',name);th.scope='col';tr.append(th);}head.append(tr);t.append(head);const body=make('tbody');
 for(const row of rows){const tr=make('tr');for(const [,key] of columns)tr.append(make('td',value(typeof key==='function'?key(row):row[key])));body.append(tr);}t.append(body);wrapper.append(t);target.append(wrapper);
}
export function showStats(target,result,individual,tactical){
 target.replaceChildren(make('h4','Équipes'));
 table(target,[['Indicateur','name'],...result.replay.metadata.teams.map((t,i)=>[t.name,r=>r.values[i]])],[['Score','score'],['Touchdowns','touchdowns'],['Actions','actions'],['Ramassages','pickups'],['Passes complétées','completedPasses'],['Interceptions','interceptions'],['Blocages','blocks'],['Turnovers','turnovers'],['KO subis','koSuffered'],['Blessures subies','injuriesSuffered'],['Relances collectives','teamRerolls'],['Possession au début du tour','possessionTurnStarts']].map(([name,key])=>({name,values:result.statistics.teams.map(t=>t[key])})));
 target.append(make('h4','Joueurs — XP événementiels hors MVP'));
 table(target,[['Joueur','rosterId'],['Actions','actions'],['TD','touchdowns'],['Passes','completedPasses'],['INT','interceptions'],['Sorties créditées','casualtiesCredited'],['XP','eventStarPlayerPoints']],individual.players);
 if(tactical){
 target.append(make('h4','Participation et progression par joueur'));
 table(target,[['Joueur','id'],['Équipe',p=>p.side+1],['Terrain M1/M2','fieldHalves'],['Actions M1/M2','actions'],['Inactif sur terrain M1/M2','inactiveHalves'],['Déplacements M1/M2','moves'],['Déplacements porteur M1/M2','carrierMoves'],['Progression porteur M1/M2','carrierProgress'],['Distance minimale en-but','closestToGoal']],tactical.players);
 target.append(make('h4','Possession et récupération par mi-temps'));
 table(target,[['Mi-temps','half'],['Tentatives','pickupAttempts'],['Relances','pickupRerolls'],['Ramassages','pickups'],['Réceptions','catches'],['Touchbacks','touchbacks'],['Premier ramassage','firstPickup'],['Première possession observée','firstPossession'],['Possession aux débuts de tours','turnStarts'],['Sans possession','looseTurnStarts'],['Inconnu','unknownTurnStarts']],tactical.halves);
 target.append(make('h4','Raisons de fin de tour'));
 table(target,[['Mi-temps','half'],['Équipe',r=>r.side+1],['Tour','turn'],['Bonus','bonus'],['Actions','actions'],['Fin',r=>label(r.reason)],['Budget épuisé','budgetExhausted'],['Dernière décision','finalDecision'],['Secours','fallbackExpanded']],tactical.turnEnds);
 target.append(make('p',tactical.limitations.join(' ')));
 }
 const details=make('details');details.append(make('summary','Limites et données non attribuées'),make('pre',JSON.stringify({collectif:result.statistics.limitations,individuel:individual.limitations,nonAttribue:result.statistics.unassigned,nonAttribueIndividuel:individual.unassigned},null,2)));target.append(details);
}
export function showAI(target,diagnostics){
 target.replaceChildren(make('p','Diagnostics par tour observé ; les projections ne sont pas des événements réels.'));
 table(target,[['Mi-temps','half'],['Équipe',r=>r.side+1],['Niveau','level'],['Budget','budgetLimit'],['Expansions','expanded'],['Profondeur','depthReached'],['Budget épuisé',r=>r.budgetExhausted?'Oui':'Non'],['Fin',r=>label(r.reason)]],diagnostics);
 const details=make('details');details.append(make('summary','Données techniques complètes'),make('pre',JSON.stringify(diagnostics,null,2)));target.append(details);
}
