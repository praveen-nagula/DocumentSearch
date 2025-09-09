import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Upload from './pages/Upload.jsx';
import Ask from './pages/Ask.jsx';
import About from './pages/About.jsx';
import Layout from './components/Layout.jsx';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Upload />} />
        <Route path="/ask" element={<Ask />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<div className="text-center py-12">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">Page Not Found</h2>
          <p className="text-slate-600 dark:text-slate-400">The page you're looking for doesn't exist or has been moved.</p>
        </div>} />
      </Routes>
    </Layout>
  );
}
