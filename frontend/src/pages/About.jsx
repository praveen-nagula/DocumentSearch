import React from 'react';

const AboutPage = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-brand-600 mb-6">About Document Search</h1>
      
      <section className="mb-10">
        <h2 className="text-2xl font-semibold mb-3 text-slate-800 dark:text-slate-200">Project Overview</h2>
        <p className="text-slate-600 dark:text-slate-300 mb-4">
          Document Search is a powerful RAG (Retrieval-Augmented Generation) application that allows users to upload PDF documents, 
          process them using state-of-the-art AI technologies, and perform contextual searches and question-answering based on the document content.
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          Built using modern web technologies, this application demonstrates a comprehensive understanding of full-stack development,
          including vector databases, large language models, and responsive web interfaces.
        </p>
      </section>
      
      <section className="mb-10">
        <h2 className="text-2xl font-semibold mb-3 text-slate-800 dark:text-slate-200">Key Features</h2>
        <ul className="list-disc pl-5 space-y-2 text-slate-600 dark:text-slate-300">
          <li>PDF document upload and processing with robust text extraction</li>
          <li>OCR fallback for scanned documents using Tesseract.js</li>
          <li>Vector embeddings generation with OpenAI</li>
          <li>Semantic search using Pinecone vector database</li>
          <li>Context-aware question answering with large language models</li>
          <li>Real-time streaming responses</li>
          <li>Conversation history tracking</li>
          <li>Dark/light theme support</li>
          <li>Responsive design for all devices</li>
          <li>Comprehensive test coverage</li>
        </ul>
      </section>
      
      <section className="mb-10">
        <h2 className="text-2xl font-semibold mb-3 text-slate-800 dark:text-slate-200">Technologies Used</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xl font-medium mb-2 text-slate-800 dark:text-slate-200">Frontend</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>React 18 with hooks and context</li>
              <li>React Router for navigation</li>
              <li>Tailwind CSS for styling</li>
              <li>PDF.js for document processing</li>
              <li>Tesseract.js for OCR</li>
              <li>Framer Motion for animations</li>
              <li>Axios for API communication</li>
              <li>Vite for build tooling</li>
              <li>Vitest and React Testing Library</li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-xl font-medium mb-2 text-slate-800 dark:text-slate-200">Backend</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>Node.js with Express</li>
              <li>Pinecone for vector database</li>
              <li>OpenAI API integration</li>
              <li>Server-Sent Events for streaming</li>
              <li>Environment variable configuration</li>
              <li>Modular architecture with separation of concerns</li>
              <li>Jest for testing</li>
              <li>Text processing utilities</li>
            </ul>
          </div>
        </div>
      </section>
      
      <section className="mb-10">
        <h2 className="text-2xl font-semibold mb-3 text-slate-800 dark:text-slate-200">Architecture</h2>
        <p className="text-slate-600 dark:text-slate-300 mb-4">
          The application follows a clean, modular architecture:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-slate-600 dark:text-slate-300">
          <li><strong>Frontend:</strong> React components organized by features, with service layer for API communication</li>
          <li><strong>Backend:</strong> Express routes, controllers, services, and utilities following separation of concerns</li>
          <li><strong>Database:</strong> Pinecone vector database for efficient similarity search</li>
          <li><strong>AI Integration:</strong> OpenAI for embeddings and LLM completion</li>
          <li><strong>Testing:</strong> Comprehensive unit tests for critical functionality</li>
        </ul>
      </section>
      
      <section>
        <h2 className="text-2xl font-semibold mb-3 text-slate-800 dark:text-slate-200">Developer</h2>
        <p className="text-slate-600 dark:text-slate-300">
          This project was designed and developed by Praveen Nagula, a computer science graduate with expertise in full-stack development,
          AI integration, and modern web technologies. 
        </p>
      </section>
    </div>
  );
};

export default AboutPage;
