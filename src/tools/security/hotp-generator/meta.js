export default {
  slug: 'hotp-generator',
  title: 'HOTP generator',
  description:
    'Generate counter-based one-time passwords (HOTP, RFC 4226) from a Base32 secret or an otpauth link: this code and the ones that follow.',
  kind: 'custom',
  keywords: [
    'hotp',
    'counter based otp',
    'rfc 4226',
    'one time password generator',
    'otpauth hotp',
    'hmac otp',
  ],
  related: ['totp-generator', 'hmac-generator', 'base32-decode', 'password-generator'],
  notice:
    'The secret stays in this page and is gone when you close it. Use it for testing and for checking your own setup: the place for the secret of a real account is an authenticator app.',
}
