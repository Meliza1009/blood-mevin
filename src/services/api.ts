import { supabase, authHelpers } from '../lib/supabase'
import type {
  Donor,
  Hospital,
  BloodRequest,
  Donation,
  Notification,
  DonorRegistrationData,
  HospitalRegistrationData,
  BloodRequestFormData,
  DonorResponseData,
  ApiResponse,
  PaginatedResponse,
  BloodGroup,
  UserRole,
  RequestStatus,
  DonorStats,
  HospitalStats,
  AdminStats
} from '../types'

// Authentication Services
export const authService = {
  // Donor registration
  registerDonor: async (data: DonorRegistrationData): Promise<ApiResponse<{ user: any; donor: Donor }>> => {
    try {
      // Create auth user
      const { data: authData, error: authError } = await authHelpers.signUp(
        data.email, 
        data.password, 
        'donor',
        { name: data.name }
      )

      if (authError) throw authError
      if (!authData.user) throw new Error('User creation failed')

      // Create donor profile
      const donorData = {
        user_id: authData.user.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        blood_group: data.blood_group,
        city: data.city,
        state: data.state,
        availability: true,
        total_donations: 0
      }

      const { data: donor, error: donorError } = await supabase
        .from('donors')
        .insert(donorData)
        .select()
        .single()

      if (donorError) throw donorError

      return { success: true, data: { user: authData.user, donor }, message: 'Donor registered successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Hospital registration
  registerHospital: async (data: HospitalRegistrationData): Promise<ApiResponse<{ user: any; hospital: Hospital }>> => {
    try {
      // Create auth user
      const { data: authData, error: authError } = await authHelpers.signUp(
        data.email, 
        data.password, 
        'hospital',
        { name: data.name }
      )

      if (authError) throw authError
      if (!authData.user) throw new Error('User creation failed')

      // Upload license document if provided
      let licenseUrl = null
      if (data.license_document) {
        // This would be implemented with the storage helper
        // licenseUrl = await uploadHospitalLicense(data.license_document, authData.user.id)
      }

      // Create hospital profile
      const hospitalData = {
        user_id: authData.user.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        registration_number: data.registration_number,
        address: data.address,
        city: data.city,
        state: data.state,
        verified: false,
        license_document_url: licenseUrl
      }

      const { data: hospital, error: hospitalError } = await supabase
        .from('hospitals')
        .insert(hospitalData)
        .select()
        .single()

      if (hospitalError) throw hospitalError

      return { success: true, data: { user: authData.user, hospital }, message: 'Hospital registered successfully. Awaiting verification.' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Login
  login: async (email: string, password: string): Promise<ApiResponse<{ user: any; profile: Donor | Hospital | any }>> => {
    try {
      const { data, error } = await authHelpers.signIn(email, password)
      
      if (error) throw error
      if (!data.user) throw new Error('Login failed')

      const role = authHelpers.getUserRole(data.user)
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

      return { success: true, data: { user: data.user, profile }, message: 'Login successful' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Logout
  logout: async (): Promise<ApiResponse<null>> => {
    try {
      const { error } = await authHelpers.signOut()
      if (error) throw error
      return { success: true, data: null, message: 'Logged out successfully' }
    } catch (error) {
      return { success: false, data: null, error: error.message }
    }
  }
}

// Donor Services
export const donorService = {
  // Get donor profile
  getProfile: async (userId: string): Promise<ApiResponse<Donor>> => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error) throw error
      return { success: true, data, message: 'Profile retrieved successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Update donor profile
  updateProfile: async (donorId: string, updates: Partial<Donor>): Promise<ApiResponse<Donor>> => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', donorId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Profile updated successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Toggle availability
  toggleAvailability: async (donorId: string, availability: boolean): Promise<ApiResponse<Donor>> => {
    try {
      const { data, error } = await supabase
        .from('donors')
        .update({ availability, updated_at: new Date().toISOString() })
        .eq('id', donorId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: `Availability ${availability ? 'enabled' : 'disabled'}` }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Get blood requests for donor
  getBloodRequests: async (donorBloodGroup: BloodGroup, donorCity: string): Promise<ApiResponse<BloodRequest[]>> => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .select(`
          *,
          hospital:hospitals(*)
        `)
        .eq('blood_group', donorBloodGroup)
        .eq('status', 'active')
        .order('urgency_level', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data: data || [], message: 'Blood requests retrieved successfully' }
    } catch (error) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Respond to blood request
  respondToRequest: async (donorId: string, responseData: DonorResponseData): Promise<ApiResponse<any>> => {
    try {
      if (responseData.response === 'accepted') {
        // Create donation record
        const donationData = {
          donor_id: donorId,
          request_id: responseData.request_id,
          status: 'scheduled' as const,
          notes: responseData.notes
        }

        const { data, error } = await supabase
          .from('donations')
          .insert(donationData)
          .select()
          .single()

        if (error) throw error

        // Create notification for hospital
        await notificationService.create({
          user_id: '', // Hospital user ID would be fetched
          user_role: 'hospital',
          title: 'Donor Response',
          message: `A donor has accepted your blood request.`,
          type: 'donation_confirmed',
          read: false,
          data: { donation_id: data.id, request_id: responseData.request_id }
        })

        return { success: true, data, message: 'Response recorded successfully' }
      } else {
        // Just log the rejection (could be stored in a separate table)
        return { success: true, data: null, message: 'Response recorded successfully' }
      }
    } catch (error) {
      return { success: false, data: null, error: error.message }
    }
  },

  // Get donor statistics
  getStats: async (donorId: string): Promise<ApiResponse<DonorStats>> => {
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

      const stats: DonorStats = {
        total_donations: donations?.length || 0,
        lives_saved: (donations?.length || 0) * 3, // Estimate 3 lives per donation
        pending_requests: requests?.length || 0,
        next_eligible_date: null // Calculate based on last donation
      }

      return { success: true, data: stats, message: 'Statistics retrieved successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  }
}

// Hospital Services
export const hospitalService = {
  // Get hospital profile
  getProfile: async (userId: string): Promise<ApiResponse<Hospital>> => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .select('*')
        .eq('user_id', userId)
        .single()

      if (error) throw error
      return { success: true, data, message: 'Profile retrieved successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Create blood request
  createBloodRequest: async (hospitalId: string, requestData: BloodRequestFormData): Promise<ApiResponse<BloodRequest>> => {
    try {
      const bloodRequestData = {
        hospital_id: hospitalId,
        blood_group: requestData.blood_group,
        units_needed: requestData.units_needed,
        urgency_level: requestData.urgency_level,
        patient_name: requestData.patient_name,
        medical_condition: requestData.medical_condition,
        notes: requestData.notes,
        required_by: requestData.required_by,
        status: 'active' as RequestStatus
      }

      const { data, error } = await supabase
        .from('blood_requests')
        .insert(bloodRequestData)
        .select(`
          *,
          hospital:hospitals(*)
        `)
        .single()

      if (error) throw error

      // Notify matching donors
      await notificationService.notifyMatchingDonors(data)

      return { success: true, data, message: 'Blood request created successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Get hospital's blood requests
  getBloodRequests: async (hospitalId: string): Promise<ApiResponse<BloodRequest[]>> => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .select(`
          *,
          donations:donations(
            *,
            donor:donors(*)
          )
        `)
        .eq('hospital_id', hospitalId)
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data: data || [], message: 'Blood requests retrieved successfully' }
    } catch (error) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Update blood request status
  updateRequestStatus: async (requestId: string, status: RequestStatus): Promise<ApiResponse<BloodRequest>> => {
    try {
      const { data, error } = await supabase
        .from('blood_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', requestId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Request status updated successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Get hospital statistics
  getStats: async (hospitalId: string): Promise<ApiResponse<HospitalStats>> => {
    try {
      const { data: requests } = await supabase
        .from('blood_requests')
        .select('*')
        .eq('hospital_id', hospitalId)

      const activeRequests = requests?.filter(r => r.status === 'active').length || 0
      const fulfilledRequests = requests?.filter(r => r.status === 'fulfilled').length || 0

      const stats: HospitalStats = {
        active_requests: activeRequests,
        fulfilled_requests: fulfilledRequests,
        total_requests: requests?.length || 0,
        pending_approvals: 0 // This would check verification status
      }

      return { success: true, data: stats, message: 'Statistics retrieved successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  }
}

// Admin Services
export const adminService = {
  // Get pending hospital approvals
  getPendingHospitals: async (): Promise<ApiResponse<Hospital[]>> => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .select('*')
        .eq('verified', false)
        .order('created_at', { ascending: false })

      if (error) throw error
      return { success: true, data: data || [], message: 'Pending hospitals retrieved successfully' }
    } catch (error) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Approve/Reject hospital
  updateHospitalVerification: async (hospitalId: string, verified: boolean): Promise<ApiResponse<Hospital>> => {
    try {
      const { data, error } = await supabase
        .from('hospitals')
        .update({ verified, updated_at: new Date().toISOString() })
        .eq('id', hospitalId)
        .select()
        .single()

      if (error) throw error

      // Notify hospital
      if (verified) {
        await notificationService.create({
          user_id: data.user_id,
          user_role: 'hospital',
          title: 'Account Approved',
          message: 'Your hospital account has been approved. You can now create blood requests.',
          type: 'hospital_approved',
          read: false,
          data: { hospital_id: hospitalId }
        })
      }

      return { success: true, data, message: `Hospital ${verified ? 'approved' : 'rejected'} successfully` }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Get admin statistics
  getStats: async (): Promise<ApiResponse<AdminStats>> => {
    try {
      const [donorsRes, hospitalsRes, requestsRes, donationsRes] = await Promise.all([
        supabase.from('donors').select('id', { count: 'exact' }),
        supabase.from('hospitals').select('id', { count: 'exact' }),
        supabase.from('blood_requests').select('id, status', { count: 'exact' }),
        supabase.from('donations').select('id, created_at', { count: 'exact' })
      ])

      const pendingHospitals = await supabase
        .from('hospitals')
        .select('id', { count: 'exact' })
        .eq('verified', false)

      const activeRequests = requestsRes.data?.filter(r => r.status === 'active').length || 0

      const stats: AdminStats = {
        total_donors: donorsRes.count || 0,
        total_hospitals: hospitalsRes.count || 0,
        pending_hospital_approvals: pendingHospitals.count || 0,
        active_requests: activeRequests,
        total_donations: donationsRes.count || 0,
        monthly_donations: 0 // Calculate current month donations
      }

      return { success: true, data: stats, message: 'Statistics retrieved successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  }
}

// Notification Services
export const notificationService = {
  // Create notification
  create: async (notificationData: Omit<Notification, 'id' | 'created_at'>): Promise<ApiResponse<Notification>> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .insert(notificationData)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Notification created successfully' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Get user notifications
  getForUser: async (userId: string): Promise<ApiResponse<Notification[]>> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      return { success: true, data: data || [], message: 'Notifications retrieved successfully' }
    } catch (error) {
      return { success: false, data: [], error: error.message }
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId: string): Promise<ApiResponse<Notification>> => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId)
        .select()
        .single()

      if (error) throw error
      return { success: true, data, message: 'Notification marked as read' }
    } catch (error) {
      return { success: false, data: null as any, error: error.message }
    }
  },

  // Notify matching donors about new blood request
  notifyMatchingDonors: async (bloodRequest: BloodRequest): Promise<void> => {
    try {
      const { data: donors } = await supabase
        .from('donors')
        .select('user_id, name')
        .eq('blood_group', bloodRequest.blood_group)
        .eq('availability', true)

      if (donors) {
        const notifications = donors.map(donor => ({
          user_id: donor.user_id,
          user_role: 'donor' as UserRole,
          title: 'New Blood Request',
          message: `Urgent: ${bloodRequest.blood_group} blood needed. ${bloodRequest.units_needed} units required.`,
          type: 'blood_request' as const,
          read: false,
          data: { request_id: bloodRequest.id }
        }))

        await supabase.from('notifications').insert(notifications)
      }
    } catch (error) {
      console.error('Error notifying donors:', error)
    }
  }
}

export default {
  auth: authService,
  donor: donorService,
  hospital: hospitalService,
  admin: adminService,
  notification: notificationService
}