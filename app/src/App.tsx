import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { ReactLenis } from "lenis/react";
import {
  ArrowDown, ArrowDownToLine, ArrowLeftRight, ArrowRight, ArrowUp,
  ChevronRight, FileImage, FileStack, FileText, ImageDown, LockKeyhole,
  Maximize2, Plus, RotateCw, Scissors, ShieldCheck, UploadCloud, X,
} from "lucide-react";
import BlurText from "./components/react-bits/BlurText";
import SpotlightCard from "./components/react-bits/SpotlightCard";
import "lenis/dist/lenis.css";
import "./App.css";

type SelectedFile = { id: string; file: File };

const tools = [
  { title: "Merge PDF", description: "Combine documents into one PDF.", icon: FileStack, active: true },
  { title: "Split PDF", description: "Extract the pages you need.", icon: Scissors },
  { title: "Organise PDF", description: "Rearrange and rotate pages.", icon: RotateCw },
  { title: "Image to PDF", description: "Turn images into a document.", icon: FileImage },
  { title: "PDF to Image", description: "Export pages as image files.", icon: FileText },
  { title: "Compress Image", description: "Reduce image file sizes.", icon: ImageDown },
  { title: "Convert Image", description: "Change image file formats.", icon: ArrowLeftRight },
  { title: "Resize Image", description: "Set the dimensions you need.", icon: Maximize2 },
];

function formatSize(bytes: number) {
  if (bytes >= 1_000_000) return (bytes / 1_000_000).toFixed(2) + " MB";
  if (bytes >= 1_000) return (bytes / 1_000).toFixed(1) + " KB";
  return bytes + " B";
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setReduced(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

function App() {
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const reducedMotion = useReducedMotion();

  function addFiles(incoming: File[]) {
    if (!incoming.length) return;
    const accepted = incoming.filter((file) =>
      file.name.toLowerCase().endsWith(".pdf") &&
      (!file.type || file.type === "application/pdf")
    );
    const rejectedCount = incoming.length - accepted.length;

    setError(rejectedCount ? "Only PDF files can be selected." : "");
    const newFiles = accepted.map((file) => ({
      id: String(nextId.current++),
      file,
    }));
    setFiles((previous) => [...previous, ...newFiles]);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.currentTarget.files ?? []));
    event.currentTarget.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  }

  function removeFile(id: string) {
    setFiles((previous) => previous.filter((item) => item.id !== id));
  }

  function moveFile(index: number, direction: -1 | 1) {
    setFiles((previous) => {
      const next = index + direction;
      if (next < 0 || next >= previous.length) return previous;
      const result = [...previous];
      [result[index], result[next]] = [result[next], result[index]];
      return result;
    });
  }

  const totalSize = files.reduce((sum, item) => sum + item.file.size, 0);

  return (
    <>
      {!reducedMotion && <ReactLenis root options={{ lerp: 0.12, anchors: true }} />}

      <header className="header">
        <div className="shell header-inner">
          <a className="brand" href="#" aria-label="ZeroUpload home">
            <span className="brand-mark"><LockKeyhole size={19} strokeWidth={2.5} /></span>
            <span>Zero<span className="brand-accent">Upload</span></span>
          </a>
          <nav className="navigation" aria-label="Main navigation">
            <a href="#tools">Tools</a>
            <a href="#privacy">Privacy</a>
          </nav>
          <a href="#workspace" className="header-action">
            Open workspace <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </header>

      <main>
        <section className="hero shell">
          <div className="hero-copy">
            <div className="eyebrow"><span className="status-dot" /> A privacy-first file toolkit</div>
            <h1 className="hero-title">
              <span>Work with files.</span>
              <span className="accent-title">Keep them yours.</span>
            </h1>
            {reducedMotion ? (
              <p className="hero-description">Merge and organise documents directly in your browser. No account, no document uploads.</p>
            ) : (
              <BlurText
                text="Merge and organise documents directly in your browser. No account, no document uploads."
                animateBy="words"
                delay={42}
                direction="bottom"
                className="hero-description"
              />
            )}
            <a className="text-link" href="#tools">Explore the toolkit <ArrowDown size={16} /></a>
          </div>

          <section className="workspace" id="workspace" aria-labelledby="workspace-title">
            <div className="workspace-heading">
              <div className="tool-symbol"><FileStack size={25} strokeWidth={1.65} /></div>
              <div>
                <h2 id="workspace-title">Merge PDF</h2>
                <p>Combine files in the order you choose.</p>
              </div>
            </div>

            <input
              ref={inputRef}
              className="hidden-file-input"
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={handleFileChange}
              aria-label="Select PDF files"
            />

            <div
              className={`dropzone ${dragging ? "is-dragging" : ""} ${files.length ? "compact" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
              }}
              onDrop={handleDrop}
            >
              <div className="upload-icon"><UploadCloud size={28} strokeWidth={1.5} /></div>
              <div className="drop-copy">
                <strong>{dragging ? "Drop to add files" : files.length ? "Add more PDFs" : "Drop your PDFs here"}</strong>
                <span>or browse files from your device</span>
              </div>
              <button type="button" className="primary-button" onClick={() => inputRef.current?.click()}>
                <Plus size={18} /> {files.length ? "Add files" : "Select PDF files"}
              </button>
              {!files.length && <span className="format-hint">PDF documents · Multiple files supported</span>}
            </div>

            {error && <p role="alert" className="error-message">{error}</p>}

            {files.length > 0 && (
              <div className="selection">
                <div className="selection-heading">
                  <span><strong>{files.length} {files.length === 1 ? "file" : "files"}</strong> · {formatSize(totalSize)}</span>
                  <button className="subtle-button" type="button" onClick={() => { setFiles([]); setError(""); }}>Clear all</button>
                </div>
                <ul className="file-list">
                  {files.map(({ id, file }, index) => (
                    <li key={id} className="file-row">
                      <div className="file-icon"><FileText size={20} strokeWidth={1.6} /></div>
                      <div className="file-info">
                        <span title={file.name}>{file.name}</span>
                        <small>{formatSize(file.size)}</small>
                      </div>
                      <div className="file-actions">
                        <button type="button" title="Move up" aria-label={`Move ${file.name} up`} disabled={index === 0} onClick={() => moveFile(index, -1)}><ArrowUp size={16} /></button>
                        <button type="button" title="Move down" aria-label={`Move ${file.name} down`} disabled={index === files.length - 1} onClick={() => moveFile(index, 1)}><ArrowDown size={16} /></button>
                        <button type="button" title="Remove" aria-label={`Remove ${file.name}`} onClick={() => removeFile(id)}><X size={17} /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="workspace-bottom">
              <button className="merge-button" type="button" disabled>
                <ArrowDownToLine size={18} /> Merge {files.length > 1 ? files.length + " PDFs" : "PDFs"}
              </button>
              <p className="workspace-note">
                {files.length < 2 ? "Select at least two PDFs. Merging is not implemented yet." : "Files are ready. The merging engine is the next development step."}
              </p>
            </div>
            <div className="workspace-privacy"><ShieldCheck size={16} /> File selection stays in your browser.</div>
          </section>
        </section>

        <section className="tools-section shell" id="tools" aria-labelledby="tools-title">
          <div className="section-header">
            <div><h2 id="tools-title">Your file toolkit.</h2><p>One place for everyday document tasks.</p></div>
            <span className="count-label">8 tools planned</span>
          </div>
          <div className="tool-grid">
            {tools.map(({ title, description, icon: Icon, active }) => (
              <SpotlightCard key={title} className={`tool-card ${active ? "tool-current" : ""}`} spotlightColor="rgba(115, 241, 193, 0.10)">
                <div className="tool-card-top">
                  <span className="card-icon"><Icon size={22} strokeWidth={1.75} /></span>
                  {active ? <span className="tool-status current-status">In development</span> : <span className="tool-status">Planned</span>}
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                {active && <a href="#workspace" className="tool-link">Open workspace <ChevronRight size={15} /></a>}
              </SpotlightCard>
            ))}
          </div>
        </section>

        <section className="privacy-section shell" id="privacy">
          <div className="privacy-panel">
            <div className="privacy-icon"><ShieldCheck size={34} strokeWidth={1.4} /></div>
            <div>
              <h2>Privacy is the starting point.</h2>
              <p>Files selected in this prototype stay in your browser. ZeroUpload is being designed to process documents locally, without requiring an account or a document upload.</p>
            </div>
            <a className="text-link" href="#workspace">Back to workspace <ArrowUp size={16} /></a>
          </div>
        </section>
      </main>

      <footer className="footer shell">
        <span className="footer-brand">ZeroUpload</span>
        <span>Privacy-first by design · Early development</span>
      </footer>
    </>
  );
}

export default App;
