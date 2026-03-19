// ==================== GAME SETUP ====================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let score = 0;
let lives = 3;
let gameRunning = true;
let fruits = [];
let bombs = [];
let particles = [];  // NEW: for juice effects
let combo = 0;       // NEW: combo counter
let comboTimer = 0;  // NEW: how long combo lasts
let screenShake = 0; // NEW: screen shake amount

const fruitTypes = ['🍎', '🍌', '🍊', '🍇', '🍉', '🥝', '🍓', '🍒'];
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');

// Mouse tracking for slicing
let mouseX = 0, mouseY = 0;
let lastMouseX = 0, lastMouseY = 0;
let isMouseDown = false;
let slicePoints = []; // NEW: store slice path

// ==================== CREATE ITEMS ====================
function createFruit() {
    return {
        x: Math.random() * (canvas.width - 100) + 50,
        y: canvas.height - 20,
        type: fruitTypes[Math.floor(Math.random() * fruitTypes.length)],
        speedY: Math.random() * 6 + 8,
        speedX: (Math.random() - 0.5) * 5,
        radius: 30,
        rotation: 0,        // NEW: for spinning
        rotationSpeed: (Math.random() - 0.5) * 0.2
    };
}

function createBomb() {
    return {
        x: Math.random() * (canvas.width - 100) + 50,
        y: canvas.height - 20,
        type: '💣',
        speedY: Math.random() * 5 + 7,
        speedX: (Math.random() - 0.5) * 4,
        radius: 30,
        pulse: 0  // NEW: for pulsing effect
    };
}

// ==================== PARTICLE EFFECT ====================
function createParticles(x, y, isBomb = false) {
    let count = isBomb ? 15 : 10;
    let color = isBomb ? 'red' : ['yellow', 'orange', 'white'][Math.floor(Math.random() * 3)];
    
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 1.0,
            color: color,
            size: Math.random() * 5 + 3
        });
    }
}

// ==================== SPAWN ITEMS ====================
function spawnItems() {
    if (!gameRunning) return;
    if (Math.random() < 0.8) fruits.push(createFruit());
    if (Math.random() < 0.15) bombs.push(createBomb());
}
setInterval(spawnItems, 400);

// ==================== UPDATE POSITIONS ====================
function updatePositions() {
    // Update fruits
    for (let i = fruits.length - 1; i >= 0; i--) {
        let f = fruits[i];
        f.y -= f.speedY;
        f.x += f.speedX;
        f.speedY -= 0.15;
        f.rotation += f.rotationSpeed;  // Spin fruit
        
        if (f.y < -50 || f.y > canvas.height + 50 || f.x < -50 || f.x > canvas.width + 50) {
            fruits.splice(i, 1);
            if (gameRunning) {
                lives--;
                combo = 0;  // Miss breaks combo
                livesElement.textContent = lives;
                if (lives <= 0) {
                    gameRunning = false;
                    alert(`Game Over! Score: ${score}`);
                }
            }
        }
    }
    
    // Update bombs
    for (let i = bombs.length - 1; i >= 0; i--) {
        let b = bombs[i];
        b.y -= b.speedY;
        b.x += b.speedX;
        b.speedY -= 0.15;
        b.pulse = (b.pulse + 0.1) % (Math.PI * 2);  // Pulse effect
        
        if (b.y < -50 || b.y > canvas.height + 50 || b.x < -50 || b.x > canvas.width + 50) {
            bombs.splice(i, 1);
        }
    }
    
    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2;  // Gravity
        p.life -= 0.02;  // Fade out
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
    
    // Update combo timer
    if (comboTimer > 0) {
        comboTimer--;
    } else {
        combo = 0;
    }
    
    // Update screen shake
    if (screenShake > 0) {
        screenShake -= 0.5;
    }
}

// ==================== DISTANCE TO LINE ====================
function distanceToLine(px, py, x1, y1, x2, y2) {
    let dx = x2 - x1;
    let dy = y2 - y1;
    let length = Math.sqrt(dx*dx + dy*dy);
    
    if (length === 0) return Math.sqrt((px-x1)*(px-x1) + (py-y1)*(py-y1));
    
    let t = ((px - x1) * dx + (py - y1) * dy) / (length * length);
    t = Math.max(0, Math.min(1, t));
    
    let projX = x1 + t * dx;
    let projY = y1 + t * dy;
    
    return Math.sqrt((px-projX)*(px-projX) + (py-projY)*(py-projY));
}

// ==================== CHECK SLICE LINE ====================
function checkSliceLine(x1, y1, x2, y2) {
    let slicedAnything = false;
    let sliceCount = 0;
    
    // Check fruits
    for (let i = fruits.length - 1; i >= 0; i--) {
        let f = fruits[i];
        let dist = distanceToLine(f.x, f.y, x1, y1, x2, y2);
        if (dist < f.radius * 1.5) {
            fruits.splice(i, 1);
            createParticles(f.x, f.y);
            sliceCount++;
            slicedAnything = true;
            screenShake = 5;  // Small shake
            
            // Combo bonus
            if (combo > 1) {
                score += 20 * combo;
            } else {
                score += 10;
            }
            scoreElement.textContent = score;
        }
    }
    
    // Check bombs
    for (let i = bombs.length - 1; i >= 0; i--) {
        let b = bombs[i];
        let dist = distanceToLine(b.x, b.y, x1, y1, x2, y2);
        if (dist < b.radius * 1.5) {
            bombs.splice(i, 1);
            createParticles(b.x, b.y, true);
            lives--;
            screenShake = 15;  // Big shake
            combo = 0;
            livesElement.textContent = lives;
            slicedAnything = true;
            
            if (lives <= 0) {
                gameRunning = false;
                alert(`Game Over! Score: ${score}`);
            }
        }
    }
    
    // Update combo
    if (sliceCount > 1) {
        combo += sliceCount - 1;
        comboTimer = 30;
    } else if (slicedAnything) {
        combo = 1;
        comboTimer = 30;
    }
}

// ==================== MOUSE EVENTS ====================
canvas.addEventListener('mousedown', (e) => {
    isMouseDown = true;
    slicePoints = [];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouseX = (e.clientX - rect.left) * scaleX;
    mouseY = (e.clientY - rect.top) * scaleY;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
    slicePoints.push({x: mouseX, y: mouseY});
});

canvas.addEventListener('mouseup', () => {
    isMouseDown = false;
});

canvas.addEventListener('mousemove', (e) => {
    if (!gameRunning) return;
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    lastMouseX = mouseX;
    lastMouseY = mouseY;
    mouseX = (e.clientX - rect.left) * scaleX;
    mouseY = (e.clientY - rect.top) * scaleY;
    
    if (isMouseDown) {
        slicePoints.push({x: mouseX, y: mouseY});
        // Keep last 20 points for trail
        if (slicePoints.length > 20) slicePoints.shift();
        
        // Check for slices along the movement
        checkSliceLine(lastMouseX, lastMouseY, mouseX, mouseY);
    }
});

// ==================== DRAW EVERYTHING ====================
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply screen shake
    if (screenShake > 0) {
        ctx.save();
        ctx.translate(
            (Math.random() - 0.5) * screenShake,
            (Math.random() - 0.5) * screenShake
        );
    }
    
    // Sky gradient
    let gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw particles
    particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
    
    // Draw fruits with rotation
    fruits.forEach(f => {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotation);
        ctx.font = '50px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(f.type, 0, 0);
        ctx.restore();
    });
    
    // Draw bombs with pulse
    bombs.forEach(b => {
        ctx.save();
        ctx.translate(b.x, b.y);
        
        // Pulse effect
        let pulseScale = 1 + Math.sin(b.pulse) * 0.1;
        ctx.scale(pulseScale, pulseScale);
        
        ctx.font = '50px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.type, 0, 0);
        
        // Red glow
        ctx.beginPath();
        ctx.arc(0, 0, b.radius, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
    });
    
    // Draw slice trail
    if (isMouseDown && slicePoints.length > 1) {
        ctx.beginPath();
        ctx.moveTo(slicePoints[0].x, slicePoints[0].y);
        for (let i = 1; i < slicePoints.length; i++) {
            ctx.lineTo(slicePoints[i].x, slicePoints[i].y);
        }
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 8;
        ctx.shadowColor = 'yellow';
        ctx.shadowBlur = 15;
        ctx.stroke();
        ctx.shadowBlur = 0;
    }
    
    // Draw combo
    if (combo > 1) {
        ctx.font = 'bold 40px Arial';
        ctx.fillStyle = 'gold';
        ctx.shadowColor = 'orange';
        ctx.shadowBlur = 10;
        ctx.fillText(`${combo}x COMBO!`, canvas.width/2, 100);
        ctx.shadowBlur = 0;
    }
    
    if (screenShake > 0) {
        ctx.restore();
    }
}

// ==================== RESTART GAME ====================
document.getElementById('restartBtn').addEventListener('click', () => {
    score = 0;
    lives = 3;
    gameRunning = true;
    fruits = [];
    bombs = [];
    particles = [];
    combo = 0;
    scoreElement.textContent = score;
    livesElement.textContent = lives;
});

// ==================== GAME LOOP ====================
function gameLoop() {
    if (gameRunning) {
        updatePositions();
        draw();
    }
    requestAnimationFrame(gameLoop);
}
gameLoop();