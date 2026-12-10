export default {
  slug: 'prompt-diff',
  title: 'Prompt diff',
  description:
    'Compare two versions of a prompt line by line, with the changed words marked, the change in length and the placeholders added or removed.',
  kind: 'custom',
  keywords: [
    'compare prompts',
    'prompt versions',
    'prompt changes',
    'prompt comparison',
    'system prompt diff',
    'llm prompt',
    'template variables',
    'prompt engineering',
  ],
  related: ['diff-checker', 'rag-chunking-visualizer', 'word-counter', 'pii-redactor'],
  notice:
    'Lengths are in words and characters, not in tokens: how many tokens a prompt has depends on the model. A placeholder is anything written as {{name}}, {name} or ${name}.',
}
