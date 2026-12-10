export default {
  slug: 'column-number-to-letter',
  title: 'Column number to letter',
  description:
    'Convert a column number to the letters a spreadsheet uses, such as 28 to AB, counted from 1 or from 0, one number on each line.',
  kind: 'transform',
  keywords: [
    'excel column number to letter',
    'column index to letter',
    'spreadsheet column name',
    'google sheets column letter',
    '27 to AA',
  ],
  related: ['column-letter-to-number', 'number-base-converter', 'number-to-roman-numerals'],
  inverse: 'column-letter-to-number',
  roundTrip: true,
  notice:
    'A is 1, Z is 26 and AA is 27. The last column of a sheet is XFD (16,384) in Excel and ZZZ (18,278) in Google Sheets.',
}
