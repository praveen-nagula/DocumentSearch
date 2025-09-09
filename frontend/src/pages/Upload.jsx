import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ingestRecords } from '../services/api';
// Standard build works with Vite when using ?url for the worker file
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min?url';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
// Tailwind styled page (module CSS removed after redesign)

// Configure worker source (bundled by Vite)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

// Simple direct extraction - using more basic approach for better compatibility
async function extractPdfText(arrayBuffer, { onPage }) {
  console.log("[PDF] Starting extraction...");
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  console.log("[PDF] Loaded document with", pdf.numPages, "pages");
  
  let fullText = '';
  const meta = [];
  
  for (let p = 1; p <= pdf.numPages; p++) {
    try {
      const page = await pdf.getPage(p);
      
      // Method 1: Get text via standard extraction
      let pageText = '';
      try {
        const textContent = await page.getTextContent();
        // Try a simpler concatenation approach without filtering
        if (textContent?.items?.length) {
          pageText = textContent.items
            .map(item => item.str || '')
            .join(' ')
            .trim();
          console.log(`[PDF] Page ${p} - Standard extraction: ${pageText.length} chars`);
        }
      } catch (err) {
        console.error(`[PDF] Text extraction error page ${p}:`, err);
      }
      
      const pageMeta = { page: p, length: pageText.length };
      meta.push(pageMeta);
      onPage && onPage(pageMeta);
      
      fullText += pageText + '\n';
    } catch (pageErr) {
      console.error(`[PDF] Failed to process page ${p}:`, pageErr);
      meta.push({ page: p, length: 0, error: pageErr.message });
    }
  }
  
  const text = fullText.trim();
  console.log(`[PDF] Total extracted text: ${text.length} chars`);
  return { text, pageCount: pdf.numPages, meta };
}

async function ocrPdf(arrayBuffer, { onStatus }) {
  onStatus && onStatus('Initializing OCR (this can be slow)...');
  try {
    const { createWorker } = await import('tesseract.js');
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const worker = await createWorker('eng');
    let fullText = '';
    
    for (let p = 1; p <= pdf.numPages; p++) {
      onStatus && onStatus(`OCR page ${p}/${pdf.numPages}...`);
      const page = await pdf.getPage(p);
      const scale = 1.5; // Higher scale for better OCR results
      const viewport = page.getViewport({ scale });
      
      // Create a canvas for rendering
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      // Clear the canvas and render the PDF page
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      await page.render({ 
        canvasContext: ctx, 
        viewport,
        transform: [scale, 0, 0, scale, 0, 0] 
      }).promise;
      
      // Recognize text from the rendered page
      console.log(`[OCR] Processing page ${p}...`);
      const { data: { text } } = await worker.recognize(canvas);
      console.log(`[OCR] Page ${p} result: ${(text || '').length} chars`);
      
      fullText += (text || '').replace(/\s+/g, ' ').trim() + '\n';
    }
    
    await worker.terminate();
    const result = fullText.replace(/\n{2,}/g, '\n').trim();
    console.log(`[OCR] Total extracted: ${result.length} chars`);
    return result;
  } catch (error) {
    console.error('[OCR] Error:', error);
    throw error;
  }
}

async function splitIntoChunks(text, chunkSize = 1000, chunkOverlap = 200) {
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize, chunkOverlap });
  const docs = await splitter.createDocuments([text]);
  return docs.map((d) => d.pageContent);
}

export default function Upload() {
  const [file, setFile] = useState(null);
  const [index, setIndex] = useState('test-index');
  const [namespace, setNamespace] = useState('test-ns');
  const [status, setStatus] = useState('');
  const [pageCount, setPageCount] = useState(null);
  const [chunkStats, setChunkStats] = useState(null); // { total, avgChars, totalChars, estTokens }
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [useOcrFallback, setUseOcrFallback] = useState(false);

  const disabled = useMemo(() => !file || !index || !namespace, [file, index, namespace]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setStatus('Reading PDF...');
    setProgress({ done: 0, total: 0 });
    console.log('[Ingest] Starting ingestion for file:', file.name, 'index:', index, 'namespace:', namespace);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pageMeta = [];
      const { text, pageCount: pages } = await extractPdfText(arrayBuffer, { onPage: (m)=>{ console.log('[PDF] page meta', m); pageMeta.push(m);} });
      setPageCount(pages);
      
      // Debug print a sample of the extracted text
      console.log('[PDF] Text sample (first 100 chars):', text ? text.substring(0, 100) : 'EMPTY');
      
      if (!text) {
        const msg = 'No extractable text found (PDF may be scanned).';
        setStatus(msg);
        toast.error(msg);
        if (useOcrFallback) {
          setStatus('Attempting OCR fallback...');
          try {
            const ocrText = await ocrPdf(arrayBuffer, { onStatus: s => { setStatus(s); } });
            if (!ocrText) {
              setStatus('OCR produced no text.');
              toast.error('OCR produced no text');
              return;
            }
            handleTextReady(ocrText);
            return;
          } catch (ocrErr) {
            console.error('[OCR] error', ocrErr);
            toast.error('OCR failed: ' + (ocrErr.message || 'unknown'));
            return;
          }
        } else {
          return;
        }
      }
      // Heuristic: if all pages have extremely low length (< 10 chars) treat as scanned
      const allShort = pageMeta.length > 0 && pageMeta.every(m => m.length < 10);
      if (allShort && useOcrFallback) {
        setStatus('Detected likely scanned PDF, running OCR...');
        const ocrText = await ocrPdf(arrayBuffer, { onStatus: s => { setStatus(s); } });
        if (!ocrText) {
          setStatus('OCR produced no text.');
          toast.error('OCR produced no text');
          return;
        }
        handleTextReady(ocrText);
        return;
      }
      setStatus('Splitting into chunks...');
  const chunks = await splitIntoChunks(text, 1000, 200);
  const totalChars = chunks.reduce((acc,c)=>acc + c.length,0);
  const avgChars = (totalChars / chunks.length) || 0;
  const estTokens = Math.round(totalChars / 4); // rough heuristic
  setChunkStats({ total: chunks.length, totalChars, avgChars: Math.round(avgChars), estTokens });
      setProgress({ done: 0, total: chunks.length });

  setStatus(`Uploading ${chunks.length} chunks...`);
  console.log('[Ingest] Prepared records, calling API /doc/ingest ...');
  const records = chunks.map((chunk, i) => ({
        id: `${file.name.replace(/\W+/g, '_')}_${i + 1}`,
        metadata: {
          filename: file.name,
          chunk_index: i + 1,
          total_chunks: chunks.length,
          content: chunk
        },
      }));
      await ingestRecords({ index, namespace, records });
  console.log('[Ingest] API call resolved successfully');
      setProgress({ done: chunks.length, total: chunks.length });

      setStatus('Ingestion complete.');
  toast.success('Ingestion complete');
    } catch (err) {
      console.error(err);
      setStatus(err?.response?.data?.error || err.message || 'Upload failed.');
  toast.error(err?.message || 'Ingestion failed');
    }
  };

  function handleTextReady(text) {
    setStatus('Splitting into chunks...');
    (async () => {
      const chunks = await splitIntoChunks(text, 1000, 200);
      const totalChars = chunks.reduce((acc,c)=>acc + c.length,0);
      const avgChars = (totalChars / chunks.length) || 0;
      const estTokens = Math.round(totalChars / 4);
      setChunkStats({ total: chunks.length, totalChars, avgChars: Math.round(avgChars), estTokens });
      setProgress({ done: 0, total: chunks.length });
      setStatus(`Uploading ${chunks.length} chunks...`);
      console.log('[Ingest] Prepared records (OCR fallback flow? ', text.length, 'chars ), calling API /doc/ingest ...');
      const records = chunks.map((chunk, i) => ({
        id: `${file.name.replace(/\W+/g, '_')}_${i + 1}`,
        metadata: { filename: file.name, chunk_index: i + 1, total_chunks: chunks.length, content: chunk }
      }));
      try {
        ingestRecords({ index, namespace, records }).then(()=>{
          setProgress({ done: chunks.length, total: chunks.length });
          setStatus('Ingestion complete.');
          toast.success('Ingestion complete');
        }).catch(err => {
          console.error(err);
          setStatus(err?.response?.data?.error || err.message || 'Upload failed.');
          toast.error(err?.message || 'Ingestion failed');
        });
      } catch (e) {
        console.error(e);
        setStatus(e.message || 'Unexpected error during ingestion');
        toast.error(e.message || 'Unexpected ingestion error');
      }
    })();
  }

  return (
  <div className="w-full mx-auto max-w-3xl">
      <section className="bg-white/70 dark:bg-slate-900/60 backdrop-blur rounded-2xl p-8 shadow-soft border border-slate-200 dark:border-slate-800">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-brand-500">Upload PDF & Ingest</h2>
    <DragAndDrop onFile={setFile} file={file} />
    <form onSubmit={handleUpload} autoComplete="off" className="grid gap-5 mt-6">
          <div>
            <label htmlFor="index" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Index</label>
            <input id="index" value={index} onChange={(e) => setIndex(e.target.value)} placeholder="pinecone index" required className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition" />
          </div>
          <div>
            <label htmlFor="namespace" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Namespace</label>
            <input id="namespace" value={namespace} onChange={(e) => setNamespace(e.target.value)} placeholder="pinecone namespace" required className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition" />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input id="ocr" type="checkbox" checked={useOcrFallback} onChange={e=>setUseOcrFallback(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            <label htmlFor="ocr" className="text-xs text-slate-600 dark:text-slate-300">Enable OCR fallback (slower, for scanned PDFs)</label>
          </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                      {file && <div>Selected: <span className="font-medium">{file.name}</span></div>}
                      {pageCount && <div>Pages: <span className="font-medium">{pageCount}</span></div>}
                      {chunkStats && (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-2">
                          <div>Total Chunks: <span className="font-semibold">{chunkStats.total}</span></div>
                          <div>Total Chars: <span className="font-semibold">{chunkStats.totalChars}</span></div>
                          <div>Avg/Chunk: <span className="font-semibold">{chunkStats.avgChars}</span></div>
                          <div>Est. Tokens: <span className="font-semibold">{chunkStats.estTokens}</span></div>
                        </div>
                      )}
                    </div>
          <button
            type="submit"
            onClick={(e)=>{ if(disabled){ e.preventDefault(); toast.error('Select file and fill fields'); } }}
            disabled={disabled}
            className="inline-flex items-center justify-center rounded-lg bg-brand-600 hover:bg-brand-500 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium text-sm px-5 py-3 transition shadow"
          >
            {disabled ? 'Fill required fields' : 'Ingest'}
          </button>
        </form>
                <div className="mt-8 text-sm text-slate-600 dark:text-slate-300">
          <div className="font-medium">Status: <span className="font-normal">{status}</span></div>
          {progress.total > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1"><span>Progress</span><span>{progress.done}/{progress.total}</span></div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-300" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DragAndDrop({ onFile, file }) {
  const [dragging, setDragging] = useState(false);
  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = (e) => { e.preventDefault(); setDragging(false); };
  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f && f.type === 'application/pdf') onFile(f);
  };
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition ${dragging ? 'border-brand-500 bg-brand-50 dark:bg-slate-800/40' : 'border-slate-300 dark:border-slate-600 bg-slate-50/40 dark:bg-slate-800/20'}`}
    >
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => onFile(e.target.files?.[0] || null)}
        className="absolute inset-0 opacity-0 cursor-pointer"
        aria-label="Upload PDF"
      />
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {file ? <span className="font-medium">{file.name}</span> : 'Drag & drop a PDF here, or click to browse'}
      </p>
    </div>
  );
}
