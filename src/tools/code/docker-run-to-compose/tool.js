import { dockerRunToCompose } from '#lib/data/docker-compose.js'

export const inputLabel = 'docker run'
export const outputLabel = 'Compose file'

export const run = (input) => dockerRunToCompose(input)

export const examples = [
  {
    input:
      'docker run -d --name web --restart unless-stopped \\\n  -p 8080:80 \\\n  -e NODE_ENV=production \\\n  -v $(pwd)/site:/usr/share/nginx/html:ro \\\n  -v cache:/var/cache/nginx \\\n  --network frontend \\\n  nginx:alpine',
    output:
      'services:\n  web:\n    image: nginx:alpine\n    container_name: web\n    restart: unless-stopped\n    ports:\n      - "8080:80"\n    environment:\n      NODE_ENV: production\n    volumes:\n      - ./site:/usr/share/nginx/html:ro\n      - cache:/var/cache/nginx\n    networks:\n      - frontend\nnetworks:\n  frontend:\n    external: true\nvolumes:\n  cache:\n    name: cache',
  },
  {
    input:
      'docker run -d --name db -e POSTGRES_PASSWORD=secret -v pgdata:/var/lib/postgresql/data postgres:16\ndocker run -it --rm -m 512m --cpus 1.5 --health-cmd "curl -f http://localhost/" ghcr.io/acme/api:2 serve --port 3000',
    output:
      'services:\n  db:\n    image: postgres:16\n    container_name: db\n    environment:\n      POSTGRES_PASSWORD: secret\n    volumes:\n      - pgdata:/var/lib/postgresql/data\n  api:\n    image: ghcr.io/acme/api:2\n    command:\n      - serve\n      - --port\n      - "3000"\n    stdin_open: true\n    tty: true\n    mem_limit: 512m\n    cpus: 1.5\n    healthcheck:\n      test:\n        - CMD-SHELL\n        - curl -f http://localhost/\nvolumes:\n  pgdata:\n    name: pgdata',
  },
]

export const invalid = ['docker ps -a', 'docker run -d', 'docker run --frobnicate nginx']
