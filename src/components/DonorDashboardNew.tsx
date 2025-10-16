import { useState, useEffect } from 'react';
import { Droplet, LogOut, Bell, User, Activity, Heart, MapPin, Clock, Check, X, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { Textarea } from './ui/textarea';
import bloodBridgeApi, { realtimeService } from '../services/bloodBridgeApi';
import type { Donor, BloodRequest, Notification, DonorStats } from '../types';
import { AppUser } from '../App';

interface DonorDashboardProps {
  user: AppUser;
  onLogout: () => void;
}

export function DonorDashboard({ user, onLogout }: DonorDashboardProps) {
  const [profile, setProfile] = useState<Donor | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<DonorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [responseNotes, setResponseNotes] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(null);

  useEffect(() => {
    loadData();
    setupRealtimeSubscription();

    return () => {
      // Cleanup realtime subscription
      if (user.id) {
        realtimeService.unsubscribe(user.id);
      }
    };
  }, [user.id]);

  const setupRealtimeSubscription = () => {
    if (user.id) {
      realtimeService.subscribeToDonorNotifications(user.id, (payload) => {
        console.log('Real-time notification:', payload);
        if (payload.eventType === 'INSERT') {
          // Add new notification
          setNotifications(prev => [payload.new, ...prev]);
        }
        // Reload requests when new blood requests are added
        loadRequests();
      });
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadProfile(),
        loadRequests(),
        loadNotifications(),
        loadStats()
      ]);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProfile = async () => {
    if (user.profile) {
      setProfile(user.profile);
      return;
    }

    const result = await bloodBridgeApi.donor.getProfile(user.id);
    if (result.success) {
      setProfile(result.data);
    }
  };

  const loadRequests = async () => {
    if (!profile) return;
    
    const result = await bloodBridgeApi.donor.getBloodRequests(profile.blood_group, profile.city);
    if (result.success) {
      setRequests(result.data);
    }
  };

  const loadNotifications = async () => {
    const result = await bloodBridgeApi.notification.getForUser(user.id);
    if (result.success) {
      setNotifications(result.data);
    }
  };

  const loadStats = async () => {
    if (!profile) return;
    
    const result = await bloodBridgeApi.donor.getStats(profile.id);
    if (result.success) {
      setStats(result.data);
    }
  };

  const toggleAvailability = async () => {
    if (!profile) return;

    const newAvailability = !profile.availability;
    const result = await bloodBridgeApi.donor.toggleAvailability(profile.id, newAvailability);
    
    if (result.success) {
      setProfile({ ...profile, availability: newAvailability });
    }
  };

  const respondToRequest = async (requestId: string, response: 'accepted' | 'rejected') => {
    if (!profile) return;

    const result = await bloodBridgeApi.donor.respondToRequest(
      profile.id,
      requestId,
      response,
      responseNotes
    );

    if (result.success) {
      // Remove the request from the list or update its status
      setRequests(prev => prev.filter(req => req.id !== requestId));
      setSelectedRequest(null);
      setResponseNotes('');
      
      // Show success message
      alert(`Request ${response} successfully!`);
    } else {
      alert('Error: ' + result.error);
    }
  };

  const markNotificationAsRead = async (notificationId: string) => {
    const result = await bloodBridgeApi.notification.markAsRead(notificationId);
    if (result.success) {
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId 
            ? { ...notif, read: true }
            : notif
        )
      );
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const unreadNotifications = notifications.filter(n => !n.read).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet className="w-8 h-8 text-red-600" />
              <span className="text-xl font-semibold text-red-600">Blood Bridge</span>
              <Badge variant="outline" className="ml-2">Donor</Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Available</span>
                <Switch 
                  checked={profile?.availability || false}
                  onCheckedChange={toggleAvailability}
                />
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">{profile?.name}</p>
                <p className="text-xs text-gray-600">{profile?.email}</p>
              </div>
              <Button variant="outline" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Heart className="w-8 h-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900">{stats?.total_donations || 0}</p>
                  <p className="text-sm text-gray-600">Total Donations</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Activity className="w-8 h-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900">{stats?.lives_saved || 0}</p>
                  <p className="text-sm text-gray-600">Lives Saved</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Bell className="w-8 h-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900">{stats?.pending_requests || 0}</p>
                  <p className="text-sm text-gray-600">Active Requests</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Droplet className="w-8 h-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-gray-900">{profile?.blood_group}</p>
                  <p className="text-sm text-gray-600">Blood Group</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="requests" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="requests">
              Blood Requests ({requests.length})
            </TabsTrigger>
            <TabsTrigger value="notifications">
              Notifications {unreadNotifications > 0 && `(${unreadNotifications})`}
            </TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Blood Requests Tab */}
          <TabsContent value="requests" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Available Blood Requests</CardTitle>
                <p className="text-sm text-gray-600">
                  Showing {requests.length} active requests for {profile?.blood_group} blood type in {profile?.city}
                </p>
              </CardHeader>
              <CardContent>
                {requests.length === 0 ? (
                  <div className="text-center py-8">
                    <Heart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No active blood requests for your blood type</p>
                    <p className="text-sm text-gray-500 mt-2">We'll notify you when new requests are available</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {requests.map((request) => (
                      <Card key={request.id} className="border-l-4 border-l-red-500">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge className={getUrgencyColor(request.urgency_level)}>
                                  {request.urgency_level.toUpperCase()}
                                </Badge>
                                <span className="text-sm text-gray-600">
                                  {request.units_needed} units needed
                                </span>
                              </div>
                              
                              <h3 className="font-semibold text-gray-900 mb-1">
                                {request.hospital?.name || 'Unknown Hospital'}
                              </h3>
                              
                              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                <div className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4" />
                                  {request.hospital?.city || 'Unknown City'}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {new Date(request.created_at).toLocaleDateString()}
                                </div>
                              </div>
                              
                              {request.medical_condition && (
                                <p className="text-sm text-gray-700 mb-2">
                                  <strong>Condition:</strong> {request.medical_condition}
                                </p>
                              )}
                              
                              {request.notes && (
                                <p className="text-sm text-gray-600">{request.notes}</p>
                              )}
                            </div>
                            
                            <div className="flex gap-2 ml-4">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button 
                                    size="sm" 
                                    className="bg-green-600 hover:bg-green-700"
                                    onClick={() => setSelectedRequest(request)}
                                  >
                                    <Check className="w-4 h-4 mr-2" />
                                    Accept
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Accept Blood Donation Request</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to accept this blood donation request? 
                                      The hospital will be notified and you'll be contacted for scheduling.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <div className="space-y-2">
                                    <label className="text-sm font-medium">Additional Notes (Optional)</label>
                                    <Textarea
                                      placeholder="Any additional information or preferred timing..."
                                      value={responseNotes}
                                      onChange={(e) => setResponseNotes(e.target.value)}
                                    />
                                  </div>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction 
                                      onClick={() => selectedRequest && respondToRequest(selectedRequest.id, 'accepted')}
                                      className="bg-green-600 hover:bg-green-700"
                                    >
                                      Confirm Accept
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                              
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => respondToRequest(request.id, 'rejected')}
                              >
                                <X className="w-4 h-4 mr-2" />
                                Skip
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                {notifications.length === 0 ? (
                  <div className="text-center py-8">
                    <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">No notifications yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 rounded-lg border ${
                          notification.read ? 'bg-white' : 'bg-blue-50 border-blue-200'
                        }`}
                        onClick={() => !notification.read && markNotificationAsRead(notification.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{notification.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                            <p className="text-xs text-gray-500 mt-2">
                              {new Date(notification.created_at).toLocaleString()}
                            </p>
                          </div>
                          {!notification.read && (
                            <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Donor Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Full Name</label>
                    <p className="mt-1 text-gray-900">{profile?.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Email</label>
                    <p className="mt-1 text-gray-900">{profile?.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Phone</label>
                    <p className="mt-1 text-gray-900">{profile?.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Blood Group</label>
                    <p className="mt-1 text-gray-900">{profile?.blood_group}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">City</label>
                    <p className="mt-1 text-gray-900">{profile?.city}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Availability Status</label>
                    <p className="mt-1">
                      <Badge variant={profile?.availability ? "default" : "secondary"}>
                        {profile?.availability ? "Available" : "Not Available"}
                      </Badge>
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Total Donations</label>
                    <p className="mt-1 text-gray-900">{profile?.total_donations}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Last Donation</label>
                    <p className="mt-1 text-gray-900">
                      {profile?.last_donation_date 
                        ? new Date(profile.last_donation_date).toLocaleDateString()
                        : 'Never'
                      }
                    </p>
                  </div>
                </div>
                
                <div className="pt-4 border-t">
                  <Button variant="outline">Edit Profile</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}