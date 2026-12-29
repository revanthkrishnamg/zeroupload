import { GitBranch } from 'lucide-react'
export function Brand() {
  return <a className="brand" href="#" aria-label="ZeroUpload home">
    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" fill="none">
      <path d="M16 3.5C22.9 3.5 28.5 9.1 28.5 16S22.9 28.5 16 28.5 3.5 22.9 3.5 16 9.1 3.5 16 3.5Z" stroke="currentColor" strokeWidth="2.2"/>
      <path d="M9 22.9 22.9 9M16 9.8h6.2V16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="16" cy="16" r="1.4" fill="currentColor"/>
    </svg>
    <span>Zero<span className="wordmark-secondary">Upload</span><span className="wordmark-dot">.</span></span>
  </a>
}
export function Header() {
  return <header className="header">
    <div className="shell header-inner">
      <Brand/>
      <nav aria-label="Main navigation" className="navigation">
        <a href="#tools">All Tools</a><a href="#how-it-works">How It Works</a><a href="#privacy">Privacy</a>
      </nav>
      <a className="github-link" href="https://github.com/revanthkrishnamg/zeroupload" target="_blank" rel="noreferrer">
        <GitBranch size={17} strokeWidth={1.7}/><span>GitHub</span>
      </a>
    </div>
  </header>
}
export function Footer() {
  return <footer className="footer shell"><Brand/><span>Browser-based file processing.</span><a href="#privacy">Privacy</a></footer>
}
