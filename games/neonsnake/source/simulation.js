function update() {
    // Effects count game moves, so they pause with the game and last consistently.
    for (const effect of Object.keys(activeEffects)) {
        if (activeEffects[effect] > 0) activeEffects[effect]--;
    }
    gameSpeed = Math.min(240, Math.max(50, baseGameSpeed * (activeEffects.slow > 0 ? 1.5 : 1) * (activeEffects.fast > 0 ? 0.7 : 1)));

    nextDirection = snakeTurns.shift() || direction;
    direction = { ...nextDirection };
    
    // Move snake
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    
    // Wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        playSound(100, 0.3, 'sawtooth', 0.15);
        gameOver();
        return;
    }
    
    // Self collision
    const eating = head.x === food.x && head.y === food.y;
    // The tail vacates its tile on this turn unless the snake is growing.
    const body = eating ? snake : snake.slice(0, -1);
    if (body.some(segment => segment.x === head.x && segment.y === head.y)) {
        playSound(100, 0.3, 'sawtooth', 0.15);
        gameOver();
        return;
    }
    
    // Add new head
    snake.unshift(head);
    
    // Food collision
    if (head.x === food.x && head.y === food.y) {
        // Find food type and points
        const ft = foodTypes.find(f => f.type === foodType) || foodTypes[0];
        const points = ft.points * (activeEffects.double > 0 && foodType !== 'double' ? 2 : 1);
        score += points;
        
        // Effects
        const fx = food.x * gridSize + gridSize / 2;
        const fy = food.y * gridSize + gridSize / 2;
        createParticles(fx, fy, ft.color, 12);
        if (snake.length % 5 === 0) {
            score += 25;
            createParticles(fx, fy, '#00ffff', 18);
            playSound(880, 0.14, 'triangle', 0.12);
        } else {
            playSound(660 + points * 5, 0.1, 'sine', 0.1);
        }
        
        // Pickups nudge the baseline pace; special fruit effects are temporary.
        baseGameSpeed = Math.max(70, baseGameSpeed - 2);
        if (foodType === 'speed') {
            activeEffects.fast = effectDurationSteps;
        } else if (foodType === 'slow') {
            activeEffects.slow = effectDurationSteps;
        } else if (foodType === 'double') {
            activeEffects.double = effectDurationSteps;
        }

        gameSpeed = Math.min(240, Math.max(50, baseGameSpeed * (activeEffects.slow > 0 ? 1.5 : 1) * (activeEffects.fast > 0 ? 0.7 : 1)));
        
        spawnFood();
    } else {
        // Remove tail if no food eaten
        snake.pop();
    }
    
    // Update particles
    particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        p.size *= 0.95;
        return p.life > 0;
    });
    
    // Food pulse animation
    foodPulse += 0.15;
}

