import test from 'node:test';
import assert from 'node:assert/strict';
import {placeTypes,legacyShopTypes,shopTemplateSeeds,legacyShopSchema} from '../../src/data-studio/services/places-core.mjs';
import {classifyPlaceTypes,consolidateShopTypes,seedShopTemplates} from '../../scripts/data-studio/migrate-places.mjs';
const shop=placeTypes.find(t=>t.code==='shop');
const oldShop={...shop,parameter_schema:legacyShopSchema()};
const oldTypes=placeTypes.map(t=>t.code==='shop'?oldShop:t);
const legacy=[...oldTypes,...legacyShopTypes.map(code=>({...oldShop,code}))];
test('recognizes only exact legacy and current types, rejects partial and altered catalogues',()=>{
 assert.equal(classifyPlaceTypes(placeTypes),'current');assert.equal(classifyPlaceTypes(legacy),'legacy');
 assert.equal(classifyPlaceTypes(legacy.slice(0,-1)),'incompatible');
 assert.equal(classifyPlaceTypes(legacy.map(t=>t.code==='blacksmith'?{...t,parameter_schema:{}}:t)),'incompatible');
});
test('migration temporarily detaches and restores template links before deleting old types',async()=>{
 const calls=[];const c={query:async(sql,params)=>{calls.push([sql,params]);return {rowCount:sql.startsWith('DELETE FROM public.place_types')?3:2,rows:[]};}};
 await consolidateShopTypes(c);
 const sql=calls.map(([s])=>s);
 const detach=sql.findIndex(s=>s.startsWith('UPDATE public.places SET template_code=NULL'));
 const template=sql.findIndex(s=>s.startsWith('UPDATE public.place_templates SET parameters'));
 const place=sql.findIndex(s=>s.startsWith('UPDATE public.places SET parameters'));
 const restore=sql.findIndex(s=>s.startsWith('UPDATE public.places AS p SET template_code='));
 const remove=sql.findIndex(s=>s.startsWith('DELETE FROM public.place_types'));
 assert.ok(detach<template&&template<place&&place<restore&&restore<remove);
 assert.ok(sql[template].includes("ELSE parameters END"));assert.ok(sql[place].includes("ELSE parameters END"));
 assert.ok(sql.every(s=>!/(DELETE|UPDATE).*public\.place_(items|events)\b/.test(s)));
});
test('a failed template link restoration rejects before deleting any old type',async()=>{
 const calls=[];const c={query:async(sql)=>{calls.push(sql);return {rowCount:sql.startsWith('UPDATE public.places AS p')?0:1,rows:[]};}};
 await assert.rejects(consolidateShopTypes(c),/liens/);assert.ok(!calls.some(s=>s.startsWith('DELETE FROM public.place_types')));
});
test('seeds only missing specialties and never overwrites existing templates',async()=>{
 const inserts=[];const c={query:async(sql,params)=>{if(sql.startsWith('SELECT code'))return {rows:params[0]==='tpl_shop_apothecary'?[{code:'existing'}]:[]};inserts.push([sql,params]);return {rowCount:1,rows:[]};}};
 await seedShopTemplates(c);assert.equal(inserts.length,2);assert.ok(inserts.every(([sql])=>sql.includes('ON CONFLICT(code) DO NOTHING')));
 const conflict={query:async(sql)=>sql.startsWith('SELECT code')?{rows:[]}:{rowCount:0}};
 await assert.rejects(seedShopTemplates(conflict),/reserve/);
});
