/** Retryable, immutable module cache only: never retain user/locale/intent state. */
export function retryableModule<T>(importModule: () => Promise<T>) {
  let value: T | undefined;
  let pending: Promise<T> | undefined;
  return {
    peek: () => value,
    load: (): Promise<T> => {
      if (value) return Promise.resolve(value);
      if (pending) return pending;
      const request = importModule().then(module => { value = module; return module; }).finally(() => {
        if (pending === request) pending = undefined;
      });
      pending = request;
      return request;
    },
  };
}

// Four literal boundaries: opening one popup must not fetch the others.
export const languageChrome = retryableModule(() => import("../../i18n/LanguageSwitcher"));
export const contactChrome = retryableModule(() => import("../../shared/ContactModal"));
export const profileChrome = retryableModule(() => import("./AppShellProfileMenu"));
export const logoutChrome = retryableModule(() => import("./AppShellLogoutDialog"));
