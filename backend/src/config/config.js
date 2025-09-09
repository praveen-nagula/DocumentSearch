require('dotenv').config();

// Configuration utilities
const getEnv = (key, defaultValue = undefined) => {
  const value = process.env[key];
  if (value === undefined && defaultValue === undefined) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }
  return value !== undefined ? value : defaultValue;
};

// Dynamic index-based configuration builder
const buildIndexConfig = (indexName) => {
  return {
    embeddingModel: {
      url: getEnv('OPENAI_EMBEDDING_URL'),
      apiKey: getEnv('OPENAI_EMBEDDING_API_KEY'),
      modelName: getEnv('OPENAI_EMBEDDING_MODEL'),
      maxTokens: parseInt(getEnv('OPENAI_EMBEDDING_MAX_TOKENS', 5000))
    },
    llmModel: {
      url: `${getEnv('AI_PROXY_URL')}?api-version=${getEnv('AI_PROXY_API_VERSION')}`,
      apiKey: getEnv('AI_PROXY_API_KEY'),
      modelName: getEnv('AI_PROXY_MODEL'),
      maxTokens: parseInt(getEnv('AI_PROXY_MAX_TOKENS', 2048))
    },
    pineconeConfig: {
      apiKey: getEnv('PINECONE_API_KEY'),
      env: getEnv('PINECONE_ENVIRONMENT'),
      index: indexName || getEnv('PINECONE_INDEX')
    }
  };
};

// RAG configuration
const ragConfig = {
  maxContextChars: parseInt(getEnv('MAX_CONTEXT_CHARS', 6000)),
  maxContextChunks: parseInt(getEnv('MAX_CONTEXT_CHUNKS', 8))
};

// Default indexed configs
const config = {
  // Maintain backward compatibility with the old config structure
  'test-index': buildIndexConfig('test-index'),
  
  // Add functions to build config for any index
  buildConfigForIndex: (indexName) => buildIndexConfig(indexName),
  
  // RAG parameters
  rag: ragConfig
};

module.exports = config;
