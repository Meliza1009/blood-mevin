import { Droplet, Heart, Hospital, Shield, Users, Activity } from 'lucide-react';
import { UserRole } from '../App';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';

interface LandingPageProps {
  onAuth: (role: UserRole, mode: 'login' | 'signup') => void;
}

export function LandingPage({ onAuth }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      {/* Header */}
      <header className="border-b bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplet className="w-8 h-8 text-red-600" />
              <span className="text-red-600">Blood Bridge</span>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => onAuth('donor', 'login')}>
                Login
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-block bg-red-100 text-red-600 px-4 py-2 rounded-full mb-6">
              Real-Time Blood Donation Platform
            </div>
            <h1 className="text-red-600 mb-6">
              Connecting Lives Through Blood Donation
            </h1>
            <p className="text-gray-600 mb-8">
              Blood Bridge is a revolutionary platform that connects hospitals with voluntary blood donors in real-time. 
              Save lives by bridging the gap between those who need blood and those who can donate.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button 
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={() => onAuth('donor', 'signup')}
              >
                Become a Donor
              </Button>
              <Button 
                variant="outline"
                onClick={() => onAuth('hospital', 'signup')}
              >
                Register Hospital
              </Button>
            </div>
          </div>
          <div className="relative">
            <img 
              src="https://images.unsplash.com/photo-1697192156499-d85cfe1452c0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwYmxvb2QlMjBkb25hdGlvbnxlbnwxfHx8fDE3NjA1MzcwNzN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
              alt="Blood Donation"
              className="rounded-2xl shadow-2xl"
            />
            <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-xl shadow-xl">
              <div className="flex items-center gap-4">
                <div className="bg-red-100 p-3 rounded-full">
                  <Heart className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <div className="text-gray-600">Lives Saved</div>
                  <div className="text-red-600">1000+</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-gray-900 mb-4">How Blood Bridge Works</h2>
            <p className="text-gray-600">
              A seamless platform connecting three key stakeholders
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-red-200 hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="bg-red-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-red-600" />
                </div>
                <h3 className="text-gray-900 mb-2">For Donors</h3>
                <p className="text-gray-600 mb-4">
                  Register once, get notified when your blood type is needed. Accept or reject requests based on your availability.
                </p>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => onAuth('donor', 'signup')}
                >
                  Register as Donor
                </Button>
              </CardContent>
            </Card>

            <Card className="border-red-200 hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="bg-red-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                  <Hospital className="w-6 h-6 text-red-600" />
                </div>
                <h3 className="text-gray-900 mb-2">For Hospitals</h3>
                <p className="text-gray-600 mb-4">
                  Post urgent blood requests instantly. Get matched with compatible donors in your area within minutes.
                </p>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => onAuth('hospital', 'signup')}
                >
                  Register Hospital
                </Button>
              </CardContent>
            </Card>

            <Card className="border-red-200 hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="bg-red-100 w-12 h-12 rounded-full flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-red-600" />
                </div>
                <h3 className="text-gray-900 mb-2">Admin Oversight</h3>
                <p className="text-gray-600 mb-4">
                  Verify hospitals, monitor activities, and ensure platform integrity with comprehensive admin tools.
                </p>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => onAuth('admin', 'signup')}
                >
                  Admin Access
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-red-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="mb-2">5000+</div>
              <div className="text-red-100">Active Donors</div>
            </div>
            <div>
              <div className="mb-2">250+</div>
              <div className="text-red-100">Registered Hospitals</div>
            </div>
            <div>
              <div className="mb-2">1000+</div>
              <div className="text-red-100">Lives Saved</div>
            </div>
            <div>
              <div className="mb-2">24/7</div>
              <div className="text-red-100">Real-Time Matching</div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <img 
              src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxoZWFsdGhjYXJlJTIwcHJvZmVzc2lvbmFsfGVufDF8fHx8MTc2MDU2ODE5NHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
              alt="Healthcare"
              className="rounded-2xl shadow-xl"
            />
            <div>
              <h2 className="text-gray-900 mb-6">Why Choose Blood Bridge?</h2>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="bg-red-100 p-2 rounded-lg h-fit">
                    <Activity className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <div className="text-gray-900 mb-1">Real-Time Notifications</div>
                    <p className="text-gray-600">
                      Instant alerts when hospitals need your blood type
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="bg-red-100 p-2 rounded-lg h-fit">
                    <Shield className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <div className="text-gray-900 mb-1">Verified Hospitals</div>
                    <p className="text-gray-600">
                      All hospitals are verified by admin for security
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="bg-red-100 p-2 rounded-lg h-fit">
                    <Heart className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <div className="text-gray-900 mb-1">Flexible Availability</div>
                    <p className="text-gray-600">
                      Toggle your availability status anytime
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="bg-red-100 p-2 rounded-lg h-fit">
                    <Users className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <div className="text-gray-900 mb-1">Community Impact</div>
                    <p className="text-gray-600">
                      Track your donations and lives saved
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-red-600 to-red-700 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-white mb-4">Ready to Save Lives?</h2>
          <p className="mb-8 text-red-100">
            Join thousands of donors making a difference every day
          </p>
          <Button 
            size="lg"
            className="bg-white text-red-600 hover:bg-gray-100"
            onClick={() => onAuth('donor', 'signup')}
          >
            Get Started Now
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Droplet className="w-6 h-6 text-red-600" />
                <span>Blood Bridge</span>
              </div>
              <p className="text-gray-400">
                Connecting lives through real-time blood donation management
              </p>
            </div>
            <div>
              <div className="text-gray-400 mb-4">For Donors</div>
              <div className="space-y-2 text-gray-500">
                <div>How It Works</div>
                <div>Register</div>
                <div>Track Donations</div>
              </div>
            </div>
            <div>
              <div className="text-gray-400 mb-4">For Hospitals</div>
              <div className="space-y-2 text-gray-500">
                <div>Request Blood</div>
                <div>Manage Requests</div>
                <div>Verification</div>
              </div>
            </div>
            <div>
              <div className="text-gray-400 mb-4">Contact</div>
              <div className="space-y-2 text-gray-500">
                <div>support@bloodbridge.com</div>
                <div>1-800-DONATE</div>
                <div>24/7 Emergency</div>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-500">
            © 2025 Blood Bridge. All rights reserved. Built by Mevin Benty
          </div>
        </div>
      </footer>
    </div>
  );
}
