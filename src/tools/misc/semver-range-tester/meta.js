export default {
  slug: 'semver-range-tester',
  title: 'Semver range tester',
  description:
    'Test which versions match a semver range such as ^1.2.3, ~2.1 or >=1.0 <3, the way npm reads it, and see the range written out in full.',
  kind: 'custom',
  keywords: [
    'semver range checker',
    'npm version range',
    'caret range',
    'tilde range',
    'semver satisfies',
    'package.json version range',
    'semver calculator',
  ],
  related: ['semver-comparator', 'cron-explainer', 'regex-tester'],
  notice:
    'Ranges are read the way npm reads them (the node-semver rules): ^, ~, x and *, hyphen ranges, comparisons and ||. Composer, Cargo and Bundler read some of these differently.',
}
