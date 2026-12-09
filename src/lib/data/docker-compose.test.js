import { describe, expect, it } from 'vitest'
import { composeToDockerRun, dockerRunToCompose } from './docker-compose.js'
import { ToolError } from '#toolkit/tool-error.js'

const RUN = `$ sudo docker run -d --name web --restart unless-stopped \\
  -p 8080:80 -p 127.0.0.1:8443:443/tcp --expose 9000 \\
  -e NODE_ENV=production -e 'SECRET=pa$$word' -e TOKEN -e "GREETING=hello $USER" \\
  --env-file .env \\
  -v $(pwd)/site:/usr/share/nginx/html:ro -v data:/var/lib/data -v /cache \\
  --mount type=bind,source=$PWD/conf,target=/etc/conf,readonly \\
  --mount type=volume,src=logs,dst=/var/log --tmpfs /run \\
  --network backend --network-alias www --ip 172.20.0.5 \\
  -l com.example.team=web --add-host host.docker.internal:host-gateway \\
  --cap-add NET_ADMIN --cap-drop ALL --device /dev/fuse --security-opt no-new-privileges \\
  --ulimit nofile=1024:2048 --ulimit nproc=512 --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \\
  -m 512m --cpus 1.5 --cpu-shares=512 --shm-size 1g --pids-limit 100 \\
  --health-cmd "curl -f http://localhost/ || exit 1" --health-interval 30s --health-timeout 5s --health-retries 3 --health-start-period 10s \\
  -w /app -u 1000:1000 -h web1 --init --read-only --privileged -it \\
  --stop-signal SIGTERM --stop-timeout 20 --sysctl net.core.somaxconn=1024 --dns 1.1.1.1 --dns-search example.com \\
  --gpus all --platform linux/amd64 --pull always --entrypoint /entry.sh -P --cidfile /tmp/cid \\
  ghcr.io/acme/web:1.2 serve --port 80 "two words"
docker run --rm --net host -dit -p3000:3000 -eDEBUG=1 --no-healthcheck redis:7
docker container run --network container:web --gpus '"device=0,1"' --storage-opt size=10G postgres@sha256:abc`

const COMPOSE = `name: shop
x-defaults: &defaults
  restart: unless-stopped
  logging:
    driver: json-file
    options:
      max-size: 10m
services:
  web:
    <<: *defaults
    build:
      context: ./web
      dockerfile: Dockerfile.prod
      target: runtime
      args:
        NODE_VERSION: "22"
    ports:
      - "8080:80"
      - target: 443
        published: 8443
        host_ip: 127.0.0.1
        protocol: tcp
      - target: 53
        protocol: udp
    environment:
      NODE_ENV: production
      API_URL: http://api:3000
      TOKEN:
      GREETING: "hello \${USER:-you}"
      PRICE: "$$5"
    env_file: [.env, { path: ./extra.env, required: false }]
    depends_on:
      api:
        condition: service_healthy
    volumes:
      - ./site:/usr/share/nginx/html:ro
      - type: bind
        source: ./conf
        target: /etc/conf
        read_only: true
    networks: [frontend, backend]
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost/health check"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    command: nginx -g 'daemon off;'
    profiles: [prod]
    deploy:
      replicas: 2
      resources:
        limits:
          cpus: "0.5"
          memory: 256M
        reservations:
          memory: 128M
  api:
    <<: *defaults
    image: ghcr.io/acme/api:2
    container_name: shop-api
    entrypoint: ["/entry.sh", "--verbose"]
    command: ["node", "server.js", "--name", "my api"]
    depends_on: [db]
    environment:
      - DATABASE_URL=postgres://db/shop
      - DEBUG
    networks:
      backend:
        aliases: [api.internal]
        ipv4_address: 172.28.0.10
    ulimits:
      nofile: { soft: 1024, hard: 2048 }
      nproc: 512
    stop_grace_period: 1m30s
    healthcheck:
      test: curl -f http://localhost:3000 || exit 1
    secrets: [api_key]
    init: true
    tty: true
    stdin_open: true
    user: "1000:1000"
    working_dir: /app
    cap_drop: [ALL]
    labels:
      com.example.tier: api
    extra_hosts:
      - host.docker.internal:host-gateway
    mem_limit: 512m
    cpus: 1.5
    pull_policy: if_not_present
  db:
    image: postgres:16
    restart: always
    volumes:
      - pgdata:/var/lib/postgresql/data
      - type: volume
        source: backups
        target: /backups
      - type: tmpfs
        target: /tmp
    networks: [backend]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]
  worker:
    image: ghcr.io/acme/worker
    network_mode: service:api
    healthcheck:
      disable: true
networks:
  frontend:
  backend:
    driver: bridge
    internal: true
    ipam:
      config:
        - subnet: 172.28.0.0/16
          gateway: 172.28.0.1
volumes:
  pgdata:
  backups:
    driver: local
    driver_opts:
      type: nfs
      device: ":/exports/backups"
secrets:
  api_key:
    file: ./api_key.txt`

describe('dockerRunToCompose', () => {
  // Docker Compose accepts each of these files.
  it('converts commands that use most options', () => {
    expect(dockerRunToCompose(RUN))
      .toBe(`# --publish-all has no key in a Compose file and is left out.
# --cidfile has no key in a Compose file and is left out.
services:
  web:
    image: ghcr.io/acme/web:1.2
    container_name: web
    hostname: web1
    platform: linux/amd64
    pull_policy: always
    entrypoint: /entry.sh
    command:
      - serve
      - --port
      - "80"
      - two words
    restart: unless-stopped
    user: 1000:1000
    working_dir: /app
    ports:
      - "8080:80"
      - "127.0.0.1:8443:443/tcp"
    expose:
      - "9000"
    environment:
      NODE_ENV: production
      SECRET: pa$$$$word
      TOKEN: null
      GREETING: hello $USER
    env_file:
      - .env
    volumes:
      - ./site:/usr/share/nginx/html:ro
      - data:/var/lib/data
      - /cache
      - type: bind
        source: ./conf
        target: /etc/conf
        read_only: true
      - type: volume
        source: logs
        target: /var/log
    tmpfs:
      - /run
    networks:
      backend:
        aliases:
          - www
        ipv4_address: 172.20.0.5
    labels:
      - com.example.team=web
    extra_hosts:
      - host.docker.internal:host-gateway
    cap_add:
      - NET_ADMIN
    cap_drop:
      - ALL
    devices:
      - /dev/fuse
    security_opt:
      - no-new-privileges
    ulimits:
      nofile:
        soft: 1024
        hard: 2048
      nproc: 512
    logging:
      driver: json-file
      options:
        max-size: 10m
        max-file: "3"
    mem_limit: 512m
    cpus: 1.5
    cpu_shares: 512
    shm_size: 1g
    pids_limit: 100
    healthcheck:
      test:
        - CMD-SHELL
        - curl -f http://localhost/ || exit 1
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s
    init: true
    read_only: true
    privileged: true
    stdin_open: true
    tty: true
    stop_signal: SIGTERM
    stop_grace_period: 20s
    sysctls:
      - net.core.somaxconn=1024
    dns:
      - 1.1.1.1
    dns_search:
      - example.com
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities:
                - gpu
  redis:
    image: redis:7
    ports:
      - "3000:3000"
    environment:
      DEBUG: "1"
    network_mode: host
    stdin_open: true
    tty: true
    healthcheck:
      disable: true
  postgres:
    image: postgres@sha256:abc
    network_mode: container:web
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              device_ids:
                - "0"
                - "1"
              capabilities:
                - gpu
    storage_opt:
      size: 10G
networks:
  backend:
    external: true
volumes:
  data:
    name: data
  logs:
    name: logs`)
  })

  it('names a service after its image', () => {
    expect(dockerRunToCompose(`docker run nginx`)).toBe(`services:
  nginx:
    image: nginx`)
  })

  it('names a service after its container, and numbers a name that is taken', () => {
    expect(
      dockerRunToCompose(`docker run --name "my app" nginx
docker run redis:7
podman run docker.io/library/redis
nerdctl container run -d redis
docker create ./`),
    ).toBe(`services:
  my-app:
    image: nginx
    container_name: my app
  redis:
    image: redis:7
  redis-2:
    image: docker.io/library/redis
  redis-3:
    image: redis
  app:
    image: ./`)
  })

  it('reads the other forms of an option', () => {
    expect(
      dockerRunToCompose(
        `docker run --name=web --publish=80:80 -p=81:81 -ePORT=80 --tty=false --interactive=true --init --rm=true --sig-proxy=false -- nginx -g "daemon off;"`,
      ),
    ).toBe(`services:
  web:
    image: nginx
    container_name: web
    command:
      - -g
      - daemon off;
    ports:
      - "80:80"
      - "81:81"
    environment:
      PORT: "80"
    stdin_open: true
    init: true`)
  })

  it('takes an image that starts with a dash after --', () => {
    expect(dockerRunToCompose(`docker run -it -- -odd-image sh`)).toBe(`services:
  odd-image:
    image: -odd-image
    command:
      - sh
    stdin_open: true
    tty: true`)
  })

  it('reads --mount in full', () => {
    expect(
      dockerRunToCompose(
        `docker run --mount type=bind,src=\`pwd\`/a,dst=/a,bind-propagation=rshared,ro=false --mount source=cache,target=/cache,volume-nocopy,consistency=cached --mount type=tmpfs,destination=/tmp,tmpfs-size=64m --mount type=volume,target=/anon,readonly,volume-label=a alpine`,
      ),
    ).toBe(`services:
  alpine:
    image: alpine
    volumes:
      - type: bind
        source: ./a
        target: /a
        bind:
          propagation: rshared
      - type: volume
        source: cache
        target: /cache
        volume:
          nocopy: true
        consistency: cached
      - type: tmpfs
        target: /tmp
        tmpfs:
          size: 64m
      - type: volume
        target: /anon
        read_only: true
volumes:
  cache:
    name: cache`)
  })

  it('reads networks and their settings', () => {
    expect(
      dockerRunToCompose(`docker run --network front --network back --network-alias db --ip6 fd00::5 --link-local-ip 169.254.0.5 alpine
docker run --network name=front,alias=web alpine
docker run --network-alias early --ip 10.0.0.2 --net none alpine
docker run --network only --net=other alpine`),
    ).toBe(`# --network name=front,alias=web has no key in a Compose file and is left out.
# --network-alias needs a --network before it, and is left out.
# --ip needs a --network before it, and is left out.
services:
  alpine:
    image: alpine
    networks:
      front: {}
      back:
        aliases:
          - db
        ipv6_address: fd00::5
        link_local_ips:
          - 169.254.0.5
  alpine-2:
    image: alpine
  alpine-3:
    image: alpine
    network_mode: none
  alpine-4:
    image: alpine
    networks:
      - only
      - other
networks:
  front:
    external: true
  back:
    external: true
  only:
    external: true
  other:
    external: true`)
  })

  it('reads the numbers and the rest of the tables', () => {
    expect(
      dockerRunToCompose(
        `docker run -c 512 --cpu-count 2 --cpu-percent 50 --cpu-period 100000 --cpu-quota 50000 --cpu-rt-period 1000 --cpu-rt-runtime 500 --oom-score-adj -500 --memory-swappiness 10 --cpus 0.5 --pids-limit $PIDS --memory-swap -1 --memory-reservation 256m --domainname example.com --runtime runsc --cpuset-cpus 0-3 --pid host --ipc host --uts host --userns host --cgroupns private --cgroup-parent /docker --isolation process --mac-address 02:42:ac:11:00:02 --label-file labels.txt --dns-opt ndots:2 --dns-option timeout:1 --device-cgroup-rule "c 1:3 mr" --group-add audio --annotation com.example=1 --oom-kill-disable --use-api-socket --gpus 2 --health-start-interval 5s --ulimit core -a stdout --detach-keys ctrl-x alpine`,
      ),
    ).toBe(`# --ulimit core has no key in a Compose file and is left out.
services:
  alpine:
    image: alpine
    domainname: example.com
    cpu_shares: 512
    cpu_count: 2
    cpu_percent: 50
    cpu_period: 100000
    cpu_quota: 50000
    cpu_rt_period: 1000
    cpu_rt_runtime: 500
    oom_score_adj: -500
    mem_swappiness: 10
    cpus: 0.5
    pids_limit: $PIDS
    memswap_limit: "-1"
    runtime: runsc
    cpuset: 0-3
    pid: host
    ipc: host
    uts: host
    userns_mode: host
    cgroup: private
    cgroup_parent: /docker
    isolation: process
    mac_address: 02:42:ac:11:00:02
    label_file:
      - labels.txt
    dns_opt:
      - ndots:2
      - timeout:1
    device_cgroup_rules:
      - c 1:3 mr
    group_add:
      - audio
    annotations:
      - com.example=1
    oom_kill_disable: true
    use_api_socket: true
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 2
              capabilities:
                - gpu
          memory: 256m
    healthcheck:
      start_interval: 5s`)
  })

  it('reports options a Compose file has no key for', () => {
    expect(
      dockerRunToCompose(
        `docker run -P --cidfile cid --volume-driver local --umask 022 --cpuset-mems 0 --blkio-weight 500 --blkio-weight-device /dev/sda:500 --device-read-bps /dev/sda:1mb --device-read-iops /dev/sda:1000 --device-write-bps /dev/sda:1mb --device-write-iops /dev/sda:1000 --io-maxbandwidth 1mb --io-maxiops 100 --publish-all -q --help alpine`,
      ),
    ).toBe(`# --publish-all has no key in a Compose file and is left out.
# --cidfile has no key in a Compose file and is left out.
# --volume-driver has no key in a Compose file and is left out.
# --umask has no key in a Compose file and is left out.
# --cpuset-mems has no key in a Compose file and is left out.
# --blkio-weight has no key in a Compose file and is left out.
# --blkio-weight-device has no key in a Compose file and is left out.
# --device-read-bps has no key in a Compose file and is left out.
# --device-read-iops has no key in a Compose file and is left out.
# --device-write-bps has no key in a Compose file and is left out.
# --device-write-iops has no key in a Compose file and is left out.
# --io-maxbandwidth has no key in a Compose file and is left out.
# --io-maxiops has no key in a Compose file and is left out.
services:
  alpine:
    image: alpine`)
  })

  it('keeps a dollar sign the shell would not fill in', () => {
    expect(
      dockerRunToCompose(
        `docker run -e 'PRICE=$5' -e "HOME_DIR=$HOME" -e COST=\\$7 -v "$PWD":/app -v \${PWD}/data:/data -v $PWDX:/x -v C:\\\\data:/data alpine`,
      ),
    ).toBe(`services:
  alpine:
    image: alpine
    environment:
      PRICE: $$5
      HOME_DIR: $HOME
      COST: $$7
    volumes:
      - .:/app
      - ./data:/data
      - $PWDX:/x
      - C:\\data:/data`)
  })

  it('finds the commands in a script', () => {
    expect(
      dockerRunToCompose(`#!/bin/sh
set -e
$ sudo docker run -d nginx && docker ps
echo done; docker network create x
ENV=1 docker run alpine echo "docker run"`),
    ).toBe(`services:
  nginx:
    image: nginx
  alpine:
    image: alpine
    command:
      - echo
      - docker run`)
  })

  it.each([
    ['', 'There is no command to read.'],
    ['echo hello', 'No docker run command was found. A command starts with "docker run".'],
    ['docker ps', 'No docker run command was found. A command starts with "docker run".'],
    ['docker run', 'A docker run command has no image after its options.'],
    ['docker run -d', 'A docker run command has no image after its options.'],
    ['docker run --name', '--name needs a value after it.'],
    ['docker run -p', '-p needs a value after it.'],
    [
      'docker run --frobnicate x nginx',
      '--frobnicate is not an option of docker run that this tool knows.',
    ],
    ['docker run -x nginx', '-x is not an option of docker run that this tool knows.'],
    ["docker run 'nginx", "Line 1, column 12: this quote is never closed with '."],
  ])('rejects %j', (input, message) => {
    expect(() => dockerRunToCompose(input)).toThrow(new ToolError(message))
  })
})

describe('composeToDockerRun', () => {
  // Converted back to a Compose file, each service is the same to Docker Compose
  // but for the names Compose gives networks and volumes.
  it('converts a file that uses most keys', () => {
    expect(composeToDockerRun(COMPOSE))
      .toBe(`# api.secrets has no docker run option and is left out.
# web.profiles has no docker run option and is left out.
# web.deploy.replicas has no docker run option and is left out.
# secrets has no docker run option and is left out.

docker network create \\
  --driver bridge \\
  --internal \\
  --subnet 172.28.0.0/16 \\
  --gateway 172.28.0.1 \\
  shop_backend
docker network create shop_frontend
docker volume create \\
  --driver local \\
  --opt type=nfs \\
  --opt device=:/exports/backups \\
  shop_backups

# db
docker run -d \\
  --name db \\
  --network shop_backend \\
  --network-alias db \\
  -v shop_pgdata:/var/lib/postgresql/data \\
  -v shop_backups:/backups \\
  --tmpfs /tmp \\
  --restart always \\
  --health-cmd 'pg_isready -U postgres' \\
  --gpus all \\
  postgres:16

# api
docker run -d \\
  --name shop-api \\
  --network shop_backend \\
  --network-alias api \\
  --network-alias api.internal \\
  --ip 172.28.0.10 \\
  -e DATABASE_URL=postgres://db/shop \\
  -e DEBUG \\
  --label com.example.tier=api \\
  --add-host host.docker.internal:host-gateway \\
  --cap-drop ALL \\
  --restart unless-stopped \\
  --workdir /app \\
  --user 1000:1000 \\
  --pull missing \\
  --memory 512m \\
  --cpus 1.5 \\
  --interactive \\
  --tty \\
  --init \\
  --ulimit nofile=1024:2048 \\
  --ulimit nproc=512 \\
  --log-driver json-file \\
  --log-opt max-size=10m \\
  --stop-timeout 90 \\
  --health-cmd 'curl -f http://localhost:3000 || exit 1' \\
  --entrypoint /entry.sh \\
  ghcr.io/acme/api:2 \\
  --verbose node server.js --name 'my api'

# web
docker build \\
  -t shop-web \\
  -f ./web/Dockerfile.prod \\
  --target runtime \\
  --build-arg NODE_VERSION=22 \\
  ./web
docker run -d \\
  --name web \\
  --network shop_frontend \\
  --network-alias web \\
  -p 8080:80 \\
  -p 127.0.0.1:8443:443 \\
  -p 53/udp \\
  -e NODE_ENV=production \\
  -e API_URL=http://api:3000 \\
  -e TOKEN \\
  -e "GREETING=hello \${USER:-you}" \\
  -e "PRICE=\\$5" \\
  --env-file .env \\
  --env-file ./extra.env \\
  -v ./site:/usr/share/nginx/html:ro \\
  -v ./conf:/etc/conf:ro \\
  --restart unless-stopped \\
  --log-driver json-file \\
  --log-opt max-size=10m \\
  --health-cmd 'curl -f '\\''http://localhost/health check'\\''' \\
  --health-interval 30s \\
  --health-timeout 5s \\
  --health-start-period 10s \\
  --health-retries 3 \\
  --cpus 0.5 \\
  --memory 256M \\
  --memory-reservation 128M \\
  shop-web \\
  nginx -g 'daemon off;'
docker network connect --alias web shop_backend web

# worker
docker run -d \\
  --name worker \\
  --network container:shop-api \\
  --no-healthcheck \\
  ghcr.io/acme/worker`)
  })

  it('converts one service', () => {
    expect(
      composeToDockerRun(`services:
  web:
    image: nginx
    ports:
      - 8080:80`),
    ).toBe(`# web
docker run -d --name web -p 8080:80 nginx`)
  })

  it('starts a service after those it depends on', () => {
    expect(
      composeToDockerRun(`services:
  a:
    image: a
    depends_on: [b, c, gone]
  b:
    image: b
    depends_on:
      c:
        condition: service_started
  c:
    image: c
    depends_on: [a]`),
    ).toBe(`docker network create app_default

# c
docker run -d --name c --network app_default --network-alias c c

# b
docker run -d --name b --network app_default --network-alias b b

# a
docker run -d --name a --network app_default --network-alias a a`)
  })

  it('builds an image from a path or a map', () => {
    expect(
      composeToDockerRun(`services:
  one:
    build: ./one
  two:
    build:
      args:
        - A=1
    image: registry/two
  three:
    build:
      context: three/
      dockerfile: Dockerfile
    network_mode: host`),
    ).toBe(`docker network create app_default

# one
docker build -t app-one ./one
docker run -d --name one --network app_default --network-alias one app-one

# two
docker build -t registry/two --build-arg A=1 .
docker run -d --name two --network app_default --network-alias two registry/two

# three
docker build -t app-three -f three/Dockerfile three/
docker run -d --name three --network host app-three`)
  })

  it('reads a merge key and anchors', () => {
    expect(
      composeToDockerRun(`x-a: &a
  restart: always
  user: root
x-b: &b
  restart: "no"
  init: true
services:
  web:
    <<: [*a, *b]
    image: nginx
    user: www
    x-note: kept out
  list:
    image: alpine
    environment:
      - <<
    <<: 5`),
    ).toBe(`docker network create app_default

# web
docker run -d \\
  --name web \\
  --network app_default \\
  --network-alias web \\
  --restart always \\
  --user www \\
  --init \\
  nginx

# list
docker run -d \\
  --name list \\
  --network app_default \\
  --network-alias list \\
  -e '<<' \\
  alpine`)
  })

  it('reads networks in every form', () => {
    expect(
      composeToDockerRun(`services:
  web:
    image: nginx
    networks:
      front:
      back:
        ipv4_address: 10.0.0.5
        ipv6_address: fd00::5
        aliases: [www]
      named: {}
      outside:
        ipv6_address: fd00::6
  db:
    image: postgres
    networks:
      back:
        ipv6_address: fd00::7
networks:
  front:
  back:
    labels:
      a: b
    enable_ipv6: true
    ipam:
      driver: default
      config:
        - ip_range: 10.0.0.0/24
  named:
    name: real-name
    driver: overlay
  outside:
    external: true`),
    ).toBe(`# networks.back.labels has no docker run option and is left out.
# networks.back.enable_ipv6 has no docker run option and is left out.

docker network create app_front
docker network create app_back
docker network create --driver overlay real-name

# web
docker run -d --name web --network app_front --network-alias web nginx
docker network connect \\
  --alias web \\
  --alias www \\
  --ip 10.0.0.5 \\
  --ip6 fd00::5 \\
  app_back \\
  web
docker network connect --alias web real-name web
docker network connect --alias web --ip6 fd00::6 outside web

# db
docker run -d \\
  --name db \\
  --network app_back \\
  --network-alias db \\
  --ip6 fd00::7 \\
  postgres`)
  })

  it('reads volumes in every form', () => {
    expect(
      composeToDockerRun(`services:
  web:
    image: nginx
    volumes:
      - /anonymous
      - data:/data
      - ext:/ext:ro
      - named:/named
      - ./local:/local
      - type: tmpfs
        target: /tmp
        tmpfs:
          size: 1000000
      - type: tmpfs
        target: /run
      - type: volume
        target: /anon
      - type: volume
        source: data
        target: /again
        read_only: true
        volume:
          nocopy: true
      - type: bind
        source: /host
        target: /host
        bind:
          propagation: rslave
volumes:
  data:
    driver: local
    labels: [a=b]
  ext:
    external: true
    driver: nfs
  named:
    name: real-volume
    driver_opts:
      size: 10G
  unused:
    driver: local`),
    ).toBe(`# volumes.data.labels has no docker run option and is left out.

docker volume create --driver local app_data
docker volume create --opt size=10G real-volume

# web
docker run -d \\
  --name web \\
  -v /anonymous \\
  -v app_data:/data \\
  -v ext:/ext:ro \\
  -v real-volume:/named \\
  -v ./local:/local \\
  --tmpfs /tmp:size=1000000 \\
  --tmpfs /run \\
  -v /anon \\
  -v app_data:/again:ro,nocopy \\
  -v /host:/host:rslave \\
  nginx`)
  })

  it('reads the rest of a service', () => {
    expect(
      composeToDockerRun(`services:
  app:
    image: app
    ports:
      - 3000
      - target: 80
        published: "8080-8081"
      - target: 53
        protocol: tcp
        host_ip: 127.0.0.1
    env_file: .env
    environment:
      EMPTY: ""
      QUOTE: 'say "hi" to $USER'
    dns: 1.1.1.1
    sysctls:
      net.core.somaxconn: 1024
    tmpfs: /run
    pull_policy: build
    hostname: null
    read_only: false
    privileged: true
    stop_grace_period: 10
    storage_opt:
      size: 1G
    logging:
      options:
        max-size: 1m
    ulimits:
      nofile: 1024
    entrypoint: /bin/sh -c
    command: ["echo $$HOME"]
    healthcheck:
      test: ["NONE"]
    deploy:
      resources:
        cpus: 1
        limits:
          pids: 100
        reservations:
          devices:
            - capabilities: [gpu]
              device_ids: ["0", "1"]
            - capabilities: [gpu]
              count: 2
            - capabilities: [gpu]
            - capabilities: [tpm]
  other:
    image: other
    pull_policy: always
    stop_grace_period: soon
    entrypoint: null
    command:
    healthcheck:
      interval: 5s
      start_interval: 1s
    deploy:
      resources: 5
    logging: none
    develop:
      watch: []
  third:
    image: third
    stop_grace_period: 1.5s
    healthcheck:
      test: []
      retries: 2
    command: sleep 100
    network_mode: service:missing
  skipped: null
configs:
  a: {}
include: [other.yml]
models: {}`),
    ).toBe(`# app.deploy.cpus has no docker run option and is left out.
# app.deploy (a device that is not a GPU) has no docker run option and is left out.
# other.develop has no docker run option and is left out.
# other.stop_grace_period (soon) has no docker run option and is left out.
# configs has no docker run option and is left out.
# include has no docker run option and is left out.
# models has no docker run option and is left out.

docker network create app_default

# app
docker run -d \\
  --name app \\
  --network app_default \\
  --network-alias app \\
  -p 3000 \\
  -p 8080-8081:80 \\
  -p 127.0.0.1::53 \\
  -e EMPTY= \\
  -e "QUOTE=say \\"hi\\" to $USER" \\
  --env-file .env \\
  --tmpfs /run \\
  --dns 1.1.1.1 \\
  --sysctl net.core.somaxconn=1024 \\
  --privileged \\
  --ulimit nofile=1024 \\
  --log-opt max-size=1m \\
  --storage-opt size=1G \\
  --stop-timeout 10 \\
  --no-healthcheck \\
  --pids-limit 100 \\
  --gpus '"device=0,1"' \\
  --gpus 2 \\
  --gpus all \\
  --entrypoint /bin/sh \\
  app \\
  -c "echo \\$HOME"

# other
docker run -d \\
  --name other \\
  --network app_default \\
  --network-alias other \\
  --pull always \\
  --health-interval 5s \\
  --health-start-interval 1s \\
  other

# third
docker run -d \\
  --name third \\
  --network container:missing \\
  --stop-timeout 2 \\
  --health-retries 2 \\
  third \\
  sleep 100`)
  })

  it.each([
    ['', 'There is no YAML to read.'],
    ['hello', 'No services were found. A Compose file lists its containers under "services".'],
    ['[1, 2]', 'No services were found. A Compose file lists its containers under "services".'],
    [
      'services: {}',
      'No services were found. A Compose file lists its containers under "services".',
    ],
    [
      'services:\n  web: 5',
      'No services were found. A Compose file lists its containers under "services".',
    ],
    ['services:\n  web:\n    ports: [80]', 'The service web has no image and no build.'],
    [
      'services:\n  web: [1',
      'Line 2, column 10: Flow sequence in block collection must be sufficiently indented and end with a ].',
    ],
  ])('rejects %j', (input, message) => {
    expect(() => composeToDockerRun(input)).toThrow(new ToolError(message))
  })
})
