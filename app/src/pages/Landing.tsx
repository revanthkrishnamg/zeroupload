import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, CircleHelp, FileCheck2, FolderInput, Search, ShieldCheck, Cpu, X } from 'lucide-react'
import { ReactLenis } from 'lenis/react'
import BlurText from '../components/react-bits/BlurText'
import SpotlightCard from '../components/react-bits/SpotlightCard'
import LocalDiagram from '../components/LocalDiagram'
import { categories, tools } from '../lib/tools'
import type { Category } from '../lib/tools'

const description = 'Convert, compress, merge and edit files directly on your device. No uploads. No unnecessary access to your data.'
const steps = [
  { icon: FolderInput, title: 'Choose your files', text: 'Select documents or images directly from your device.' },
  { icon: Cpu, title: 'Process in your browser', text: 'The local engine transforms your files without a file upload.' },
  { icon: FileCheck2, title: 'Download the result', text: 'Save the finished files. Your originals remain unchanged.' },
]
export default function Landing({ reduced }: { reduced: boolean }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('All tools')
  const results = useMemo(() => tools.filter(tool =>
    (category === 'All tools' || tool.tags.includes(category)) &&
    (tool.name + ' ' + tool.description + ' ' + tool.formats).toLowerCase().includes(query.trim().toLowerCase())
  ), [category, query])
  return <>
    {!reduced && <ReactLenis root options={{ lerp: .12, anchors: true }}/>}
    <main>
      <section className="hero shell">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="status-dot"/> PRIVATE BY DEFAULT</div>
          <h1>Your files.<br/>Never our servers.</h1>
          {reduced ? <p className="hero-description">{description}</p> : <BlurText className="hero-description" text={description} delay={24} animateBy="words" direction="bottom" distance={9} blur={4} stepDuration={.25}/>}
          <div className="hero-actions"><a className="button primary" href="#tools">Explore all tools <ArrowDown size={17}/></a><a href="#how-it-works" className="plain-link">How it works <ArrowUpRight size={15}/></a></div>
        </div>
        <LocalDiagram/>
      </section>
      <section className="tool-directory shell" id="tools" aria-labelledby="tools-title">
        <div className="section-heading"><div><h2 id="tools-title">The toolkit.</h2><p>Everyday file operations, without the upload.</p></div><span className="mono directory-count">{tools.length} AVAILABLE TOOLS</span></div>
        <div className="directory-controls">
          <div className="categories" aria-label="Tool categories">
            {categories.map(item => <button key={item} className={category === item ? 'selected' : ''} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <div className="search"><Search size={17}/><input aria-label="Search tools" placeholder="Find a tool..." value={query} onChange={e => setQuery(e.target.value)}/>{query && <button className="icon-button" aria-label="Clear search" onClick={() => setQuery('')}><X size={15}/></button>}</div>
        </div>
        <div className="tool-grid" aria-live="polite">
          {results.map(({ id, name, description, icon: Icon, formats }) => <a className="tool-card" href={'#tool/' + id} key={id}>
            <Icon className="tool-icon" size={25} strokeWidth={1.55}/><div className="tool-card-content"><h3>{name}</h3><p>{description}</p><span className="mono tool-format">{formats}</span></div><ArrowRight className="tool-arrow" size={18} strokeWidth={1.6}/>
          </a>)}
          {!results.length && <div className="empty-search"><CircleHelp size={24}/><p>No tools match your search.</p><button className="button secondary" onClick={() => { setQuery(''); setCategory('All tools') }}>Reset filters</button></div>}
        </div>
      </section>
      <section className="how-section shell" id="how-it-works">
        <div className="section-heading"><div><h2>From file to finished.</h2><p>Three steps, all on your device.</p></div></div>
        <div className="steps">{steps.map(({ icon: Icon, title, text }) => <div className="step" key={title}><Icon size={26} strokeWidth={1.55}/><h3>{title}</h3><p>{text}</p></div>)}</div>
      </section>
      <section id="privacy" className="privacy-section shell">
        {reduced ? <div className="privacy-panel"><PrivacyContent/></div> : <SpotlightCard className="privacy-panel" spotlightColor="#ffffff" intensity={.045} borderGlow={.08} spotlightSize={220} grain={0}><PrivacyContent/></SpotlightCard>}
      </section>
    </main>
  </>
}
function PrivacyContent() { return <><div className="privacy-title"><ShieldCheck size={30} strokeWidth={1.55}/><h2>Your privacy is<br/>not a feature toggle.</h2><p>ZeroUpload processes selected documents and images using code running in your own browser.</p></div><div className="privacy-details"><div><Check size={17}/> No file-upload endpoints</div><div><Check size={17}/> No account required</div><div><Check size={17}/> No analytics or tracking scripts</div><a href="https://github.com/revanthkrishnamg/zeroupload" target="_blank" rel="noreferrer">Inspect the source <ArrowUpRight size={15}/></a></div></> }
