const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
function setup(){
  const nodes = new Map(), storage = new Map(), timers=[];
  function element(){return {hidden:false,open:false,style:{},classList:{add(){},remove(){}},addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return element()},querySelectorAll(){return []},prepend(){}}}
  const ctx=vm.createContext({document:{getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},addEventListener(){},createElement:element},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},confirm:()=>true,setTimeout:f=>{timers.push(f)},clearTimeout(){}});
  for(const file of ['rules.js','game.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
  const run=s=>vm.runInContext(s,ctx); const flush=()=>{let n=0;while(timers.length){if(++n>1000)throw Error('timer loop');timers.shift()()}};
  run('sound=false;newGame()');flush();return {run,flush};
}
test('six-player round, mandatory events, payout and save',()=>{
 const {run,flush}=setup();run('startRound(50)');assert.equal(run('g.pot'),300);assert.equal(run('g.ai.length'),5);run('spin()');flush();
 for(let t=0;t<4;t++){
  run('draw();hint();select(g.hand[0].id);discard()');flush();
  if(t===0||t===1){assert.equal(run('g.eventType'),t===0?'Jelly beans':'Chicken');run('resolveEvent(0)');flush();}
  if(t===2){assert.equal(run('g.eventType'),'Dice duel');run('rollDuel(4)');flush();assert.equal(run('g.eventType'),'Mystery cards');run('resolveCards(0)');assert.equal(run('g.cardResult.cards.length'),6);if(run("g.phase==='event'")){run('resolveEvent(0)');flush();}}
 }
 assert.equal(run('g.phase'),'result');assert.equal(run('g.pot'),0);assert.equal(run('g.balance+g.ai.reduce((s,a)=>s+a.balance,0)'),6000);assert.ok(run('g.events')>=4);assert.equal(run('load().phase'),'result');
});
test('bankruptcy rescue values and one-time use',()=>{const {run}=setup();run('g.balance=0;betScreen();rescue("Ted")');assert.equal(run('g.balance'),250);run('g.balance=0;betScreen();rescue("Ted")');assert.equal(run('g.balance'),0);run('rescue("Marshall")');assert.equal(run('g.balance'),500);});
test('five losses trigger intervention',()=>{const {run}=setup();for(let i=0;i<5;i++)run('startRound(25);award([1],"Test loss");'+(i<4?'betScreen()':''));assert.equal(run('g.lossStreak'),5);assert.equal(run('g.intervention'),true);run('dismissIntervention()');assert.equal(run('g.intervention'),false);});
