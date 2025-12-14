interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    token?: string | null
  ): Promise<ApiResponse<T>> {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (token) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`/api${endpoint}`, {
        ...options,
        headers,
      });

      // Check if response is JSON
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        // Response is not JSON (likely HTML error page)
        const text = await response.text();
        // Only log in development to avoid cluttering production logs
        if (process.env.NODE_ENV === 'development') {
          console.error(`Non-JSON response (${response.status}):`, text.substring(0, 200));
        }
        
        // Provide more specific error messages based on status code
        let errorMessage = "Server error occurred";
        if (response.status === 404) {
          errorMessage = "API endpoint not found. Please check the URL.";
        } else if (response.status === 500) {
          errorMessage = "Internal server error. Please try again later.";
        } else if (response.status >= 400 && response.status < 500) {
          errorMessage = "Request failed. Please check your input and try again.";
        }
        
        return {
          success: false,
          error: {
            code: "INVALID_RESPONSE",
            message: errorMessage,
          },
        };
      }

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || {
            code: "UNKNOWN_ERROR",
            message: "An unexpected error occurred",
          },
        };
      }

      return data;
    } catch (error) {
      console.error("API request failed:", error);
      return {
        success: false,
        error: {
          code: "NETWORK_ERROR",
          message: error instanceof Error ? error.message : "Failed to connect to server",
        },
      };
    }
  }

  async get<T>(endpoint: string, token?: string | null): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "GET" }, token);
  }

  async post<T>(
    endpoint: string,
    body: unknown,
    token?: string | null
  ): Promise<ApiResponse<T>> {
    return this.request<T>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      token
    );
  }

  async patch<T>(
    endpoint: string,
    body: unknown,
    token?: string | null
  ): Promise<ApiResponse<T>> {
    return this.request<T>(
      endpoint,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      token
    );
  }

  async delete<T>(endpoint: string, token?: string | null): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE" }, token);
  }
}

export const api = new ApiClient();
