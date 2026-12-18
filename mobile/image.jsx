import { forwardRef } from 'react';
export default forwardRef(function Image(
  {
    src,
    fill,
    priority,
    quality,
    unoptimized,
    loader,
    placeholder,
    blurDataURL,
    onLoadingComplete,
    onLoad,
    style,
    ...props
  },
  ref,
) {
  return (
    <img
      ref={ref}
      loading={priority ? 'eager' : 'lazy'}
      {...props}
      src={src?.src ?? src}
      style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style}
      onLoad={(event) => {
        onLoad?.(event);
        onLoadingComplete?.(event.currentTarget);
      }}
    />
  );
});
export function getImageProps({ src, quality, unoptimized, loader, ...props }) {
  return { props: { ...props, src: src?.src ?? src } };
}
