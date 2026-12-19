import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {settings} from "../web/config.mjs";
import {compare,neighbours,resolve,filter,validation} from "../web/model.mjs";
const {skills,roles}=JSON.parse(readFileSync("web/skills.json"));
const [a,b]=settings.initial.map(code=>resolve(roles,code));
test("verified release and preset identities",()=>{
  assert.equal(new Set(roles.map(r=>r.code)).size,910);
  assert.equal(new Set(skills.map(r=>r.id)).size,35);
  for(const r of roles){
    assert.equal(r.values.length,skills.length);
    assert(r.values.every(s=>Number.isInteger(s)&&s>=0&&s<=100));
    assert(r.tasks.length<=2);
  }
  for(const [,x,y] of settings.presets)for(const code of [x,y])assert.equal(resolve(roles,code).code,code);
});
test("cutoffs and directions follow independent values",()=>{
  const {rows,common}=compare(a,b,skills,50,"gap");
  assert.equal(common,15);
  assert.equal(rows[0].gap,53);
  assert.equal(rows.find(x=>x.id==="2.B.3.k").gap,47);
  assert.equal(compare(b,a,skills,0,"shared").common,35);
  assert.equal(compare(a,a,skills,50,"gain").rows.length,0);
  assert.equal(compare(a,b,skills,100,"shared").rows.length,0);
  assert.equal(compare(b,a,skills,50,"gain").rows[0].name,"Operations Analysis");
});
test("additional job can be found and ranked",()=>{
  const more=[...roles,{...a,code:"99-9999.99",name:"EXAMPLE Instructor"}];
  assert.equal(filter(more,"instructor example")[0].code,"99-9999.99");
  assert.equal(neighbours(a,more,1)[0].distance,0);
  assert.equal(neighbours(a,more,1)[0].role.code,"99-9999.99");
});
test("invalid replies and stale HTML cannot replace the matrix",()=>{
 const fetchedAt="2026-12-19T00:00:00Z";
 for(const importance of [-1,101,null,"42",NaN])assert.equal(validation({fetchedAt,results:[{name:"Sample",importance}]}),false);
 assert.equal(validation("<html>"),false);
 assert.equal(validation({fetchedAt,results:[]}),false);
 assert.equal(validation({fetchedAt,results:[{name:"Skill",importance:0}]}),true);
});
