export default {
  slug: 'decrypt-text',
  title: 'Decrypt text',
  description:
    'Decrypt a text that was encrypted with the Encrypt text tool, using its password. It is read in your browser: nothing is sent anywhere.',
  kind: 'custom',
  keywords: [
    'decrypt text online',
    'aes decrypt',
    'decrypt message',
    'open encrypted text',
    'aes-256-gcm decrypt',
  ],
  related: ['encrypt-text', 'base64-decode', 'hash-identifier', 'password-generator'],
  inverse: 'encrypt-text',
  notice:
    'The text and the password are not sent or stored anywhere. This reads what the Encrypt text tool makes: AES-256-GCM with a key made from the password by PBKDF2. Text encrypted by other programs is in other formats, even when it is AES too.',
}
