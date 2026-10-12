/**
 * CLINEXA API Client
 * Centralized service connecting the React frontend to the FastAPI backend endpoints.
 */
const rawBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').trim().replace(/\/+$/, '');
const API_BASE_URL = rawBase.endsWith('/api/v1') 
  ? rawBase 
  : (rawBase.endsWith('/api') ? `${rawBase}/v1` : (rawBase === '' ? '/api/v1' : `${rawBase}/api/v1`));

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

/**
 * Screen patient narrative for rare-disease patterns (Phase 5 Engine)
 */
export async function screenPatient(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetch(`${API_BASE_URL}/screen`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  return await handleResponse(response);
}

/**
 * Analyze patient narrative using Phase 4 Clinical NLP Layer
 */
export async function analyzeNLP(text, demographics = null) {
  const payload = {
    text: text,
    demographics: formatDemographics(demographics)
  };

  const response = await fetch(`${API_BASE_URL}/nlp/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  return await handleResponse(response);
}

/**
 * Lookup disease by Orphanet ID (e.g. ORPHA:58)
 */
export async function getDiseaseById(diseaseId) {
  const response = await fetch(`${API_BASE_URL}/diseases/${diseaseId}`);
  return await handleResponse(response);
}

/**
 * Search diseases by keyword
 */
export async function searchDiseases(query) {
  const response = await fetch(`${API_BASE_URL}/diseases/search?q=${encodeURIComponent(query)}`);
  return await handleResponse(response);
}

/**
 * Get HPO term details by HPO ID
 */
export async function getHPOTerm(hpoId) {
  const response = await fetch(`${API_BASE_URL}/phenotypes/by-hpo/${hpoId}`);
  return await handleResponse(response);
}

/**
 * Check backend health status
 */
export async function checkBackendHealth() {
  try {
    const response = await fetch('/api/health');
    return await response.json();
  } catch (error) {
    return { status: 'UNAVAILABLE', error: error.message };
  }
}
