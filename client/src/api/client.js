export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? (isFormData ? 60000 : 15000);
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(
        'The server took too long to respond. Please check that the backend is running and connected to MongoDB Atlas.',
        { cause: err }
      );
    }
    throw new Error(
      'Unable to connect to the SkillSphere server. Please make sure the backend is running.',
      { cause: err }
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let data;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : {};
  }

  if (response.status === 401 && !endpoint.startsWith('/api/auth/')) {
    if (onUnauthorizedHandler) {
      onUnauthorizedHandler(data?.message || 'Your session has expired. Please login again.');
    }
  }

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data;
}

export async function downloadResourceFile(resourceId, fallbackName = 'resource') {
  const token = localStorage.getItem('token');

  let response;
  try {
    response = await fetch(`${API_URL}/api/resources/download/${resourceId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error('Unable to connect to the server to download this file.');
  }

  if (response.status === 401 && onUnauthorizedHandler) {
    onUnauthorizedHandler('Your session has expired. Please login again.');
    throw new Error('Session expired. Please login again.');
  }

  if (!response.ok) {
    let message = 'Failed to download resource';
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  let fileName = fallbackName;
  const disposition = response.headers.get('content-disposition');
  if (disposition) {
    const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
    if (utfMatch?.[1]) fileName = decodeURIComponent(utfMatch[1]);
    else if (asciiMatch?.[1]) fileName = asciiMatch[1];
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function getCourseId(course) {
  return String(course?.mongo_id || course?.id || course?._id || '');
}

export function getUserId(user) {
  return String(user?.mongo_id || user?.id || user?._id || '');
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getFileExtension(fileName = '') {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts.pop().toUpperCase() : 'FILE';
}
