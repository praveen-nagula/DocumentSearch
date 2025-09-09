// Mock for the OpenAI client
const mockEmbeddingResponse = {
  data: [
    {
      embedding: Array(1536).fill(0.1) // Mock embedding vector
    }
  ]
};

const mockChatResponse = {
  choices: [
    {
      message: {
        content: 'This is a mock response from the AI.'
      }
    }
  ],
  usage: {
    prompt_tokens: 50,
    completion_tokens: 20,
    total_tokens: 70
  }
};

// Create a stream mock that emits tokens
const mockStreamResponse = (onDelta) => {
  const responseText = 'This is a mock streaming response from the AI.';
  const words = responseText.split(' ');
  
  return new Promise(resolve => {
    words.forEach((word, index) => {
      setTimeout(() => {
        onDelta({ token: word + ' ' });
        if (index === words.length - 1) {
          resolve(responseText);
        }
      }, index * 10);
    });
  });
};

class MockOpenAI {
  constructor(model) {
    this.model = model;
  }

  async getEmbeddings() {
    return mockEmbeddingResponse;
  }

  async chatCompletion() {
    return mockChatResponse;
  }

  async chatCompletionStream(messages, onDelta) {
    return mockStreamResponse(onDelta);
  }
}

module.exports = MockOpenAI;
