import { parseWays } from './nearby'
self.onmessage = ({data}) => {
  try { self.postMessage({roads:parseWays(new TextDecoder().decode(data.bytes),data.area)}) }
  catch { self.postMessage({error:true}) }
}
