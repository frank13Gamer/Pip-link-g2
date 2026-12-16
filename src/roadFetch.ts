import RoadWorker from './roadWorker?worker'
import { endpoints, roadQuery, timeoutMs, type Area, type Nearby } from './nearby'
import type {Street} from './streets'

async function decode(response:Response,area:Area,signal:AbortSignal) {
  const reader=response.body?.getReader()
  if (!reader) throw Error()
  const chunks:Uint8Array[]=[]
  let length=0
  while (true) {
    const {done,value}=await reader.read()
    if (done) break
    length+=value.length
    if (length>6000000) { await reader.cancel(); throw Error() }
    chunks.push(value)
  }
  const bytes=new Uint8Array(length)
  let offset=0
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
  if (signal.aborted) throw Error()
  const worker=new RoadWorker()
  try {
    return await new Promise<Street[]>((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(Error()),{once:true})
      worker.onerror=()=>reject(Error())
      worker.onmessage=({data})=>data.error ? reject(Error()) : resolve(data.roads)
      worker.postMessage({bytes:bytes.buffer,area},[bytes.buffer])
    })
  } finally { worker.terminate() }
}

export async function fetchRoads(cache:Nearby,area:Area,ticket:AbortController) {
  const timer=setTimeout(()=>ticket.abort(),timeoutMs)
  let reason='NETWORK UNAVAILABLE'
  try {
    if (!endpoints.some(endpoint=>endpoint===area.endpoint)) throw Error()
    const response=await fetch(area.endpoint+'/api/interpreter',{
      method:'POST',body:new URLSearchParams({data:roadQuery(area)}),
      signal:ticket.signal,cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'
    })
    if (!response.ok) {
      const header=response.headers.get('Retry-After') || ''
      const retry=Number(header)*1000 || Date.parse(header)-Date.now() || 0
      const message=response.status===429 ? 'THROTTLED' : response.status>=500 ? 'OVERPASS BUSY' : 'REQUEST REJECTED'
      return cache.finish(ticket,Date.now(),undefined,message,retry)
    }
    reason='ROAD DATA ERROR'
    const roads=await decode(response,area,ticket.signal)
    return cache.finish(ticket,Date.now(),roads)
  } catch {
    return cache.finish(ticket,Date.now(),undefined,ticket.signal.aborted?'TIMEOUT':reason)
  } finally { clearTimeout(timer) }
}
