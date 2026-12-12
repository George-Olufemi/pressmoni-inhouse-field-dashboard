import { api, apiNoAuth, getErrorMessage, ApiResponse } from "./index";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isVerified: boolean;
  isBlocked: boolean;
  image: string | null;
  address: string | null;
  phoneNumber: string | null;
  role: string;
  city: string | null;
  state: string | null;
  lastActiveAt: string;
  lastLogin: string;
  isKycVerified: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface LoginData {
  token: string;
  user: User;
}

// Matches the backend: { success, message, data: { token, user } }
export type LoginResponse = ApiResponse<LoginData>;
export type ProfileResponse = ApiResponse<User>;

// Returns the success response, throws an Error (with the backend's message) on failure.
// Toasts and saving the session are handled where this is called (the login page).
export const login = async (payload: LoginPayload): Promise<LoginResponse> => {
  try {
    const response = await apiNoAuth.post<LoginResponse>(
      "/prm-gwy/in-house/identity-mgt/auth/v1.0/access-session/login",
      payload,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// Fetches the current logged in user's profile
export const getProfile = async (): Promise<ProfileResponse> => {
  try {
    const response = await api.get<ProfileResponse>(
      "/prm-gwy/in-house/identity-mgt/auth/v1.0/access-session/profile",
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

// Signs out the user on the server
export const logout = async (): Promise<ApiResponse<null>> => {
  try {
    const response = await api.post<ApiResponse<null>>(
      "/prm-gwy/in-house/identity-mgt/auth/v1.0/access-session/logout",
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const forgotPassword = async (payload: any) => {
  try {
    const response = await apiNoAuth.post(
      "/prm-gwy/in-house/user-mgt/user/v1.0/user-record/forgotPassword",
      payload,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const resetPassword = async (payload: any) => {
  try {
    const response = await apiNoAuth.post(
      "/prm-gwy/in-house/user-mgt/user/v1.0/user-record/resetPassword",
      payload,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};
