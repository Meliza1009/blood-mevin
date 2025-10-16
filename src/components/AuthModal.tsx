import { useState } from 'react';
import { X, Droplet, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import bloodBridgeApi from '../services/bloodBridgeApi';
import { UserRole, BloodGroup } from '../types';
import { AppUser } from '../App';

interface AuthModalProps {
  role: UserRole;
  mode: 'login' | 'signup';
  onClose: () => void;
  onSuccess: (user: AppUser) => void;
}

export function AuthModal({ role, mode, onClose, onSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(mode === 'login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [city, setCity] = useState('');
  const [age, setAge] = useState('');
  const [regNo, setRegNo] = useState('');
  const [address, setAddress] = useState('');
  const [secretKey, setSecretKey] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Login using Blood Bridge API
        const result = await bloodBridgeApi.auth.login(email, password);

        if (!result.success) {
          throw new Error(result.error || 'Login failed');
        }

        const loginData = result.data!;
        const userRole = loginData.role || role;

        if (userRole !== role) {
          throw new Error(`Invalid credentials for ${role} login`);
        }

        onSuccess({
          id: loginData.user.id,
          email: loginData.user.email || '',
          role: userRole,
          access_token: '',
          profile: loginData.profile
        });
      } else {
        // Signup using Blood Bridge API
        let result;

        if (role === 'donor') {
          result = await bloodBridgeApi.auth.registerDonor({
            name,
            email,
            password,
            phone,
            blood_group: bloodGroup as BloodGroup,
            city,
            state: '' // You might want to add state field
          });
        } else if (role === 'hospital') {
          result = await bloodBridgeApi.auth.registerHospital({
            name,
            email,
            password,
            phone,
            registration_number: regNo,
            address,
            city,
            state: '' // You might want to add state field
          });
        } else {
          throw new Error('Admin signup not implemented yet');
        }

        if (!result.success) {
          throw new Error(result.error || 'Signup failed');
        }

        // Signup successful - automatically login the user
        const signupData = result.data!;
        const profile = role === 'donor' ? (signupData as any).donor : (signupData as any).hospital;
        
        onSuccess({
          id: signupData.user.id,
          email: signupData.user.email || email,
          role: role,
          access_token: '',
          profile: profile
        });
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const getRoleTitle = () => {
    switch (role) {
      case 'donor': return 'Donor';
      case 'hospital': return 'Hospital';
      case 'admin': return 'Admin';
      default: return 'User';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md bg-white relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Droplet className="w-8 h-8 text-red-600" />
            <span className="text-red-600">Blood Bridge</span>
          </div>

          <h2 className="text-gray-900 mb-2">
            {isLogin ? 'Login' : 'Sign Up'} as {getRoleTitle()}
          </h2>
          <p className="text-gray-600 mb-6">
            {isLogin ? 'Welcome back!' : 'Create your account to get started'}
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
              />
            </div>

            {!isLogin && (
              <>
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    placeholder="+1 234 567 8900"
                  />
                </div>

                {role === 'donor' && (
                  <>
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
                      <Label htmlFor="age">Age</Label>
                      <Input
                        id="age"
                        type="number"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        required
                        placeholder="25"
                        min="18"
                        max="65"
                      />
                    </div>

                    <div>
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                        placeholder="New York"
                      />
                    </div>
                  </>
                )}

                {role === 'hospital' && (
                  <>
                    <div>
                      <Label htmlFor="regNo">Registration Number</Label>
                      <Input
                        id="regNo"
                        type="text"
                        value={regNo}
                        onChange={(e) => setRegNo(e.target.value)}
                        required
                        placeholder="HSP-12345"
                      />
                    </div>

                    <div>
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                        placeholder="New York"
                      />
                    </div>

                    <div>
                      <Label htmlFor="address">Address</Label>
                      <Input
                        id="address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        required
                        placeholder="123 Main St"
                      />
                    </div>
                  </>
                )}

                {role === 'admin' && (
                  <div>
                    <Label htmlFor="secretKey">Admin Secret Key</Label>
                    <Input
                      id="secretKey"
                      type="password"
                      value={secretKey}
                      onChange={(e) => setSecretKey(e.target.value)}
                      required
                      placeholder="Enter admin secret key"
                    />
                    <p className="text-gray-500 mt-1">
                      Use: BLOODBRIDGE_ADMIN_SECRET_2025
                    </p>
                  </div>
                )}
              </>
            )}

            <Button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>{isLogin ? 'Login' : 'Sign Up'}</>
              )}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-red-600 hover:text-red-700"
            >
              {isLogin
                ? `Don't have an account? Sign up`
                : 'Already have an account? Login'}
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
