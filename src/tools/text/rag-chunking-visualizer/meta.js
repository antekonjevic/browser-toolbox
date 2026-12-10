export default {
  slug: 'rag-chunking-visualizer',
  title: 'RAG chunking visualizer',
  description:
    'Paste a text and see how chunk size, overlap and the place of the cuts split it into chunks for retrieval, with every chunk as JSON.',
  kind: 'custom',
  keywords: [
    'text chunking',
    'chunk size',
    'chunk overlap',
    'text splitter',
    'recursive character text splitter',
    'rag chunks',
    'document chunking',
    'split text into chunks',
    'embedding chunks',
  ],
  related: ['prompt-diff', 'word-counter', 'thread-splitter', 'pii-redactor'],
  notice:
    'Sizes are counted in characters or words, not in tokens: how many tokens a text has depends on the model. A chunk holds whole pieces while they fit, and the overlap repeats whole pieces too.',
}
