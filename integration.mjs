import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const text=v=>String(v??'').trim();
const emailRE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function normalize(provider,raw) {
  if(!raw||typeof raw!=='object') throw new Error('Invalid record');
  const source=provider==='zoho'?{id:raw.id,name:raw.Full_Name||[raw.First_Name,raw.Last_Name].filter(Boolean).join(' '),email:raw.Email,company:raw.Company}
    :provider==='odoo'?{id:raw.id,name:raw.name,email:raw.email,company:raw.company_name}:null;
  if(!source) throw new Error('Unsupported provider');
  const id=text(source.id),name=text(source.name),email=text(source.email).toLowerCase();
  if(!id||!name||!emailRE.test(email)) throw new Error('Missing or invalid record fields');
  return {source:provider,externalId:id,name,email,company:text(source.company)};
}
export function mapToOdoo(record){
  return {name:record.name,email:record.email,company_name:record.company};
}
export function mapToZoho(record){
  const parts=record.name.trim().split(/\s+/);
  return {First_Name:parts.slice(0,-1).join(' '),Last_Name:parts.at(-1),Email:record.email,Company:record.company};
}
export function makePlan(source,target,records){
  if(!['zoho','odoo'].includes(source)||!['zoho','odoo'].includes(target)||source===target)throw new Error('Choose distinct supported providers');
  if(!Array.isArray(records))throw new TypeError('Expected records array');
  const byEmail=new Map(), failures=[];
  for(const row of records){
    try{
      const record=normalize(source,row);
      if(!byEmail.has(record.email))byEmail.set(record.email,record);
    }catch(e){failures.push({externalId:text(row?.id),reason:e.message})}
  }
  return {operations:[...byEmail.values()].map(record=>({key:createHash('sha256').update(target+':'+record.email).digest('hex'),target,email:record.email,payload:target==='odoo'?mapToOdoo(record):mapToZoho(record)})),failures};
}
export class MockCrmAdapter {
  #records=new Map();
  async upsert(operation){
    const existing=this.#records.get(operation.key);
    if(existing&&JSON.stringify(existing)===JSON.stringify(operation.payload))return {status:'unchanged'};
    this.#records.set(operation.key,structuredClone(operation.payload));
    return {status:existing?'updated':'created'};
  }
  get size(){return this.#records.size}
}
export async function executePlan(plan,adapter,{dryRun=true}={}){
  if(dryRun)return plan.operations.map(op=>({key:op.key,status:'planned'}));
  const results=[];
  for(const op of plan.operations){
    try{const result=await adapter.upsert(op);results.push({key:op.key,status:result.status})}
    catch{results.push({key:op.key,status:'failed'})}
  }
  return results;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const sample=[{id:'Z-1',Full_Name:'Avery Morgan',Email:'avery@example.test',Company:'Northstar Demo'},{id:'Z-2',Full_Name:'Invalid',Email:'not-an-email'}];
  const plan=makePlan('zoho','odoo',sample);
  const adapter=new MockCrmAdapter();
  console.log(JSON.stringify({summary:{planned:plan.operations.length,rejected:plan.failures.length},firstRun:await executePlan(plan,adapter,{dryRun:false}),secondRun:await executePlan(plan,adapter,{dryRun:false})},null,2));
}
