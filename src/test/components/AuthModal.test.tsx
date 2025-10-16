import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi, describe, test, expect, beforeEach } from 'vitest'
import { AuthModal } from '../../components/AuthModal'
import bloodBridgeApi from '../../services/bloodBridgeApi'

// Mock the API service
vi.mock('../services/bloodBridgeApi', () => ({
  default: {
    auth: {
      login: vi.fn(),
      registerDonor: vi.fn(),
      registerHospital: vi.fn(),
    },
  },
}))

const mockOnClose = vi.fn()
const mockOnSuccess = vi.fn()

const defaultProps = {
  role: 'donor' as const,
  mode: 'login' as const,
  onClose: mockOnClose,
  onSuccess: mockOnSuccess,
}

describe('AuthModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('renders login form for donor', () => {
    render(<AuthModal {...defaultProps} />)
    
    expect(screen.getByText('Login as Donor')).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument()
  })

  test('renders signup form for donor with additional fields', () => {
    render(<AuthModal {...defaultProps} mode="signup" />)
    
    expect(screen.getByText('Sign Up as Donor')).toBeInTheDocument()
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/blood group/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/city/i)).toBeInTheDocument()
  })

  test('handles successful login', async () => {
    const mockLoginResponse = {
      success: true,
      data: {
        user: { id: '123', email: 'test@example.com' },
        profile: { name: 'Test User' },
        role: 'donor',
      },
    }

    ;(bloodBridgeApi.auth.login as any).mockResolvedValue(mockLoginResponse)

    render(<AuthModal {...defaultProps} />)
    
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    })
    
    fireEvent.click(screen.getByRole('button', { name: /login/i }))

    await waitFor(() => {
      expect(bloodBridgeApi.auth.login).toHaveBeenCalledWith('test@example.com', 'password123')
      expect(mockOnSuccess).toHaveBeenCalledWith({
        id: '123',
        email: 'test@example.com',
        role: 'donor',
        access_token: '',
        profile: { name: 'Test User' },
      })
    })
  })

  test('handles login error', async () => {
    const mockLoginResponse = {
      success: false,
      error: 'Invalid credentials',
    }

    ;(bloodBridgeApi.auth.login as any).mockResolvedValue(mockLoginResponse)

    render(<AuthModal {...defaultProps} />)
    
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpassword' },
    })
    
    fireEvent.click(screen.getByRole('button', { name: /login/i }))

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
    })
  })

  test('handles donor signup', async () => {
    const mockSignupResponse = {
      success: true,
      data: {
        user: { id: '123', email: 'newdoner@example.com' },
        donor: { name: 'New Donor', blood_group: 'O+' },
      },
    }

    const mockLoginResponse = {
      success: true,
      data: {
        user: { id: '123', email: 'newdoner@example.com' },
        profile: { name: 'New Donor', blood_group: 'O+' },
        role: 'donor',
      },
    }

    ;(bloodBridgeApi.auth.registerDonor as any).mockResolvedValue(mockSignupResponse)
    ;(bloodBridgeApi.auth.login as any).mockResolvedValue(mockLoginResponse)

    render(<AuthModal {...defaultProps} mode="signup" />)
    
    // Fill in the form
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'New Donor' },
    })
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'newdoner@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    })
    fireEvent.change(screen.getByLabelText(/phone/i), {
      target: { value: '1234567890' },
    })
    fireEvent.change(screen.getByLabelText(/city/i), {
      target: { value: 'Test City' },
    })
    
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }))

    await waitFor(() => {
      expect(bloodBridgeApi.auth.registerDonor).toHaveBeenCalledWith({
        name: 'New Donor',
        email: 'newdoner@example.com',
        password: 'password123',
        phone: '1234567890',
        blood_group: 'A+', // Default value
        city: 'Test City',
        state: '',
      })
      expect(bloodBridgeApi.auth.login).toHaveBeenCalledWith('newdoner@example.com', 'password123')
      expect(mockOnSuccess).toHaveBeenCalled()
    })
  })

  test('closes modal when close button is clicked', () => {
    render(<AuthModal {...defaultProps} />)
    
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    
    expect(mockOnClose).toHaveBeenCalled()
  })
})