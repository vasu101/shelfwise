import { useEffect, useState } from 'react'
import { db } from './db'

/**
 * Opens the database and returns why that failed, for example because the browser
 * blocks storage, or `null`. `useLiveQuery` doesn't report this case: it would stay
 * `undefined` for good.
 */
export function useOpenFailure(): { error: unknown } | null {
  const [failure, setFailure] = useState<{ error: unknown } | null>(null)
  useEffect(() => {
    db.open().catch((error: unknown) => setFailure({ error }))
  }, [])
  return failure
}

/** Throws while rendering when the database can't be opened, so that the screen shows its error state. */
export function useOpenDatabase(): void {
  const failure = useOpenFailure()
  if (failure) throw failure.error
}
