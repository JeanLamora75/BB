import {applyEffects} from './simulation.mjs';
export function previewEffect(input,state,options={}){return applyEffects(state,[input],options);}
