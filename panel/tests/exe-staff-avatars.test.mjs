import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('public/exe-staff-avatars.js','utf8');
const app=fs.readFileSync('public/app.js','utf8');
const panel=fs.readFileSync('public/painel.html','utf8');
const management=fs.readFileSync('public/gestao.html','utf8');
const sql=fs.readFileSync('database/exe_staff_avatars.sql','utf8');
function helper(){const context={document:{querySelectorAll:()=>[]}};vm.runInNewContext(source,context);return context.ExeStaffAvatars}
test('Initials for staff without photos',()=>{const a=helper();assert.equal(a.initials('Maria Silva'),'MS');assert.equal(a.initials('  João  '),'J');assert.equal(a.initials(''),'•')});
test('Image input rejects remote URLs and unsupported data URLs',()=>{const a=helper();assert.equal(a.validPhoto('https://example.invalid/photo.jpg'),false);assert.equal(a.validPhoto('data:image/svg+xml;base64,AAAA'),false);assert.equal(a.validPhoto('/9j/'+'A'.repeat(64000)),false);assert.equal(a.validPhoto('/9j/'+'A'.repeat(132)),true)});
test('Unauthenticated identity cannot invoke photo API',async()=>{let calls=0;const a=helper().create({identity:()=>null,call:()=>{calls++}});assert.equal(await a.refresh(),false);assert.equal(calls,0)});
test('Coalesce reads and throttle repeated refresh',async()=>{let calls=0;const identity={user_id:'staff'},a=helper().create({identity:()=>identity,clock:()=>100,call:async()=>{calls++;return []}});assert.deepEqual(await Promise.all([a.refresh(),a.refresh()]),[true,true]);assert.equal(await a.refresh(),true);assert.equal(calls,1)});
test('Logout invalidates pending photo read',async()=>{let current={user_id:'staff'},resolve;const a=helper().create({identity:()=>current,call:()=>new Promise(r=>resolve=r)});const job=a.refresh();await Promise.resolve();current=null;a.reset();resolve([]);assert.equal(await job,false)});
test('Photo feature is confined to corporate panel',()=>{assert.match(panel,/src="\/exe-staff-avatars\.js"/);assert.ok(!management.includes('exe-staff-avatars'));assert.match(app,/token&&me\?\.active&&\['admin','team'\]\.includes\(me\.role\)&&!document\.body\.classList\.contains\('exe-demo'\)/);assert.match(app,/staffPhotos\?\.reset\(\)/);assert.match(app,/staffPhotos\?\.editor\(p,me\.user_id,me\.display_name\)/);assert.match(app,/staffPhotos\.person\(headInfo,t\.assigned_to,t\.assigned_name/);assert.match(app,/staff&&staffPhotos&&t\.assigned_to/);assert.match(sql,/v\.tenant_id=tid and a\.active and a\.role in \('admin','team'\)/);assert.match(sql,/not exists \(select 1 from luiza_private\.exe_platform_owners/);assert.match(sql,/revoke all on table luiza_private\.exe_staff_avatars from public, anon, authenticated, service_role/)});
