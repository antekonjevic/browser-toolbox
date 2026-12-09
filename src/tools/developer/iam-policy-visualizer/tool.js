// An AWS IAM policy, statement by statement, in words.
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'policy',
    type: 'textarea',
    label: 'Policy (JSON)',
    default: '',
    required: true,
    rows: 12,
    placeholder: '{\n  "Version": "2012-10-17",\n  "Statement": [ … ]\n}',
  },
]

export const outputs = [
  { id: 'statements', label: 'Statements' },
  { id: 'allows', label: 'Allow' },
  { id: 'denies', label: 'Deny' },
  { id: 'risks', label: 'Things to look at' },
]

export const outputLabel = 'In plain words'

const list = (value) =>
  value === undefined ? [] : (Array.isArray(value) ? value : [value]).map(String)
const joined = (words, last = 'and') =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${last} ${words.at(-1)}`

// How a condition operator reads between a key and its values.
const OPERATORS = {
  StringEquals: 'is',
  StringNotEquals: 'is not',
  StringEqualsIgnoreCase: 'is (in any case)',
  StringNotEqualsIgnoreCase: 'is not (in any case)',
  StringLike: 'matches',
  StringNotLike: 'does not match',
  NumericEquals: 'is',
  NumericNotEquals: 'is not',
  NumericLessThan: 'is less than',
  NumericLessThanEquals: 'is at most',
  NumericGreaterThan: 'is more than',
  NumericGreaterThanEquals: 'is at least',
  DateEquals: 'is',
  DateNotEquals: 'is not',
  DateLessThan: 'is before',
  DateLessThanEquals: 'is at or before',
  DateGreaterThan: 'is after',
  DateGreaterThanEquals: 'is at or after',
  Bool: 'is',
  BinaryEquals: 'is',
  IpAddress: 'is in',
  NotIpAddress: 'is not in',
  ArnEquals: 'is',
  ArnLike: 'matches',
  ArnNotEquals: 'is not',
  ArnNotLike: 'does not match',
}

function conditionPhrases(condition) {
  if (typeof condition !== 'object' || condition === null) return []
  const phrases = []
  for (const [written, keys] of Object.entries(condition)) {
    const [, set, operator, optional] = /^(?:(ForAllValues|ForAnyValue):)?(.*?)(IfExists)?$/.exec(
      written,
    )
    for (const [key, value] of Object.entries(keys ?? {})) {
      const values = list(value)
      const subject = `${set === 'ForAllValues' ? 'every value of ' : set === 'ForAnyValue' ? 'any value of ' : ''}${key}`
      let phrase
      if (operator === 'Null') {
        phrase = `${subject} ${values[0] === 'true' ? 'is absent' : 'is present'}`
      } else {
        phrase = `${subject} ${OPERATORS[operator] ?? `(${operator})`} ${joined(values, 'or')}`
      }
      phrases.push(optional ? `${phrase} (or ${key} is absent)` : phrase)
    }
  }
  return phrases
}

/** Who a Principal element names, as phrases. */
function principals(principal) {
  if (principal === '*') return ['anyone']
  if (typeof principal !== 'object' || principal === null) return [String(principal)]
  return Object.entries(principal).flatMap(([kind, value]) =>
    list(value).map((name) => {
      if (name === '*') return kind === 'AWS' ? 'anyone' : `any ${kind} principal`
      if (kind === 'Service') return `the service ${name}`
      if (kind === 'Federated') return `users signed in through ${name}`
      if (kind === 'CanonicalUser') return `the canonical user ${name}`
      // A bare account number, or the "root" of an account, stands for the whole account.
      const account = /^(\d{12})$|^arn:aws[\w-]*:iam::(\d{12}):root$/.exec(name)
      return account ? `the AWS account ${account[1] ?? account[2]}` : name
    }),
  )
}

function readStatement(statement, number) {
  if (typeof statement !== 'object' || statement === null || Array.isArray(statement)) {
    throw new ToolError(`Statement ${number} is not a JSON object.`)
  }
  const effect = statement.Effect
  if (effect !== 'Allow' && effect !== 'Deny') {
    throw new ToolError(
      `Statement ${number} needs an Effect of "Allow" or "Deny"${effect === undefined ? '' : `; it has ${JSON.stringify(effect)}`}.`,
    )
  }
  const actions = list(statement.Action ?? statement.NotAction)
  if (actions.length === 0) throw new ToolError(`Statement ${number} has no Action.`)
  const except = {
    action: 'NotAction' in statement,
    resource: 'NotResource' in statement,
    who: 'NotPrincipal' in statement,
  }
  const resources = list(statement.Resource ?? statement.NotResource)
  const named = statement.Principal ?? statement.NotPrincipal
  const who = named === undefined ? [] : principals(named)
  const conditions = conditionPhrases(statement.Condition)

  const whoPhrase =
    who.length === 0
      ? 'Whoever holds this policy'
      : `${except.who ? 'everyone except ' : ''}${joined(who, except.who ? 'and' : 'or')}`
  const actionPhrase = actions.includes('*')
    ? 'every action'
    : `${except.action ? 'every action except ' : ''}${joined(actions)}`
  const resourcePhrase =
    resources.length === 0
      ? 'the resource this policy is attached to'
      : resources.includes('*') && !except.resource
        ? 'every resource'
        : `${except.resource ? 'every resource except ' : ''}${joined(resources)}`
  const sentence = `${whoPhrase[0].toUpperCase()}${whoPhrase.slice(1)} is ${effect === 'Allow' ? 'allowed' : 'denied'} ${actionPhrase} on ${resourcePhrase}${conditions.length > 0 ? `, when ${joined(conditions)}` : ''}.`

  return {
    number,
    sid: statement.Sid === undefined ? null : String(statement.Sid),
    effect,
    who:
      who.length === 0
        ? ['(the identity it is attached to)']
        : who.map((name) => (except.who ? `not ${name}` : name)),
    actions: actions.map((action) => (except.action ? `not ${action}` : action)),
    resources:
      resources.length === 0
        ? ['(the resource it is attached to)']
        : resources.map((resource) => (except.resource ? `not ${resource}` : resource)),
    conditions,
    sentence,
    // For the risk checks.
    raw: { actions, resources, who, except },
  }
}

function findRisks(policy, statements) {
  const risks = []
  if (policy.Version === undefined) {
    risks.push(
      'There is no Version, so AWS reads this as the 2008 language, where policy variables such as ${aws:username} are plain text. Use "Version": "2012-10-17".',
    )
  } else if (policy.Version !== '2012-10-17') {
    risks.push(
      `Version is ${JSON.stringify(policy.Version)}. The current policy language is "2012-10-17"; older ones lack policy variables.`,
    )
  }
  const sids = statements.map(({ sid }) => sid).filter((sid) => sid !== null)
  const twice = sids.find((sid, i) => sids.indexOf(sid) !== i)
  if (twice !== undefined)
    risks.push(`The Sid "${twice}" is used more than once; a Sid must be unique within a policy.`)

  for (const { number, effect, conditions, raw } of statements) {
    if (effect !== 'Allow') continue
    const { actions, resources, who, except } = raw
    const name = `Statement ${number}`
    const everyAction = actions.includes('*') && !except.action
    const everyResource = resources.includes('*') && !except.resource
    const services = actions.filter((action) => /^[\w-]+:\*$/.test(action))
    if (everyAction && everyResource) {
      risks.push(`${name} allows every action on every resource: full administrator access.`)
    } else if (everyAction) {
      risks.push(`${name} allows every action on its resources.`)
    } else if (services.length > 0 && !except.action) {
      risks.push(
        `${name} allows every action of ${joined(services.map((action) => action.slice(0, -2)))}${everyResource ? ', on every resource' : ''}, including the ones that delete and that change permissions.`,
      )
    }
    if (except.action) {
      risks.push(
        `${name} allows everything except the actions it lists (NotAction). That grows by itself whenever AWS adds an action.`,
      )
    }
    if (except.resource) {
      risks.push(
        `${name} applies to every resource except the ones it lists (NotResource), also to resources made later.`,
      )
    }
    if (except.who) {
      risks.push(
        `${name} allows everyone except the principals it lists (NotPrincipal with Allow), people outside your account too.`,
      )
    }
    if (who.includes('anyone') && !except.who && conditions.length === 0) {
      risks.push(
        `${name} allows anyone, signed in to AWS or not, with no condition: the resource is public.`,
      )
    }
    if (everyResource && actions.some((action) => /^iam:(passrole|\*)$/i.test(action))) {
      risks.push(
        `${name} lets its holder pass any role to a service (iam:PassRole on every resource), a known way to gain more rights.`,
      )
    }
    if (everyResource && actions.some((action) => /^sts:assumerole$/i.test(action))) {
      risks.push(
        `${name} lets its holder assume any role that trusts the account (sts:AssumeRole on every resource).`,
      )
    }
  }
  return risks
}

export function build({ policy: text }) {
  let policy
  try {
    policy = JSON.parse(text)
  } catch (error) {
    throw new ToolError(`This policy is not valid JSON: ${error.message}.`)
  }
  if (
    typeof policy !== 'object' ||
    policy === null ||
    Array.isArray(policy) ||
    !('Statement' in policy)
  ) {
    throw new ToolError(
      'This JSON is not an IAM policy: a policy is an object with a "Statement" member.',
    )
  }
  const given = Array.isArray(policy.Statement) ? policy.Statement : [policy.Statement]
  if (given.length === 0) throw new ToolError('The policy has no statements.')
  const read = given.map((statement, i) => readStatement(statement, i + 1))
  const risks = findRisks(policy, read)
  // The page shows everything but the raw lists the risk checks used.
  const statements = read.map((statement) =>
    Object.fromEntries(Object.entries(statement).filter(([key]) => key !== 'raw')),
  )
  return {
    statements: statements.length,
    allows: statements.filter(({ effect }) => effect === 'Allow').length,
    denies: statements.filter(({ effect }) => effect === 'Deny').length,
    risks: risks.length,
    text: statements.map(({ number, sentence }) => `${number}. ${sentence}`).join('\n'),
    rows: statements,
    notes: risks,
  }
}

const BUCKET = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadReports",
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::reports", "arn:aws:s3:::reports/*"],
      "Condition": { "IpAddress": { "aws:SourceIp": "203.0.113.0/24" } }
    },
    {
      "Sid": "NoDeletes",
      "Effect": "Deny",
      "Action": "s3:DeleteObject",
      "Resource": "*"
    }
  ]
}`

export const examples = [
  {
    values: { policy: BUCKET },
    output: {
      statements: 2,
      allows: 1,
      denies: 1,
      risks: 0,
      text: '1. Whoever holds this policy is allowed s3:GetObject and s3:ListBucket on arn:aws:s3:::reports and arn:aws:s3:::reports/*, when aws:SourceIp is in 203.0.113.0/24.\n2. Whoever holds this policy is denied s3:DeleteObject on every resource.',
      rows: [
        {
          number: 1,
          sid: 'ReadReports',
          effect: 'Allow',
          who: ['(the identity it is attached to)'],
          actions: ['s3:GetObject', 's3:ListBucket'],
          resources: ['arn:aws:s3:::reports', 'arn:aws:s3:::reports/*'],
          conditions: ['aws:SourceIp is in 203.0.113.0/24'],
          sentence:
            'Whoever holds this policy is allowed s3:GetObject and s3:ListBucket on arn:aws:s3:::reports and arn:aws:s3:::reports/*, when aws:SourceIp is in 203.0.113.0/24.',
        },
        {
          number: 2,
          sid: 'NoDeletes',
          effect: 'Deny',
          who: ['(the identity it is attached to)'],
          actions: ['s3:DeleteObject'],
          resources: ['*'],
          conditions: [],
          sentence: 'Whoever holds this policy is denied s3:DeleteObject on every resource.',
        },
      ],
      notes: [],
    },
  },
  {
    values: { policy: '{"Statement": {"Effect": "Allow", "Action": "*", "Resource": "*"}}' },
    output: {
      statements: 1,
      allows: 1,
      denies: 0,
      risks: 2,
      text: '1. Whoever holds this policy is allowed every action on every resource.',
      rows: [
        {
          number: 1,
          sid: null,
          effect: 'Allow',
          who: ['(the identity it is attached to)'],
          actions: ['*'],
          resources: ['*'],
          conditions: [],
          sentence: 'Whoever holds this policy is allowed every action on every resource.',
        },
      ],
      notes: [
        'There is no Version, so AWS reads this as the 2008 language, where policy variables such as ${aws:username} are plain text. Use "Version": "2012-10-17".',
        'Statement 1 allows every action on every resource: full administrator access.',
      ],
    },
  },
  {
    values: {
      policy:
        '{"Version": "2012-10-17", "Statement": [{"Sid": "Public", "Effect": "Allow", "Principal": "*", "Action": "s3:GetObject", "Resource": "arn:aws:s3:::site/*"}, {"Sid": "Public", "Effect": "Allow", "Principal": {"AWS": ["arn:aws:iam::123456789012:root", "210987654321", "arn:aws:iam::123456789012:user/ada", "*"], "Service": "lambda.amazonaws.com", "Federated": "cognito-identity.amazonaws.com", "CanonicalUser": "79a5", "Other": "*"}, "Action": "sts:AssumeRole", "Condition": {"StringEquals": {"sts:ExternalId": "abc"}, "Null": {"aws:TokenIssueTime": "false", "aws:MultiFactorAuthAge": "true"}, "ForAnyValue:StringLikeIfExists": {"aws:PrincipalOrgPaths": ["o-1/*", "o-2/*"]}, "ForAllValues:StringEquals": {"aws:TagKeys": ["team"]}, "Weird": {"k": 1}, "Bool": null}}]}',
    },
    output: {
      statements: 2,
      allows: 2,
      denies: 0,
      risks: 2,
      text: '1. Anyone is allowed s3:GetObject on arn:aws:s3:::site/*.\n2. The AWS account 123456789012, the AWS account 210987654321, arn:aws:iam::123456789012:user/ada, anyone, the service lambda.amazonaws.com, users signed in through cognito-identity.amazonaws.com, the canonical user 79a5 or any Other principal is allowed sts:AssumeRole on the resource this policy is attached to, when sts:ExternalId is abc, aws:TokenIssueTime is present, aws:MultiFactorAuthAge is absent, any value of aws:PrincipalOrgPaths matches o-1/* or o-2/* (or aws:PrincipalOrgPaths is absent), every value of aws:TagKeys is team and k (Weird) 1.',
      rows: [
        {
          number: 1,
          sid: 'Public',
          effect: 'Allow',
          who: ['anyone'],
          actions: ['s3:GetObject'],
          resources: ['arn:aws:s3:::site/*'],
          conditions: [],
          sentence: 'Anyone is allowed s3:GetObject on arn:aws:s3:::site/*.',
        },
        {
          number: 2,
          sid: 'Public',
          effect: 'Allow',
          who: [
            'the AWS account 123456789012',
            'the AWS account 210987654321',
            'arn:aws:iam::123456789012:user/ada',
            'anyone',
            'the service lambda.amazonaws.com',
            'users signed in through cognito-identity.amazonaws.com',
            'the canonical user 79a5',
            'any Other principal',
          ],
          actions: ['sts:AssumeRole'],
          resources: ['(the resource it is attached to)'],
          conditions: [
            'sts:ExternalId is abc',
            'aws:TokenIssueTime is present',
            'aws:MultiFactorAuthAge is absent',
            'any value of aws:PrincipalOrgPaths matches o-1/* or o-2/* (or aws:PrincipalOrgPaths is absent)',
            'every value of aws:TagKeys is team',
            'k (Weird) 1',
          ],
          sentence:
            'The AWS account 123456789012, the AWS account 210987654321, arn:aws:iam::123456789012:user/ada, anyone, the service lambda.amazonaws.com, users signed in through cognito-identity.amazonaws.com, the canonical user 79a5 or any Other principal is allowed sts:AssumeRole on the resource this policy is attached to, when sts:ExternalId is abc, aws:TokenIssueTime is present, aws:MultiFactorAuthAge is absent, any value of aws:PrincipalOrgPaths matches o-1/* or o-2/* (or aws:PrincipalOrgPaths is absent), every value of aws:TagKeys is team and k (Weird) 1.',
        },
      ],
      notes: [
        'The Sid "Public" is used more than once; a Sid must be unique within a policy.',
        'Statement 1 allows anyone, signed in to AWS or not, with no condition: the resource is public.',
      ],
    },
  },
  {
    values: {
      policy:
        '{"Version": "2008-10-17", "Statement": [{"Effect": "Allow", "NotAction": ["iam:*", "organizations:*"], "NotResource": "arn:aws:s3:::secret/*"}, {"Effect": "Allow", "NotPrincipal": {"AWS": "arn:aws:iam::123456789012:user/eve"}, "Action": ["ec2:*", "s3:*", "ec2:DescribeInstances"], "Resource": "*"}, {"Effect": "Allow", "Action": ["iam:PassRole", "sts:AssumeRole"], "Resource": "*"}, {"Effect": "Allow", "Action": "*", "Resource": "arn:aws:s3:::one"}, {"Effect": "Allow", "Action": "sqs:*", "Resource": "arn:aws:sqs:::q", "Principal": 5, "Condition": "odd"}, {"Effect": "Deny", "Action": "*", "Resource": "*", "Principal": "*"}]}',
    },
    output: {
      statements: 6,
      allows: 5,
      denies: 1,
      risks: 9,
      text: '1. Whoever holds this policy is allowed every action except iam:* and organizations:* on every resource except arn:aws:s3:::secret/*.\n2. Everyone except arn:aws:iam::123456789012:user/eve is allowed ec2:*, s3:* and ec2:DescribeInstances on every resource.\n3. Whoever holds this policy is allowed iam:PassRole and sts:AssumeRole on every resource.\n4. Whoever holds this policy is allowed every action on arn:aws:s3:::one.\n5. 5 is allowed sqs:* on arn:aws:sqs:::q.\n6. Anyone is denied every action on every resource.',
      rows: [
        {
          number: 1,
          sid: null,
          effect: 'Allow',
          who: ['(the identity it is attached to)'],
          actions: ['not iam:*', 'not organizations:*'],
          resources: ['not arn:aws:s3:::secret/*'],
          conditions: [],
          sentence:
            'Whoever holds this policy is allowed every action except iam:* and organizations:* on every resource except arn:aws:s3:::secret/*.',
        },
        {
          number: 2,
          sid: null,
          effect: 'Allow',
          who: ['not arn:aws:iam::123456789012:user/eve'],
          actions: ['ec2:*', 's3:*', 'ec2:DescribeInstances'],
          resources: ['*'],
          conditions: [],
          sentence:
            'Everyone except arn:aws:iam::123456789012:user/eve is allowed ec2:*, s3:* and ec2:DescribeInstances on every resource.',
        },
        {
          number: 3,
          sid: null,
          effect: 'Allow',
          who: ['(the identity it is attached to)'],
          actions: ['iam:PassRole', 'sts:AssumeRole'],
          resources: ['*'],
          conditions: [],
          sentence:
            'Whoever holds this policy is allowed iam:PassRole and sts:AssumeRole on every resource.',
        },
        {
          number: 4,
          sid: null,
          effect: 'Allow',
          who: ['(the identity it is attached to)'],
          actions: ['*'],
          resources: ['arn:aws:s3:::one'],
          conditions: [],
          sentence: 'Whoever holds this policy is allowed every action on arn:aws:s3:::one.',
        },
        {
          number: 5,
          sid: null,
          effect: 'Allow',
          who: ['5'],
          actions: ['sqs:*'],
          resources: ['arn:aws:sqs:::q'],
          conditions: [],
          sentence: '5 is allowed sqs:* on arn:aws:sqs:::q.',
        },
        {
          number: 6,
          sid: null,
          effect: 'Deny',
          who: ['anyone'],
          actions: ['*'],
          resources: ['*'],
          conditions: [],
          sentence: 'Anyone is denied every action on every resource.',
        },
      ],
      notes: [
        'Version is "2008-10-17". The current policy language is "2012-10-17"; older ones lack policy variables.',
        'Statement 1 allows everything except the actions it lists (NotAction). That grows by itself whenever AWS adds an action.',
        'Statement 1 applies to every resource except the ones it lists (NotResource), also to resources made later.',
        'Statement 2 allows every action of ec2 and s3, on every resource, including the ones that delete and that change permissions.',
        'Statement 2 allows everyone except the principals it lists (NotPrincipal with Allow), people outside your account too.',
        'Statement 3 lets its holder pass any role to a service (iam:PassRole on every resource), a known way to gain more rights.',
        'Statement 3 lets its holder assume any role that trusts the account (sts:AssumeRole on every resource).',
        'Statement 4 allows every action on its resources.',
        'Statement 5 allows every action of sqs, including the ones that delete and that change permissions.',
      ],
    },
  },
]

export const invalid = [
  { values: { policy: '{"Statement": [' } },
  { values: { policy: '[]' } },
  { values: { policy: '{"Version": "2012-10-17"}' } },
  { values: { policy: '{"Statement": []}' } },
  { values: { policy: '{"Statement": ["Allow"]}' } },
  { values: { policy: '{"Statement": [{"Action": "s3:GetObject"}]}' } },
  { values: { policy: '{"Statement": [{"Effect": "allow", "Action": "s3:GetObject"}]}' } },
  { values: { policy: '{"Statement": [{"Effect": "Allow", "Resource": "*"}]}' } },
  { values: { policy: 'null' } },
]
