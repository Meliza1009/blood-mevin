import { useState, useEffect } from 'react';
import { Droplet, LogOut, Plus, Hospital as HospitalIcon, Activity, User, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { projectId } from '../utils/supabase/info';
import { User as UserType } from '../App';

const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-804b8711`;

interface HospitalProfile {
  name: string;
  email: string;
  reg_no: string;
  city: string;
  phone: string;
  address: string;
  verified: boolean;
}

interface BloodRequest {
  id: string;
  blood_group: string;
  units: number;
  urgency: string;
  notes: string;
  status: string;
  created_at: string;
  donations: Donation[];
}

interface Donation {
  id: string;
  donor_name: string;
  donor_phone: string;
  date: string;
  status: string;
}

interface HospitalDashboardProps {
  user: UserType;
  onLogout: () => void;
}

export function HospitalDashboard({ user, onLogout }: HospitalDashboardProps) {
  const [profile, setProfile] = useState<HospitalProfile | null>(null);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'requests' | 'create' | 'profile'>('requests');
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  // Form state
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [units, setUnits] = useState('1');
  const [urgency, setUrgency] = useState('normal');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([
      loadProfile(),
      loadRequests()
    ]);
    setLoading(false);
  };

  const loadProfile = async () => {
    try {
      const response = await fetch(`${serverUrl}/hospital/profile`, {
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
      const response = await fetch(`${serverUrl}/hospital/requests`, {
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

  const createRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      const response = await fetch(`${serverUrl}/hospital/create-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.access_token}`
        },
        body: JSON.stringify({
          bloodGroup,
          units: parseInt(units),
          urgency,
          notes
        })
      });

      if (response.ok) {
        setShowCreateDialog(false);
        setBloodGroup('A+');
        setUnits('1');
        setUrgency('normal');
        setNotes('');
        loadRequests();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to create request');
      }
    } catch (error) {
      console.error('Error creating request:', error);
      alert('Failed to create request');
    } finally {
      setCreating(false);
    }
  };

  const updateRequestStatus = async (requestId: string, status: string) => {
    try {
      const response = await fetch(`${serverUrl}/hospital/request/${requestId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.access_token}`
        },
        body: JSON.stringify({ status })
      });

      if (response.ok) {
        loadRequests();
      }
    } catch (error) {
      console.error('Error updating request status:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      case 'urgent': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700 border-green-200';
      case 'completed': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700';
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

  if (!profile?.verified) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <Clock className="w-16 h-16 text-orange-500 mx-auto mb-4" />
            <h2 className="text-gray-900 mb-2">Pending Verification</h2>
            <p className="text-gray-600 mb-6">
              Your hospital registration is awaiting admin approval. You'll be notified once verified.
            </p>
            <Button variant="outline" onClick={onLogout}>
              Logout
            </Button>
          </CardContent>
        </Card>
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
                <div className="text-gray-500">Hospital Portal</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button className="bg-red-600 hover:bg-red-700 text-white">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Request
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Blood Request</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={createRequest} className="space-y-4">
                    <div>
                      <Label htmlFor="bloodGroup">Blood Group</Label>
                      <Select value={bloodGroup} onValueChange={setBloodGroup}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="A+">A+</SelectItem>
                          <SelectItem value="A-">A-</SelectItem>
                          <SelectItem value="B+">B+</SelectItem>
                          <SelectItem value="B-">B-</SelectItem>
                          <SelectItem value="AB+">AB+</SelectItem>
                          <SelectItem value="AB-">AB-</SelectItem>
                          <SelectItem value="O+">O+</SelectItem>
                          <SelectItem value="O-">O-</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="units">Units Required</Label>
                      <Input
                        id="units"
                        type="number"
                        value={units}
                        onChange={(e) => setUnits(e.target.value)}
                        min="1"
                        max="10"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="urgency">Urgency Level</Label>
                      <Select value={urgency} onValueChange={setUrgency}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="notes">Additional Notes</Label>
                      <Textarea
                        id="notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Patient details, special requirements, etc."
                        rows={3}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                      disabled={creating}
                    >
                      {creating ? 'Creating...' : 'Create Request'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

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
              My Requests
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
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'requests' && (
          <div>
            <div className="mb-6">
              <h1 className="text-gray-900 mb-2">Blood Requests</h1>
              <p className="text-gray-600">Manage your hospital's blood requests</p>
            </div>

            {requests.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <HospitalIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <div className="text-gray-600 mb-2">No requests yet</div>
                  <p className="text-gray-500 mb-4">
                    Create your first blood request to start receiving donor responses
                  </p>
                  <Button
                    className="bg-red-600 hover:bg-red-700 text-white"
                    onClick={() => setShowCreateDialog(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Request
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {requests.map((request) => (
                  <Card key={request.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <div className="text-gray-900">
                              Blood Request
                            </div>
                            <Badge className={getUrgencyColor(request.urgency)}>
                              {request.urgency}
                            </Badge>
                            <Badge className={getStatusColor(request.status)}>
                              {request.status}
                            </Badge>
                          </div>
                          <div className="text-gray-500">
                            Created: {formatDate(request.created_at)}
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
                        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                          <div className="text-gray-500 mb-1">Notes:</div>
                          <p className="text-gray-700">{request.notes}</p>
                        </div>
                      )}

                      {request.donations.length > 0 && (
                        <div className="mb-4">
                          <div className="text-gray-900 mb-2">
                            Donor Responses ({request.donations.length})
                          </div>
                          <div className="space-y-2">
                            {request.donations.map((donation) => (
                              <div
                                key={donation.id}
                                className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg"
                              >
                                <div>
                                  <div className="text-gray-900">{donation.donor_name}</div>
                                  <div className="text-gray-600">{donation.donor_phone}</div>
                                </div>
                                <div className="text-gray-500">
                                  {new Date(donation.date).toLocaleDateString()}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {request.status === 'active' && (
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => updateRequestStatus(request.id, 'completed')}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Mark Complete
                          </Button>
                          <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => updateRequestStatus(request.id, 'cancelled')}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Cancel
                          </Button>
                        </div>
                      )}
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
              <h1 className="text-gray-900 mb-2">Hospital Profile</h1>
              <p className="text-gray-600">Your hospital information</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div className="text-gray-900">Hospital Details</div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="text-gray-500 mb-1">Hospital Name</div>
                    <div className="text-gray-900">{profile.name}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Registration Number</div>
                    <div className="text-gray-900">{profile.reg_no}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">City</div>
                    <div className="text-gray-900">{profile.city}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Address</div>
                    <div className="text-gray-900">{profile.address}</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="text-gray-900">Contact Information</div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="text-gray-500 mb-1">Email</div>
                    <div className="text-gray-900">{profile.email}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Phone</div>
                    <div className="text-gray-900">{profile.phone}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 mb-1">Verification Status</div>
                    <Badge className="bg-green-100 text-green-700">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Verified
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
