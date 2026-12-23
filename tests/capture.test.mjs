import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,cloud} from '../provider.mjs'

test('capture dispatches to one endpoint per mode and never falls back',async t=>{
  const tab={id:1,windowId:2,url:'https://example.org'}
  const image='data:image/png;base64,AA=='
  const settings={...defaults,model:'vision',guestId:'test'}
  let listener
  globalThis.chrome={
    runtime:{onMessage:{addListener(fn){listener=fn}}},
    tabs:{query:async()=>[tab],captureVisibleTab:async()=>image},
    storage:{local:{get:async()=>settings},session:{get:async()=>({})}}
  }
  const calls=[]
  const original=globalThis.fetch
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    if(url===image) return original(url)
    calls.push(url)
    if(calls.length===1){
      assert.equal(JSON.parse(opts.body).messages[0].content[1].image_url.url,image)
      return Response.json({choices:[{message:{content:'local'}}]})
    }
    if(calls.length===2) return new Response(null,{status:400})
    assert.equal(opts.body.get('deviceId'),'test')
    return Response.json({success:true,answer:'cloud'})
  })
  await import('../background.js')
  const capture=()=>new Promise(resolve=>listener({action:'capture'},{tab},v=>setImmediate(resolve,v)))
  assert.equal((await capture()).answer,'local')
  assert.match((await capture()).error,/400/)
  settings.mode='cloud'
  assert.equal((await capture()).answer,'cloud')
  assert.deepEqual(calls,[defaults.url+'/chat/completions',defaults.url+'/chat/completions',cloud+'/api/upload-image'])
})
