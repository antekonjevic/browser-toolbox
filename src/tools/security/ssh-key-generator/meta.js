export default {
  slug: 'ssh-key-generator',
  title: 'SSH key pair generator',
  description:
    'Generate an SSH key pair, Ed25519 or RSA, in the OpenSSH format with its public key line and fingerprint. The keys are made in your browser.',
  kind: 'generate',
  keywords: [
    'ssh keygen online',
    'ed25519 key generator',
    'generate ssh key',
    'openssh private key',
    'id_ed25519',
    'authorized_keys',
  ],
  related: ['rsa-key-generator', 'password-generator', 'pem-to-jwk', 'secret-key-generator'],
  notice:
    'The keys are made on your device and are not sent or stored anywhere. The private key has no passphrase: after you save it, set one with ssh-keygen -p -f and the name of the file. For a key that guards something important, the safer habit is still to run ssh-keygen on the machine that will use it.',
}
