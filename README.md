
# 🩸 Blood Bridge - Real-Time Blood Donation Management Platform

Blood Bridge is a comprehensive web platform that connects hospitals with voluntary blood donors in real-time, facilitating efficient blood donation management with a focus on speed, trust, and transparency.

## 🌟 Features

### For Donors
- **Easy Registration** - Sign up with blood group and location information
- **Real-Time Notifications** - Get instantly notified when your blood type is needed
- **Smart Matching** - Automatic matching based on blood type and location
- **Request Management** - Accept or decline blood donation requests
- **Donation History** - Track your donation history and impact
- **Availability Toggle** - Control when you're available to donate

### For Hospitals
- **Verified Accounts** - Admin-approved hospital registration system
- **Urgent Requests** - Post blood requests with urgency levels
- **Donor Responses** - View and manage donor responses to requests
- **Request Tracking** - Monitor active and completed blood requests
- **Real-Time Updates** - Get notified when donors respond to requests

### For Administrators
- **Hospital Verification** - Approve or reject hospital registrations
- **System Monitoring** - View comprehensive system statistics
- **User Management** - Manage donors, hospitals, and admins
- **Analytics Dashboard** - Track donations, requests, and system health

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Supabase account (free tier available)

### Installation

1. **Install Dependencies**
```bash
npm install
```

2. **Set Up Supabase**
   - Create a new project at [supabase.com](https://supabase.com)
   - Update your project URL and API key in `src/utils/supabase/info.tsx`
   - Run the database schema in Supabase SQL Editor:
     ```sql
     -- Copy and run database/schema.sql
     -- Optionally run database/sample_data.sql for test data
     ```

3. **Start Development Server**
```bash
npm run dev
```

Visit `http://localhost:5173` to see Blood Bridge in action!

## 🏗️ Technical Architecture

### Frontend Stack
- **React 18** with TypeScript for type safety
- **Vite** for fast development and building
- **Tailwind CSS** for responsive styling
- **Radix UI** for accessible component primitives
- **Lucide React** for beautiful icons

### Backend & Database
- **Supabase** for backend-as-a-service
- **PostgreSQL** for reliable data storage
- **Row Level Security (RLS)** for data protection
- **Real-time Subscriptions** for live updates
- **JWT Authentication** for secure access

## 🔧 Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run test` - Run test suite
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Run tests with coverage report

### API Service Layer
All backend communication is handled through the `bloodBridgeApi` service:

```typescript
// Authentication
await bloodBridgeApi.auth.login(email, password)
await bloodBridgeApi.auth.registerDonor(donorData)

// Donor operations
await bloodBridgeApi.donor.getBloodRequests(bloodGroup, city)
await bloodBridgeApi.donor.respondToRequest(donorId, requestId, 'accepted')

// Hospital operations
await bloodBridgeApi.hospital.createBloodRequest(hospitalId, requestData)
await bloodBridgeApi.hospital.getBloodRequests(hospitalId)
```

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test:coverage
```

## 📊 Database Schema

### Core Tables
- **donors** - Donor profiles with blood group and availability
- **hospitals** - Hospital information and verification status  
- **blood_requests** - Active blood requests with urgency levels
- **donations** - Donation records and scheduling
- **notifications** - Real-time notification system
- **admins** - System administrator accounts

## 📚 Documentation

- **[Development Guide](DEVELOPMENT_GUIDE.md)** - Comprehensive setup and development instructions
- **[Database Schema](database/schema.sql)** - Complete database structure
- **[Sample Data](database/sample_data.sql)** - Test data for development
- **[Figma Design](https://www.figma.com/design/RsVZJWsIdBfaBLtGclVZ5d/Blood-Bridge-UI-Design)** - Original UI design

## 🙏 Acknowledgments

- **Figma + Anima AI tools** for initial UI design and export
- **GitHub Copilot** for development assistance
- **Supabase** for backend infrastructure

---

**Blood Bridge** - Connecting Lives Through Technology 🩸❤️  