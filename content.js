let selecting = false
let pending = false
let letter

async function capture(rect) {
  if (pending) return
  pending = true
  letter?.remove()
  try {
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const result = await chrome.runtime.sendMessage({action:'capture',rect})
    if (typeof result?.answer !== 'string' || !/^[A-E]$/.test(result.answer)) return
    const {corner,ink,letterSize,inset,seconds} = result.style
    const [vertical,horizontal] = corner.split('-')
    const node = document.createElement('span')
    node.style.cssText = 'all:initial;position:fixed;z-index:2147483647;pointer-events:none;user-select:none'
    node.style[vertical] = inset+'px'
    node.style[horizontal] = inset+'px'
    node.style.color = ink
    node.style.font = '600 '+letterSize+'px/1 system-ui'
    node.textContent = result.answer
    document.documentElement.append(node)
    letter = node
    setTimeout(()=>node.remove(),seconds*1000)
  } catch {
    // Failed captures never render a message on the page.
  } finally { pending = false }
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
  if(pending || selecting || (trigger!=='manual' && s.activationMode!==trigger)) return
  letter?.remove()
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
