import test from 'node:test';
import assert from 'node:assert/strict';
import {parseClockTime,clockUsesHour12,clockPosition,clockMinutePosition,clockHour,clockTime} from '../task-clock.js';

test('a notebook clock preserves precise existing times and refuses invalid input',()=>{
  assert.deepEqual(parseClockTime('00:00'),{hour:0,minute:0});
  assert.deepEqual(parseClockTime('23:57'),{hour:23,minute:57});
  for(const bad of ['24:00','12:60','7:30','','09:01:05','-1:15'])assert.equal(parseClockTime(bad),null,bad);
  assert.equal(clockTime(0,2),'00:02');
});
test('each hour and minute position maps clockwise from noon; midnight and noon are distinct',()=>{
  for(let i=0;i<12;i++){
    const theta=i*Math.PI/6;
    assert.equal(clockPosition(Math.sin(theta),-Math.cos(theta)),i);
    assert.equal(clockHour(i,false),i);
    assert.equal(clockHour(i,true),i+12);
  }
  assert.equal(clockHour(12,false),0);
  assert.equal(clockHour(12,true),12);
});
test('clock convention follows locale unless the caller explicitly selects it',()=>{
  assert.equal(clockUsesHour12('en-GB'),false);
  assert.equal(clockUsesHour12('en-US'),true);
  assert.equal(clockUsesHour12('en-GB',true),true);
  assert.equal(clockUsesHour12('en-US',false),false);
});

test('minute taps use five-minute steps while deliberate drags cover every exact minute',()=>{
  for(let i=0;i<60;i++){
    const theta=i*Math.PI/30,x=Math.sin(theta),y=-Math.cos(theta);
    assert.equal(clockMinutePosition(x,y,true),i,'drag '+i);
    assert.equal(clockMinutePosition(x,y),Math.round(i/5)%12*5,'tap '+i);
  }
  const aroundMidnight=t=>clockMinutePosition(Math.sin(t*Math.PI/30),-Math.cos(t*Math.PI/30),true);
  assert.equal(aroundMidnight(59.6),0);
  assert.equal(aroundMidnight(59.4),59);
  assert.equal(aroundMidnight(.6),1);
});
