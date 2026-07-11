export const api = {
  request: async (url: string, options: RequestInit = {}) => {
    // Resolve base URL from environment variable
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
    // If it's a relative path starting with /api, prepend the baseUrl
    const targetUrl = url.startsWith("/api") ? `${baseUrl}${url}` : url;

    // If running in browser, fetch localStorage token
    let token = "";
    if (typeof window !== "undefined") {
      token = window.localStorage.getItem("token") || "";
    }

    const headers = new Headers({
      "Content-Type": "application/json",
      ...options.headers,
    });

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    try {
      const response = await fetch(targetUrl, { ...options, headers });
      const data = await response.json();

      if (response.status === 401 && !url.includes("/login") && !url.includes("/register") && !url.includes("/me")) {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("token");
          window.location.href = "/login";
        }
      }

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      return data;
    } catch (error: any) {
      throw new Error(error.message || "Network error occurred");
    }
  },
};
