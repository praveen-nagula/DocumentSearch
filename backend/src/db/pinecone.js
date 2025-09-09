const { Pinecone } = require('@pinecone-database/pinecone');

// Remove unused LangChain imports to avoid deprecation warnings
// const { PineconeStore } = require("langchain/vectorstores/pinecone");
// const { OpenAIEmbeddings } = require('langchain/embeddings/openai');

let pinecone;

class PineconeWrapper {
  constructor(indexConfig, namespace) {
    this.pinecone = new Pinecone({
      apiKey: indexConfig.apiKey
    });
    this.indexName = indexConfig.index;
    this.namespace = namespace;
  }
  getIndex() {
    return this.pinecone.index(this.indexName);
  }
  async searchDoc(embeddings) {
    try {
      const index = this.getIndex();
      let queryRequest = {
  vector: embeddings,
  topK: 6,
  includeValues: false,
  includeMetadata: true
};
const indexWithNamespace = this.namespace ? index.namespace(this.namespace) : index;
let vectorSearchResults = await indexWithNamespace.query(queryRequest);
      return vectorSearchResults;
    } catch (err) {
      throw new Error('Error in pinecone docPineConeSearch: ' + err);
    }
  }
}

module.exports = PineconeWrapper;