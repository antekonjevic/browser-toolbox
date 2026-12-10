export default {
  slug: 'rsa-key-generator',
  title: 'RSA key pair generator',
  description:
    'Generate an RSA key pair of 2048, 3072 or 4096 bits as PEM, in PKCS #8 or PKCS #1 form. The keys are made by your browser and never sent.',
  kind: 'generate',
  keywords: [
    'rsa key generator',
    'generate rsa key',
    'pem key pair',
    'private key generator',
    'openssl genrsa online',
    'rsa 4096',
  ],
  related: ['ssh-key-generator', 'pem-to-jwk', 'jwt-generator', 'certificate-decoder'],
  notice:
    'The keys are made on your device and are not sent or stored anywhere. For a key that guards something important, the safer habit is still to make it on the machine that will use it.',
}
