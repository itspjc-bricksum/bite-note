import {validPrep} from './public/prep.mjs'
import http from 'node:http'
import {readFileSync, writeFileSync, renameSync} from 'node:fs'
const host='127.0.0.1:8931'
const types={'/prep.mjs':'text/javascript','/favicon.ico':'image/x-icon','/':'text/html','/app.js':'text/javascript','/style.css':'text/css','/food.png':'image/png','/art.png':'image/png'}
http.createServer(async (req,res)=>{
  const send=(code,body='',type='text/plain')=>{
    res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY'})
    res.end(body)
  }
  try{
    if(req.headers.host!==host)return send(403)
    if(req.url!=='/data'){
      if(!Object.hasOwn(types,req.url))return send(404)
      return send(200,readFileSync('public'+(req.url==='/'?'/index.html':req.url)),types[req.url])
    }
    if(req.method==='GET')return send(200,readFileSync('family.json'),'application/json')
    if(req.method!=='PUT'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403)
    let body=''
    req.setEncoding('utf8')
    for await(const part of req){
      body+=part
      if(body.length>4000000)return send(413)
    }
    const next=JSON.parse(body),current=JSON.parse(readFileSync('family.json'))
    if(next.version!==current.version)return send(409)
    if(!Array.isArray(next.meals)||!next.status||!next.meals.every(m=>/^\d{4}-\d\d-\d\d$/.test(m.date)&&m.items&&Array.isArray(m.tests)&&validPrep(m)))return send(400)
    writeFileSync('family.json.tmp',JSON.stringify({...current,version:current.version+1,meals:next.meals,status:next.status}))
    renameSync('family.json.tmp','family.json')
    send(204)
  }catch(err){console.error(err.message);send(500)}
}).listen(8931,'127.0.0.1')
