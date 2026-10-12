/**
 * CLINEXA API Client
 * Centralized service connecting the React frontend to the FastAPI backend endpoints.
 */
const rawBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawBase.endsWith('/api/v1') 
  ? rawBase 
  : (rawBase.endsWith('/api') ? `${rawBase}/v1` : (rawBase === '' ? '/api/v1' : `${rawBase}/api/v1`));

// In-memory or storage auth token token helper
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

async function handleResponse(response) {
  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail);
      }
    } catch (e) {
      // Could not parse JSON error
    }
    throw new Error(errorMessage);
  }
  return await response.json();
}

function formatDemographics(demographics) {
  if (!demographics) return null;
  const ageVal = demographics.age ?? demographics.age_years;
  const onsetVal = demographics.onset_age ?? demographics.onset_age_years;
  const durVal = demographics.duration_months;
  const famVal = demographics.family_history ?? demographics.family_history_notes;

  const formatted = {
    age: (ageVal !== undefined && ageVal !== null && ageVal !== "" && !isNaN(parseInt(ageVal))) ? parseInt(ageVal) : null,
    sex: (demographics.sex && demographics.sex !== "") ? demographics.sex : null,
    onset_age: (onsetVal !== undefined && onsetVal !== null && onsetVal !== "" && !isNaN(parseInt(onsetVal))) ? parseInt(onsetVal) : null,
    duration_months: (durVal !== undefined && durVal !== null && durVal !== "" && !isNaN(parseInt(durVal))) ? parseInt(durVal) : null,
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

export async function screenPatient(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetch(`${API_BASE_URL}/screen`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  return await handleResponse(response);
}

export async function analyzeNLP(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetch(`${API_BASE_URL}/nlp/analyze`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  return await handleResponse(response);
}

export async function normalizePhenotypes(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetch(`${API_BASE_URL}/phenotypes/normalize`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  return await handleResponse(response);
}

export async function getHpoTerm(hpoId) {
  const response = await fetch(`${API_BASE_URL}/phenotypes/${encodeURIComponent(hpoId)}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function getDisease(diseaseId) {
  const response = await fetch(`${API_BASE_URL}/diseases/${encodeURIComponent(diseaseId)}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function searchDiseases(query, limit = 20) {
  const response = await fetch(`${API_BASE_URL}/diseases/search?q=${encodeURIComponent(query)}&limit=${limit}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

// ==========================================
// 2. Authentication & Personal Profile APIs
// ==========================================

export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await handleResponse(response);
  if (data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function registerUser(userData) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
  const data = await handleResponse(response);
  if (data.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function getProfile() {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function updateProfile(updates) {
  const response = await fetch(`${API_BASE_URL}/auth/profile`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  return await handleResponse(response);
}

export async function logoutUser() {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: getHeaders(),
    });
  } catch (e) {}
  setAuthToken(null);
  return { success: true };
}

export async function deleteAccount() {
  const response = await fetch(`${API_BASE_URL}/auth/delete-account`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  const data = await handleResponse(response);
  setAuthToken(null);
  return data;
}

// ==========================================
// 3. Screening Sessions & Dashboard APIs
// ==========================================

export async function getDashboardSummary() {
  const response = await fetch(`${API_BASE_URL}/dashboard/summary`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function saveScreeningSession(sessionData) {
  const response = await fetch(`${API_BASE_URL}/sessions/save`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(sessionData),
  });
  return await handleResponse(response);
}

export async function listScreeningSessions(limit = 50) {
  const response = await fetch(`${API_BASE_URL}/sessions?limit=${limit}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function getScreeningSession(sessionId) {
  const response = await fetch(`${API_BASE_URL}/sessions/${encodeURIComponent(sessionId)}`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function deleteScreeningSession(sessionId) {
  const response = await fetch(`${API_BASE_URL}/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

// ==========================================
// 4. Symptoms Timeline & Reminders APIs
// ==========================================

export async function getSymptomsTimeline() {
  const response = await fetch(`${API_BASE_URL}/symptoms`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function recordSymptom(symptomData) {
  const response = await fetch(`${API_BASE_URL}/symptoms`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(symptomData),
  });
  return await handleResponse(response);
}

export async function updateSymptom(symptomId, updates) {
  const response = await fetch(`${API_BASE_URL}/symptoms/${encodeURIComponent(symptomId)}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  return await handleResponse(response);
}

export async function deleteSymptom(symptomId) {
  const response = await fetch(`${API_BASE_URL}/symptoms/${encodeURIComponent(symptomId)}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function getReminders() {
  const response = await fetch(`${API_BASE_URL}/reminders`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}

export async function createReminder(data) {
  const response = await fetch(`${API_BASE_URL}/reminders`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return await handleResponse(response);
}

export async function toggleReminder(reminderId) {
  const response = await fetch(`${API_BASE_URL}/reminders/${encodeURIComponent(reminderId)}/toggle`, {
    method: 'PUT',
    headers: getHeaders(),
  });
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
  const response = await fetch(`${API_BASE_URL}/reports/pdf/${encodeURIComponent(sessionId)}`, {
    headers: getHeaders(),
  });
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
  const response = await fetch(`${API_BASE_URL}/companion/chat`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ message, session_context_id: sessionContextId }),
  });
  return await handleResponse(response);
}

export async function getCompanionHistory() {
  const response = await fetch(`${API_BASE_URL}/companion/history`, {
    headers: getHeaders(),
  });
  return await handleResponse(response);
}
