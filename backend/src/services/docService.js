const OpenAI = require("../llm/openAI");
const PineconeWrapper = require("../db/pinecone");
const config = require('../config/config');
const { Pinecone } = require('@pinecone-database/pinecone');
const { sanitizeText } = require("../utils/textUtils");

/**
 * Set up SSE streaming response for document Q&A
 * @param {Object} params - Parameters object
 * @param {string} params.index - Index name to search
 * @param {string} params.namespace - Namespace within index
 * @param {string} params.query - User question
 * @param {Object} res - Express response object for SSE streaming
 */
async function streamAnswer({ index, namespace, query }, res) {
    try {
        // pre-fetch top sources (without LLM) for context and later return
        const searchResults = await searchDocuments(index, namespace, query);
        const matches = (searchResults.matches || []).slice(0, 5);
        const contextText = matches.map(m => m.metadata?.content).filter(Boolean).join('\n---\n');
        
        // Set up SSE headers
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive'
        });
        
        // Get dynamic config for the index
        const indexConfig = config[index] || config.buildConfigForIndex(index);
        const openai = new OpenAI(indexConfig.llmModel);
        
        // Prepare context and question for LLM
        const systemPrompt = `You are a helpful assistant. Use the provided context to answer the question.
Important formatting instructions:
1. Do NOT use any markdown formatting (no bold, no italics, no special characters)
2. Do NOT use asterisks (**) around words for emphasis
3. Format your answer as plain text only
4. Write out acronyms properly without spaces between letters (e.g., use "TRN" not "TR N")
5. Use normal spacing between words and punctuation`;

        const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Context:\n${contextText}\n\nQuestion: ${query}` }
        ];
        
        // Stream tokens to client
        await openai.chatCompletionStream(messages, ({ token }) => {
            // Additional sanitization at the service level
            const cleanToken = sanitizeText(token);
            res.write(`data: ${JSON.stringify({ token: cleanToken })}\n\n`);
        });
        
        // Send final message with sources
        const sources = matches.map(m => ({ 
            id: m.id, 
            score: m.score, 
            filename: m.metadata?.filename, 
            chunk_index: m.metadata?.chunk_index, 
            content: m.metadata?.content 
        }));
        res.write(`data: ${JSON.stringify({ done: true, sources })}\n\n`);
        res.end();
    } catch (err) {
        console.error('Streaming error', err);
        if (!res.headersSent) {
            res.status(500).json({ error: err.message });
        } else {
            res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
        }
    }
}

// Search for documents using Pinecone and OpenAI embeddings
async function searchDocuments(index, namespace, input) {
    try {
        // Get config for the specified index, or build a dynamic one
        const indexConfig = config[index] || config.buildConfigForIndex(index);
        const openai = new OpenAI(indexConfig.embeddingModel);
        const embeddingResponse = await openai.getEmbeddings(input);
        const embeddings = embeddingResponse.data[0].embedding;
        const pinecone = new PineconeWrapper(indexConfig.pineconeConfig, namespace);
        let vectorSearchResults = await pinecone.searchDoc(embeddings, input);
        return vectorSearchResults;
    } catch (error) {
        throw new Error('Error in searchDocuments: ' + error.message);
    }
}

// Ingest an array of records into Pinecone
async function ingestDocument(index, namespace, records) {
    try {
        // Get config for the specified index, or build a dynamic one
        const indexConfig = config[index] || config.buildConfigForIndex(index);
        const openai = new OpenAI(indexConfig.embeddingModel);
        const pineconeConfig = indexConfig.pineconeConfig;
        const pinecone = new PineconeWrapper(pineconeConfig, namespace);
        const pineconeIndex = pinecone.getIndex();
        // Prepare all embeddings in parallel
        const vectors = await Promise.all(records.map(async (rec) => {
            const embeddingResponse = await openai.getEmbeddings(rec.metadata.content);
            const embeddings = embeddingResponse.data[0].embedding;
            return {
                id: rec.id,
                values: embeddings,
                metadata: rec.metadata || {}
            };
        }));
        // Use namespace if provided
        const indexWithNamespace = namespace ? pineconeIndex.namespace(namespace) : pineconeIndex;
        await indexWithNamespace.upsert(vectors);
        return { success: true, message: `Ingested ${vectors.length} documents successfully.` };
    } catch (error) {
        throw new Error('Error in ingestDocument: ' + error.message);
    }
}

// Ask a question using Pinecone search and OpenAI (RAG)
async function askQuestion(index, namespace, question) {
    try {
        // 1. Retrieve relevant docs
        const searchResults = await searchDocuments(index, namespace, question);
        const rawMatches = (searchResults.matches || []);

        // 1.1 Context narrowing (simple keyword scoring + length budget)
        const terms = question.toLowerCase().split(/\W+/).filter(t => t.length > 2);
        const scored = rawMatches.map(m => {
            const text = (m.metadata?.content || '').toLowerCase();
            let score = 0;
            for (const t of terms) if (text.includes(t)) score += 1;
            return { baseScore: m.score, keywordScore: score, combined: m.score + score * 0.01, ...m };
        }).sort((a,b)=> b.combined - a.combined);
        
        // Use config for max context size parameters
        const MAX_CONTEXT_CHARS = config.rag.maxContextChars;
        const MAX_CONTEXT_CHUNKS = config.rag.maxContextChunks;
        
        const chosen = [];
        let total = 0;
        for (const m of scored) {
            const c = m.metadata?.content || '';
            if (!c) continue;
            if (total + c.length > MAX_CONTEXT_CHARS) continue;
            chosen.push(m);
            total += c.length;
            if (chosen.length >= MAX_CONTEXT_CHUNKS) break;
        }
        const matches = chosen;
        const docs = matches.map(m => m.metadata?.content).filter(Boolean).join('\n---\n');
        // 2. Compose prompt with explicit formatting instructions
        const systemPrompt = `You are a helpful assistant. Use the provided context to answer the question.
Important formatting instructions:
1. Do NOT use any markdown formatting (no bold, no italics, no special characters)
2. Do NOT use asterisks (**) around words for emphasis
3. Format your answer as plain text only
4. Write out acronyms properly without spaces between letters (e.g., use "TRN" not "TR N")
5. Use normal spacing between words and punctuation`;

        const messages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Context:\n${docs}\n\nQuestion: ${question}` }
        ];
        console.log(JSON.stringify(messages, null, 2));
        // 3. Get answer from GPT-3.5-turbo
        const indexConfig = config[index] || config.buildConfigForIndex(index);
        const openai = new OpenAI(indexConfig.llmModel);
        const completion = await openai.chatCompletion(messages);
        const rawAnswer = completion.choices?.[0]?.message?.content || '';
        
        // Process the answer to remove markdown formatting and fix text issues
        const answer = sanitizeText(rawAnswer);
        
        const usage = completion.usage || null;
        const sources = matches.map(m => ({
            id: m.id,
            score: m.score,
            filename: m.metadata?.filename,
            chunk_index: m.metadata?.chunk_index,
            content: m.metadata?.content
        }));
        return { answer, sources, usage };
    } catch (err) {
        throw new Error('Error in askQuestion: ' + err.message);
    }
}

module.exports = {
    searchDocuments,
    ingestDocument,
    askQuestion,
    streamAnswer
};