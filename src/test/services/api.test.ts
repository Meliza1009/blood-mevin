import { vi, describe, test, expect, beforeEach } from 'vitest'
import bloodBridgeApi from '../../services/bloodBridgeApi'

// Mock the Supabase client
const mockSupabase = {
  auth: {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
    getSession: vi.fn(),
  },
  from: vi.fn(() => ({
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn(),
    order: vi.fn().mockReturnThis(),
  })),
}

// Mock the Supabase module
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => mockSupabase,
}))

describe('BloodBridge API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Authentication', () => {
    test('registerDonor creates user and donor profile', async () => {
      const mockAuthResponse = {
        data: {
          user: { id: 'user123', email: 'donor@test.com' },
        },
        error: null,
      }

      const mockDonorResponse = {
        data: {
          id: 'donor123',
          name: 'Test Donor',
          blood_group: 'O+',
        },
        error: null,
      }

      mockSupabase.auth.signUp.mockResolvedValue(mockAuthResponse)
      mockSupabase.from().insert().select().single.mockResolvedValue(mockDonorResponse)

      const donorData = {
        name: 'Test Donor',
        email: 'donor@test.com',
        password: 'password123',
        phone: '1234567890',
        blood_group: 'O+' as const,
        city: 'Test City',
        state: 'Test State',
      }

      const result = await bloodBridgeApi.auth.registerDonor(donorData)

      expect(result.success).toBe(true)
      expect(result.data.donor.name).toBe('Test Donor')
      expect(mockSupabase.auth.signUp).toHaveBeenCalledWith({
        email: 'donor@test.com',
        password: 'password123',
        options: {
          data: {
            role: 'donor',
            name: 'Test Donor',
          },
        },
      })
    })

    test('login returns user data on success', async () => {
      const mockAuthResponse = {
        data: {
          user: {
            id: 'user123',
            email: 'test@example.com',
            user_metadata: { role: 'donor' },
          },
        },
        error: null,
      }

      const mockDonorProfile = {
        data: {
          id: 'donor123',
          name: 'Test User',
          blood_group: 'A+',
        },
        error: null,
      }

      mockSupabase.auth.signInWithPassword.mockResolvedValue(mockAuthResponse)
      mockSupabase.from().select().eq().single.mockResolvedValue(mockDonorProfile)

      const result = await bloodBridgeApi.auth.login('test@example.com', 'password123')

      expect(result.success).toBe(true)
      expect(result.data.user.email).toBe('test@example.com')
      expect(result.data.role).toBe('donor')
      expect(result.data.profile.name).toBe('Test User')
    })

    test('login handles authentication errors', async () => {
      const mockAuthResponse = {
        data: { user: null },
        error: { message: 'Invalid credentials' },
      }

      mockSupabase.auth.signInWithPassword.mockResolvedValue(mockAuthResponse)

      const result = await bloodBridgeApi.auth.login('test@example.com', 'wrongpassword')

      expect(result.success).toBe(false)
      expect(result.error).toBe('Invalid credentials')
    })
  })

  describe('Donor Service', () => {
    test('getProfile retrieves donor profile', async () => {
      const mockProfileResponse = {
        data: {
          id: 'donor123',
          name: 'Test Donor',
          blood_group: 'O+',
          city: 'Test City',
        },
        error: null,
      }

      mockSupabase.from().select().eq().single.mockResolvedValue(mockProfileResponse)

      const result = await bloodBridgeApi.donor.getProfile('user123')

      expect(result.success).toBe(true)
      expect(result.data.name).toBe('Test Donor')
      expect(mockSupabase.from).toHaveBeenCalledWith('donors')
    })

    test('toggleAvailability updates donor availability', async () => {
      const mockUpdateResponse = {
        data: {
          id: 'donor123',
          availability: false,
        },
        error: null,
      }

      mockSupabase.from().update().eq().select().single.mockResolvedValue(mockUpdateResponse)

      const result = await bloodBridgeApi.donor.toggleAvailability('donor123', false)

      expect(result.success).toBe(true)
      expect(result.data.availability).toBe(false)
      expect(result.message).toContain('disabled')
    })

    test('getBloodRequests filters by blood group and status', async () => {
      const mockRequestsResponse = {
        data: [
          {
            id: 'request1',
            blood_group: 'O+',
            status: 'active',
            hospital: { name: 'Test Hospital' },
          },
        ],
        error: null,
      }

      mockSupabase.from().select().eq().order.mockResolvedValue(mockRequestsResponse)

      const result = await bloodBridgeApi.donor.getBloodRequests('O+', 'Test City')

      expect(result.success).toBe(true)
      expect(result.data).toHaveLength(1)
      expect(result.data[0].blood_group).toBe('O+')
    })
  })

  describe('Hospital Service', () => {
    test('createBloodRequest creates new request', async () => {
      const mockRequestResponse = {
        data: {
          id: 'request123',
          blood_group: 'A+',
          units_needed: 2,
          status: 'active',
        },
        error: null,
      }

      mockSupabase.from().insert().select().single.mockResolvedValue(mockRequestResponse)

      const requestData = {
        blood_group: 'A+' as const,
        units_needed: 2,
        urgency_level: 'high' as const,
        required_by: '2024-01-01T00:00:00Z',
      }

      const result = await bloodBridgeApi.hospital.createBloodRequest('hospital123', requestData)

      expect(result.success).toBe(true)
      expect(result.data.blood_group).toBe('A+')
      expect(result.data.units_needed).toBe(2)
    })
  })
})