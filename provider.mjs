export const cloud = 'https://examcracker.vercel.app'
export const defaults = {
  mode:'direct', url:'http://127.0.0.1:1234/v1', model:'',
  captureMode:'snippet', activationMode:'manual',
  corner:'top-left', ink:'#5bd68a', letterSize:32, inset:20, seconds:2
}

export function baseURL(value) {
  let url
  try { url = new URL(value.trim()) } catch { throw Error('Enter a valid base URL.') }
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
  if (url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' || (local && url.protocol === 'http:'))) {
    throw Error('Use HTTPS or HTTP on localhost. Remove credentials, query and fragment.')
  }
  let path = url.pathname.replace(/\/+$/, '').replace(/\/(chat\/completions|models)$/, '')
  return url.origin + (path || '/v1')
}

async function request(url, key, body, timeout = 90000) {
  const headers = {}
  if (key) headers.Authorization = 'Bearer ' + key
  if (typeof body === 'string') headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch(url, { method: body ? 'POST' : 'GET', body, headers,
      redirect:'error', credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(timeout) })
  } catch (e) {
    throw Error(e.name === 'TimeoutError' ? 'Request timed out.' : 'Cannot reach server. Check URL, server and browser permissions.')
  }
  if (!response.ok) throw Error('HTTP ' + response.status + ' · Check access, endpoint and model support.')
  try { return await response.json() } catch { throw Error('Expected a JSON API response.') }
}

export async function models(url, key) {
  const result = await request(baseURL(url) + '/models', key, undefined, 8000)
  if (!Array.isArray(result.data)) throw Error('No model list. Enter a model ID manually.')
  const ids = result.data.map(m=>m?.id).filter(id=>typeof id === 'string' && id)
  const chat = ids.filter(id=>!/(^|[\/_.:-])embed(ding)?s?([\/_.:-]|$)/i.test(id))
  if (ids.length && !chat.length) throw Error('Only embedding models found. Load a vision model for screenshots.')
  return chat
}

export async function ask(settings, key, text, image) {
  if (settings.mode !== 'direct') throw Error('Choose a compatible endpoint for text.')
  const model = settings.model.trim()
  if (!model) throw Error('Choose a model first.')
  if (!text.trim()) throw Error('Enter a message.')
  const content = image ? [{type:'text',text},{type:'image_url',image_url:{url:image}}] : text
  const result = await request(baseURL(settings.url)+'/chat/completions', key,
    JSON.stringify({model, messages:[{role:'user',content}],stream:false}))
  const answer = result.choices?.[0]?.message?.content
  if (typeof answer !== 'string' || !answer.trim()) throw Error('No text in the model response.')
  return answer.trim()
}

export async function upload(blob, deviceId) {
  const body = new FormData()
  body.append('image',blob,'capture.png')
  body.append('deviceId',deviceId)
  const result = await request(cloud+'/api/upload-image','',body)
  if (!result.success || typeof result.answer !== 'string' || !result.answer.trim()) throw Error('Cloud returned no answer.')
  return result.answer
}

export function cropBox(r,w,h) {
  if (![r.x,r.y,r.width,r.height,r.vw,r.vh,w,h].every(Number.isFinite) ||
      r.x<0 || r.y<0 || r.width<1 || r.height<1 || r.vw<=0 || r.vh<=0 ||
      r.x+r.width>r.vw || r.y+r.height>r.vh) throw Error('Invalid selection. Select again.')
  const x=Math.floor(r.x*w/r.vw), y=Math.floor(r.y*h/r.vh)
  return [x,y,Math.ceil((r.x+r.width)*w/r.vw)-x,Math.ceil((r.y+r.height)*h/r.vh)-y]
}

export const instruction = 'Choose the correct option. Return exactly one letter A, B, C, D or E. No explanation or punctuation.'
export function optionOnly(value) {
  const letter = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return /^[A-E]$/.test(letter) ? letter : ''
}

export function appearance(values) {
  const bounded = (key,min,max) => {
    const n = Number(values[key])
    return Number.isInteger(n) && n>=min && n<=max ? n : defaults[key]
  }
  return {
    corner:['top-left','top-right','bottom-left','bottom-right'].includes(values.corner) ? values.corner : defaults.corner,
    ink:/^#[a-f0-9]{6}$/i.test(values.ink) ? values.ink : defaults.ink,
    letterSize:bounded('letterSize',12,80),
    inset:bounded('inset',0,100),
    seconds:bounded('seconds',1,30)
  }
}
