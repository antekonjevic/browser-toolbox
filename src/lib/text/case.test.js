import { describe, expect, it } from 'vitest'
import {
  camelCase,
  caseWords,
  cobolCase,
  constantCase,
  kebabCase,
  pascalCase,
  sentenceCase,
  snakeCase,
  titleCase,
  trainCase,
} from './case.js'

describe('caseWords', () => {
  it.each([
    ['parseHTTPResponse', ['parse', 'HTTP', 'Response']],
    ['parse_http_response', ['parse', 'http', 'response']],
    ['Parse HTTP response!', ['Parse', 'HTTP', 'response']],
    ['kebab-case-name', ['kebab', 'case', 'name']],
    ['version2Beta', ['version2', 'Beta']],
    ['XMLHttpRequest', ['XML', 'Http', 'Request']],
    ["don't stop", ['dont', 'stop']],
    ['  spaced   out  ', ['spaced', 'out']],
    ['größeÄnderung', ['größe', 'Änderung']],
    ['', []],
    ['--', []],
  ])('%j', (text, words) => {
    expect(caseWords(text)).toEqual(words)
  })
})

describe('the cases of names', () => {
  const name = 'parse HTTP-response_v2'
  it('writes one name in every case', () => {
    expect(camelCase(name)).toBe('parseHttpResponseV2')
    expect(pascalCase(name)).toBe('ParseHttpResponseV2')
    expect(snakeCase(name)).toBe('parse_http_response_v2')
    expect(constantCase(name)).toBe('PARSE_HTTP_RESPONSE_V2')
    expect(kebabCase(name)).toBe('parse-http-response-v2')
    expect(trainCase(name)).toBe('Parse-Http-Response-V2')
    expect(cobolCase(name)).toBe('PARSE-HTTP-RESPONSE-V2')
  })

  it('converts between them, and gives nothing for no words', () => {
    expect(snakeCase('someVariableName')).toBe('some_variable_name')
    expect(camelCase('SOME_CONSTANT_NAME')).toBe('someConstantName')
    expect(kebabCase('BackgroundColor')).toBe('background-color')
    expect(camelCase('')).toBe('')
    expect(constantCase(' !! ')).toBe('')
  })
})

describe('titleCase', () => {
  it.each([
    ['the lord of the rings', 'The Lord of the Rings'],
    ['a tale of two cities', 'A Tale of Two Cities'],
    ['what is it good for', 'What Is It Good For'],
    ['war and peace: a novel in four parts', 'War and Peace: A Novel in Four Parts'],
    ['THE OLD MAN AND THE SEA', 'The Old Man and the Sea'],
    ['how to use an iPhone with NASA data', 'How to Use an iPhone With NASA Data'],
    ['state-of-the-art design', 'State-of-the-Art Design'],
    ['"the end" is near', '"The End" Is Near'],
    ['is it over? the answer', 'Is It Over? The Answer'],
    ['  keeps   its  spaces ', '  Keeps   Its  Spaces '],
    ['', ''],
  ])('%j', (line, title) => {
    expect(titleCase(line)).toBe(title)
  })

  it('gives every word a capital on request', () => {
    expect(titleCase('the lord of the rings', { every: true })).toBe('The Lord Of The Rings')
    expect(titleCase('state-of-the-art', { every: true })).toBe('State-Of-The-Art')
  })
})

describe('sentenceCase', () => {
  it('starts sentences and lines with a capital', () => {
    expect(sentenceCase('THE QUICK BROWN FOX. IT JUMPS! does it? yes…  indeed')).toBe(
      'The quick brown fox. It jumps! Does it? Yes…  Indeed',
    )
    expect(sentenceCase('first line\nsecond line\r\n"quoted" start. (and more)')).toBe(
      'First line\nSecond line\r\n"Quoted" start. (And more)',
    )
    expect(sentenceCase('He said "stop." then left.')).toBe('He said "stop." Then left.')
  })

  it('writes the word I with a capital, and no other i', () => {
    expect(sentenceCase("WHEN I SAY I'M SURE, I'LL MEAN IT. I'VE SAID I'D TRY")).toBe(
      "When I say I'm sure, I'll mean it. I've said I'd try",
    )
    expect(sentenceCase('IT IS IN ITALY')).toBe('It is in italy')
    expect(sentenceCase("the i's and the wi-fi")).toBe("The i's and the wi-fi")
  })

  it('keeps words in capitals on request, unless everything is in capitals', () => {
    expect(sentenceCase('The NASA Launch Was At 9AM. HTTP2 Is Here', { keepCapitals: true })).toBe(
      'The NASA launch was at 9am. HTTP2 is here',
    )
    expect(sentenceCase('The NASA Launch')).toBe('The nasa launch')
    expect(sentenceCase('THE NASA LAUNCH', { keepCapitals: true })).toBe('The nasa launch')
    expect(sentenceCase('A plan', { keepCapitals: true })).toBe('A plan')
    expect(sentenceCase('')).toBe('')
  })
})
