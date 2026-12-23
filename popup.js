import { defaults, baseURL, models, ask, appearance, instruction, optionOnly } from './provider.mjs'
const $=id=>document.getElementById(id)
let saved=await chrome.storage.local.get(defaults)
let mode=saved.mode
const {auth}=await chrome.storage.session.get('auth')
$('url').value=saved.url
$('model').value=saved.model
$('key').value=auth?.url===saved.url ? auth.key : ''
$(saved.captureMode).checked=true
$(saved.activationMode).checked=true

const controls = Object.keys(appearance(saved))
function displayValues() {
  return appearance(Object.fromEntries(controls.map(id=>[id,$(id).value])))
}
function preview() {
  const {corner,ink,letterSize,inset}=displayValues()
  const [v,h]=corner.split('-')
  $('sample').style.cssText='align-items:'+(v==='top'?'start':'end')+';justify-content:'+(h==='left'?'start':'end')+';padding:'+inset/4+'px'
  $('example').style.cssText='color:'+ink+';font:600 '+letterSize+'px/1 system-ui'
}
for (const id of controls) {
  $(id).value=appearance(saved)[id]
  $(id).oninput=preview
}
preview()

function status(message='',error=false) {
  $('status').textContent=message
  $('status').dataset.error=String(error)
}
function render(editing) {
  const direct=mode==='direct'
  $('direct').setAttribute('aria-pressed',String(direct))
  $('cloud').setAttribute('aria-pressed',String(!direct))
  $('settings').textContent=editing?'Back':'Settings'
  $('settings').setAttribute('aria-expanded',String(editing))
  $('setup').hidden=!editing
  $('work').hidden=editing
  $('endpoint').hidden=!direct
  $('chat').hidden=!direct
  $('destination').textContent=direct ? (editing?'OpenAI-compatible · Chat Completions':'Custom AI · '+(new URL(saved.url).hostname))
    : 'MCQ Cloud · Guest access · Images only'
  $('capture').textContent=saved.captureMode==='snippet'?'Select region':'Send visible tab'
  $('hint').textContent=(direct?'Requires a vision model. ':'Sends image and guest ID to MCQ Cloud. ')+
    (saved.captureMode==='snippet'?'Drag to select. Esc to cancel.':'Includes everything visible in this tab.')
  status()
}
render(mode==='direct' && !saved.model)
$('settings').onclick=()=>{
  if(!$('setup').hidden) { location.reload(); return }
  render(true)
}
for(const id of ['direct','cloud']) $(id).onclick=()=>{
  if(id===mode) return
  mode=id
  $('reply').hidden=true
  render(true)
  status('Save to switch providers.')
}
function changed() {
  $('key').value=''
  $('model').value=''
  $('available').replaceChildren()
  status()
}
$('url').oninput=changed
for(const [id,port] of [['lm',1234],['ollama',11434]]) $(id).onclick=()=>{
  $('url').value='http://127.0.0.1:'+port+'/v1'
  changed()
}
function action(id,work) {
  $(id).onclick=async()=>{
    $(id).disabled=true
    status()
    try { await work() }
    catch { status() }
    finally { $(id).disabled=false }
  }
}
action('load',async()=>{
  status('Checking model list…')
  const url=$('url').value
  const list=await models(url,$('key').value.trim())
  if(url!==$('url').value) return
  $('available').replaceChildren(...list.map(id=>new Option(id,id)))
  if(!list.length) throw Error('No models found. Load one on your server.')
  if(!$('model').value) $('model').value=list[0]
  status(list.length+' models found. Choose a vision model for screenshots.')
})
action('save',async()=>{
  for (const id of ['letterSize','inset','seconds']) {
    if(!$(id).value || !$(id).reportValidity()) return
  }
  const next={...saved,...displayValues(),mode,captureMode:$('fullscreen').checked?'fullscreen':'snippet',
    activationMode:$('tripleclick').checked?'tripleclick':$('ctrlshifta').checked?'ctrlshifta':'manual'}
  if(mode==='direct') {
    next.url=baseURL($('url').value)
    next.model=$('model').value.trim()
    if(!next.model) throw Error('Enter a model ID or load models.')
    await chrome.storage.session.set({auth:{url:next.url,key:$('key').value.trim()}})
    $('url').value=next.url
  }
  await chrome.storage.local.set(next)
  saved=next
  $('reply').hidden=true
  render(false)
  status('Settings saved.')
})
async function activeTab() {
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if(!tab || !/^https?:/.test(tab.url)) throw Error('Open a regular web page first.')
  return tab.id
}
action('selection',async()=>{
  const [selection]=await chrome.scripting.executeScript({
    target:{tabId:await activeTab()},func:()=>window.getSelection().toString()
  })
  if(!selection.result) throw Error('Select text on the page first.')
  $('text').value=selection.result
})
action('send',async()=>{
  const current=saved
  $('reply').hidden=true
  status('Waiting for response… Keep this popup open.')
  const {auth}=await chrome.storage.session.get('auth')
  const question=$('text').value.trim()
  if(!question) { status(); return }
  const result=optionOnly(await ask(current,auth?.url===current.url?auth.key:'',instruction+'\n'+question))
  if(current!==saved || mode!=='direct') return
  $('answer').textContent=result
  $('reply').hidden=!result
  status()
})
action('capture',async()=>{
  const id=await activeTab()
  try { await chrome.tabs.sendMessage(id,{action:'start'}) }
  catch { throw Error('Refresh the page after installing, then try again.') }
  window.close()
})
