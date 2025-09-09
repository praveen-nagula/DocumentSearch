# Document Search - AI-Powered Document Question Answering

Document Search is a comprehensive Retrieval-Augmented Generation (RAG) application that combines modern web technologies with AI to enable intelligent document searching and question answering.

## Features

- **PDF Document Processing**: Upload and process PDF documents with automatic text extraction
- **OCR Support**: Process scanned documents using Tesseract.js OCR
- **Vector Embeddings**: Generate and store document embeddings using OpenAI
- **Semantic Search**: Find relevant content using Pinecone vector database
- **AI-Powered Q&A**: Ask questions about your documents and receive intelligent answers
- **Streaming Responses**: Real-time streaming responses from the AI
- **Conversation History**: Track and review previous questions and answers
- **Dark/Light Theme**: Support for both dark and light themes
- **Responsive Design**: Works on desktop and mobile devices
- **Comprehensive Testing**: Unit tests for both frontend and backend

## Technology Stack

### Frontend
- **React 18**: Modern component-based UI library
- **Tailwind CSS**: Utility-first CSS framework
- **React Router**: For application routing
- **PDF.js**: For PDF text extraction
- **Tesseract.js**: For OCR processing
- **Axios**: For API communication
- **Framer Motion**: For UI animations
- **Vite**: For fast development and optimized builds
- **Vitest**: For frontend testing

### Backend
- **Node.js**: JavaScript runtime
- **Express**: Web framework
- **Pinecone SDK**: Vector database integration
- **OpenAI API**: For embeddings and LLM completions
- **Jest**: For backend testing
- **Server-Sent Events**: For real-time streaming

## Architecture

The application follows a clean, modular architecture with separation of concerns:

### Frontend Architecture
- **Components**: Reusable UI components
- **Pages**: Main application pages (Upload, Ask, About)
- **Services**: API communication layer
- **Tests**: Unit and component tests

### Backend Architecture
- **Routes**: API endpoints
- **Controllers**: Request handling logic
- **Services**: Business logic
- **Utils**: Utility functions
- **Config**: Application configuration
- **Tests**: Unit and integration tests

## Setup Instructions

### Prerequisites
- Node.js 18+
- NPM or Yarn
- Pinecone account
- OpenAI API key

### Environment Variables

Create a `.env` file in the backend directory with the following variables:

```
PORT=3019
OPENAI_API_KEY=your_openai_api_key
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_ENVIRONMENT=your_pinecone_environment
PINECONE_PROJECT_ID=your_pinecone_project_id
```

Create a `.env` file in the frontend directory with:

```
VITE_API_BASE_URL=http://localhost:3019
```

### Installation

**Backend:**
```bash
cd backend
npm install
npm start
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### Testing
**Backend:**
```bash
cd backend
npm test
```

**Frontend:**
```bash
cd frontend
npm test
```

## Usage

1. Navigate to the Upload page
2. Drag and drop a PDF document
3. Wait for processing to complete
4. Go to the Ask page
5. Enter questions about your document
6. View answers with source references

## Performance Considerations

- Large documents are chunked for efficient processing
- Embeddings are cached to avoid redundant API calls
- Streaming responses provide immediate feedback
- OCR is used as a fallback for scanned documents

## Project Status

This project is actively maintained and continues to be enhanced with new features and improvements.

## Developer

Developed by Praveen Nagula

## License

ISC License
