export default {
  slug: 'filetime-to-unix',
  title: 'Windows FILETIME to Unix timestamp',
  description:
    'Convert Windows FILETIME values (100-nanosecond steps since 1601, decimal or hex) to Unix timestamps or readable dates, exact to the last digit.',
  kind: 'transform',
  keywords: [
    'filetime',
    'windows file time',
    'ldap timestamp',
    'active directory timestamp',
    '18 digit timestamp',
    'ntfs time',
    'lastlogon',
    'pwdlastset',
  ],
  related: ['unix-to-filetime', 'timestamp-to-date', 'date-to-timestamp', 'iso8601-formatter'],
  inverse: 'unix-to-filetime',
}
