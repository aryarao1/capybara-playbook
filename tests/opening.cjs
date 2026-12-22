const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
class Node {
  constructor() {
    this.children=[]; this.style={}; this.dataset={}; this.isConnected=true;
    this.classList={add(){},toggle(){}};
  }
  append(...nodes){ this.children.push(...nodes); }
  replaceChildren(){ this.children=[]; }
  setAttribute(){}
  addEventListener(){}
}
const stage=new Node();
let finishFilm, completed=0;
const context={
  window:{
    CapyCinema:{
      stop(){}, movable(){},
      bedroom(node,play,done){ if(play)finishFilm=done; }
    },
    CapySound:{stop(){}},CapyRules:require('../game-rules.js')
  },
  localStorage:{getItem(){},setItem(){}},structuredClone,
  document:{createElement:()=>new Node(),getElementById:()=>new Node()}
};
for(const name of ['pages','pieces','activities']){
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),context);
}
const play=context.window.CapyPlay;
play.mount(stage,new Node(),1);
const start=play.getState().bed.pos;
play.opening(stage,()=>completed++);
assert.ok(stage.children.some(n=>n.dataset.piece==='sleeping'));
assert.equal(completed,0);
finishFilm();
const bed=play.getState().bed;
assert.equal(completed,1);
assert.equal(bed.awake,true);
assert.deepEqual(bed.pos,start);
assert.equal(bed.mask,true);
assert.ok(bed.blanket[1]>bed.pos[1]+bed.pos[3]);
play.opening(stage,()=>completed++);
play.unmount();
finishFilm();
assert.equal(completed,1);
console.log('PASS: film completion automatically uncovers the actor on the pillow, interrupted scenes do not complete');
