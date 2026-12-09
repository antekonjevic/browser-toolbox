export default {
  slug: 'md5-hash-generator',
  title: 'MD5 hash generator',
  description:
    'Get the MD5 hash of any text as 32 hexadecimal digits or as Base64, for checksums and cache keys. Nothing leaves your browser.',
  kind: 'transform',
  keywords: ['md5', 'md5sum', 'md5 checksum', 'digest', 'hash text'],
  related: ['sha256-hash-generator', 'sha1-hash-generator', 'crc32-calculator'],
  notice:
    'MD5 is broken for security: never use it for passwords or signatures. It is fine as a checksum against accidental changes.',
}
