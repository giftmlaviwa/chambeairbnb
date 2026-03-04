const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Helper function to calculate nights
function calculateNights(checkIn, checkOut) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

// GET /api/admin/bookings - Get all bookings with details
router.get('/bookings', async (req, res) => {
    try {
        const [bookings] = await db.query(`
            SELECT 
                b.id,
                b.booking_reference,
                b.check_in,
                b.check_out,
                b.total_price,
                b.status,
                b.created_at,
                g.name as guest_name,
                g.email,
                g.phone,
                r.room_type,
                r.price as room_price,
                r.amenities,
                p.id as property_id,
                p.name as property_name,
                p.city,
                p.location
            FROM bookings b
            JOIN guests g ON b.guest_id = g.id
            JOIN rooms r ON b.room_id = r.id
            JOIN properties p ON r.property_id = p.id
            ORDER BY b.created_at DESC
        `);
        
        // Add nights calculation
        const bookingsWithNights = bookings.map(booking => ({
            ...booking,
            nights: calculateNights(booking.check_in, booking.check_out)
        }));
        
        res.json({
            success: true,
            bookings: bookingsWithNights
        });
        
    } catch (error) {
        console.error('Error fetching bookings:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// GET /api/admin/bookings/stats - Get booking statistics
router.get('/bookings/stats', async (req, res) => {
    try {
        // Total bookings
        const [totalResult] = await db.query('SELECT COUNT(*) as total FROM bookings');
        
        // Confirmed bookings
        const [confirmedResult] = await db.query(
            'SELECT COUNT(*) as confirmed FROM bookings WHERE status = "confirmed"'
        );
        
        // Total revenue
        const [revenueResult] = await db.query(
            'SELECT SUM(total_price) as revenue FROM bookings WHERE status = "confirmed"'
        );
        
        // Recent bookings (last 7 days)
        const [recentResult] = await db.query(`
            SELECT COUNT(*) as recent FROM bookings 
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        `);
        
        res.json({
            success: true,
            stats: {
                total: totalResult[0].total,
                confirmed: confirmedResult[0].confirmed,
                revenue: revenueResult[0].revenue || 0,
                recent: recentResult[0].recent
            }
        });
        
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// PUT /api/admin/bookings/:id/cancel - Cancel a booking
router.put('/bookings/:id/cancel', async (req, res) => {
    try {
        const [result] = await db.query(
            'UPDATE bookings SET status = "cancelled" WHERE id = ?',
            [req.params.id]
        );
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Booking cancelled successfully'
        });
        
    } catch (error) {
        console.error('Error cancelling booking:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;