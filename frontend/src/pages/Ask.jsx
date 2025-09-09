import React, { useState, useEffect } from 'react';
import { askQuestion, askQuestionStream } from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { ClipboardIcon, CheckIcon } from '@heroicons/react/24/outline';

export default function Ask() {
  const [index, setIndex] = useState(() => localStorage.getItem('last_index') || 'test-index');
  const [namespace, setNamespace] = useState(() => localStorage.getItem('last_namespace') || 'test-ns');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [sources, setSources] = useState([]);
  const [history, setHistory] = useState([]); // { q, a, sources, t }
  const [copiedId, setCopiedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('qa_history') || '[]');
      if (Array.isArray(stored)) setHistory(stored);
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem('qa_history', JSON.stringify(history.slice(0,50)));
  }, [history]);

  useEffect(() => { localStorage.setItem('last_index', index); }, [index]);
  useEffect(() => { localStorage.setItem('last_namespace', namespace); }, [namespace]);

  const onAsk = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStreaming(true);
    setAnswer('');
    setSources([]);
    setUsage(null);
    setError(null);
    try {
      let latestAnswer = '';
      await askQuestionStream({ index, namespace, query: question }, {
        onToken: (token) => {
          // Process the token to ensure proper spacing and formatting
          let processedToken = token;
          
          // Only add space if needed and not at the beginning of a sentence
          if (!processedToken.endsWith(' ') && 
              !processedToken.endsWith('\n') && 
              !processedToken.match(/^[.,;:!?)]/)) {
            processedToken += ' ';
          }
          
          latestAnswer += processedToken;
          setAnswer(a => a + processedToken);
        },
        onDone: (srcs) => {
          setSources(srcs);
          setStreaming(false);
          setHistory(prev => [{ q: question, a: latestAnswer, t: Date.now(), sources: srcs }, ...prev.slice(0, 49)]);
          toast.success('Answer ready');
        },
        onError: (errMsg) => {
          toast.error(errMsg);
          setStreaming(false);
          setError(errMsg);
        }
      });
    } catch (err) {
      toast.error(err?.message || 'Failed to ask');
      setStreaming(false);
      setError(err?.message || 'Failed to ask');
    } finally {
      setLoading(false);
    }
  };

  const tokenSummary = (text) => `${text.trim().split(/\s+/).length} words`;

  const copySource = (id, content) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
      toast.success('Copied chunk');
    });
  };

  return (
    <div className="w-full mx-auto max-w-6xl flex gap-6">
      <aside className="hidden md:flex w-72 flex-col gap-4 p-4 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 h-fit sticky top-4 self-start">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 tracking-wide">History</h3>
        <ul className="space-y-3 text-sm">
          {history.length === 0 && <li className="text-slate-400">No questions yet.</li>}
          {history.map(h => (
            <li key={h.t} className="group cursor-pointer" onClick={() => { setQuestion(h.q); setAnswer(h.a); setSources(h.sources || []); }}>
              <div className="line-clamp-2 font-medium text-slate-700 dark:text-slate-200 group-hover:text-brand-600">{h.q}</div>
              <div className="text-xs text-slate-400 mt-0.5">{new Date(h.t).toLocaleTimeString()}</div>
            </li>
          ))}
        </ul>
      </aside>
      <section className="flex-1 bg-white/70 dark:bg-slate-900/60 backdrop-blur rounded-2xl p-8 shadow-soft border border-slate-200 dark:border-slate-800">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-brand-500">Ask a Question</h2>
        <div className="flex gap-3 mb-4">
          <button onClick={() => {
            const blob = new Blob([JSON.stringify(history,null,2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'qa_history.json';
            a.click();
            toast.success('History exported');
          }} className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 text-xs font-medium hover:bg-slate-300 dark:hover:bg-slate-600">Export History</button>
          <label className="px-3 py-1.5 rounded bg-slate-200 dark:bg-slate-700 text-xs font-medium hover:bg-slate-300 dark:hover:bg-slate-600 cursor-pointer">Import
            <input type="file" accept="application/json" className="hidden" onChange={(e)=>{
              const f = e.target.files?.[0];
              if(!f) return; const reader = new FileReader();
              reader.onload = () => { try { const data = JSON.parse(reader.result); if(Array.isArray(data)){ setHistory(data); toast.success('History imported'); } else { toast.error('Invalid file'); } } catch { toast.error('Parse error'); } };
              reader.readAsText(f);
            }} />
          </label>
          {history.length>0 && <button onClick={()=>{ if(confirm('Clear history?')) { setHistory([]); toast('History cleared'); } }} className="px-3 py-1.5 rounded bg-red-500 text-white text-xs font-medium hover:bg-red-400">Clear</button>}
        </div>
        <form onSubmit={onAsk} autoComplete="off" className="grid gap-5">
          <div>
            <label htmlFor="index" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Index</label>
            <input id="index" value={index} onChange={(e) => setIndex(e.target.value)} placeholder="Enter index name" required className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition" />
          </div>
          <div>
            <label htmlFor="namespace" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Namespace</label>
            <input id="namespace" value={namespace} onChange={(e) => setNamespace(e.target.value)} placeholder="Enter namespace" required className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition" />
          </div>
          <div>
            <label htmlFor="question" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Question</label>
            <input id="question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Type your question..." required className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition" />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={!question || !index || !namespace || loading} className="inline-flex items-center justify-center rounded-lg bg-brand-600 hover:bg-brand-500 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium text-sm px-5 py-3 transition shadow">
              {loading ? 'Asking...' : 'Ask'}
            </button>
            {answer && !streaming && <span className="text-xs text-slate-400">{tokenSummary(answer)}</span>}
          </div>
        </form>
        <div className="mt-8 space-y-8">
          <div>
            <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 tracking-wide mb-2">Answer</h3>
            <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 text-sm leading-relaxed min-h-[120px] whitespace-pre-wrap text-slate-700 dark:text-slate-200">
              {answer || (streaming ? <SkeletonLines /> : <span className="text-slate-400">No answer yet.</span>)}
              {streaming && <div className="absolute bottom-2 right-3 flex gap-1">
                <span className="w-2 h-2 bg-brand-500 rounded-full animate-ping" />
                <span className="text-xs text-brand-600">Streaming...</span>
              </div>}
              {error && !streaming && (
                <div className="mt-3 p-2 text-xs rounded bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 flex items-center justify-between">
                  <span>{error}</span>
                  <button onClick={onAsk} className="ml-3 px-2 py-1 rounded bg-red-600 text-white text-[10px] hover:bg-red-500">Retry</button>
                </div>
              )}
            </div>
            {usage && (
              <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex gap-4">
                {usage.prompt_tokens !== undefined && <span>Prompt: {usage.prompt_tokens}</span>}
                {usage.completion_tokens !== undefined && <span>Completion: {usage.completion_tokens}</span>}
                {usage.total_tokens !== undefined && <span>Total: {usage.total_tokens}</span>}
              </div>
            )}
          </div>
          {sources.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 tracking-wide mb-2">Top Sources</h3>
              <ul className="space-y-4">
                {sources.map(src => (
                  <li key={src.id} className="group rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-4 hover:shadow transition">
                    <div className="flex justify-between items-start gap-3 mb-2">
                      <div className="text-xs font-semibold text-brand-600">{src.filename || 'File'} • chunk {src.chunk_index}</div>
                      <button onClick={() => copySource(src.id, src.content || '')} className="p-1 rounded-md border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition" aria-label="Copy chunk">
                        {copiedId === src.id ? <CheckIcon className="h-4 w-4 text-green-500" /> : <ClipboardIcon className="h-4 w-4 text-slate-500" />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-5 whitespace-pre-wrap">{src.content}</p>
                    <div className="mt-2 text-[10px] uppercase tracking-wide text-slate-400">Score: {src.score?.toFixed(4)}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <Toaster position="bottom-right" />
      </section>
    </div>
  );
}

function SkeletonLines() {
  return (
    <div className="space-y-2 animate-pulse">
      <div className="h-3 rounded bg-slate-300/60 dark:bg-slate-600 w-5/6" />
      <div className="h-3 rounded bg-slate-300/60 dark:bg-slate-600 w-3/4" />
      <div className="h-3 rounded bg-slate-300/60 dark:bg-slate-600 w-1/2" />
    </div>
  );
}
