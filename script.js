
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const playerHealthBar = document.getElementById("playerHealth");
const enemyHealthBar = document.getElementById("enemyHealth");
const timerText = document.getElementById("timer");
const message = document.getElementById("message");

const FLOOR = 375;

let running = false;
let gameTime = 60;
let timerInterval;
let aiInterval;

const keys = {};

function fighter(x, color, name, facing) {
    return {
        x: x,
        y: FLOOR,
        color: color,
        name: name,
        facing: facing,
        health: 100,
        speed: 4,
        vy: 0,
        jumping: false,
        blocking: false,
        attacking: false,
        attackType: "",
        cooldown: 0,
        hitFlash: 0
    };
}

let player;
let enemy;

function resetGame() {
    player = fighter(170, "#00d9ff", "PLAYER", 1);
    enemy = fighter(690, "#ff4757", "CPU", -1);

    playerHealthBar.style.width = "100%";
    enemyHealthBar.style.width = "100%";

    gameTime = 60;
    timerText.textContent = gameTime;

    message.textContent = "FIGHT!";
}

function drawFighter(f) {
    const x = f.x;
    const y = f.y;
    const c = f.color;

    ctx.save();

    if (f.hitFlash > 0) {
        ctx.globalAlpha = 0.55;
    }

    // Bayangan
    ctx.fillStyle = "#00000066";
    ctx.beginPath();
    ctx.ellipse(x, FLOOR + 3, 38, 9, 0, 0,
                Math.PI * 2);
    ctx.fill();

    // Kepala
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y - 115, 17, 0, Math.PI * 2);
    ctx.fill();

    // Badan
    ctx.fillStyle = c;
    ctx.fillRect(x - 15, y - 98, 30, 55);

    // Mata
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + f.facing * 5, y - 120, 5, 5);

    // Kaki
    ctx.strokeStyle = c;
    ctx.lineWidth = 11;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(x - 7, y - 43);
    ctx.lineTo(x - 15, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 7, y - 43);
    ctx.lineTo(x + 15, y);
    ctx.stroke();

    // Tangan
    ctx.lineWidth = 9;

    ctx.beginPath();
    ctx.moveTo(x - 10, y - 90);

    if (f.attacking) {
        ctx.lineTo(
            x + f.facing * 55,
            y - (f.attackType === "kick" ? 70 : 85)
        );
    } else if (f.blocking) {
        ctx.lineTo(x + f.facing * 10, y - 115);
    } else {
        ctx.lineTo(x + f.facing * 30, y - 75);
    }

    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 10, y - 90);
    ctx.lineTo(x - f.facing * 25, y - 70);
    ctx.stroke();

    if (f.blocking) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y - 80, 40, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
}

function drawArena() {
    const gradient = ctx.createLinearGradient(
        0, 0, 0, canvas.height
    );

    gradient.addColorStop(0, "#17294a");
    gradient.addColorStop(1, "#080d18");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Lampu arena
    ctx.fillStyle = "#ffffff10";

    for (let i = 0; i < 9; i++) {
        ctx.fillRect(i * 110, 0, 2, FLOOR);
    }

    // Lantai
    ctx.fillStyle = "#28364d";
    ctx.fillRect(0, FLOOR, canvas.width, 75);

    ctx.strokeStyle = "#00d9ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR);
    ctx.lineTo(canvas.width, FLOOR);
    ctx.stroke();

    // Garis lantai
    ctx.strokeStyle = "#ffffff15";

    for (let i = 0; i < canvas.width; i += 60) {
        ctx.beginPath();
        ctx.moveTo(i, FLOOR);
        ctx.lineTo(i - 30, 450);
        ctx.stroke();
    }
}

function updateHealth() {
    playerHealthBar.style.width =
        Math.max(0, player.health) + "%";

    enemyHealthBar.style.width =
        Math.max(0, enemy.health) + "%";
}

function attack(attacker, target, type) {
    if (!running || attacker.cooldown > 0) return;

    attacker.attacking = true;
    attacker.attackType = type;
    attacker.cooldown = 35;

    const distance = Math.abs(attacker.x - target.x);

    if (distance < 110 && !target.blocking) {
        const damage = type === "kick" ? 15 : 10;

        target.health = Math.max(
            0, target.health - damage
        );

        target.hitFlash = 8;

        updateHealth();
    } else if (distance < 110 && target.blocking) {
        target.health = Math.max(0, target.health - 2);
        updateHealth();
    }
}

function jump(f) {
    if (f.jumping || !running) return;

    f.vy = -13;
    f.jumping = true;
}

function updateFighter(f) {
    if (f.cooldown > 0) f.cooldown--;
    if (f.hitFlash > 0) f.hitFlash--;

    if (f.cooldown < 22) {
        f.attacking = false;
    }

    f.y += f.vy;

    f.vy += 0.65;

    if (f.y >= FLOOR) {
        f.y = FLOOR;
        f.vy = 0;
        f.jumping = false;
    }

    f.x = Math.max(35, Math.min(865, f.x));
}

function updateAI() {
    if (!running) return;

    enemy.facing = enemy.x > player.x ? -1 : 1;

    const distance = Math.abs(enemy.x - player.x);

    enemy.blocking = false;

    if (distance > 100) {
        enemy.x += enemy.x > player.x ? -2 : 2;
    } else {
        const random = Math.random();

        if (random < 0.3) {
            enemy.blocking = true;
        } else if (random < 0.7) {
            attack(enemy, player, "punch");
        } else {
            attack(enemy, player, "kick");
        }
    }
}

function finishGame(text) {
    running = false;
    clearInterval(timerInterval);
    clearInterval(aiInterval);

    message.textContent = text;
}

function checkWinner() {
    if (player.health <= 0) {
        finishGame("YOU LOSE!");
    } else if (enemy.health <= 0) {
        finishGame("YOU WIN!");
    }
}

function draw() {
    drawArena();
    drawFighter(player);
    drawFighter(enemy);
}

function loop() {
    if (!running) return;

    player.facing = player.x < enemy.x ? 1 : -1;

    if (keys.left) player.x -= player.speed;
    if (keys.right) player.x += player.speed;

    player.blocking = !!keys.block;

    updateFighter(player);
    updateFighter(enemy);

    draw();
    checkWinner();

    requestAnimationFrame(loop);
}

function startGame() {
    clearInterval(timerInterval);
    clearInterval(aiInterval);

    resetGame();
    running = true;

    timerInterval = setInterval(() => {
        if (!running) return;

        gameTime--;
        timerText.textContent = gameTime;

        if (gameTime <= 0) {
            if (player.health > enemy.health) {
                finishGame("YOU WIN!");
            } else if (player.health < enemy.health) {
                finishGame("YOU LOSE!");
            } else {
                finishGame("DRAW!");
            }
        }
    }, 1000);

    aiInterval = setInterval(updateAI, 400);

    loop();
}

document.getElementById("startBtn")
    .addEventListener("click", startGame);

// Keyboard PC
document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();

    if (["a", "d", "w", "j", "k", "l"].includes(k)) {
        e.preventDefault();
    }

    if (k === "a") keys.left = true;
    if (k === "d") keys.right = true;
    if (k === "l") keys.block = true;

    if (k === "w" && !e.repeat) jump(player);
    if (k === "j" && !e.repeat) attack(player, enemy, "punch");
    if (k === "k" && !e.repeat) attack(player, enemy, "kick");
});

document.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();

    if (k === "a") keys.left = false;
    if (k === "d") keys.right = false;
    if (k === "l") keys.block = false;
});

// Tombol HP
document.querySelectorAll("[data-key]").forEach(button => {
    const key = button.dataset.key;

    function press(e) {
        e.preventDefault();

        if (!running) return;

        if (key === "left") keys.left = true;
        if (key === "right") keys.right = true;
        if (key === "block") keys.block = true;

        if (key === "jump") jump(player);
        if (key === "punch") attack(player, enemy, "punch");
        if (key === "kick") attack(player, enemy, "kick");
    }

    function release(e) {
        e.preventDefault();

        if (key === "left") keys.left = false;
        if (key === "right") keys.right = false;
        if (key === "block") keys.block = false;
    }

    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointerleave", release);
    button.addEventListener("pointercancel", release);
});

resetGame();
draw();
