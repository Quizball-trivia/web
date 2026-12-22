import { forwardRef } from 'react';

export const useLinkStatus = () => ({ pending: false });

export default forwardRef(function Link(
  { href, replace, scroll, prefetch, shallow, locale, passHref, legacyBehavior, onNavigate, ...props },
  ref,
) {
  const url =
    typeof href === 'string'
      ? href
      : href.pathname + (href.query ? '?' + new URLSearchParams(href.query) : '') + (href.hash ?? '');
  return <a ref={ref} {...props} href={url} data-replace={replace} data-scroll={scroll} />;
});
