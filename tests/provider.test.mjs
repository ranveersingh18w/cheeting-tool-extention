import test from 'node:test'
import assert from 'node:assert/strict'
import {ask, models, baseURL, defaults, upload, cropBox} from '../provider.mjs'
const settings={...defaults,model:'demo'}
function mock(t,result) {
  return t.mock.method(globalThis,'fetch',async()=>Response.json(result))
}
test('LM Studio, Ollama and provider prefixes',()=>{
  assert.equal(baseURL('http://127.0.0.1:1234'),defaults.url)
  assert.equal(baseURL('http://localhost:11434/v1/'),'http://localhost:11434/v1')
  assert.equal(baseURL('https://test.example/api/v1/chat/completions'),'https://test.example/api/v1')
  for(const value of ['http://test.example','https://test.example/?key=x','https://u:p@test.example','file:///tmp']) assert.throws(()=>baseURL(value))
})
test('list compatible models with session key',async t=>{
  const f=mock(t,{data:[{id:'demo'}]})
  assert.deepEqual(await models(defaults.url,'example'),['demo'])
  const [url,options]=f.mock.calls[0].arguments
  assert.equal(url,defaults.url+'/models')
  assert.equal(options.headers.Authorization,'Bearer example')
})
test('plain text request excludes screenshot and authentication by default',async t=>{
  const f=mock(t,{choices:[{message:{content:'hello'}}]})
  assert.equal(await ask(settings,'','hi'),'hello')
  const [url,options]=f.mock.calls[0].arguments
  assert.equal(url,defaults.url+'/chat/completions')
  assert.equal(options.headers.Authorization,undefined)
  assert.equal(options.redirect,'error')
  assert.deepEqual(JSON.parse(options.body),{model:'demo',messages:[{role:'user',content:'hi'}],stream:false})
})
test('vision data stays on selected endpoint',async t=>{
  const f=mock(t,{choices:[{message:{content:'ok'}}]})
  await ask(settings,'','explain','data:image/png;base64,AA==')
  const [url,options]=f.mock.calls[0].arguments
  assert.equal(url,defaults.url+'/chat/completions')
  assert.equal(JSON.parse(options.body).messages[0].content[1].type,'image_url')
})
test('cloud form contains only guest ID and image',async t=>{
  const f=mock(t,{success:true,answer:'A'})
  assert.equal(await upload(new Blob(['mock']),'guest'),'A')
  const [url,options]=f.mock.calls[0].arguments
  assert.equal(url,'https://examcracker.vercel.app/api/upload-image')
  assert.deepEqual([...options.body.keys()],['image','deviceId'])
  assert.equal(options.headers.Authorization,undefined)
})
test('no fallback when provider rejects request',async t=>{
  const f=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:401}))
  await assert.rejects(ask(settings,'','hi'),/401/)
  await assert.rejects(ask({...settings,mode:'cloud'},'','hi'),/endpoint/)
  await assert.rejects(ask(settings,'',' '),/message/)
  assert.equal(f.mock.calls.length,1)
})
test('scale selection to physical pixels and reject invalid crop',()=>{
  const r={x:1,y:5,width:10,height:15,vw:100,vh:50}
  assert.deepEqual(cropBox(r,200,100),[2,10,20,30])
  assert.throws(()=>cropBox({...r,x:99},200,100))
})
test('embedding-only servers do not supply a default chat model',async t=>{
  mock(t,{data:[{id:'text-embedding-nomic-embed-text-v1.5'}]})
  await assert.rejects(models(defaults.url,''),/Only embedding/)
})

test('accept only a single option, never explanations, errors or multiple choices',async()=>{
  const {optionOnly,appearance}=await import('../provider.mjs')
  for(const letter of 'ABCDE') assert.equal(optionOnly(' '+letter.toLowerCase()+' '),letter)
  for(const input of ['F','A/B','Error','Answer: B','C. explanation','A\nD','',null,{},['A']]) assert.equal(optionOnly(input),'')
  assert.deepEqual(appearance({corner:'bottom-right',ink:'#123456',letterSize:28,inset:8,seconds:5}),
    {corner:'bottom-right',ink:'#123456',letterSize:28,inset:8,seconds:5})
  assert.deepEqual(appearance({corner:'invalid',ink:'red;',letterSize:900,inset:-5,seconds:-3}),appearance(defaults))
})
