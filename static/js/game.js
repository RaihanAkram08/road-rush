/**
 * Road Rush Game - Obstacles Only
 */

class RoadRushGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game state
        this.score = 0;
        this.time = 0;
        this.speed = 1;
        this.gameRunning = false;
        this.gameOver = false;
        this.gameStartTime = 0;
        
        // Counter untuk obstacle yang berhasil dilewati
        this.obstaclesPassed = 0;
        this.totalObstaclesSpawned = 0;
        
        // Road
        this.road = {
            width: 300,
            x: this.canvas.width / 2 - 150,
            lanes: 4,
            laneWidth: 75
        };
        
        // Player
        this.player = {
            x: this.canvas.width / 2 - 25,
            y: this.canvas.height - 100,
            width: 50,
            height: 80,
            speed: 8,
            color: '#00b4d8'
        };
        
        // Obstacles (jebakan)
        this.obstacles = [];
        this.obstacleTypes = [
            { color: '#ffbe0b', width: 40, height: 60 },  // Mobil kuning
            { color: '#ff006e', width: 50, height: 40 },  // Truk merah
            { color: '#8338ec', width: 30, height: 70 },  // Bus ungu
            { color: '#fb5607', width: 35, height: 50 }   // Motor orange
        ];
        
        this.obstacleTimer = 0;
        this.obstacleSpawnRate = 60; // frame antara spawn obstacle
        
        // Input
        this.keys = {};
        
        this.setup();
        this.gameLoop();
    }
    
    setup() {
        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            if (e.key === ' ') this.restart();
            if (e.key === 'p' || e.key === 'P') this.togglePause();
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        // Button controls
        document.getElementById('startBtn').addEventListener('click', () => this.start());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        
        // Mobile controls
        const setupButton = (btnId, key) => {
            const btn = document.getElementById(btnId);
            btn.addEventListener('mousedown', () => this.keys[key] = true);
            btn.addEventListener('mouseup', () => this.keys[key] = false);
            btn.addEventListener('touchstart', (e) => {
                this.keys[key] = true;
                e.preventDefault();
            });
            btn.addEventListener('touchend', (e) => {
                this.keys[key] = false;
                e.preventDefault();
            });
        };
        
        setupButton('leftBtn', 'ArrowLeft');
        setupButton('rightBtn', 'ArrowRight');
    }
    
    start() {
        this.gameRunning = true;
        this.gameOver = false;
        this.score = 0;
        this.time = 0;
        this.speed = 1;
        this.obstacles = [];
        this.obstaclesPassed = 0;
        this.totalObstaclesSpawned = 0;
        this.gameStartTime = Date.now();
        
        // Reset UI
        this.updateUI();
        
        document.getElementById('startScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('pauseScreen').classList.add('hidden');
    }
    
    restart() {
        this.start();
    }
    
    togglePause() {
        if (this.gameRunning && !this.gameOver) {
            this.gameRunning = !this.gameRunning;
            if (!this.gameRunning) {
                document.getElementById('pauseScreen').classList.remove('hidden');
            } else {
                document.getElementById('pauseScreen').classList.add('hidden');
                this.gameStartTime = Date.now() - (this.time * 1000);
            }
        }
    }
    
    gameLoop() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw road
        this.drawRoad();
        
        // Update and draw if game is running
        if (this.gameRunning && !this.gameOver) {
            this.update();
        }
        
        // Always draw objects
        this.drawObstacles();
        this.drawPlayer();
        
        // Draw UI
        this.drawUI();
        
        // Continue loop
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Update time
        this.time = (Date.now() - this.gameStartTime) / 1000;
        
        // Increase speed over time
        this.speed = 1 + Math.floor(this.time / 10) * 0.2;
        
        // Update player
        if (this.keys.ArrowLeft && this.player.x > this.road.x) {
            this.player.x -= this.player.speed;
        }
        if (this.keys.ArrowRight && this.player.x < this.road.x + this.road.width - this.player.width) {
            this.player.x += this.player.speed;
        }
        
        // Spawn obstacles
        this.obstacleTimer++;
        if (this.obstacleTimer > this.obstacleSpawnRate / this.speed) {
            this.spawnObstacle();
            this.obstacleTimer = 0;
        }
        
        // Update obstacles
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.y += 4 * this.speed;
            
            // Check jika obstacle berhasil dilewati (keluar dari layar)
            if (obstacle.y > this.canvas.height) {
                this.obstacles.splice(i, 1);
                this.obstaclesPassed++;
                this.score += 10; // Tambah skor untuk setiap obstacle yang berhasil dilewati
            }
            
            // Check collisions
            else if (this.collision(this.player, obstacle)) {
                this.endGame();
                return;
            }
        }
        
        // Update skor juga berdasarkan waktu bertahan
        this.score = Math.floor(this.time * 5) + (this.obstaclesPassed * 10);
        
        // Update UI
        this.updateUI();
    }
    
    spawnObstacle() {
        const lane = Math.floor(Math.random() * this.road.lanes);
        const type = this.obstacleTypes[Math.floor(Math.random() * this.obstacleTypes.length)];
        
        // Sometimes spawn double obstacles
        const spawnDouble = Math.random() < 0.3;
        
        this.obstacles.push({
            x: this.road.x + lane * this.road.laneWidth + (this.road.laneWidth - type.width) / 2,
            y: -type.height,
            width: type.width,
            height: type.height,
            color: type.color,
            id: this.totalObstaclesSpawned++ // Beri ID unik
        });
        
        // Spawn second obstacle in adjacent lane
        if (spawnDouble && lane < this.road.lanes - 1) {
            const secondType = this.obstacleTypes[Math.floor(Math.random() * this.obstacleTypes.length)];
            this.obstacles.push({
                x: this.road.x + (lane + 1) * this.road.laneWidth + (this.road.laneWidth - secondType.width) / 2,
                y: -secondType.height - 20,
                width: secondType.width,
                height: secondType.height,
                color: secondType.color,
                id: this.totalObstaclesSpawned++
            });
        }
    }
    
    collision(rect1, rect2) {
        // Simple collision detection with some padding
        return rect1.x + 5 < rect2.x + rect2.width - 5 &&
               rect1.x + rect1.width - 5 > rect2.x + 5 &&
               rect1.y + 5 < rect2.y + rect2.height - 5 &&
               rect1.y + rect1.height - 5 > rect2.y + 5;
    }
    
    endGame() {
        this.gameOver = true;
        this.gameRunning = false;
        
        // **DEBUG: Console log untuk melihat nilai**
        console.log("Game Over Stats:");
        console.log("Obstacles Passed:", this.obstaclesPassed);
        console.log("Total Obstacles:", this.totalObstaclesSpawned);
        console.log("Score:", this.score);
        console.log("Time:", Math.floor(this.time));
        
        // Tampilkan data final dengan ID yang BENAR
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalTime').textContent = Math.floor(this.time);
        document.getElementById('finalPassed').textContent = this.obstaclesPassed;
        document.getElementById('finalTotal').textContent = this.totalObstaclesSpawned;
        
        // Hitung akurasi
        const accuracy = this.totalObstaclesSpawned > 0 ? 
            Math.round((this.obstaclesPassed / this.totalObstaclesSpawned) * 100) : 0;
        document.getElementById('finalAccuracy').textContent = accuracy + '%';
        
        // Tampilkan game over screen
        document.getElementById('gameOverScreen').classList.remove('hidden');
        
        // **DEBUG: Verifikasi element ada**
        console.log("Element finalPassed found:", document.getElementById('finalPassed') !== null);
        console.log("Element finalTotal found:", document.getElementById('finalTotal') !== null);
    }
    
    updateUI() {
        // Update header game dengan ID yang BENAR
        document.getElementById('score').textContent = this.score;
        document.getElementById('time').textContent = Math.floor(this.time);
        document.getElementById('speed').textContent = this.speed.toFixed(1);
        document.getElementById('passed').textContent = this.obstaclesPassed;
        document.getElementById('total').textContent = this.totalObstaclesSpawned;
        
        // Update speed bar
        const speedPercent = Math.min((this.speed - 1) / 2 * 100, 100);
        document.getElementById('speedFill').style.width = speedPercent + '%';
    }
    
    drawRoad() {
        // Road background
        this.ctx.fillStyle = '#2f3640';
        this.ctx.fillRect(this.road.x, 0, this.road.width, this.canvas.height);
        
        // Road edges
        this.ctx.strokeStyle = '#718093';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(this.road.x, 0, this.road.width, this.canvas.height);
        
        // Lane lines
        this.ctx.strokeStyle = '#f5f6fa';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([25, 25]);
        
        for (let i = 1; i < this.road.lanes; i++) {
            const x = this.road.x + i * this.road.laneWidth;
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
        
        // Road center line
        this.ctx.strokeStyle = '#ffd700';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([40, 20]);
        this.ctx.beginPath();
        this.ctx.moveTo(this.road.x + this.road.width / 2, 0);
        this.ctx.lineTo(this.road.x + this.road.width / 2, this.canvas.height);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }
    
    drawPlayer() {
        // Car shadow
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fillRect(this.player.x + 3, this.player.y + 3, this.player.width, this.player.height);
        
        // Car body
        this.ctx.fillStyle = this.player.color;
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // Car details
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.fillRect(this.player.x + 8, this.player.y + 8, this.player.width - 16, 20);
        
        // Headlights
        this.ctx.fillStyle = '#ffd700';
        this.ctx.fillRect(this.player.x + 12, this.player.y + this.player.height - 15, 8, 8);
        this.ctx.fillRect(this.player.x + this.player.width - 20, this.player.y + this.player.height - 15, 8, 8);
        
        // Wheels
        this.ctx.fillStyle = '#222';
        this.ctx.fillRect(this.player.x - 5, this.player.y + 20, 5, 15);
        this.ctx.fillRect(this.player.x - 5, this.player.y + this.player.height - 35, 5, 15);
        this.ctx.fillRect(this.player.x + this.player.width, this.player.y + 20, 5, 15);
        this.ctx.fillRect(this.player.x + this.player.width, this.player.y + this.player.height - 35, 5, 15);
    }
    
    drawObstacles() {
        for (let obstacle of this.obstacles) {
            // Obstacle shadow
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.fillRect(obstacle.x + 2, obstacle.y + 2, obstacle.width, obstacle.height);
            
            // Obstacle body
            this.ctx.fillStyle = obstacle.color;
            this.ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            
            // Obstacle details
            this.ctx.fillStyle = '#222';
            this.ctx.fillRect(obstacle.x + 5, obstacle.y + 5, obstacle.width - 10, 10);
            this.ctx.fillRect(obstacle.x + 5, obstacle.y + obstacle.height - 15, obstacle.width - 10, 10);
            
            // Danger stripes for some obstacles
            if (obstacle.width >= 45) {
                this.ctx.fillStyle = '#000';
                for (let i = 0; i < 3; i++) {
                    this.ctx.fillRect(
                        obstacle.x + 8 + i * 12, 
                        obstacle.y + 20, 
                        6, 
                        obstacle.height - 40
                    );
                }
            }
        }
    }
    
    drawUI() {
        // Draw current obstacles count on screen
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '14px Arial';
        this.ctx.textAlign = 'right';
        this.ctx.fillText(`On Screen: ${this.obstacles.length}`, this.canvas.width - 10, 20);
        this.ctx.textAlign = 'left';
        
        // Draw speed warning if high speed
        if (this.speed > 1.5) {
            this.ctx.fillStyle = '#ff006e';
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`SPEED: ${this.speed.toFixed(1)}x`, this.canvas.width / 2, 25);
            this.ctx.textAlign = 'left';
        }
    }
}

// Start game when page loads
window.addEventListener('load', () => {
    new RoadRushGame();
});