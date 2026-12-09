export default {
  slug: 'shell-escape',
  title: 'Shell escape',
  description:
    'Quote text so a shell passes it to a command unchanged: single or double quotes for sh, Bash and Zsh, ANSI-C quoting, or PowerShell.',
  kind: 'transform',
  keywords: [
    'bash escape string',
    'shell quote',
    'escape command line argument',
    'shlex quote',
    'escape spaces bash',
    'powershell escape string',
    'shellescape',
  ],
  related: ['shell-unescape', 'json-escape', 'sql-escape', 'regex-escape'],
  inverse: 'shell-unescape',
  roundTrip: true,
}
