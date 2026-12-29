import { File, FileCheck2, Cpu, Lock, Monitor, ArrowRight } from 'lucide-react'

export default function LocalDiagram() {
  return <div className="local-diagram" role="img" aria-label="Input files move through a processing engine within your browser and become output files. No document travels to a server.">
    <div className="diagram-top"><div className="window-dots"><i/><i/><i/></div><span><Monitor size={13}/> YOUR DEVICE</span><Lock size={14}/></div>
    <div className="diagram-canvas">
      <div className="device-boundary">
        <div className="diagram-caption"><span className="status-dot"/> LOCAL BROWSER SESSION</div>
        <div className="diagram-flow">
          <div className="diagram-node"><div className="diagram-icon"><File size={27} strokeWidth={1.5}/><span>PDF</span></div><small>Input file</small></div>
          <div className="diagram-wire"><span/><ArrowRight size={13}/></div>
          <div className="diagram-node"><div className="diagram-icon engine-icon"><Cpu size={35} strokeWidth={1.35}/></div><small>Process</small></div>
          <div className="diagram-wire"><span/><ArrowRight size={13}/></div>
          <div className="diagram-node"><div className="diagram-icon output-icon"><FileCheck2 size={30} strokeWidth={1.5}/></div><small>Output file</small></div>
        </div>
        <div className="diagram-status"><Lock size={13}/> Contents stay on this device</div>
      </div>
    </div>
    <div className="diagram-footer"><span>FILE TRANSFER</span><strong>NONE</strong><span className="local-indicator"><span className="status-dot"/> Local processing</span></div>
  </div>
}
