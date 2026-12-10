// How many database connections each instance of an app should hold.
import { formatNumber } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputs = [
  { id: 'cores', type: 'number', label: 'Database CPU cores', default: 4, min: 1, integer: true },
  { id: 'disks', type: 'number', label: 'Database disks', default: 1, min: 0, integer: true },
  { id: 'limit', type: 'number', label: 'Connection limit', default: 100, min: 1, integer: true },
  { id: 'reserved', type: 'number', label: 'Kept for others', default: 10, min: 0, integer: true },
  { id: 'instances', type: 'number', label: 'App instances', default: 3, min: 1, integer: true },
  { id: 'rate', type: 'number', label: 'Requests a second', default: 200, min: 0 },
  { id: 'held', type: 'number', label: 'Connection held', default: 20, min: 0, suffix: ' ms' },
]

export const outputs = [
  { id: 'pool', label: 'Pool size for each instance' },
  { id: 'total', label: 'Connections of all instances' },
  { id: 'active', label: 'Connections the database works on at once' },
  { id: 'busy', label: 'Connections busy at the peak', decimals: 1 },
  { id: 'used', label: 'Share of the pools busy at the peak', decimals: 0, suffix: '%' },
  { id: 'share', label: 'Most each instance may hold' },
  { id: 'verdict', label: 'Is it enough?', wide: true },
]

const one = (value) => formatNumber(value, 1)

function verdictText({ busy, active, total, used, instances }) {
  if (busy > active) {
    return `Too much for this database: the peak keeps about ${one(busy)} connections busy, and the database works on ${active} at once. Requests will wait. Make the queries shorter, add cores or move reads to a replica.`
  }
  if (busy > total) {
    return `The connection limit is too low: the peak keeps about ${one(busy)} connections busy, and the limit leaves the instances ${total}.`
  }
  const crowd =
    total > active
      ? ` The ${instances} instances together hold more than the ${active} connections the database works on at once; a shared pooler in front of the database would hold fewer.`
      : ''
  if (used > 80) {
    return `Tight: the peak keeps about ${one(busy)} of the ${total} connections busy. A slow query or a burst will make requests wait.${crowd}`
  }
  return `Enough: the peak keeps about ${one(busy)} of the ${total} connections busy.${crowd}`
}

export function calculate({ cores, disks, limit, reserved, instances, rate, held }) {
  const free = limit - reserved
  if (free < 1) {
    throw new ToolError(
      'Nothing is left for the app: fewer connections are kept for others than the limit allows.',
    )
  }
  const share = Math.floor(free / instances)
  if (share < 1) {
    throw new ToolError(
      `The limit leaves ${free} connections for ${instances} instances: not one each. Raise the limit, or put a pooler such as PgBouncer or RDS Proxy in front of the database.`,
    )
  }
  // The rule of thumb for the connections a database does its best work with.
  const active = cores * 2 + disks
  const pool = Math.min(share, Math.max(1, Math.ceil(active / instances)))
  const total = pool * instances
  // Requests a second times the seconds each holds a connection.
  const busy = (rate * held) / 1000
  const used = (busy / total) * 100
  return {
    pool,
    total,
    active,
    busy,
    used,
    share,
    verdict: verdictText({ busy, active, total, used, instances }),
  }
}

export const examples = [
  {
    values: { cores: 4, disks: 1, limit: 100, reserved: 10, instances: 3, rate: 200, held: 20 },
    results: {
      pool: 3,
      total: 9,
      active: 9,
      busy: 4,
      used: 44.44444444444444,
      share: 30,
      verdict: 'Enough: the peak keeps about 4 of the 9 connections busy.',
    },
  },
  {
    values: { cores: 8, disks: 1, limit: 200, reserved: 20, instances: 4, rate: 1500, held: 10 },
    results: {
      pool: 5,
      total: 20,
      active: 17,
      busy: 15,
      used: 75,
      share: 45,
      verdict:
        'Enough: the peak keeps about 15 of the 20 connections busy. The 4 instances together hold more than the 17 connections the database works on at once; a shared pooler in front of the database would hold fewer.',
    },
  },
  {
    values: { cores: 2, disks: 0, limit: 25, reserved: 5, instances: 10, rate: 50, held: 30 },
    results: {
      pool: 1,
      total: 10,
      active: 4,
      busy: 1.5,
      used: 15,
      share: 2,
      verdict:
        'Enough: the peak keeps about 1.5 of the 10 connections busy. The 10 instances together hold more than the 4 connections the database works on at once; a shared pooler in front of the database would hold fewer.',
    },
  },
  {
    values: { cores: 16, disks: 2, limit: 30, reserved: 10, instances: 4, rate: 3000, held: 8 },
    results: {
      pool: 5,
      total: 20,
      active: 34,
      busy: 24,
      used: 120,
      share: 5,
      verdict:
        'The connection limit is too low: the peak keeps about 24 connections busy, and the limit leaves the instances 20.',
    },
  },
  {
    values: { cores: 4, disks: 1, limit: 100, reserved: 10, instances: 1, rate: 2000, held: 25 },
    results: {
      pool: 9,
      total: 9,
      active: 9,
      busy: 50,
      used: 555.5555555555555,
      share: 90,
      verdict:
        'Too much for this database: the peak keeps about 50 connections busy, and the database works on 9 at once. Requests will wait. Make the queries shorter, add cores or move reads to a replica.',
    },
  },
  {
    values: { cores: 2, disks: 1, limit: 50, reserved: 0, instances: 1, rate: 0, held: 20 },
    results: {
      pool: 5,
      total: 5,
      active: 5,
      busy: 0,
      used: 0,
      share: 50,
      verdict: 'Enough: the peak keeps about 0 of the 5 connections busy.',
    },
  },
  {
    values: { cores: 4, disks: 1, limit: 100, reserved: 10, instances: 3, rate: 400, held: 20 },
    results: {
      pool: 3,
      total: 9,
      active: 9,
      busy: 8,
      used: 88.88888888888889,
      share: 30,
      verdict:
        'Tight: the peak keeps about 8 of the 9 connections busy. A slow query or a burst will make requests wait.',
    },
  },
  {
    values: { cores: 8, disks: 1, limit: 200, reserved: 20, instances: 4, rate: 1650, held: 10 },
    results: {
      pool: 5,
      total: 20,
      active: 17,
      busy: 16.5,
      used: 82.5,
      share: 45,
      verdict:
        'Tight: the peak keeps about 16.5 of the 20 connections busy. A slow query or a burst will make requests wait. The 4 instances together hold more than the 17 connections the database works on at once; a shared pooler in front of the database would hold fewer.',
    },
  },
]

export const invalid = [
  { values: { limit: 10, reserved: 10 } },
  { values: { limit: 20, reserved: 10, instances: 11 } },
]
