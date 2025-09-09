const OpenAI = require('../../src/llm/openAI');
const { sanitizeText } = require('../../src/utils/textUtils');
const axios = require('axios');

// Mock dependencies
jest.mock('axios');
jest.mock('../../src/utils/requestHandler', () => ({
  makeRequest: jest.fn().mockImplementation(options => {
    if (options.url.includes('embeddings')) {
      return {
        data: [{ embedding: Array(1536).fill(0.1) }]
      };
    } else {
      return {
        choices: [
          {
            message: {
              content: 'This is a **test** response.'
            }
          }
        ],
        usage: {
          prompt_tokens: 50,
          completion_tokens: 20,
          total_tokens: 70
        }
      };
    }
  })
}));

jest.mock('../../src/utils/textUtils', () => ({
  sanitizeText: jest.fn(text => text.replace(/\*\*([^*]+)\*\*/g, '$1'))
}));

describe('OpenAI Class', () => {
  let openai;
  
  beforeEach(() => {
    jest.clearAllMocks();
    openai = new OpenAI({
      modelName: 'gpt-4',
      url: 'https://api.openai.com/v1/chat/completions',
      maxTokens: 2048,
      apiKey: 'test-api-key'
    });
  });
  
  describe('getEmbeddings', () => {
    test('should call makeRequest with correct parameters', async () => {
      const { makeRequest } = require('../../src/utils/requestHandler');
      const input = 'Test input text';
      
      await openai.getEmbeddings(input);
      
      expect(makeRequest).toHaveBeenCalledWith(expect.objectContaining({
        method: 'POST',
        url: openai.url,
        data: expect.objectContaining({
          model: 'gpt-4',
          input: input,
          maxTokens: 2048
        }),
        headers: expect.objectContaining({
          Authorization: 'Bearer test-api-key'
        })
      }));
    });
    
    test('should handle errors properly', async () => {
      const { makeRequest } = require('../../src/utils/requestHandler');
      makeRequest.mockRejectedValueOnce(new Error('API error'));
      
      await expect(openai.getEmbeddings('test')).rejects.toThrow('API error');
    });
  });
  
  describe('chatCompletion', () => {
    test('should call makeRequest with correct parameters', async () => {
      const { makeRequest } = require('../../src/utils/requestHandler');
      const messages = [{ role: 'user', content: 'Test message' }];
      
      await openai.chatCompletion(messages);
      
      expect(makeRequest).toHaveBeenCalledWith(expect.objectContaining({
        method: 'POST',
        url: openai.url,
        data: expect.objectContaining({
          messages: messages,
          max_tokens: 2048
        }),
        headers: expect.objectContaining({
          "Api-Key": "test-api-key",
          "Content-Type": "application/json"
        })
      }));
    });
    
    test('should sanitize the response content', async () => {
      const response = await openai.chatCompletion([{ role: 'user', content: 'Test message' }]);
      
      expect(sanitizeText).toHaveBeenCalledWith('This is a **test** response.');
      expect(response.choices[0].message.content).toBe('This is a test response.');
    });
    
    test('should handle errors properly', async () => {
      const { makeRequest } = require('../../src/utils/requestHandler');
      makeRequest.mockRejectedValueOnce(new Error('API error'));
      
      await expect(openai.chatCompletion([])).rejects.toThrow('API error');
    });
  });
  
  describe('chatCompletionStream', () => {
    test('should handle streaming response correctly', async () => {
      // Mock axios stream implementation
      const mockStream = {
        on: jest.fn((event, callback) => {
          if (event === 'data') {
            // Simulate receiving chunks
            callback(Buffer.from('data: {"choices":[{"delta":{"content":"This "}}]}\n'));
            callback(Buffer.from('data: {"choices":[{"delta":{"content":"is "}}]}\n'));
            callback(Buffer.from('data: {"choices":[{"delta":{"content":"a "}}]}\n'));
            callback(Buffer.from('data: {"choices":[{"delta":{"content":"**test**"}}]}\n'));
            callback(Buffer.from('data: {"choices":[{"delta":{"content":" response."}}]}\n'));
            callback(Buffer.from('data: [DONE]\n'));
          }
          return mockStream;
        })
      };
      
      axios.mockResolvedValueOnce({ data: mockStream });
      
      const onDelta = jest.fn();
      const result = await openai.chatCompletionStream([{ role: 'user', content: 'Test message' }], onDelta);
      
      expect(onDelta).toHaveBeenCalledTimes(5);
      expect(sanitizeText).toHaveBeenCalledTimes(5);
      expect(result).toBe('This is a test response.');
    });
    
    test('should handle streaming errors properly', async () => {
      axios.mockRejectedValueOnce(new Error('Streaming error'));
      
      await expect(openai.chatCompletionStream([])).rejects.toThrow('Streaming error');
    });
  });
});
