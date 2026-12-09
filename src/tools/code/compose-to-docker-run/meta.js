export default {
  slug: 'compose-to-docker-run',
  title: 'Compose to docker run',
  description:
    'Turn a Compose file into docker run commands, one for each service, with the networks, volumes and image builds they need first.',
  kind: 'transform',
  keywords: [
    'docker compose to docker run',
    'decomposerize',
    'compose.yaml',
    'docker-compose.yml',
    'service to container',
  ],
  related: ['docker-run-to-compose', 'yaml-to-json', 'json-to-yaml'],
  inverse: 'docker-run-to-compose',
}
