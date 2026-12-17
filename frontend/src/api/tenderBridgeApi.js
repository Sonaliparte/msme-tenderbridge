const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export function getApiUrl(path) {
  if (typeof path !== 'string' || !path.startsWith('/')) {
    throw new TypeError('API paths must start with a slash.')
  }
  return `${apiBaseUrl}${path}`
}

export function publicTenderBridgeRequest(path, options = {}) {
  return request(path, options)
}

export function tenderBridgeRequest(path, accessToken, options = {}) {
  if (!accessToken) throw new Error('Authentication is required for this request.')
  return request(path, options, { Authorization: `Bearer ${accessToken}` })
}

async function request(path, options, additionalHeaders = {}) {
  const headers = { ...additionalHeaders }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(getApiUrl(path), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new Error('TenderBridge backend is unavailable. Start it to use this feature.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    if (response.status === 502) {
      throw new Error(
        'Backend could not be reached (502). Make sure it is running on port 3001, then retry.',
      )
    }
    throw new Error(`Backend returned an unreadable response (${response.status}).`)
  }

  if (!response.ok) {
    const error = new Error(payload?.error || `Request failed (${response.status}).`)
    error.status = response.status
    throw error
  }
  return payload
}
