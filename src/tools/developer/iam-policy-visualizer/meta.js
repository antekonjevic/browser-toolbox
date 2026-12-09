export default {
  slug: 'iam-policy-visualizer',
  title: 'AWS IAM policy visualizer',
  description:
    'Paste an AWS IAM policy to read each statement in plain words: who may do what, on which resources, under which conditions, and what is risky.',
  kind: 'custom',
  keywords: [
    'iam policy explainer',
    'aws policy reader',
    'iam policy json',
    'aws permissions',
    's3 bucket policy',
    'iam policy checker',
    'trust policy',
    'policy simulator',
  ],
  related: ['json-formatter', 'json-validator', 'cron-explainer', 'chmod-calculator'],
  notice:
    'This reads one policy on its own. What a user may really do also depends on other policies, boundaries and organization rules.',
}
