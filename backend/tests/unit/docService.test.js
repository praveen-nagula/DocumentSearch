const docService = require('../../src/services/docService');
const OpenAI = require('../../src/llm/openAI');
const PineconeWrapper = require('../../src/db/pinecone');
const config = require('../../src/config/config');

// Mock LangChain dependencies to avoid deprecation warnings
jest.mock('langchain/vectorstores/pinecone', () => ({}));
jest.mock('langchain/embeddings/openai', () => ({}));

// Mock dependencies
jest.mock('../../src/llm/openAI');
jest.mock('../../src/db/pinecone');
jest.mock('../../src/config/config', () => ({
  defaultIndex: 'test-index',
  rag: {
    maxContextChars: 2000,
    maxContextChunks: 5
  },
  'test-index': {
    embeddingModel: {
      modelName: 'text-embedding-ada-002',
      url: 'https://api.openai.com/v1/embeddings',
      maxTokens: 8191,
      apiKey: 'test-api-key'
    },
    llmModel: {
      modelName: 'gpt-3.5-turbo',
      url: 'https://api.openai.com/v1/chat/completions',
      maxTokens: 2048,
      apiKey: 'test-api-key'
    },
    pineconeConfig: {
      apiKey: 'test-pinecone-key',
      environment: 'test-env',
      projectId: 'test-project'
    }
  },
  buildConfigForIndex: jest.fn(index => ({
    embeddingModel: {
      modelName: 'text-embedding-ada-002',
      url: 'https://api.openai.com/v1/embeddings',
      maxTokens: 8191,
      apiKey: 'test-api-key'
    },
    llmModel: {
      modelName: 'gpt-3.5-turbo',
      url: 'https://api.openai.com/v1/chat/completions',
      maxTokens: 2048,
      apiKey: 'test-api-key'
    },
    pineconeConfig: {
      apiKey: 'test-pinecone-key',
      environment: 'test-env',
      projectId: 'test-project'
    }
  }))
}));

describe('Document Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup OpenAI mock implementation
    const mockOpenAIInstance = {
      getEmbeddings: jest.fn().mockResolvedValue({
        data: [{ embedding: Array(1536).fill(0.1) }]
      }),
      chatCompletion: jest.fn().mockResolvedValue({
        choices: [
          {
            message: {
              content: 'This is a test response'
            }
          }
        ],
        usage: {
          prompt_tokens: 50,
          completion_tokens: 20,
          total_tokens: 70
        }
      }),
      chatCompletionStream: jest.fn().mockImplementation(async (messages, onDelta) => {
        onDelta({ token: 'This' });
        onDelta({ token: 'is' });
        onDelta({ token: 'a' });
        onDelta({ token: 'test' });
        onDelta({ token: 'response' });
        return 'This is a test response';
      })
    };
    
    // Reset mock implementation for each test
    OpenAI.mockImplementation(() => mockOpenAIInstance);
    
    // Setup PineconeWrapper mock implementation
    PineconeWrapper.mockImplementation(() => ({
      searchDoc: jest.fn().mockResolvedValue({
        matches: [
          {
            id: 'doc1',
            score: 0.92,
            metadata: {
              filename: 'test.pdf',
              chunk_index: 1,
              total_chunks: 5,
              content: 'This is a test document content.'
            }
          },
          {
            id: 'doc2',
            score: 0.85,
            metadata: {
              filename: 'test.pdf',
              chunk_index: 2,
              total_chunks: 5,
              content: 'More content from the test document.'
            }
          }
        ]
      }),
      getIndex: jest.fn().mockReturnValue({
        namespace: jest.fn().mockReturnThis(),
        upsert: jest.fn().mockResolvedValue({ upsertedCount: 2 })
      })
    }));
  });
  
  describe('searchDocuments', () => {
    test('should search documents with correct parameters', async () => {
      const result = await docService.searchDocuments('test-index', 'test-namespace', 'test query');
      
      // Check that OpenAI was constructed with correct parameters
      expect(OpenAI).toHaveBeenCalledWith(expect.objectContaining({
        modelName: 'text-embedding-ada-002'
      }));
      
      // Get the mock instance that was returned from the constructor
      const openAIMock = OpenAI.mock.results[0].value;
      expect(openAIMock.getEmbeddings).toHaveBeenCalledWith('test query');
      
      expect(PineconeWrapper).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKey: 'test-pinecone-key',
          environment: 'test-env',
          projectId: 'test-project'
        }),
        'test-namespace'
      );
      
      const pineconeMock = PineconeWrapper.mock.results[0].value;
      expect(pineconeMock.searchDoc).toHaveBeenCalledWith(
        expect.any(Array),
        'test query'
      );
      
      expect(result.matches).toHaveLength(2);
      expect(result.matches[0].id).toBe('doc1');
    });
    
    test('should handle errors properly', async () => {
      // Create a new mock instance for this test
      const mockOpenAIInstance = {
        getEmbeddings: jest.fn().mockRejectedValue(new Error('API error')),
        chatCompletion: jest.fn(),
        chatCompletionStream: jest.fn()
      };
      
      // Override the implementation for this test only
      OpenAI.mockImplementationOnce(() => mockOpenAIInstance);
      
      await expect(docService.searchDocuments('test-index', 'test-namespace', 'test query'))
        .rejects.toThrow('Error in searchDocuments: API error');
    });
  });
  
  describe('ingestDocument', () => {
    test('should ingest documents with correct parameters', async () => {
      const records = [
        {
          id: 'doc1',
          metadata: {
            filename: 'test.pdf',
            chunk_index: 1,
            total_chunks: 5,
            content: 'This is a test document content.'
          }
        }
      ];
      
      const result = await docService.ingestDocument('test-index', 'test-namespace', records);
      
      expect(OpenAI).toHaveBeenCalledWith(expect.objectContaining({
        modelName: 'text-embedding-ada-002'
      }));
      
      const openAIMock = OpenAI.mock.results[0].value;
      expect(openAIMock.getEmbeddings).toHaveBeenCalledWith('This is a test document content.');
      
      const pineconeMock = PineconeWrapper.mock.results[0].value;
      const pineconeIndex = pineconeMock.getIndex();
      expect(pineconeIndex.namespace).toHaveBeenCalledWith('test-namespace');
      expect(pineconeIndex.namespace().upsert).toHaveBeenCalledWith(expect.arrayContaining([
        expect.objectContaining({
          id: 'doc1',
          values: expect.any(Array),
          metadata: expect.objectContaining({
            filename: 'test.pdf'
          })
        })
      ]));
      
      expect(result.success).toBe(true);
    });
  });
  
  describe('askQuestion', () => {
    test('should retrieve documents and generate answer', async () => {
      const result = await docService.askQuestion('test-index', 'test-namespace', 'test question');
      
      // OpenAI should be called twice - once for embeddings, once for chat
      expect(OpenAI).toHaveBeenCalledTimes(2);
      
      // Last instance should be called with llmModel (for chat completion)
      expect(OpenAI).toHaveBeenLastCalledWith(expect.objectContaining({
        modelName: 'gpt-3.5-turbo'
      }));
      
      // Get the second mock instance (for chat completion)
      const openAIChatMock = OpenAI.mock.results[1].value;
      expect(openAIChatMock.chatCompletion).toHaveBeenCalledWith(expect.arrayContaining([
        expect.objectContaining({ role: 'system' }),
        expect.objectContaining({ 
          role: 'user', 
          content: expect.stringContaining('test question')
        })
      ]));
      
      expect(result.answer).toBe('This is a test response');
      expect(result.sources).toHaveLength(2);
      expect(result.usage).toEqual({
        prompt_tokens: 50,
        completion_tokens: 20,
        total_tokens: 70
      });
    });
  });
  
  describe('streamAnswer', () => {
    test('should stream answers correctly', async () => {
      // Mock response object with jest spies
      const res = {
        writeHead: jest.fn(),
        write: jest.fn(),
        end: jest.fn(),
        headersSent: false
      };
      
      await docService.streamAnswer({
        index: 'test-index',
        namespace: 'test-namespace',
        query: 'test question'
      }, res);
      
      expect(res.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({
        'Content-Type': 'text/event-stream'
      }));
      
      // Check that we wrote tokens
      expect(res.write).toHaveBeenCalledTimes(6); // 5 tokens + final sources message
      
      // Verify the first token was sent correctly
      expect(res.write).toHaveBeenNthCalledWith(
        1,
        `data: ${JSON.stringify({ token: 'This' })}\n\n`
      );
      
      // Verify the sources were sent at the end
      expect(res.write).toHaveBeenLastCalledWith(
        expect.stringContaining('"done":true,"sources"')
      );
      
      expect(res.end).toHaveBeenCalled();
    });
  });
});
