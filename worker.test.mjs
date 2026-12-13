import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import worker from './worker.mjs'

const sql = new DatabaseSync(':memory:')
const initial = {version:1, name:'test', status:{}, meals:[]}
sql.exec('CREATE TABLE notebook (id INTEGER PRIMARY KEY, body TEXT)')
sql.prepare('INSERT INTO notebook VALUES (1,?)').run(JSON.stringify(initial))
const key='a'.repeat(64)
const env = {
  SESSION_KEY:key,
  LOGIN_LIMIT:{limit:async()=>({success:true})},
  LOGIN_HASH:createHmac('sha256',key).update('login:test-password').digest('hex'),
  DB:{prepare(query){
    const stmt = sql.prepare(query)
    return {first:column=>stmt.get()[column], bind:(...args)=>({run:()=>({meta:stmt.run(...args)})})}
  }}
}
const origin = 'https://notebook.example'
const send = (path,method='GET',headers={},body) =>
  worker.fetch(new Request(origin+path,{method,headers:{origin,...headers},body}),env)
assert.equal((await send('/data')).status,401)
assert.equal((await send('/app.js')).status,401)
const login = password=>send('/login','POST',{'content-type':'application/x-www-form-urlencoded','content-length':String(password.length+9)},'password='+password)
assert.equal((await login('bad')).status,401)
const signed = await login('test-password')
assert.equal(signed.status,303)
const cookie = signed.headers.get('set-cookie').split(';')[0]
assert.equal((await send('/data','GET',{cookie:cookie+'x'})).status,401)
const read = async()=> (await send('/data','GET',{cookie})).json()
assert.deepEqual(await read(),initial)
const payload={version:1,name:'ignored',meals:[{date:'2025-01-03',kind:'이유식',items:{쌀:10},tests:[]}],status:{}}
const save=(body,headers={})=>send('/data','PUT',{cookie,'content-type':'application/json',...headers},JSON.stringify(body))
assert.equal((await save(payload,{origin:'https://another.example'})).status,403)
assert.equal((await save({...payload,meals:[null]})).status,400)
payload.meals[0].prep={mode:'batch',portions:0,frozenOn:'',thawedAt:''}
assert.equal((await save(payload)).status,400)
payload.meals[0].prep.portions=2
assert.equal((await save(payload)).status,204)
assert.equal((await save(initial)).status,409)
assert.deepEqual(await read(),{...initial,version:2,meals:payload.meals})
assert.match((await send('/logout','POST',{cookie})).headers.get('set-cookie'),/Max-Age=0/)
sql.close()

env.LOGIN_LIMIT.limit=async()=>({success:false})
assert.equal((await login('bad')).status,429)
