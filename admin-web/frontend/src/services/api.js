const API_BASE_URL = "https://org-finder.onrender.com/api";

export const apiRequest = async (endpoint, options = {}, accessToken) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });

  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    const responseText = await response.text();

    console.error("API returned a non-JSON response:", {
      url: `${API_BASE_URL}${endpoint}`,
      status: response.status,
      response: responseText.slice(0, 500),
    });

    throw new Error(
      `API returned HTML or another non-JSON response. Status: ${response.status}. Check the API URL and backend route.`,
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};
