// The units of each converter, with their sizes in one base unit. The sizes
// are the exact definitions where there is one (the inch, the pound, the
// calorie), and the conventional value otherwise.
import { ToolError } from '#toolkit/tool-error.js'

const unit = (id, label, symbol, size) => ({ id, label, symbol, size })

// Base: the meter.
export const LENGTH = [
  unit('nm', 'Nanometers', 'nm', 1e-9),
  unit('um', 'Micrometers', '\u{b5}m', 1e-6),
  unit('mm', 'Millimeters', 'mm', 0.001),
  unit('cm', 'Centimeters', 'cm', 0.01),
  unit('m', 'Meters', 'm', 1),
  unit('km', 'Kilometers', 'km', 1000),
  unit('in', 'Inches', 'in', 0.0254),
  unit('ft', 'Feet', 'ft', 0.3048),
  unit('yd', 'Yards', 'yd', 0.9144),
  unit('mi', 'Miles', 'mi', 1609.344),
  unit('nmi', 'Nautical miles', 'nmi', 1852),
]

// Base: the kilogram.
export const WEIGHT = [
  unit('mg', 'Milligrams', 'mg', 1e-6),
  unit('g', 'Grams', 'g', 0.001),
  unit('kg', 'Kilograms', 'kg', 1),
  unit('t', 'Metric tons', 't', 1000),
  unit('oz', 'Ounces', 'oz', 0.028349523125),
  unit('lb', 'Pounds', 'lb', 0.45359237),
  unit('st', 'Stone', 'st', 6.35029318),
  unit('ton', 'US tons', 'short tons', 907.18474),
  unit('longton', 'UK tons', 'long tons', 1016.0469088),
]

// A billionth of a degree: what is left of 273.15 added and taken away again.
const degrees = (value) => Math.round(value * 1e9) / 1e9

// Base: the kelvin.
export const TEMPERATURE = [
  {
    id: 'c',
    label: 'Celsius',
    symbol: '\u{b0}C',
    toBase: (value) => value + 273.15,
    fromBase: (kelvin) => degrees(kelvin - 273.15),
  },
  {
    id: 'f',
    label: 'Fahrenheit',
    symbol: '\u{b0}F',
    toBase: (value) => ((value + 459.67) * 5) / 9,
    fromBase: (kelvin) => degrees((kelvin * 9) / 5 - 459.67),
  },
  unit('k', 'Kelvin', 'K', 1),
  unit('r', 'Rankine', '\u{b0}R', 5 / 9),
]

/** Nothing is colder than 0 K. A millionth of a kelvin below it is rounding, not input. */
export function aboveAbsoluteZero(kelvin) {
  if (kelvin < -1e-6) {
    throw new ToolError(
      'That is below absolute zero (\u{2212}273.15 \u{b0}C, \u{2212}459.67 \u{b0}F, 0 K), the coldest there is.',
    )
  }
}

// Base: the bit. The decimal units count in thousands, the binary ones in 1,024s.
export const DATA_SIZE = [
  unit('bit', 'Bits', 'bit', 1),
  unit('kbit', 'Kilobits', 'kbit', 1e3),
  unit('mbit', 'Megabits', 'Mbit', 1e6),
  unit('gbit', 'Gigabits', 'Gbit', 1e9),
  unit('byte', 'Bytes', 'B', 8),
  unit('kb', 'Kilobytes', 'kB', 8e3),
  unit('mb', 'Megabytes', 'MB', 8e6),
  unit('gb', 'Gigabytes', 'GB', 8e9),
  unit('tb', 'Terabytes', 'TB', 8e12),
  unit('pb', 'Petabytes', 'PB', 8e15),
  unit('kib', 'Kibibytes', 'KiB', 8 * 1024),
  unit('mib', 'Mebibytes', 'MiB', 8 * 1024 ** 2),
  unit('gib', 'Gibibytes', 'GiB', 8 * 1024 ** 3),
  unit('tib', 'Tebibytes', 'TiB', 8 * 1024 ** 4),
  unit('pib', 'Pebibytes', 'PiB', 8 * 1024 ** 5),
]

// Base: the pascal.
export const PRESSURE = [
  unit('pa', 'Pascals', 'Pa', 1),
  unit('kpa', 'Kilopascals', 'kPa', 1e3),
  unit('mpa', 'Megapascals', 'MPa', 1e6),
  unit('bar', 'Bar', 'bar', 1e5),
  unit('mbar', 'Millibar (hectopascals)', 'mbar', 100),
  unit('psi', 'Pounds per square inch', 'psi', 6894.757293168361),
  unit('atm', 'Atmospheres', 'atm', 101325),
  // The torr, 1/760 of an atmosphere. The conventional millimeter of mercury
  // is one part in seven million larger.
  unit('mmhg', 'Millimeters of mercury (torr)', 'mmHg', 101325 / 760),
  unit('inhg', 'Inches of mercury', 'inHg', 3386.389),
]

// A foot (0.3048 m) times a pound of force (4.4482216152605 N), in joules.
const FOOT_POUND = 0.3048 * 4.4482216152605

// Base: the joule. The calorie is the thermochemical one (4.184 J), and the
// BTU the International Table one.
export const ENERGY = [
  unit('j', 'Joules', 'J', 1),
  unit('kj', 'Kilojoules', 'kJ', 1e3),
  unit('mj', 'Megajoules', 'MJ', 1e6),
  unit('cal', 'Calories (thermochemical)', 'cal', 4.184),
  unit('kcal', 'Kilocalories (food calories)', 'kcal', 4184),
  unit('wh', 'Watt-hours', 'Wh', 3600),
  unit('kwh', 'Kilowatt-hours', 'kWh', 3.6e6),
  unit('btu', 'British thermal units (IT)', 'BTU', 1055.05585262),
  unit('ftlb', 'Foot-pounds', 'ft\u{b7}lbf', FOOT_POUND),
  unit('ev', 'Electronvolts', 'eV', 1.602176634e-19),
]

// Base: the watt.
export const POWER = [
  unit('w', 'Watts', 'W', 1),
  unit('kw', 'Kilowatts', 'kW', 1e3),
  unit('mw', 'Megawatts', 'MW', 1e6),
  unit('hp', 'Horsepower (mechanical)', 'hp', 745.6998715822702),
  unit('ps', 'Horsepower (metric)', 'PS', 735.49875),
  unit('btuh', 'BTU (IT) per hour', 'BTU/h', 1055.05585262 / 3600),
  unit('kcalh', 'Kilocalories per hour', 'kcal/h', 4184 / 3600),
  unit('ftlbs', 'Foot-pounds per second', 'ft\u{b7}lbf/s', FOOT_POUND),
  unit('tr', 'Tons of refrigeration', 'TR', 3516.8528420667),
]

// Base: the degree.
export const ANGLE = [
  unit('deg', 'Degrees', '\u{b0}', 1),
  unit('rad', 'Radians', 'rad', 180 / Math.PI),
  unit('mrad', 'Milliradians', 'mrad', 0.18 / Math.PI),
  unit('grad', 'Gradians', 'gon', 0.9),
  unit('turn', 'Turns', 'turns', 360),
  unit('arcmin', 'Minutes of arc', 'arcmin', 1 / 60),
  unit('arcsec', 'Seconds of arc', 'arcsec', 1 / 3600),
]

/** A unit that is one over the base: the time one cycle takes, the distance on one unit of fuel. */
const inverse = (id, label, symbol, size) => ({
  id,
  label,
  symbol,
  toBase: (value) => size / value,
  fromBase: (base) => size / base,
})

// Base: the hertz. The period is the time one cycle takes.
export const FREQUENCY = [
  unit('hz', 'Hertz', 'Hz', 1),
  unit('khz', 'Kilohertz', 'kHz', 1e3),
  unit('mhz', 'Megahertz', 'MHz', 1e6),
  unit('ghz', 'Gigahertz', 'GHz', 1e9),
  unit('rpm', 'Revolutions per minute', 'rpm', 1 / 60),
  unit('rads', 'Radians per second', 'rad/s', 1 / (2 * Math.PI)),
  inverse('s', 'Period in seconds', 's', 1),
  inverse('ms', 'Period in milliseconds', 'ms', 1e3),
  inverse('us', 'Period in microseconds', '\u{b5}s', 1e6),
]

/** For the quantities with a unit that is one over the base: zero has no other side. */
export function aboveZero(base) {
  if (!(base > 0) || base === Infinity) throw new ToolError('Enter a value above 0.')
}

const LITERS_PER_US_GALLON = 3.785411784
const LITERS_PER_UK_GALLON = 4.54609
const KM_PER_MILE = 1.609344

// Base: liters per 100 kilometers.
export const FUEL_ECONOMY = [
  unit('l100', 'Liters per 100 kilometers', 'L/100 km', 1),
  inverse('kml', 'Kilometers per liter', 'km/L', 100),
  inverse('mpg', 'Miles per gallon (US)', 'mpg', (100 * LITERS_PER_US_GALLON) / KM_PER_MILE),
  inverse('mpguk', 'Miles per gallon (UK)', 'mpg', (100 * LITERS_PER_UK_GALLON) / KM_PER_MILE),
  unit('gal100', 'US gallons per 100 miles', 'gal/100 mi', LITERS_PER_US_GALLON / KM_PER_MILE),
]
