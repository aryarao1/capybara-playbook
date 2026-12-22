const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source=fs.readFileSync(require.resolve('../cinema.js'),'utf8');
const positions=[];
const quilt={geometry:{attributes:{position:{
  setXYZ(i,...xyz){positions[i]=xyz;}
}},computeVertexNormals(){}}};
const context={
  window:{},document:{createElement:()=>({setAttribute(){}})},
  matchMedia:()=>({matches:false}),sheet:quilt
};
// Use a buffer in place of the GPU to sample the actual fabric mesh.
vm.runInNewContext(source.replace('window.CapyCinema={',
  'quilt=sheet; window.CapyCinema={drinkAt, motion, drape, fold,'),context);
const {drinkAt,motion,drape,fold}=context.window.CapyCinema;
let left=1;
for(let i=0;i<=720;i++){
  const current=drinkAt(i/100).left;
  assert.ok(current<=left && current>=0);
  left=current;
}
assert.ok(left<1e-6);
assert.ok(fold(-1,.35)>fold(0,.35) && fold(1,.35)>fold(0,.35));
let bottom;
for(let frame=0;frame<=200;frame++){
  const time=frame/30;
  const {roll,push}=motion(time);
  drape(time,roll,push);
  bottom??=positions.slice(-65);
  assert.deepEqual(positions.slice(-65),bottom);
  if(time<2.6)assert.ok(positions[32][1]>.3);
  if(time>4.6)assert.ok(positions.every(p=>p[1]<-2));
}
assert.equal(motion(6.48).stretch,0);
assert.equal(motion(6.48).roll,0);
console.log('PASS: five sips drain the cup, both corners lead the fold, lower edge stays anchored and feet finish uncovered');
