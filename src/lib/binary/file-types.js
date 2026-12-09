// What a file is, judged by its first bytes ("magic numbers") and not by its name.

const ascii = (text) => [...text].map((char) => char.charCodeAt(0))
const startsWith = (bytes, signature, at = 0) =>
  signature.every((byte, i) => byte === null || bytes[at + i] === byte)
const latin = (bytes, from, to) => String.fromCharCode(...bytes.subarray(from, to))

// [name, MIME type, extensions, signature, where the signature starts]
const SIGNATURES = [
  ['PNG image', 'image/png', 'png', [0x89, ...ascii('PNG\r\n\x1a\n')]],
  ['JPEG image', 'image/jpeg', 'jpg jpeg', [0xff, 0xd8, 0xff]],
  ['GIF image', 'image/gif', 'gif', ascii('GIF87a')],
  ['GIF image', 'image/gif', 'gif', ascii('GIF89a')],
  ['BMP image', 'image/bmp', 'bmp', ascii('BM')],
  ['TIFF image', 'image/tiff', 'tif tiff', [0x49, 0x49, 0x2a, 0x00]],
  ['TIFF image', 'image/tiff', 'tif tiff', [0x4d, 0x4d, 0x00, 0x2a]],
  ['Icon (ICO)', 'image/x-icon', 'ico', [0x00, 0x00, 0x01, 0x00]],
  ['Photoshop document', 'image/vnd.adobe.photoshop', 'psd', ascii('8BPS')],
  ['JPEG XL image', 'image/jxl', 'jxl', [0xff, 0x0a]],
  ['JPEG XL image', 'image/jxl', 'jxl', [0, 0, 0, 0x0c, ...ascii('JXL '), 0x0d, 0x0a, 0x87, 0x0a]],
  ['PDF document', 'application/pdf', 'pdf', ascii('%PDF-')],
  ['PostScript', 'application/postscript', 'ps eps', ascii('%!PS')],
  ['Rich text document', 'application/rtf', 'rtf', ascii('{\\rtf')],
  ['Gzip-compressed file', 'application/gzip', 'gz tgz', [0x1f, 0x8b]],
  ['Bzip2-compressed file', 'application/x-bzip2', 'bz2', ascii('BZh')],
  ['XZ-compressed file', 'application/x-xz', 'xz', [0xfd, ...ascii('7zXZ'), 0x00]],
  ['Zstandard-compressed file', 'application/zstd', 'zst', [0x28, 0xb5, 0x2f, 0xfd]],
  ['7-Zip archive', 'application/x-7z-compressed', '7z', [...ascii('7z'), 0xbc, 0xaf, 0x27, 0x1c]],
  ['RAR archive', 'application/vnd.rar', 'rar', [...ascii('Rar!'), 0x1a, 0x07]],
  ['Tar archive', 'application/x-tar', 'tar', ascii('ustar'), 257],
  ['MP3 audio', 'audio/mpeg', 'mp3', ascii('ID3')],
  ['MP3 audio', 'audio/mpeg', 'mp3', [0xff, 0xfb]],
  ['MP3 audio', 'audio/mpeg', 'mp3', [0xff, 0xf3]],
  ['FLAC audio', 'audio/flac', 'flac', ascii('fLaC')],
  ['MIDI music', 'audio/midi', 'mid midi', ascii('MThd')],
  ['Ogg audio or video', 'application/ogg', 'ogg oga ogv opus', ascii('OggS')],
  ['Matroska or WebM video', 'video/webm', 'webm mkv', [0x1a, 0x45, 0xdf, 0xa3]],
  ['Flash video', 'video/x-flv', 'flv', ascii('FLV')],
  ['Web font (WOFF)', 'font/woff', 'woff', ascii('wOFF')],
  ['Web font (WOFF2)', 'font/woff2', 'woff2', ascii('wOF2')],
  ['OpenType font', 'font/otf', 'otf', ascii('OTTO')],
  ['TrueType font', 'font/ttf', 'ttf', [0x00, 0x01, 0x00, 0x00, 0x00]],
  ['WebAssembly module', 'application/wasm', 'wasm', [0x00, ...ascii('asm')]],
  ['SQLite database', 'application/vnd.sqlite3', 'sqlite db', ascii('SQLite format 3\0')],
  [
    'Windows program or library',
    'application/vnd.microsoft.portable-executable',
    'exe dll',
    ascii('MZ'),
  ],
  ['Linux program or library (ELF)', 'application/x-elf', 'so elf', [0x7f, ...ascii('ELF')]],
  ['macOS program (Mach-O)', 'application/x-mach-binary', 'dylib', [0xcf, 0xfa, 0xed, 0xfe]],
  [
    'Old Microsoft Office document (doc, xls, ppt) or installer',
    'application/x-ole-storage',
    'doc xls ppt msi',
    [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1],
  ],
  ['Parquet table', 'application/vnd.apache.parquet', 'parquet', ascii('PAR1')],
  ['Debian package', 'application/vnd.debian.binary-package', 'deb', ascii('!<arch>\ndebian')],
  ['RPM package', 'application/x-rpm', 'rpm', [0xed, 0xab, 0xee, 0xdb]],
  [
    'Windows shortcut',
    'application/x-ms-shortcut',
    'lnk',
    [0x4c, 0x00, 0x00, 0x00, 0x01, 0x14, 0x02, 0x00],
  ],
  [
    'PGP public key, armored',
    'application/pgp-keys',
    'asc',
    ascii('-----BEGIN PGP PUBLIC KEY BLOCK-----'),
  ],
  ['PEM certificate or key', 'application/x-pem-file', 'pem crt key', ascii('-----BEGIN ')],
  ['Git packfile', 'application/x-git', 'pack', ascii('PACK')],
  ['Disc image (ISO 9660)', 'application/x-iso9660-image', 'iso', ascii('CD001'), 0x8001],
]

const type = (name, mime, extensions, note) => ({
  name,
  mime,
  extensions: extensions.split(' '),
  note,
})

// RIFF files say what they hold in bytes 8 to 11.
const RIFF = {
  WEBP: ['WebP image', 'image/webp', 'webp'],
  WAVE: ['WAV audio', 'audio/wav', 'wav'],
  'AVI ': ['AVI video', 'video/x-msvideo', 'avi'],
}

// ISO media files (MP4 and its family) name a "brand" in bytes 8 to 11.
const BRANDS = [
  [/^(avif|avis)$/, 'AVIF image', 'image/avif', 'avif'],
  [/^(heic|heix|hevc|heim|heis|mif1|msf1)$/, 'HEIC image', 'image/heic', 'heic heif'],
  [/^qt {2}$/, 'QuickTime video', 'video/quicktime', 'mov'],
  [/^M4A /, 'MPEG-4 audio (AAC)', 'audio/mp4', 'm4a'],
  [/^3g[p2]/, '3GPP video', 'video/3gpp', '3gp'],
  [/^crx /, 'Canon raw photo', 'image/x-canon-cr3', 'cr3'],
]

/** A ZIP file is often something else in a ZIP wrapper: the names inside say what. */
function zipType(bytes) {
  const names = []
  // Local file headers: the name is 30 bytes in, its length at byte 26.
  for (let at = 0; at + 30 <= bytes.length && startsWith(bytes, [0x50, 0x4b, 3, 4], at);) {
    const nameLength = bytes[at + 26] | (bytes[at + 27] << 8)
    const extraLength = bytes[at + 28] | (bytes[at + 29] << 8)
    const size =
      (bytes[at + 18] | (bytes[at + 19] << 8) | (bytes[at + 20] << 16)) + bytes[at + 21] * 2 ** 24
    const name = latin(bytes, at + 30, at + 30 + nameLength)
    const content = at + 30 + nameLength + extraLength
    // EPUB and OpenDocument files start with an uncompressed "mimetype" file.
    if (name === 'mimetype' && names.length === 0) {
      const mime = latin(bytes, content, content + size).trim()
      if (mime === 'application/epub+zip') return type('E-book (EPUB)', mime, 'epub')
      const open = /^application\/vnd\.oasis\.opendocument\.(text|spreadsheet|presentation)$/.exec(
        mime,
      )
      if (open) {
        const extension = { text: 'odt', spreadsheet: 'ods', presentation: 'odp' }[open[1]]
        return type(`OpenDocument ${open[1]}`, mime, extension)
      }
    }
    names.push(name)
    at = content + size
  }
  const has = (start) => names.some((name) => name.startsWith(start))
  const office = 'application/vnd.openxmlformats-officedocument'
  if (has('word/')) return type('Word document', `${office}.wordprocessingml.document`, 'docx')
  if (has('xl/')) return type('Excel workbook', `${office}.spreadsheetml.sheet`, 'xlsx')
  if (has('ppt/'))
    return type('PowerPoint presentation', `${office}.presentationml.presentation`, 'pptx')
  if (has('AndroidManifest.xml'))
    return type('Android app', 'application/vnd.android.package-archive', 'apk')
  if (has('META-INF/')) return type('Java archive', 'application/java-archive', 'jar war')
  if (has('[Content_Types].xml') || has('_rels/')) {
    return type(
      'Office document (Word, Excel or PowerPoint)',
      'application/zip',
      'docx xlsx pptx',
      'The first files inside do not say which of the three it is.',
    )
  }
  return type('ZIP archive', 'application/zip', 'zip')
}

/** Text has no magic number: it is told by what its characters look like. */
function textType(bytes) {
  let text
  let encoding = 'UTF-8'
  if (startsWith(bytes, [0xff, 0xfe]) || startsWith(bytes, [0xfe, 0xff])) {
    encoding = startsWith(bytes, [0xff, 0xfe]) ? 'UTF-16 (little-endian)' : 'UTF-16 (big-endian)'
    text = new TextDecoder(encoding.includes('little') ? 'utf-16le' : 'utf-16be').decode(bytes)
  } else {
    // The sample may end in the middle of a character, so the last bytes do not count.
    const sample = bytes.length > 64 ? bytes.subarray(0, bytes.length - 4) : bytes
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(sample)
    } catch {
      return null
    }
    // Control characters other than tabs and line breaks do not occur in text.
    if (sample.some((byte) => byte < 9 || (byte > 13 && byte < 32 && byte !== 27))) return null
    if (startsWith(bytes, [0xef, 0xbb, 0xbf])) encoding = 'UTF-8 with a byte order mark'
    else if (bytes.every((byte) => byte < 128)) encoding = 'ASCII'
  }
  const note = `Text in ${encoding}.`
  const start = text.replace(/^\u{FEFF}/u, '').trimStart()
  if (/^<svg[\s>]|^<\?xml[^>]*>\s*(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg|<svg[\s>])/i.test(start)) {
    return type('SVG vector image', 'image/svg+xml', 'svg', note)
  }
  if (/^<!DOCTYPE html|^<html[\s>]/i.test(start))
    return type('Web page (HTML)', 'text/html', 'html htm', note)
  if (/^<\?xml/i.test(start)) return type('XML data', 'application/xml', 'xml', note)
  if (start.startsWith('#!')) {
    return type(
      'Script',
      'text/x-shellscript',
      'sh',
      `${note} It starts with ${start.split('\n')[0].trim()}`,
    )
  }
  if (/^[{[]/.test(start)) {
    try {
      JSON.parse(start)
      return type('JSON data', 'application/json', 'json', note)
    } catch {
      // Cut short by the sample, or not JSON at all: either way, it is text.
    }
  }
  return type('Plain text', 'text/plain', 'txt', note)
}

/**
 * The type of a file from its first bytes (64 KB is plenty) as
 * `{ name, mime, extensions, note }`, or null when nothing is recognized.
 */
export function detectFileType(bytes) {
  if (bytes.length === 0) return null
  if (startsWith(bytes, [0x50, 0x4b, 3, 4])) return zipType(bytes)
  if (startsWith(bytes, [0x50, 0x4b, 5, 6]))
    return type('ZIP archive', 'application/zip', 'zip', 'It is empty.')
  if (startsWith(bytes, ascii('RIFF'))) {
    const known = RIFF[latin(bytes, 8, 12)]
    if (known) return type(...known)
  }
  if (startsWith(bytes, ascii('ftyp'), 4)) {
    const brand = latin(bytes, 8, 12)
    const known = BRANDS.find(([pattern]) => pattern.test(brand))
    if (known) return type(...known.slice(1))
    return type('MP4 video', 'video/mp4', 'mp4 m4v', `Its brand is “${brand.trim()}”.`)
  }
  if (startsWith(bytes, [0xca, 0xfe, 0xba, 0xbe])) {
    // Two formats share this start. What follows is a count of processor types
    // in the one, and a version number of 45 or more in the other.
    return (bytes[6] << 8) + bytes[7] < 45 && bytes[4] === 0 && bytes[5] === 0
      ? type('macOS program (Mach-O, for several processors)', 'application/x-mach-binary', 'dylib')
      : type('Java class', 'application/java-vm', 'class')
  }
  const known = SIGNATURES.find(([, , , signature, at = 0]) => startsWith(bytes, signature, at))
  if (known) return type(known[0], known[1], known[2])
  return textType(bytes)
}

/**
 * Whether a file's name fits what it holds: null when the name has no
 * extension or the content is unknown, otherwise a sentence.
 */
export function nameVerdict(fileName, detected) {
  const extension = /\.([^./\\]+)$/.exec(fileName)?.[1].toLowerCase()
  if (!extension || !detected) return null
  if (detected.extensions.includes(extension))
    return `The name fits: .${extension} is a usual extension for this type.`
  // Text files go by many names: source code, configuration, logs.
  if (detected.mime === 'text/plain')
    return `The extension .${extension} is one of the many names plain text goes by.`
  // Text of one kind inside a file named for another is common, and harmless.
  if (detected.note?.startsWith('Text in')) {
    return `The name says .${extension}; the text inside reads as “${detected.name}”, which usually ends in .${detected.extensions[0]}.`
  }
  return `The name says .${extension}, but the bytes say “${detected.name}”, which usually ends in .${detected.extensions[0]}.`
}
