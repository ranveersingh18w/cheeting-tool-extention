let selecting = false
let toast
function show(text) {
  toast?.remove()
  const box = document.createElement('div')
  box.style.cssText = 'all:initial;position:fixed;right:20px;bottom:20px;max-width:min(420px,80vw);max-height:45vh;overflow:auto;background:#1a1a1a;color:white;padding:16px;border-radius:14px;font:15px/1.5 system-ui;white-space:pre-wrap;overflow-wrap:anywhere;z-index:2147483647;box-shadow:0 8px 28px #0003'
  box.setAttribute('role','status')
  box.textContent = text
  const close = document.createElement('button')
  close.textContent = 'Dismiss'
  close.style.cssText='display:block;margin-top:8px;color:#00ff00;background:transparent;border:0;cursor:pointer'
  close.onclick=()=>box.remove()
  box.append(close)
  document.documentElement.append(box)
  toast=box
}

async function capture(rect) {
  toast?.remove()
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const timer = setTimeout(()=>show('Processing image…'),600)
  try {
    const result = await chrome.runtime.sendMessage({action:'capture',rect})
    show(result.error || result.answer)
  } catch { show('Request interrupted. Reload this page and retry.') }
  finally { clearTimeout(timer) }
}

function selectArea() {
  selecting=true
  const layer=document.createElement('div')
  const box=document.createElement('div')
  layer.style.cssText='all:initial;position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:#00000088;touch-action:none;user-select:none'
  box.style.cssText='all:initial;position:absolute;pointer-events:none;outline:2px solid #00ff00;background:#00ff0022'
  layer.append(box)
  document.documentElement.append(layer)
  let x,y,rect
  function cleanup() {
    layer.remove()
    selecting=false
    document.removeEventListener('keydown',escape,true)
    window.removeEventListener('resize',cleanup)
  }
  function escape(e) { if(e.key==='Escape') cleanup() }
  document.addEventListener('keydown',escape,true)
  window.addEventListener('resize',cleanup)
  layer.onpointerdown=e=>{
    if (!e.isTrusted || e.button!==0) return
    layer.setPointerCapture(e.pointerId)
    x=e.clientX
    y=e.clientY
  }
  layer.onpointermove=e=>{
    if(x===undefined) return
    rect={x:Math.min(x,e.clientX),y:Math.min(y,e.clientY),width:Math.abs(x-e.clientX),
      height:Math.abs(y-e.clientY),vw:innerWidth,vh:innerHeight}
    Object.assign(box.style,{left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px'})
  }
  layer.onpointercancel=cleanup
  layer.onpointerup=e=>{
    if(!e.isTrusted) return
    cleanup()
    if(rect && rect.width>8 && rect.height>8) capture(rect)
  }
}

async function start(trigger) {
  const s=await chrome.storage.local.get({activationMode:'manual',captureMode:'snippet'})
  if(selecting || (trigger!=='manual' && s.activationMode!==trigger)) return
  toast?.remove()
  if(s.captureMode==='fullscreen') capture(null)
  else selectArea()
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(msg.action==='start') { respond(true); start('manual') }
})
document.addEventListener('click',e=>{
  if(e.isTrusted && e.detail===3 && e.button===0 && !selecting) start('tripleclick')
})
document.addEventListener('keydown',e=>{
  if(e.isTrusted && !e.repeat && (e.ctrlKey || e.metaKey) && e.shiftKey && e.code==='KeyA') start('ctrlshifta')
})
