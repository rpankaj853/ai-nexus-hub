import type { RefObject } from "react";
import type { Toast } from "primereact/toast";

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function doPasswordsMatch(p1: string, p2: string): boolean {
  return p1 === p2;
}

export function hasEmptyField(fields: Record<string, string>): string | null {
  for (const [key, value] of Object.entries(fields)) {
    if (!value.trim()) return key;
  }
  return null;
}

export function showToastError(ref: RefObject<Toast | null>, summary: string, detail: string) {
  ref.current?.show({ severity: "error", summary, detail, life: 3500 });
}

export function extractApiError(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const data = (err as { response?: { data?: { message?: string; detail?: string } } })?.response?.data;
  return data?.message ?? data?.detail ?? fallback;
}

export interface SignupFormData {
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  password1: string;
  password2: string;
}

export function validateSignupForm(
  data: SignupFormData,
  toastRef: RefObject<Toast | null>
): boolean {
  const emptyField = hasEmptyField(data as unknown as Record<string, string>);
  if (emptyField) {
    showToastError(toastRef, "Required", `${emptyField} cannot be empty.`);
    return false;
  }

  if (!isValidEmail(data.email)) {
    showToastError(toastRef, "Invalid Email", "Please enter a valid email address.");
    return false;
  }

  if (!doPasswordsMatch(data.password1, data.password2)) {
    showToastError(toastRef, "Password Mismatch", "Passwords do not match.");
    return false;
  }

  return true;
}
