import { lazy, Suspense } from 'react';
export default function dynamic(load, { loading: Loading } = {}) {
  const View = lazy(async () => {
    const component = await load();
    return { default: component.default ?? component };
  });
  return function Dynamic(props) {
    return (
      <Suspense fallback={Loading ? <Loading /> : null}>
        <View {...props} />
      </Suspense>
    );
  };
}
