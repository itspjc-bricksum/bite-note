import assert from 'node:assert/strict'
import {validPrep,preparation,cubeAmount} from './public/prep.mjs'
const meal={date:'2025-03-01',time:'12:00',kind:'이유식',items:{단호박:15,오트밀:20}}
assert.ok(validPrep(meal))
meal.prep={mode:'fresh'}
assert.match(preparation(meal).lines[0],/35g/)
meal.prep={mode:'batch',portions:3,frozenOn:'2025-02-10',thawedAt:'2025-02-28T12:00'}
assert.ok(validPrep(meal))
assert.match(preparation(meal).lines[0],/105g/)
assert.match(preparation(meal).lines[1],/단호박 45g/)
assert.deepEqual(preparation(meal).warnings,[])
meal.time='12:01'
assert.match(preparation(meal).warnings[0],/24시간/)
meal.prep.portions=0
assert.ok(!validPrep(meal))
meal.prep={mode:'cubes',thawedAt:'',cubes:{단호박:{size:5,frozenOn:'2025-01-31'},오트밀:{size:10,frozenOn:''}}}
assert.ok(validPrep(meal))
assert.match(preparation(meal).lines[0],/3개/)
assert.match(preparation(meal).warnings[0],/1개월/)
assert.equal(cubeAmount(15,10),'1개 + 5g')
assert.equal(cubeAmount(0.3,0.1),'3개')
meal.prep.cubes.단호박.frozenOn='2025-03-02'
assert.ok(!validPrep(meal))
delete meal.prep.cubes.단호박
assert.ok(!validPrep(meal))
