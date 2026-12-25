import * as React from 'react'

const MOBILE_BREAKPOINT = 768

function isMobile(): boolean {
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    isMobile,
    () => false
  )
}