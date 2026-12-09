// HTTP status codes, from the IANA registry (RFC 9110 and others), with a few
// unofficial ones that servers and proxies really send.

export const noun = 'status codes'
export const filterHint = 'A number, part of a name, or a word such as redirect, cache or login'

export const columns = [
  { id: 'code', label: 'Code', mono: true },
  { id: 'name', label: 'Name' },
  { id: 'meaning', label: 'What it means' },
]

const GROUPS = {
  1: '1xx: information',
  2: '2xx: success',
  3: '3xx: redirection',
  4: '4xx: the request was wrong',
  5: '5xx: the server failed',
}

// [code, name, meaning, extra words to find it by]
const CODES = [
  [100, 'Continue', 'The request headers are fine; the client may send the body.'],
  [
    101,
    'Switching Protocols',
    'The server agrees to change protocol, for example to WebSocket.',
    'upgrade websocket',
  ],
  [102, 'Processing', 'The server is working on the request and has no answer yet (WebDAV).'],
  [
    103,
    'Early Hints',
    'Headers sent ahead of the answer, so the browser can start loading resources.',
    'preload',
  ],
  [200, 'OK', 'The request worked. The answer is in the body.', 'success'],
  [
    201,
    'Created',
    'The request made a new resource; its address is usually in the Location header.',
    'post',
  ],
  [202, 'Accepted', 'The request was taken on, but the work is not done yet.', 'async queue'],
  [
    203,
    'Non-Authoritative Information',
    'The answer comes from a proxy that changed what the origin server sent.',
  ],
  [204, 'No Content', 'The request worked and there is nothing to send back.', 'empty delete'],
  [205, 'Reset Content', 'The request worked; the client should clear the form it was sent from.'],
  [
    206,
    'Partial Content',
    'Only the part asked for with a Range header is sent.',
    'range download resume video',
  ],
  [207, 'Multi-Status', 'Several results in one answer, each with its own status (WebDAV).'],
  [
    208,
    'Already Reported',
    'These members were already listed earlier in the same answer (WebDAV).',
  ],
  [226, 'IM Used', 'The answer is the result of changes applied to the resource (delta encoding).'],
  [
    300,
    'Multiple Choices',
    'There are several versions of the resource; the client should pick one.',
  ],
  [
    301,
    'Moved Permanently',
    'The resource has a new address for good. Search engines move to it; a POST may become a GET.',
    'redirect seo',
  ],
  [
    302,
    'Found',
    'The resource is at another address for now. A POST may become a GET.',
    'redirect temporary',
  ],
  [
    303,
    'See Other',
    'The answer is at another address, to be fetched with GET. Used after a form is posted.',
    'redirect post',
  ],
  [
    304,
    'Not Modified',
    'The copy the client already has is still good; nothing is sent again.',
    'cache etag if-none-match',
  ],
  [305, 'Use Proxy', 'Deprecated: the resource must be fetched through a proxy.'],
  [
    307,
    'Temporary Redirect',
    'The resource is at another address for now; the method and body stay the same.',
    'redirect',
  ],
  [
    308,
    'Permanent Redirect',
    'The resource has a new address for good; the method and body stay the same.',
    'redirect',
  ],
  [
    400,
    'Bad Request',
    'The server cannot read the request: wrong syntax, a bad parameter or a broken body.',
    'validation',
  ],
  [
    401,
    'Unauthorized',
    'The request needs a login, or the credentials sent are wrong. It means "not authenticated".',
    'login token authentication',
  ],
  [
    402,
    'Payment Required',
    'Set aside for payments; some services use it when a plan or quota has run out.',
  ],
  [
    403,
    'Forbidden',
    'The server knows who is asking and refuses: this user is not allowed.',
    'permission access denied authorization',
  ],
  [404, 'Not Found', 'There is nothing at this address.', 'missing'],
  [
    405,
    'Method Not Allowed',
    'The address exists, but not for this method. The Allow header lists the ones that work.',
    'get post',
  ],
  [
    406,
    'Not Acceptable',
    'The server has no version that fits the Accept headers of the request.',
    'content negotiation',
  ],
  [407, 'Proxy Authentication Required', 'The proxy in between needs a login first.'],
  [408, 'Request Timeout', 'The client took too long to send the request.'],
  [
    409,
    'Conflict',
    'The request clashes with the current state, such as an edit of an old version or a duplicate.',
    'duplicate version',
  ],
  [410, 'Gone', 'The resource was here and has been removed for good.', 'deleted'],
  [411, 'Length Required', 'The server wants a Content-Length header.'],
  [
    412,
    'Precondition Failed',
    'A condition in the request headers (If-Match, If-Unmodified-Since) is not met.',
    'etag',
  ],
  [
    413,
    'Content Too Large',
    'The body is larger than the server accepts. Formerly "Payload Too Large".',
    'upload size limit payload',
  ],
  [414, 'URI Too Long', 'The address is longer than the server accepts.', 'url query'],
  [
    415,
    'Unsupported Media Type',
    'The server does not accept the format of the body (its Content-Type).',
    'content-type json',
  ],
  [
    416,
    'Range Not Satisfiable',
    'The part asked for with a Range header lies outside the resource.',
  ],
  [417, 'Expectation Failed', 'The server cannot do what the Expect header asks.'],
  [
    418,
    "I'm a teapot",
    'A joke from 1998 (RFC 2324): the teapot refuses to brew coffee. Reserved, and sometimes used for fun.',
    'coffee',
  ],
  [
    421,
    'Misdirected Request',
    'The request reached a server that cannot answer for this host name.',
  ],
  [
    422,
    'Unprocessable Content',
    'The syntax is right, but the content makes no sense, such as a form that fails validation.',
    'validation entity',
  ],
  [423, 'Locked', 'The resource is locked (WebDAV).'],
  [
    424,
    'Failed Dependency',
    'The request failed because an earlier one it depends on failed (WebDAV).',
  ],
  [
    425,
    'Too Early',
    'The server will not risk a request that might be a replay of early TLS data.',
  ],
  [
    426,
    'Upgrade Required',
    'The client must switch to another protocol, named in the Upgrade header.',
  ],
  [
    428,
    'Precondition Required',
    'The server wants a conditional request (If-Match), so that edits cannot overwrite each other.',
  ],
  [
    429,
    'Too Many Requests',
    'The client sent too many requests in a short time. Retry-After may say how long to wait.',
    'rate limit throttle',
  ],
  [
    431,
    'Request Header Fields Too Large',
    'The headers are too large, often because of big cookies.',
    'cookie',
  ],
  [
    451,
    'Unavailable For Legal Reasons',
    'The resource is blocked for legal reasons, such as a court order.',
    'censorship',
  ],
  [
    499,
    'Client Closed Request',
    'Unofficial (nginx): the client hung up before the server could answer.',
    'nginx',
  ],
  [
    500,
    'Internal Server Error',
    'Something went wrong on the server and it has no better answer.',
    'crash exception bug',
  ],
  [
    501,
    'Not Implemented',
    'The server does not support what the request asks for, such as the method.',
  ],
  [
    502,
    'Bad Gateway',
    'A proxy or gateway got an invalid answer from the server behind it.',
    'proxy upstream nginx',
  ],
  [
    503,
    'Service Unavailable',
    'The server cannot answer now: overloaded or down for maintenance. Retry-After may say when.',
    'overload maintenance down',
  ],
  [
    504,
    'Gateway Timeout',
    'A proxy or gateway got no answer in time from the server behind it.',
    'proxy upstream timeout',
  ],
  [505, 'HTTP Version Not Supported', 'The server does not speak the HTTP version of the request.'],
  [506, 'Variant Also Negotiates', 'A configuration error in content negotiation on the server.'],
  [
    507,
    'Insufficient Storage',
    'The server has no room to store what the request needs (WebDAV).',
    'disk full',
  ],
  [508, 'Loop Detected', 'The server found an endless loop while handling the request (WebDAV).'],
  [510, 'Not Extended', 'Obsolete: the request lacks an extension the server needs.'],
  [
    511,
    'Network Authentication Required',
    'The network wants a login first, as the Wi-Fi of a hotel or airport does.',
    'captive portal wifi',
  ],
  [
    520,
    'Web Server Returned an Unknown Error',
    'Unofficial (Cloudflare): the origin server sent something unexpected.',
    'cloudflare',
  ],
  [
    521,
    'Web Server Is Down',
    'Unofficial (Cloudflare): the origin server refused the connection.',
    'cloudflare',
  ],
  [
    522,
    'Connection Timed Out',
    'Unofficial (Cloudflare): the origin server did not answer the connection in time.',
    'cloudflare',
  ],
  [
    523,
    'Origin Is Unreachable',
    'Unofficial (Cloudflare): no route to the origin server.',
    'cloudflare',
  ],
  [
    524,
    'A Timeout Occurred',
    'Unofficial (Cloudflare): the origin server connected but took too long to answer.',
    'cloudflare',
  ],
  [
    525,
    'SSL Handshake Failed',
    'Unofficial (Cloudflare): the TLS handshake with the origin server failed.',
    'cloudflare tls certificate',
  ],
  [
    526,
    'Invalid SSL Certificate',
    'Unofficial (Cloudflare): the certificate of the origin server is not valid.',
    'cloudflare tls',
  ],
]

export const entries = CODES.map(([code, name, meaning, keywords]) => ({
  code: String(code),
  name,
  meaning,
  keywords,
  group: GROUPS[Math.floor(code / 100)],
}))

export const examples = [
  { query: 'teapot', count: 1, first: '418' },
  { query: '404', count: 1, first: '404' },
  { query: 'redirect', count: 8, first: '300' },
  { query: 'rate limit', count: 1, first: '429' },
  { query: '5xx', count: 18, first: '500' },
]
