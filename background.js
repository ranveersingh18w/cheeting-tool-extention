import { defaults, baseURL, ask, upload, cropBox, instruction, optionOnly, appearance } from './provider.mjs'

let busy = false
async function capture(tab, rect) {
  const s = await chrome.storage.local.get(defaults)
  if (s.mode === 'direct' && !s.model) throw Error('Set a model in the popup.')
  const [active] = await chrome.tabs.query({active:true,windowId:tab.windowId})
  if (active?.id !== tab.id) throw Error('Tab changed. Try again.')
  let image = await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'})
  const [after] = await chrome.tabs.query({active:true,windowId:tab.windowId})
  if (after?.id !== tab.id || after.url !== tab.url) throw Error('Page changed. Try again.')
  if (rect) {
    const bitmap = await createImageBitmap(await (await fetch(image)).blob())
    try {
      const [x,y,w,h] = cropBox(rect,bitmap.width,bitmap.height)
      const canvas = new OffscreenCanvas(w,h)
      canvas.getContext('2d').drawImage(bitmap,x,y,w,h,0,0,w,h)
      const blob = await canvas.convertToBlob({type:'image/png'})
      image = await new Promise((resolve,reject)=>{
        const reader = new FileReader()
        reader.onload = ()=>resolve(reader.result)
        reader.onerror = ()=>reject(Error('Cannot read selection.'))
        reader.readAsDataURL(blob)
      })
    } finally { bitmap.close() }
  }
  if (s.mode === 'cloud') {
    let {guestId} = await chrome.storage.local.get('guestId')
    if (!guestId) {
      guestId = crypto.randomUUID()
      await chrome.storage.local.set({guestId})
    }
    return {answer:optionOnly(await upload(await (await fetch(image)).blob(),guestId)),style:appearance(s)}
  }
  const {auth} = await chrome.storage.session.get('auth')
  const answer = await ask(s,auth?.url === baseURL(s.url) ? auth.key : '',instruction,image)
  return {answer:optionOnly(answer),style:appearance(s)}
}

chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if (!sender.tab || msg.action !== 'capture') return
  if (busy) { respond({answer:''}); return }
  busy=true
  capture(sender.tab,msg.rect).then(respond,()=>respond({answer:''}))
    .finally(()=>{busy=false})
  return true
})
