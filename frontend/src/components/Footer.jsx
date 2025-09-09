import React from 'react';

export default function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-slate-200 dark:border-slate-800 py-6 text-center">
      <div className="flex flex-col items-center justify-center space-y-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Built with Pinecone + OpenAI • {new Date().getFullYear()}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Developed by <a href="https://github.com/praveen-nagula" className="text-brand-600 hover:text-brand-700 transition-colors" target="_blank" rel="noopener noreferrer">Praveen Nagula</a>
        </p>
      </div>
    </footer>
  );
}
