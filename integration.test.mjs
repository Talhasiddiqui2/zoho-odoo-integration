import test from 'node:test';import assert from 'node:assert/strict';
import {normalize,makePlan,MockCrmAdapter,executePlan,mapToZoho} from './integration.mjs';
const source={id:'1',Full_Name:'Avery Morgan',Email:' AVERY@example.test ',Company:'Demo'};
test('normalizes Zoho and maps Odoo',()=>{let p=makePlan('zoho','odoo',[source]);assert.deepEqual(p.operations[0].payload,{name:'Avery Morgan',email:'avery@example.test',company_name:'Demo'})});
test('Odoo to Zoho mapping',()=>{let row=normalize('odoo',{id:12,name:'Avery Morgan',email:'avery@example.test',company_name:'Demo'});assert.deepEqual(mapToZoho(row),{First_Name:'Avery',Last_Name:'Morgan',Email:'avery@example.test',Company:'Demo'})});
test('deduplicates and rejects invalid records',()=>{let p=makePlan('zoho','odoo',[source,{...source,id:'2'},{id:'3',Email:'invalid'}]);assert.equal(p.operations.length,1);assert.equal(p.failures.length,1)});
test('defaults to dry run; repeated upsert is unchanged',async()=>{let p=makePlan('zoho','odoo',[source]);let a=new MockCrmAdapter();assert.equal((await executePlan(p,a))[0].status,'planned');assert.equal(a.size,0);assert.equal((await executePlan(p,a,{dryRun:false}))[0].status,'created');assert.equal((await executePlan(p,a,{dryRun:false}))[0].status,'unchanged')});
test('reports per-operation failures',async()=>{let p=makePlan('zoho','odoo',[source]);assert.equal((await executePlan(p,{upsert:async()=>{throw new Error('offline')}},{dryRun:false}))[0].status,'failed')});
