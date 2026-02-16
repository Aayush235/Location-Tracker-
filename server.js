const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// In-memory storage (replace with MongoDB in production)
let users = [
  { id: 1, email: 'admin@example.com', password: 'admin123', isAdmin: true },
  { id: 2, email: 'user@example.com', password: 'user123', isAdmin: false }
];
let locations = [];
let userIdCounter = 3;

// API Routes

// Register
app.post('/api/auth/register', (req, res) => {
  const { email, password } = req.body;
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Email already registered' });
  }
  
  const newUser = {
    id: userIdCounter++,
    email,
    password, // In production, hash this with bcrypt
    isAdmin: false
  };
  
  users.push(newUser);
  res.json({ message: 'Registration successful', userId: newUser.id });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  res.json({
    userId: user.id,
    email: user.email,
    isAdmin: user.isAdmin
  });
});

// Save location
app.post('/api/locations', (req, res) => {
  const { userId, email, latitude, longitude, accuracy, timestamp } = req.body;
  
  const location = {
    id: locations.length + 1,
    userId,
    email,
    latitude,
    longitude,
    accuracy,
    timestamp: timestamp || new Date().toISOString()
  };
  
  locations.push(location);
  res.json({ message: 'Location saved', location });
});

// Get user locations
app.get('/api/locations/user/:userId', (req, res) => {
  const userId = parseInt(req.params.userId);
  const userLocations = locations.filter(loc => loc.userId === userId);
  res.json(userLocations);
});

// Get all locations (admin only)
app.get('/api/locations', (req, res) => {
  res.json(locations);
});

// Get all users (admin only)
app.get('/api/users', (req, res) => {
  const sanitizedUsers = users.map(u => ({
    id: u.id,
    email: u.email,
    isAdmin: u.isAdmin
  }));
  res.json(sanitizedUsers);
});

// Stats endpoint
app.get('/api/stats', (req, res) => {
  const stats = {
    totalUsers: users.length,
    totalLocations: locations.length,
    activeUsers: new Set(locations.map(l => l.userId)).size
  };
  res.json(stats);
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📍 Location tracker is ready!`);
});