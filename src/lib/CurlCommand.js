// Options that curl converts into request headers. A -H/--header with the
// same header name takes precedence over these, matching curl's behavior.
const HEADER_OPTIONS = new Map([
  ['-A', 'User-Agent'],
  ['--user-agent', 'User-Agent'],
  ['-b', 'Cookie'],
  ['--cookie', 'Cookie'],
  ['-e', 'Referer'],
  ['--referer', 'Referer'],
])

// Options that consume the next token as their value. Their values must be
// skipped so that something like `-x 'http://proxy/'` is not mistaken for
// the request URL.
const OPTIONS_WITH_VALUE = new Set([
  '-d', '--data', '--data-raw', '--data-binary', '--data-urlencode',
  '-m', '--max-time',
  '-o', '--output',
  '-r', '--range',
  '-u', '--user',
  '-x', '--proxy',
  '-X', '--request',
])

export default class CurlCommand {
  constructor(curlCommand) {
    this.command = curlCommand
    this.url = ''
    this.headers = []
    this.errors = []
    this.warnings = []
    this.parseCommand()
    if (this.errors.length) {
      this.url = ''
      this.headers = []
    }
  }

  parseCommand() {
    const tokens = this.tokenize(this.command.replace(/\r\n/g, '\n'))
    if (this.errors.length) return

    const optionHeaders = new Map()
    for (let i = tokens[0] === 'curl' ? 1 : 0; i < tokens.length; i++) {
      const token = tokens[i]
      if (token === '--next' || token === '-:' || token === 'curl') {
        return this.errors.push('Convert one request at a time.')
      }

      const match = token.match(/^(--[a-z-]+)=(.*)$/s) || token.match(/^(-[HAbe])(.+)$/s)
      const option = match ? match[1] : token
      const isHeader = option === '-H' || option === '--header'
      if (isHeader || HEADER_OPTIONS.has(option) || OPTIONS_WITH_VALUE.has(option) || option === '--url') {
        const value = match ? match[2] : tokens[++i]
        if (value === undefined) {
          return this.errors.push(`Missing value for ${option}.`)
        }
        if (isHeader) {
          if (!/^[^:\s]+:/.test(value) || /[\r\n]/.test(value)) {
            return this.errors.push('Use a single header in the form "Name: value" for each -H.')
          }
          this.headers.push(value)
        } else if (HEADER_OPTIONS.has(option)) {
          if (/[\r\n]/.test(value)) {
            return this.errors.push('Header values cannot contain line breaks.')
          }
          this.stackHeaderOption(optionHeaders, HEADER_OPTIONS.get(option), value)
        } else if (option === '--url') {
          this.addUrl(value)
        } else if (!(['-X', '--request'].includes(option) && value === 'GET')) {
          this.warnings.push(`Ignored ${option}. Only the URL and headers are converted.`)
        }
      } else if (token.startsWith('-')) {
        this.warnings.push('An unsupported curl option was ignored.')
      } else {
        this.addUrl(token)
      }
      if (this.errors.length) return
    }
    if (!this.url) return this.errors.push('Enter a curl command with an HTTP or HTTPS URL.')
    for (const [name, value] of optionHeaders) {
      if (this.headers.some((header) => header.toLowerCase().startsWith(`${name.toLowerCase()}:`))) {
        continue
      }
      this.headers.push(`${name}: ${value}`)
    }
  }

  addUrl(value) {
    if (this.url) {
      this.errors.push('Expected one URL. Check for extra arguments or multiple requests.')
    } else if (!/^https?:\/\/[^\s/?#]/i.test(value) || /\s/.test(value) || !URL.canParse(value)) {
      this.errors.push('Expected a valid HTTP or HTTPS URL. Check the URL and curl options.')
    } else {
      this.url = value
    }
  }

  // Accumulate a header derived from an option such as -b or -e.
  // Cookie values without '=' are cookie jar filenames in curl, which are
  // useless here. Multiple cookies are joined the way the cookie engine
  // sends them; for other headers the last option wins, as in curl.
  stackHeaderOption(optionHeaders, name, value) {
    if (name === 'Cookie') {
      if (!value.includes('=')) {
        this.warnings.push('Cookie files cannot be read. Use -b with name=value.')
        return
      }
      const existing = optionHeaders.get(name)
      optionHeaders.set(name, existing ? `${existing}; ${value}` : value)
      return
    }
    if (name === 'Referer') {
      value = value.replace(/;auto$/, '')
    }
    if (value !== '') {
      optionHeaders.set(name, value)
    }
  }

  // Split a shell command line into tokens, honoring single/double quotes,
  // backslash escapes, and backslash-newline line continuations.
  tokenize(command) {
    const tokens = []
    let current = ''
    let inToken = false
    let quote = null
    for (let i = 0; i < command.length; i++) {
      const char = command[i]
      if (quote === `'`) {
        if (char === `'`) {
          quote = null
        } else {
          current += char
        }
        continue
      }
      if (quote === `"`) {
        if (char === `"`) {
          quote = null
        } else if (char === `\\` && /["\\$`\n]/.test(command[i + 1])) {
          i++
          if (command[i] !== '\n') {
            current += command[i]
          }
        } else {
          current += char
        }
        continue
      }
      if (char === `'` || char === `"`) {
        quote = char
        inToken = true
        continue
      }
      if (char === `\\`) {
        i++
        if (i === command.length) {
          this.errors.push('Incomplete escape at the end of the command.')
          return []
        }
        if (command[i] !== '\n') {
          current += command[i]
          inToken = true
        }
        continue
      }
      if (/\s/.test(char)) {
        if (inToken) {
          tokens.push(current)
          current = ''
          inToken = false
        }
        continue
      }
      current += char
      inToken = true
    }
    if (inToken) {
      tokens.push(current)
    }
    if (quote) this.errors.push('Close the unmatched quote in the curl command.')
    return tokens
  }
}
