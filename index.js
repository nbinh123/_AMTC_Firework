// Fireworks Canvas Setup
const fireworksCanvas = document.getElementById('fireworks-canvas');
const fireworksCtx = fireworksCanvas.getContext('2d');

function resizeCanvas() {
    fireworksCanvas.width = window.innerWidth;
    fireworksCanvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Fireworks
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.alpha = 1;
        this.decay = Math.random() * 0.02 + 0.01;
        this.gravity = 0.1;
        this.size = Math.random() * settings.particleSize + 1;
    }

    update() {
        this.vx *= 0.98;
        this.vy *= 0.98;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
    }

    draw() {
        fireworksCtx.save();
        fireworksCtx.globalAlpha = this.alpha;
        fireworksCtx.fillStyle = this.color;
        fireworksCtx.beginPath();
        fireworksCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        fireworksCtx.fill();

        // Glow effect
        fireworksCtx.shadowBlur = 15;
        fireworksCtx.shadowColor = this.color;
        fireworksCtx.fill();
        fireworksCtx.restore();
    }
}
class Firework {
    constructor(x, y, launchMode = 'vertical') {
        // 1. XỬ LÝ CHẾ ĐỘ (Mixed Logic)
        // Nếu đang chọn chế độ Mixed, mỗi viên pháo sẽ tự random xem mình là thẳng hay xiên
        if (launchMode === 'mixed') {
            this.mode = Math.random() < 0.5 ? 'vertical' : 'angle';
        } else {
            this.mode = launchMode;
        }

        this.exploded = false;
        this.particles = [];
        this.trail = [];
        this.rocketSize = settings.rocketSize;
        this.colors = this.getRandomColors();
        this.trailColor = this.colors[0];

        // Vật lý cơ bản
        this.acceleration = settings.acceleration;
        this.gravity = 0.15;
        this.friction = 0.98;

        // 2. THIẾT LẬP TỌA ĐỘ THEO CHẾ ĐỘ ĐÃ CHỐT (this.mode)
        if (this.mode === 'vertical') {
            // === CHẾ ĐỘ THẲNG ===
            this.x = x; // Nhận x từ setInterval (có tính margin)
            this.y = fireworksCanvas.height;
            this.targetX = x;
            this.targetY = y; // Nhận y từ setInterval (độ cao nổ)

            // Vận tốc khởi điểm thấp, tăng tốc dần
            const angle = -Math.PI / 2;
            const initialSpeed = 2;
            this.vx = Math.cos(angle) * initialSpeed;
            this.vy = Math.sin(angle) * initialSpeed;

        } else {
            // === CHẾ ĐỘ XIÊN (ĐÃ SỬA) ===
            // Xuất phát: Bất kỳ đâu ở mép dưới màn hình (trừ lề nhỏ để không bị mất hình)
            this.x = (Math.random() * (fireworksCanvas.width - 100)) + 50;
            this.y = fireworksCanvas.height;

            // Điểm đích: Random toàn màn hình
            this.targetX = Math.random() * fireworksCanvas.width;

            // Để đảm bảo "xiên", ta tránh trường hợp đích và nguồn quá gần nhau (như bắn thẳng)
            // Nếu quá gần, ta đẩy targetX ra xa một chút
            if (Math.abs(this.targetX - this.x) < 100) {
                this.targetX = this.targetX < fireworksCanvas.width / 2 ? this.targetX + 200 : this.targetX - 200;
            }

            // Độ cao nổ: Random từ 10% đến 60% chiều cao màn hình
            this.targetY = (Math.random() * (fireworksCanvas.height * 0.5)) + (fireworksCanvas.height * 0.1);

            // Tính góc và lực bắn
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            const distance = Math.hypot(this.targetX - this.x, this.targetY - this.y);

            // Công thức lực bắn để đảm bảo bay tới nơi
            const initialSpeed = 13 + (distance / 120) + (Math.random() * 3);

            this.vx = Math.cos(angle) * initialSpeed;
            this.vy = Math.sin(angle) * initialSpeed;
        }
    }

    getRandomColors() {
        const colorSets = [
            ['#ff0066', '#ff6600', '#ffff00'],
            ['#00ffff', '#0066ff', '#ff00ff'],
            ['#00ff88', '#ffff00', '#ff0088'],
            ['#ff0000', '#ffaa00', '#ffff00'],
            ['#00ff00', '#00ffff', '#0088ff'],
            ['#ffffff', '#88ccff', '#0000ff'] // Thêm màu trắng xanh
        ];
        return colorSets[Math.floor(Math.random() * colorSets.length)];
    }

    update() {
        if (!this.exploded) {
            this.trail.push({ x: this.x, y: this.y, alpha: 1 });
            if (this.trail.length > settings.trailLength) this.trail.shift();

            if (this.mode === 'vertical') {
                // === LOGIC MỚI CHO CHẾ ĐỘ THẲNG ===

                if (this.y > this.targetY) {
                    // Giai đoạn 1: Chưa tới đích -> Bật động cơ (Gia tốc mạnh)
                    // Bay nhanh vút lên
                    const angle = -Math.PI / 2;
                    this.vx += Math.cos(angle) * settings.acceleration;
                    this.vy += Math.sin(angle) * settings.acceleration;
                } else {
                    // Giai đoạn 2: Đã qua đích -> Tắt động cơ (Chỉ còn quán tính & trọng lực)
                    // Lúc này nó sẽ tự chậm dần lại rồi rơi xuống
                    this.vy += this.gravity * 0.8; // Trọng lực tác động (nhân hệ số để rơi mềm mại)

                    // Tạo hiệu ứng rung lắc nhẹ khi hết nhiên liệu (tùy chọn)
                    this.x += (Math.random() - 0.5) * 0.5;
                }

            } else {
                // === LOGIC CHẾ ĐỘ XIÊN (GIỮ NGUYÊN) ===
                this.vx *= this.friction;
                this.vy *= this.friction;
                this.vy += this.gravity;
            }

            // Cập nhật vị trí
            this.x += this.vx;
            this.y += this.vy;

            // === ĐIỀU KIỆN NỔ ===
            if (this.mode === 'vertical') {
                // Logic nổ mới:
                // 1. Phải đã vượt qua độ cao target (this.y < this.targetY)
                // 2. VÀ Phải bắt đầu rơi xuống (this.vy > 0.5)
                // Số 0.5 giúp nó rơi rõ một chút rồi mới nổ, tạo cảm giác "hẫng"
                if (this.y < this.targetY && this.vy >= 0.5) {
                    this.explode();
                }

                // Phòng hờ: Nếu lỡ bay quá cao ra khỏi màn hình thì cũng nổ luôn cho đỡ lag
                if (this.y < -50) this.explode();

            } else {
                // Logic nổ xiên
                if (this.vy >= -1 || this.y > fireworksCanvas.height) {
                    this.explode();
                }
            }
        } else {
            this.particles = this.particles.filter(p => p.alpha > 0);
            this.particles.forEach(p => p.update());
        }

        this.trail.forEach(t => t.alpha -= 0.05);
        this.trail = this.trail.filter(t => t.alpha > 0);
    }

    explode() {
        this.exploded = true;
        const patterns = ['circle', 'heart', 'ring', 'star', 'spiral'];
        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        this.createPattern(pattern);
    }

    createPattern(pattern) {
        const particleCount = 100;
        const scale = settings.explosionScale;
        // ... (Copy y nguyên code cũ của hàm này) ...

        // Copy lại đoạn switch case pattern cũ của bạn vào đây
        switch (pattern) {
            case 'circle':
                for (let i = 0; i < particleCount; i++) {
                    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
                    const particle = new Particle(this.x, this.y, color);
                    particle.vx *= scale;
                    particle.vy *= scale;
                    this.particles.push(particle);
                }
                break;
            case 'heart':
                for (let i = 0; i < particleCount; i++) {
                    const t = (i / particleCount) * Math.PI * 2;
                    const x = 16 * Math.pow(Math.sin(t), 3);
                    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
                    const particle = new Particle(this.x, this.y, color);
                    particle.vx = x * 0.3 * scale;
                    particle.vy = y * 0.3 * scale;
                    this.particles.push(particle);
                }
                break;
            case 'ring':
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * Math.PI * 2;
                    const speed = (4 + Math.random() * 2) * scale;
                    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
                    const particle = new Particle(this.x, this.y, color);
                    particle.vx = Math.cos(angle) * speed;
                    particle.vy = Math.sin(angle) * speed;
                    this.particles.push(particle);
                }
                break;
            case 'star':
                const points = 5;
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * Math.PI * 2;
                    const pointAngle = Math.floor(angle / (Math.PI * 2 / points)) * (Math.PI * 2 / points);
                    const nextPointAngle = pointAngle + (Math.PI * 2 / points);
                    const innerRadius = 2;
                    const outerRadius = 5;

                    let speed;
                    if (Math.abs(angle - pointAngle) < Math.abs(angle - nextPointAngle)) {
                        speed = outerRadius;
                    } else {
                        speed = innerRadius + (outerRadius - innerRadius) * (Math.abs(angle - pointAngle) / (Math.PI * 2 / points));
                    }
                    speed *= scale;
                    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
                    const particle = new Particle(this.x, this.y, color);
                    particle.vx = Math.cos(angle) * speed;
                    particle.vy = Math.sin(angle) * speed;
                    this.particles.push(particle);
                }
                break;
            case 'spiral':
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * Math.PI * 4;
                    const radius = (i / particleCount) * 6 * scale;
                    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
                    const particle = new Particle(this.x, this.y, color);
                    particle.vx = Math.cos(angle) * radius;
                    particle.vy = Math.sin(angle) * radius;
                    this.particles.push(particle);
                }
                break;
        }
    }

    draw() {
        // ... (Copy y nguyên code cũ của hàm này) ...
        if (!this.exploded) {
            if (this.trail.length > 1) {
                fireworksCtx.save();
                const gradient = fireworksCtx.createLinearGradient(
                    this.trail[0].x, this.trail[0].y,
                    this.x, this.y
                );
                gradient.addColorStop(0, this.trailColor + '00');
                gradient.addColorStop(0.5, this.trailColor + 'AA');
                gradient.addColorStop(1, this.trailColor + 'FF');

                fireworksCtx.strokeStyle = gradient;
                fireworksCtx.lineWidth = this.rocketSize * settings.trailWidth;
                fireworksCtx.lineCap = 'round';
                fireworksCtx.shadowBlur = settings.trailGlow;
                fireworksCtx.shadowColor = this.trailColor;

                fireworksCtx.beginPath();
                fireworksCtx.moveTo(this.trail[0].x, this.trail[0].y);

                for (let i = 1; i < this.trail.length; i++) {
                    fireworksCtx.lineTo(this.trail[i].x, this.trail[i].y);
                }
                fireworksCtx.lineTo(this.x, this.y);
                fireworksCtx.stroke();
                fireworksCtx.restore();
            }

            fireworksCtx.save();
            fireworksCtx.fillStyle = '#ffffff';
            fireworksCtx.beginPath();
            fireworksCtx.arc(this.x, this.y, this.rocketSize, 0, Math.PI * 2);
            fireworksCtx.fill();
            fireworksCtx.shadowBlur = 15;
            fireworksCtx.shadowColor = this.trailColor;
            fireworksCtx.fill();
            fireworksCtx.restore();
        } else {
            this.particles.forEach(p => p.draw());
        }
    }

    isDead() {
        return this.exploded && this.particles.length === 0;
    }
}



// Main Animation
const fireworks = [];
let time = 0;

// Settings
const settings = {
    rocketSize: 3,
    acceleration: 0.1,
    explosionHeight: 40,
    particleSize: 2,
    explosionScale: 1,
    launchMode: 'vertical',
    trailLength: 30,
    trailGlow: 20,
    trailWidth: 1.5,
    maxFireworks: 15,
    marginX: 100  // Margin 100px mỗi bên
};

// Control Handlers
{
    // Toggle controls
    document.getElementById('toggleControls').addEventListener('click', () => {
        const controls = document.querySelector('.controls');
        controls.classList.toggle('collapsed');
    });

    document.getElementById('marginX').addEventListener('input', (e) => {
        settings.marginX = parseInt(e.target.value);
        document.getElementById('marginXValue').textContent = e.target.value + 'px';
    });

    // Control handlers
    document.getElementById('rocketSize').addEventListener('input', (e) => {
        settings.rocketSize = parseFloat(e.target.value);
        document.getElementById('rocketSizeValue').textContent = e.target.value;
    });

    document.getElementById('acceleration').addEventListener('input', (e) => {
        settings.acceleration = parseFloat(e.target.value);
        document.getElementById('accelerationValue').textContent = e.target.value;
    });

    document.getElementById('explosionHeight').addEventListener('input', (e) => {
        settings.explosionHeight = parseFloat(e.target.value);
        document.getElementById('explosionHeightValue').textContent = e.target.value + '%';
    });

    document.getElementById('particleSize').addEventListener('input', (e) => {
        settings.particleSize = parseFloat(e.target.value);
        document.getElementById('particleSizeValue').textContent = e.target.value;
    });

    document.getElementById('explosionScale').addEventListener('input', (e) => {
        settings.explosionScale = parseFloat(e.target.value);
        document.getElementById('explosionScaleValue').textContent = e.target.value + 'x';
    });

    document.getElementById('trailLength').addEventListener('input', (e) => {
        settings.trailLength = parseFloat(e.target.value);
        document.getElementById('trailLengthValue').textContent = e.target.value;
    });

    document.getElementById('trailGlow').addEventListener('input', (e) => {
        settings.trailGlow = parseFloat(e.target.value);
        document.getElementById('trailGlowValue').textContent = e.target.value;
    });

    document.getElementById('trailWidth').addEventListener('input', (e) => {
        settings.trailWidth = parseFloat(e.target.value);
        document.getElementById('trailWidthValue').textContent = e.target.value + 'x';
    });

    document.getElementById('maxFireworks').addEventListener('input', (e) => {
        settings.maxFireworks = parseInt(e.target.value);
        document.getElementById('maxFireworksValue').textContent = e.target.value;
    });

    // Launch mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.launchMode = btn.dataset.mode;
        });
    });

}

function animate() {
    time += 0.01;

    // Black background with fade effect
    fireworksCtx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    fireworksCtx.fillRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);

    // Update and draw fireworks
    for (let i = fireworks.length - 1; i >= 0; i--) {
        fireworks[i].update();
        fireworks[i].draw();

        if (fireworks[i].isDead()) {
            fireworks.splice(i, 1);
        }
    }

    requestAnimationFrame(animate);
}

// Auto launch fireworks with limit
// setInterval(() => {
//     if (fireworks.length < settings.maxFireworks) {
//         // Thêm margin cho vị trí x
//         const x = settings.marginX + Math.random() * (fireworksCanvas.width - settings.marginX * 2);
//         const y = Math.random() * fireworksCanvas.height * (settings.explosionHeight / 100) + 100;
//         fireworks.push(new Firework(x, y, settings.launchMode));
//     }
// }, 1000);
// Auto launch fireworks with limit
setInterval(() => {
    if (fireworks.length < settings.maxFireworks) {
        // ... (phần x giữ nguyên) ...
        const x = settings.marginX + Math.random() * (fireworksCanvas.width - settings.marginX * 2);

        // === SỬA CÔNG THỨC Y Ở ĐÂY ===
        // Logic cũ: 10% -> gần 0 (đỉnh màn hình) -> SAI Ý NGƯỜI DÙNG
        // Logic mới: 10% -> gần height (đáy màn hình) -> ĐÚNG
        // Trừ đi 200px để không bao giờ nổ quá sát đất
        const heightPercent = settings.explosionHeight / 100;
        const y = fireworksCanvas.height - (fireworksCanvas.height * heightPercent * 0.8) - 100;

        fireworks.push(new Firework(x, y, settings.launchMode));
    }
}, 1300);

// Click to launch
fireworksCanvas.addEventListener('click', (e) => {
    fireworks.push(new Firework(e.clientX, e.clientY, settings.launchMode));
});

animate();