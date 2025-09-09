const { makeRequest } = require("../utils/requestHandler");
const { sanitizeText } = require("../utils/textUtils");
const axios = require('axios');

class OpenAI {
    constructor(model) {
        this.model = model.modelName;
        this.url = model.url;
        this.maxTokens = model.maxTokens;
        this.apiKey = `Bearer ${model.apiKey}`;
    }

    async getEmbeddings(input) {
        try{
            const options = {
                method: 'POST',
                url: this.url,
                data: {
                    model: this.model,
                    input,
                    maxTokens: this.maxTokens,
                },
                headers: {
                    Authorization: this.apiKey
                }
            }
            const embeddings = await makeRequest(options);
            return embeddings;
        }catch(error){
            console.error('Error generating embeddings:', error.message);
            throw error;
        }
    }

    async chatCompletion(messages) {
        try {
            const options = {
                method: 'POST',
                url: this.url,
                data: {
                    messages,
                    max_tokens: this.maxTokens || 2048,
                },
                headers: {
                    "Api-Key": this.apiKey.replace('Bearer ', ''),
                    "Content-Type": "application/json"
                }
            }
            const response = await makeRequest(options);
            // Process response to remove markdown bold indicators and normalize spacing
            if (response?.choices?.[0]?.message?.content) {
                response.choices[0].message.content = sanitizeText(response.choices[0].message.content);
            }
            return response;
        } catch (error) {
            console.error('Error generating chat completion:', error.message);
            throw error;
        }
    }

    async chatCompletionStream(messages, onDelta) {
        // onDelta({ token }) for each token; returns full answer when resolved
        let full = '';
        try {
            const response = await axios({
                method: 'POST',
                url: this.url,
                responseType: 'stream',
                data: {
                    messages,
                    max_tokens: this.maxTokens || 2048,
                    stream: true
                },
                headers: {
                    "Api-Key": this.apiKey.replace('Bearer ', ''),
                    "Content-Type": "application/json",
                    "Accept": 'text/event-stream'
                }
            });
            return await new Promise((resolve, reject) => {
                response.data.on('data', chunk => {
                    const lines = chunk.toString().split(/\n/).filter(l => l.trim().length);
                    for (const line of lines) {
                        if (line.trim() === 'data: [DONE]') {
                            resolve(full);
                            return;
                        }
                        if (!line.startsWith('data: ')) continue;
                        const payload = line.replace('data: ', '').trim();
                        try {
                            const json = JSON.parse(payload);
                            const delta = json.choices?.[0]?.delta?.content;
                            if (delta) {
                                // Remove markdown bold indicators from stream and normalize spacing
                                const cleanDelta = sanitizeText(delta);
                                full += cleanDelta;
                                if (onDelta) onDelta({ token: cleanDelta });
                            }
                        } catch(err) {
                            // ignore parse errors for keep-alive pings
                        }
                    }
                });
                response.data.on('end', () => resolve(full));
                response.data.on('error', (err) => reject(err));
            });
        } catch (error) {
            console.error('Error in chatCompletionStream:', error.message);
            throw error;
        }
    }
}

module.exports = OpenAI;