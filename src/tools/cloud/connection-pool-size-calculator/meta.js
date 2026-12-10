export default {
  slug: 'connection-pool-size-calculator',
  title: 'Connection pool size calculator',
  description:
    'Size a database connection pool from CPU cores, the connection limit, the number of app instances and the load at peak.',
  kind: 'calculate',
  keywords: [
    'connection pool size',
    'hikaricp pool size',
    'max connections',
    'pgbouncer',
    'database connections',
    'pool sizing',
    'postgres connections',
    'maximum pool size',
  ],
  related: [
    'rate-limit-calculator',
    'kafka-partition-calculator',
    'uptime-calculator',
    'cache-hit-ratio-calculator',
  ],
  notice:
    'Uses the rule of thumb from the HikariCP and PostgreSQL wikis: about two connections for each core, plus one for each disk the data is read from (0 when it all fits in memory). A starting point to test under load, not a measurement.',
}
