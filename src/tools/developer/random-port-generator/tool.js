export const outputLabel = 'Ports'

const RANGES = {
  dynamic: [49152, 65535],
  registered: [1024, 49151],
  both: [1024, 65535],
}

export const options = [
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 100, integer: true },
  {
    id: 'range',
    type: 'select',
    label: 'Pick from',
    data: [
      { value: 'dynamic', label: 'Dynamic ports (49152 to 65535)' },
      { value: 'registered', label: 'Registered ports (1024 to 49151)' },
      { value: 'both', label: 'Both (1024 to 65535)' },
    ],
    default: 'dynamic',
  },
  { id: 'skipKnown', type: 'switch', label: 'Skip the defaults of common software', default: true },
  { id: 'sort', type: 'switch', label: 'Sort the ports', default: false },
]

// Ports that databases, dev servers and other everyday software listen on by default.
export const COMMON_PORTS = new Set([
  1080, 1433, 1521, 1883, 2049, 2181, 2375, 2376, 2379, 2380, 3000, 3001, 3306, 3389, 4000, 4200,
  4317, 4318, 4443, 5000, 5001, 5173, 5432, 5601, 5672, 5900, 5984, 6379, 6443, 7000, 7001, 8000,
  8001, 8008, 8080, 8081, 8088, 8443, 8500, 8888, 9000, 9001, 9042, 9090, 9092, 9093, 9200, 9300,
  9418, 10000, 11211, 15672, 25565, 27017, 27018, 50000,
])

/** Different port numbers from the chosen range, each equally likely. */
export function generate({ count, range, skipKnown, sort }, random) {
  const [low, high] = RANGES[range]
  const ports = new Set()
  while (ports.size < count) {
    const port = low + random.int(high - low + 1)
    if (!skipKnown || !COMMON_PORTS.has(port)) ports.add(port)
  }
  const picked = [...ports]
  if (sort) picked.sort((a, b) => a - b)
  return picked.join('\n')
}

export const examples = [
  {
    options: {},
    seed: 1,
    output: '64825',
    pattern: /^(49[2-9]\d\d|491[6-9]\d|4915[2-9]|5\d{4}|6[0-5]\d{3})$/,
  },
  {
    options: { count: 5, range: 'registered', sort: true },
    seed: 2,
    output: '12154\n14090\n23907\n32812\n48820',
    pattern: /^(\d{4,5}(\n|$)){5}$/,
  },
  {
    options: { count: 3, range: 'both', skipKnown: false },
    seed: 3,
    output: '16608\n13938\n25413',
    pattern: /^(\d{4,5}(\n|$)){3}$/,
  },
]
