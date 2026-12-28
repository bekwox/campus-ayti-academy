let memoryToken: string | null = null;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getSessionToken(): string | null {
  return memoryToken;
}

export function setSessionToken(token: string | null): void {
  memoryToken = token;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 15000, ...fetchOptions } = options;
  const token = getSessionToken();
  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(fetchOptions.headers as Record<string, string> | undefined),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...fetchOptions,
      headers,
      credentials: 'include',
      signal: fetchOptions.signal ?? controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const isLoginEndpoint =
        url === '/api/auth/login' ||
        url === '/api/auth/admin/login' ||
        url === '/api/auth/teacher/login' ||
        url === '/api/auth/student/login';
      if (res.status === 401 && token && !isLoginEndpoint) {
        memoryToken = null;
      }
      if (res.status >= 500) {
        console.error('API server error:', {
          url,
          status: res.status,
          contentType: res.headers.get('content-type'),
          message: data.error || null,
        });
      }
      throw new ApiError(data.error || `Server xatoligi (${res.status})`, res.status);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        "Server javobi kechikdi. Internet aloqasini tekshirib, qayta urinib ko‘ring.",
        408,
      );
    }
    throw new ApiError(
      "Server yoki ma'lumotlar bazasi bilan bog'lanib bo'lmadi. Birozdan so'ng qayta urinib ko‘ring.",
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error("Faylni o'qishda xatolik yuz berdi."));
    reader.readAsDataURL(file);
  });
}
