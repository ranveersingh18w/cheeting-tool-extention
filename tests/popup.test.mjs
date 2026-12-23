import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('popup loads models, sends text, clears key on URL change and switches to cloud',async t=>{
  const html=fs.readFileSync('popup.html','utf8')
  const elements=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{
    value:'',style:{},reportValidity(){return true},dataset:{},setAttribute(){},replaceChildren(){}
  }]))
  globalThis.document={getElementById:id=>elements[id]}
  globalThis.Option=class {}
  const store=()=>({data:{},async get(k){return {...(typeof k==='object'?k:{}),...this.data}},async set(data){Object.assign(this.data,data)}})
  globalThis.chrome={storage:{session:store(),local:store()}}
  const f=t.mock.method(globalThis,'fetch',async url=>Response.json(url.endsWith('/models')?
    {data:[{id:'vision'}]}:{choices:[{message:{content:'E'}}]}))
  await import('../popup.js')
  assert.equal(elements.setup.hidden,false)
  elements.ollama.onclick()
  elements.key.value='mock'
  await elements.load.onclick()
  assert.equal(elements.model.value,'vision')
  await elements.save.onclick()
  elements.text.value='hello'
  await elements.send.onclick()
  assert.equal(elements.answer.textContent,'E')
  assert.equal(f.mock.calls[1].arguments[0],'http://127.0.0.1:11434/v1/chat/completions')
  assert.equal(f.mock.calls[1].arguments[1].headers.Authorization,'Bearer mock')
  elements.settings.onclick()
  elements.lm.onclick()
  assert.equal(elements.key.value,'')
  elements.model.value='new'
  await elements.save.onclick()
  await elements.send.onclick()
  assert.equal(f.mock.calls[2].arguments[1].headers.Authorization,undefined)
  elements.cloud.onclick()
  await elements.save.onclick()
  assert.equal(elements.chat.hidden,true)
  assert.equal(chrome.storage.local.data.mode,'cloud')
  assert.equal(f.mock.calls.length,3)
})
