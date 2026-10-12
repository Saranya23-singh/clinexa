/**
 * CLINEXA API Client
 * Centralized service connecting the React frontend to the FastAPI backend endpoints.
 * Includes timeout protection, robust network error handling, and demo auth support.
 */

function resolveBaseUrl() {
  const envBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  
  // Guard against stale/unreachable IP configurations (e.g. previous network sessions)
  if (!envBase || envBase === '/api/v1' || envBase.includes('192.168.0.236')) {
    return '/api/v1';
  }
  
  if (envBase.endsWith('/api/v1')) {
    return envBase;
  }
  if (envBase.endsWith('/api')) {
    return `${envBase}/v1`;
  }
  return `${envBase}/api/v1`;
}

export const API_BASE_URL = resolveBaseUrl();

// In-memory or storage auth token helper
let authToken = null;
try {
  authToken = localStorage.getItem('clinexa_auth_token');
} catch (e) {
  // localStorage disabled or SSR
}

export function setAuthToken(token) {
  authToken = token;
  try {
    if (token) {
      localStorage.setItem('clinexa_auth_token', token);
    } else {
      localStorage.removeItem('clinexa_auth_token');
    }
  } catch (e) {}
}

export function getAuthToken() {
  return authToken;
}

function getHeaders(customHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
}

/**
 * Robust fetch wrapper with automatic AbortController timeout protection.
 * Default timeout is 15 seconds as specified.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const mergedSignal = options.signal || controller.signal;

  try {
    const response = await fetch(url, {
      ...options,
      signal: mergedSignal,
    });
    return response;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeoutMs / 1000}s. Please verify the Clinexa backend is running and reachable.`);
    }
    if (err instanceof TypeError && (err.message.includes('fetch') || err.message.includes('NetworkError'))) {
      throw new Error('Network error: Unable to connect to Clinexa backend server. Please verify backend service on port 8000.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function handleResponse(response) {
  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        if (typeof errorData.detail === 'string') {
          errorMessage = errorData.detail;
        } else if (Array.isArray(errorData.detail)) {
          errorMessage = errorData.detail.map(d => d.msg || JSON.stringify(d)).join('; ');
        } else {
          errorMessage = JSON.stringify(errorData.detail);
        }
      }
    } catch (e) {
      // Non-JSON response (e.g. HTML 404/502 page)
    }
    throw new Error(errorMessage);
  }

  // Handle empty bodies (e.g. 204 No Content)
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await response.json();
  }
  return await response.text();
}

function formatDemographics(demographics) {
  if (!demographics) return null;
  const ageVal = demographics.age ?? demographics.age_years;
  const onsetVal = demographics.onset_age ?? demographics.onset_age_years;
  const durVal = demographics.duration_months;
  const famVal = demographics.family_history ?? demographics.family_history_notes;

  const formatted = {
    age: (ageVal !== undefined && ageVal !== null && ageVal !== "" && !isNaN(parseInt(ageVal, 10))) ? parseInt(ageVal, 10) : null,
    sex: (demographics.sex && demographics.sex !== "") ? demographics.sex : null,
    onset_age: (onsetVal !== undefined && onsetVal !== null && onsetVal !== "" && !isNaN(parseInt(onsetVal, 10))) ? parseInt(onsetVal, 10) : null,
    duration_months: (durVal !== undefined && durVal !== null && durVal !== "" && !isNaN(parseInt(durVal, 10))) ? parseInt(durVal, 10) : null,
    progression: (demographics.progression && demographics.progression !== "") ? demographics.progression : null,
    severity: (demographics.severity && demographics.severity !== "") ? demographics.severity : null,
    family_history: (famVal && famVal !== "") ? famVal : null
  };

  const hasValue = Object.values(formatted).some(val => val !== null);
  return hasValue ? formatted : null;
}

// ==========================================
// 1. Core Screening & NLP Engine APIs
// ==========================================

export async function screenPatient(text, demographics = null, questionnaires = null, clarifyingResponses = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics),
    questionnaires: questionnaires || null,
    clarifying_responses: clarifyingResponses || null,
  };

  const response = await fetchWithTimeout(`${API_BASE_URL}/screen`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  }, 25000); // Allow up to 25s for full multi-candidate screening reasoning

  return await handleResponse(response);
}

export async function fetchClarifyingQuestions(narrative, questionnaires = null, alreadyAnsweredIds = []) {
  const payload = {
    narrative: narrative || '',
    questionnaires: questionnaires || null,
    already_answered_ids: alreadyAnsweredIds || [],
  };

  const response = await fetchWithTimeout(`${API_BASE_URL}/clarifying-questions`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  }, 15000);

  return await handleResponse(response);
}

export async function analyzeNLP(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetchWithTimeout(`${API_BASE_URL}/nlp/analyze`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  }, 20000); // 20s timeout for clinical embedding & HPO normalization

  return await handleResponse(response);
}

export async function normalizePhenotypes(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetchWithTimeout(`${API_BASE_URL}/phenotypes/normalize`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  }, 15000);

  return await handleResponse(response);
}

export async function getHpoTerm(hpoId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/phenotypes/${encodeURIComponent(hpoId)}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function getDisease(diseaseId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/diseases/${encodeURIComponent(diseaseId)}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function searchDiseases(query, limit = 20) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/diseases/search?q=${encodeURIComponent(query)}&limit=${limit}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

// ==========================================
// 2. Authentication & Personal Profile APIs
// ==========================================

export async function loginUser(email, password) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  }, 15000);
  const data = await handleResponse(response);
  if (data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function loginDemoUser() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/demo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  }, 15000);
  const data = await handleResponse(response);
  if (data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function registerUser(userData) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  }, 15000);
  const data = await handleResponse(response);
  if (data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function getProfile() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/me`, {
    headers: getHeaders(),
  }, 10000);
  return await handleResponse(response);
}

export async function updateProfile(updates) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/profile`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  }, 15000);
  return await handleResponse(response);
}

export async function logoutUser() {
  try {
    await fetchWithTimeout(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: getHeaders(),
    }, 5000);
  } catch (e) {
    // Non-blocking logout network error
  }
  setAuthToken(null);
  return { success: true };
}

export async function deleteAccount() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/auth/delete-account`, {
    method: 'DELETE',
    headers: getHeaders(),
  }, 15000);
  const data = await handleResponse(response);
  setAuthToken(null);
  return data;
}

// ==========================================
// 3. Screening Sessions & Dashboard APIs
// ==========================================

export async function getDashboardSummary() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/dashboard/summary`, {
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

export async function saveScreeningSession(sessionData) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/sessions/save`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(sessionData),
  }, 15000);
  return await handleResponse(response);
}

export async function listScreeningSessions(limit = 50) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/sessions?limit=${limit}`, {
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

export async function getScreeningSession(sessionId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/sessions/${encodeURIComponent(sessionId)}`, {
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

export async function deleteScreeningSession(sessionId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

// ==========================================
// 4. Symptoms Timeline & Reminders APIs
// ==========================================

export async function getSymptomsTimeline() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/symptoms`, {
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

export async function recordSymptom(symptomData) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/symptoms`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(symptomData),
  }, 15000);
  return await handleResponse(response);
}

export async function updateSymptom(symptomId, updates) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/symptoms/${encodeURIComponent(symptomId)}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  }, 15000);
  return await handleResponse(response);
}

export async function deleteSymptom(symptomId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/symptoms/${encodeURIComponent(symptomId)}`, {
    method: 'DELETE',
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

export async function getReminders() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/reminders`, {
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

export async function createReminder(data) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/reminders`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  }, 15000);
  return await handleResponse(response);
}

export async function toggleReminder(reminderId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/reminders/${encodeURIComponent(reminderId)}/toggle`, {
    method: 'PUT',
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}

// ==========================================
// 5. Reports & PDF Download APIs
// ==========================================

export function getReportPdfDownloadUrl(sessionId) {
  const token = getAuthToken();
  return `${API_BASE_URL}/reports/pdf/${encodeURIComponent(sessionId)}?token=${encodeURIComponent(token || '')}`;
}

export async function downloadReportPdf(sessionId) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/reports/pdf/${encodeURIComponent(sessionId)}`, {
    headers: getHeaders(),
  }, 20000);
  if (!response.ok) {
    throw new Error(`Failed to download PDF report: ${response.statusText}`);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Clinexa_Report_${sessionId}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// ==========================================
// 6. AI Health Companion APIs
// ==========================================

export async function sendCompanionChat(message, sessionContextId = null) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/companion/chat`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ message, session_context_id: sessionContextId }),
  }, 20000);
  return await handleResponse(response);
}

export async function getCompanionHistory() {
  const response = await fetchWithTimeout(`${API_BASE_URL}/companion/history`, {
    headers: getHeaders(),
  }, 15000);
  return await handleResponse(response);
}
