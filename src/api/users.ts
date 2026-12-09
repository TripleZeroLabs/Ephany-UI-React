import { API_BASE_URL, request } from "./http";

/**
 * The signed-in user's own account. Non-staff users can read and edit only
 * their own record at /api/users/{id}/; anyone else's answers 404.
 */

export interface UserSettings {
  length_unit: string;
  area_unit: string;
  volume_unit: string;
  mass_unit: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  settings: UserSettings | null;
}

export type ProfileUpdate = Partial<{
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  settings: Partial<UserSettings>;
}>;

/** Unit choices, as the Framework's UserSettings model defines them. */
export const UNIT_CHOICES: Record<keyof UserSettings, { label: string; options: [string, string][] }> = {
  length_unit: {
    label: "Length",
    options: [
      ["mm", "Millimeters (mm)"],
      ["cm", "Centimeters (cm)"],
      ["m", "Meters (m)"],
      ["in", "Inches (in)"],
      ["ft", "Feet (ft)"],
    ],
  },
  area_unit: {
    label: "Area",
    options: [
      ["sq_m", "Square meters (m²)"],
      ["sq_ft", "Square feet (ft²)"],
    ],
  },
  volume_unit: {
    label: "Volume",
    options: [
      ["cu_m", "Cubic meters (m³)"],
      ["cu_ft", "Cubic feet (ft³)"],
    ],
  },
  mass_unit: {
    label: "Mass",
    options: [
      ["kg", "Kilograms (kg)"],
      ["lb", "Pounds (lb)"],
    ],
  },
};

export function fetchProfile(userId: number): Promise<UserProfile> {
  return request<UserProfile>(`${API_BASE_URL}/users/${userId}/`);
}

export function updateProfile(userId: number, data: ProfileUpdate): Promise<UserProfile> {
  return request<UserProfile>(`${API_BASE_URL}/users/${userId}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
