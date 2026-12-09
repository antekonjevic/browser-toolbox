import { GITIGNORE_TEMPLATES } from '#lib/data/gitignore-templates.js'

export const outputLabel = '.gitignore'

export const fields = [
  {
    id: 'templates',
    type: 'chips',
    label: 'What the project uses',
    data: GITIGNORE_TEMPLATES.map(({ id, label }) => ({ value: id, label })),
    default: [],
    required: true,
  },
]

/** One section for each chosen template; a pattern an earlier section has is not repeated. */
export function build({ templates }) {
  const seen = new Set()
  return GITIGNORE_TEMPLATES.filter(({ id }) => templates.includes(id))
    .map(({ label, lines }) => {
      const fresh = lines.filter((line) => !seen.has(line))
      for (const line of fresh) seen.add(line)
      return [`# ${label}`, ...fresh].join('\n')
    })
    .join('\n\n')
    .concat('\n')
}

export const examples = [
  {
    values: { templates: ['macos', 'rust'] },
    output:
      '# Rust\ntarget/\ndebug/\n**/*.rs.bk\n*.pdb\n\n# macOS\n.DS_Store\n.AppleDouble\n.LSOverride\n._*\n.Spotlight-V100\n.Trashes\n',
  },
  {
    // build/ is in both; the second section leaves it out.
    values: { templates: ['java', 'dart'] },
    output:
      '# Java\n*.class\n*.jar\n*.war\n*.ear\nhs_err_pid*\ntarget/\nbuild/\n.gradle/\n!gradle/wrapper/gradle-wrapper.jar\n\n# Dart and Flutter\n.dart_tool/\n.packages\n.pub-cache/\n.pub/\n.flutter-plugins\n.flutter-plugins-dependencies\n',
  },
]
