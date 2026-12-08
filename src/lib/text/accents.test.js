import { describe, expect, it } from 'vitest'
import { removeAccents } from './accents.js'

describe('removeAccents', () => {
  it('removes marks and maps letters without a decomposition', () => {
    expect(removeAccents('Crème brûlée à São Paulo')).toBe('Creme brulee a Sao Paulo')
    expect(removeAccents('Øresund, Łódź, Straße, Æsir, Þór, Đorđe')).toBe(
      'Oresund, Lodz, Strasse, AEsir, THor, Dorde',
    )
  })

  it('leaves other scripts and symbols alone', () => {
    expect(removeAccents('漢字 👍🏽 ñ')).toBe('漢字 👍🏽 n')
  })
})
