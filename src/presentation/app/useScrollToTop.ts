import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * A followed link opens its page at the top, as a page load would. Going back
 * is left to the browser, and a change of the query alone does not scroll.
 */
export function useScrollToTop(): void {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type === 'PUSH') window.scrollTo(0, 0);
    // Only a new page scrolls; `type` is read for that page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}
