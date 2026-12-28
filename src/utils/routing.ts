export type PortalRole = 'admin' | 'teacher' | 'student';

export const PUBLIC_SECTION_IDS = [
  'top',
  'kurslar',
  'akademiya-haqida',
  'nega-campus',
  'rahbariyat',
  'oqituvchilar',
  'yangiliklar',
  'kampusimiz-haqida',
  'galereya',
  'loyihalar',
  'sertifikat',
  'aloqa',
] as const;

export type PublicSectionId = (typeof PUBLIC_SECTION_IDS)[number];

const SECTION_PATH_ALIASES: Record<string, PublicSectionId> = {
  '/kurslar': 'kurslar',
  '/courses': 'kurslar',
  '/akademiya-haqida': 'akademiya-haqida',
  '/about': 'akademiya-haqida',
  '/nega-campus': 'nega-campus',
  '/rahbariyat': 'rahbariyat',
  '/rahbariyatimiz': 'rahbariyat',
  '/leadership': 'rahbariyat',
  '/oqituvchilar': 'oqituvchilar',
  '/teachers': 'oqituvchilar',
  '/yangiliklar': 'yangiliklar',
  '/news': 'yangiliklar',
  '/kampusimiz-haqida': 'kampusimiz-haqida',
  '/video': 'kampusimiz-haqida',
  '/galereya': 'galereya',
  '/gallery': 'galereya',
  '/loyihalar': 'loyihalar',
  '/projects': 'loyihalar',
  '/sertifikat': 'sertifikat',
  '/certificates': 'sertifikat',
};

const VALID_SECTION_SET = new Set<string>(PUBLIC_SECTION_IDS);

export interface ParsedRoute {
  kind:
    | 'public'
    | 'contact'
    | 'portal-login'
    | 'portal-dashboard'
    | 'auto-dashboard'
    | 'auth-chooser'
    | 'not-found';
  portal?: PortalRole;
  sectionId?: PublicSectionId;
  canonicalPath: string;
  normalizedPath: string;
}

export function normalizePathname(rawPath: string): string {
  if (!rawPath) return '/';
  const clean = rawPath.split('?')[0].split('#')[0].trim().toLowerCase();
  const collapsed = clean.replace(/\/{2,}/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.replace(/\/+$/, '');
  }
  return collapsed || '/';
}

export function normalizeHashSection(rawHash: string): PublicSectionId | undefined {
  if (!rawHash) return undefined;
  const cleaned = decodeURIComponent(rawHash.replace(/^#/, '').trim().toLowerCase());
  if (!cleaned) return undefined;
  if (VALID_SECTION_SET.has(cleaned)) {
    return cleaned as PublicSectionId;
  }
  return SECTION_PATH_ALIASES[`/${cleaned}`];
}

export function parseRoute(rawPathname: string, rawHash = ''): ParsedRoute {
  const normalizedPath = normalizePathname(rawPathname);
  const hashSection = normalizeHashSection(rawHash);

  if (normalizedPath === '/' || normalizedPath === '/bosh-sahifa' || normalizedPath === '/home') {
    return {
      kind: 'public',
      sectionId: hashSection,
      canonicalPath: '/',
      normalizedPath,
    };
  }

  if (normalizedPath === '/aloqa' || normalizedPath === '/contact') {
    return {
      kind: 'contact',
      canonicalPath: '/aloqa',
      normalizedPath,
    };
  }

  if (
    normalizedPath === '/admin' ||
    normalizedPath === '/admin/login'
  ) {
    return {
      kind: 'portal-login',
      portal: 'admin',
      canonicalPath: '/admin/login',
      normalizedPath,
    };
  }

  if (normalizedPath === '/admin/dashboard') {
    return {
      kind: 'portal-dashboard',
      portal: 'admin',
      canonicalPath: '/admin/dashboard',
      normalizedPath,
    };
  }

  if (
    normalizedPath === '/teacher' ||
    normalizedPath === '/teacher/login' ||
    normalizedPath === '/oqituvchi' ||
    normalizedPath === '/oqituvchi/login'
  ) {
    return {
      kind: 'portal-login',
      portal: 'teacher',
      canonicalPath: '/teacher/login',
      normalizedPath,
    };
  }

  if (
    normalizedPath === '/teacher/dashboard' ||
    normalizedPath === '/oqituvchi/dashboard'
  ) {
    return {
      kind: 'portal-dashboard',
      portal: 'teacher',
      canonicalPath: '/teacher/dashboard',
      normalizedPath,
    };
  }

  if (
    normalizedPath === '/student' ||
    normalizedPath === '/student/login' ||
    normalizedPath === '/talaba' ||
    normalizedPath === '/talaba/login'
  ) {
    return {
      kind: 'portal-login',
      portal: 'student',
      canonicalPath: '/student/login',
      normalizedPath,
    };
  }

  if (
    normalizedPath === '/student/dashboard' ||
    normalizedPath === '/talaba/dashboard'
  ) {
    return {
      kind: 'portal-dashboard',
      portal: 'student',
      canonicalPath: '/student/dashboard',
      normalizedPath,
    };
  }

  if (normalizedPath === '/dashboard' || normalizedPath === '/kabinet') {
    return {
      kind: 'auto-dashboard',
      canonicalPath: '/dashboard',
      normalizedPath,
    };
  }

  if (normalizedPath === '/login' || normalizedPath === '/kirish') {
    return {
      kind: 'auth-chooser',
      canonicalPath: '/login',
      normalizedPath,
    };
  }

  const sectionFromPath = SECTION_PATH_ALIASES[normalizedPath];
  if (sectionFromPath) {
    return {
      kind: 'public',
      sectionId: sectionFromPath,
      canonicalPath: `/${sectionFromPath}`,
      normalizedPath,
    };
  }

  return {
    kind: 'not-found',
    sectionId: hashSection,
    canonicalPath: '/',
    normalizedPath,
  };
}

export function isAuthProtectedRoute(route: ParsedRoute): boolean {
  return (
    route.kind === 'portal-login' ||
    route.kind === 'portal-dashboard' ||
    route.kind === 'auto-dashboard' ||
    route.kind === 'auth-chooser'
  );
}

/**
 * Scrolls to a DOM section reliably even when switching views or waiting for React to mount.
 * Returns a cancel function so callers can clean up on unmount or subsequent navigation.
 */
export function scrollToSectionElement(
  id: string,
  behavior: ScrollBehavior = 'smooth',
  maxAttempts = 24,
): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  if (id === 'top') {
    const raf = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior });
    });
    return () => window.cancelAnimationFrame(raf);
  }

  let cancelled = false;
  let attempts = 0;
  let rafId = 0;
  let timerId: number | null = null;

  const tryScroll = () => {
    if (cancelled) return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior, block: 'start' });
      return;
    }
    attempts += 1;
    if (attempts < maxAttempts) {
      timerId = window.setTimeout(() => {
        rafId = window.requestAnimationFrame(tryScroll);
      }, 45);
    }
  };

  rafId = window.requestAnimationFrame(tryScroll);

  return () => {
    cancelled = true;
    window.cancelAnimationFrame(rafId);
    if (timerId !== null) window.clearTimeout(timerId);
  };
}
