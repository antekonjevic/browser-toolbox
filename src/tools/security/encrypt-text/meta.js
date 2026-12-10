export default {
  slug: 'encrypt-text',
  title: 'Encrypt text',
  description:
    'Encrypt a text with a password, using AES-256-GCM in your browser. The result is plain text you can send; only the password opens it again.',
  kind: 'custom',
  keywords: [
    'encrypt text online',
    'aes encryption',
    'password protect text',
    'encrypt message',
    'aes-256-gcm',
    'secret message',
  ],
  related: ['decrypt-text', 'password-generator', 'hmac-generator', 'sha256-hash-generator'],
  inverse: 'decrypt-text',
  notice:
    'The text and the password are not sent or stored anywhere. The key is made from the password with PBKDF2 (HMAC-SHA-256, 600,000 rounds, a random salt), and the text is encrypted with AES-256-GCM. The result is Base64 of: the format number 1, the rounds (4 bytes), the salt (16 bytes), the nonce (12 bytes), then the encrypted text with its tag. It is as strong as the password: choose a long one, and send it another way than the text.',
}
