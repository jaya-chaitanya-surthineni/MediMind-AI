import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client.js'

/** Runs an async loader on mount / when deps change and exposes loading + error state. */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })
  const alive = useRef(true)
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    return loader()
      .then((data) => alive.current && setState({ data, loading: false, error: '' }))
      .catch((e) => alive.current && setState({ data: null, loading: false, error: errorMessage(e) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    alive.current = true
    run()
    return () => { alive.current = false }
  }, [run])
  return { ...state, reload: run }
}
