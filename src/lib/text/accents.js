// Removing accents: letters are decomposed (é → e + ◌́) and the marks dropped.
// Letters with no decomposition, such as ø and ß, are mapped by hand.
const LETTERS = {
  ø: 'o',
  Ø: 'O',
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ð: 'd',
  Ð: 'D',
  ħ: 'h',
  Ħ: 'H',
  ı: 'i',
  ß: 'ss',
  ẞ: 'SS',
  æ: 'ae',
  Æ: 'AE',
  œ: 'oe',
  Œ: 'OE',
  þ: 'th',
  Þ: 'TH',
}

export function removeAccents(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[øØłŁđĐðÐħĦıßẞæÆœŒþÞ]/g, (char) => LETTERS[char])
    .normalize('NFC')
}
