import { useEffect } from 'react'

export const APP_NAME = 'Product Intelligence Vault'

/**
 * Set the browser tab title for the current page. It is also the first thing a
 * screen reader announces, and it distinguishes tabs and history entries.
 *
 * An effect (rather than React 19's `<title>` element) because index.html
 * already has a static <title> for the first load, and browsers use the FIRST
 * <title> in the document, so a second one rendered by React could be ignored.
 */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} – ${APP_NAME}`
  }, [title])
}
