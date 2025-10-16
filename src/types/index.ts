// Blood Bridge - Core Data Models
// Based on the technical specification database schema

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type UserRole = 'donor' | 'hospital' | 'admin';

export type RequestStatus = 'pending' | 'active' | 'fulfilled' | 'cancelled' | 'expired';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

// Core User Interface
export interface User {
  id: string;
  email: string;
  role: UserRole;
  access_token?: string;
  created_at: string;
  updated_at: string;
}

// Donor Entity
export interface Donor {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  blood_group: BloodGroup;
  city: string;
  state?: string;
  availability: boolean;
  last_donation_date?: string;
  total_donations: number;
  created_at: string;
  updated_at: string;
}

// Hospital Entity  
export interface Hospital {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  registration_number: string;
  address: string;
  city: string;
  state: string;
  verified: boolean;
  license_document_url?: string;
  created_at: string;
  updated_at: string;
}

// Blood Request Entity
export interface BloodRequest {
  id: string;
  hospital_id: string;
  blood_group: BloodGroup;
  units_needed: number;
  urgency_level: UrgencyLevel;
  patient_name?: string;
  medical_condition?: string;
  notes?: string;
  required_by: string;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
  // Joined data
  hospital?: Hospital;
  matched_donors?: Donor[];
}

// Donation Record Entity
export interface Donation {
  id: string;
  donor_id: string;
  request_id: string;
  hospital_id: string;
  units_donated: number;
  donation_date: string;
  notes?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
  // Joined data
  donor?: Donor;
  request?: BloodRequest;
  hospital?: Hospital;
}

// Admin Entity
export interface Admin {
  id: string;
  user_id: string;
  username: string;
  name: string;
  email: string;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

// Notification Entity
export interface Notification {
  id: string;
  user_id: string;
  user_role: UserRole;
  title: string;
  message: string;
  type: 'blood_request' | 'donation_confirmed' | 'hospital_approved' | 'system' | 'reminder';
  data?: Record<string, any>;
  read: boolean;
  created_at: string;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

// Form Data Types
export interface DonorRegistrationData {
  name: string;
  email: string;
  password: string;
  phone: string;
  blood_group: BloodGroup;
  city: string;
  state?: string;
}

export interface HospitalRegistrationData {
  name: string;
  email: string;
  password: string;
  phone: string;
  registration_number: string;
  address: string;
  city: string;
  state: string;
  license_document?: File;
}

export interface BloodRequestFormData {
  blood_group: BloodGroup;
  units_needed: number;
  urgency_level: UrgencyLevel;
  patient_name?: string;
  medical_condition?: string;
  notes?: string;
  required_by: string;
}

export interface DonorResponseData {
  request_id: string;
  response: 'accepted' | 'rejected';
  notes?: string;
}

// Search and Filter Types
export interface DonorSearchFilters {
  blood_group?: BloodGroup;
  city?: string;
  state?: string;
  availability?: boolean;
  last_donation_after?: string;
}

export interface RequestSearchFilters {
  status?: RequestStatus;
  blood_group?: BloodGroup;
  urgency_level?: UrgencyLevel;
  city?: string;
  date_from?: string;
  date_to?: string;
}

// Dashboard Statistics
export interface DonorStats {
  total_donations: number;
  lives_saved: number;
  pending_requests: number;
  next_eligible_date?: string;
}

export interface HospitalStats {
  active_requests: number;
  fulfilled_requests: number;
  total_requests: number;
  pending_approvals: number;
}

export interface AdminStats {
  total_donors: number;
  total_hospitals: number;
  pending_hospital_approvals: number;
  active_requests: number;
  total_donations: number;
  monthly_donations: number;
}

// Real-time Event Types
export interface RealtimeEvent<T = any> {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: T;
  old_record?: T;
}

export interface BloodRequestEvent extends RealtimeEvent<BloodRequest> {
  matched_donors?: string[]; // donor IDs
}

// Geolocation Types (for future location-based matching)
export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
  city: string;
  state: string;
}

export interface DonorWithLocation extends Donor {
  location?: Location;
  distance?: number; // in kilometers
}