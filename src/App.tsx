import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  FolderGit2,
  GraduationCap,
  Headphones,
  Home,
  Image as ImageIcon,
  Info,
  Languages,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Moon,
  Newspaper,
  Palette,
  Phone,
  Play,
  Rocket,
  Search,
  Send,
  Sparkles,
  Star,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { CampusVideoSection } from './components/CampusVideoSection';
import { CertificateVerifier } from './components/CertificateCard';
import { ContactFormCard } from './components/ContactFormCard';
import { CyberCourseArtwork, PosterTileIllustration, UkFlagBadge } from './components/CyberCourseArtwork';
import { LeadershipSection } from './components/LeadershipSection';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RevealSection } from './components/RevealSection';
import { SplashScreen } from './components/SplashScreen';
import { useTheme } from './hooks/useTheme';
import { apiRequest, setSessionToken } from './services/api';
import {
  isAuthProtectedRoute,
  parseRoute,
  scrollToSectionElement,
  type PublicSectionId,
} from './utils/routing';
import { sanitizeUrl } from './utils/sanitize';

const AdmissionModal = lazy(() =>
  import('./components/AdmissionModal').then((m) => ({ default: m.AdmissionModal })),
);
const AIAssistantDrawer = lazy(() =>
  import('./components/AIAssistantDrawer').then((m) => ({ default: m.AIAssistantDrawer })),
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);
const CourseDetailModal = lazy(() =>
  import('./components/CourseDetailModal').then((m) => ({ default: m.CourseDetailModal })),
);
const PortalLoginPage = lazy(() =>
  import('./components/PortalLoginPage').then((m) => ({ default: m.PortalLoginPage })),
);
const AdminDashboard = lazy(() =>
  import('./components/dashboards/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const StudentDashboard = lazy(() =>
  import('./components/dashboards/StudentDashboard').then((m) => ({ default: m.StudentDashboard })),
);
const TeacherDashboard = lazy(() =>
  import('./components/dashboards/TeacherDashboard').then((m) => ({ default: m.TeacherDashboard })),
);
const LeafletMap = lazy(() =>
  import('./components/LeafletMap').then((m) => ({ default: m.LeafletMap })),
);
const NewsDetailModal = lazy(() =>
  import('./components/NewsDetailModal').then((m) => ({ default: m.NewsDetailModal })),
);
import type {
  AuthUser,
  Course,
  LeadershipMember,
  NewsArticle,
  PublicBootstrapData,
  PublicTeacher,
  StudentProject,
} from './types/campus';

const HERO_BUILDING_IMAGE = '/assets/campus-building.png';
const STUDENT_ROBOTICS_IMAGE = '/assets/student-robotics.png';

const STATIC_GALLERY = [
  {
    id: 'vid-campus-tour',
    title: 'Kampusimiz haqida — Oltinko‘l IT Akademiyasi',
    url: '/assets/aistudio/SaveVid_Net_AQPY38sPerkCGAGan_7Bdcoe_kH_G6VmLQNn09lteKpE4r9t76R_0ad86674.mp4',
    kind: 'video' as const,
  },
  {
    id: 'vid-competition-awards',
    title: 'Akademiya ichki musobaqasi va taqdirlash',
    url: '/assets/aistudio/SaveVid_Net_AQM_TOGQmRb7Ty_th9inNcRpTdum21M0WT_X1rWNyx6Exe4Ma6I_29ebfca8.mp4',
    kind: 'video' as const,
  },
  {
    id: 'vid-dream-league',
    title: 'Dream League 3D — G‘oliblarni taqdirlash marosimi',
    url: '/assets/aistudio/video_2026-12-21_21-59-46_7baba15c.mp4',
    kind: 'video' as const,
  },
  {
    id: 'gal-walsh-grant',
    title: 'Sayfullo Masaidov — Walsh University (3+2) $104,000 Grant',
    url: '/assets/aistudio/photo_2026-11-04_22-16-18_32c554d0.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-nauka-award',
    title: 'НАУКА 0+ xalqaro festivali — 1-darajali diplom va oltin medal',
    url: '/assets/aistudio/photo_2026-11-08_17-06-03_1f284ae8.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-dream-league-photo',
    title: 'Dream League 3D — Taqdirlash marosimi',
    url: '/assets/aistudio/photo_2026-11-20_22-13-52_782135d7.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-1',
    title: 'CAMPUS AYTI ACADEMY asosiy o‘quv hududi',
    url: '/src/assets/images/hero_campus_academy_1796650444502.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-2',
    title: 'Sun’iy intellekt va Machine Learning laboratoriyasi',
    url: '/src/assets/images/course_ai_engineering_1796650444366.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-3',
    title: 'UI/UX dizayn va veb-muhandislik studiyasi',
    url: '/src/assets/images/course_web_design_1796650444110.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-4',
    title: 'Kiberxavfsizlik va tarmoqlar amaliyot markazi',
    url: '/src/assets/images/course_cybersecurity_1796650444749.jpg',
    kind: 'image' as const,
  },
  {
    id: 'gal-5',
    title: 'Ochiq seminar va texnologiya uchrashuvlari zali',
    url: '/src/assets/images/news_tech_summit_1796650444856.jpg',
    kind: 'image' as const,
  },
];

const DEFAULT_TEACHERS: PublicTeacher[] = [
  {
    id: 'tch-ml-dev',
    fullName: 'Javlonbek Abdullayev',
    specialization: "Sun'iy intellekt va Software Development",
    bio: '4 yillik tajribaga ega ML muhandis. Python, JavaScript (JS), SQL, Django arxitekturasi va kompyuter ko‘rish tizimlari bo‘yicha mentor.',
    experienceYears: 4,
    avatarUrl: '/assets/aistudio/______________2026-12-27_231756_06594223.png',
    technologies: ['Python', 'JavaScript (JS)', 'SQL', 'Django', 'Computer Vision'],
  },
  {
    id: 'tch-fe-ux',
    fullName: 'Mamatisaqova Ruxshona',
    specialization: 'Frontend dasturchi va UX/UI dizayner',
    bio: '3 yillik tajribaga ega mutaxassis. Frontend dasturlash, grafik dizayn va robototexnika yo‘nalishlari bo‘yicha mentor.',
    experienceYears: 3,
    avatarUrl: '/assets/aistudio/photo_2026-12-28_09-28-55_e0c5bbd2.jpg',
    technologies: ['Frontend', 'UX/UI Design', 'Graphic Design', 'Robotics'],
  },
];

const DEFAULT_LEADERSHIP: LeadershipMember[] = [
  {
    id: 'lead-nursaid',
    fullName: 'Nasirdinov Nursaid',
    role: 'CAMPUS AYTI ACADEMY asoschisi',
    description:
      'Campus IT Akademiyasi asoschisi. 60 ga yaqin o‘quvchining ta’lim olishi va sun’iy intellekt vositalari bilan ishlash yo‘nalishining rivojlanishiga rahbarlik qiladi.',
    focusAreas: [
      'Innovatsion ta’limga e’tibor',
      'AI vositalari bilan ishlash',
      'Yoshlarni IT sohasiga yo‘naltirish',
    ],
    photoUrl: '/assets/aistudio/______________2026-12-27_212156_9867ff9b.png',
    workingHours: '',
    telegramHandle: '@Nursaid_inno',
    telegramUrl: 'https://t.me/Nursaid_inno',
    sortOrder: 1,
  },
];

function getCourseIcon(course: Course, sizeClass = 'h-5 w-5 text-[#00E5FF]') {
  const key = `${course.id} ${course.slug} ${course.category} ${course.title}`.toLowerCase();
  if (key.includes('robo')) return <Bot className={sizeClass} />;
  if (key.includes('ai') || key.includes('intellekt')) return <Cpu className={sizeClass} />;
  if (key.includes('grafik') || key.includes('dizayn')) return <Palette className={sizeClass} />;
  if (key.includes('english') || key.includes('ingliz')) return <Languages className={sizeClass} />;
  return <Code2 className={sizeClass} />;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [viewMode, setViewMode] = useState<
    'public' | 'dashboard' | 'contact' | 'admin-login' | 'teacher-login' | 'student-login'
  >(() => {
    if (typeof window === 'undefined') return 'public';
    const route = parseRoute(window.location.pathname, window.location.hash);
    if (route.kind === 'contact') return 'contact';
    if (route.kind === 'portal-login' && route.portal) return `${route.portal}-login`;
    return 'public';
  });
  const [authChecking, setAuthChecking] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isAuthProtectedRoute(parseRoute(window.location.pathname, window.location.hash));
  });
  const [activeSection, setActiveSection] = useState<PublicSectionId>(() => {
    if (typeof window === 'undefined') return 'top';
    return parseRoute(window.location.pathname, window.location.hash).sectionId || 'top';
  });
  const [notFoundPath, setNotFoundPath] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const route = parseRoute(window.location.pathname, window.location.hash);
    return route.kind === 'not-found' ? window.location.pathname : null;
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [admissionOpen, setAdmissionOpen] = useState(false);
  const [admissionCourseId, setAdmissionCourseId] = useState<string | undefined>(undefined);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInitialCode, setAiInitialCode] = useState<string | undefined>(undefined);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsArticle | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<{ url: string; title: string; kind: 'image' | 'video' } | null>(null);
  const [previewProject, setPreviewProject] = useState<StudentProject | null>(null);

  const [courseFilter, setCourseFilter] = useState<string>('Barchasi');
  const [courseCategoryFilter, setCourseCategoryFilter] = useState<string>('Barchasi');
  const [courseSearch, setCourseSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('Barchasi');
  const [newsCategoryFilter, setNewsCategoryFilter] = useState<string>('Barchasi');
  const [newsSearch, setNewsSearch] = useState('');
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const resolvePosterCourseId = (preferredId: string, keywords: string[]) => {
    const courses = bootstrap?.courses || [];
    const exact = courses.find((c) => c.id === preferredId);
    if (exact) return exact.id;
    const matched = courses.find((c) => {
      const hay = `${c.title} ${c.category} ${c.slug}`.toLowerCase();
      return keywords.some((kw) => hay.includes(kw));
    });
    return matched?.id || courses[0]?.id || preferredId;
  };

  const cancelScrollRef = useRef<(() => void) | null>(null);
  const pendingInitialSectionRef = useRef<PublicSectionId | null>(null);

  const loadBootstrap = async () => {
    setLoadingPublic(true);
    setBootstrapError(null);
    try {
      const data = await apiRequest<PublicBootstrapData>('/api/public/bootstrap');
      setBootstrap(data);
    } catch (err) {
      console.error('Bootstrap error:', err);
      setBootstrapError(
        err instanceof Error
          ? err.message
          : "Ma'lumotlarni yuklab bo‘lmadi. Internet aloqasini tekshirib, qayta urinib ko‘ring.",
      );
    } finally {
      setLoadingPublic(false);
    }
  };

  const userRef = useRef<AuthUser | null>(null);
  userRef.current = user;

  const scheduleSectionScroll = (id: PublicSectionId, behavior: ScrollBehavior = 'smooth') => {
    if (cancelScrollRef.current) cancelScrollRef.current();
    cancelScrollRef.current = scrollToSectionElement(id, behavior);
  };

  useEffect(() => {
    loadBootstrap();
    const initialPathname = typeof window !== 'undefined' ? window.location.pathname : '/';
    const initialHash = typeof window !== 'undefined' ? window.location.hash : '';
    const initialSearch = typeof window !== 'undefined' ? window.location.search : '';
    const initialRoute = parseRoute(initialPathname, initialHash);

    // Normalize trailing slashes / uppercase aliases without losing search/hash
    if (
      typeof window !== 'undefined' &&
      initialRoute.kind !== 'not-found' &&
      initialPathname !== initialRoute.canonicalPath
    ) {
      const nextUrl = `${initialRoute.canonicalPath}${initialSearch}${initialHash}`;
      window.history.replaceState({}, '', nextUrl);
    }

    if (initialRoute.kind === 'contact') {
      setViewMode('contact');
      setNotFoundPath(null);
    } else if (initialRoute.kind === 'portal-login' && initialRoute.portal) {
      setViewMode(`${initialRoute.portal}-login`);
      setNotFoundPath(null);
    } else if (initialRoute.kind === 'not-found') {
      setViewMode('public');
      setNotFoundPath(initialPathname);
      if (initialRoute.sectionId) {
        pendingInitialSectionRef.current = initialRoute.sectionId;
        setActiveSection(initialRoute.sectionId);
      }
    } else if (initialRoute.kind === 'public') {
      setViewMode('public');
      setNotFoundPath(null);
      if (initialRoute.sectionId) {
        pendingInitialSectionRef.current = initialRoute.sectionId;
        setActiveSection(initialRoute.sectionId);
        scheduleSectionScroll(initialRoute.sectionId, 'auto');
      }
    }

    apiRequest<{ user: AuthUser | null; token?: string }>('/api/auth/me')
      .then((res) => {
        if (res.token) {
          setSessionToken(res.token);
        }
        if (res.user) {
          setUser(res.user);
          if (initialRoute.kind === 'portal-login' && initialRoute.portal) {
            if (res.user.role === initialRoute.portal) {
              setViewMode('dashboard');
              if (typeof window !== 'undefined') {
                window.history.replaceState({}, '', `/${initialRoute.portal}/dashboard`);
              }
            } else {
              setViewMode(`${initialRoute.portal}-login`);
            }
          } else if (initialRoute.kind === 'portal-dashboard' && initialRoute.portal) {
            if (res.user.role === initialRoute.portal) {
              setViewMode('dashboard');
            } else {
              setViewMode(`${initialRoute.portal}-login`);
              if (typeof window !== 'undefined') {
                window.history.replaceState({}, '', `/${initialRoute.portal}/login`);
              }
            }
          } else if (initialRoute.kind === 'auto-dashboard' || initialRoute.kind === 'auth-chooser') {
            setViewMode('dashboard');
            if (typeof window !== 'undefined') {
              window.history.replaceState({}, '', `/${res.user.role}/dashboard`);
            }
          }
        } else if (initialRoute.kind === 'portal-login' && initialRoute.portal) {
          setViewMode(`${initialRoute.portal}-login`);
        } else if (initialRoute.kind === 'portal-dashboard' && initialRoute.portal) {
          setViewMode(`${initialRoute.portal}-login`);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', `/${initialRoute.portal}/login`);
          }
        } else if (initialRoute.kind === 'auto-dashboard' || initialRoute.kind === 'auth-chooser') {
          setViewMode('public');
          setAuthModalOpen(true);
        }
      })
      .catch(() => {
        if (
          (initialRoute.kind === 'portal-login' || initialRoute.kind === 'portal-dashboard') &&
          initialRoute.portal
        ) {
          setViewMode(`${initialRoute.portal}-login`);
          if (typeof window !== 'undefined' && initialRoute.kind === 'portal-dashboard') {
            window.history.replaceState({}, '', `/${initialRoute.portal}/login`);
          }
        } else if (initialRoute.kind === 'auto-dashboard' || initialRoute.kind === 'auth-chooser') {
          setViewMode('public');
          setAuthModalOpen(true);
        }
      })
      .finally(() => {
        setAuthChecking(false);
      });

    const applyLocation = () => {
      if (typeof window === 'undefined') return;
      const nextRoute = parseRoute(window.location.pathname, window.location.hash);
      setMobileMenuOpen(false);
      if (nextRoute.kind === 'contact') {
        setNotFoundPath(null);
        setViewMode('contact');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (
        (nextRoute.kind === 'portal-login' || nextRoute.kind === 'portal-dashboard') &&
        nextRoute.portal
      ) {
        setNotFoundPath(null);
        setViewMode(
          userRef.current?.role === nextRoute.portal ? 'dashboard' : `${nextRoute.portal}-login`,
        );
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else if (nextRoute.kind === 'auto-dashboard' || nextRoute.kind === 'auth-chooser') {
        setNotFoundPath(null);
        if (userRef.current) {
          setViewMode('dashboard');
          window.history.replaceState({}, '', `/${userRef.current.role}/dashboard`);
        } else {
          setViewMode('public');
          setAuthModalOpen(true);
        }
      } else if (nextRoute.kind === 'not-found') {
        setViewMode('public');
        setNotFoundPath(window.location.pathname);
        if (nextRoute.sectionId) {
          setActiveSection(nextRoute.sectionId);
          scheduleSectionScroll(nextRoute.sectionId, 'smooth');
        }
      } else {
        setNotFoundPath(null);
        setViewMode('public');
        const targetSection = nextRoute.sectionId || 'top';
        setActiveSection(targetSection);
        scheduleSectionScroll(targetSection, 'smooth');
      }
    };

    window.addEventListener('popstate', applyLocation);
    window.addEventListener('hashchange', applyLocation);
    return () => {
      window.removeEventListener('popstate', applyLocation);
      window.removeEventListener('hashchange', applyLocation);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (cancelScrollRef.current) cancelScrollRef.current();
    };
  }, []);

  // Re-align initial section jump after public data finishes loading (e.g. dynamic courses/video heights)
  useEffect(() => {
    if (loadingPublic || authChecking || viewMode !== 'public') return;
    const pending = pendingInitialSectionRef.current;
    if (!pending) return;
    pendingInitialSectionRef.current = null;
    scheduleSectionScroll(pending, 'auto');
  }, [loadingPublic, authChecking, viewMode]);

  const syncRoutePath = (targetPath: string) => {
    if (typeof window !== 'undefined') {
      const currentFull = `${window.location.pathname}${window.location.hash}`;
      if (currentFull !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  };

  const enterDashboard = (role?: AuthUser['role']) => {
    setNotFoundPath(null);
    setViewMode('dashboard');
    if (role) {
      syncRoutePath(`/${role}/dashboard`);
    }
  };

  const exitDashboardTo = (nextView: 'public' | 'contact', targetHash?: string) => {
    setNotFoundPath(null);
    setViewMode(nextView);
    if (nextView === 'contact') {
      syncRoutePath('/aloqa');
    } else {
      syncRoutePath(targetHash ? `/#${targetHash}` : '/');
    }
  };

  const openPortalLogin = (portal: 'admin' | 'teacher' | 'student') => {
    setMobileMenuOpen(false);
    setNotFoundPath(null);
    if (userRef.current?.role === portal) {
      enterDashboard(portal);
      return;
    }
    setViewMode(`${portal}-login`);
    syncRoutePath(`/${portal}/login`);
    if (typeof window !== 'undefined') {
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 30);
    }
  };

  const handleLogout = async () => {
    const prevRole = userRef.current?.role;
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setSessionToken(null);
    setUser(null);
    if (prevRole === 'admin' || prevRole === 'teacher' || prevRole === 'student') {
      setViewMode(`${prevRole}-login`);
      syncRoutePath(`/${prevRole}/login`);
    } else {
      exitDashboardTo('public');
    }
  };

  const openAdmission = (courseId?: string) => {
    setAdmissionCourseId(courseId);
    setAdmissionOpen(true);
  };

  const scrollToSection = (id: PublicSectionId) => {
    setActiveSection(id);
    setNotFoundPath(null);
    setViewMode('public');
    setMobileMenuOpen(false);
    syncRoutePath(id === 'top' ? '/' : `/#${id}`);
    scheduleSectionScroll(id, 'smooth');
  };

  const openContactPage = () => {
    setNotFoundPath(null);
    setViewMode('contact');
    setMobileMenuOpen(false);
    syncRoutePath('/aloqa');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 30);
  };

  const handleCopyPhone = (phoneValue: string) => {
    navigator.clipboard?.writeText(phoneValue).catch(() => {});
    setCopiedPhone(phoneValue);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushStatus("Ushbu brauzer push-bildirishnomalarni qo'llab-quvvatlamaydi.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setPushStatus('Bildirishnomalar yoqildi.');
      new Notification('CAMPUS AYTI ACADEMY', {
        body: 'Bildirishnoma xizmati muvaffaqiyatli faollashtirildi.',
        icon: '/pwa-192x192.png',
      });
    } else {
      setPushStatus('Bildirishnomalarga ruxsat berilmadi.');
    }
  };

  const courseCategories = useMemo(() => {
    if (!bootstrap) return ['Barchasi'];
    const set = new Set(bootstrap.courses.map((c) => c.category).filter(Boolean));
    return ['Barchasi', ...Array.from(set)];
  }, [bootstrap]);

  const filteredCourses = useMemo(() => {
    if (!bootstrap) return [];
    const q = courseSearch.trim().toLowerCase();
    return bootstrap.courses.filter((c) => {
      const levelOk = courseFilter === 'Barchasi' || c.level === courseFilter;
      const catOk = courseCategoryFilter === 'Barchasi' || c.category === courseCategoryFilter;
      const mentorName =
        bootstrap.teachers.find((t) => t.id === c.teacherId)?.fullName.toLowerCase() || '';
      const searchOk =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        mentorName.includes(q);
      return levelOk && catOk && searchOk;
    });
  }, [bootstrap, courseFilter, courseCategoryFilter, courseSearch]);

  const newsCategories = useMemo(() => {
    if (!bootstrap) return ['Barchasi'];
    const set = new Set(bootstrap.news.map((n) => n.category));
    return ['Barchasi', ...Array.from(set)];
  }, [bootstrap]);

  const filteredNews = useMemo(() => {
    if (!bootstrap) return [];
    return bootstrap.news.filter((n) => {
      const catOk = newsCategoryFilter === 'Barchasi' || n.category === newsCategoryFilter;
      const q = newsSearch.trim().toLowerCase();
      const searchOk =
        !q || n.title.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [bootstrap, newsCategoryFilter, newsSearch]);

  const galleryItems = useMemo(() => {
    const uploaded = (bootstrap?.gallery || []).map((m) => ({
      id: m.id,
      title: m.fileName,
      url: m.url,
      kind: m.kind === 'video' ? ('video' as const) : ('image' as const),
    }));
    return [...uploaded, ...STATIC_GALLERY];
  }, [bootstrap]);

  const galleryVideos = useMemo(
    () =>
      galleryItems
        .filter((item) => item.kind === 'video')
        .map(({ id, title, url }) => ({ id, title, url })),
    [galleryItems],
  );

  const filteredProjects = useMemo(() => {
    const items = bootstrap?.projects || [];
    if (projectFilter === 'Barchasi') return items;
    return items.filter((p) => p.category === projectFilter);
  }, [bootstrap, projectFilter]);

  const settings = bootstrap?.settings;
  const phone1 = settings?.phone || '+998 93 263 34 56';
  const phone2 = settings?.phone2 || '+998 93 038 25 24';
  const telegramUrl = sanitizeUrl(settings?.telegramUrl, 'https://t.me/campus_AYTI_academy');
  const safeLogoUrl = sanitizeUrl(settings?.logoUrl, '');
  const locationDisplay =
    settings?.address ||
    settings?.locationReference ||
    'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.';

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#050B18] dark:text-white transition-colors pwa-safe-bottom">
      <SplashScreen />
      {settings?.systemBanner && settings.systemBanner.trim().length > 0 && (
        <div className="border-b border-[#00E5FF]/30 bg-[#071329] px-4 py-2 text-center text-xs font-medium text-[#00E5FF]">
          {settings.systemBanner}
        </div>
      )}

      {/* Top Navigation — Cyber Futuristic Header */}
      <header className="sticky top-0 z-40 border-b border-[#1677FF]/30 bg-[#040B1A]/95 text-white backdrop-blur-md pwa-safe-top">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-3">
          {/* Left: Official Stacked Brand Wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="inline-flex items-center gap-3 text-left shrink-0"
          >
            <img
              src={
                safeLogoUrl && safeLogoUrl !== '/icon.svg'
                  ? safeLogoUrl
                  : '/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg'
              }
              alt="CAMPUS AYTI ACADEMY"
              className="h-10 w-10 rounded-xl bg-white p-0.5 object-contain border border-[#00E5FF]/50 shadow-[0_0_16px_rgba(0,229,255,0.4)] shrink-0"
            />
            <span className="flex flex-col leading-none">
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
                CAMPUS
              </span>
              <span className="mt-0.5 text-[10px] font-semibold tracking-[0.22em] text-slate-300 uppercase">
                AYTI ACADEMY
              </span>
            </span>
          </button>

          {/* Center: Single-line navigation links */}
          <nav className="hidden xl:flex items-center gap-4 text-[13px] font-medium text-slate-200">
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-semibold transition-all whitespace-nowrap shrink-0 ${
                viewMode === 'public' && activeSection === 'top'
                  ? 'bg-gradient-to-r from-[#1677FF] to-[#00B4FF] text-white shadow-[0_0_18px_rgba(0,229,255,0.45)]'
                  : 'text-slate-300 hover:text-[#00E5FF]'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              Bosh sahifa
            </button>
            {(
              [
                { id: 'akademiya-haqida', label: 'Akademiya haqida' },
                { id: 'kurslar', label: 'Kurslar' },
                { id: 'rahbariyat', label: 'Rahbariyat' },
                { id: 'oqituvchilar', label: 'O‘qituvchilar' },
                { id: 'yangiliklar', label: 'Yangiliklar' },
                { id: 'galereya', label: 'Galereya' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'public' && activeSection === item.id
                    ? 'text-[#00E5FF] font-semibold'
                    : 'hover:text-[#00E5FF]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={openContactPage}
              className={`hover:text-[#00E5FF] transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'contact' ? 'text-[#00E5FF] font-semibold' : ''
              }`}
            >
              Aloqa
            </button>
          </nav>

          {/* Right: Install App, Kirish & Ro'yxatdan o'tish */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" className="hidden md:inline-flex" />
            <button
              type="button"
              onClick={() => {
                if (user) {
                  if (viewMode === 'dashboard') exitDashboardTo('public');
                  else enterDashboard(user.role);
                } else {
                  setAuthModalOpen(true);
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#1677FF]/45 bg-[#071329]/90 px-4 py-1.5 text-xs font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5 text-[#00E5FF]" />
              {user ? (viewMode === 'dashboard' ? 'Saytga qaytish' : 'Kabinet') : 'Kirish'}
            </button>

            {viewMode === 'dashboard' && user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#00E5FF]/50 bg-[#071329] px-4 py-1.5 text-xs font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                Chiqish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAdmission()}
                className="hidden sm:inline-flex items-center rounded-full bg-gradient-to-r from-[#1677FF] to-[#00C8FF] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_0_18px_rgba(0,229,255,0.45)] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
              >
                Ro‘yxatdan o‘tish
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menyu"
              className="xl:hidden rounded-lg p-2 text-slate-200 hover:bg-[#071329]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Tablet & Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#1677FF]/25 bg-[#071329] px-4 py-4 xl:hidden space-y-1.5">
            {(
              [
                { id: 'top', label: 'Bosh sahifa' },
                { id: 'akademiya-haqida', label: 'Akademiya haqida' },
                { id: 'kurslar', label: 'Kurslar' },
                { id: 'rahbariyat', label: 'Rahbariyat' },
                { id: 'oqituvchilar', label: 'O‘qituvchilar' },
                { id: 'yangiliklar', label: 'Yangiliklar' },
                { id: 'galereya', label: 'Galereya' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  viewMode === 'public' && activeSection === item.id
                    ? 'bg-[#1677FF]/25 text-[#00E5FF]'
                    : 'text-slate-200 hover:bg-[#050B18]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={openContactPage}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                viewMode === 'contact'
                  ? 'bg-[#1677FF]/25 text-[#00E5FF]'
                  : 'text-slate-200 hover:bg-[#050B18]'
              }`}
            >
              Aloqa
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (user) {
                  if (viewMode === 'dashboard') exitDashboardTo('public');
                  else enterDashboard(user.role);
                } else {
                  setAuthModalOpen(true);
                }
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-200 hover:bg-[#050B18]"
            >
              {user ? (viewMode === 'dashboard' ? 'Saytga qaytish' : 'Kabinet') : 'Kirish'}
            </button>
            <div className="pt-2 space-y-2">
              <PWAInstallButton variant="primary" className="w-full py-2.5" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAdmission();
                }}
                className="w-full rounded-full border border-[#00E5FF]/45 bg-[#050B18] py-2.5 text-sm font-semibold text-white hover:border-[#00E5FF]"
              >
                Ro‘yxatdan o‘tish
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      {authChecking ? (
        <main className="flex min-h-[80vh] items-center justify-center bg-[#040B1A] px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#00E5FF]/35 bg-[#071329]/85 p-8 text-center backdrop-blur-xl space-y-3">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-[#1677FF]/30 border-t-[#00E5FF]" />
            <p className="text-sm font-medium text-slate-200">
              Sessiya tekshirilmoqda...
            </p>
          </div>
        </main>
      ) : viewMode === 'admin-login' || viewMode === 'teacher-login' || viewMode === 'student-login' ? (
        <main className="min-h-[80vh]">
          <Suspense
            fallback={
              <div className="min-h-[80vh] bg-[#040B1A] px-4 py-16">
                <div className="mx-auto h-96 max-w-md animate-pulse rounded-3xl border border-[#1677FF]/30 bg-[#071329]/80" />
              </div>
            }
          >
            <PortalLoginPage
              portal={
                viewMode === 'admin-login'
                  ? 'admin'
                  : viewMode === 'teacher-login'
                    ? 'teacher'
                    : 'student'
              }
              courses={bootstrap?.courses || []}
              currentUser={user}
              onAuthenticated={(loggedInUser) => {
                setUser(loggedInUser);
                enterDashboard(loggedInUser.role);
              }}
              onSwitchPortal={(nextPortal) => openPortalLogin(nextPortal)}
              onBackHome={() => exitDashboardTo('public')}
              onLogoutCurrentUser={async () => {
                await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
                setSessionToken(null);
                setUser(null);
              }}
              onGoOwnDashboard={(role) => enterDashboard(role)}
            />
          </Suspense>
        </main>
      ) : viewMode === 'dashboard' && user ? (
        <main className="min-h-[80vh]">
          <div className="border-b border-slate-200 dark:border-[#1677FF]/25 bg-white dark:bg-[#071329]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <span>
                  CAMPUS AYTI ACADEMY ·{' '}
                  <strong className="text-slate-900 dark:text-white">{user.fullName}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize text-[#1677FF] dark:text-[#00E5FF]">{user.role}</span>
              </div>
              <div className="flex items-center gap-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1677FF]/35 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {theme === 'dark' ? 'Yorug‘ rejim' : 'Tungi rejim'}
                </button>
              </div>
            </div>
          </div>

          <Suspense
            fallback={
              <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
                <div className="h-48 animate-pulse rounded-2xl border border-[#1677FF]/25 bg-slate-100 dark:bg-[#071329]" />
              </div>
            }
          >
            {user.role === 'admin' && (
              <AdminDashboard
                user={user}
                onSettingsOrCatalogChanged={loadBootstrap}
                onUserUpdated={(updated) => setUser(updated)}
                onLogout={handleLogout}
              />
            )}
            {user.role === 'teacher' && (
              <TeacherDashboard
                user={user}
                onUserUpdated={(updated) => setUser(updated)}
                onLogout={handleLogout}
              />
            )}
            {user.role === 'student' && (
              <StudentDashboard
                user={user}
                onOpenAI={(prefillCode) => {
                  setAiInitialCode(prefillCode);
                  setAiOpen(true);
                }}
                onUserUpdated={(updated) => setUser(updated)}
                onLogout={handleLogout}
              />
            )}
          </Suspense>
        </main>
      ) : viewMode === 'contact' ? (
        <main className="min-h-[80vh] bg-slate-50 dark:bg-[#050B18]">
          <section className="border-b border-slate-200 dark:border-[#1677FF]/25 bg-white dark:bg-[#071329] cyber-grid-bg">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
              <button
                type="button"
                onClick={() => scrollToSection('top')}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Bosh sahifaga qaytish
              </button>
              <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                CAMPUS AYTI ACADEMY — Aloqa
              </h1>
              <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Kurslar, qabul jarayoni va jadval bo‘yicha barcha savollaringizga telefon yoki rasmiy Telegram kanalimiz orqali javob oling.
              </p>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12 lg:py-16">
            <div className="grid gap-10 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329]/90 p-6 cyber-glow-border space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                      To‘g‘ridan-to‘g‘ri qo‘ng‘iroq
                    </p>
                    <div className="mt-3 space-y-3">
                      {[phone1, phone2].map((num, idx) => (
                        <div
                          key={num}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] p-3.5"
                        >
                          <a
                            href={`tel:${num.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-2.5 font-mono text-sm font-bold text-slate-900 dark:text-white hover:text-[#1677FF] dark:hover:text-[#00E5FF]"
                          >
                            <Phone className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                            <span>
                              {idx + 1}-raqam: {num}
                            </span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(num)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
                          >
                            {copiedPhone === num ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                                Nusxalandi
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Nusxalash
                              </>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1677FF]/35 bg-gradient-to-br from-[#071329] to-[#1677FF]/25 p-4 text-white">
                    <p className="text-xs font-semibold text-[#00E5FF]">Rasmiy Telegram kanal</p>
                    <p className="mt-1 text-xs text-slate-200">
                      Telegram kanalimizda ko‘p ma’lumotlar olishingiz mumkin: yangi guruhlar, bepul darslar va aksiyalar.
                    </p>
                    <a
                      href={telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                    >
                      <Send className="h-4 w-4" />
                      Telegram kanalga o‘tish
                    </a>
                  </div>

                  <dl className="space-y-3 border-t border-slate-200 dark:border-[#1677FF]/20 pt-4 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1677FF] dark:text-[#00E5FF]" />
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">Manzil</dt>
                        <dd className="text-slate-600 dark:text-slate-300">{locationDisplay}</dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#1677FF] dark:text-[#00E5FF]" />
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">Email</dt>
                        <dd className="text-slate-600 dark:text-slate-300">
                          {settings?.email || 'info@campus.uz'}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#1677FF] dark:text-[#00E5FF]" />
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">Ish vaqti</dt>
                        <dd className="text-slate-600 dark:text-slate-300">
                          {settings?.workingHours || 'Dushanba – Shanba · 08:00 – 19:00'}
                        </dd>
                      </div>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => openAdmission()}
                    className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                  >
                    Kurslarga yozilish
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <Suspense
                  fallback={
                    <div className="h-[420px] animate-pulse rounded-2xl border border-[#1677FF]/25 bg-slate-100 dark:bg-[#071329]" />
                  }
                >
                  <LeafletMap
                    lat={settings?.lat ?? null}
                    lng={settings?.lng ?? null}
                    address={locationDisplay}
                    locationVerified={Boolean(settings?.locationVerified)}
                    heightClass="h-[420px]"
                  />
                </Suspense>
                <ContactFormCard />
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main>
          {notFoundPath && (
            <div
              role="alert"
              className="border-b border-amber-500/40 bg-amber-950/60 px-4 py-3 text-amber-100"
            >
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <p>
                  <strong className="font-semibold">Sahifa topilmadi (404):</strong>{' '}
                  <span className="font-mono text-amber-200">{notFoundPath}</span> manzili mavjud emas.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection('top')}
                    className="rounded-lg bg-amber-500/20 border border-amber-400/50 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
                  >
                    Bosh sahifaga qaytish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotFoundPath(null);
                      if (typeof window !== 'undefined') {
                        window.history.replaceState({}, '', '/');
                      }
                    }}
                    aria-label="Yopish"
                    className="rounded-lg p-1 text-amber-200 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {bootstrapError && (
            <div
              role="alert"
              className="border-b border-red-500/40 bg-red-950/60 px-4 py-3 text-red-100"
            >
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <p>
                  <strong className="font-semibold">Server bilan bog‘lanishda xatolik:</strong>{' '}
                  {bootstrapError}
                </p>
                <button
                  type="button"
                  onClick={loadBootstrap}
                  className="rounded-lg border border-red-400/50 bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-100 hover:bg-red-500/30"
                >
                  Qayta urinish
                </button>
              </div>
            </div>
          )}

          {/* Cyber Futuristic Hero + Promo Showcase */}
          <section className="relative overflow-hidden bg-[#040B1A] text-white cyber-grid-bg">
            {/* Background Campus Building Visual (blended seamlessly on right) */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -top-24 -left-20 h-96 w-96 rounded-full bg-[#1677FF]/25 blur-3xl" />
              <div className="absolute top-12 right-0 h-[470px] w-full lg:w-[62%] opacity-90">
                {!failedImages['hero-building'] && (
                  <img
                    src={HERO_BUILDING_IMAGE}
                    alt=""
                    aria-hidden="true"
                    fetchPriority="high"
                    decoding="async"
                    onError={() => markImageFailed('hero-building')}
                    className="h-full w-full object-cover object-center lg:object-right"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-[#040B1A] via-[#040B1A]/75 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040B1A] via-transparent to-[#040B1A]/65" />
              </div>
            </div>

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-7 pb-6">
              {/* 3-Column Hero Composition matching Reference Design */}
              <div className="grid items-center gap-6 lg:grid-cols-12">
                {/* Left Hero Copy */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/40 bg-[#071329]/85 px-3.5 py-1 text-xs font-semibold text-[#00E5FF] backdrop-blur-sm">
                    <Rocket className="h-3.5 w-3.5" />
                    <span>Kelajak texnologiyalari</span>
                  </div>

                  {settings?.heroTitle && settings.heroTitle !== 'CAMPUS AYTI ACADEMY' ? (
                    <h1
                      className="font-display font-extrabold tracking-tight text-white leading-[1.02]"
                      style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.65rem)' }}
                    >
                      {settings.heroTitle}
                    </h1>
                  ) : (
                    <h1
                      className="font-display font-extrabold tracking-tight leading-[0.98]"
                      style={{ fontSize: 'clamp(2.35rem, 4.5vw, 3.75rem)' }}
                    >
                      <span className="block text-white">CAMPUS</span>
                      <span className="block bg-gradient-to-r from-[#38BDF8] via-[#00E5FF] to-[#1677FF] bg-clip-text text-transparent">
                        AYTI ACADEMY
                      </span>
                    </h1>
                  )}

                  <p className="text-base sm:text-lg font-semibold leading-snug text-white">
                    {settings?.heroBadge || (
                      <>
                        Kelajak texnologiyalari{' '}
                        <span className="text-[#00E5FF]">shu yerdan boshlanadi.</span>
                      </>
                    )}
                  </p>

                  <p className="max-w-md text-xs sm:text-sm leading-relaxed text-slate-300">
                    {settings?.heroSubtitle ||
                      "Sun'iy intellekt, dasturlash, web sayt yaratish, web dizayn va zamonaviy IT texnologiyalarini biz bilan o‘rganing."}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => openAdmission()}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#1677FF] to-[#00C2FF] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white cyber-btn-glow hover:brightness-110 transition-all whitespace-nowrap shrink-0"
                    >
                      <GraduationCap className="h-4 w-4" />
                      Kurslarga yozilish
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('akademiya-haqida')}
                      className="inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/45 bg-[#071329]/85 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0 backdrop-blur-sm"
                    >
                      <Info className="h-4 w-4 text-[#00E5FF]" />
                      Biz haqimizda
                    </button>
                    <PWAInstallButton variant="compact" className="py-2.5 px-4 text-xs sm:text-sm sm:hidden" />
                  </div>
                </div>

                {/* Center White Promo Poster Card */}
                <div className="lg:col-span-3 flex justify-center">
                  <div className="w-full max-w-[290px] rounded-2xl bg-white text-[#071329] border-2 border-[#00E5FF] cyber-poster-glow p-3.5 text-center">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold leading-tight text-[#0B2A5E]">
                      “CAMPUS” —
                      <span className="block">akademiyasi</span>
                    </h2>

                    <div className="mt-2 inline-block rounded-full bg-[#FACC15] px-3 py-1 text-[11px] font-extrabold text-[#071329]">
                      6–18 yosh o‘quvchilar uchun:
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {[
                        {
                          kind: 'robotics' as const,
                          label: 'Robototexnika',
                          onClick: () => openAdmission(resolvePosterCourseId('crs-robo', ['robot', 'arduino', 'injener'])),
                        },
                        {
                          kind: 'ai' as const,
                          label: "IT va Sun'iy intellekt",
                          onClick: () => openAdmission(resolvePosterCourseId('crs-ai', ['intellekt', 'ai', 'python'])),
                        },
                        {
                          kind: 'design' as const,
                          label: 'Grafik dizayn',
                          onClick: () => openAdmission(resolvePosterCourseId('crs-graphic', ['grafik', 'dizayn', 'figma'])),
                        },
                        {
                          kind: 'coding' as const,
                          label: 'Dasturlash',
                          onClick: () => openAdmission(resolvePosterCourseId('crs-prog', ['dasturlash', 'web', 'code'])),
                        },
                      ].map((tile) => (
                        <button
                          key={tile.kind}
                          type="button"
                          onClick={tile.onClick}
                          className="group overflow-hidden rounded-xl border border-sky-200 bg-gradient-to-b from-[#38BDF8] to-[#0284C7] pt-1.5 flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                        >
                          <div className="flex flex-1 items-center justify-center px-1 pb-1">
                            <PosterTileIllustration kind={tile.kind} />
                          </div>
                          <span className="block w-full bg-[#FACC15] px-1 py-1 text-[9.5px] font-extrabold leading-tight text-[#071329]">
                            {tile.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => openAdmission(resolvePosterCourseId('crs-english', ['ingliz', 'english', 'ielts']))}
                      className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-50 px-2 py-1 hover:bg-sky-50 transition-colors"
                    >
                      <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold text-[#071329]">
                        Intensive ingliz tili kurslari
                      </span>
                      <UkFlagBadge className="h-5 w-8" />
                    </button>

                    <a
                      href={`tel:${phone1.replace(/\s+/g, '')}`}
                      className="mt-2 inline-flex items-center justify-center gap-1.5 font-mono text-sm font-extrabold text-[#0B2A5E] hover:text-[#1677FF]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#1677FF]" />
                      <span>{phone1}</span>
                    </a>
                  </div>
                </div>

                {/* Right Building Framing + Interactive Gallery Button */}
                <div className="hidden lg:flex lg:col-span-4 min-h-[260px] items-center justify-end pr-1">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxMedia({
                        url: HERO_BUILDING_IMAGE,
                        title: 'CAMPUS AYTI ACADEMY binosi — Oltinko‘l',
                        kind: 'image',
                      })
                    }
                    aria-label="Akademiya binosi suratini kattalashtirish"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-[#040B1A]/75 text-white backdrop-blur-sm hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors shadow-lg"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Middle Promotional & Contact Banner */}
              <div className="relative mt-6 rounded-2xl border border-[#00E5FF]/55 bg-[#061228]/95 p-4 sm:p-5 cyber-glow-border overflow-hidden">
                {/* Subtle cyber skyline accent on bottom-right */}
                <svg
                  viewBox="0 0 360 60"
                  className="pointer-events-none absolute right-2 bottom-0 h-12 w-72 opacity-30"
                  aria-hidden="true"
                >
                  <path
                    d="M0 58 H30 V38 H48 V58 H62 V22 H84 V58 H100 V30 H118 V58 H134 V12 H158 V58 H176 V28 H196 V58 H215 V18 H238 V58 H258 V34 H280 V58 H302 V25 H324 V58 H360"
                    fill="none"
                    stroke="#00E5FF"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="relative grid gap-5 lg:grid-cols-12 items-stretch">
                  {/* Left: Student Robotics Promo Card */}
                  <div className="lg:col-span-5 overflow-hidden rounded-xl border border-[#1677FF]/45 bg-white text-[#071329] flex flex-col justify-between">
                    <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch min-h-[146px]">
                      <div className="sm:col-span-6 bg-slate-100 flex items-center justify-center">
                        {!failedImages['student-robotics'] ? (
                          <img
                            src={STUDENT_ROBOTICS_IMAGE}
                            alt="CAMPUS AYTI ACADEMY robototexnika o'quvchisi"
                            loading="lazy"
                            decoding="async"
                            onError={() => markImageFailed('student-robotics')}
                            className="h-full w-full object-cover object-center"
                          />
                        ) : (
                          <Bot className="h-12 w-12 text-[#1677FF]" />
                        )}
                      </div>
                      <div className="sm:col-span-6 bg-gradient-to-br from-[#1677FF] to-[#0B4FBF] p-3 text-white flex flex-col justify-center">
                        <p className="font-display text-sm sm:text-base font-extrabold leading-tight">
                          Kelajak muhandislari shu yerda ulg‘ayadi!
                        </p>
                        <p className="mt-2 inline-flex items-start gap-1 text-[10px] leading-snug text-blue-100">
                          <Star className="mt-0.5 h-3 w-3 shrink-0 fill-[#FACC15] text-[#FACC15]" />
                          <span>
                            Campus — bolalar uchun zamonaviy robototexnika va dasturlash markazi
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B5ED7] px-3 py-2 text-[11px] font-semibold text-white">
                      <span>“CAMPUS” akademiyasi</span>
                      <a
                        href={`tel:${phone1.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1 font-mono hover:text-[#FACC15]"
                      >
                        <Phone className="h-3 w-3 text-[#FACC15]" />
                        {phone1}
                      </a>
                      <a
                        href={telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#FACC15]"
                      >
                        <Send className="h-3 w-3 text-[#00E5FF]" />
                        @campus_AYTI_academy
                      </a>
                    </div>
                  </div>

                  {/* Center: Checklist + CTA */}
                  <div className="lg:col-span-4 flex flex-col justify-center px-1">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold leading-tight text-white">
                      Kelajak muhandislari shu{' '}
                      <span className="text-[#00E5FF]">yerda ulg‘ayadi!</span>
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      Zamonaviy texnologiyalar, robototexnika va dasturlash orqali kelajak sari birgalikda!
                    </p>

                    <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-100">
                      {[
                        'Robototexnika',
                        'Grafik dizayn',
                        'Dasturlash',
                        'Intensive ingliz tili',
                        'Sun’iy intellekt',
                      ].map((item) => (
                        <li key={item} className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => scrollToSection('kurslar')}
                        className="inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/60 bg-[#071B3E] px-5 py-1.5 text-xs font-semibold text-white shadow-[0_0_16px_rgba(0,229,255,0.3)] hover:bg-[#1677FF] transition-colors"
                      >
                        Batafsil ma’lumot
                        <ArrowRight className="h-3.5 w-3.5 text-[#00E5FF]" />
                      </button>
                    </div>
                  </div>

                  {/* Right: Contact & Telegram Box */}
                  <div className="lg:col-span-3 rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 p-3.5 flex flex-col justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Headphones className="h-4 w-4 text-[#00E5FF]" />
                      <span>Biz bilan bog‘laning</span>
                    </div>

                    <div className="space-y-2">
                      {[phone1, phone2].map((num) => (
                        <div
                          key={num}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#1677FF]/30 bg-[#071329]/80 px-2.5 py-1.5"
                        >
                          <a
                            href={`tel:${num.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-2 font-mono text-xs font-bold text-white hover:text-[#00E5FF]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#00E5FF]" />
                            {num}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(num)}
                            aria-label={`${num} raqamini nusxalash`}
                            className="rounded p-1 text-slate-300 hover:bg-[#040B1A] hover:text-[#00E5FF]"
                          >
                            {copiedPhone === num ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>

                    <a
                      href={telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1677FF] to-[#00C8FF] px-3 py-2 text-xs font-semibold text-white cyber-btn-glow hover:brightness-110 transition-all"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Telegram orqali bog‘lanish
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Courses Section — "Bizning ta'lim yo'nalishlarimiz" */}
          <section
            id="kurslar"
            className="border-b border-[#1677FF]/25 bg-[#040B1A] text-white"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-16">
              {/* Centered Cyber Line Header */}
              <div className="flex items-center justify-center gap-4">
                <span className="hidden sm:block h-px w-16 md:w-28 bg-gradient-to-r from-transparent via-[#7C3AED]/80 to-[#00E5FF]" />
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-center">
                  Bizning ta'lim yo'nalishlarimiz
                </h2>
                <span className="hidden sm:block h-px w-16 md:w-28 bg-gradient-to-l from-transparent via-[#7C3AED]/80 to-[#00E5FF]" />
              </div>

              {/* Search, Category & Level Filter Bar */}
              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="search"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                      placeholder="Kurs, yo'nalish yoki ustoz qidirish..."
                      className="w-full rounded-lg border border-slate-700/80 bg-[#071329] pl-9 pr-3 py-1.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAiInitialCode(undefined);
                        setAiOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#00E5FF]/40 bg-[#071329] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
                    >
                      <Bot className="h-3.5 w-3.5 text-[#00E5FF]" />
                      AI Ustoz bilan suhbat
                    </button>
                    <PWAInstallButton />
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1677FF]/35 bg-[#071329] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#00E5FF] transition-colors"
                    >
                      {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-[#00E5FF]" /> : <Moon className="h-3.5 w-3.5" />}
                      {theme === 'dark' ? 'Yorug‘ rejim' : 'Tungi rejim'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1 rounded-lg bg-[#071329] p-1 border border-[#1677FF]/30">
                    {courseCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCourseCategoryFilter(cat)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          courseCategoryFilter === cat
                            ? 'bg-[#00E5FF] text-[#050B18]'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1 rounded-lg bg-[#071329] p-1 border border-[#1677FF]/30">
                    {['Barchasi', "Boshlang'ich", "O'rta", 'Professional'].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCourseFilter(lvl)}
                        className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          courseFilter === lvl
                            ? 'bg-[#1677FF] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {loadingPublic ? (
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="h-80 animate-pulse rounded-2xl border border-[#1677FF]/25 bg-[#071329]"
                    />
                  ))}
                </div>
              ) : bootstrapError && (!bootstrap || bootstrap.courses.length === 0) ? (
                <div className="mt-8 rounded-2xl border border-red-500/35 bg-red-950/30 p-8 text-center">
                  <p className="text-sm font-semibold text-red-100">
                    Kurslar ro‘yxatini yuklab bo‘lmadi
                  </p>
                  <p className="mt-1 text-xs text-red-200/80">{bootstrapError}</p>
                  <button
                    type="button"
                    onClick={loadBootstrap}
                    className="mt-4 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                  >
                    Qayta urinish
                  </button>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-[#1677FF]/30 bg-[#071329]/80 p-8 text-center">
                  <p className="text-sm font-semibold text-white">
                    Qidiruv yoki filtr bo‘yicha mos kurslar topilmadi
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Boshqa kalit so‘z kiriting yoki barcha kurslarni ko‘rish uchun filtrlarni tozalang.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCourseSearch('');
                      setCourseCategoryFilter('Barchasi');
                      setCourseFilter('Barchasi');
                    }}
                    className="mt-4 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                  >
                    Filtrlarni tozalash
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {filteredCourses.map((course) => {
                    const mentor = bootstrap?.teachers.find((t) => t.id === course.teacherId);
                    const safeCourseImg = sanitizeUrl(course.imageUrl, '');
                    const hasCustomUpload = Boolean(
                      safeCourseImg &&
                        (safeCourseImg.startsWith('/uploads/') || safeCourseImg.startsWith('http')),
                    );
                    return (
                      <article
                        key={course.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-[#00E5FF]/35 bg-[#071329]/95 transition-all duration-200 hover:-translate-y-1 hover:border-[#00E5FF] cyber-glow-border"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#040B1A]">
                          {hasCustomUpload && !failedImages[`crs-${course.id}`] ? (
                            <img
                              src={safeCourseImg}
                              alt={course.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() => markImageFailed(`crs-${course.id}`)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <CyberCourseArtwork course={course} />
                          )}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040B1A]/70 via-transparent to-transparent" />
                          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#00E5FF]/40 bg-[#040B1A]/85 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                              {getCourseIcon(course, 'h-3 w-3 text-[#00E5FF]')}
                              {course.category}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-[#00E5FF]">
                              {course.duration}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                              <span>{course.level}</span>
                              {course.priceLabel && (
                                <span className="font-mono font-semibold text-[#00E5FF]">
                                  {course.priceLabel}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1.5 font-display text-base font-bold text-white leading-snug">
                              {course.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 line-clamp-3">
                              {course.description}
                            </p>

                            {course.curriculum.length > 0 && (
                              <ul className="mt-3 space-y-1 border-t border-[#1677FF]/20 pt-2.5 text-[11px] text-slate-300">
                                {course.curriculum.slice(0, 3).map((item, idx) => (
                                  <li key={idx} className="flex items-start gap-1.5">
                                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#00E5FF]" />
                                    <span className="line-clamp-1">{item}</span>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {mentor && (
                              <p className="mt-2.5 text-[11px] text-slate-400">
                                Mentor: <span className="text-slate-200">{mentor.fullName}</span>
                              </p>
                            )}
                          </div>

                          <div className="mt-4 flex flex-col gap-2 border-t border-[#1677FF]/20 pt-3">
                            <button
                              type="button"
                              onClick={() => openAdmission(course.id)}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#1677FF] to-[#00C2FF] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
                            >
                              Kursga yozilish
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedCourse(course)}
                              className="text-center text-[11px] font-semibold text-[#00E5FF] hover:underline"
                            >
                              Batafsil dastur
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Metrics strip */}
              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[#1677FF]/25 pt-6 sm:grid-cols-4">
                <div>
                  <p className="text-xs font-medium text-slate-400">IT yo‘nalishlar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#00E5FF] tabular-nums">
                    {bootstrap?.stats.coursesCount ?? 5}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Tajribali mentorlar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                    {bootstrap?.stats.teachersCount ?? DEFAULT_TEACHERS.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Faol guruhlar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                    {bootstrap?.stats.groupsCount ?? 2}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Tahsil olayotgan talabalar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                    {bootstrap?.stats.studentsCount ?? 2}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Akademiya Haqida */}
          <section
            id="akademiya-haqida"
            className="border-b border-slate-200 dark:border-[#1677FF]/20 bg-slate-100/60 dark:bg-[#071329]"
          >
            <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
              <div className="grid gap-10 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7">
                  <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                    Akademiya haqida
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    CAMPUS AYTI ACADEMY — xalqaro standartdagi IT ta’lim ekotizimi
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                    {settings?.aboutText}
                  </p>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                    Joylashuv manzili: <strong className="text-slate-900 dark:text-white">{locationDisplay}</strong>
                  </p>
                </div>

                <div className="lg:col-span-5 grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      title: 'Amaliy loyihalar',
                      desc: 'Har bir modul real texnologik topshiriq va portfolioga ega.',
                    },
                    {
                      title: 'Shaxsiy kabinetlar',
                      desc: 'Talaba, o‘qituvchi va administrator uchun yagona boshqaruv tizimi.',
                    },
                    {
                      title: 'CAMPUS AI Ustoz',
                      desc: 'O‘zbek tilida 24/7 dasturlash va IT bo‘yicha aqlli maslahatchi.',
                    },
                    {
                      title: 'Mobil PWA',
                      desc: 'Android telefonlar uchun o‘rnatiladigan zamonaviy ta’lim ilovasi.',
                    },
                  ].map((card) => (
                    <div
                      key={card.title}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#050B18]/80 p-5 backdrop-blur-sm"
                    >
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-[#00E5FF]">
                        {card.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {card.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </RevealSection>
          </section>

          {/* Qabul ochiq banner */}
          <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-4">

            {/* Prominent Call-to-Action Banner */}
            <div className="rounded-2xl border border-[#1677FF]/40 dark:border-[#00E5FF]/45 bg-gradient-to-r from-[#071329] via-[#0B224B] to-[#1A1340] p-8 sm:p-10 text-white cyber-glow-border">
              <div className="flex flex-wrap items-center justify-between gap-6">
                <div>
                  <p className="text-xs font-semibold text-[#00E5FF]">
                    CAMPUS AYTI ACADEMY · Qabul ochiq
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold">
                    Kelajagingizni CAMPUS bilan boshlang!
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-slate-300">
                    Bepul maslahat oling, o‘zingizga mos IT yo‘nalishni tanlang va amaliy darslarga qo‘shiling.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openAdmission()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-5 py-3 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors whitespace-nowrap"
                  >
                    Kurslarga yozilish
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={openContactPage}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#00E5FF]/50 bg-[#050B18]/70 px-5 py-3 text-sm font-semibold text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap"
                  >
                    <Phone className="h-4 w-4 text-[#00E5FF]" />
                    Biz bilan bog‘lanish
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Nega CAMPUS AYTI ACADEMY? */}
          <section
            id="nega-campus"
            className="border-t border-slate-200 dark:border-[#1677FF]/20 bg-white dark:bg-[#050B18]"
          >
            <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  Nega CAMPUS AYTI ACADEMY?
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Zamonaviy IT ta’limining 4 ta ustuni
                </h2>
              </div>

              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    icon: <Code2 className="h-6 w-6 text-[#00E5FF]" />,
                    title: 'Live Coding Lab & Portfolio',
                    desc: 'Talabalar brauzer ichida HTML/CSS/JS kod yozib, jonli loyihalarni portfolioga saqlaydi.',
                  },
                  {
                    icon: <Sparkles className="h-6 w-6 text-[#00E5FF]" />,
                    title: 'O‘zbekcha AI Ustoz 24/7',
                    desc: 'Kod xatolarini tekshirish, bosqichma-bosqich tushuntirish va amaliy mashqlar generatori.',
                  },
                  {
                    icon: <Users className="h-6 w-6 text-[#00E5FF]" />,
                    title: 'Amaliyotchi Mentorlar',
                    desc: 'Har bir guruh kichik tarkibda olib boriladi, uy vazifalari va ballar real vaqtda baholanadi.',
                  },
                  {
                    icon: <Rocket className="h-6 w-6 text-[#00E5FF]" />,
                    title: 'XP Reyting va Sertifikat',
                    desc: 'Gamifikatsiya tizimi, yutuq nishonlari va ID orqali tekshiriladigan rasmiy PDF sertifikatlar.',
                  },
                ].map((pillar) => (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#071329]/90 p-6 cyber-glow-border"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#050B18] border border-[#00E5FF]/30">
                      {pillar.icon}
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {pillar.desc}
                    </p>
                  </div>
                ))}
              </div>
            </RevealSection>
          </section>

          {/* Rahbariyatimiz Section */}
          <LeadershipSection
            members={
              bootstrap?.leadership && bootstrap.leadership.length > 0
                ? bootstrap.leadership
                : DEFAULT_LEADERSHIP
            }
          />

          {/* Teachers Section */}
          <section
            id="oqituvchilar"
            className="border-y border-slate-200 dark:border-[#1677FF]/20 bg-slate-100/60 dark:bg-[#071329]"
          >
            <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
              <div>
                <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  Mentorlar jamoasi
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  O‘qituvchilarimiz
                </h2>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(bootstrap?.teachers && bootstrap.teachers.length > 0
                  ? bootstrap.teachers
                  : DEFAULT_TEACHERS
                ).map((t) => (
                  <article
                    key={t.id}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-[#1677FF]/35 bg-white/90 dark:bg-[#050B18]/80 p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#00E5FF]/70 hover:shadow-[0_0_32px_-8px_rgba(0,229,255,0.38),0_0_24px_-12px_rgba(124,58,237,0.35)]"
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-[#1677FF]/45 bg-[#071329] font-display text-sm font-bold text-[#00E5FF] shadow-[0_0_16px_rgba(22,119,255,0.22)] transition-transform duration-300 group-hover:scale-105">
                          {sanitizeUrl(t.avatarUrl) && !failedImages[`tch-${t.id}`] ? (
                            <img
                              src={sanitizeUrl(t.avatarUrl)}
                              alt={t.fullName}
                              loading="lazy"
                              decoding="async"
                              onError={() => markImageFailed(`tch-${t.id}`)}
                              className="h-full w-full rounded-xl object-cover object-top"
                            />
                          ) : (
                            <GraduationCap className="h-6 w-6" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                            {t.fullName}
                          </h3>
                          <p className="mt-1 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] leading-snug">
                            {t.specialization}
                          </p>
                        </div>
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {t.bio}
                      </p>

                      {Array.isArray(t.technologies) && t.technologies.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {t.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md border border-[#1677FF]/30 bg-[#1677FF]/10 px-2 py-0.5 text-[11px] font-medium text-[#1677FF] dark:border-[#00E5FF]/25 dark:bg-[#071329]/85 dark:text-[#00E5FF]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-200/80 dark:border-[#1677FF]/20 pt-4 font-mono text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Amaliy tajriba: {t.experienceYears} yil.
                      </span>
                      <span className="rounded-md border border-[#1677FF]/35 bg-[#1677FF]/10 px-2 py-0.5 font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                        {t.experienceYears} yil
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </RevealSection>
          </section>

          {/* News & Announcements Section */}
          <section
            id="yangiliklar"
            className="mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-20"
          >
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  Akademiya hayoti
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Yangiliklar va E’lonlar
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <input
                  type="search"
                  value={newsSearch}
                  onChange={(e) => setNewsSearch(e.target.value)}
                  placeholder="Yangiliklarni qidirish..."
                  className="w-full sm:w-auto min-w-0 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#071329] px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 dark:bg-[#071329] p-1 border border-transparent dark:border-[#1677FF]/25">
                  {newsCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewsCategoryFilter(cat)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        newsCategoryFilter === cat
                          ? 'bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loadingPublic ? (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-72 animate-pulse rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-100 dark:bg-[#071329]"
                  />
                ))}
              </div>
            ) : bootstrapError && (!bootstrap || bootstrap.news.length === 0) ? (
              <div className="mt-8 rounded-xl border border-red-500/35 bg-red-950/20 p-6 text-center">
                <p className="text-sm font-semibold text-red-700 dark:text-red-200">
                  Yangiliklarni yuklab bo‘lmadi
                </p>
                <button
                  type="button"
                  onClick={loadBootstrap}
                  className="mt-3 rounded-lg bg-[#1677FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                >
                  Qayta urinish
                </button>
              </div>
            ) : filteredNews.length === 0 ? (
              <p className="mt-8 text-sm text-slate-500">So‘rov bo‘yicha yangiliklar topilmadi.</p>
            ) : (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredNews.map((article) => (
                  <article
                    key={article.id}
                    onClick={() => setSelectedNews(article)}
                    className="cursor-pointer overflow-hidden rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#00E5FF]/60"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#050B18]">
                      {sanitizeUrl(article.coverImage) && !failedImages[`news-${article.id}`] ? (
                        <img
                          src={sanitizeUrl(article.coverImage)}
                          alt={article.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => markImageFailed(`news-${article.id}`)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#071329] to-[#1677FF]/40">
                          <Newspaper className="h-10 w-10 text-[#00E5FF]" />
                        </div>
                      )}
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="text-[#1677FF] dark:text-[#00E5FF] font-medium">
                          {article.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{article.publishedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.author}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                        {article.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                        {article.summary}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Kampusimiz haqida Video Section (Galereyadagi video mavjud bo‘lganda chiqadi) */}
          <CampusVideoSection videos={galleryVideos} />

          {/* Galereya Section */}
          <section
            id="galereya"
            className="border-t border-slate-200 dark:border-[#1677FF]/20 bg-slate-100/60 dark:bg-[#071329]"
          >
            <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
              <div>
                <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  Akademiya muhiti
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Galereya
                </h2>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {galleryItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxMedia(item)}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-[#050B18] text-left aspect-[4/3]"
                  >
                    {item.kind === 'video' ? (
                      <>
                        <video
                          src={sanitizeUrl(item.url)}
                          preload="metadata"
                          muted
                          playsInline
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#00E5FF]/60 bg-[#050B18]/80 text-[#00E5FF] shadow-[0_0_18px_rgba(0,229,255,0.4)] backdrop-blur-sm">
                          <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                        </span>
                      </>
                    ) : !failedImages[`gal-${item.id}`] ? (
                      <img
                        src={sanitizeUrl(item.url)}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed(`gal-${item.id}`)}
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#071329] to-[#1677FF]/30">
                        <ImageIcon className="h-10 w-10 text-[#00E5FF]" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/85 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-4 right-4 text-xs font-medium text-white">
                      {item.title}
                    </span>
                  </button>
                ))}
              </div>
            </RevealSection>
          </section>

          {/* Talabalar Loyihalari Ko'rgazmasi */}
          <section id="loyihalar" className="mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  Talabalar portfeli va amaliy ishlar
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Talabalar loyihalari ko‘rgazmasi
                </h2>
              </div>

              <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 dark:bg-[#071329] p-1 border border-transparent dark:border-[#1677FF]/25">
                {['Barchasi', 'HTML', 'CSS', 'JavaScript', 'AI', 'Robotics', 'Graphic Design'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProjectFilter(cat)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        projectFilter === cat
                          ? 'bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>
            </div>

            {loadingPublic ? (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-64 animate-pulse rounded-2xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-100 dark:bg-[#071329]"
                  />
                ))}
              </div>
            ) : bootstrapError && (!bootstrap || (bootstrap.projects || []).length === 0) ? (
              <div className="mt-8 rounded-xl border border-red-500/35 bg-red-950/20 p-6 text-center">
                <p className="text-sm font-semibold text-red-700 dark:text-red-200">
                  Loyihalarni yuklab bo‘lmadi
                </p>
                <button
                  type="button"
                  onClick={loadBootstrap}
                  className="mt-3 rounded-lg bg-[#1677FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                >
                  Qayta urinish
                </button>
              </div>
            ) : filteredProjects.length === 0 ? (
              <p className="mt-8 text-sm text-slate-500">
                Ushbu yo‘nalish bo‘yicha ommaviy loyihalar hozircha qo‘shilmagan.
              </p>
            ) : (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredProjects.map((project) => (
                  <article
                    key={project.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/35 bg-white dark:bg-[#071329]/95 cyber-glow-border"
                  >
                    <div>
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#050B18]">
                        {sanitizeUrl(project.imageUrl) && !failedImages[`proj-${project.id}`] ? (
                          <img
                            src={sanitizeUrl(project.imageUrl)}
                            alt={project.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => markImageFailed(`proj-${project.id}`)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#050B18] via-[#071329] to-[#1677FF]/35 p-5">
                            <FolderGit2 className="h-8 w-8 text-[#00E5FF]" />
                            <span className="font-mono text-xs text-[#00E5FF]">
                              {project.category} · Coding Lab
                            </span>
                          </div>
                        )}
                        <span className="absolute top-3 right-3 rounded-md border border-[#00E5FF]/40 bg-[#050B18]/85 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#00E5FF]">
                          {project.category}
                        </span>
                      </div>

                      <div className="p-5">
                        <p className="text-xs text-[#1677FF] dark:text-[#00E5FF] font-medium">
                          {project.studentName || 'CAMPUS Talabasi'}
                          {project.courseTitle ? ` · ${project.courseTitle}` : ''}
                        </p>
                        <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                          {project.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                          {project.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 dark:border-[#1677FF]/20 px-5 py-3.5">
                      {project.htmlCode ? (
                        <button
                          type="button"
                          onClick={() => setPreviewProject(project)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1677FF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Jonli ko‘rish
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-400">
                          Portfolio loyiha
                        </span>
                      )}

                      {sanitizeUrl(project.demoUrl) && (
                        <a
                          href={sanitizeUrl(project.demoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                        >
                          Havola <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Interactive Location Map & Contact Section */}
          <section id="aloqa" className="mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-12 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                    Aloqa va Joylashuv
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Biz bilan bog‘laning
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Akademiyamizga tashrif buyuring, qo‘ng‘iroq qiling yoki rasmiy Telegram kanalimiz orqali batafsil ma’lumot oling.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-[#00E5FF]/30 bg-white dark:bg-[#071329]/90 p-5 cyber-glow-border space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Telefon raqamlarimiz
                    </p>
                    {[phone1, phone2].map((num) => (
                      <div
                        key={num}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] px-3 py-2"
                      >
                        <a
                          href={`tel:${num.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-slate-900 dark:text-[#00E5FF] hover:underline"
                        >
                          <Phone className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                          {num}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(num)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-[#1677FF]/40 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
                        >
                          {copiedPhone === num ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              Nusxalandi
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Nusxalash
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg border border-[#1677FF]/30 bg-[#050B18] p-3.5 text-white">
                    <p className="text-xs text-slate-300">
                      Telegram kanalimizda ko‘p ma’lumotlar olishingiz mumkin
                    </p>
                    <a
                      href={telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Telegram kanalga o‘tish
                    </a>
                  </div>

                  <dl className="space-y-3 border-t border-slate-200 dark:border-[#1677FF]/20 pt-3 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1677FF] dark:text-[#00E5FF]" />
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">
                          Rasmiy joylashuv
                        </dt>
                        <dd className="mt-0.5 text-slate-600 dark:text-slate-300">
                          {locationDisplay}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#1677FF] dark:text-[#00E5FF]" />
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">Email</dt>
                        <dd className="mt-0.5 text-slate-600 dark:text-slate-300">
                          {settings?.email || 'info@campus.uz'}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#1677FF] dark:text-[#00E5FF]" />
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">Ish vaqti</dt>
                        <dd className="mt-0.5 text-slate-600 dark:text-slate-300">
                          {settings?.workingHours || 'Dushanba – Shanba · 08:00 – 19:00'}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <Suspense
                  fallback={
                    <div className="h-[380px] animate-pulse rounded-2xl border border-[#1677FF]/25 bg-slate-100 dark:bg-[#071329]" />
                  }
                >
                  <LeafletMap
                    lat={settings?.lat ?? null}
                    lng={settings?.lng ?? null}
                    address={locationDisplay}
                    locationVerified={Boolean(settings?.locationVerified)}
                    heightClass="h-[380px]"
                  />
                </Suspense>
                <ContactFormCard />
              </div>
            </div>
          </section>

          {/* Official Certificate Verification Section */}
          <section
            id="sertifikat"
            className="border-t border-slate-200 dark:border-[#1677FF]/20 bg-slate-100/70 dark:bg-[#071329]/60"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
              <div className="grid gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-5 space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                    <Award className="h-4 w-4" />
                    Rasmiy raqamli reyestr
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    Sertifikat haqiqiyligini tekshiring
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    CAMPUS AYTI ACADEMY bitiruvchilariga berilgan har bir sertifikat noyob ID raqamiga ega. Ish beruvchilar va tinglovchilar sertifikatni shu yerda tekshirishlari mumkin.
                  </p>
                </div>
                <div className="lg:col-span-7">
                  <CertificateVerifier />
                </div>
              </div>
            </div>
          </section>

          {/* Android & iPhone Mobile PWA Showcase */}
          <section className="border-t border-[#1677FF]/30 bg-[#071329] text-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <p className="text-xs font-semibold text-[#00E5FF]">
                    Android &amp; iPhone Mobil Ilova (PWA)
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
                    CAMPUS AYTI ACADEMY ilovasini telefoningizga o‘rnating
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                    Google Play yoki App Store’siz to‘g‘ridan-to‘g‘ri Android Chrome va iPhone Safari orqali o‘rnating. Alohida to‘liq ekran (standalone), rasmiy CAMPUS AYTI ACADEMY ikonkasi, Splash Screen va oflayn rejim bilan ishlaydi.
                  </p>
                  {pushStatus && <p className="mt-3 text-xs text-[#00E5FF]">{pushStatus}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
                  <PWAInstallButton variant="primary" />
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1677FF]/50 bg-[#050B18] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Bell className="h-4 w-4 text-[#00E5FF]" />
                    Bildirishnomani yoqish
                  </button>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-[#1677FF]/25 bg-white dark:bg-[#050B18]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 text-xs text-slate-500 dark:text-slate-400 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <img
                src={
                  safeLogoUrl && safeLogoUrl !== '/icon.svg'
                    ? safeLogoUrl
                    : '/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg'
                }
                alt="CAMPUS AYTI ACADEMY"
                className="h-10 w-10 rounded-xl bg-white p-0.5 object-contain border border-[#00E5FF]/40 shrink-0"
              />
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-[#071329] dark:text-white">
                  CAMPUS AYTI ACADEMY
                </p>
                <p>IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href={`tel:${phone1.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-800 dark:text-[#00E5FF] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                {phone1}
              </a>
              <a
                href={`tel:${phone2.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-800 dark:text-[#00E5FF] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                {phone2}
              </a>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                <Send className="h-3.5 w-3.5" />
                Telegram kanal
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-[#1677FF]/20 pt-5">
            <p>Telegram kanalimizda ko‘p ma’lumotlar olishingiz mumkin.</p>
            <div className="flex flex-wrap items-center gap-5">
              <button type="button" onClick={() => scrollToSection('kurslar')} className="hover:underline">
                Kurslar
              </button>
              <button type="button" onClick={() => scrollToSection('rahbariyat')} className="hover:underline">
                Rahbariyat
              </button>
              <button type="button" onClick={() => scrollToSection('oqituvchilar')} className="hover:underline">
                O‘qituvchilar
              </button>
              <button type="button" onClick={() => scrollToSection('yangiliklar')} className="hover:underline">
                Yangiliklar
              </button>
              <button type="button" onClick={() => scrollToSection('loyihalar')} className="hover:underline">
                Loyihalar
              </button>
              <button type="button" onClick={() => scrollToSection('sertifikat')} className="hover:underline">
                Sertifikat
              </button>
              <button type="button" onClick={() => scrollToSection('galereya')} className="hover:underline">
                Galereya
              </button>
              <button type="button" onClick={openContactPage} className="hover:underline">
                Aloqa
              </button>
              <button type="button" onClick={() => openAdmission()} className="hover:underline">
                Ro‘yxatdan o‘tish
              </button>
              <button
                type="button"
                onClick={() => openPortalLogin('admin')}
                className="font-medium text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                Admin kirish
              </button>
              <button
                type="button"
                onClick={() => openPortalLogin('teacher')}
                className="font-medium text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                O‘qituvchi kirish
              </button>
              <button
                type="button"
                onClick={() => openPortalLogin('student')}
                className="font-medium text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                Talaba kirish
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Lightbox for Gallery */}
      {lightboxMedia && (
        <div
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#00E5FF]/40 bg-[#050B18] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              aria-label="Yopish"
              className="absolute right-3 top-3 z-10 rounded-lg bg-[#071329]/90 p-2 text-white hover:text-[#00E5FF]"
            >
              <X className="h-5 w-5" />
            </button>
            {lightboxMedia.kind === 'video' ? (
              <video
                src={sanitizeUrl(lightboxMedia.url)}
                controls
                autoPlay
                playsInline
                className="max-h-[75vh] w-full bg-black"
              />
            ) : (
              <img
                src={sanitizeUrl(lightboxMedia.url)}
                alt={lightboxMedia.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-full object-contain bg-[#050B18]"
              />
            )}
            <div className="border-t border-[#1677FF]/25 px-5 py-3 text-sm font-medium text-white">
              {lightboxMedia.title}
            </div>
          </div>
        </div>
      )}

      {/* Sandboxed Live Coding Lab Project Preview Modal */}
      {previewProject && (
        <div
          onClick={() => setPreviewProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#00E5FF]/40 bg-[#071329] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#1677FF]/30 px-5 py-3.5 text-white">
              <div>
                <p className="text-xs font-semibold text-[#00E5FF]">
                  {previewProject.studentName || 'Talaba loyihasi'} · {previewProject.category}
                </p>
                <h3 className="font-display text-base font-bold">{previewProject.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewProject(null)}
                aria-label="Yopish"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-[#050B18] hover:text-[#00E5FF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <iframe
              title={previewProject.title}
              sandbox="allow-scripts"
              className="flex-1 w-full bg-white"
              srcDoc={`<!doctype html><html lang="uz"><head><meta charset="utf-8" /><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src https: data:;" /><style>${(previewProject.cssCode || '').replace(/<\/style/gi, '<\\/style')}</style></head><body>${(previewProject.htmlCode || '').replace(/<script\b[\s\S]*?<\/script>/gi, '')}<script>${(previewProject.jsCode || '').replace(/<\/script/gi, '<\\/script')}<\/script></body></html>`}
            />
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      <Suspense fallback={null}>
        {authModalOpen && (
          <AuthModal
            open={authModalOpen}
            courses={bootstrap?.courses || []}
            groups={bootstrap?.groups || []}
            onClose={() => setAuthModalOpen(false)}
            onAuthenticated={(loggedInUser) => {
              setUser(loggedInUser);
              enterDashboard(loggedInUser.role);
            }}
            onOpenPortal={(portal) => openPortalLogin(portal)}
          />
        )}

        {admissionOpen && (
          <AdmissionModal
            open={admissionOpen}
            courses={bootstrap?.courses || []}
            groups={bootstrap?.groups || []}
            initialCourseId={admissionCourseId}
            onClose={() => setAdmissionOpen(false)}
          />
        )}

        {selectedCourse && (
          <CourseDetailModal
            course={selectedCourse}
            teacher={
              selectedCourse
                ? bootstrap?.teachers.find((t) => t.id === selectedCourse.teacherId) || null
                : null
            }
            onClose={() => setSelectedCourse(null)}
            onEnroll={(courseId) => openAdmission(courseId)}
          />
        )}

        {selectedNews && (
          <NewsDetailModal article={selectedNews} onClose={() => setSelectedNews(null)} />
        )}

        {aiOpen && (
          <AIAssistantDrawer
            open={aiOpen}
            initialCode={aiInitialCode}
            onClose={() => setAiOpen(false)}
          />
        )}
      </Suspense>

      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}
