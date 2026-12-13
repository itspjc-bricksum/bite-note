import {validPrep} from './public/prep.mjs'
import {createHmac, timingSafeEqual} from 'node:crypto'
import {Buffer} from 'node:buffer'

const lifetime = 30 * 86400
const headers = {
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'same-origin'
}
const respond = (status, body = null, extra = {}) => new Response(body, {status, headers: {...headers, ...extra}})

function login(status = 200) {
  return respond(status, `<!doctype html><html lang="ko"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" href="/favicon.ico"><title>한입노트 · 가족 로그인</title>
    <style>
      *{box-sizing:border-box} body{background:#faf8f4;color:#3c342f;font:16px/1.6 system-ui;margin:0;min-height:100svh;display:grid;place-items:center}
      main{width:min(390px,92%);border-radius:24px;background:white;padding:34px 26px;border:1px solid #efeae3;box-shadow:0 5px 24px #52321a08}
      h1{text-align:center;margin:0 0 24px;letter-spacing:-1.6px;font-size:27px}
      label{font-weight:600;font-size:15px} input,button{display:block;width:100%;font:inherit;border:1px solid #e8dfd9;border-radius:12px;padding:12px;margin-top:8px}
      button{cursor:pointer;background:#f0783d;border:none;color:white;font-weight:bold;margin-top:16px}
      p{text-align:center;color:#796e65;font-size:13px;margin-bottom:0} [role=alert]{color:#ae3e23}
    </style>
    <main><h1>🥕 한입노트</h1><form method="post" action="/login">
      <label>가족 비밀번호<input type="password" name="password" autocomplete="current-password" maxlength="128" required></label>
      ${status === 429 ? '<p role="alert">요청이 많아요. 1분 후 다시 시도해 주세요.</p>' : status === 401 ? '<p role="alert">비밀번호를 다시 확인해 주세요.</p>' : ''}
      <button>로그인</button></form><p>이 기기에서 30일간 로그인이 유지돼요.</p></main></html>`,
    {'Content-Type': 'text/html; charset=utf-8'})
}

function equal(a,b) {
  const value = Buffer.from(a)
  return value.length === b.length && timingSafeEqual(value, b)
}

const sign = (expires, key) => createHmac('sha256', key).update(expires).digest('base64url')
function authenticated(request, key) {
  const token = request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-bite=(\d+)\.([\w-]+)(?:;|$)/)
  return token && Number(token[1]) > Date.now() && equal(token[2], Buffer.from(sign(token[1],key)))
}

function session(key) {
  const expires = String(Date.now() + lifetime * 1000)
  const token = key ? expires + '.' + sign(expires, key) : ''
  return respond(303, null, {
    Location: '/',
    'Set-Cookie': `__Host-bite=${token}; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=${key ? lifetime : 0}`
  })
}

const object = x => !!x && typeof x === 'object' && !Array.isArray(x)
const validName = x => x.trim() && !(x in Object.prototype)
function validMeal(m) {
  return object(m) && typeof m.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(m.date)
    && ['간식','이유식','미진행'].includes(m.kind)
    && object(m.items) && (m.kind === '미진행') === !Object.keys(m.items).length
    && Object.entries(m.items).every(([x,g]) => validName(x) && (g === '' || (Number.isFinite(g) && g >= 0)))
    && validPrep(m)
    && Array.isArray(m.tests) && m.tests.every(x => typeof x === 'string' && Object.hasOwn(m.items,x))
    && ['time','title','amount','note','rating','reaction'].every(k => !Object.hasOwn(m,k) || typeof m[k] === 'string')
}

async function data(request, db) {
  if (request.method === 'GET') {
    const value = await db.prepare('SELECT body FROM notebook WHERE id=1').first('body')
    return value ? respond(200, value, {'Content-Type':'application/json'}) : respond(503)
  }
  if (request.method !== 'PUT') return respond(405)
  if (request.headers.get('Content-Type') !== 'application/json') return respond(415)
  const next = await request.json().catch(() => null)
  if (!Number.isSafeInteger(next?.version) || !Array.isArray(next.meals) || !next.meals.every(validMeal)
    || !object(next.status) || !Object.entries(next.status).every(([x,s]) => validName(x) && typeof s === 'string')) return respond(400)
  // Only change editable fields and reject simultaneous saves atomically.
  const result = await db.prepare(`UPDATE notebook
    SET body=json_set(body, '$.meals', json(?), '$.status', json(?), '$.version', ?)
    WHERE id=1 AND json_extract(body,'$.version')=?`)
    .bind(JSON.stringify(next.meals), JSON.stringify(next.status), next.version+1, next.version).run()
  return respond(result.meta.changes === 1 ? 204 : 409)
}

export default {
  async fetch(request, env) {
    const {pathname,origin,protocol} = new URL(request.url)
    const key = env.SESSION_KEY
    if (protocol !== 'https:' || !/^[a-f0-9]{64}$/.test(key)) return respond(403)
    if (pathname === '/favicon.ico' && request.method === 'GET') return env.ASSETS.fetch(request)
    if (request.method !== 'GET') {
      if (request.headers.get('Origin') !== origin) return respond(403)
      const length = Number(request.headers.get('Content-Length'))
      if (length > (pathname === '/data' ? 1900000 : 1024)) return respond(413)
      if (request.method === 'POST' && pathname === '/logout') return session()
      if (request.method === 'POST' && pathname === '/login') {
        if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded') || !length) return respond(400)
        const limit = await env.LOGIN_LIMIT.limit({key:request.headers.get('CF-Connecting-IP') || 'unknown'})
        if (!limit.success) return login(429)
        const password = new URLSearchParams(await request.text()).get('password') || ''
        const hash = createHmac('sha256', key).update('login:'+password).digest()
        return equal(hash, Buffer.from(env.LOGIN_HASH,'hex')) ? session(key) : login(401)
      }
    }
    if (!authenticated(request,key)) return pathname === '/' && request.method === 'GET' ? login() : respond(401)
    if (pathname === '/data') return data(request,env.DB)
    if (request.method !== 'GET') return respond(405)
    const asset = await env.ASSETS.fetch(request)
    const response = new Response(asset.body,asset)
    for (const [name,value] of Object.entries(headers)) response.headers.set(name,value)
    return response
  }
}
