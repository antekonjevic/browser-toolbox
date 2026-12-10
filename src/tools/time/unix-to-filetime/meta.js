export default {
  slug: 'unix-to-filetime',
  title: 'Unix timestamp to Windows FILETIME',
  description:
    'Convert Unix timestamps to Windows FILETIME values, the 100-nanosecond count since 1601 that Windows and Active Directory use, as decimal or hex.',
  kind: 'transform',
  keywords: [
    'filetime',
    'windows file time',
    'ldap timestamp',
    'active directory timestamp',
    '18 digit timestamp',
    'unix to filetime',
    'ntfs time',
  ],
  related: ['filetime-to-unix', 'date-to-timestamp', 'timestamp-to-date', 'iso8601-formatter'],
  inverse: 'filetime-to-unix',
}
