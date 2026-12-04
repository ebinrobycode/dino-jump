const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 600;
canvas.height = 200;

const COLORS = {
    blue: '#00f2ff',
    pink: '#ff00de',
    purple: '#bc13fe',
    bg: '#050505'
};

let state = 'START', score = 0, playerName = 'PLAYER';
let topScores = JSON.parse(localStorage.getItem('dinoTopPlusNames')) || [
    { name: 'CHROME', score: 1000 },
    { name: 'DINO', score: 500 },
    { name: 'GUEST', score: 200 },
    { name: 'PLAYER', score: 100 }
];
let highScore = topScores[0].score;
let obstacles = [], particles = [], gameSpeed = 6, frame = 0, lastTime = 0;
let isNight = false; // Not used but kept for logic simplicity

const el = (id) => document.getElementById(id);
const updateScore = () => {
    el('current-score').textContent = score.toString().padStart(5, '0');
    el('high-score').textContent = `HI ${highScore.toString().padStart(5, '0')}`;
};
updateScore();

// Pixel Art Drawing Functions
function drawPixel(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
}

// Simple Dino Sprite Data (10x10 grid-ish)
const DINO_RUN1 = [
    "      XXXX", "     XXXXXX", "     XX X X", "     XXXXXX", "     XXXX", "     XXXXXX", "X    XXXX", "XX  XXXXX", "XXXXXXXX", "  XX  XX"
];
const DINO_RUN2 = [
    "      XXXX", "     XXXXXX", "     XX X X", "     XXXXXX", "     XXXX", "     XXXXXX", "X    XXXX", "XX  XXXXX", "XXXXXXXX", " XX    XX"
];
const DINO_DUCK = [
    "            ", "            ", "            ", "            ", "      XXXXXX", "     XXXXXXXX", "X    XX X X X", "XX  XXXXXXXXX", "XXXXXXXXXXXXX", "  XX    XX   "
];

class Dino {
    constructor() {
        this.x = 50; this.y = 150; this.w = 40; this.h = 40;
        this.dy = 0; this.jumpF = 11; this.g = 0.6; this.onG = true;
        this.isDucking = false;
    }
    jump() { if (this.onG && !this.isDucking) { this.dy = -this.jumpF; this.onG = false; } }
    duck(val) {
        if (this.onG) {
            this.isDucking = val;
            this.h = val ? 25 : 40;
            this.y = val ? 165 : 150;
        }
    }
    update() {
        if (!this.onG) { this.dy += this.g; this.y += this.dy; }
        if (this.y > 150 && !this.isDucking) { this.y = 150; this.dy = 0; this.onG = true; }
        if (this.y > 165 && this.isDucking) { this.y = 165; this.dy = 0; this.onG = true; }
    }
    draw() {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = COLORS.blue;
        ctx.fillStyle = COLORS.blue;

        // T-Rex Pixel Art Style with Black Detail Pixels
        if (this.isDucking) {
            // Body & Tail
            ctx.fillRect(this.x, this.y, 50, 25);
            ctx.fillRect(this.x - 10, this.y + 5, 10, 10);
            ctx.fillRect(this.x - 15, this.y + 8, 5, 4);
            // Long Snout
            ctx.fillRect(this.x + 40, this.y - 10, 25, 15);
            // Tiny Arm
            ctx.fillRect(this.x + 42, this.y + 10, 6, 4);
            // -- Black Details --
            ctx.fillStyle = COLORS.bg;
            ctx.fillRect(this.x + 58, this.y - 6, 3, 3);   // Eye
            ctx.fillRect(this.x + 55, this.y + 2, 10, 2);   // Mouth line
            ctx.fillRect(this.x + 15, this.y + 15, 5, 10);  // Leg gap
        } else {
            // Body & Tail
            ctx.fillRect(this.x + 5, this.y, 35, 30);
            ctx.fillRect(this.x - 10, this.y + 5, 15, 15);
            ctx.fillRect(this.x - 15, this.y + 10, 5, 6);
            // Predatory Snout
            ctx.fillRect(this.x + 25, this.y - 15, 30, 20);
            // Tiny Arm
            ctx.fillRect(this.x + 35, this.y + 10, 8, 5);
            // -- Black Details --
            ctx.fillStyle = COLORS.bg;
            ctx.fillRect(this.x + 45, this.y - 10, 4, 4);   // Eye
            ctx.fillRect(this.x + 45, this.y, 10, 2);        // Mouth line
            ctx.fillRect(this.x + 18, this.y + 15, 4, 15);   // Leg separation
            ctx.fillRect(this.x + 35, this.y + 8, 8, 2);     // Arm outline
            // Legs (animation)
            ctx.fillStyle = COLORS.blue;
            if (state === 'PLAYING' && (Math.floor(frame / 10) % 2 === 0)) {
                ctx.fillRect(this.x + 10, this.y + 30, 8, 10);
                ctx.fillRect(this.x + 30, this.y + 30, 8, 5);
            } else {
                ctx.fillRect(this.x + 10, this.y + 30, 8, 5);
                ctx.fillRect(this.x + 30, this.y + 30, 8, 10);
            }
        }
        ctx.restore();
    }
}

class Obstacle {
    constructor(type) {
        this.type = type; // 'cactus' or 'bird'
        this.x = 600;
        if (type === 'cactus') {
            this.count = Math.floor(Math.random() * 3) + 1; // 1-3 cacti in a cluster
            this.w = 15 * this.count + (this.count - 1) * 5;
            this.h = 35 + Math.random() * 15;
            this.y = 190 - this.h;
        } else {
            this.w = 46; this.h = 30;
            const heights = [140, 100, 60];
            this.y = heights[Math.floor(Math.random() * 3)];
        }
    }
    update() { this.x -= gameSpeed; }
    draw() {
        ctx.save();
        const color = this.type === 'cactus' ? COLORS.pink : COLORS.purple;
        ctx.shadowBlur = 10;
        ctx.shadowColor = color;
        ctx.fillStyle = color;

        if (this.type === 'cactus') {
            for (let i = 0; i < this.count; i++) {
                const cx = this.x + (i * 20);
                const cy = 190 - this.h + (i % 2 * 5); // Slight height variation in cluster
                const ch = this.h - (i % 2 * 5);

                // Main trunk
                ctx.fillRect(cx + 5, cy, 6, ch);
                // Arms
                ctx.fillRect(cx, cy + 10, 5, 12); // Left arm
                ctx.fillRect(cx, cy + 20, 10, 4);
                ctx.fillRect(cx + 11, cy + 5, 5, 10); // Right arm
                ctx.fillRect(cx + 6, cy + 13, 10, 4);
                // Prickles (tiny dots)
                ctx.fillStyle = COLORS.bg;
                ctx.fillRect(cx + 7, cy + 5, 2, 2);
                ctx.fillRect(cx + 7, cy + 25, 2, 2);
                ctx.fillStyle = color;
            }
        } else {
            // Flying Dragon (Pterodactyl)
            const headX = this.x + 30;
            const wingY = (Math.floor(frame / 10) % 2 === 0) ? -15 : 15;

            // Body
            ctx.fillRect(this.x + 10, this.y, 25, 10);
            // Head
            ctx.fillRect(headX, this.y - 5, 15, 10);
            ctx.fillRect(headX + 10, this.y + 2, 8, 4); // Beak
            // Tail
            ctx.fillRect(this.x, this.y + 2, 10, 4);
            // Wings
            if (wingY < 0) { // Wing up
                ctx.fillRect(this.x + 15, this.y + wingY, 10, 20);
            } else { // Wing down
                ctx.fillRect(this.x + 15, this.y + 5, 10, 20);
            }
        }
        ctx.restore();
    }
}

class Particle {
    constructor(x, y) {
        this.x = x; this.y = y;
        this.vx = (Math.random() - 0.5) * (Math.random() * 20);
        this.vy = (Math.random() - 0.5) * (Math.random() * 20);
        this.size = Math.random() * 6;
        this.a = 1;
        this.color = [COLORS.blue, COLORS.pink, COLORS.purple][Math.floor(Math.random() * 3)];
    }
    update() { this.x += this.vx; this.y += this.vy; this.a -= 0.015; }
    draw() {
        ctx.save();
        ctx.globalAlpha = this.a;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, 7); ctx.fill();
        ctx.restore();
    }
}

const dino = new Dino();

function startGame() {
    state = 'COUNTDOWN';
    let count = 3;
    el('overlay').classList.add('visible');
    el('start-screen').classList.add('hidden');
    el('game-over-screen').classList.add('hidden');
    el('countdown-screen').classList.remove('hidden');

    const cd = setInterval(() => {
        el('countdown-number').textContent = --count || '(STARTING)';
        if (count < 0) {
            clearInterval(cd); state = 'PLAYING';
            el('overlay').classList.remove('visible');
            score = 0; obstacles = []; particles = []; gameSpeed = 6;
            // No need to set document.body.className as it's static neon dark now
        }
    }, 800);
}

function gameOver() {
    state = 'OVER';
    // BLAST effect!
    for (let i = 0; i < 60; i++) particles.push(new Particle(dino.x + 20, dino.y + 20));

    // Screen Shake
    el('game-container').classList.add('shake');
    setTimeout(() => el('game-container').classList.remove('shake'), 500);

    // Update Ranking
    topScores.push({ name: playerName, score: score });
    topScores.sort((a, b) => b.score - a.score);
    topScores = topScores.slice(0, 4);
    localStorage.setItem('dinoTopPlusNames', JSON.stringify(topScores));
    highScore = topScores[0].score;

    setTimeout(() => {
        el('overlay').classList.add('visible');
        el('countdown-screen').classList.add('hidden');
        el('game-over-screen').classList.remove('hidden');
        el('final-score').textContent = score;

        // Display Ranking
        const list = el('ranking-list');
        list.innerHTML = '';
        topScores.forEach((s, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<span>#${i + 1} ${s.name}</span> <span>${s.score.toString().padStart(5, '0')}</span>`;
            list.appendChild(li);
        });

        updateScore();
    }, 1000);
}

function loop() {
    // Clear handled by CSS background if possible, or just fill
    ctx.clearRect(0, 0, 600, 200);

    // Ground line
    ctx.save();
    ctx.shadowBlur = 5;
    ctx.shadowColor = COLORS.blue;
    ctx.strokeStyle = COLORS.blue;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 190); ctx.lineTo(600, 190); ctx.stroke();
    ctx.restore();

    if (state === 'PLAYING') {
        frame++; score++;
        if (frame % 5 === 0) updateScore();

        // Speed scaling
        if (frame % 500 === 0) gameSpeed += 0.2;

        // Day/Night cycle removed for consistent neon theme

        // Spawn logic
        const spawnRate = Math.max(40, 100 - gameSpeed * 5);
        if (frame % Math.floor(spawnRate) === 0) {
            const type = score > 400 && Math.random() > 0.7 ? 'bird' : 'cactus';
            obstacles.push(new Obstacle(type));
        }

        dino.update();
        obstacles.forEach((o, i) => {
            o.update();
            // Collision
            const dx = dino.x + 5, dy = dino.y + 5, dw = dino.w - 10, dh = dino.h - 10;
            if (dx < o.x + o.w && dx + dw > o.x && dy < o.y + o.h && dy + dh > o.y) gameOver();
            if (o.x < -50) obstacles.splice(i, 1);
        });
    }

    dino.draw();
    obstacles.forEach(o => o.draw());
    particles.forEach((p, i) => { p.update(); p.draw(); if (p.a <= 0) particles.splice(i, 1); });

    requestAnimationFrame(loop);
}

// Input Handling
const keys = {};

function adminEntry() {
    const name = window.prompt("ADMIN: Enter player name:", "ADMIN");
    if (name === null) return;
    const rawValue = window.prompt(`ADMIN: Enter score for ${name} (0-99999):`);
    const val = parseInt(rawValue);
    if (!isNaN(val) && val >= 0) {
        topScores.push({ name: name.toUpperCase(), score: val });
        topScores.sort((a, b) => b.score - a.score);
        topScores = topScores.slice(0, 4);
        localStorage.setItem('dinoTopPlusNames', JSON.stringify(topScores));
        highScore = topScores[0].score;
        updateScore();
        alert(`Score ${val} for ${name} added!`);
        if (state === 'OVER') {
            const list = el('ranking-list');
            list.innerHTML = '';
            topScores.forEach((s, i) => {
                const li = document.createElement('li');
                li.innerHTML = `<span>#${i + 1} ${s.name}</span> <span>${s.score.toString().padStart(5, '0')}</span>`;
                list.appendChild(li);
            });
        }
    }
}

window.onkeydown = (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyA') {
        adminEntry();
    }
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        if (state === 'PLAYING') dino.jump();
        else if (state !== 'COUNTDOWN') startGame();
    }
    if (e.code === 'ArrowDown' && state === 'PLAYING') dino.duck(true);
};
window.onkeyup = (e) => {
    keys[e.code] = false;
    if (e.code === 'ArrowDown') dino.duck(false);
};

el('start-button').onclick = startGame;
el('restart-button').onclick = startGame;
loop();
