const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Helper function to calculate nights
function calculateNights(checkIn, checkOut) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

// GET /api/properties - List all properties
router.get('/properties', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, name, city, location, description FROM properties');
        res.json({ success: true, properties: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Database error' });
    }
});

// GET /api/availability - Check room availability
router.get('/availability', async (req, res) => {
    try {
        const { check_in, check_out, guests, property_id } = req.query;
        
        // Validate required fields
        if (!check_in || !check_out || !guests) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters: check_in, check_out, guests'
            });
        }
        
        // Validate dates
        if (new Date(check_in) >= new Date(check_out)) {
            return res.status(400).json({
                success: false,
                message: 'Check-out date must be after check-in date'
            });
        }
        
        // Build query
        let query = `
            SELECT 
                r.id, r.room_type, r.price, r.capacity, r.amenities,
                p.name as property_name, p.city, p.location
            FROM rooms r
            JOIN properties p ON r.property_id = p.id
            WHERE r.capacity >= ? 
            AND r.status = 'active'
        `;
        const params = [guests];
        
        if (property_id && property_id !== 'all') {
            query += ` AND p.id = ?`;
            params.push(property_id);
        }
        
        // Exclude rooms with overlapping confirmed bookings
        query += ` AND r.id NOT IN (
            SELECT room_id FROM bookings 
            WHERE status = 'confirmed'
            AND check_in < ? 
            AND check_out > ?
        )`;
        params.push(check_out, check_in);
        
        const [rooms] = await db.query(query, params);
        
        // Calculate total price for each room
        const nights = calculateNights(check_in, check_out);
        const roomsWithTotal = rooms.map(room => ({
            ...room,
            nights: nights,
            total_price: room.price * nights,
            price_per_night: room.price
        }));
        
        res.json({
            success: true,
            rooms: roomsWithTotal,
            nights: nights,
            check_in,
            check_out
        });
        
    } catch (error) {
        console.error('Availability check error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error checking availability'
        });
    }
});

// POST /api/bookings - Create a new booking
router.post('/bookings', async (req, res) => {
    const connection = await db.getConnection();
    await connection.beginTransaction();
    
    try {
        const { room_id, guest, check_in, check_out } = req.body;
        
        // Validate required fields
        if (!room_id || !guest || !guest.name || !check_in || !check_out) {
            await connection.rollback();
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }
        
        // 1. Verify room still available (with lock)
        const [existing] = await connection.query(
            `SELECT id FROM bookings 
             WHERE room_id = ? 
             AND status = 'confirmed'
             AND check_in < ? 
             AND check_out > ?
             FOR UPDATE`,
            [room_id, check_out, check_in]
        );
        
        if (existing.length > 0) {
            await connection.rollback();
            return res.status(409).json({
                success: false,
                message: 'Room no longer available for selected dates'
            });
        }
        
        // 2. Insert guest
        const [guestResult] = await connection.query(
            'INSERT INTO guests (name, email, phone) VALUES (?, ?, ?)',
            [guest.name, guest.email || null, guest.phone || null]
        );
        const guest_id = guestResult.insertId;
        
        // 3. Get room price and details
        const [roomData] = await connection.query(
            'SELECT price, room_type, amenities FROM rooms WHERE id = ?',
            [room_id]
        );
        
        if (roomData.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                success: false,
                message: 'Room not found'
            });
        }
        
        const nights = calculateNights(check_in, check_out);
        const total_price = roomData[0].price * nights;
        
        // 4. Generate unique booking reference
        const booking_ref = 'CH-' + Date.now().toString().slice(-6) + '-' + 
                           Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        
        // 5. Create booking
        await connection.query(
            `INSERT INTO bookings 
             (room_id, guest_id, check_in, check_out, booking_reference, total_price, status) 
             VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`,
            [room_id, guest_id, check_in, check_out, booking_ref, total_price]
        );
        
        await connection.commit();
        
        // Get property name for response
        const [propertyData] = await connection.query(
            `SELECT p.name as property_name 
             FROM rooms r
             JOIN properties p ON r.property_id = p.id
             WHERE r.id = ?`,
            [room_id]
        );
        
        res.status(201).json({
            success: true,
            booking: {
                reference: booking_ref,
                guest_name: guest.name,
                guest_email: guest.email,
                guest_phone: guest.phone,
                property_name: propertyData[0]?.property_name || 'Selected Property',
                room_type: roomData[0].room_type,
                amenities: roomData[0].amenities,
                check_in,
                check_out,
                total_price,
                nights
            }
        });
        
    } catch (error) {
        await connection.rollback();
        console.error('Booking creation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating booking'
        });
    } finally {
        connection.release();
    }
});

// GET /api/bookings/:reference - Retrieve booking details (FIXED VERSION)
router.get('/bookings/:reference', async (req, res) => {
    try {
        const [bookings] = await db.query(
            `SELECT 
                b.booking_reference, b.check_in, b.check_out, b.total_price, b.status,
                g.name as guest_name, g.email, g.phone,
                r.room_type, r.price, r.amenities,
                p.name as property_name, p.city, p.location
             FROM bookings b
             JOIN guests g ON b.guest_id = g.id
             JOIN rooms r ON b.room_id = r.id
             JOIN properties p ON r.property_id = p.id
             WHERE b.booking_reference = ?`,
            [req.params.reference]
        );
        
        if (bookings.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }
        
        // Calculate nights
        const nights = calculateNights(bookings[0].check_in, bookings[0].check_out);
        
        // Add nights to the response
        const bookingWithNights = {
            ...bookings[0],
            nights: nights
        };
        
        res.json({
            success: true,
            booking: bookingWithNights
        });
        
    } catch (error) {
        console.error('Booking retrieval error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;