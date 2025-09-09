// Mock for the Pinecone client
const mockSearchResults = {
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
};

const mockIndex = {
  namespace: jest.fn().mockReturnThis(),
  upsert: jest.fn().mockResolvedValue({ upsertedCount: 2 })
};

const mockPineconeWrapper = {
  searchDoc: jest.fn().mockResolvedValue(mockSearchResults),
  getIndex: jest.fn().mockReturnValue(mockIndex)
};

module.exports = mockPineconeWrapper;
