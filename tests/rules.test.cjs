const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../rules.js'),'utf8'),ctx);
const run = s => vm.runInContext(s,ctx);
test('136 unique tile IDs, four of every type',()=>{
  assert.equal(run('deck().length'),136);
  assert.equal(run('new Set(deck().map(t=>t.id)).size'),136);
  assert.equal(run('(()=>{const d=deck();return d.every(t=>d.filter(x=>x.s===t.s&&x.r===t.r).length===4)})()'),true);
});
test('valid groups and invalid mixed group',()=>{
  for(const [a,b,c,expected] of [[[0,1],[0,2],[0,3],'Straight'],[[1,4],[1,4],[1,4],'Triple'],[[3,5],[3,6],[3,7],'Dragon alliance'],[[3,1],[3,2],[3,4],'Three winds'],[[0,7],[1,7],[2,7],'Imperial trinity'],[[3,5],[3,5],[3,5],'Swarley'],[[0,1],[1,2],[2,3],'']]){
    assert.equal(run(`combo(...${JSON.stringify([a,b,c])}.map(([s,r])=>({s,r})))`),expected);
  }
});
test('winning hand uses disjoint groups',()=>{
  assert.equal(run('evaluate([[0,1],[0,2],[0,3],[3,5],[3,6],[3,7],[2,9],[2,9],[2,9]].map(([s,r],id)=>({s,r,id}))).groups.length'),3);
  assert.equal(run('evaluate([]).total'),0);
});
test('discard selection preserves a completed triple',()=>{
  assert.equal(run('bestDiscard([[0,1],[0,1],[0,1],[2,9]].map(([s,r],id)=>({s,r,id})))'),3);
});
