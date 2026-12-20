// Island pages use document navigation and do not load the App Router runtime.
export function usePathname() { return window.location.pathname; }
export function useRouter() {
  return { replace: (path: string) => window.location.replace(path) };
}
