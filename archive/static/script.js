// View Management
function loadScenario(scenarioId) {
    // Hide all views
    document.querySelectorAll('.view-container').forEach(view => {
        view.classList.remove('active');
    });

    // Hide scenario selector
    document.getElementById('scenarioSelector').style.display = 'none';

    // Show selected view
    const viewMap = {
        'dashboard': 'dashboardView',
        'social-post': 'socialPostView',
        'gmb-post': 'gmbPostView',
        'campaign': 'campaignView',
        'reviews': 'reviewsView'
    };

    const viewId = viewMap[scenarioId];
    if (viewId) {
        document.getElementById(viewId).classList.add('active');
    }

    // Scroll to top
    document.querySelector('.screen').scrollTop = 0;
}

// Social Post Generation
function generatePost() {
    const button = event.target;
    const originalHTML = button.innerHTML;
    
    button.disabled = true;
    button.innerHTML = '<span class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin: 0;"></span> <span>Generando...</span>';

    setTimeout(() => {
        button.disabled = false;
        button.innerHTML = originalHTML;
        document.getElementById('generatedPost').classList.remove('hidden');
        document.querySelector('.screen').scrollTop = document.querySelector('.screen').scrollHeight;
    }, 2000);
}

// GMB Post Generation
function generateGMB() {
    const button = event.target;
    const originalHTML = button.innerHTML;
    
    button.disabled = true;
    button.innerHTML = '<span class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin: 0;"></span> <span>Generando...</span>';

    setTimeout(() => {
        button.disabled = false;
        button.innerHTML = originalHTML;
        document.getElementById('gmbGenerated').classList.remove('hidden');
        document.querySelector('.screen').scrollTop = document.querySelector('.screen').scrollHeight;
    }, 1800);
}

// Campaign Generation
function generateCampaign() {
    const button = event.target;
    const originalHTML = button.innerHTML;
    
    button.disabled = true;
    button.innerHTML = '<span class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin: 0;"></span> <span>Creando campaña...</span>';

    setTimeout(() => {
        button.disabled = false;
        button.innerHTML = originalHTML;
        document.getElementById('campaignGenerated').classList.remove('hidden');
        document.querySelector('.screen').scrollTop = document.querySelector('.screen').scrollHeight;
    }, 2500);
}

// Platform Selection
function selectPlatform(button) {
    document.querySelectorAll('.platform-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    button.classList.add('active');
}

// Publish Review Response
function publishReview(button) {
    const reviewCard = button.closest('.review-card');
    reviewCard.style.opacity = '0.5';
    button.innerHTML = '✅ Publicado';
    button.disabled = true;

    setTimeout(() => {
        reviewCard.style.transition = 'all 0.3s';
        reviewCard.style.transform = 'translateX(100%)';
        setTimeout(() => {
            reviewCard.style.display = 'none';
        }, 300);
    }, 1000);
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('SmartMarketer AI Demo loaded');
});