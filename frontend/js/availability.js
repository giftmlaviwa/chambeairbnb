// availability.js 

document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ DOM ready');
    
    const urlParams = new URLSearchParams(window.location.search);
    let checkIn = urlParams.get('checkIn');
    let checkOut = urlParams.get('checkOut');
    let guests = urlParams.get('guests');
    const property = urlParams.get('property');
    
    // If dates are missing, set default values using LOCAL dates (not UTC)
    if (!checkIn || !checkOut || !guests) {
        console.log('⚠️ Missing date parameters, using defaults');
        
        const today = new Date();
        
        // Format today's date using local timezone
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        checkIn = `${year}-${month}-${day}`;
        
        // Calculate next week using local timezone
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        const nextYear = nextWeek.getFullYear();
        const nextMonth = String(nextWeek.getMonth() + 1).padStart(2, '0');
        const nextDay = String(nextWeek.getDate()).padStart(2, '0');
        checkOut = `${nextYear}-${nextMonth}-${nextDay}`;
        
        guests = '2';
        
        console.log('📅 Using LOCAL dates:', { checkIn, checkOut });
        
        // Update URL without reloading page
        const newUrl = `rooms.html?property=${property || 'all'}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`;
        window.history.replaceState({}, '', newUrl);
    }
    
    console.log('Search params:', { checkIn, checkOut, guests, property });
    
    // Validate required parameters
    if (!checkIn || !checkOut || !guests) {
        showError('Missing search parameters. Please start your search again.');
        return;
    }
    
    // Display search summary
    displaySearchSummary(checkIn, checkOut, guests, property);
    
    // Test API connection and load rooms
    testAPIConnectionAndLoad(checkIn, checkOut, guests, property);
});

function displaySearchSummary(checkIn, checkOut, guests, property) {
    const summary = document.getElementById('searchSummary');
    if (!summary) {
        console.error('❌ searchSummary element not found');
        return;
    }
    
    const nights = calculateNights(checkIn, checkOut);
    
    let propertyName = 'All Properties';
    if (property === '1') propertyName = 'Lilongwe Area 6 Hotel';
    if (property === '2') propertyName = 'Lilongwe Area 47 Sector 1';
    if (property === '3') propertyName = 'Blantyre Namiwawa Lodge';
    
    summary.innerHTML = `
        <div class="col-md-3"><strong>Check-in:</strong> ${formatDate(checkIn)}</div>
        <div class="col-md-3"><strong>Check-out:</strong> ${formatDate(checkOut)}</div>
        <div class="col-md-2"><strong>Nights:</strong> ${nights}</div>
        <div class="col-md-2"><strong>Guests:</strong> ${guests}</div>
        <div class="col-md-2"><strong>Property:</strong> ${propertyName}</div>
    `;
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
    return 'MWK ' + Number(amount).toLocaleString();
}

async function testAPIConnectionAndLoad(checkIn, checkOut, guests, property) {
    const container = document.getElementById('roomsContainer');
    if (!container) return;
    
    // Show loading
    container.innerHTML = `
        <div class="text-center my-5">
            <div class="spinner-border text-success" style="width: 3rem; height: 3rem;" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-3">Checking availability...</p>
        </div>
    `;
    
    try {
        console.log('🔍 Testing API connection...');
        const testResponse = await fetch('http://localhost:5000/api/properties');
        console.log('📡 API test response status:', testResponse.status);
        
        if (testResponse.ok) {
            const testData = await testResponse.json();
            console.log('✅ API connected! Found', testData.properties?.length, 'properties');
            // Now load rooms
            await loadAvailableRooms(checkIn, checkOut, guests, property);
        } else {
            throw new Error(`API test failed with status ${testResponse.status}`);
        }
    } catch (error) {
        console.error('❌ API connection error:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5><i class="bi bi-exclamation-triangle-fill"></i> Cannot Connect to Backend</h5>
                <p>Error: ${error.message}</p>
                <p>Please ensure:</p>
                <ul class="mb-3">
                    <li>The backend server is running: <code>node server.js</code></li>
                    <li>MySQL is started in XAMPP</li>
                    <li>Port 5000 is correct</li>
                </ul>
                <button onclick="window.location.reload()" class="btn btn-warning me-2">
                    <i class="bi bi-arrow-clockwise"></i> Retry
                </button>
                <a href="index.html" class="btn btn-success">
                    <i class="bi bi-house"></i> Return Home
                </a>
            </div>
        `;
    }
}

async function loadAvailableRooms(checkIn, checkOut, guests, property) {
    const container = document.getElementById('roomsContainer');
    
    try {
        const url = `http://localhost:5000/api/availability?check_in=${checkIn}&check_out=${checkOut}&guests=${guests}&property_id=${property}`;
        console.log('🔍 Fetching rooms from:', url);
        
        const response = await fetch(url);
        console.log('📡 Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('📦 Room data:', data);
        
        if (data.success) {
            if (data.rooms && data.rooms.length > 0) {
                displayRooms(container, data.rooms, checkIn, checkOut, guests);
            } else {
                displayNoRooms(container, checkIn, checkOut, guests);
            }
        } else {
            container.innerHTML = `
                <div class="alert alert-warning">
                    <h5>No Rooms Available</h5>
                    <p>${data.message || 'No rooms match your criteria.'}</p>
                    <a href="index.html" class="btn btn-success">Modify Search</a>
                </div>
            `;
        }
    } catch (error) {
        console.error('❌ Error loading rooms:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Rooms</h5>
                <p>${error.message}</p>
                <button onclick="window.location.reload()" class="btn btn-warning">Retry</button>
            </div>
        `;
    }
}

function displayRooms(container, rooms, checkIn, checkOut, guests) {
    const nights = calculateNights(checkIn, checkOut);
    
    // Group rooms by type to show unique offerings with availability count
    const roomGroups = {};
    rooms.forEach(room => {
        // Create a unique key based on room type and price (and property)
        const key = `${room.property_id}_${room.room_type}_${room.price}`;
        if (!roomGroups[key]) {
            roomGroups[key] = {
                ...room,
                count: 1,
                availableRooms: [room]
            };
        } else {
            roomGroups[key].count++;
            roomGroups[key].availableRooms.push(room);
        }
    });
    
    let html = '<div class="row">';
    
    // Display each unique room type once
    Object.values(roomGroups).forEach(group => {
        // Determine which image to use based on property
        let propertyImage = '';
        
        if (group.property_name && group.property_name.includes('Area 6')) {
            propertyImage = 'images/Lilongwearea6front.png';
        } else if (group.property_name && group.property_name.includes('Area 47')) {
            propertyImage = 'images/Lilongwearea47front.png';
        } else if (group.property_name && group.property_name.includes('Namiwawa')) {
            propertyImage = 'images/Blantyrenamiwawa.png';
        } else {
            propertyImage = 'https://via.placeholder.com/300x200?text=Hotel+Room';
        }
        
        // Calculate total price
        const totalPrice = group.price * nights;
        
        // Format amenities
        let amenitiesText = group.amenities || 'WiFi, TV, Private Bathroom';
        if (typeof amenitiesText === 'object') {
            amenitiesText = Array.isArray(amenitiesText) ? amenitiesText.join(', ') : 'Various amenities';
        }
        
        // Get the first available room ID for booking
        const firstRoomId = group.availableRooms[0].id;
        
        // Format room type name properly
        const roomTypeName = group.room_type ? 
            group.room_type.charAt(0).toUpperCase() + group.room_type.slice(1) : 'Standard';
        
        html += `
            <div class="col-md-6 mb-4">
                <div class="card room-card h-100">
                    <img src="${propertyImage}" 
                         class="card-img-top" 
                         alt="${group.property_name || 'Hotel Room'}"
                         onerror="this.onerror=null; this.src='https://via.placeholder.com/300x200?text=Room'"
                         style="height: 200px; object-fit: cover;">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="card-title text-success mb-0">
                                ${roomTypeName} Room
                            </h5>
                            <span class="badge bg-success">${group.city || 'Lilongwe'}</span>
                        </div>
                        
                        <h6 class="card-subtitle mb-2 text-muted">
                            <i class="bi bi-building"></i> ${group.property_name || 'Selected Property'}
                        </h6>
                        
                        <p class="mb-2">
                            <i class="bi bi-people-fill"></i> Max ${group.capacity || 2} guests
                        </p>
                        
                        <p class="mb-2">
                            <i class="bi bi-wifi"></i> ${amenitiesText}
                        </p>
                        
                        ${group.count > 1 ? `
                            <p class="text-success">
                                <i class="bi bi-check-circle-fill"></i> ${group.count} rooms of this type available
                            </p>
                        ` : ''}
                        
                        <hr>
                        
                        <div class="d-flex justify-content-between align-items-center">
                            <div>
                                <span class="price-tag">${formatCurrency(group.price)}</span>
                                <small class="text-muted">/ night</small>
                                <p class="mb-0">
                                    <strong>Total: ${formatCurrency(totalPrice)}</strong> 
                                    <small class="text-muted">for ${nights} nights</small>
                                </p>
                            </div>
                            <a href="booking.html?roomId=${firstRoomId}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}" 
                               class="btn btn-success">
                                <i class="bi bi-check-circle"></i> Select
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}

function displayNoRooms(container, checkIn, checkOut, guests) {
    const nights = calculateNights(checkIn, checkOut);
    
    container.innerHTML = `
        <div class="alert alert-info text-center">
            <h5><i class="bi bi-calendar-x"></i> No Rooms Available</h5>
            <p>No rooms match your search for:</p>
            <p class="mb-3">
                <strong>${formatDate(checkIn)}</strong> to <strong>${formatDate(checkOut)}</strong><br>
                <strong>${guests}</strong> guest(s), <strong>${nights}</strong> nights
            </p>
            <p>Try:</p>
            <ul class="list-unstyled">
                <li>• Different dates</li>
                <li>• Fewer guests</li>
                <li>• A different property</li>
            </ul>
            <a href="index.html" class="btn btn-success mt-3">
                <i class="bi bi-search"></i> Modify Search
            </a>
        </div>
    `;
}

function showError(message) {
    const container = document.getElementById('roomsContainer');
    if (container) {
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5>Error</h5>
                <p>${message}</p>
                <a href="index.html" class="btn btn-success">Return to Home</a>
            </div>
        `;
    }
}