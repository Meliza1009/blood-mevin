import { useState, useEffect } from 'react';
import { Droplet, LogOut, Users, Hospital as HospitalIcon, Activity, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Badge } from './ui/badge';
import { projectId } from '../utils/supabase/info';
import { User as UserType } from '../App';

const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-804b8711`;

interface Hospital {
  id: string;
  name: string;
  email: string;
  reg_no: string;
  city: string;
  phone: string;
  address: string;
  verified: boolean;
  created_at: string;
}

interface Stats {
  total_donors: number;
  active_donors: number;
  total_hospitals: number;
  verified_hospitals: number;
  pending_hospitals: number;
  total_requests: number;
  active_requests: number;
  total_donations: number;
}

interface AdminDashboardProps {
  user: UserType;
  onLogout: () => void;
}

export function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'hospitals'>('overview');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([
      loadHospitals(),
      loadStats()
    ]);
    setLoading(false);
  };

  const loadHospitals = async () => {
    try {
      const response = await fetch(`${serverUrl}/admin/hospitals`, {
        headers: {
          'Authorization': `Bearer ${user.access_token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setHospitals(data);
      }
    } catch (error) {
      console.error('Error loading hospitals:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch(`${serverUrl}/admin/stats`, {
        headers: {
          'Authorization': `Bearer ${user.access_token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const approveHospital = async (hospitalId: string) => {
    try {
      const response = await fetch(`${serverUrl}/admin/hospital/${hospitalId}/approve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${user.access_token}`
        }
      });

      if (response.ok) {
        loadData();
      }
    } catch (error) {
      console.error('Error approving hospital:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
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

  const pendingHospitals = hospitals.filter(h => !h.verified);
  const verifiedHospitals = hospitals.filter(h => h.verified);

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
                <div className="text-gray-500">Admin Portal</div>
              </div>
            </div>
            <Button variant="outline" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Activity className="w-4 h-4 inline mr-2" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('hospitals')}
              className={`py-4 border-b-2 transition-colors relative ${
                activeTab === 'hospitals'
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <HospitalIcon className="w-4 h-4 inline mr-2" />
              Hospitals
              {pendingHospitals.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {pendingHospitals.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && stats && (
          <div>
            <div className="mb-6">
              <h1 className="text-gray-900 mb-2">System Overview</h1>
              <p className="text-gray-600">Platform statistics and metrics</p>
            </div>

            {/* Stats Grid */}
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Users className="w-8 h-8 text-blue-600" />
                    <TrendingUp className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="text-gray-500 mb-1">Total Donors</div>
                  <div className="text-gray-900">{stats.total_donors}</div>
                  <div className="text-green-600 mt-2">
                    {stats.active_donors} active
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <HospitalIcon className="w-8 h-8 text-red-600" />
                    <TrendingUp className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="text-gray-500 mb-1">Hospitals</div>
                  <div className="text-gray-900">{stats.total_hospitals}</div>
                  <div className="text-orange-600 mt-2">
                    {stats.pending_hospitals} pending
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Activity className="w-8 h-8 text-purple-600" />
                    <TrendingUp className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="text-gray-500 mb-1">Blood Requests</div>
                  <div className="text-gray-900">{stats.total_requests}</div>
                  <div className="text-green-600 mt-2">
                    {stats.active_requests} active
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Droplet className="w-8 h-8 text-red-600" />
                    <TrendingUp className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="text-gray-500 mb-1">Total Donations</div>
                  <div className="text-gray-900">{stats.total_donations}</div>
                  <div className="text-gray-500 mt-2">
                    Lives saved
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            {pendingHospitals.length > 0 && (
              <Card className="border-orange-200 bg-orange-50">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-gray-900 mb-1">
                        Pending Hospital Approvals
                      </div>
                      <p className="text-gray-600">
                        {pendingHospitals.length} {pendingHospitals.length === 1 ? 'hospital' : 'hospitals'} waiting for verification
                      </p>
                    </div>
                    <Button
                      onClick={() => setActiveTab('hospitals')}
                      className="bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      Review Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Platform Health */}
            <div className="mt-8">
              <h2 className="text-gray-900 mb-4">Platform Health</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <div className="text-gray-900">Donor Engagement</div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Active Donors</span>
                        <span className="text-gray-900">
                          {stats.active_donors} / {stats.total_donors}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-600 h-2 rounded-full"
                          style={{ width: `${(stats.active_donors / stats.total_donors) * 100}%` }}
                        />
                      </div>
                      <div className="text-gray-500">
                        {Math.round((stats.active_donors / stats.total_donors) * 100)}% availability rate
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="text-gray-900">Hospital Verification</div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Verified Hospitals</span>
                        <span className="text-gray-900">
                          {stats.verified_hospitals} / {stats.total_hospitals}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(stats.verified_hospitals / stats.total_hospitals) * 100}%` }}
                        />
                      </div>
                      <div className="text-gray-500">
                        {Math.round((stats.verified_hospitals / stats.total_hospitals) * 100)}% verified
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'hospitals' && (
          <div>
            <div className="mb-6">
              <h1 className="text-gray-900 mb-2">Hospital Management</h1>
              <p className="text-gray-600">Verify and manage hospital accounts</p>
            </div>

            {/* Pending Hospitals */}
            {pendingHospitals.length > 0 && (
              <div className="mb-8">
                <h2 className="text-gray-900 mb-4">
                  Pending Verification ({pendingHospitals.length})
                </h2>
                <div className="space-y-4">
                  {pendingHospitals.map((hospital) => (
                    <Card key={hospital.id} className="border-orange-200">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="text-gray-900">{hospital.name}</div>
                              <Badge className="bg-orange-100 text-orange-700">
                                <Clock className="w-3 h-3 mr-1" />
                                Pending
                              </Badge>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4 text-gray-600">
                              <div>
                                <div className="text-gray-500">Registration No</div>
                                <div>{hospital.reg_no}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">City</div>
                                <div>{hospital.city}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Email</div>
                                <div>{hospital.email}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Phone</div>
                                <div>{hospital.phone}</div>
                              </div>
                              <div className="md:col-span-2">
                                <div className="text-gray-500">Address</div>
                                <div>{hospital.address}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Registered</div>
                                <div>{formatDate(hospital.created_at)}</div>
                              </div>
                            </div>
                          </div>
                          <Button
                            className="bg-green-600 hover:bg-green-700 text-white ml-4"
                            onClick={() => approveHospital(hospital.id)}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Approve
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Verified Hospitals */}
            <div>
              <h2 className="text-gray-900 mb-4">
                Verified Hospitals ({verifiedHospitals.length})
              </h2>
              {verifiedHospitals.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <HospitalIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <div className="text-gray-600">No verified hospitals yet</div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {verifiedHospitals.map((hospital) => (
                    <Card key={hospital.id}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-3">
                          <div className="text-gray-900">{hospital.name}</div>
                          <Badge className="bg-green-100 text-green-700">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        </div>
                        <div className="space-y-2 text-gray-600">
                          <div className="flex justify-between">
                            <span className="text-gray-500">Reg. No:</span>
                            <span>{hospital.reg_no}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">City:</span>
                            <span>{hospital.city}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Phone:</span>
                            <span>{hospital.phone}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
