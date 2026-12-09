// docker run commands as a Compose file, and a Compose file as docker run
// commands. The options are those of Docker 29.
import { Scalar } from 'yaml'
import { ToolError } from '#toolkit/tool-error.js'
import { shellCommands, shellQuote } from './shell-words.js'
import { readYaml, writeYaml } from './yaml-format.js'

// Options with no value. A name is the Compose key that becomes true; null is
// an option that only matters on a command line.
const SWITCHES = {
  '--detach': null,
  '--rm': null,
  '--quiet': null,
  '--sig-proxy': null,
  '--help': null,
  '--interactive': 'stdin_open',
  '--tty': 'tty',
  '--privileged': 'privileged',
  '--read-only': 'read_only',
  '--init': 'init',
  '--oom-kill-disable': 'oom_kill_disable',
  '--use-api-socket': 'use_api_socket',
  '--no-healthcheck': 'healthcheck',
  '--publish-all': undefined,
}

// Options with one value that is kept as text.
const TEXTS = {
  '--name': 'container_name',
  '--hostname': 'hostname',
  '--domainname': 'domainname',
  '--entrypoint': 'entrypoint',
  '--restart': 'restart',
  '--workdir': 'working_dir',
  '--user': 'user',
  '--platform': 'platform',
  '--pull': 'pull_policy',
  '--runtime': 'runtime',
  '--memory': 'mem_limit',
  '--memory-reservation': 'mem_reservation',
  '--memory-swap': 'memswap_limit',
  '--shm-size': 'shm_size',
  '--cpuset-cpus': 'cpuset',
  '--pid': 'pid',
  '--ipc': 'ipc',
  '--uts': 'uts',
  '--userns': 'userns_mode',
  '--cgroupns': 'cgroup',
  '--cgroup-parent': 'cgroup_parent',
  '--isolation': 'isolation',
  '--stop-signal': 'stop_signal',
  '--mac-address': 'mac_address',
}

// Options with one value that is a number.
const NUMBERS = {
  '--cpus': 'cpus',
  '--cpu-shares': 'cpu_shares',
  '--cpu-count': 'cpu_count',
  '--cpu-percent': 'cpu_percent',
  '--cpu-period': 'cpu_period',
  '--cpu-quota': 'cpu_quota',
  '--cpu-rt-period': 'cpu_rt_period',
  '--cpu-rt-runtime': 'cpu_rt_runtime',
  '--pids-limit': 'pids_limit',
  '--oom-score-adj': 'oom_score_adj',
  '--memory-swappiness': 'mem_swappiness',
}

// Options that may be given several times.
const LISTS = {
  '--publish': 'ports',
  '--expose': 'expose',
  '--volume': 'volumes',
  '--tmpfs': 'tmpfs',
  '--env-file': 'env_file',
  '--label': 'labels',
  '--label-file': 'label_file',
  '--add-host': 'extra_hosts',
  '--dns': 'dns',
  '--dns-search': 'dns_search',
  '--dns-option': 'dns_opt',
  '--cap-add': 'cap_add',
  '--cap-drop': 'cap_drop',
  '--device': 'devices',
  '--device-cgroup-rule': 'device_cgroup_rules',
  '--security-opt': 'security_opt',
  '--sysctl': 'sysctls',
  '--group-add': 'group_add',
  '--volumes-from': 'volumes_from',
  '--link': 'links',
  '--annotation': 'annotations',
}

// Options with a value that are read by the code below, or that Compose has no key for.
const OTHERS = [
  '--env',
  '--network',
  '--network-alias',
  '--ip',
  '--ip6',
  '--link-local-ip',
  '--mount',
  '--ulimit',
  '--log-driver',
  '--log-opt',
  '--storage-opt',
  '--gpus',
  '--stop-timeout',
  '--health-cmd',
  '--health-interval',
  '--health-timeout',
  '--health-retries',
  '--health-start-period',
  '--health-start-interval',
  '--attach',
  '--cidfile',
  '--detach-keys',
  '--volume-driver',
  '--umask',
  '--cpuset-mems',
  '--blkio-weight',
  '--blkio-weight-device',
  '--device-read-bps',
  '--device-read-iops',
  '--device-write-bps',
  '--device-write-iops',
  '--io-maxbandwidth',
  '--io-maxiops',
]

const ALIASES = { '--net': '--network', '--dns-opt': '--dns-option' }

const SHORT = {
  a: '--attach',
  c: '--cpu-shares',
  d: '--detach',
  e: '--env',
  h: '--hostname',
  i: '--interactive',
  l: '--label',
  m: '--memory',
  p: '--publish',
  P: '--publish-all',
  q: '--quiet',
  t: '--tty',
  u: '--user',
  v: '--volume',
  w: '--workdir',
}

const HEALTH = {
  '--health-interval': 'interval',
  '--health-timeout': 'timeout',
  '--health-start-period': 'start_period',
  '--health-start-interval': 'start_interval',
}

// Options that are left out without a word: they only shape how the command itself runs.
const SILENT = ['--attach', '--detach-keys']

// The order of the keys of a service; any other key follows in the order it was given.
const ORDER = [
  'image',
  'container_name',
  'hostname',
  'domainname',
  'platform',
  'pull_policy',
  'entrypoint',
  'command',
  'restart',
  'user',
  'working_dir',
  'ports',
  'expose',
  'environment',
  'env_file',
  'volumes',
  'volumes_from',
  'tmpfs',
  'network_mode',
  'networks',
]

const isSwitch = (flag) => Object.hasOwn(SWITCHES, flag)
const takesValue = (flag) =>
  Object.hasOwn(TEXTS, flag) ||
  Object.hasOwn(NUMBERS, flag) ||
  Object.hasOwn(LISTS, flag) ||
  OTHERS.includes(flag)

/** A string that YAML writes in quotes, as Compose asks for ports: 22:22 is a number to some readers. */
function quoted(text) {
  const scalar = new Scalar(text)
  scalar.type = Scalar.QUOTE_DOUBLE
  return scalar
}

const pairs = (text) =>
  text.split(',').map((pair) => {
    const at = pair.indexOf('=')
    return at === -1 ? [pair, true] : [pair.slice(0, at), pair.slice(at + 1)]
  })

/** A volume or bind mount: the folder the command runs in is "." in a Compose file. */
const here = (source) => source.replace(/^(\$\(pwd\)|`pwd`|\$\{PWD\}|\$PWD)(?=$|[/:])/, '.')

/** The name of a volume in "name:/path", or null for a path or an anonymous volume. */
function volumeName(spec) {
  const [source, target] = spec.split(':')
  // C:\data is a folder on Windows, not a volume named C.
  if (target === undefined || /^[A-Za-z]:[\\/]/.test(spec)) return null
  return /^[A-Za-z0-9][\w.-]*$/.test(source) ? source : null
}

/** --mount type=bind,source=…,target=… as the long form of a Compose volume. */
function mount(value) {
  const out = { type: 'volume' }
  for (const [key, setting] of pairs(value)) {
    const text = String(setting)
    if (key === 'type') out.type = text
    else if (['source', 'src'].includes(key)) out.source = here(text)
    else if (['target', 'dst', 'destination'].includes(key)) out.target = text
    else if (['readonly', 'ro'].includes(key)) out.read_only = text !== 'false'
    else if (key === 'bind-propagation') out.bind = { propagation: text }
    else if (key === 'volume-nocopy') out.volume = { nocopy: text !== 'false' }
    else if (key === 'tmpfs-size') out.tmpfs = { size: text }
    else if (key === 'consistency') out.consistency = text
  }
  if (!out.read_only) delete out.read_only
  return out
}

/** --gpus all, --gpus 2 and --gpus device=0,1 as a device reservation. */
function gpus(value) {
  const device = { driver: 'nvidia' }
  const ids = /device=([^"']+)/.exec(value)
  if (ids) device.device_ids = ids[1].split(',')
  else device.count = /^\d+$/.test(value) ? Number(value) : 'all'
  device.capabilities = ['gpu']
  return { resources: { reservations: { devices: [device] } } }
}

/** One docker run command, from the word after "run". */
function readRun(words, notes) {
  const service = {}
  const networks = []
  const volumes = new Set()
  const push = (key, value) => (service[key] ??= []).push(value)
  const noKey = (flag) => notes.push(`${flag} has no key in a Compose file and is left out.`)

  const apply = (flag, value) => {
    if (Object.hasOwn(TEXTS, flag)) service[TEXTS[flag]] = value
    else if (Object.hasOwn(NUMBERS, flag)) {
      service[NUMBERS[flag]] = /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : value
    } else if (flag === '--publish') push('ports', quoted(value))
    else if (flag === '--volume') {
      const spec = here(value)
      if (volumeName(spec)) volumes.add(volumeName(spec))
      push('volumes', spec)
    } else if (Object.hasOwn(LISTS, flag)) push(LISTS[flag], value)
    else if (flag === '--env') {
      const at = value.indexOf('=')
      // A name with no value takes it from the environment of whoever starts the containers.
      service.environment ??= {}
      service.environment[at === -1 ? value : value.slice(0, at)] =
        at === -1 ? null : value.slice(at + 1)
    } else if (flag === '--network') {
      if (/^(host|none|bridge|default)$|^container:/.test(value)) service.network_mode = value
      else if (value.includes('=')) noKey(`--network ${value}`)
      else networks.push({ name: value, settings: {} })
    } else if (['--network-alias', '--ip', '--ip6', '--link-local-ip'].includes(flag)) {
      const network = networks.at(-1)
      if (!network) return notes.push(`${flag} needs a --network before it, and is left out.`)
      if (flag === '--network-alias') (network.settings.aliases ??= []).push(value)
      else if (flag === '--link-local-ip') (network.settings.link_local_ips ??= []).push(value)
      else network.settings[flag === '--ip' ? 'ipv4_address' : 'ipv6_address'] = value
    } else if (flag === '--mount') {
      const entry = mount(value)
      if (entry.type === 'volume' && entry.source) volumes.add(entry.source)
      push('volumes', entry)
    } else if (flag === '--ulimit') {
      if (!value.includes('=')) return noKey(`--ulimit ${value}`)
      const [name, limits] = value.split('=')
      const [soft, hard] = limits.split(':').map(Number)
      service.ulimits ??= {}
      service.ulimits[name] = hard === undefined ? soft : { soft, hard }
    } else if (flag === '--log-driver') service.logging = { ...service.logging, driver: value }
    else if (flag === '--log-opt' || flag === '--storage-opt') {
      const [[key, setting]] = pairs(value)
      if (flag === '--storage-opt')
        service.storage_opt = { ...service.storage_opt, [key]: String(setting) }
      else {
        service.logging ??= {}
        service.logging.options = { ...service.logging.options, [key]: String(setting) }
      }
    } else if (flag === '--gpus') service.deploy = gpus(value)
    else if (flag === '--stop-timeout') service.stop_grace_period = `${value}s`
    else if (flag === '--health-cmd')
      service.healthcheck = { ...service.healthcheck, test: ['CMD-SHELL', value] }
    else if (flag === '--health-retries')
      service.healthcheck = { ...service.healthcheck, retries: Number(value) }
    else if (Object.hasOwn(HEALTH, flag))
      service.healthcheck = { ...service.healthcheck, [HEALTH[flag]]: value }
    else if (!SILENT.includes(flag)) noKey(flag)
  }

  const turnOn = (flag, on) => {
    const key = SWITCHES[flag]
    if (key === undefined) noKey(flag)
    else if (key === 'healthcheck') service.healthcheck = { disable: true }
    else if (key && on) service[key] = true
  }

  let index = 0
  for (; index < words.length; index++) {
    const word = words[index]
    if (word === '--') {
      index++
      break
    }
    if (!word.startsWith('-') || word === '-') break
    const value = () => {
      if (index + 1 >= words.length) throw new ToolError(`${word} needs a value after it.`)
      return words[++index]
    }
    if (word.startsWith('--')) {
      const at = word.indexOf('=')
      const name = at === -1 ? word : word.slice(0, at)
      const flag = ALIASES[name] ?? name
      if (isSwitch(flag)) turnOn(flag, at === -1 || word.slice(at + 1) !== 'false')
      else if (takesValue(flag)) apply(flag, at === -1 ? value() : word.slice(at + 1))
      else throw new ToolError(`${name} is not an option of docker run that this tool knows.`)
      continue
    }
    // -it, -p 80:80 and -p80:80: short options, where one that takes a value ends the group.
    for (let at = 1; at < word.length; at++) {
      const flag = SHORT[word[at]]
      if (!flag)
        throw new ToolError(`-${word[at]} is not an option of docker run that this tool knows.`)
      if (isSwitch(flag)) turnOn(flag, true)
      else {
        const rest = word.slice(at + 1).replace(/^=/, '')
        apply(flag, rest || value())
        break
      }
    }
  }

  const [image, ...command] = words.slice(index)
  if (image === undefined)
    throw new ToolError('A docker run command has no image after its options.')
  service.image = image
  // Compose takes a memory reservation in one place only: beside the GPUs when there are any.
  if (service.deploy && service.mem_reservation !== undefined) {
    service.deploy.resources.reservations.memory = service.mem_reservation
    delete service.mem_reservation
  }
  if (command.length) service.command = command
  if (networks.length) {
    const plain = networks.every((network) => Object.keys(network.settings).length === 0)
    service.networks = plain
      ? networks.map((network) => network.name)
      : Object.fromEntries(networks.map((network) => [network.name, network.settings]))
  }
  const keys = Object.keys(service).sort((a, b) => {
    const [x, y] = [a, b].map((key) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length))
    return x - y
  })
  return {
    service: Object.fromEntries(keys.map((key) => [key, service[key]])),
    networks: networks.map((network) => network.name),
    volumes: [...volumes],
  }
}

const TOOLS = ['docker', 'podman', 'nerdctl']

export function dockerRunToCompose(text) {
  if (text.trim() === '') throw new ToolError('There is no command to read.')
  const notes = []
  const services = {}
  const networks = {}
  const volumes = {}
  // In a Compose file $$ is a dollar sign, where $NAME is filled in.
  for (const words of shellCommands(text, { literalDollar: '$$' })) {
    const start = words.findIndex(
      (word, index) =>
        TOOLS.includes(word) &&
        ['run', 'create'].includes(words[index + (words[index + 1] === 'container' ? 2 : 1)]),
    )
    if (start === -1) continue
    const after = start + (words[start + 1] === 'container' ? 3 : 2)
    const run = readRun(words.slice(after), notes)
    // A service is named after its container, or after its image: ghcr.io/acme/api:2 is "api".
    const image = run.service.image.split('@')[0].split('/').at(-1).split(':')[0]
    const given = (run.service.container_name ?? image).replace(/[^\w.-]+/g, '-')
    const base = given.replace(/^[^A-Za-z0-9]+/, '') || 'app'
    let name = base
    for (let n = 2; Object.hasOwn(services, name); n++) name = `${base}-${n}`
    services[name] = run.service
    // A network must be there already for docker run, and a volume keeps the name it was given.
    for (const network of run.networks) networks[network] = { external: true }
    for (const volume of run.volumes) volumes[volume] = { name: volume }
  }
  if (Object.keys(services).length === 0) {
    throw new ToolError('No docker run command was found. A command starts with "docker run".')
  }
  const file = { services }
  if (Object.keys(networks).length) file.networks = networks
  if (Object.keys(volumes).length) file.volumes = volumes
  const comments = [...new Set(notes)].map((note) => `# ${note}\n`).join('')
  return `${comments}${writeYaml(file)}`
}

// ---------------------------------------------------- Compose → docker run

const isMap = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** "<<: *defaults" copies the keys of another map; the keys written out win. */
function merged(value) {
  if (Array.isArray(value)) return value.map(merged)
  if (!isMap(value)) return value
  const { '<<': sources, ...own } = value
  const bases = [sources].flat().filter(isMap).reverse().map(merged)
  const out = Object.assign({}, ...bases)
  for (const [key, item] of Object.entries(own)) out[key] = merged(item)
  return out
}

/** A list from the two forms Compose takes: a list, or a map written as key=value. */
function listOf(value) {
  if (value === undefined || value === null) return []
  if (Array.isArray(value)) return value
  if (!isMap(value)) return [value]
  return Object.entries(value).map(([key, item]) => (item === null ? key : `${key}=${item}`))
}

/**
 * A value as a word of the command. Compose fills in $NAME itself, so the
 * shell has to: such a value goes in double quotes, where $$ is a dollar sign.
 */
function argument(value) {
  const text = String(value)
  if (!text.includes('$')) return shellQuote(text)
  return `"${text.replace(/["\\`]/g, '\\$&').replace(/\$\$/g, '\\$')}"`
}

const invert = (table) => Object.entries(table).map(([flag, key]) => [key, flag])
const TEXT_FLAGS = invert(TEXTS).filter(([key]) => !['container_name', 'entrypoint'].includes(key))
const NUMBER_FLAGS = invert(NUMBERS)
const LIST_FLAGS = invert(LISTS).filter(([key]) => !['ports', 'volumes', 'env_file'].includes(key))
const SWITCH_FLAGS = invert(SWITCHES).filter(([key]) => key && key !== 'healthcheck')
const HEALTH_FLAGS = invert(HEALTH)

// Keys of a service that are read apart from the tables above.
const READ = [
  'image',
  'build',
  'depends_on',
  'container_name',
  'entrypoint',
  'command',
  'ports',
  'volumes',
  'env_file',
  'environment',
  'network_mode',
  'networks',
  'ulimits',
  'logging',
  'storage_opt',
  'deploy',
  'stop_grace_period',
  'healthcheck',
]

const UNITS = { h: 3600, m: 60, s: 1, ms: 0.001, us: 0.000001, ns: 0.000000001 }

/** 1m30s as seconds, for --stop-timeout. Null when the text is not a duration. */
function seconds(value) {
  const text = String(value)
  if (/^\d+$/.test(text)) return Number(text)
  if (!/^(\d+(\.\d+)?(h|ms|us|ns|m|s))+$/.test(text)) return null
  const parts = [...text.matchAll(/(\d+(?:\.\d+)?)(h|ms|us|ns|m|s)/g)]
  return Math.ceil(parts.reduce((sum, [, amount, unit]) => sum + Number(amount) * UNITS[unit], 0))
}

/** A port in either form: "8080:80", or { target, published, host_ip, protocol }. */
function port(entry) {
  if (!isMap(entry)) return String(entry)
  // 127.0.0.1::80 is a port Docker picks, on one address.
  const host =
    entry.host_ip === undefined ? entry.published : `${entry.host_ip}:${entry.published ?? ''}`
  const protocol = entry.protocol && entry.protocol !== 'tcp' ? `/${entry.protocol}` : ''
  return `${host === undefined ? '' : `${host}:`}${entry.target}${protocol}`
}

/** Lines that fit in 80 columns stay one line; longer commands get a line for each part. */
const layout = (parts) => (parts.join(' ').length <= 80 ? parts.join(' ') : parts.join(' \\\n  '))

export function composeToDockerRun(text) {
  const file = merged(readYaml(text))
  const services = isMap(file) && isMap(file.services) ? file.services : {}
  const names = Object.keys(services).filter((name) => isMap(services[name]))
  if (names.length === 0) {
    throw new ToolError(
      'No services were found. A Compose file lists its containers under "services".',
    )
  }
  const project = typeof file.name === 'string' ? file.name : 'app'
  const notes = []
  const skip = (what) => notes.push(`# ${what} has no docker run option and is left out.`)
  const defined = (section, key) =>
    isMap(file[section]) && isMap(file[section][key]) ? file[section][key] : {}
  // Compose puts the project name before the names it creates.
  const realName = (section, key) => {
    const { name, external } = defined(section, key)
    return name ?? (external ? key : `${project}_${key}`)
  }
  const container = (name) => String(services[name]?.container_name ?? name)

  // A service starts after the ones it depends on.
  const order = []
  const visit = (name) => {
    if (order.includes(name) || !names.includes(name)) return
    order.push(name)
    const needs = services[name].depends_on
    for (const other of isMap(needs) ? Object.keys(needs) : listOf(needs)) visit(other)
  }
  const start = []
  for (const name of names) {
    order.length = 0
    visit(name)
    for (const item of [...order].reverse()) if (!start.includes(item)) start.push(item)
  }

  const usedNetworks = new Set()
  const usedVolumes = new Set()
  const blocks = []

  for (const name of start) {
    const service = services[name]
    const flags = [`--name ${argument(container(name))}`]
    const after = []
    const add = (flag, value) => flags.push(`${flag} ${argument(value)}`)
    const lines = [`# ${name}`]

    for (const key of Object.keys(service)) {
      const known =
        READ.includes(key) ||
        key.startsWith('x-') ||
        [TEXT_FLAGS, NUMBER_FLAGS, LIST_FLAGS, SWITCH_FLAGS].some((table) =>
          table.some(([k]) => k === key),
        )
      if (!known) skip(`${name}.${key}`)
    }

    // The image, built first when the service has a build.
    const build = typeof service.build === 'string' ? { context: service.build } : service.build
    const image = service.image ?? (build ? `${project}-${name}` : undefined)
    if (image === undefined) {
      throw new ToolError(`The service ${name} has no image and no build.`)
    }
    if (isMap(build)) {
      const context = String(build.context ?? '.')
      const parts = ['docker build', `-t ${argument(image)}`]
      if (build.dockerfile)
        parts.push(`-f ${argument(`${context.replace(/\/$/, '')}/${build.dockerfile}`)}`)
      if (build.target) parts.push(`--target ${argument(build.target)}`)
      for (const arg of listOf(build.args)) parts.push(`--build-arg ${argument(arg)}`)
      lines.push(layout([...parts, argument(context)]))
    }

    // Networks: the first is given to docker run, any other is joined afterwards.
    if (service.network_mode !== undefined) {
      const mode = String(service.network_mode)
      add('--network', mode.startsWith('service:') ? `container:${container(mode.slice(8))}` : mode)
    } else {
      const wanted = isMap(service.networks)
        ? Object.entries(service.networks).map(([key, settings]) => [key, settings ?? {}])
        : listOf(service.networks).map((key) => [String(key), {}])
      // Services of one file reach each other by name on a network of their own.
      if (service.networks === undefined && names.length > 1) wanted.push(['default', {}])
      wanted.forEach(([key, settings], index) => {
        usedNetworks.add(key)
        const network = realName('networks', key)
        const aliases = [name, ...listOf(settings.aliases)]
        if (index === 0) {
          add('--network', network)
          for (const alias of aliases) add('--network-alias', alias)
          if (settings.ipv4_address) add('--ip', settings.ipv4_address)
          if (settings.ipv6_address) add('--ip6', settings.ipv6_address)
          return
        }
        const parts = [
          'docker network connect',
          ...aliases.map((alias) => `--alias ${argument(alias)}`),
        ]
        if (settings.ipv4_address) parts.push(`--ip ${argument(settings.ipv4_address)}`)
        if (settings.ipv6_address) parts.push(`--ip6 ${argument(settings.ipv6_address)}`)
        after.push(layout([...parts, argument(network), argument(container(name))]))
      })
    }

    for (const entry of listOf(service.ports)) add('-p', port(entry))
    for (const entry of listOf(service.environment)) add('-e', entry)
    for (const entry of listOf(service.env_file))
      add('--env-file', isMap(entry) ? entry.path : entry)

    for (const entry of listOf(service.volumes)) {
      // The long form is written as -v too: it takes a path that starts with a dot.
      const long = isMap(entry)
      if (long && entry.type === 'tmpfs') {
        const size = entry.tmpfs?.size
        add('--tmpfs', `${entry.target}${size === undefined ? '' : `:size=${size}`}`)
        continue
      }
      const modes = [
        entry.read_only && 'ro',
        entry.bind?.propagation,
        entry.volume?.nocopy && 'nocopy',
      ].filter(Boolean)
      const parts = long ? [entry.source, entry.target, modes.join(',')] : String(entry).split(':')
      const spec = parts.filter((part) => part !== undefined && part !== '').join(':')
      const volume = !(long && entry.type === 'bind') && volumeName(spec)
      if (volume) usedVolumes.add(volume)
      add('-v', volume ? spec.replace(volume, realName('volumes', volume)) : spec)
    }

    for (const [key, flag] of LIST_FLAGS) for (const entry of listOf(service[key])) add(flag, entry)
    for (const [key, flag] of [...TEXT_FLAGS, ...NUMBER_FLAGS]) {
      if (service[key] === undefined || service[key] === null) continue
      // Compose says if_not_present for what docker run calls missing.
      const value =
        key === 'pull_policy' && service[key] === 'if_not_present' ? 'missing' : service[key]
      if (key === 'pull_policy' && value === 'build') continue
      add(flag, value)
    }
    for (const [key, flag] of SWITCH_FLAGS) if (service[key] === true) flags.push(flag)

    for (const [limit, value] of Object.entries(service.ulimits ?? {})) {
      add('--ulimit', `${limit}=${isMap(value) ? `${value.soft}:${value.hard}` : value}`)
    }
    if (isMap(service.logging)) {
      if (service.logging.driver) add('--log-driver', service.logging.driver)
      for (const option of listOf(service.logging.options)) add('--log-opt', option)
    }
    for (const option of listOf(service.storage_opt)) add('--storage-opt', option)

    if (service.stop_grace_period !== undefined) {
      const timeout = seconds(service.stop_grace_period)
      if (timeout === null) skip(`${name}.stop_grace_period (${service.stop_grace_period})`)
      else add('--stop-timeout', timeout)
    }

    if (isMap(service.healthcheck)) {
      const check = service.healthcheck
      const [kind, ...rest] = listOf(check.test)
      if (check.disable === true || kind === 'NONE') flags.push('--no-healthcheck')
      else {
        // CMD runs a program with its arguments, CMD-SHELL and plain text a shell command.
        if (kind === 'CMD')
          add('--health-cmd', rest.map((word) => shellQuote(String(word))).join(' '))
        else if (kind !== undefined)
          add('--health-cmd', Array.isArray(check.test) ? rest.join(' ') : kind)
        for (const [key, flag] of HEALTH_FLAGS) if (check[key] !== undefined) add(flag, check[key])
        if (check.retries !== undefined) add('--health-retries', check.retries)
      }
    }

    if (isMap(service.deploy)) {
      const { resources = {}, ...rest } = service.deploy
      const { limits = {}, reservations = {}, ...others } = isMap(resources) ? resources : {}
      for (const key of [...Object.keys(rest), ...Object.keys(others)])
        skip(`${name}.deploy.${key}`)
      if (limits.cpus !== undefined) add('--cpus', limits.cpus)
      if (limits.memory !== undefined) add('--memory', limits.memory)
      if (limits.pids !== undefined) add('--pids-limit', limits.pids)
      if (reservations.memory !== undefined) add('--memory-reservation', reservations.memory)
      for (const device of listOf(reservations.devices)) {
        if (!listOf(device.capabilities).includes('gpu'))
          skip(`${name}.deploy (a device that is not a GPU)`)
        else if (device.device_ids) add('--gpus', `"device=${listOf(device.device_ids).join(',')}"`)
        else add('--gpus', device.count ?? 'all')
      }
    }

    // --entrypoint takes the program alone; its arguments go where the command is.
    const [[program, ...first] = [], command] = [service.entrypoint, service.command].map(
      (value) =>
        value === undefined || value === null
          ? undefined
          : Array.isArray(value)
            ? value.map(argument)
            : shellCommands(String(value)).flat().map(argument),
    )
    if (program !== undefined) flags.push(`--entrypoint ${program}`)
    const words = [...first, ...(command ?? [])]

    lines.push(
      layout([
        'docker run -d',
        ...flags,
        argument(image),
        ...(words.length ? [words.join(' ')] : []),
      ]),
    )
    blocks.push([...lines, ...after].join('\n'))
  }

  const setup = []
  for (const key of usedNetworks) {
    const { external, driver, internal, ipam, name, ...rest } = defined('networks', key)
    for (const other of Object.keys(rest)) skip(`networks.${key}.${other}`)
    if (external) continue
    const parts = ['docker network create']
    if (driver) parts.push(`--driver ${argument(driver)}`)
    if (internal) parts.push('--internal')
    for (const config of listOf(ipam?.config)) {
      if (config.subnet) parts.push(`--subnet ${argument(config.subnet)}`)
      if (config.gateway) parts.push(`--gateway ${argument(config.gateway)}`)
    }
    setup.push(layout([...parts, argument(name ?? `${project}_${key}`)]))
  }
  // docker run makes a plain volume itself; one with a driver is made first.
  for (const key of usedVolumes) {
    const { external, driver, driver_opts: options, name, ...rest } = defined('volumes', key)
    for (const other of Object.keys(rest)) skip(`volumes.${key}.${other}`)
    if (external || (!driver && !options)) continue
    const parts = ['docker volume create']
    if (driver) parts.push(`--driver ${argument(driver)}`)
    for (const option of listOf(options)) parts.push(`--opt ${argument(option)}`)
    setup.push(layout([...parts, argument(name ?? `${project}_${key}`)]))
  }
  for (const key of ['secrets', 'configs', 'include', 'models'])
    if (file[key] !== undefined) skip(key)

  return [notes.join('\n'), setup.join('\n'), ...blocks].filter(Boolean).join('\n\n')
}
