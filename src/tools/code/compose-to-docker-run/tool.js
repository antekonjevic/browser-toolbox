import { composeToDockerRun } from '#lib/data/docker-compose.js'

export const inputLabel = 'Compose file'
export const outputLabel = 'docker run'

export const run = (input) => composeToDockerRun(input)

export const examples = [
  {
    input:
      'services:\n  web:\n    image: nginx:alpine\n    ports:\n      - "8080:80"\n    environment:\n      API_URL: http://api:3000\n    depends_on:\n      - api\n  api:\n    build: ./api\n    restart: unless-stopped\n    environment:\n      DATABASE_URL: postgres://db/app\n    volumes:\n      - uploads:/app/uploads\nvolumes:\n  uploads:',
    output:
      'docker network create app_default\n\n# api\ndocker build -t app-api ./api\ndocker run -d \\\n  --name api \\\n  --network app_default \\\n  --network-alias api \\\n  -e DATABASE_URL=postgres://db/app \\\n  -v app_uploads:/app/uploads \\\n  --restart unless-stopped \\\n  app-api\n\n# web\ndocker run -d \\\n  --name web \\\n  --network app_default \\\n  --network-alias web \\\n  -p 8080:80 \\\n  -e API_URL=http://api:3000 \\\n  nginx:alpine',
  },
  {
    input:
      'services:\n  cache:\n    image: redis:7\n    command: redis-server --appendonly yes\n    ports:\n      - "6379:6379"\n    healthcheck:\n      test: ["CMD", "redis-cli", "ping"]\n      interval: 10s',
    output:
      "# cache\ndocker run -d \\\n  --name cache \\\n  -p 6379:6379 \\\n  --health-cmd 'redis-cli ping' \\\n  --health-interval 10s \\\n  redis:7 \\\n  redis-server --appendonly yes",
  },
]

export const invalid = [
  'docker run nginx',
  'services:\n  web:\n    ports:\n      - "80:80"',
  'services: [1',
]
