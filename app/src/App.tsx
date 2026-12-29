import { useEffect, useState } from 'react'
import { Header, Footer } from './components/Brand'
import Landing from './pages/Landing'
import ToolWorkspace from './pages/ToolWorkspace'
import { findTool } from './lib/tools'
import 'lenis/dist/lenis.css'
import './App.css'

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}
function App() {
  const [hash, setHash] = useState(window.location.hash)
  const reduced = useReducedMotion()
  const tool = hash.startsWith('#tool/') ? findTool(hash.slice(6)) : undefined
  useEffect(() => {
    const onHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (tool) { document.title = tool.name + ' · ZeroUpload'; window.scrollTo({ top: 0, behavior: 'instant' }); return }
    document.title = 'ZeroUpload — Your files. Never our servers.'
    const frame = requestAnimationFrame(() => {
      const activeHash = window.location.hash
      const target = activeHash ? document.getElementById(activeHash.slice(1)) : null
      if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [tool])
  return <><Header/>{tool ? <ToolWorkspace key={tool.id} tool={tool}/> : <Landing reduced={reduced}/>}<Footer/></>
}
export default App
