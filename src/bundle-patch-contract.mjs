// Deliberately bounded YAML subset. No evaluation, aliases, tags, flow maps or
// multiline scalars. Unsupported syntax is a review blocker, never guessed.
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/
function fail(message) { throw Object.assign(new Error(message), { code: 'BUNDLE_PATCH_AMBIGUOUS' }) }
function quotedSequence(text) {
  const result = []
  let cursor = 1
  const end = text.length - 1
  while (cursor < end) {
    while (/\s/.test(text[cursor] ?? '') && cursor < end) cursor++
    const start = cursor, quote = text[cursor]
    if (!['"', "'"].includes(quote) || result.length >= 64) fail('Unsupported Patch inline sequence requires review')
    cursor++
    let closed = false
    while (cursor < end) {
      if (quote === '"' && text[cursor] === '\\') { cursor += 2; continue }
      if (quote === "'" && text[cursor] === "'" && text[cursor + 1] === "'") { cursor += 2; continue }
      if (text[cursor++] === quote) { closed = true; break }
    }
    if (!closed) fail('Unterminated Patch inline string')
    result.push(scalar(text.slice(start, cursor)))
    while (/\s/.test(text[cursor] ?? '') && cursor < end) cursor++
    if (cursor === end) break
    if (text[cursor++] !== ',' || !text.slice(cursor, end).trim()) fail('Malformed Patch inline sequence')
  }
  return result
}
function scalar(raw) {
  const text = raw.trim()
  if (text === '{}') return Object.create(null)
  if (text === '[]') return []
  if (text.startsWith('[') && text.endsWith(']')) return quotedSequence(text)
  if (text.startsWith('"')) {
    try { const v = JSON.parse(text); if (typeof v === 'string') return v } catch {}
    fail('Invalid quoted Patch scalar')
  }
  if (text.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(text)) fail('Invalid quoted Patch scalar')
    return text.slice(1, -1).replaceAll("''", "'")
  }
  if (!text || /^[&*!|>{}\[\]"']/.test(text) || /:\s|\s[&*!]|[\[\]{}]/.test(text)) fail('Unsupported Patch scalar requires review')
  return text
}
function object(node) { return node?.value && !Array.isArray(node.value) && typeof node.value === 'object' }

function packageSpecifier(value) {
  const match = /^(?:(@[a-z0-9._-]+\/[a-z0-9._-]+)|([a-z0-9._-]+))(?:\/([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*))?$/.exec(value)
  if (!match) return null
  const packageName = match[1] ?? match[2]
  if (packageName.replace(/^@/, '').split('/').some(segment => segment === '.' || segment === '..')) return null
  const subpath = match[3] ?? null
  if (subpath?.split('/').some(segment => segment === '.' || segment === '..')) return null
  return { packageName, ...(subpath ? { subpath } : {}) }
}

// A Patch `name` is a Node package specifier. Keep the npm package identity
// separate from a package export such as `some-plugin/gate` so callers can
// prove the subpath belongs to the manifest under review.
export function patchPackageExports(manifest, insertedEntries) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)
    || !Array.isArray(insertedEntries)) fail('Patch package identity requires review')
  const targets = []
  const safeExportTarget = (value, label) => {
    if (typeof value !== 'string' || !value.startsWith('./')) {
      fail(`Patch package ${label} must stay inside the reviewed package`)
    }
    const targetPath = value.slice(2)
    const segments = targetPath.split('/')
    if (!targetPath || value.includes('\\') || value.includes('\0')
      || segments.some(segment => !/^[A-Za-z0-9._-]+$/.test(segment)
        || segment === '.' || segment === '..' || segment === '*')) {
      fail(`Patch package ${label} must stay inside the reviewed package`)
    }
    return targetPath
  }
  for (const entry of insertedEntries) {
    if (entry.packageName !== manifest.name) fail('Inserted implementation package differs from the reviewed manifest')
    if (!entry.subpath) continue
    const exportKey = `./${entry.subpath}`
    let target = manifest.exports?.[exportKey]
    let typesTarget
    if (target && typeof target === 'object' && !Array.isArray(target)) {
      const keys = Object.keys(target)
      if (keys.some(key => !['types', 'default'].includes(key))
        || (target.types !== undefined && typeof target.types !== 'string')) {
        fail('Patch package subpath has unsupported conditional exports')
      }
      if (target.types !== undefined) typesTarget = safeExportTarget(target.types, 'subpath types export')
      target = target.default
    }
    if (typeof target !== 'string' || !target.startsWith('./')) {
      fail('Patch package subpath must match an exact safe export in the reviewed manifest')
    }
    const targetPath = safeExportTarget(target, 'subpath export target')
    targets.push({ entryId: entry.id, name: entry.name, path: targetPath })
    if (typesTarget) targets.push({ entryId: entry.id, name: entry.name, path: typesTarget, kind: 'types' })
  }
  return targets
}

export function bundlePatchContract(source) {
  if (typeof source !== 'string' || Buffer.byteLength(source) > 512 * 1024) fail('Bundle Patch exceeds the bounded parser limit')
  const tokens = source.split(/\r?\n/).map((text, i) => ({ text, line: i + 1 }))
    .filter(row => row.text.trim() && !row.text.trimStart().startsWith('#'))
    .map(row => {
      if (/\t/.test(row.text)) fail('Patch tabs require review')
      // Strip comments only outside quotes. Preserve hashes inside values.
      let quote = null, end = row.text.length
      for (let i = 0; i < row.text.length; i++) {
        const c = row.text[i]
        if (quote === '"' && c === '\\') { i++; continue }
        if (quote === "'" && c === "'" && row.text[i + 1] === "'") { i++; continue }
        if (c === quote) quote = null
        else if (!quote && (c === '"' || c === "'")) quote = c
        else if (!quote && c === '#' && /\s/.test(row.text[i - 1] ?? '')) { end = i; break }
      }
      const text = row.text.slice(0, end).trimEnd()
      return { line: row.line, indent: text.length - text.trimStart().length, body: text.trimStart() }
    })
  if (!tokens.length || tokens.length > 8192 || tokens[0].indent !== 0 || !tokens[0].body.startsWith('- ')) fail('Patch must be a bounded top-level block sequence')
  let cursor = 0
  function pair(body) {
    const m = /^([A-Za-z0-9_.-]+):(?:\s+(.*)|\s*)$/.exec(body)
    if (!m || m[1] === '__proto__' || m[1] === 'constructor') fail('Malformed Patch mapping field')
    return [m[1], m[2] ?? '']
  }
  function value(raw, parentIndent, depth, line) {
    if (raw) return { value: scalar(raw), line }
    if (!tokens[cursor] || tokens[cursor].indent < parentIndent || (tokens[cursor].indent === parentIndent && !tokens[cursor].body.startsWith('- '))) fail('Patch field has no explicit value')
    return node(tokens[cursor].indent, depth + 1, tokens[cursor].indent === parentIndent)
  }
  function mapping(indent, depth, initial = null) {
    const result = Object.create(null), line = initial?.line ?? tokens[cursor]?.line
    function add(body, fieldLine) {
      const [key, raw] = pair(body)
      if (Object.hasOwn(result, key)) fail('Duplicate Patch mapping field')
      result[key] = value(raw, indent, depth, fieldLine)
    }
    if (initial) add(initial.body, initial.line)
    while (tokens[cursor]?.indent === indent) {
      const row = tokens[cursor++]
      add(row.body, row.line)
    }
    if (tokens[cursor]?.indent > indent) fail('Ambiguous Patch indentation')
    return { value: result, line }
  }
  function node(indent, depth, indentless = false) {
    if (depth > 32) fail('Patch nesting exceeds the parser bound')
    if (!tokens[cursor].body.startsWith('- ')) return mapping(indent, depth)
    const list = [], line = tokens[cursor].line
    while (tokens[cursor]?.indent === indent) {
      const row = tokens[cursor++]
      if (!row.body.startsWith('- ')) {
        if (indentless) { cursor--; break }
        fail('Patch sequence mixes mappings and rows')
      }
      const body = row.body.slice(2)
      if (/^[A-Za-z0-9_.-]+:(?:\s|$)/.test(body)) list.push(mapping(indent + 2, depth + 1, { body, line: row.line }))
      else list.push(value(body, indent, depth + 1, row.line))
      if (tokens[cursor]?.indent > indent) fail('Ambiguous Patch sequence indentation')
    }
    return { value: list, line }
  }
  const root = node(0, 0)
  if (cursor !== tokens.length) fail('Patch contains trailing or ambiguous YAML')
  const insertedEntries = [], configOverrides = [], ids = new Set(), overrideIds = new Set()
  function operation(row, inserted = false) {
    if (!object(row)) fail('Patch operation must be a mapping')
    const fields = row.value, keys = Object.keys(fields)
    if (Object.hasOwn(fields, 'insert')) {
      if (inserted || keys.length !== 1 || !Array.isArray(fields.insert.value)) fail('Unsupported Patch insertion selector')
      fields.insert.value.forEach(child => operation(child, true))
      return
    }
    const id = fields.id?.value
    if (typeof id !== 'string' || !ID.test(id)) fail('Patch entry ID must be explicit and unambiguous')
    if (keys.some(key => !['id', 'name', 'config', 'inject', 'repository', 'permissions'].includes(key))) fail('Patch removal, disable or unknown operation requires review')
    if (fields.config && !object(fields.config)) fail('Patch config must be a mapping')
    // Official include 1.0.10 appends inserted rows without stripping metadata.
    // These two literal fields neither select an operation nor enforce access.
    // Keep their accepted shape narrow; review real capability in fixed source.
    if (fields.repository || fields.permissions) {
      if (!inserted || !fields.name) fail('Patch metadata is supported only on an additive named entry')
      if (fields.repository && (typeof fields.repository.value !== 'string'
        || !/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(fields.repository.value))) fail('Patch repository metadata requires a literal GitHub identity')
      if (fields.permissions && (!object(fields.permissions)
        || !Object.keys(fields.permissions.value).length
        || Object.entries(fields.permissions.value).some(([key, node]) => !['network', 'storage'].includes(key)
          || !['true', 'false'].includes(node.value)))) fail('Unsupported Patch permission metadata requires review')
    }
    // Official include preserves inject metadata on inserted rows. Keep the
    // accepted service contracts explicit: `commands` is the established
    // additive host-tool contract, while Store authentication is allowed only
    // on its exact first-party row and only as the public Connection pair.
    // Other services, partial pairs, duplicate names, and arbitrary injections
    // remain a fixed-source review blocker.
    let inject
    if (fields.inject) {
      const services = Array.isArray(fields.inject.value)
        ? fields.inject.value.map(item => typeof item === 'string' ? item : item?.value)
        : null
      const additiveCommands = services?.length === 1 && services[0] === 'commands'
      const firstPartyStoreAuth = inserted && id === 'dsh-safe-plugin-manager'
        && fields.name?.value === 'dsh-safe-plugin-manager'
        && fields.repository?.value === 'AI-Scarlett/DSH-Store'
        && services?.length === 2 && services[0] === 'connection'
        && services[1] === 'connection.authentication'
      if (!inserted || !fields.name || (!additiveCommands && !firstPartyStoreAuth)) {
        fail('Patch service injection requires an explicit supported additive contract')
      }
      inject = services
    }
    if (fields.name) {
      if (!inserted) fail('Name-qualified override is not an inserted entry; separate implementation review is required')
      const name = fields.name.value
      const specifier = typeof name === 'string' ? packageSpecifier(name) : null
      if (!specifier) fail('Patch package identity requires review')
      if (ids.has(id) || overrideIds.has(id)) fail('Conflicting Patch entry ID')
      ids.add(id); insertedEntries.push({ id, name, ...specifier, line: row.line, ...(inject ? { inject } : {}) })
    } else {
      if (inserted || !fields.config || ids.has(id) || overrideIds.has(id)) fail('Unsupported or conflicting Patch config override')
      overrideIds.add(id); configOverrides.push({ id, line: row.line, replacesEntireConfig: true })
    }
  }
  root.value.forEach(row => operation(row))
  for (const entry of insertedEntries) {
    if (entry.subpath && !insertedEntries.some(rootEntry => rootEntry.name === entry.packageName)) {
      fail('Patch package subpath requires a matching package-root entry in the same Patch')
    }
  }
  return { insertedEntries, entryIds: insertedEntries.map(row => row.id), configOverrides }
}
