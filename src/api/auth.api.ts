import { http } from "./http";
import type {
  LoginRequest,
  LoginResponse,
  MessageResponse,
  ProfileResponse,
  RegisterRequest,
} from "../types";

export const register = (data: RegisterRequest) =>
  http.post<MessageResponse>("/auth/register", data);

export const login = (data: LoginRequest) =>
  http.post<LoginResponse>("/auth/login", data);

export const logout = () => http.post<MessageResponse>("/auth/logout");

export const profile = () => http.get<ProfileResponse>("/auth/profile");
