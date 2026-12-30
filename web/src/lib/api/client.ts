export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Same-origin GET. A 304 is returned to the caller; other failures throw. */
export async function apiGet(
  path: string,
  headers: Record<string, string> = {},
): Promise<Response> {
  const response = await fetch(path, {
    headers: { Accept: 'application/json', ...headers },
  })
  if (!response.ok && response.status !== 304) {
    throw new ApiError(response.status)
  }
  return response
}
