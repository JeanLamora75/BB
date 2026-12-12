export const placeTypes=Object.freeze([
  {
    "code": "stadium",
    "family": "sport",
    "name_key": "place_types.stadium.name",
    "description_key": null,
    "parameter_schema": {
      "pitch_type": {
        "kind": "choice",
        "choices": [
          "grass",
          "astrogranite",
          "dirt",
          "mud",
          "sand",
          "ice",
          "snow",
          "rock",
          "swamp",
          "thick_moss",
          "enchanted_grass"
        ],
        "default": "grass"
      },
      "capacity": {
        "kind": "integer",
        "min": 1,
        "default": 5000,
        "optional": false
      },
      "environment": {
        "kind": "choice",
        "choices": [
          "outdoor",
          "covered",
          "underground"
        ],
        "default": "outdoor"
      },
      "revenue_modifier": {
        "kind": "number",
        "min": -100,
        "default": 0
      }
    }
  },
  {
    "code": "tavern",
    "family": "consumption",
    "name_key": "place_types.tavern.name",
    "description_key": null,
    "parameter_schema": {
      "meal_price": {
        "kind": "integer",
        "min": 0,
        "default": 0,
        "optional": false
      },
      "drink_price": {
        "kind": "integer",
        "min": 0,
        "default": 0,
        "optional": false
      }
    }
  },
  {
    "code": "shop",
    "family": "commerce",
    "name_key": "place_types.shop.name",
    "description_key": null,
    "parameter_schema": {
      "shop_category": {
        "kind": "code",
        "optional": true,
        "default": null
      },
      "stock_size": {
        "kind": "integer",
        "min": 0,
        "default": 4,
        "optional": false
      },
      "refresh_days": {
        "kind": "integer",
        "min": 1,
        "default": 3,
        "optional": false
      },
      "price_modifier": {
        "kind": "number",
        "min": -100,
        "default": 0
      }
    }
  },
  {
    "code": "apothecary",
    "family": "commerce",
    "name_key": "place_types.apothecary.name",
    "description_key": null,
    "parameter_schema": {
      "shop_category": {
        "kind": "code",
        "optional": true,
        "default": null
      },
      "stock_size": {
        "kind": "integer",
        "min": 0,
        "default": 4,
        "optional": false
      },
      "refresh_days": {
        "kind": "integer",
        "min": 1,
        "default": 3,
        "optional": false
      },
      "price_modifier": {
        "kind": "number",
        "min": -100,
        "default": 0
      }
    }
  },
  {
    "code": "blacksmith",
    "family": "commerce",
    "name_key": "place_types.blacksmith.name",
    "description_key": null,
    "parameter_schema": {
      "shop_category": {
        "kind": "code",
        "optional": true,
        "default": null
      },
      "stock_size": {
        "kind": "integer",
        "min": 0,
        "default": 4,
        "optional": false
      },
      "refresh_days": {
        "kind": "integer",
        "min": 1,
        "default": 3,
        "optional": false
      },
      "price_modifier": {
        "kind": "number",
        "min": -100,
        "default": 0
      }
    }
  },
  {
    "code": "black_market",
    "family": "commerce",
    "name_key": "place_types.black_market.name",
    "description_key": null,
    "parameter_schema": {
      "shop_category": {
        "kind": "code",
        "optional": true,
        "default": null
      },
      "stock_size": {
        "kind": "integer",
        "min": 0,
        "default": 4,
        "optional": false
      },
      "refresh_days": {
        "kind": "integer",
        "min": 1,
        "default": 3,
        "optional": false
      },
      "price_modifier": {
        "kind": "number",
        "min": -100,
        "default": 0
      }
    }
  },
  {
    "code": "healer",
    "family": "care",
    "name_key": "place_types.healer.name",
    "description_key": null,
    "parameter_schema": {
      "treatment_price": {
        "kind": "integer",
        "min": 0,
        "default": null,
        "optional": true
      },
      "cure_price": {
        "kind": "integer",
        "min": 0,
        "default": null,
        "optional": true
      },
      "restoration_price": {
        "kind": "integer",
        "min": 0,
        "default": null,
        "optional": true
      }
    }
  },
  {
    "code": "customization",
    "family": "appearance",
    "name_key": "place_types.customization.name",
    "description_key": null,
    "parameter_schema": {
      "services": {
        "kind": "services",
        "choices": [
          "hairstyle",
          "hair_color",
          "beard",
          "beard_color",
          "face_shape",
          "nose",
          "mouth",
          "ears",
          "eyes",
          "eye_color",
          "tattoo_add",
          "tattoo_remove"
        ],
        "default": {}
      }
    }
  }
]);
export const placeTables=Object.freeze(["place_types","place_templates","places","place_items","place_events"]);
export const placeColumns=Object.freeze({"place_types":["code","name_key","description_key","family","parameter_schema","created_at"],"place_templates":["code","place_type_code","name_key","description_key","parameters","created_at"],"places":["id","destination_id","place_type_code","template_code","name_key","description_key","illustration_file","parameters","created_at"],"place_items":["id","place_id","template_code","item_code","selection_weight","price_modifier","created_at"],"place_events":["id","place_id","template_code","event_code","context_code","selection_mode","selection_weight","probability_override","created_at"]});
export const pitchModifiers=Object.freeze({grass:null,astrogranite:{roll:'armour',delta:1},dirt:null,mud:{roll:'pickup',delta:-1},sand:{roll:'gfi',delta:-1},ice:{roll:'dodge',delta:-1},snow:{roll:'gfi',delta:-1},rock:{roll:'injury',delta:1},swamp:{roll:'pickup',delta:-1},thick_moss:{roll:'armour',delta:-1},enchanted_grass:{roll:'dodge',delta:1}});
export const contextsByFamily=Object.freeze({sport:['pitch','match_start','kickoff'],consumption:['eat','drink'],commerce:['stock_refresh','purchase'],care:['treatment','cure','restoration'],appearance:['customize']});
export const inventory=names=>{const n=placeTables.filter(t=>names.includes(t)).length;return n===0?'absent':n===placeTables.length?'complete':'partial';};
const bad=(key)=>Object.assign(Error(key),{status:400});
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const code=v=>typeof v==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v);
export function typeFor(value){const t=placeTypes.find(t=>t.code===value);if(!t)throw bad('place_ui.errors.type');return t;}
const money=v=>Number.isSafeInteger(v)&&v>=0&&v<=2147483647;
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=-100&&v<=1000000;
const key=(domain,id,field)=>domain+'.'+id+'.'+field;
function weight(v){if(!Number.isSafeInteger(v)||v<1||v>2147483647)throw bad('place_ui.errors.weight');return v;}
export function validateParameters(type,params){
 const schema=type.parameter_schema;if(!obj(params)||Object.keys(params).some(k=>!Object.hasOwn(schema,k)))throw bad('place_ui.errors.parameters');
 const result={};
 for(const [k,s] of Object.entries(schema)){
  const v=params[k];
  if(s.optional&&(v===null||v===undefined||v==='')){result[k]=null;continue;}
  let ok=false;
  if(s.kind==='integer')ok=money(v)&&v>=s.min;
  if(s.kind==='number')ok=numeric(v)&&v>=s.min;
  if(s.kind==='choice')ok=s.choices.includes(v);
  if(s.kind==='code')ok=code(v);
  if(s.kind==='services')ok=obj(v)&&Object.entries(v).every(([k,n])=>s.choices.includes(k)&&money(n));
  if(!ok)throw bad('place_ui.errors.parameters');
  result[k]=v;
 }
 return result;
}
export function normalizePlace(kind,input,existingId){
 if(!['places','place_templates'].includes(kind)||!obj(input))throw bad('place_ui.errors.input');
 const type=typeFor(input.place_type_code),id=input.code??input.id;
 if(!code(id)||(existingId!==undefined&&existingId!==id))throw bad('place_ui.errors.id');
 const record={place_type_code:type.code,name_key:key(kind,id,'name'),description_key:input.description_key==null?null:key(kind,id,'description'),parameters:validateParameters(type,input.parameters)};
 if(kind==='places'){
  if(typeof input.destination_id!=='string'||!/^BB-D[0-9]{4,10}$/.test(input.destination_id))throw bad('place_ui.errors.destination');
  if(input.template_code!=null&&!code(input.template_code))throw bad('place_ui.errors.template');
  if(input.illustration_file!=null&&(typeof input.illustration_file!=='string'||input.illustration_file.length>200||!/^[a-z0-9_-]+\.(png|webp)$/.test(input.illustration_file)))throw bad('place_ui.errors.image');
  Object.assign(record,{id,destination_id:input.destination_id,template_code:input.template_code??null,illustration_file:input.illustration_file??null});
 }else record.code=id;
 if(!Array.isArray(input.items)||!Array.isArray(input.events)||input.items.length>500||input.events.length>500)throw bad('place_ui.errors.associations');
 const items=input.items.map(i=>{if(!obj(i)||!code(i.item_code)||!numeric(i.price_modifier??0))throw bad('place_ui.errors.item');return {item_code:i.item_code,selection_weight:weight(i.selection_weight??1),price_modifier:i.price_modifier??0};});
 const events=input.events.map(e=>{
  if(!obj(e)||!code(e.event_code)||!contextsByFamily[type.family].includes(e.context_code)||!['always','weighted','independent'].includes(e.selection_mode))throw bad('place_ui.errors.event');
  if(e.context_code==='pitch'&&e.selection_mode!=='always')throw bad('place_ui.errors.event');
  if(['eat','drink','treatment','cure','restoration'].includes(e.context_code)&&e.selection_mode!=='weighted')throw bad('place_ui.errors.event');
  const w=e.selection_mode==='weighted'?weight(e.selection_weight):null,p=e.probability_override??null;
  if((e.selection_mode!=='weighted'&&e.selection_weight!=null)||(p!==null&&(e.selection_mode!=='independent'||typeof p!=='number'||!Number.isFinite(p)||p<0||p>100)))throw bad('place_ui.errors.event');
  return {event_code:e.event_code,context_code:e.context_code,selection_mode:e.selection_mode,selection_weight:w,probability_override:p};
 });
 if(new Set(items.map(i=>i.item_code)).size!==items.length||new Set(events.map(e=>e.context_code+':'+e.event_code)).size!==events.length)throw bad('place_ui.errors.duplicate');
 return {record,items,events};
}
