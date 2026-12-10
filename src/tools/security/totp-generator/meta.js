export default {
  slug: 'totp-generator',
  title: 'TOTP generator',
  description:
    'Generate time-based one-time passwords (TOTP, the 6-digit codes of two-step login) from a Base32 secret or an otpauth link, live in your browser.',
  kind: 'custom',
  keywords: [
    'totp',
    '2fa code generator',
    'authenticator code',
    'rfc 6238',
    'otpauth',
    'two factor code',
    'google authenticator online',
  ],
  related: ['hotp-generator', 'hmac-generator', 'base32-decode', 'secret-key-generator'],
  notice:
    'The secret stays in this page and is gone when you close it. Use it for testing and for checking your own setup: the place for the secret of a real account is an authenticator app. The codes follow the clock of this device, so they are only right when the clock is.',
}
