const router = require('express').Router();
const docService = require('../services/docService');

// POST /doc/search (body: { index, namespace, query })
router.post('/search', async (req, res) => {
    try {
        const { index, namespace, query } = req.body;
        const searchResults = await docService.searchDocuments(index, namespace, query);
        return res.json(searchResults);
    } catch (err) {
        console.log("Error occured while searching document :: ", err.message || err);
        return res.status(500).json({ error: 'An error occurred while searching for the document.' , errorDescription: err.message || err });
    }
});

// POST /doc/ask (body: { index, namespace, question })
router.post('/ask', async (req, res) => {
    try {
        const { index, namespace, query } = req.body;
        const answer = await docService.askQuestion(index, namespace, query);
        return res.json(answer);
    } catch (err) {
        console.error("Error in docAsk:", err);
        return res.status(500).json({ error: err.message });
    }
});

// SSE streaming endpoint
router.post('/ask/stream', async (req, res) => {
    try {
        const { index, namespace, query } = req.body;
        await docService.streamAnswer({ index, namespace, query }, res);
    } catch (err) {
        console.error('Route streaming error:', err);
        if (!res.headersSent) {
            res.status(500).json({ error: err.message });
        } else {
            res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
        }
    }
});

router.delete('/:id', (req, res) => {
    return res.json({message: 'Delete endpoint'});
});

// POST /doc/ingest (body: { index, namespace, records })
router.post('/ingest', async (req, res) => {
    try {
        const { index, namespace, records } = req.body;
        const result = await docService.ingestDocument(index, namespace, records);
        return res.json(result);
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

module.exports = router;
