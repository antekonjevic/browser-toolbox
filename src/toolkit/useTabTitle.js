import { useEffect } from 'react'

/**
 * Shows `text` at the front of the tab's title for as long as it is not empty,
 * so that a running timer can be read while another tab is open. The title
 * goes back to what it was, unless the page has changed it meanwhile.
 */
export function useTabTitle(text) {
  useEffect(() => {
    if (!text) return undefined
    const before = document.title
    const shown = `${text} | ${before}`
    document.title = shown
    return () => {
      if (document.title === shown) document.title = before
    }
  }, [text])
}
