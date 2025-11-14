// API Configuration (Demo mode - no backend required)
const API_URL = null;  // Disabled for demo mode

// Statistics tracking
let totalSubmissions = 0;
let successfulSubmissions = 0;
let currentUsername = '';

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    loadGlobalStats();
    initializeForm();
    createMatrixRain();
    checkUsernameFromStorage();
});

// Check for stored username (demo mode)
function checkUsernameFromStorage() {
    const storedUsername = localStorage.getItem('ctf_username');
    if (storedUsername) {
        document.getElementById('username').value = storedUsername;
        currentUsername = storedUsername;
        const isDisqualified = localStorage.getItem(`ctf_${storedUsername}_disqualified`) === 'true';
        if (isDisqualified) {
            showDisqualificationScreen();
        }
    }
}

// Form submission handler
function initializeForm() {
    const form = document.getElementById('flagForm');
    const responseDiv = document.getElementById('response');
    const usernameInput = document.getElementById('username');

    // Save username on change
    usernameInput.addEventListener('change', (e) => {
        const username = e.target.value.trim();
        if (username) {
            localStorage.setItem('ctf_username', username);
            currentUsername = username;
            checkUserStatus(username);
        }
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const flag = document.getElementById('flag').value.trim();

        // Show loading state
        const submitBtn = form.querySelector('.submit-btn');
        const originalContent = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="loading">PROCESSING</span>';
        submitBtn.disabled = true;

        try {
            // Demo mode - validate locally
            const validFlags = ['flag{welcome_to_ctf}', 'flag{you_found_me}', 'flag{h4ck3r_m0d3}', 'flag{sql_injection_master}', 'flag{xss_detected}'];
            const isCorrect = validFlags.includes(flag);
            
            // Get user from localStorage
            let userAttempts = parseInt(localStorage.getItem(`ctf_${username}_attempts`)) || 0;
            let isDisqualified = localStorage.getItem(`ctf_${username}_disqualified`) === 'true';
            
            let data;
            if (isDisqualified) {
                data = { success: false, disqualified: true, message: 'ACCESS DENIED', details: 'You have been disqualified.' };
            } else if (isCorrect) {
                localStorage.setItem(`ctf_${username}_attempts`, '0');
                data = { success: true, message: 'FLAG ACCEPTED', details: 'Congratulations!', points: 100, failed_attempts: 0 };
            } else {
                userAttempts++;
                if (userAttempts >= 3) {
                    localStorage.setItem(`ctf_${username}_disqualified`, 'true');
                    data = { success: false, disqualified: true, message: 'DISQUALIFIED', details: 'Maximum attempts reached.', failed_attempts: userAttempts };
                } else {
                    localStorage.setItem(`ctf_${username}_attempts`, userAttempts.toString());
                    data = { success: false, message: 'INVALID FLAG', details: `Incorrect flag. Attempts remaining: ${3 - userAttempts}`, failed_attempts: userAttempts, attempts_remaining: 3 - userAttempts };
                }
            }

            // Show response
            showResponse(responseDiv, data, username);

            // Reset button
            submitBtn.innerHTML = originalContent;
            submitBtn.disabled = false;

            // Reload global stats
            loadGlobalStats();

            // Clear flag field if successful
            if (data.success) {
                setTimeout(() => {
                    document.getElementById('flag').value = '';
                }, 2000);
            }

            // Handle disqualification
            if (data.disqualified) {
                setTimeout(() => {
                    showDisqualificationScreen();
                }, 3000);
            }

        } catch (error) {
            console.error('Error:', error);
            responseDiv.classList.remove('hidden', 'success');
            responseDiv.classList.add('error');
            responseDiv.innerHTML = `
                <div style="font-family: 'Orbitron', sans-serif;">
                    <p style="font-size: 1.2rem; margin-bottom: 10px;">✗ ERROR</p>
                    <p style="font-size: 0.9rem; opacity: 0.8;">
                        ${error.message}
                    </p>
                </div>
            `;

            // Reset button
            submitBtn.innerHTML = originalContent;
            submitBtn.disabled = false;
        }
    });
}

// Validate flag format
function validateFlag(flag) {
    // Basic validation: must start with 'flag{' and end with '}'
    const flagPattern = /^flag\{.+\}$/i;
    return flagPattern.test(flag);
}

// Show response message
function showResponse(element, data, username) {
    element.classList.remove('hidden', 'success', 'error');
    
    if (data.success) {
        element.classList.add('success');
        element.innerHTML = `
            <div style="font-family: 'Orbitron', sans-serif;">
                <p style="font-size: 1.2rem; margin-bottom: 10px;">✓ ${data.message}</p>
                <p style="font-size: 0.9rem; opacity: 0.8;">
                    <span style="color: #00d4ff;">${username}</span> successfully submitted the flag!
                </p>
                ${data.points ? `<p style="font-size: 1rem; margin-top: 10px; color: #00ff41;">
                    +${data.points} POINTS
                </p>` : ''}
                <p style="font-size: 0.8rem; margin-top: 10px; opacity: 0.6;">
                    [${getCurrentTimestamp()}] Challenge solved! Counter reset to 0.
                </p>
            </div>
        `;
        playSuccessAnimation();
    } else if (data.disqualified) {
        element.classList.add('error');
        element.innerHTML = `
            <div style="font-family: 'Orbitron', sans-serif;">
                <p style="font-size: 1.5rem; margin-bottom: 15px; color: #ff0055; animation: glitch 1s infinite;">
                    ⚠ ${data.message} ⚠
                </p>
                <p style="font-size: 1rem; opacity: 0.9; margin-bottom: 10px;">
                    ${data.details}
                </p>
                <p style="font-size: 0.9rem; opacity: 0.7;">
                    Failed Attempts: <span style="color: #ff0055; font-weight: bold;">${data.failed_attempts}/3</span>
                </p>
                <p style="font-size: 0.8rem; margin-top: 15px; opacity: 0.6;">
                    [${getCurrentTimestamp()}] ACCESS TERMINATED
                </p>
            </div>
        `;
        playErrorAnimation();
    } else {
        element.classList.add('error');
        const attemptsRemaining = data.attempts_remaining !== undefined ? data.attempts_remaining : '?';
        element.innerHTML = `
            <div style="font-family: 'Orbitron', sans-serif;">
                <p style="font-size: 1.2rem; margin-bottom: 10px;">✗ ${data.message}</p>
                <p style="font-size: 0.9rem; opacity: 0.8; margin-bottom: 10px;">
                    ${data.details}
                </p>
                <p style="font-size: 1rem; color: ${attemptsRemaining === 1 ? '#ff0055' : '#ffbd2e'}; font-weight: bold;">
                    ⚠ ATTEMPTS REMAINING: ${attemptsRemaining}
                </p>
                <p style="font-size: 0.8rem; margin-top: 10px; opacity: 0.6;">
                    [${getCurrentTimestamp()}] Failed attempt ${data.failed_attempts}/3
                </p>
            </div>
        `;
        if (attemptsRemaining === 1) {
            playWarningAnimation();
        }
    }

    // Auto-hide after 8 seconds (longer for important messages)
    setTimeout(() => {
        if (!data.disqualified) {
            element.classList.add('hidden');
        }
    }, 8000);
}

// Load global statistics (demo mode)
async function loadGlobalStats() {
    const total = parseInt(localStorage.getItem('ctf_total_submissions')) || 0;
    const success = parseInt(localStorage.getItem('ctf_successful_submissions')) || 0;
    document.getElementById('totalSubmissions').textContent = total;
    document.getElementById('successRate').textContent = total > 0 ? Math.round(success/total*100) + '%' : '0%';
}

// Get current timestamp
function getCurrentTimestamp() {
    const now = new Date();
    return now.toISOString().replace('T', ' ').substring(0, 19);
}

// Success animation
function playSuccessAnimation() {
    const body = document.body;
    body.style.animation = 'flash 0.1s 3';
    setTimeout(() => {
        body.style.animation = '';
    }, 300);
}

// Error animation
function playErrorAnimation() {
    const body = document.body;
    body.style.animation = 'errorFlash 0.15s 4';
    setTimeout(() => {
        body.style.animation = '';
    }, 600);
}

// Warning animation
function playWarningAnimation() {
    const body = document.body;
    body.style.animation = 'warningFlash 0.2s 3';
    setTimeout(() => {
        body.style.animation = '';
    }, 600);
}

// Show disqualification screen
function showDisqualificationScreen() {
    const container = document.querySelector('.container');
    container.innerHTML = `
        <div style="text-align: center; padding: 50px 20px;">
            <div style="border: 3px solid #ff0055; padding: 40px; background: rgba(255, 0, 85, 0.1); box-shadow: 0 0 40px rgba(255, 0, 85, 0.4);">
                <h1 style="font-family: 'Orbitron', sans-serif; font-size: 3rem; color: #ff0055; text-shadow: 0 0 20px #ff0055; animation: glitch 0.5s infinite; margin-bottom: 20px;">
                    ⚠ DISQUALIFIED ⚠
                </h1>
                <p style="font-size: 1.2rem; margin: 20px 0; color: #ffffff;">
                    ACCESS DENIED - MAXIMUM FAILED ATTEMPTS EXCEEDED
                </p>
                <p style="font-size: 1rem; margin: 20px 0; opacity: 0.8;">
                    You have been permanently disqualified from this CTF competition.
                </p>
                <div style="margin: 30px 0; padding: 20px; background: rgba(0, 0, 0, 0.5); border-left: 4px solid #ff0055;">
                    <p style="font-size: 0.9rem; color: #ff0055;">VIOLATION: 3 consecutive incorrect flag submissions</p>
                    <p style="font-size: 0.9rem; margin-top: 10px;">STATUS: TERMINATED</p>
                </div>
                <p style="font-size: 0.8rem; margin-top: 30px; opacity: 0.6;">
                    Contact the administrator if you believe this is an error.
                </p>
                <button onclick="location.reload()" style="margin-top: 30px; padding: 15px 30px; background: transparent; border: 2px solid #ff0055; color: #ff0055; font-family: 'Orbitron', sans-serif; font-size: 1rem; cursor: pointer; text-transform: uppercase; transition: all 0.3s;">
                    RETRY WITH NEW USERNAME
                </button>
            </div>
        </div>
    `;
    playErrorAnimation();
}

// Create matrix rain effect
function createMatrixRain() {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '0';
    canvas.style.opacity = '0.15';
    document.body.insertBefore(canvas, document.body.firstChild);

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*(){}[]';
    const fontSize = 14;
    const columns = canvas.width / fontSize;
    const drops = Array(Math.floor(columns)).fill(1);

    function draw() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#00ff41';
        ctx.font = fontSize + 'px monospace';

        for (let i = 0; i < drops.length; i++) {
            const text = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);

            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }
    }

    setInterval(draw, 50);

    // Resize handler
    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
}

// Add animations to CSS dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes flash {
        0%, 100% { background-color: #000; }
        50% { background-color: #001a00; }
    }
    
    @keyframes errorFlash {
        0%, 100% { background-color: #000; }
        50% { background-color: #1a0000; }
    }
    
    @keyframes warningFlash {
        0%, 100% { background-color: #000; }
        50% { background-color: #1a1000; }
    }
`;
document.head.appendChild(style);

// Easter egg: Konami code
let konamiCode = [];
const konamiSequence = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

document.addEventListener('keydown', (e) => {
    konamiCode.push(e.key);
    konamiCode = konamiCode.slice(-10);

    if (konamiCode.join(',') === konamiSequence.join(',')) {
        activateEasterEgg();
    }
});

function activateEasterEgg() {
    const body = document.body;
    body.style.animation = 'rainbow 2s linear infinite';
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes rainbow {
            0% { filter: hue-rotate(0deg); }
            100% { filter: hue-rotate(360deg); }
        }
    `;
    document.head.appendChild(style);

    setTimeout(() => {
        body.style.animation = '';
    }, 5000);
}

// Console message for hackers
console.log('%c🚩 CTF SUBMISSION PORTAL', 'color: #00ff41; font-size: 20px; font-weight: bold;');
console.log('%cLooking for flags? Try submitting one above! 😉', 'color: #00d4ff; font-size: 14px;');
console.log('%cHint: Konami code works here...', 'color: #8f8f8f; font-size: 12px;');
