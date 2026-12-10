import { describe, expect, it } from 'vitest'
import { ToolError } from '#toolkit/tool-error.js'
import {
  EARTH_RADIUS,
  bearing,
  compassPoint,
  distance,
  midpoint,
  readAngle,
  readCoordinates,
  readPlace,
  writeDms,
} from './coordinates.js'

describe('readAngle', () => {
  it.each([
    ['48.8566', 48.8566, null],
    ['-33.865', -33.865, null],
    ['+12', 12, null],
    ['48\u{b0}51\'24"N', 48.85666666666667, 'lat'],
    ['48\u{b0} 51\' 24" N', 48.85666666666667, 'lat'],
    ['48\u{b0}51\u{2032}24\u{2033}N', 48.85666666666667, 'lat'],
    ['48\u{b0}51\u{2019}24\u{201d} n', 48.85666666666667, 'lat'],
    ["48\u{b0}51'24''N", 48.85666666666667, 'lat'],
    ['N 48 51 24', 48.85666666666667, 'lat'],
    ['N48\u{b0}51\'24"', 48.85666666666667, 'lat'],
    ['48 51 24 N', 48.85666666666667, 'lat'],
    ['48:51:24', 48.85666666666667, null],
    ['-33:51:54', -33.865, null],
    ['33\u{b0}51\'54"S', -33.865, 'lat'],
    ['2\u{b0}21\'8"E', 2.352222222222222, 'lon'],
    ['74\u{b0}0\'21.6"W', -74.006, 'lon'],
    ["48\u{b0}51.4'N", 48.85666666666667, 'lat'],
    ['48\u{b0}51.4 N', 48.85666666666667, 'lat'],
    ['48.8566\u{b0} N', 48.8566, 'lat'],
    ['48\u{ba}', 48, null],
    ['2.3522 W', -2.3522, 'lon'],
    ['W 2.3522', -2.3522, 'lon'],
    ['\u{2212}0.1278', -0.1278, null],
    ["250\u{b0}30'", 250.5, null],
    ['90 N', 90, 'lat'],
    ['180 E', 180, 'lon'],
    ['0', 0, null],
  ])('reads %s', (text, degrees, axis) => {
    const angle = readAngle(text)
    expect(angle.degrees).toBeCloseTo(degrees, 10)
    expect(angle.axis).toBe(axis)
  })

  it.each([
    ['', 'is not a coordinate.'],
    ['north', 'is not a coordinate.'],
    ['N', 'is not a coordinate.'],
    ['48 51 24 12', 'is not a coordinate.'],
    ['48.5 30 N', 'only the last part can have decimals'],
    ['48 30.5 20', 'only the last part can have decimals'],
    ['48 60 0', 'minutes and seconds stop at 59'],
    ['48 59 60', 'minutes and seconds stop at 59'],
    ['-48 N', 'both a minus sign and a letter'],
    ['91 N', 'a latitude stops at 90'],
    ['90 0 1 S', 'a latitude stops at 90'],
    ['181 W', 'a longitude stops at 180'],
    ['361', 'is not a coordinate.'],
  ])('refuses "%s"', (text, message) => {
    expect(() => readAngle(text)).toThrow(ToolError)
    expect(() => readAngle(text)).toThrow(message)
  })
})

describe('readPlace', () => {
  it.each([
    ['48.8566, 2.3522', 48.8566, 2.3522],
    ['48.8566,2.3522', 48.8566, 2.3522],
    ['48.8566 2.3522', 48.8566, 2.3522],
    ['48.8566\u{b0} 2.3522\u{b0}', 48.8566, 2.3522],
    ['40.7128; -74.0060', 40.7128, -74.006],
    ['-33.865 151.2094', -33.865, 151.2094],
    ['48\u{b0}51\'24"N 2\u{b0}21\'8"E', 48.85666666666667, 2.352222222222222],
    ['48\u{b0}51\'24"N, 2\u{b0}21\'8"E', 48.85666666666667, 2.352222222222222],
    ['48\u{b0}51\'24"N2\u{b0}21\'8"E', 48.85666666666667, 2.352222222222222],
    ['2\u{b0}21\'8"E 48\u{b0}51\'24"N', 48.85666666666667, 2.352222222222222],
    ['N 48 51 24 E 2 21 8', 48.85666666666667, 2.352222222222222],
    ['N48.8566 W74.006', 48.8566, -74.006],
    ['48 51 24 N 2 21 8 E', 48.85666666666667, 2.352222222222222],
    ['48 51 24, 2 21 8', 48.85666666666667, 2.352222222222222],
    ['33.865 S, 151.2094 E', -33.865, 151.2094],
    ['151.2094 E, 33.865 S', -33.865, 151.2094],
    ['40.7128 N, -74.0060', 40.7128, -74.006],
    ['-74.0060, 40.7128 N', 40.7128, -74.006],
    ['90, 180', 90, 180],
    ['-90, -180', -90, -180],
  ])('reads %s', (text, lat, lon) => {
    const place = readPlace(text)
    expect(place.lat).toBeCloseTo(lat, 10)
    expect(place.lon).toBeCloseTo(lon, 10)
  })

  it.each([
    ['', 'is not a latitude and a longitude'],
    ['48.8566', 'is not a latitude and a longitude'],
    ['Paris', 'is not a latitude and a longitude'],
    ['1, 2, 3', 'is not a latitude and a longitude'],
    ['48 N, 49 N', 'needs one latitude (N or S) and one longitude (E or W)'],
    ['2 E, 3 W', 'needs one latitude'],
    ['91, 0', 'off the globe'],
    ['0, 181', 'off the globe'],
    ['48, abc', 'is not a coordinate'],
  ])('refuses "%s"', (text, message) => {
    expect(() => readPlace(text, 'The start')).toThrow(ToolError)
    expect(() => readPlace(text, 'The start')).toThrow(message)
  })

  it('names what it was reading', () => {
    expect(() => readPlace('x', 'The start')).toThrow(/^The start is not/)
    expect(() => readPlace('x')).toThrow(/^That is not/)
  })
})

describe('readCoordinates', () => {
  it('reads a place or a single angle', () => {
    expect(readCoordinates('48.5, 2.25')).toEqual({ lat: 48.5, lon: 2.25 })
    expect(readCoordinates('48.5 N')).toEqual({ degrees: 48.5, axis: 'lat' })
    expect(readCoordinates('-12.5')).toEqual({ degrees: -12.5, axis: null })
  })

  it('names the line in an error about a place', () => {
    expect(() => readCoordinates('95, 10')).toThrow('\u{201c}95, 10\u{201d} is off the globe')
    expect(() => readCoordinates('nowhere')).toThrow('is not a coordinate')
  })
})

describe('writeDms', () => {
  it.each([
    [48.85666666666667, {}, '48\u{b0}51\'24.0"'],
    [48.8566, { axis: 'lat' }, '48\u{b0}51\'23.8"N'],
    [-33.865, { axis: 'lat' }, '33\u{b0}51\'54.0"S'],
    [2.3522, { axis: 'lon', places: 2 }, '2\u{b0}21\'7.92"E'],
    [-74.006, { axis: 'lon', places: 0 }, '74\u{b0}0\'22"W'],
    [-74.006, { places: 0 }, '-74\u{b0}0\'22"'],
    [0, { axis: 'lat' }, '0\u{b0}0\'0.0"N'],
    [-0.000001, { axis: 'lon' }, '0\u{b0}0\'0.0"E'],
    [-0.000001, {}, '0\u{b0}0\'0.0"'],
    // Rounding carries into the minutes and the degrees.
    [48.99999999, { axis: 'lat' }, '49\u{b0}0\'0.0"N'],
    [10.9999, { places: 0 }, '11\u{b0}0\'0"'],
    [10.016662, { places: 0 }, '10\u{b0}1\'0"'],
    [48.8566, { axis: 'lat', form: 'dm', places: 3 }, "48\u{b0}51.396'N"],
    [-0.1278, { axis: 'lon', form: 'dm' }, "0\u{b0}7.7'W"],
    [12.99999, { form: 'dm', places: 2 }, "13\u{b0}0.00'"],
  ])('writes %d with %o', (degrees, options, expected) => {
    expect(writeDms(degrees, options)).toBe(expected)
  })

  it('gives back what readAngle read', () => {
    for (const degrees of [48.8566, -33.865, 0.0001, 179.9999, -89.99999]) {
      expect(readAngle(writeDms(degrees, { places: 4 })).degrees).toBeCloseTo(degrees, 6)
    }
  })
})

const LONDON = { lat: 51.5074, lon: -0.1278 }
const NEW_YORK = { lat: 40.7128, lon: -74.006 }
const SYDNEY = { lat: -33.8688, lon: 151.2093 }

describe('distance', () => {
  it('is zero between a place and itself', () => {
    expect(distance(LONDON, LONDON)).toBe(0)
  })

  it('is a quarter of the way round from the equator to a pole', () => {
    const quarter = (Math.PI * EARTH_RADIUS) / 2
    expect(distance({ lat: 0, lon: 0 }, { lat: 90, lon: 0 })).toBeCloseTo(quarter, 6)
    expect(distance({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })).toBeCloseTo(quarter, 6)
  })

  it('is half the way round between opposite places', () => {
    expect(distance({ lat: 30, lon: 20 }, { lat: -30, lon: -160 })).toBeCloseTo(
      Math.PI * EARTH_RADIUS,
      6,
    )
  })

  it('matches known distances', () => {
    expect(distance(LONDON, NEW_YORK)).toBeCloseTo(5570.2, 0)
    expect(distance(LONDON, SYDNEY)).toBeCloseTo(16993.9, 0)
    expect(distance(NEW_YORK, LONDON)).toBeCloseTo(distance(LONDON, NEW_YORK), 9)
  })

  it('crosses the date line the short way', () => {
    expect(distance({ lat: 0, lon: 179 }, { lat: 0, lon: -179 })).toBeCloseTo(222.39, 1)
  })
})

describe('bearing', () => {
  it('points along the axes', () => {
    expect(bearing({ lat: 0, lon: 0 }, { lat: 10, lon: 0 })).toBeCloseTo(0, 9)
    expect(bearing({ lat: 0, lon: 0 }, { lat: 0, lon: 10 })).toBeCloseTo(90, 9)
    expect(bearing({ lat: 0, lon: 0 }, { lat: -10, lon: 0 })).toBeCloseTo(180, 9)
    expect(bearing({ lat: 0, lon: 0 }, { lat: 0, lon: -10 })).toBeCloseTo(270, 9)
  })

  it('sets out north of west from London to New York', () => {
    expect(bearing(LONDON, NEW_YORK)).toBeCloseTo(288.3, 1)
    expect(bearing(NEW_YORK, LONDON)).toBeCloseTo(51.2, 1)
  })
})

describe('compassPoint', () => {
  it.each([
    [0, 'N'],
    [11, 'N'],
    [12, 'NNE'],
    [45, 'NE'],
    [90, 'E'],
    [180, 'S'],
    [247.5, 'WSW'],
    [288.3, 'WNW'],
    [349, 'N'],
    [359.9, 'N'],
  ])('%d is %s', (degrees, point) => {
    expect(compassPoint(degrees)).toBe(point)
  })
})

describe('midpoint', () => {
  it('lies halfway on the equator and on a meridian', () => {
    const equator = midpoint({ lat: 0, lon: 10 }, { lat: 0, lon: 50 })
    expect(equator.lat).toBeCloseTo(0, 9)
    expect(equator.lon).toBeCloseTo(30, 9)
    const meridian = midpoint({ lat: 10, lon: 20 }, { lat: 50, lon: 20 })
    expect(meridian.lat).toBeCloseTo(30, 9)
    expect(meridian.lon).toBeCloseTo(20, 9)
  })

  it('is as far from one end as from the other', () => {
    const middle = midpoint(LONDON, NEW_YORK)
    expect(distance(LONDON, middle)).toBeCloseTo(distance(middle, NEW_YORK), 6)
    expect(distance(LONDON, middle)).toBeCloseTo(distance(LONDON, NEW_YORK) / 2, 6)
    expect(middle.lat).toBeCloseTo(52.37, 1)
    expect(middle.lon).toBeCloseTo(-41.29, 1)
  })

  it('stays within 180 degrees across the date line', () => {
    const middle = midpoint({ lat: 0, lon: 170 }, { lat: 0, lon: -170 })
    expect(Math.abs(middle.lon)).toBeCloseTo(180, 9)
  })
})
