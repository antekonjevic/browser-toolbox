import { describe, expect, it } from 'vitest'
import { detectFileType, nameVerdict } from './file-types.js'

const ascii = (text) => [...text].map((char) => char.charCodeAt(0))
const utf8 = (text) => new TextEncoder().encode(text)
/** The given start, then zeros up to `length` bytes. */
const file = (start, length = 64) => {
  const bytes = new Uint8Array(Math.max(length, start.length))
  bytes.set(start)
  return bytes
}
const at = (offset, signature, length) => {
  const bytes = new Uint8Array(length)
  bytes.set(signature, offset)
  return bytes
}

/** The start of a ZIP file: a local file header and the content for every entry. */
function zip(entries, extra = []) {
  const out = []
  for (const [name, content = ''] of entries) {
    const size = content.length
    out.push(
      ...[0x50, 0x4b, 3, 4],
      ...new Array(14).fill(0),
      ...[size & 255, (size >> 8) & 255, (size >> 16) & 255, size >>> 24],
      ...[size & 255, (size >> 8) & 255, (size >> 16) & 255, size >>> 24],
      ...[name.length & 255, name.length >> 8],
      ...[extra.length, 0],
      ...ascii(name),
      ...extra,
      ...ascii(content),
    )
  }
  return Uint8Array.from(out)
}

describe('detectFileType', () => {
  it('knows nothing about an empty file', () => {
    expect(detectFileType(new Uint8Array(0))).toBeNull()
  })

  it.each([
    ['PNG image', 'image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    ['JPEG image', 'image/jpeg', [0xff, 0xd8, 0xff, 0xe0]],
    ['GIF image', 'image/gif', ascii('GIF87a')],
    ['GIF image', 'image/gif', ascii('GIF89a')],
    ['BMP image', 'image/bmp', ascii('BM')],
    ['TIFF image', 'image/tiff', [0x49, 0x49, 0x2a, 0x00]],
    ['TIFF image', 'image/tiff', [0x4d, 0x4d, 0x00, 0x2a]],
    ['Icon (ICO)', 'image/x-icon', [0, 0, 1, 0, 1, 0]],
    ['Photoshop document', 'image/vnd.adobe.photoshop', ascii('8BPS')],
    ['JPEG XL image', 'image/jxl', [0xff, 0x0a]],
    ['JPEG XL image', 'image/jxl', [0, 0, 0, 0x0c, ...ascii('JXL '), 0x0d, 0x0a, 0x87, 0x0a]],
    ['PDF document', 'application/pdf', ascii('%PDF-1.7')],
    ['PostScript', 'application/postscript', ascii('%!PS-Adobe-3.0')],
    ['Rich text document', 'application/rtf', ascii('{\\rtf1')],
    ['Gzip-compressed file', 'application/gzip', [0x1f, 0x8b, 8]],
    ['Bzip2-compressed file', 'application/x-bzip2', ascii('BZh9')],
    ['XZ-compressed file', 'application/x-xz', [0xfd, ...ascii('7zXZ'), 0]],
    ['Zstandard-compressed file', 'application/zstd', [0x28, 0xb5, 0x2f, 0xfd]],
    ['7-Zip archive', 'application/x-7z-compressed', [...ascii('7z'), 0xbc, 0xaf, 0x27, 0x1c]],
    ['RAR archive', 'application/vnd.rar', [...ascii('Rar!'), 0x1a, 0x07]],
    ['MP3 audio', 'audio/mpeg', ascii('ID3')],
    ['MP3 audio', 'audio/mpeg', [0xff, 0xfb, 0x90]],
    ['MP3 audio', 'audio/mpeg', [0xff, 0xf3, 0x90]],
    ['FLAC audio', 'audio/flac', ascii('fLaC')],
    ['MIDI music', 'audio/midi', ascii('MThd')],
    ['Ogg audio or video', 'application/ogg', ascii('OggS')],
    ['Matroska or WebM video', 'video/webm', [0x1a, 0x45, 0xdf, 0xa3]],
    ['Flash video', 'video/x-flv', ascii('FLV')],
    ['Web font (WOFF)', 'font/woff', ascii('wOFF')],
    ['Web font (WOFF2)', 'font/woff2', ascii('wOF2')],
    ['OpenType font', 'font/otf', ascii('OTTO')],
    ['TrueType font', 'font/ttf', [0, 1, 0, 0, 0, 0x12]],
    ['WebAssembly module', 'application/wasm', [0, ...ascii('asm'), 1, 0, 0, 0]],
    ['SQLite database', 'application/vnd.sqlite3', ascii('SQLite format 3\0')],
    ['Windows program or library', 'application/vnd.microsoft.portable-executable', ascii('MZ')],
    ['Linux program or library (ELF)', 'application/x-elf', [0x7f, ...ascii('ELF')]],
    ['macOS program (Mach-O)', 'application/x-mach-binary', [0xcf, 0xfa, 0xed, 0xfe]],
    [
      'Old Microsoft Office document (doc, xls, ppt) or installer',
      'application/x-ole-storage',
      [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1],
    ],
    ['Parquet table', 'application/vnd.apache.parquet', ascii('PAR1')],
    ['Debian package', 'application/vnd.debian.binary-package', ascii('!<arch>\ndebian-binary')],
    ['RPM package', 'application/x-rpm', [0xed, 0xab, 0xee, 0xdb]],
    ['Windows shortcut', 'application/x-ms-shortcut', [0x4c, 0, 0, 0, 1, 0x14, 2, 0]],
    [
      'PGP public key, armored',
      'application/pgp-keys',
      ascii('-----BEGIN PGP PUBLIC KEY BLOCK-----\n'),
    ],
    ['PEM certificate or key', 'application/x-pem-file', ascii('-----BEGIN CERTIFICATE-----\n')],
    ['Git packfile', 'application/x-git', ascii('PACK')],
  ])('knows a %s (%s)', (name, mime, start) => {
    const detected = detectFileType(file(start))
    expect(detected).toMatchObject({ name, mime, note: undefined })
    expect(detected.extensions.length).toBeGreaterThan(0)
    // The first bytes alone are enough.
    expect(detectFileType(Uint8Array.from(start))?.name).toBe(name)
  })

  it('finds signatures that are not at the start', () => {
    expect(detectFileType(at(257, ascii('ustar'), 512))).toMatchObject({
      name: 'Tar archive',
      extensions: ['tar'],
    })
    expect(detectFileType(at(0x8001, ascii('CD001'), 0x8800))?.name).toBe('Disc image (ISO 9660)')
  })

  it('reads what a RIFF file holds', () => {
    const riff = (kind) => file([...ascii('RIFF'), 0x24, 0, 0, 0, ...ascii(kind)])
    expect(detectFileType(riff('WEBP'))).toEqual({
      name: 'WebP image',
      mime: 'image/webp',
      extensions: ['webp'],
      note: undefined,
    })
    expect(detectFileType(riff('WAVE'))?.mime).toBe('audio/wav')
    expect(detectFileType(riff('AVI '))?.mime).toBe('video/x-msvideo')
    // Another kind of RIFF file is not known; its bytes are not text either.
    expect(detectFileType(riff('ACON'))).toBeNull()
  })

  it.each([
    ['avif', 'AVIF image', 'image/avif'],
    ['heic', 'HEIC image', 'image/heic'],
    ['mif1', 'HEIC image', 'image/heic'],
    ['qt  ', 'QuickTime video', 'video/quicktime'],
    ['M4A ', 'MPEG-4 audio (AAC)', 'audio/mp4'],
    ['3gp4', '3GPP video', 'video/3gpp'],
    ['crx ', 'Canon raw photo', 'image/x-canon-cr3'],
  ])('reads the brand %j of an ISO media file', (brand, name, mime) => {
    const bytes = file([0, 0, 0, 0x20, ...ascii('ftyp'), ...ascii(brand)])
    expect(detectFileType(bytes)).toMatchObject({ name, mime, note: undefined })
  })

  it('calls any other ISO media file MP4, and names its brand', () => {
    expect(detectFileType(file([0, 0, 0, 0x20, ...ascii('ftypisom')]))).toEqual({
      name: 'MP4 video',
      mime: 'video/mp4',
      extensions: ['mp4', 'm4v'],
      note: 'Its brand is \u{201c}isom\u{201d}.',
    })
    expect(detectFileType(file([0, 0, 0, 0x20, ...ascii('ftypM4V ')]))?.note).toBe(
      'Its brand is \u{201c}M4V\u{201d}.',
    )
  })

  it('tells a Java class from a Mach-O program for several processors', () => {
    const cafe = [0xca, 0xfe, 0xba, 0xbe]
    expect(detectFileType(file([...cafe, 0, 0, 0, 2]))?.name).toBe(
      'macOS program (Mach-O, for several processors)',
    )
    // Java 8 is version 52.
    expect(detectFileType(file([...cafe, 0, 0, 0, 52]))).toMatchObject({
      name: 'Java class',
      extensions: ['class'],
    })
    expect(detectFileType(file([...cafe, 0, 3, 0, 45]))?.name).toBe('Java class')
    expect(detectFileType(file([...cafe, 0, 0, 1, 0]))?.name).toBe('Java class')
  })

  describe('ZIP files', () => {
    it('calls a ZIP file with ordinary names a ZIP archive', () => {
      expect(detectFileType(zip([['readme.txt', 'hello'], ['src/main.c']]))).toEqual({
        name: 'ZIP archive',
        mime: 'application/zip',
        extensions: ['zip'],
        note: undefined,
      })
      // Cut off in the middle of the first header.
      expect(detectFileType(Uint8Array.from([0x50, 0x4b, 3, 4, 20, 0]))?.name).toBe('ZIP archive')
    })

    it('knows an empty ZIP file', () => {
      expect(detectFileType(file([0x50, 0x4b, 5, 6]))).toMatchObject({
        name: 'ZIP archive',
        note: 'It is empty.',
      })
    })

    it.each([
      ['word/document.xml', 'Word document', 'docx'],
      ['xl/workbook.xml', 'Excel workbook', 'xlsx'],
      ['ppt/presentation.xml', 'PowerPoint presentation', 'pptx'],
    ])('reads the names inside: %s', (name, type, extension) => {
      const bytes = zip([
        ['[Content_Types].xml', '<Types/>'],
        ['_rels/.rels', '<r/>'],
        [name, '<x/>'],
      ])
      expect(detectFileType(bytes)).toMatchObject({ name: type, extensions: [extension] })
    })

    it('reads past the extra field of an entry', () => {
      const bytes = zip([['a.txt', 'aaaa'], ['word/document.xml']], [1, 2, 3, 4])
      expect(detectFileType(bytes)?.name).toBe('Word document')
    })

    it('says so when the first names give an Office file but not which', () => {
      expect(detectFileType(zip([['[Content_Types].xml', '<Types/>']]))).toEqual({
        name: 'Office document (Word, Excel or PowerPoint)',
        mime: 'application/zip',
        extensions: ['docx', 'xlsx', 'pptx'],
        note: 'The first files inside do not say which of the three it is.',
      })
      expect(detectFileType(zip([['_rels/.rels', '<r/>']]))?.name).toBe(
        'Office document (Word, Excel or PowerPoint)',
      )
    })

    it('knows Android apps and Java archives', () => {
      expect(
        detectFileType(
          zip([
            ['META-INF/MANIFEST.MF', 'x'],
            ['AndroidManifest.xml', 'x'],
          ]),
        ),
      ).toMatchObject({
        name: 'Android app',
        extensions: ['apk'],
      })
      expect(
        detectFileType(zip([['META-INF/MANIFEST.MF', 'x'], ['com/example/Main.class']])),
      ).toMatchObject({
        name: 'Java archive',
        extensions: ['jar', 'war'],
      })
    })

    it('reads the mimetype file that EPUB and OpenDocument files start with', () => {
      expect(
        detectFileType(zip([['mimetype', 'application/epub+zip'], ['META-INF/container.xml']])),
      ).toEqual({
        name: 'E-book (EPUB)',
        mime: 'application/epub+zip',
        extensions: ['epub'],
        note: undefined,
      })
      const open = (kind) =>
        detectFileType(zip([['mimetype', `application/vnd.oasis.opendocument.${kind}\n`]]))
      expect(open('text')).toMatchObject({ name: 'OpenDocument text', extensions: ['odt'] })
      expect(open('spreadsheet')).toMatchObject({
        name: 'OpenDocument spreadsheet',
        mime: 'application/vnd.oasis.opendocument.spreadsheet',
        extensions: ['ods'],
      })
      expect(open('presentation')?.extensions).toEqual(['odp'])
    })

    it('goes by the other names when the mimetype is of another kind, or not first', () => {
      expect(detectFileType(zip([['mimetype', 'application/x-krita'], ['a.png']]))?.name).toBe(
        'ZIP archive',
      )
      expect(
        detectFileType(
          zip([
            ['a.txt', 'x'],
            ['mimetype', 'application/epub+zip'],
          ]),
        )?.name,
      ).toBe('ZIP archive')
    })
  })

  describe('text', () => {
    const detect = (text) => detectFileType(utf8(text))

    it('calls ordinary text plain text, and names its encoding', () => {
      expect(detect('Hello, world.\n')).toEqual({
        name: 'Plain text',
        mime: 'text/plain',
        extensions: ['txt'],
        note: 'Text in ASCII.',
      })
      expect(detect('Na\u{ef}ve caf\u{e9}\n')?.note).toBe('Text in UTF-8.')
      expect(detect('\u{feff}Hello')?.note).toBe('Text in UTF-8 with a byte order mark.')
      // An escape character is at home in a terminal log.
      expect(detect('\u{1b}[31mred\u{1b}[0m\ttab\r\n')?.name).toBe('Plain text')
    })

    it('reads UTF-16 with a byte order mark', () => {
      const le = Uint8Array.from([0xff, 0xfe, 0x48, 0, 0x69, 0])
      const be = Uint8Array.from([0xfe, 0xff, 0, 0x3c, 0, 0x3f, 0, 0x78, 0, 0x6d, 0, 0x6c])
      expect(detectFileType(le)).toMatchObject({
        name: 'Plain text',
        note: 'Text in UTF-16 (little-endian).',
      })
      expect(detectFileType(be)).toMatchObject({
        name: 'XML data',
        note: 'Text in UTF-16 (big-endian).',
      })
    })

    it.each([
      ['<svg xmlns="http://www.w3.org/2000/svg"></svg>', 'SVG vector image', 'image/svg+xml'],
      ['<svg>', 'SVG vector image', 'image/svg+xml'],
      [
        '<?xml version="1.0"?>\n<!-- made by hand -->\n<svg width="1">',
        'SVG vector image',
        'image/svg+xml',
      ],
      [
        '<?xml version="1.0"?><!DOCTYPE svg PUBLIC "x" "y"><svg>',
        'SVG vector image',
        'image/svg+xml',
      ],
      ['\n  <!DOCTYPE html>\n<html>', 'Web page (HTML)', 'text/html'],
      ['<!doctype html>', 'Web page (HTML)', 'text/html'],
      ['<html lang="en">', 'Web page (HTML)', 'text/html'],
      ['<HTML>', 'Web page (HTML)', 'text/html'],
      ['<?xml version="1.0"?>\n<feed/>', 'XML data', 'application/xml'],
      ['{"a": [1, 2, 3]}\n', 'JSON data', 'application/json'],
      ['[1, 2, 3]', 'JSON data', 'application/json'],
      ['{"cut": "short', 'Plain text', 'text/plain'],
      ['[section]\nkey = value\n', 'Plain text', 'text/plain'],
      ['<svgfoo>', 'Plain text', 'text/plain'],
      ['<p>Not a whole page</p>', 'Plain text', 'text/plain'],
    ])('reads %j as %s', (text, name, mime) => {
      expect(detect(text)).toMatchObject({ name, mime })
      expect(detect(text).note).toMatch(/^Text in /)
    })

    it('shows the first line of a script', () => {
      expect(detect('#!/usr/bin/env python3  \nprint("hi")\n')).toEqual({
        name: 'Script',
        mime: 'text/x-shellscript',
        extensions: ['sh'],
        note: 'Text in ASCII. It starts with #!/usr/bin/env python3',
      })
    })

    it('does not mind a sample that ends in the middle of a character', () => {
      const whole = utf8(`${'x'.repeat(70)}\u{1f600}`)
      expect(detectFileType(whole.subarray(0, whole.length - 2))?.name).toBe('Plain text')
      // In a short file, a broken character is a broken file.
      expect(detectFileType(utf8('ab\u{1f600}').subarray(0, 4))).toBeNull()
    })

    it('does not call bytes text', () => {
      expect(detectFileType(Uint8Array.from([0xc3, 0x28, 0xa0, 0xa1]))).toBeNull()
      expect(detectFileType(Uint8Array.from([0x61, 0x00, 0x62]))).toBeNull()
      expect(detectFileType(Uint8Array.from([0x61, 0x1f, 0x62]))).toBeNull()
      expect(detectFileType(file(ascii('abc'), 100))).toBeNull()
    })
  })
})

describe('nameVerdict', () => {
  const png = detectFileType(file([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  const jpeg = detectFileType(file([0xff, 0xd8, 0xff]))
  const plain = detectFileType(utf8('hello'))
  const json = detectFileType(utf8('{"a": 1}'))

  it('has nothing to say without an extension or a type', () => {
    expect(nameVerdict('README', png)).toBeNull()
    expect(nameVerdict('archive.tar/README', png)).toBeNull()
    expect(nameVerdict('folder.d\\file', png)).toBeNull()
    expect(nameVerdict('photo.png', null)).toBeNull()
  })

  it('says when the name fits', () => {
    expect(nameVerdict('photo.png', png)).toBe(
      'The name fits: .png is a usual extension for this type.',
    )
    expect(nameVerdict('PHOTO.JPEG', jpeg)).toBe(
      'The name fits: .jpeg is a usual extension for this type.',
    )
    expect(nameVerdict('data.backup.json', json)).toMatch(/^The name fits: \.json/)
  })

  it('says when the bytes are of another type', () => {
    expect(nameVerdict('photo.jpg', png)).toBe(
      'The name says .jpg, but the bytes say \u{201c}PNG image\u{201d}, which usually ends in .png.',
    )
    expect(nameVerdict('invoice.pdf', jpeg)).toBe(
      'The name says .pdf, but the bytes say \u{201c}JPEG image\u{201d}, which usually ends in .jpg.',
    )
  })

  it('is mild about text', () => {
    expect(nameVerdict('main.rs', plain)).toBe(
      'The extension .rs is one of the many names plain text goes by.',
    )
    expect(nameVerdict('settings.conf', json)).toBe(
      'The name says .conf; the text inside reads as \u{201c}JSON data\u{201d}, which usually ends in .json.',
    )
  })
})
