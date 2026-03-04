// Set minimum date for date inputs (today)
document.addEventListener('DOMContentLoaded', function() {
    const today = new Date().toISOString().split('T')[0];
    const checkIn = document.getElementById('checkIn');
    const checkOut = document.getElementById('checkOut');
    
    if (checkIn) {
        checkIn.min = today;
        checkIn.value = today;
    }
    
    if (checkOut) {
        // Set default check-out to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        checkOut.min = tomorrow.toISOString().split('T')[0];
        checkOut.value = tomorrow.toISOString().split('T')[0];
    }
    
    // Update check-out min when check-in changes
    if (checkIn && checkOut) {
        checkIn.addEventListener('change', function() {
            const nextDay = new Date(this.value);
            nextDay.setDate(nextDay.getDate() + 1);
            checkOut.min = nextDay.toISOString().split('T')[0];
            
            if (checkOut.value < checkOut.min) {
                checkOut.value = checkOut.min;
            }
        });
    }
    
    // Handle search form submission
    const searchForm = document.getElementById('searchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const checkIn = document.getElementById('checkIn').value;
            const checkOut = document.getElementById('checkOut').value;
            const guests = document.getElementById('guests').value;
            const property = document.getElementById('property').value;
            
            // Redirect to rooms page with query parameters
            window.location.href = `rooms.html?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}&property=${property}`;
        });
    }
});

// Utility function to format currency
function formatCurrency(amount) {
    return 'MWK ' + amount.toLocaleString();
}

// Utility function to show loading
function showLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = `
            <div class="text-center my-5">
                <div class="spinner-border text-success" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="mt-2">Checking availability...</p>
            </div>
        `;
    }
}

// Utility function to show error
function showError(containerId, message) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = `
            <div class="alert alert-danger" role="alert">
                <h5>Error</h5>
                <p>${message}</p>
                <button class="btn btn-outline-danger btn-sm" onclick="window.location.reload()">
                    Try Again
                </button>
            </div>
        `;
    }
}