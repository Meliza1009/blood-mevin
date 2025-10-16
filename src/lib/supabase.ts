import { createClient, SupabaseClient, User, Session } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../utils/supabase/info'
import type { 
  Donor, 
  Hospital, 
  BloodRequest, 
  Donation, 
  Admin, 
  Notification,
  UserRole 
} from '../types'

// Database Schema Type Definition
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          role: UserRole
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          role: UserRole
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          role?: UserRole
          updated_at?: string
        }
      }
      donors: {
        Row: Donor
        Insert: Omit<Donor, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Donor, 'id' | 'created_at'>> & {
          updated_at?: string
        }
      }
      hospitals: {
        Row: Hospital
        Insert: Omit<Hospital, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Hospital, 'id' | 'created_at'>> & {
          updated_at?: string
        }
      }
      blood_requests: {
        Row: BloodRequest
        Insert: Omit<BloodRequest, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<BloodRequest, 'id' | 'created_at'>> & {
          updated_at?: string
        }
      }
      donations: {
        Row: Donation
        Insert: Omit<Donation, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<Donation, 'id' | 'created_at'>>
      }
      admins: {
        Row: Admin
        Insert: Omit<Admin, 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Omit<Admin, 'id' | 'created_at'>> & {
          updated_at?: string
        }
      }
      notifications: {
        Row: Notification
        Insert: Omit<Notification, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Omit<Notification, 'id' | 'created_at'>>
      }
    }
  }
}

// Supabase client instance
const supabaseUrl = `https://${projectId}.supabase.co`
export const supabase: SupabaseClient<Database> = createClient(supabaseUrl, publicAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
})

// Auth helper functions
export const authHelpers = {
  // Sign up with role-based metadata
  signUp: async (email: string, password: string, role: UserRole, metadata?: Record<string, any>) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role,
          ...metadata,
        },
      },
    })
    return { data, error }
  },

  // Sign in
  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { data, error }
  },

  // Sign out
  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    return { error }
  },

  // Get current session
  getSession: async (): Promise<{ session: Session | null; user: User | null }> => {
    const { data: { session }, error } = await supabase.auth.getSession()
    return { session, user: session?.user || null }
  },

  // Get user role from metadata
  getUserRole: (user: User | null): UserRole | null => {
    return user?.user_metadata?.role || null
  },

  // Listen to auth changes
  onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
    return supabase.auth.onAuthStateChange(callback)
  },
}

// Real-time subscription helpers
export const realtimeHelpers = {
  // Subscribe to blood requests for donors
  subscribeToDonorNotifications: (donorId: string, callback: (payload: any) => void) => {
    return supabase
      .channel('donor-notifications')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${donorId}`,
        },
        callback
      )
      .subscribe()
  },

  // Subscribe to blood requests
  subscribeToBloodRequests: (callback: (payload: any) => void) => {
    return supabase
      .channel('blood-requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blood_requests',
        },
        callback
      )
      .subscribe()
  },

  // Subscribe to hospital-specific updates
  subscribeToHospitalUpdates: (hospitalId: string, callback: (payload: any) => void) => {
    return supabase
      .channel(`hospital-${hospitalId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blood_requests',
          filter: `hospital_id=eq.${hospitalId}`,
        },
        callback
      )
      .subscribe()
  },

  // Unsubscribe from channel
  unsubscribe: (subscription: any) => {
    return supabase.removeChannel(subscription)
  },
}

// Storage helpers for file uploads
export const storageHelpers = {
  // Upload hospital license document
  uploadHospitalLicense: async (file: File, hospitalId: string) => {
    const fileName = `${hospitalId}/license-${Date.now()}.${file.name.split('.').pop()}`
    
    const { data, error } = await supabase.storage
      .from('hospital-documents')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      })
    
    if (error) return { data: null, error }
    
    const { data: publicURL } = supabase.storage
      .from('hospital-documents')
      .getPublicUrl(fileName)
    
    return { data: { ...data, publicUrl: publicURL.publicUrl }, error: null }
  },

  // Get public URL for a file
  getPublicUrl: (bucket: string, path: string) => {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(path)
    
    return data.publicUrl
  },
}

export default supabase