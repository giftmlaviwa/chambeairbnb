// booking.js - Complete working version

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ booking.js loaded');
    
    // Get booking parameters from URL
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('roomId');
    const checkIn = urlParams.get('checkIn');
    const checkOut = urlParams.get('checkOut');
    const guests = urlParams.get('guests');
    
    console.log('Booking params:', { roomId, checkIn, checkOut, guests });
    
    // Validate required parameters
    if (!roomId || !checkIn || !checkOut || !guests) {
        showError('Missing booking information. Please start your search again.');
        return;
    }
    
    // Display booking summary immediately with URL data
    displayBookingSummaryFromURL(roomId, checkIn, checkOut, guests);
    
    // Set up breadcrumb link
    const roomsLink = document.getElementById('roomsBreadcrumb');
    if (roomsLink) {
        roomsLink.href = `rooms.html?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&property=all`;
    }
    
    // Set up cancel button
    const cancelBtn = document.getElementById('cancelBtn');
    if (cancelBtn) {
        cancelBtn.href = `rooms.html?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&property=all`;
    }
    
    // Handle form submission
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', createBooking);
    } else {
        console.error('❌ bookingForm not found');
    }
});

function displayBookingSummaryFromURL(roomId, checkIn, checkOut, guests) {
    const summaryDiv = document.getElementById('bookingSummary');
    if (!summaryDiv) {
        console.error('❌ bookingSummary element not found');
        return;
    }
    
    // Calculate nights
    const nights = calculateNights(checkIn, checkOut);
    
    // Get room details based on roomId
    const roomDetails = getRoomDetails(roomId);
    
    // Calculate total price
    const totalPrice = roomDetails.price * nights;
    
    // Display summary
    summaryDiv.innerHTML = `
        <div class="mb-3">
            <h5>${roomDetails.propertyName}</h5>
            <p class="text-muted">${roomDetails.roomType} Room</p>
        </div>
        
        <hr>
        
        <div class="row mb-2">
            <div class="col-6">Check-in:</div>
            <div class="col-6 text-end"><strong>${formatDate(checkIn)}</strong></div>
        </div>
        <div class="row mb-2">
            <div class="col-6">Check-out:</div>
            <div class="col-6 text-end"><strong>${formatDate(checkOut)}</strong></div>
        </div>
        <div class="row mb-2">
            <div class="col-6">Nights:</div>
            <div class="col-6 text-end"><strong>${nights}</strong></div>
        </div>
        <div class="row mb-2">
            <div class="col-6">Guests:</div>
            <div class="col-6 text-end"><strong>${guests}</strong></div>
        </div>
        
        <hr>
        
        <div class="row mb-2">
            <div class="col-6">Price per night:</div>
            <div class="col-6 text-end">${formatCurrency(roomDetails.price)}</div>
        </div>
        <div class="row mb-2 fw-bold">
            <div class="col-6">Total Price:</div>
            <div class="col-6 text-end text-success">${formatCurrency(totalPrice)}</div>
        </div>
    `;
    
    // Store in session for booking creation
    sessionStorage.setItem('currentBooking', JSON.stringify({
        roomId: roomId,
        roomDetails: roomDetails,
        checkIn: checkIn,
        checkOut: checkOut,
        guests: guests,
        nights: nights,
        totalPrice: totalPrice
    }));
}

function getRoomDetails(roomId) {
    // Map room IDs to actual room data (this should match your database)
    const roomMap = {
        '1': { propertyName: 'Lilongwe Area 6 Hotel', roomType: 'Standard', price: 45000 },
        '2': { propertyName: 'Lilongwe Area 6 Hotel', roomType: 'Standard', price: 45000 },
        '3': { propertyName: 'Lilongwe Area 6 Hotel', roomType: 'Executive', price: 75000 },
        '4': { propertyName: 'Lilongwe Area 47 Sector 1', roomType: 'Standard', price: 48000 },
        '5': { propertyName: 'Lilongwe Area 47 Sector 1', roomType: 'Executive', price: 78000 },
        '6': { propertyName: 'Blantyre Namiwawa Lodge', roomType: 'Standard', price: 42000 },
        '7': { propertyName: 'Blantyre Namiwawa Lodge', roomType: 'Family', price: 88000 }
    };
    
    return roomMap[roomId] || { 
        propertyName: 'Selected Property', 
        roomType: 'Standard', 
        price: 45000 
    };
}

function calculateNights(checkIn, checkOut) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

function formatCurrency(amount) {
    return 'MWK ' + amount.toLocaleString();
}

async function createBooking(event) {
    event.preventDefault();
    
    // Get form data
    const fullName = document.getElementById('fullName')?.value;
    const email = document.getElementById('email')?.value;
    const phone = document.getElementById('phone')?.value;
    const termsAgree = document.getElementById('termsAgree')?.checked;
    
    if (!fullName || !email || !phone) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (!termsAgree) {
        alert('Please agree to the terms and conditions');
        return;
    }
    
    // Get booking details from session
    const bookingData = JSON.parse(sessionStorage.getItem('currentBooking') || '{}');
    
    if (!bookingData.roomId) {
        alert('Booking information missing. Please start over.');
        window.location.href = 'index.html';
        return;
    }
    
    // Disable button to prevent double submission
    const submitBtn = document.getElementById('confirmBookingBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';
    }
    
    try {
        // Call API to create booking
        const response = await fetch('http://localhost:5000/api/bookings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                room_id: parseInt(bookingData.roomId),
                guest: {
                    name: fullName,
                    email: email,
                    phone: phone
                },
                check_in: bookingData.checkIn,
                check_out: bookingData.checkOut
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Store booking reference for confirmation page
            sessionStorage.setItem('lastBooking', JSON.stringify(data.booking));
            
            // Redirect to confirmation page
            window.location.href = `confirmation.html?ref=${data.booking.reference}`;
        } else {
            alert('Booking failed: ' + data.message);
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Confirm Booking';
            }
        }
        
    } catch (error) {
        console.error('Booking error:', error);
        alert('Network error. Please check your connection and try again.');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Confirm Booking';
        }
    }
}

function showError(message) {
    const container = document.querySelector('.container');
    if (container) {
        container.innerHTML = `
            <div class="alert alert-danger mt-5">
                <h5>Error</h5>
                <p>${message}</p>
                <a href="index.html" class="btn btn-success">Return to Home</a>
            </div>
        `;
    }
}