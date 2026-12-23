import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'

test('page renders one letter, removes it on time and never displays an error',async()=>{
  let response, timer
  const nodes=[]
  const context=vm.createContext({
    chrome:{runtime:{onMessage:{addListener(){}},sendMessage:async()=>response}},
    requestAnimationFrame:callback=>callback(),
    document:{addEventListener(){},documentElement:{append:n=>nodes.push(n)},
      createElement:tag=>({tag,style:{},remove(){nodes.splice(nodes.indexOf(this),1)}})},
    setTimeout:(fn,ms)=>{timer={fn,ms}}
  })
  vm.runInContext(fs.readFileSync('content.js','utf8'),context)
  for(const invalid of [null,{error:'Offline'},{answer:'B or C'},{answer:'Explanation'}]){
    response=invalid
    await context.capture(null)
    assert.equal(nodes.length,0)
  }
  response={answer:'E',style:{corner:'bottom-right',inset:12,ink:'#ffcc00',letterSize:24,seconds:4}}
  await context.capture(null)
  assert.equal(nodes.length,1)
  assert.equal(nodes[0].textContent,'E')
  assert.equal(nodes[0].style.bottom,'12px')
  assert.equal(nodes[0].style.right,'12px')
  assert.equal(nodes[0].style.color,'#ffcc00')
  assert.equal(timer.ms,4000)
  timer.fn()
  assert.equal(nodes.length,0)
})
