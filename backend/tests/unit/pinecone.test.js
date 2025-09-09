const PineconeWrapper = require('../../src/db/pinecone');
const { Pinecone } = require('@pinecone-database/pinecone');

// Mock LangChain dependencies to avoid deprecation warnings
jest.mock('langchain/vectorstores/pinecone', () => ({}));
jest.mock('langchain/embeddings/openai', () => ({}));

// Mock dependencies
jest.mock('@pinecone-database/pinecone');

describe('Pinecone Wrapper', () => {
  const mockIndexConfig = {
    apiKey: 'test-pinecone-key',
    index: 'test-index'
  };
  const mockNamespace = 'test-namespace';
  
  let pineconeWrapper;
  let mockIndex;
  let mockNamespaceIndex;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup mock query response
    mockNamespaceIndex = {
      query: jest.fn().mockResolvedValue({
        matches: [
          {
            id: 'doc1',
            score: 0.92,
            metadata: {
              filename: 'test.pdf',
              chunk_index: 1,
              content: 'This is a test document content.'
            }
          },
          {
            id: 'doc2',
            score: 0.85,
            metadata: {
              filename: 'test.pdf',
              chunk_index: 2,
              content: 'More content from the test document.'
            }
          }
        ]
      })
    };
    
    // Setup mock index
    mockIndex = {
      namespace: jest.fn().mockReturnValue(mockNamespaceIndex)
    };
    
    // Setup Pinecone mock
    const mockPineconeInstance = {
      index: jest.fn().mockReturnValue(mockIndex)
    };
    
    Pinecone.mockImplementation(() => mockPineconeInstance);
    
    // Create wrapper instance
    pineconeWrapper = new PineconeWrapper(mockIndexConfig, mockNamespace);
  });
  
  describe('constructor', () => {
    test('should initialize with correct parameters', () => {
      expect(Pinecone).toHaveBeenCalledWith({
        apiKey: 'test-pinecone-key'
      });
      
      expect(pineconeWrapper.indexName).toBe('test-index');
      expect(pineconeWrapper.namespace).toBe('test-namespace');
    });
  });
  
  describe('getIndex', () => {
    test('should return the correct index', () => {
      const result = pineconeWrapper.getIndex();
      
      expect(pineconeWrapper.pinecone.index).toHaveBeenCalledWith('test-index');
      expect(result).toBe(mockIndex);
    });
  });
  
  describe('searchDoc', () => {
    test('should search documents with correct parameters', async () => {
      const mockEmbeddings = Array(1536).fill(0.1);
      
      const result = await pineconeWrapper.searchDoc(mockEmbeddings);
      
      expect(mockIndex.namespace).toHaveBeenCalledWith('test-namespace');
      
      expect(mockNamespaceIndex.query).toHaveBeenCalledWith({
        vector: mockEmbeddings,
        topK: 6,
        includeValues: false,
        includeMetadata: true
      });
      
      expect(result.matches).toHaveLength(2);
      expect(result.matches[0].id).toBe('doc1');
      expect(result.matches[0].score).toBe(0.92);
    });
    
    test('should search without namespace when not provided', async () => {
      const wrapperWithoutNamespace = new PineconeWrapper(mockIndexConfig);
      const mockEmbeddings = Array(1536).fill(0.1);
      
      // Override mock index to handle the no-namespace case
      mockIndex.query = jest.fn().mockResolvedValue({
        matches: [{ id: 'doc1', score: 0.9 }]
      });
      
      await wrapperWithoutNamespace.searchDoc(mockEmbeddings);
      
      // Should call query directly on the index without namespace
      expect(mockIndex.query).toHaveBeenCalled();
      expect(mockIndex.namespace).not.toHaveBeenCalled();
    });
    
    test('should handle errors properly', async () => {
      mockNamespaceIndex.query.mockRejectedValueOnce(new Error('Pinecone API error'));
      
      const mockEmbeddings = Array(1536).fill(0.1);
      
      await expect(pineconeWrapper.searchDoc(mockEmbeddings))
        .rejects.toThrow('Error in pinecone docPineConeSearch: Error: Pinecone API error');
    });
  });
});
