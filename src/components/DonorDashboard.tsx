import { useState, useEffect } from 'react';
import { Droplet, LogOut, Bell, User, Activity, Heart, MapPin, Clock } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { User as UserType } from '../App';

const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-804b8711`;

interface DonorProfile {
  name: string;
  email: string;
  blood_group: string;
  city: string;
  phone: string;
  availability: boolean;
}

interface BloodRequest {
  id: string;
  blood_group: string;
  units: number;
  urgency: string;
  notes: string;
  hospital_name: string;
  hospital_city: string;
  created_at: string;
}

interface Notification {
  id: string;
  message: string;
  read: boolean;
  created_at: string;
}

interface DonorDashboardProps {
  user: UserType;
  onLogout: () => void;
}

export function DonorDashboard({ user, onLogout }: DonorDashboardProps) {
  const [profile, setProfile] = useState<DonorProfile | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'requests' | 'profile' | 'notifications'>('requests');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([
      loadProfile(),
      loadRequests(),
      loadNotifications()
    ]);
    setLoading(false);
  };

  const loadProfile = async () => {
    try {
      const response = await fetch(`${serverUrl}/donor/profile`, {
        headers: {
          'Authorization': `Bearer ${user.access_token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setProfile(data);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadRequests = async () => {
    try {
      const response = await fetch(`${serverUrl}/donor/requests`, {
        headers: {
          'Authorization': `Bearer ${user.access_token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setRequests(data);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
    }
  };

  const loadNotifications = async () => {
    try {
      const response = await fetch(`${serverUrl}/notifications`, {
        headers: {
          'Authorization': `Bearer ${user.access_token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const toggleAvailability = async (newAvailability: boolean) => {
    try {
      const response = await fetch(`${serverUrl}/donor/availability`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.access_token}`
        },
        body: JSON.stringify({ availability: newAvailability })
      });

      if (response.ok) {
        setProfile(prev => prev ? { ...prev, availability: newAvailability } : null);
      }
    } catch (error) {
      console.error('Error updating availability:', error);
    }
  };

  const acceptRequest = async (requestId: string) => {
    try {
      const response = await fetch(`${serverUrl}/donor/accept-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.access_token}`
        },
        body: JSON.stringify({ requestId })
      });

      if (response.ok) {
        alert('Request accepted! The hospital will contact you soon.');
        loadRequests();
      }
    } catch (error) {
      console.error('Error accepting request:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'urgent': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Droplet className="w-12 h-12 text-red-600 mx-auto mb-4 animate-pulse" />
          <div className="text-gray-600">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet className="w-8 h-8 text-red-600" />
              <div>
                <span className="text-red-600">Blood Bridge</span>
                <div className="text-gray-500">Donor Portal</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-600">Available</span>
                <Switch
                  checked={profile?.availability ?? false}
                  onCheckedChange={toggleAvailability}
                />
              </div>
              <Button variant="outline" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab('requests')}
              className={`py-4 border-b-2 transition-colors ${
                activeTab === 'requests'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Activity className="w-4 h-4 inline mr-2" />
              Blood Requests
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`py-4 border-b-2 transition-colors ${
                activeTab === 'profile'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <User className="w-4 h-4 inline mr-2" />
              Profile
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={`py-4 border-b-2 transition-colors relative ${
                activeTab === 'notifications'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Bell className="w-4 h-4 inline mr-2" />
              Notifications
              {notifications.filter(n => !n.read).length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'requests' && (
          <div>
            <div className="mb-6">
              <h1 className="text-gray-900 mb-2">Blood Requests</h1>
              <p className="text-gray-600">
                Requests matching your blood type ({profile?.blood_group})
              </p>
            </div>

            {requests.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Heart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <div className="text-gray-600 mb-2">No active requests</div>
                  <p className="text-gray-500">
                    We'll notify you when hospitals need your blood type
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {requests.map((request) => (
                  <Card key={request.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <div className="text-gray-900">{request.hospital_name}</div>
                            <Badge className={getUrgencyColor(request.urgency)}>
                              {request.urgency}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {request.hospital_city}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {formatDate(request.created_at)}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-red-600 mb-1">
                            {request.blood_group}
                          </div>
                          <div className="text-gray-500">
                            {request.units} {request.units === 1 ? 'unit' : 'units'}
                          </div>
                        </div>
                      </div>

                      {request.notes && (
                        <p className="text-gray-600 mb-4 p-3 bg-gray-50 rounded-lg">
                          {request.notes}
                        </p>
                      )}

                      <Button
                        className="w-full bg-red-600 hover:bg-red-700 text-white"
                        onClick={() => acceptRequest(request.id)}
                      >
                        Accept Request
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && profile && (
          <div>
            <div className="mb-6">
              <h1 className="text-gray-900 mb-2">Donor Profile</h1>
              <p className="text-gray-600">Your information and donation status</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div className="text-gray-900">Personal Information</div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="text-gray-500 mb-1">Full Name</div>
                    <div className="text-gray-900">{profile.name}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Email</div>
                    <div className="text-gray-900">{profile.email}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Phone</div>
                    <div className="text-gray-900">{profile.phone}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">City</div>
                    <div className="text-gray-900">{profile.city}</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="text-gray-900">Blood Information</div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="text-gray-500 mb-1">Blood Group</div>
                    <div className="text-red-600">
                      {profile.blood_group}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Availability Status</div>
                    <Badge className={profile.availability ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                      {profile.availability ? 'Available' : 'Not Available'}
                    </Badge>
                  </div>
                  <div className="pt-4">
                    <p className="text-gray-600">
                      Toggle your availability in the header to control when you receive blood request notifications.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div>
            <div className="mb-6">
              <h1 className="text-gray-900 mb-2">Notifications</h1>
              <p className="text-gray-600">Stay updated with your donation activities</p>
            </div>

            {notifications.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <div className="text-gray-600 mb-2">No notifications</div>
                  <p className="text-gray-500">
                    You'll see updates about your donations here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <Card key={notification.id} className={!notification.read ? 'bg-red-50 border-red-100' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-gray-900">{notification.message}</p>
                          <div className="text-gray-500 mt-1">
                            {formatDate(notification.created_at)}
                          </div>
                        </div>
                        {!notification.read && (
                          <Badge className="bg-red-600 text-white">New</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
