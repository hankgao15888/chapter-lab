import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {bounds}=createRequire(import.meta.url)('../docs/pet-capture.js');
assert.deepEqual(bounds({x:120,y:80},{x:30,y:25},100,100),{left:30,top:25,width:70,height:55});
assert.deepEqual(bounds({x:-10,y:120},{x:150,y:-15},100,100),{left:0,top:0,width:100,height:100});
assert.deepEqual(bounds({x:5.2,y:6.8},{x:12.3,y:15.4},100,100),{left:5,top:6,width:8,height:10});
console.log('Pet screenshot bounds: reverse drag, viewport clipping and fractional coordinates passed.');
