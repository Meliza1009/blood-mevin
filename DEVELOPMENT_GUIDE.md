# Blood Bridge - Development Setup & Usage Guide

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or later)
- npm or yarn
- Supabase account

### Installation

1. **Clone and Install Dependencies**
```bash
cd "Blood Bridge UI Design"
npm install
```

2. **Set up Supabase Database**
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Run the scripts in order:
     1. `database/schema.sql` - Creates all tables and policies
     2. `database/sample_data.sql` - Adds test data (optional)

3. **Configure Authentication**
   - In Supabase Dashboard → Authentication → Settings
   - Enable Email/Password authentication
   - Optionally enable other providers

4. **Start Development Server**
```bash
npm run dev
```

Visit `http://localhost:5173` to see the application.

## 🏗️ Project Architecture

### Frontend Structure
```
src/
├── components/          # React components
│   ├── ui/             # Reusable UI components (Radix UI)
│   ├── LandingPage.tsx # Marketing page
│   ├── AuthModal.tsx   # Login/Registration modal
│   ├── DonorDashboard.tsx
│   ├── HospitalDashboard.tsx
│   └── AdminDashboard.tsx
├── services/           # API service layer
│   └── bloodBridgeApi.ts
├── types/             # TypeScript type definitions
│   └── index.ts
├── lib/               # Utility libraries
│   └── supabase.ts    # Supabase client config
└── utils/             # Helper functions
```

### Database Schema
- **donors** - Donor profiles and blood group info
- **hospitals** - Hospital registrations and verification
- **blood_requests** - Active blood requests from hospitals
- **donations** - Donation records and scheduling
- **notifications** - Real-time notifications system
- **admins** - Admin users and permissions

## 🔐 Authentication Flow

### User Registration
1. User selects role (Donor/Hospital/Admin)
2. Fills registration form with role-specific fields
3. Creates Supabase Auth user with metadata
4. Creates profile record in appropriate table
5. Hospital accounts require admin verification

### User Login
1. Email/password authentication via Supabase
2. Retrieve user role from metadata
3. Load user profile based on role
4. Redirect to appropriate dashboard

## 📱 Features Implementation

### For Donors
- ✅ Registration with blood group and location
- ✅ View available blood requests matching their type
- ✅ Accept/reject blood requests with notes
- ✅ Toggle availability status
- ✅ Real-time notifications for new requests
- ✅ View donation history and statistics
- 🔄 Profile management
- 🔄 Location-based matching

### For Hospitals
- ✅ Registration with verification process
- ✅ Create urgent blood requests
- ✅ Manage active requests
- ✅ View donor responses
- 🔄 Inventory management
- 🔄 Reporting and analytics

### For Admins
- ✅ Approve/reject hospital registrations
- ✅ Monitor system statistics
- 🔄 User management
- 🔄 System configuration
- 🔄 Advanced analytics

## 🔧 API Service Layer

### Authentication Services (`bloodBridgeApi.auth`)
- `registerDonor(data)` - Donor registration
- `registerHospital(data)` - Hospital registration  
- `login(email, password)` - User login
- `logout()` - User logout
- `getSession()` - Current session check

### Donor Services (`bloodBridgeApi.donor`)
- `getProfile(userId)` - Get donor profile
- `updateProfile(donorId, updates)` - Update profile
- `toggleAvailability(donorId, status)` - Toggle availability
- `getBloodRequests(bloodGroup, city)` - Get matching requests
- `respondToRequest(donorId, requestId, response)` - Accept/reject request
- `getStats(donorId)` - Get donation statistics

### Hospital Services (`bloodBridgeApi.hospital`)
- `getProfile(userId)` - Get hospital profile
- `createBloodRequest(hospitalId, data)` - Create new request
- `getBloodRequests(hospitalId)` - Get hospital's requests
- `updateRequestStatus(requestId, status)` - Update request

### Real-time Services (`bloodBridgeApi.realtime`)
- `subscribeToDonorNotifications()` - Subscribe to notifications
- `subscribeToBloodRequests()` - Subscribe to new requests
- `unsubscribe()` - Clean up subscriptions

## 🧪 Testing Strategy

### Unit Testing (To Implement)
```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
```

Example test structure:
```typescript
// src/tests/components/DonorDashboard.test.tsx
import { render, screen } from '@testing-library/react'
import { DonorDashboard } from '../components/DonorDashboard'

test('renders donor dashboard with profile info', () => {
  const mockUser = {
    id: '123',
    email: 'donor@test.com',
    role: 'donor',
    profile: { name: 'John Doe', blood_group: 'O+' }
  }
  
  render(<DonorDashboard user={mockUser} onLogout={() => {}} />)
  expect(screen.getByText('John Doe')).toBeInTheDocument()
})
```

### API Testing
Test the service layer with Supabase:
```typescript
// src/tests/services/api.test.ts
import bloodBridgeApi from '../services/bloodBridgeApi'

test('donor registration creates user and profile', async () => {
  const donorData = {
    name: 'Test Donor',
    email: 'test@example.com',
    password: 'password123',
    phone: '1234567890',
    blood_group: 'O+',
    city: 'Test City'
  }
  
  const result = await bloodBridgeApi.auth.registerDonor(donorData)
  expect(result.success).toBe(true)
  expect(result.data.donor.name).toBe('Test Donor')
})
```

## 🔄 Real-time Features

### Setup Real-time Subscriptions
```typescript
// Subscribe to blood request notifications
useEffect(() => {
  const subscription = realtimeService.subscribeToDonorNotifications(
    userId, 
    (payload) => {
      // Handle new notification
      setNotifications(prev => [payload.new, ...prev])
    }
  )
  
  return () => realtimeService.unsubscribe(subscription)
}, [userId])
```

### Database Triggers
The database includes triggers that automatically:
- Notify matching donors when new blood requests are created
- Update timestamps on record modifications
- Maintain data consistency with foreign key constraints

## 📊 Performance Optimization

### Implemented Optimizations
- **Database Indexing** - All frequently queried columns have indexes
- **Row Level Security** - Supabase RLS policies for data security
- **Real-time Subscriptions** - Efficient WebSocket connections
- **Component Lazy Loading** - Dynamic imports for dashboard components

### Recommended Optimizations
- **Caching** - Implement React Query for API response caching
- **Pagination** - Add pagination for large data sets
- **Image Optimization** - Use WebP format for images
- **Bundle Splitting** - Code splitting for different user roles

## 🚀 Deployment

### Frontend Deployment (Vercel/Netlify)
```bash
npm run build
# Deploy dist/ folder to your preferred hosting
```

### Environment Variables
Create `.env.local`:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Database Migration
1. Export production data from existing system
2. Transform to match Blood Bridge schema
3. Run migration scripts in Supabase
4. Update DNS and go live

## 🔒 Security Considerations

### Implemented Security
- **Row Level Security** - Database-level access control
- **Input Validation** - Form validation and sanitization  
- **Authentication** - Secure JWT tokens via Supabase
- **HTTPS Only** - All API calls use encrypted connections

### Additional Security Measures
- **Rate Limiting** - Implement API rate limiting
- **CAPTCHA** - Add CAPTCHA for registration forms
- **Audit Logging** - Log all critical operations
- **Data Encryption** - Encrypt sensitive personal information

## 📈 Monitoring & Analytics

### Built-in Monitoring
- Supabase provides built-in database monitoring
- Real-time API usage statistics
- Authentication event logging

### Recommended Addition
- **Error Tracking** - Integrate Sentry for error monitoring
- **Analytics** - Add Google Analytics or similar
- **Performance Monitoring** - Implement APM tools
- **Uptime Monitoring** - Set up health check endpoints

## 🤝 Contributing

### Development Workflow
1. Create feature branch from main
2. Implement feature with tests
3. Update documentation
4. Create pull request
5. Code review and merge

### Code Style Guidelines
- Use TypeScript for type safety
- Follow ESLint and Prettier configurations
- Write descriptive component and function names
- Add JSDoc comments for complex functions

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Radix UI Components](https://www.radix-ui.com/docs)
- [Tailwind CSS Utility Classes](https://tailwindcss.com/docs)
- [React Hook Form](https://react-hook-form.com/docs)
- [Lucide React Icons](https://lucide.dev/icons)

---

## 🆘 Troubleshooting

### Common Issues

1. **Supabase Connection Errors**
   - Verify project URL and API keys
   - Check Supabase project status
   - Ensure RLS policies are correctly set

2. **Authentication Issues**
   - Confirm email/password auth is enabled
   - Check user metadata configuration
   - Verify redirect URLs in Supabase settings

3. **Real-time Not Working**
   - Enable Realtime in Supabase project settings
   - Check WebSocket connection in browser dev tools
   - Verify subscription setup in component

4. **Database Permission Errors**
   - Review RLS policies in Supabase
   - Ensure user has correct role metadata
   - Check foreign key constraints

### Getting Help
- Check browser console for error messages
- Review Supabase logs in project dashboard
- Use React Developer Tools for component debugging
- Check network tab for API request/response details