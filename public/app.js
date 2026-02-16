const { useState, useEffect } = React;

const API_URL = 'http://localhost:3000/api';

const LocationTracker = () => {
  const [currentView, setCurrentView] = useState('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [locations, setLocations] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [isTracking, setIsTracking] = useState(false);
  const [locationPermission, setLocationPermission] = useState('prompt');
  const [watchId, setWatchId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setLocationPermission(result.state);
        result.addEventListener('change', () => {
          setLocationPermission(result.state);
        });
      });
    }
  }, []);

  useEffect(() => {
    if (currentUser && currentView === 'admin') {
      fetchAllUsers();
      fetchAllLocations();
    } else if (currentUser) {
      fetchUserLocations();
    }
  }, [currentUser, currentView]);

  const fetchAllUsers = async () => {
    try {
      const response = await fetch(`${API_URL}/users`);
      const data = await response.json();
      setAllUsers(data);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const fetchAllLocations = async () => {
    try {
      const response = await fetch(`${API_URL}/locations`);
      const data = await response.json();
      setLocations(data);
    } catch (err) {
      console.error('Error fetching locations:', err);
    }
  };

  const fetchUserLocations = async () => {
    try {
      const response = await fetch(`${API_URL}/locations/user/${currentUser.id}`);
      const data = await response.json();
      setLocations(data);
    } catch (err) {
      console.error('Error fetching user locations:', err);
    }
  };

  const handleLogin = async () => {
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setCurrentUser({ id: data.userId, email: data.email, isAdmin: data.isAdmin });
        setCurrentView(data.isAdmin ? 'admin' : 'user');
        setSuccess('Login successful!');
        setEmail('');
        setPassword('');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Connection error. Make sure the server is running.');
    }
  };

  const handleRegister = async () => {
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess('Registration successful! Please login.');
        setIsRegistering(false);
        setEmail('');
        setPassword('');
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (err) {
      setError('Connection error. Make sure the server is running.');
    }
  };

  const saveLocation = async (latitude, longitude, accuracy) => {
    try {
      await fetch(`${API_URL}/locations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email,
          latitude,
          longitude,
          accuracy,
          timestamp: new Date().toISOString()
        })
      });
    } catch (err) {
      console.error('Error saving location:', err);
    }
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setError('');
    setSuccess('Requesting location permission...');
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setSuccess('Permission granted! Starting tracking...');
        
        // API Geolocation
        const id = navigator.geolocation.watchPosition(
          async (position) => {
            const newLocation = {
              userId: currentUser.id,
              email: currentUser.email,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: new Date().toISOString()
            };
            
            setLocations(prev => [...prev, newLocation]);
            await saveLocation(
              position.coords.latitude, 
              position.coords.longitude, 
              position.coords.accuracy
            );
            setIsTracking(true);
            setLocationPermission('granted');
            setSuccess('');
          },
          (err) => {
            setError(`Location error: ${err.message}`);
            setIsTracking(false);
            setLocationPermission('denied');
            setSuccess('');
          },
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
          }
        );
        setWatchId(id);
      },
      (err) => {
        let errorMsg = 'Location permission denied. ';
        if (err.code === 1) {
          errorMsg += 'Please allow location access in your browser.';
        }
        setError(errorMsg);
        setIsTracking(false);
        setLocationPermission('denied');
        setSuccess('');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const stopTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
      setIsTracking(false);
    }
  };

  const handleLogout = () => {
    stopTracking();
    setCurrentUser(null);
    setCurrentView('login');
    setEmail('');
    setPassword('');
    setLocations([]);
  };

  const getUserLatestLocation = (userId) => {
    const userLocs = locations.filter(loc => loc.userId === userId);
    return userLocs[userLocs.length - 1];
  };

  if (currentView === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <div className="flex items-center justify-center mb-6">
            <div className="bg-indigo-600 p-3 rounded-full">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
            Location Tracker
          </h1>
          <p className="text-center text-gray-600 mb-8">
            Secure consent-based tracking
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4">
              {success}
            </div>
          )}

          <div>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-semibold mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              onClick={isRegistering ? handleRegister : handleLogin}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition duration-200"
            >
              {isRegistering ? 'Register' : 'Login'}
            </button>
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError('');
                setSuccess('');
              }}
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              {isRegistering ? 'Already have an account? Login' : 'Need an account? Register'}
            </button>
          </div>

          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 font-semibold mb-2">Demo Accounts:</p>
            <p className="text-xs text-gray-500">Admin: admin@example.com / admin123</p>
            <p className="text-xs text-gray-500">User: user@example.com / user123</p>
          </div>
        </div>
      </div>
    );
  }

  if (currentView === 'user') {
    const userLocation = getUserLatestLocation(currentUser.id);
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">My Location Tracking</h1>
                <p className="text-gray-600">{currentUser.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Location Permission</h2>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-700 mb-2">
                  Status: <span className={`font-semibold ${
                    locationPermission === 'granted' ? 'text-green-600' : 
                    locationPermission === 'denied' ? 'text-red-600' : 'text-yellow-600'
                  }`}>
                    {locationPermission === 'granted' ? 'Granted' : 
                     locationPermission === 'denied' ? 'Denied' : 'Not Requested'}
                  </span>
                </p>
                <p className="text-sm text-gray-600">
                  Your location is only shared when tracking is active
                </p>
              </div>
              {!isTracking ? (
                <button
                  onClick={startTracking}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition font-semibold"
                >
                  Start Tracking
                </button>
              ) : (
                <button
                  onClick={stopTracking}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg transition font-semibold"
                >
                  Stop Tracking
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg mb-6">
              {success}
            </div>
          )}

          {userLocation && (
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Current Location</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Latitude</p>
                  <p className="text-lg font-semibold text-gray-800">{userLocation.latitude.toFixed(6)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Longitude</p>
                  <p className="text-lg font-semibold text-gray-800">{userLocation.longitude.toFixed(6)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Accuracy</p>
                  <p className="text-lg font-semibold text-gray-800">{userLocation.accuracy.toFixed(0)}m</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Last Update</p>
                  <p className="text-lg font-semibold text-gray-800">
                    {new Date(userLocation.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Location History</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {locations.filter(loc => loc.userId === currentUser.id).reverse().map((loc, idx) => (
                <div key={idx} className="border-l-4 border-indigo-500 pl-4 py-2 bg-gray-50 rounded">
                  <p className="text-sm text-gray-700">
                    {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(loc.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
              {locations.filter(loc => loc.userId === currentUser.id).length === 0 && (
                <p className="text-gray-500 text-center py-4">No location data yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (currentView === 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
                <p className="text-gray-600">{currentUser.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition"
              >
                Logout
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <p className="text-gray-600 text-sm mb-1">Total Users</p>
              <p className="text-3xl font-bold text-indigo-600">{allUsers.length}</p>
            </div>
            <div className="bg-white rounded-xl shadow-lg p-6">
              <p className="text-gray-600 text-sm mb-1">Active Tracking</p>
              <p className="text-3xl font-bold text-green-600">
                {new Set(locations.map(l => l.userId)).size}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-lg p-6">
              <p className="text-gray-600 text-sm mb-1">Total Locations</p>
              <p className="text-3xl font-bold text-blue-600">{locations.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">All Users</h2>
            <div className="space-y-4">
              {allUsers.map(user => {
                const latestLoc = getUserLatestLocation(user.id);
                return (
                  <div key={user.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-semibold text-gray-800">{user.email}</p>
                        <p className="text-sm text-gray-500">User ID: {user.id}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        user.isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {user.isAdmin ? 'Admin' : 'User'}
                      </span>
                    </div>
                    {latestLoc ? (
                      <div className="bg-gray-50 rounded p-3 mt-2">
                        <p className="text-sm text-gray-700">
                          Latest: {latestLoc.latitude.toFixed(6)}, {latestLoc.longitude.toFixed(6)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(latestLoc.timestamp).toLocaleString()}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 mt-2">No location data</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }
};

ReactDOM.render(<LocationTracker />, document.getElementById('root'));