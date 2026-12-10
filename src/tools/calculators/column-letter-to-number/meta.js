export default {
  slug: 'column-letter-to-number',
  title: 'Column letter to number',
  description:
    'Convert spreadsheet column letters such as AB or XFD to their column number, counted from 1 or from 0, one column on each line.',
  kind: 'transform',
  keywords: [
    'excel column to number',
    'spreadsheet column index',
    'column letter to index',
    'google sheets column number',
    'AA to 27',
  ],
  related: ['column-number-to-letter', 'number-base-converter', 'number-to-roman-numerals'],
  inverse: 'column-number-to-letter',
  roundTrip: true,
  notice:
    'A is 1, Z is 26 and AA is 27. The last column of a sheet is XFD (16,384) in Excel and ZZZ (18,278) in Google Sheets.',
}
