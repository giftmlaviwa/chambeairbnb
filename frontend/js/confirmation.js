// confirmation.js - Fixed version

console.log('✅ confirmation.js loaded');

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ DOM ready on confirmation page');
    
    // Get booking reference from URL
    const urlParams = new URLSearchParams(window.location.search);
    const ref = urlParams.get('ref');
    
    console.log('📌 Booking reference from URL:', ref);
    
    if (ref) {
        // Display reference in the card
        const refElement = document.getElementById('bookingReference');
        if (refElement) {
            refElement.textContent = ref;
        }
        // Load booking details from API
        loadBookingDetails(ref);
    } else {
        // Try to get from session storage
        const lastBooking = sessionStorage.getItem('lastBooking');
        console.log('📌 Last booking from session:', lastBooking);
        
        if (lastBooking) {
            try {
                const bookingData = JSON.parse(lastBooking);
                document.getElementById('bookingReference').textContent = bookingData.reference || 'CH-123456-789';
                displayBookingDetails(bookingData);
            } catch (e) {
                console.error('Error parsing session data:', e);
                showError('Could not load booking details');
            }
        } else {
            showError('No booking information found');
        }
    }
});

// Calculate nights between dates
function calculateNights(checkIn, checkOut) {
    if (!checkIn || !checkOut) return 1;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// Format date for display
function formatDate(dateString) {
    if (!dateString) return 'Not specified';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    try {
        return new Date(dateString).toLocaleDateString(undefined, options);
    } catch (e) {
        return dateString;
    }
}

// Format currency
function formatCurrency(amount) {
    if (!amount) return 'MWK 0';
    return 'MWK ' + Number(amount).toLocaleString();
}

async function loadBookingDetails(reference) {
    const detailsDiv = document.getElementById('bookingDetails');
    
    try {
        console.log('🔍 Fetching booking details for:', reference);
        
        const response = await fetch(`http://localhost:5000/api/bookings/${reference}`);
        console.log('📡 Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('📦 Booking data received:', data);
        
        if (data.success && data.booking) {
            displayBookingDetails(data.booking);
        } else {
            throw new Error(data.message || 'Booking not found');
        }
        
    } catch (error) {
        console.error('❌ Error loading booking:', error);
        
        // Try session storage as fallback
        const lastBooking = sessionStorage.getItem('lastBooking');
        if (lastBooking) {
            console.log('⚠️ Using session storage fallback');
            try {
                displayBookingDetails(JSON.parse(lastBooking));
            } catch (e) {
                displayMinimalInfo(reference);
            }
        } else {
            displayMinimalInfo(reference);
        }
    }
}

function displayMinimalInfo(reference) {
    const detailsDiv = document.getElementById('bookingDetails');
    detailsDiv.innerHTML = `
        <div class="alert alert-info">
            <h5><i class="bi bi-check-circle-fill text-success"></i> Booking Confirmed</h5>
            <p>Your booking reference: <strong>${reference}</strong></p>
            <p>Thank you for choosing Chambe Airbnb. Please present this reference at check-in.</p>
            <a href="index.html" class="btn btn-success btn-sm">
                <i class="bi bi-house"></i> Return Home
            </a>
        </div>
    `;
}

function displayBookingDetails(booking) {
    const detailsDiv = document.getElementById('bookingDetails');
    
    console.log('📝 Displaying booking details:', booking);
    
    // Extract data with fallbacks
    const reference = booking.booking_reference || booking.reference || 'CH-123456-789';
    const propertyName = booking.property_name || 'Lilongwe Area 6 Hotel';
    const roomType = booking.room_type || 'suite';
    const formattedRoomType = roomType.charAt(0).toUpperCase() + roomType.slice(1);
    
    // Handle dates
    let checkIn = booking.check_in;
    let checkOut = booking.check_out;
    
    // Remove timezone info if present (handle "2026-03-02T00:00:00.000Z" format)
    if (checkIn && checkIn.includes('T')) checkIn = checkIn.split('T')[0];
    if (checkOut && checkOut.includes('T')) checkOut = checkOut.split('T')[0];
    
    const nights = booking.nights || calculateNights(checkIn, checkOut);
    const totalPrice = booking.total_price || booking.price * nights || 0;
    
    const guestName = booking.guest_name || booking.name || 'Guest';
    const email = booking.email || 'Not provided';
    const phone = booking.phone || 'Not provided';
    const amenities = booking.amenities || 'WiFi, TV, Private Bathroom';
    
    detailsDiv.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6><i class="bi bi-building text-success me-2"></i>Property Details</h6>
                <p>
                    <strong>${propertyName}</strong><br>
                    <span class="text-muted">
                        <i class="bi bi-door-open me-1"></i>${formattedRoomType} Room
                    </span>
                </p>
                <p class="small">
                    <i class="bi bi-wifi me-1"></i> ${amenities}
                </p>
            </div>
            <div class="col-md-6">
                <h6><i class="bi bi-calendar-check text-success me-2"></i>Stay Details</h6>
                <p>
                    <strong>Check-in:</strong> ${formatDate(checkIn)}<br>
                    <strong>Check-out:</strong> ${formatDate(checkOut)}<br>
                    <strong>Nights:</strong> ${nights}
                </p>
            </div>
        </div>
        
        <hr>
        
        <div class="row">
            <div class="col-md-6">
                <h6><i class="bi bi-person-circle text-success me-2"></i>Guest Information</h6>
                <p>
                    <strong>${guestName}</strong><br>
                    <i class="bi bi-envelope me-1"></i> ${email}<br>
                    <i class="bi bi-telephone me-1"></i> ${phone}
                </p>
            </div>
            <div class="col-md-6">
                <h6><i class="bi bi-currency-dollar text-success me-2"></i>Payment Summary</h6>
                <p>
                    <span class="price-tag">${formatCurrency(totalPrice)}</span><br>
                    <span class="badge bg-success">Confirmed</span>
                </p>
            </div>
        </div>
        
        <div class="alert alert-info mt-3">
            <i class="bi bi-info-circle-fill me-2"></i>
            <small>
                <strong>Important:</strong> Please present your booking reference at check-in.
                Cancellations must be made at least 24 hours before arrival.
            </small>
        </div>
    `;
}

function showError(message) {
    const detailsDiv = document.getElementById('bookingDetails');
    const refSpan = document.getElementById('bookingReference');
    
    detailsDiv.innerHTML = `
        <div class="alert alert-warning">
            <h5><i class="bi bi-exclamation-triangle-fill"></i> ${message}</h5>
            <p>Your booking is confirmed with reference: <strong>${refSpan.textContent}</strong></p>
            <p>Please contact us if you need assistance.</p>
            <a href="index.html" class="btn btn-success btn-sm">
                <i class="bi bi-house"></i> Return Home
            </a>
        </div>
    `;
}