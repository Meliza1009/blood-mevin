import { createClient } from '@supabase/supabase-js'
import type {
  Donor,
  Hospital,
  BloodRequest,
  Donation,
  Notification,
  DonorRegistrationData,
  HospitalRegistrationData,
  BloodRequestFormData,
  BloodGroup,
  UserRole,
  RequestStatus
} from '../types'

// Use environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true
  }
})

// Authentication Services
export const authService = {
  // Donor registration
  registerDonor: async (data: DonorRegistrationData) => {
    try {
      // Create auth user first (skip email confirmation for this project)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: undefined, // Skip email confirmation
          data: {
            role: 'donor',
            name: data.name
          }
        }
      })

      if (authError) throw new Error(`Registration failed: ${authError.message}`)
      if (!authData.user) throw new Error('User creation failed')

      // Wait for user to be created in database
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Create donor profile (user_id will be nullable after running the SQL fix)
      const donorData = {
        user_id: authData.user.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        blood_group: data.blood_group,
        city: data.city,
        state: data.state || '',
        availability: true,
        total_donations: 0
      }

      const { data: donor, error: donorError } = await supabase
        .from('donors')
        .insert(donorData)
        .select()
        .single()

      if (donorError) {
        console.error('Donor profile creation error:', donorError)
        // Don't fail the auth, just log the error
        return { 
          success: true, 
          data: { user: authData.user, donor: null }, 
          message: 'Account created successfully! Profile creation pending - please contact support if issues persist.' 
        }
      }

      return { 
        success: true, 
        data: { user: authData.user, donor }, 
        message: 'Donor registered successfully! Please check your email to verify your account.' 
      }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Hospital registration
  registerHospital: async (data: HospitalRegistrationData) => {
    try {
      // First, create hospital profile without user_id
      const hospitalData = {
        user_id: null,
        name: data.name,
        email: data.email,
        phone: data.phone,
        registration_number: data.registration_number,
        address: data.address,
        city: data.city,
        state: data.state,
        verified: false,
        license_document_url: null
      }

      const { data: hospital, error: hospitalError } = await supabase
        .from('hospitals')
        .insert(hospitalData)
        .select()
        .single()

      if (hospitalError) throw hospitalError

      // Then create auth user (skip email confirmation for this project)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: undefined, // Skip email confirmation
          data: {
            role: 'hospital',
            name: data.name,
            hospital_id: hospital.id
          }
        }
      })

      if (authError) {
        // If auth creation fails, clean up the hospital record
        await supabase.from('hospitals').delete().eq('id', hospital.id)
        throw authError
      }

      if (!authData.user) {
        // If user creation fails, clean up the hospital record
        await supabase.from('hospitals').delete().eq('id', hospital.id)
        throw new Error('User creation failed')
      }

      // Update hospital record with user_id
      const { data: updatedHospital, error: updateError } = await supabase
        .from('hospitals')
        .update({ user_id: authData.user.id })
        .eq('id', hospital.id)
        .select()
        .single()

      if (updateError) {
        console.warn('Failed to link hospital with user:', updateError)
        // Don't fail the registration, just log the warning
      }

      return { 
        success: true, 
        data: { user: authData.user, hospital: updatedHospital || hospital }, 
        message: 'Hospital registered successfully! Please check your email to verify your account. Awaiting admin verification.' 
      }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Login
  login: async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      
      if (error) throw error
      if (!data.user) throw new Error('Login failed')

      const role = data.user.user_metadata?.role as UserRole
      let profile = null

      // Get user profile based on role
      if (role === 'donor') {
        const { data: donorData } = await supabase
          .from('donors')
          .select('*')
          .eq('user_id', data.user.id)
          .single()
        profile = donorData
      } else if (role === 'hospital') {
        const { data: hospitalData } = await supabase
          .from('hospitals')
          .select('*')
          .eq('user_id', data.user.id)
          .single()
        profile = hospitalData
      } else if (role === 'admin') {
        const { data: adminData } = await supabase
          .from('admins')
          .select('*')
          .eq('user_id', data.user.id)
          .single()
        profile = adminData
      }

      return { success: true, data: { user: data.user, profile, role }, message: 'Login successful' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Logout
  logout: async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      return { success: true, message: 'Logged out successfully' }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  },

  // Get current session
  getSession: async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      return { session, user: session?.user || null }
    } catch (error: any) {
      return { session: null, user: null }
    }
  }
}

// Donor Services
export const donorService = {
  // Get donor profile
  getProfile: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error) throw error
      return { success: true, data, message: 'Profile retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Update donor profile
  updateProfile: async (donorId: string, updates: any) => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', donorId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Profile updated successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Toggle availability
  toggleAvailability: async (donorId: string, availability: boolean) => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .update({ availability, updated_at: new Date().toISOString() })
        .eq('id', donorId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: `Availability ${availability ? 'enabled' : 'disabled'}` }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Get blood requests for donor
  getBloodRequests: async (donorBloodGroup: BloodGroup, donorCity: string) => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .select(`
          *,
          hospitals (*)
        `)
        .eq('blood_group', donorBloodGroup)
        .eq('status', 'active')
        .order('urgency_level', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data: data || [], message: 'Blood requests retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Respond to blood request
  respondToRequest: async (donorId: string, requestId: string, response: 'accepted' | 'rejected', notes?: string) => {
    try {
      if (response === 'accepted') {
        // Create donation record
        const donationData = {
          donor_id: donorId,
          request_id: requestId,
          status: 'scheduled',
          notes: notes || ''
        }

        const { data, error } = await supabase
          .from('donations')
          .insert(donationData)
          .select()
          .single()

        if (error) throw error
        return { success: true, data, message: 'Response recorded successfully' }
      } else {
        // Just log the rejection
        return { success: true, data: null, message: 'Response recorded successfully' }
      }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Get donor statistics
  getStats: async (donorId: string) => {
    try {
      const { data: donations } = await supabase
        .from('donations')
        .select('*')
        .eq('donor_id', donorId)
        .eq('status', 'completed')

      const { data: requests } = await supabase
        .from('blood_requests')
        .select('*')
        .eq('status', 'active')

      const stats = {
        total_donations: donations?.length || 0,
        lives_saved: (donations?.length || 0) * 3,
        pending_requests: requests?.length || 0,
        next_eligible_date: undefined
      }

      return { success: true, data: stats, message: 'Statistics retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  }
}

// Hospital Services
export const hospitalService = {
  // Get hospital profile
  getProfile: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error) throw error
      return { success: true, data, message: 'Profile retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Create blood request
  createBloodRequest: async (hospitalId: string, requestData: BloodRequestFormData) => {
    try {
      const bloodRequestData = {
        hospital_id: hospitalId,
        blood_group: requestData.blood_group,
        units_needed: requestData.units_needed,
        urgency_level: requestData.urgency_level,
        patient_name: requestData.patient_name || '',
        medical_condition: requestData.medical_condition || '',
        notes: requestData.notes || '',
        required_by: requestData.required_by,
        status: 'active'
      }

      const { data, error } = await supabase
        .from('blood_requests')
        .insert(bloodRequestData)
        .select(`
          *,
          hospitals (*)
        `)
        .single()

      if (error) throw error

      // Notify matching donors (simplified)
      await notificationService.notifyMatchingDonors(data)

      return { success: true, data, message: 'Blood request created successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Get hospital's blood requests
  getBloodRequests: async (hospitalId: string) => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .select(`
          *,
          donations (
            *,
            donors (*)
          )
        `)
        .eq('hospital_id', hospitalId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data: data || [], message: 'Blood requests retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Update blood request status
  updateRequestStatus: async (requestId: string, status: RequestStatus) => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Request status updated successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  }
}

// Admin Services
export const adminService = {
  // Get pending hospital approvals
  getPendingHospitals: async () => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .select('*')
        .eq('verified', false)
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data: data || [], message: 'Pending hospitals retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Approve/Reject hospital
  updateHospitalVerification: async (hospitalId: string, verified: boolean) => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .update({ verified, updated_at: new Date().toISOString() })
        .eq('id', hospitalId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: `Hospital ${verified ? 'approved' : 'rejected'} successfully` }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Get admin statistics
  getStats: async () => {
    try {
      const [donorsRes, hospitalsRes, requestsRes, donationsRes] = await Promise.all([
        supabase.from('donors').select('id', { count: 'exact' }),
        supabase.from('hospitals').select('id', { count: 'exact' }),
        supabase.from('blood_requests').select('id, status'),
        supabase.from('donations').select('id')
      ])

      const pendingHospitals = await supabase
        .from('hospitals')
        .select('id', { count: 'exact' })
        .eq('verified', false)

      const activeRequests = requestsRes.data?.filter(r => r.status === 'active').length || 0

      const stats = {
        total_donors: donorsRes.count || 0,
        total_hospitals: hospitalsRes.count || 0,
        pending_hospital_approvals: pendingHospitals.count || 0,
        active_requests: activeRequests,
        total_donations: donationsRes.data?.length || 0,
        monthly_donations: 0
      }

      return { success: true, data: stats, message: 'Statistics retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  }
}

// Notification Services
export const notificationService = {
  // Create notification
  create: async (notificationData: any) => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert(notificationData)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Notification created successfully' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Get user notifications
  getForUser: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      return { success: true, data: data || [], message: 'Notifications retrieved successfully' }
    } catch (error: any) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId: string) => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Notification marked as read' }
    } catch (error: any) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Notify matching donors about new blood request
  notifyMatchingDonors: async (bloodRequest: any) => {
    try {
      const { data: donors } = await supabase
        .from('donors')
        .select('user_id, name')
        .eq('blood_group', bloodRequest.blood_group)
        .eq('availability', true)

      if (donors && donors.length > 0) {
        const notifications = donors.map(donor => ({
          user_id: donor.user_id,
          user_role: 'donor',
          title: 'New Blood Request',
          message: `Urgent: ${bloodRequest.blood_group} blood needed. ${bloodRequest.units_needed} units required.`,
          type: 'blood_request',
          read: false,
          data: JSON.stringify({ request_id: bloodRequest.id })
        }))

        await supabase.from('notifications').insert(notifications)
      }
    } catch (error) {
      console.error('Error notifying donors:', error)
    }
  }
}

// Real-time subscription helpers
export const realtimeService = {
  // Subscribe to blood requests for donors
  subscribeToDonorNotifications: (donorUserId: string, callback: (payload: any) => void) => {
    return supabase
      .channel('donor-notifications')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${donorUserId}`,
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

  // Unsubscribe from channel
  unsubscribe: (subscription: any) => {
    return supabase.removeChannel(subscription)
  }
}

export default {
  auth: authService,
  donor: donorService,
  hospital: hospitalService,
  admin: adminService,
  notification: notificationService,
  realtime: realtimeService
}