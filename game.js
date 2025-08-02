 // Game setup
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    canvas.width = 800;
    canvas.height = 600;

    // Game constants
    const TILE_SIZE = 64;
    const GRAVITY = 0.5;
    const JUMP_FORCE = -12;
    const DASH_SPEED = 15;
    const DASH_COOLDOWN = 30;
    const COYOTE_TIME = 5;
    const JUMP_BUFFER = 5;

    // Level data
    const level = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ];

    class Player {
      constructor() {
        this.reset();
        this.width = 16;
        this.height = 32;
        this.speed = 5;
        this.airSpeed = 3;
        this.friction = 0.7;
        this.airFriction = 0.9;
        this.jumpBuffer = 0;
        this.coyoteTime = 0;
        this.dashCooldown = 0;
        this.dashEffect = 0;
        this.wallSlideSpeed = 2;
        this.wallJumpLock = 0;
      }

      reset() {
        this.x = 100;
        this.y = 100;
        this.velX = 0;
        this.velY = 0;
        this.isGrounded = false;
        this.isWallSliding = false;
        this.facing = 1;
      }

      update(keys) {
        // Movement
        let moveX = 0;
        if (keys.ArrowLeft) {
          moveX = -1;
          this.facing = -1;
        }
        if (keys.ArrowRight) {
          moveX = 1;
          this.facing = 1;
        }

        const currentSpeed = this.isGrounded ? this.speed : this.airSpeed;
        this.velX = moveX * currentSpeed;

        if (moveX === 0) {
          this.velX *= this.isGrounded ? this.friction : this.airFriction;
        }

        // Jumping
        if (keys.ArrowUp) {
          if (this.jumpBuffer <= 0) this.jumpBuffer = JUMP_BUFFER;
        }

        if (this.jumpBuffer > 0 && (this.isGrounded || this.coyoteTime > 0)) {
          this.velY = JUMP_FORCE;
          this.isGrounded = false;
          this.coyoteTime = 0;
          this.jumpBuffer = 0;
        }
        this.jumpBuffer--;

        // Dashing (using Spacebar)
        if (keys.Space && this.dashCooldown <= 0) {  // Changed to Space
          let dashX = 0;
          let dashY = 0;
          
          if (keys.ArrowLeft) dashX = -1;
          else if (keys.ArrowRight) dashX = 1;
          
          if (keys.ArrowUp) dashY = -1;
          else if (keys.ArrowDown) dashY = 1;
          
          if (dashX === 0 && dashY === 0) {
            dashX = this.facing;
          }
          
          this.velX = dashX * DASH_SPEED;
          this.velY = dashY * DASH_SPEED;
          this.dashCooldown = DASH_COOLDOWN;
          this.dashEffect = 10;
        }

        // Gravity
        if (this.dashCooldown > DASH_COOLDOWN - 5) {
          this.velY *= 0.95;
        } else {
          this.velY += GRAVITY;
        }

        // Update states
        if (this.isGrounded) {
          this.coyoteTime = COYOTE_TIME;
        } else {
          this.coyoteTime--;
        }

        if (this.dashCooldown > 0) this.dashCooldown--;
        if (this.dashEffect > 0) this.dashEffect--;
        if (this.isGrounded) this.wallJumpLock = 0;

        // Position
        this.x += this.velX;
        this.y += this.velY;
      }

      draw() {
        ctx.fillStyle = "#ff3366";
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        if (this.dashEffect > 0) {
          ctx.strokeStyle = "white";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(
            this.x + this.width/2, 
            this.y + this.height/2, 
            this.width + this.dashEffect*2, 
            0, 
            Math.PI * 2
          );
          ctx.stroke();
        }
      }
    }

    function checkCollision(player) {
      player.isGrounded = false;
      player.isWallSliding = false;
      
      for (let y = 0; y < level.length; y++) {
        for (let x = 0; x < level[y].length; x++) {
          if (level[y][x] === 1) {
            const tileX = x * TILE_SIZE;
            const tileY = y * TILE_SIZE;
            
            if (
              player.x < tileX + TILE_SIZE &&
              player.x + player.width > tileX &&
              player.y < tileY + TILE_SIZE &&
              player.y + player.height > tileY
            ) {
              const overlapX = Math.min(
                player.x + player.width - tileX,
                tileX + TILE_SIZE - player.x
              );
              
              const overlapY = Math.min(
                player.y + player.height - tileY,
                tileY + TILE_SIZE - player.y
              );
              
              if (overlapX < overlapY) {
                if (player.x < tileX) {
                  player.x = tileX - player.width;
                  if (player.velX > 0) player.velX = 0;
                } else {
                  player.x = tileX + TILE_SIZE;
                  if (player.velX < 0) player.velX = 0;
                }
                
                if (!player.isGrounded && player.velY > 0 && player.wallJumpLock <= 0) {
                  player.isWallSliding = true;
                  player.velY = Math.min(player.velY, player.wallSlideSpeed);
                }
              } else {
                if (player.y < tileY) {
                  player.y = tileY - player.height;
                  if (player.velY > 0) player.velY = 0;
                  player.isGrounded = true;
                } else {
                  player.y = tileY + TILE_SIZE;
                  if (player.velY < 0) player.velY = 0;
                }
              }
            }
          }
        }
      }
    }

    function drawLevel() {
      for (let y = 0; y < level.length; y++) {
        for (let x = 0; x < level[y].length; x++) {
          if (level[y][x] === 1) {
            ctx.fillStyle = "#333";
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = "#444";
            ctx.lineWidth = 1;
            ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      }
    }

    const keys = {};
    window.addEventListener("keydown", (e) => {
      keys[e.code] = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      keys[e.code] = false;
    });

    const player = new Player();

    function gameLoop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      player.update(keys);
      checkCollision(player);
      
      drawLevel();
      player.draw();
      
      // Debug info
      ctx.fillStyle = "white";
      ctx.font = "16px Arial";
      ctx.fillText(`Controls: Arrows=Move, Space=Dash`, 10, 20);
      ctx.fillText(`Position: (${Math.floor(player.x)}, ${Math.floor(player.y)})`, 10, 40);
      ctx.fillText(`Velocity: (${player.velX.toFixed(2)}, ${player.velY.toFixed(2)})`, 10, 60);
      ctx.fillText(`Grounded: ${player.isGrounded}`, 10, 80);
      ctx.fillText(`Dash Ready: ${player.dashCooldown <= 0}`, 10, 100);
      
      requestAnimationFrame(gameLoop);
    }

    gameLoop();