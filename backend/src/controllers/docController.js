const { searchDocuments } = require("../services/docService");
const OpenAI = require('../llm/openAI');
const config = require('../config/index.json');

// Search controller (used by /doc/search)
module.exports.docSearch = async (req, res) => {
    try {
        const { index, namespace, query } = req.body;
        const searchResults = await searchDocuments(index, namespace, query);
        return res.json(searchResults);
    } catch(err) {
        console.log("Error occured while searching document :: ", err.message || err);
        return res.status(500).json({ error: 'An error occurred while searching for the document.' , errorDescription: err.message || err });
    }
};

// Ask controller (used by /doc/ask)
module.exports.docAsk = async (req, res) => {
    try {
        const { index, namespace, question } = req.body;
        // 1. Retrieve relevant docs
        const searchResults = await searchDocuments(index, namespace, question);
        const docs = searchResults.matches?.map(m => m.metadata?.content).filter(Boolean).join('\n---\n') || '';
        // 2. Compose prompt
        const messages = [
            { role: "system", content: "You are a helpful assistant. Use the provided context to answer the question." },
            { role: "user", content: `Context:\n${docs}\n\nQuestion: ${question}` }
        ];
        // 3. Get answer from GPT-3.5-turbo
        const openai = new OpenAI(config[index].llmModel);
        const completion = await openai.chatCompletion(messages);
        const answer = completion.choices?.[0]?.message?.content || '';
        return res.json({ answer });
    } catch (err) {
        console.error("Error in docAsk:", err);
        return res.status(500).json({ error: err.message });
    }
};

