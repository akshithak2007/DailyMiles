
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

// Common request handler
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,

    // Send the login session cookie with every request
    credentials: "include",

    headers: {
      ...(options.headers || {})
    }
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    if (result.errors) {
      const messages = Object.values(result.errors);
      throw new Error(messages.join(" "));
    }

    throw new Error(
      result.message ||
      result.error ||
      "Something went wrong. Please try again."
    );
  }

  return result;
}


// Common headers for requests that change data
function getWriteHeaders() {
  return {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest"
  };
}


// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

export async function registerUser(userData) {
  return apiRequest(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: getWriteHeaders(),
    body: JSON.stringify(userData)
  });
}


export async function loginUser(credentials) {
  return apiRequest(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: getWriteHeaders(),
    body: JSON.stringify(credentials)
  });
}


export async function logoutUser() {
  return apiRequest(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: getWriteHeaders()
  });
}


export async function getCurrentUser() {
  return apiRequest(`${API_BASE_URL}/auth/me`);
}


// --------------------------------------------------
// ACCOUNT PROFILE
// --------------------------------------------------

export async function updateUserProfile(profileData) {
  return apiRequest(`${API_BASE_URL}/auth/profile`, {
    method: "PUT",
    headers: getWriteHeaders(),
    body: JSON.stringify(profileData)
  });
}


// --------------------------------------------------
// ACCOUNT STATUS
// --------------------------------------------------

export async function updateUserStatus(status) {
  return apiRequest(`${API_BASE_URL}/auth/status`, {
    method: "PUT",
    headers: getWriteHeaders(),
    body: JSON.stringify({ status })
  });
}


// --------------------------------------------------
// CHANGE PASSWORD
// --------------------------------------------------

export async function changeUserPassword(passwordData) {
  return apiRequest(`${API_BASE_URL}/auth/change-password`, {
    method: "PUT",
    headers: getWriteHeaders(),
    body: JSON.stringify(passwordData)
  });
}


// --------------------------------------------------
// DASHBOARD ANALYTICS
// --------------------------------------------------

export async function getAnalyticsOverview() {
  return apiRequest(`${API_BASE_URL}/analytics/overview`);
}


// --------------------------------------------------
// JOURNEYS
// --------------------------------------------------

export async function getJourneys() {
  return apiRequest(`${API_BASE_URL}/journeys`);
}


export async function createJourney(journeyData) {
  return apiRequest(`${API_BASE_URL}/journeys`, {
    method: "POST",
    headers: getWriteHeaders(),
    body: JSON.stringify(journeyData)
  });
}


export async function updateJourney(id, journeyData) {
  return apiRequest(`${API_BASE_URL}/journeys/${id}`, {
    method: "PUT",
    headers: getWriteHeaders(),
    body: JSON.stringify(journeyData)
  });
}


export async function deleteJourney(id) {
  return apiRequest(`${API_BASE_URL}/journeys/${id}`, {
    method: "DELETE",
    headers: {
      "X-Requested-With": "XMLHttpRequest"
    }
  });
}


// --------------------------------------------------
// MONTHLY ANALYTICS
// --------------------------------------------------

export async function getMonthlyAnalytics() {
  return apiRequest(`${API_BASE_URL}/analytics/monthly`);
}


// --------------------------------------------------
// TRANSPORT MODE ANALYTICS
// --------------------------------------------------

export async function getModeAnalytics(month = "") {
  const url = month
    ? `${API_BASE_URL}/analytics/modes?month=${encodeURIComponent(month)}`
    : `${API_BASE_URL}/analytics/modes`;

  return apiRequest(url);
}


// --------------------------------------------------
// ROUTE ANALYTICS
// --------------------------------------------------

export async function getRouteAnalytics() {
  return apiRequest(`${API_BASE_URL}/analytics/routes`);
}


// --------------------------------------------------
// WEEKDAY ANALYTICS
// --------------------------------------------------

export async function getWeekdayAnalytics(month = "") {
  const url = month
    ? `${API_BASE_URL}/analytics/weekdays?month=${encodeURIComponent(month)}`
    : `${API_BASE_URL}/analytics/weekdays`;

  return apiRequest(url);
}

// Request a password reset email
export async function requestPasswordReset(email) {
  return apiRequest(`${API_BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: getWriteHeaders(),
    body: JSON.stringify({ email })
  });
}

// Reset password using the email token
export async function resetUserPassword(resetData) {
  return apiRequest(`${API_BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: getWriteHeaders(),
    body: JSON.stringify(resetData)
  });
}
