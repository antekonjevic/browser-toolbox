// Made-up people for test data. Email domains and phone numbers come from the
// ranges reserved for examples, so nothing here can reach a real person.
import { uuidV4 } from '#lib/crypto/uuid.js'
import { removeAccents } from '#lib/text/accents.js'

const words = (text) => text.split(', ')

const FIRST_NAMES = words(
  'Ada, Liam, Sofia, Noah, Mia, Lucas, Emma, Mateo, Olivia, Ethan, Zoë, Arjun, Yuki, Omar, Elena, Kwame, Ingrid, Diego, Aisha, Felix, Chloé, Ivan, Leila, Hugo, Nora, Rafael, Hana, Jonas, Priya, Tomás, Freya, Samir, Lucía, Oskar, Amara, Daniel, Mei, Viktor, Isla, Andrés',
)
const LAST_NAMES = words(
  'Smith, García, Müller, Rossi, Tanaka, Nguyen, Kowalski, Dubois, Silva, Johansson, Khan, Okafor, Novak, Andersen, Costa, Petrov, Haddad, O’Brien, Fernández, Schmidt, Kim, Moreau, Jansen, Horvat, Singh, Lopez, Bianchi, Larsen, Mendes, Wright, Yamamoto, Popescu, Ali, Fischer, Romero, Baker, Lindqvist, Castro, Meyer, Walker',
)
const CITIES = [
  ['New York', 'United States'],
  ['Chicago', 'United States'],
  ['Austin', 'United States'],
  ['Toronto', 'Canada'],
  ['Vancouver', 'Canada'],
  ['Mexico City', 'Mexico'],
  ['São Paulo', 'Brazil'],
  ['Buenos Aires', 'Argentina'],
  ['London', 'United Kingdom'],
  ['Manchester', 'United Kingdom'],
  ['Dublin', 'Ireland'],
  ['Paris', 'France'],
  ['Lyon', 'France'],
  ['Berlin', 'Germany'],
  ['Munich', 'Germany'],
  ['Madrid', 'Spain'],
  ['Rome', 'Italy'],
  ['Amsterdam', 'Netherlands'],
  ['Stockholm', 'Sweden'],
  ['Warsaw', 'Poland'],
  ['Zagreb', 'Croatia'],
  ['Lagos', 'Nigeria'],
  ['Nairobi', 'Kenya'],
  ['Cape Town', 'South Africa'],
  ['Dubai', 'United Arab Emirates'],
  ['Mumbai', 'India'],
  ['Singapore', 'Singapore'],
  ['Tokyo', 'Japan'],
  ['Seoul', 'South Korea'],
  ['Sydney', 'Australia'],
]
const STREETS = words(
  'Main Street, Oak Avenue, Maple Road, Cedar Lane, Park Avenue, Elm Street, Lake View Drive, Hill Road, River Street, Station Road, Church Lane, Mill Road, Garden Street, Sunset Boulevard, Market Street, Bridge Road',
)
const COMPANY_FIRST = words(
  'Blue, Bright, Northern, Summit, Golden, Silver, Urban, Green, Rapid, Quiet, Crimson, Atlas, Nova, Pioneer, Cobalt, Evergreen',
)
const COMPANY_SECOND = words(
  'Harbor, Peak, Labs, Systems, Foods, Logistics, Studio, Works, Partners, Energy, Media, Robotics, Health, Trading, Software, Ventures',
)
const COMPANY_ENDS = ['Inc.', 'Ltd', 'LLC', 'Group', 'Co.']
const JOB_TITLES = words(
  'Software Engineer, Product Manager, Designer, Data Analyst, Accountant, Sales Manager, Nurse, Teacher, Electrician, Marketing Lead, Project Manager, Customer Support Agent, Architect, Chef, Operations Manager, Researcher, Technical Writer, Recruiter, QA Engineer, Financial Analyst',
)
// Reserved for documentation by RFC 2606.
const EMAIL_DOMAINS = ['example.com', 'example.org', 'example.net']

export const MOCK_COLUMNS = [
  { value: 'id', label: 'ID' },
  { value: 'uuid', label: 'UUID' },
  { value: 'firstName', label: 'First name' },
  { value: 'lastName', label: 'Last name' },
  { value: 'name', label: 'Full name' },
  { value: 'email', label: 'Email' },
  { value: 'username', label: 'Username' },
  { value: 'phone', label: 'Phone' },
  { value: 'company', label: 'Company' },
  { value: 'jobTitle', label: 'Job title' },
  { value: 'street', label: 'Street address' },
  { value: 'city', label: 'City' },
  { value: 'country', label: 'Country' },
  { value: 'postalCode', label: 'Postal code' },
  { value: 'date', label: 'Date' },
  { value: 'active', label: 'True or false' },
  { value: 'amount', label: 'Amount' },
]

const pick = (random, list) => list[random.int(list.length)]
const digits = (random, count) => Array.from({ length: count }, () => random.int(10)).join('')
/** A name as it can appear in an address: ASCII letters only. */
const handle = (name) =>
  removeAccents(name)
    .toLowerCase()
    .replace(/[^a-z]/g, '')

/**
 * One made-up person with every column. The fields agree with each other: the
 * email and username come from the name, and the city is in the country.
 */
export function mockPerson(random, now, id) {
  const firstName = pick(random, FIRST_NAMES)
  const lastName = pick(random, LAST_NAMES)
  const [city, country] = pick(random, CITIES)
  const user = `${handle(firstName)}.${handle(lastName)}`
  // A day in the five years before `now`.
  const date = new Date(now.getTime() - random.int(5 * 365) * 86_400_000)
  return {
    id,
    uuid: uuidV4(random),
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    email: `${user}@${pick(random, EMAIL_DOMAINS)}`,
    username: `${user.replace('.', '_')}${digits(random, 2)}`,
    // 555-0100 to 555-0199 are set aside for fiction in North America.
    phone: `+1 (${2 + random.int(8)}${digits(random, 2)}) 555-01${digits(random, 2)}`,
    company: `${pick(random, COMPANY_FIRST)} ${pick(random, COMPANY_SECOND)} ${pick(random, COMPANY_ENDS)}`,
    jobTitle: pick(random, JOB_TITLES),
    street: `${1 + random.int(999)} ${pick(random, STREETS)}`,
    city,
    country,
    postalCode: digits(random, 5),
    date: date.toISOString().slice(0, 10),
    active: random.int(2) === 1,
    amount: random.int(100_000) / 100,
  }
}

/** `count` rows, each an object with the chosen columns in the order of MOCK_COLUMNS. */
export function mockRows(columns, count, random, now) {
  const chosen = MOCK_COLUMNS.map((column) => column.value).filter((id) => columns.includes(id))
  return Array.from({ length: count }, (_, i) => {
    const person = mockPerson(random, now, i + 1)
    return Object.fromEntries(chosen.map((id) => [id, person[id]]))
  })
}
