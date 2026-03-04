const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin'); // Add this line

const app = express();
const PORT = process.env.PORT || 5000;

// More permissive CORS for development
app.use(cors({
    origin: ['http://localhost', 'http://localhost:80', 'http://127.0.0.1'],
    credentials: true
}));

// Or for testing only, use this (less secure but ensures it works):
// app.use(cors({ origin: '*' }));

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(express.json());

// Routes
app.use('/api', apiRoutes);
app.use('/api/admin', adminRoutes); // Add this line

// Root route
app.get('/', (req, res) => {
    res.json({ 
        message: 'Chambe Airbnb API',
        version: '1.0.0',
        endpoints: {
            properties: '/api/properties',
            availability: '/api/availability?check_in=YYYY-MM-DD&check_out=YYYY-MM-DD&guests=N&property_id=ID',
            bookings: '/api/bookings (POST)',
            getBooking: '/api/bookings/:reference (GET)',
            admin: '/api/admin/bookings (GET all bookings for admin)'
        }
    });
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        success: false, 
        message: 'Something went wrong!' 
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
    console.log(`Admin API available at http://localhost:${PORT}/api/admin`);
});