/**
 * Cosmic 2D Galaxy Simulator
 * Core physics particle engine and interactive canvas rendering.
 */

// Star class definition
class Star {
  constructor(x, y, r, angle, temperature = 'G', arm = 0) {
    this.x = x;
    this.y = y;
    this.rx = x; // Rotated/transformed x
    this.ry = y; // Rotated/transformed y
    this.baseRadius = r; // Distance from center
    this.angle = angle; // Current angle in orbit
    this.arm = arm;
    
    // Physical attributes
    this.temperature = temperature; // Stellar classification: O, B, A, F, G, K, M
    this.baseSize = this.assignSize();
    this.size = this.baseSize;
    this.baseBrightness = 0.3 + Math.random() * 0.7;
    this.brightness = this.baseBrightness;
    
    // Twinkle effect parameters
    this.twinklePhase = Math.random() * Math.PI * 2;
    this.twinkleSpeed = 0.01 + Math.random() * 0.03;
    
    // Dynamics
    this.speed = (0.2 + (1.0 / (r * 0.01 + 0.5))) * 0.004; // Flat orbital rotation curve
    this.vx = 0; // Used for supernova ejection
    this.vy = 0;
    this.isEjected = false;
    this.ejectedLife = 1.0; // Decay rate
    this.color = this.assignColor();
  }

  assignSize() {
    switch (this.temperature) {
      case 'O': return 2.2 + Math.random() * 1.5; // Blue giants
      case 'B': return 1.8 + Math.random() * 1.0;
      case 'A': return 1.4 + Math.random() * 0.6;
      case 'F': return 1.1 + Math.random() * 0.4;
      case 'G': return 0.9 + Math.random() * 0.3; // Yellow dwarfs (like Sun)
      case 'K': return 0.7 + Math.random() * 0.3;
      case 'M': return 0.5 + Math.random() * 0.3; // Red dwarfs
      default: return 1.0;
    }
  }

  assignColor() {
    // Return colors matching stellar types
    switch (this.temperature) {
      case 'O': return { r: 155, g: 176, b: 255 }; // Deep blue-white
      case 'B': return { r: 170, g: 191, b: 255 }; // Blue-white
      case 'A': return { r: 202, g: 215, b: 255 }; // White
      case 'F': return { r: 248, g: 247, b: 255 }; // Yellow-white
      case 'G': return { r: 255, g: 244, b: 234 }; // Yellow
      case 'K': return { r: 255, g: 210, b: 161 }; // Orange
      case 'M': return { r: 255, g: 140, b: 140 }; // Cool Red
    }
  }

  update(rotationSpeedFactor, blackHoles) {
    if (this.isEjected) {
      // Supernova physics: apply velocities
      this.x += this.vx;
      this.y += this.vy;
      this.vx *= 0.98; // Friction in dust cloud
      this.vy *= 0.98;
      this.ejectedLife -= 0.015;
      this.brightness = this.baseBrightness * this.ejectedLife;
      return;
    }

    // Normal rotation path
    this.angle += this.speed * rotationSpeedFactor;
    
    // Orbit relative to central black hole
    let targetX = Math.cos(this.angle) * this.baseRadius;
    let targetY = Math.sin(this.angle) * this.baseRadius;

    // Apply active black holes gravity pull
    for (let bh of blackHoles) {
      if (!bh.active) continue;
      
      const dx = bh.x - this.x;
      const dy = bh.y - this.y;
      const distSq = dx * dx + dy * dy;
      const dist = Math.sqrt(distSq);

      if (dist < bh.eventHorizon) {
        // Star swallowed! Re-spawn outer star
        this.resetToOuterBound();
        return;
      }

      if (dist < bh.gravityRadius) {
        // Gravitational pull: pull star coordinates towards black hole
        const force = (bh.mass * 0.05) / (distSq + 200);
        this.x += dx * force;
        this.y += dy * force;
        // Damp positions to stay bound
        this.x = this.x * 0.99 + targetX * 0.01;
        this.y = this.y * 0.99 + targetY * 0.01;
        return;
      }
    }

    // Default: update position on flat ellipse/circle rotation orbit
    this.x = targetX;
    this.y = targetY;

    // Twinkle effect
    this.twinklePhase += this.twinkleSpeed;
    this.brightness = this.baseBrightness * (0.6 + Math.sin(this.twinklePhase) * 0.4);
  }

  resetToOuterBound() {
    // Relocate star to the outer edges of the galaxy
    const maxRadius = window.innerWidth * 0.45;
    this.baseRadius = maxRadius * (0.7 + Math.random() * 0.3);
    this.angle = Math.random() * Math.PI * 2;
    this.x = Math.cos(this.angle) * this.baseRadius;
    this.y = Math.sin(this.angle) * this.baseRadius;
    this.isEjected = false;
    this.brightness = this.baseBrightness;
  }
}

// Spark/Dust particles created during explosions
class Sparkle {
  constructor(x, y, colorTheme) {
    this.x = x;
    this.y = y;
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 4.5;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    
    this.size = 1.0 + Math.random() * 2.5;
    this.alpha = 1.0;
    this.decay = 0.01 + Math.random() * 0.02;
    this.theme = colorTheme;
    this.color = this.assignColor();
  }

  assignColor() {
    // Generate color matches for themes
    const rand = Math.random();
    switch (this.theme) {
      case 'andromeda':
        return rand > 0.5 ? '#06b6d4' : (rand > 0.2 ? '#3b82f6' : '#ffffff');
      case 'orion':
        return rand > 0.5 ? '#ec4899' : (rand > 0.2 ? '#a855f7' : '#ffffff');
      case 'solar':
        return rand > 0.5 ? '#f97316' : (rand > 0.2 ? '#ef4444' : '#facc15');
      case 'void':
        return rand > 0.5 ? '#22c55e' : (rand > 0.2 ? '#10b981' : '#ffffff');
    }
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.97;
    this.vy *= 0.97;
    this.alpha -= this.decay;
  }
}

// Simulation Manager
class GalaxySimulation {
  constructor() {
    this.canvas = document.getElementById('galaxy-canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // UI Panels for bindings
    this.themeSelector = document.getElementById('theme-select');
    this.starCountSlider = document.getElementById('star-count');
    this.armCountSlider = document.getElementById('arm-count');
    this.tightnessSlider = document.getElementById('tightness');
    this.rotationSlider = document.getElementById('rotation');
    this.gravitySlider = document.getElementById('gravity-well');
    
    // Telemetry displays
    this.telemetryYear = document.getElementById('tele-year');
    this.telemetryStars = document.getElementById('tele-stars');
    this.telemetrySpeed = document.getElementById('tele-speed');
    this.telemetryMass = document.getElementById('tele-mass');
    
    // State Variables
    this.theme = 'orion';
    this.numStars = parseInt(this.starCountSlider.value);
    this.numArms = parseInt(this.armCountSlider.value);
    this.tightness = parseFloat(this.tightnessSlider.value);
    this.rotationSpeed = parseFloat(this.rotationSlider.value);
    this.gravityConstant = parseFloat(this.gravitySlider.value);
    
    this.stars = [];
    this.sparkles = [];
    this.constellations = [];
    this.constellationInProgress = [];
    
    // Central Singularity
    this.centralBH = {
      x: 0,
      y: 0,
      mass: 50000000, // solar masses equivalent
      eventHorizon: 15,
      gravityRadius: 300,
      active: true,
      pulse: 0
    };
    
    // Clickable User Black Hole
    this.userBH = {
      x: 0,
      y: 0,
      mass: 10000000,
      eventHorizon: 8,
      gravityRadius: 180,
      active: false
    };
    
    // Transformation State (Pan/Zoom)
    this.scale = 1.0;
    this.offsetX = 0;
    this.offsetY = 0;
    
    this.isDragging = false;
    this.dragStart = { x: 0, y: 0 };
    this.mouseWorld = { x: 0, y: 0 };
    this.interactionMode = 'pan'; // Default click/touch interaction mode
    
    // Mobile Pinch touch state
    this.initialTouchDist = null;
    this.initialScale = 1.0;
    
    this.simulatedYear = 0;
    
    this.init();
  }

  init() {
    this.resizeCanvas();
    this.generateGalaxy();
    this.setupListeners();
    this.setupUIHandlers();
    
    // Start animation loop
    this.animate();
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  // Generate stellar classification OBAFGKM based on natural star clusters
  getRandomStellarClass(r, maxRadius) {
    const rand = Math.random();
    
    // Inner core bulge has older red/yellow dwarfs. Outer arms have hot blue stars.
    const radiusRatio = r / maxRadius;
    
    if (radiusRatio < 0.15) {
      // Core Bulge: primarily K & M stars (orange/red)
      if (rand < 0.4) return 'M';
      if (rand < 0.7) return 'K';
      if (rand < 0.9) return 'G';
      return 'F';
    } else {
      // Arms: standard stellar distribution
      if (rand < 0.01) return 'O'; // Extremely rare blue giants
      if (rand < 0.05) return 'B';
      if (rand < 0.12) return 'A';
      if (rand < 0.25) return 'F';
      if (rand < 0.50) return 'G';
      if (rand < 0.75) return 'K';
      return 'M'; // Very common red dwarfs
    }
  }

  generateGalaxy() {
    this.stars = [];
    this.constellations = [];
    this.constellationInProgress = [];
    this.updateConstellationUI();
    
    const maxRadius = Math.min(this.canvas.width, this.canvas.height) * 0.45;
    
    // 1. Generate core bulge stars (highly packed, warm colors)
    const coreStarsCount = Math.floor(this.numStars * 0.25);
    for (let i = 0; i < coreStarsCount; i++) {
      const r = Math.pow(Math.random(), 2.0) * (maxRadius * 0.15); // Heavily clustered close to center
      const angle = Math.random() * Math.PI * 2;
      
      const dispersion = r * 0.25;
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * dispersion;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * dispersion;
      const actualRadius = Math.sqrt(x*x + y*y);
      const starAngle = Math.atan2(y, x);

      // Core stars are mostly G, K, M
      const tempClass = this.getRandomStellarClass(actualRadius, maxRadius);
      this.stars.push(new Star(x, y, actualRadius, starAngle, tempClass, -1));
    }

    // 2. Generate arm stars using logarithmic spirals
    const armStarsCount = this.numStars - coreStarsCount;
    for (let i = 0; i < armStarsCount; i++) {
      const arm = i % this.numArms;
      
      // Distance distribution along the arm
      const r = (maxRadius * 0.1) + Math.pow(Math.random(), 1.2) * (maxRadius * 0.9);
      
      // Logarithmic spiral angle offset
      const baseArmAngle = (arm / this.numArms) * Math.PI * 2;
      
      // Tightness factor determines how much the arms twist
      const spiralTwist = r * this.tightness * 0.015;
      const angle = baseArmAngle + spiralTwist;
      
      // Arm dispersion (widens as distance increases)
      const dispersion = 20 + (r * 0.08) * (Math.random() + 0.2);
      
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * dispersion;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * dispersion;
      
      const actualRadius = Math.sqrt(x*x + y*y);
      const starAngle = Math.atan2(y, x);
      
      const tempClass = this.getRandomStellarClass(actualRadius, maxRadius);
      this.stars.push(new Star(x, y, actualRadius, starAngle, tempClass, arm));
    }
    
    // Sort stars by size/brightness to render smaller background stars first
    this.stars.sort((a, b) => a.baseSize - b.baseSize);
  }

  setupListeners() {
    window.addEventListener('resize', () => {
      this.resizeCanvas();
    });

    // Translate coordinates from canvas pixels to simulated web simulation coordinates
    const getCoordinatesFromEvent = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const canvasX = clientX - rect.left;
      const canvasY = clientY - rect.top;
      
      // Revert offset and scaling:
      const worldX = (canvasX - this.canvas.width / 2 - this.offsetX) / this.scale;
      const worldY = (canvasY - this.canvas.height / 2 - this.offsetY) / this.scale;
      return { x: worldX, y: worldY, cx: canvasX, cy: canvasY };
    };

    // Pan / Black hole placements
    this.canvas.addEventListener('mousedown', (e) => {
      const coords = getCoordinatesFromEvent(e);
      this.mouseWorld = { x: coords.x, y: coords.y };
      
      // If Constellation Mode is active
      const constMode = document.getElementById('constellation-mode').checked;
      if (constMode) {
        this.handleConstellationClick(coords.x, coords.y);
        return;
      }
      
      // Check click mode selection
      if (this.interactionMode === 'singularity') {
        this.userBH.x = coords.x;
        this.userBH.y = coords.y;
        this.userBH.active = true;
        if (window.soundManager) {
          window.soundManager.playSingularity();
        }
        this.showToast("Singularity Opened");
      } else if (this.interactionMode === 'supernova') {
        this.triggerSupernova(coords.x, coords.y);
      } else { // default 'pan'
        if (e.button === 0) {
          this.isDragging = true;
          this.dragStart = { x: e.clientX - this.offsetX, y: e.clientY - this.offsetY };
        }
      }
    });

    // Capture right-clicks to spawn custom black hole (desktop shortcut)
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const coords = getCoordinatesFromEvent(e);
      
      this.userBH.x = coords.x;
      this.userBH.y = coords.y;
      this.userBH.active = true;
      
      if (window.soundManager) {
        window.soundManager.playSingularity();
      }
      this.showToast("Singularity Opened");
    });

    // Touch support (mobile tap actions and pinch-to-zoom)
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        const coords = getCoordinatesFromEvent(e[0] || e.touches[0]);
        this.mouseWorld = { x: coords.x, y: coords.y };
        
        const constMode = document.getElementById('constellation-mode').checked;
        if (constMode) {
          this.handleConstellationClick(coords.x, coords.y);
          return;
        }
        
        if (this.interactionMode === 'singularity') {
          this.userBH.x = coords.x;
          this.userBH.y = coords.y;
          this.userBH.active = true;
          if (window.soundManager) {
            window.soundManager.playSingularity();
          }
          this.showToast("Singularity Opened");
        } else if (this.interactionMode === 'supernova') {
          this.triggerSupernova(coords.x, coords.y);
        } else { // default 'pan'
          this.isDragging = true;
          this.dragStart = { x: e.touches[0].clientX - this.offsetX, y: e.touches[0].clientY - this.offsetY };
        }
      } else if (e.touches.length === 2) {
        // Pinch-to-zoom start
        this.isDragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        this.initialTouchDist = Math.sqrt(dx*dx + dy*dy);
        this.initialScale = this.scale;
      }
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const coords = getCoordinatesFromEvent(e);
      this.mouseWorld = { x: coords.x, y: coords.y };
      
      if (this.isDragging && this.interactionMode === 'pan') {
        this.offsetX = e.clientX - this.dragStart.x;
        this.offsetY = e.clientY - this.dragStart.y;
      }
      
      if (this.userBH.active && this.interactionMode === 'singularity') {
        this.userBH.x = coords.x;
        this.userBH.y = coords.y;
      }
    });

    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1) {
        const coords = getCoordinatesFromEvent(e.touches[0]);
        this.mouseWorld = { x: coords.x, y: coords.y };
        
        if (this.isDragging && this.interactionMode === 'pan') {
          this.offsetX = e.touches[0].clientX - this.dragStart.x;
          this.offsetY = e.touches[0].clientY - this.dragStart.y;
        }
        
        if (this.userBH.active && this.interactionMode === 'singularity') {
          this.userBH.x = coords.x;
          this.userBH.y = coords.y;
        }
      } else if (e.touches.length === 2 && this.initialTouchDist !== null) {
        e.preventDefault(); // Prevent default mobile zooming behavior
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (dist > 5) {
          const factor = dist / this.initialTouchDist;
          this.scale = Math.min(Math.max(this.initialScale * factor, 0.2), 8.0);
        }
      }
    });

    const releaseSingularity = () => {
      this.isDragging = false;
      this.initialTouchDist = null;
      if (this.userBH.active) {
        this.userBH.active = false;
        this.showToast("Singularity Collapsed");
      }
    };

    window.addEventListener('mouseup', releaseSingularity);
    window.addEventListener('touchend', releaseSingularity);

    // Zooming Scroll
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      
      const zoomFactor = 1.1;
      const prevScale = this.scale;
      
      if (e.deltaY < 0) {
        this.scale = Math.min(this.scale * zoomFactor, 8.0);
      } else {
        this.scale = Math.max(this.scale / zoomFactor, 0.2);
      }
      
      // Zoom centered on mouse
      const rect = this.canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left - this.canvas.width / 2;
      const mouseY = e.clientY - rect.top - this.canvas.height / 2;
      
      this.offsetX = mouseX - (mouseX - this.offsetX) * (this.scale / prevScale);
      this.offsetY = mouseY - (mouseY - this.offsetY) * (this.scale / prevScale);
    });

    // Double click to trigger supernova
    this.canvas.addEventListener('dblclick', (e) => {
      const coords = getCoordinatesFromEvent(e);
      this.triggerSupernova(coords.x, coords.y);
    });
  }

  setupUIHandlers() {
    // Theme Select
    this.themeSelector.addEventListener('change', (e) => {
      this.theme = e.target.value;
      document.body.setAttribute('data-theme', this.theme);
      this.generateGalaxy();
      
      // Visualizer color adjustments
      const themeColors = {
        orion: '#ec4899',
        andromeda: '#06b6d4',
        solar: '#f97316',
        void: '#22c55e'
      };
      document.querySelectorAll('.bar').forEach(b => {
        b.style.backgroundColor = themeColors[this.theme];
      });
      
      this.showToast(`${this.theme.toUpperCase()} Palettes Loaded`);
    });

    // Star Count
    this.starCountSlider.addEventListener('input', (e) => {
      document.getElementById('star-count-val').innerText = e.target.value;
    });
    this.starCountSlider.addEventListener('change', (e) => {
      this.numStars = parseInt(e.target.value);
      this.generateGalaxy();
    });

    // Arm Count
    this.armCountSlider.addEventListener('input', (e) => {
      document.getElementById('arm-count-val').innerText = e.target.value;
    });
    this.armCountSlider.addEventListener('change', (e) => {
      this.numArms = parseInt(e.target.value);
      this.generateGalaxy();
    });

    // Spiral Tightness
    this.tightnessSlider.addEventListener('input', (e) => {
      document.getElementById('tightness-val').innerText = e.target.value;
    });
    this.tightnessSlider.addEventListener('change', (e) => {
      this.tightness = parseFloat(e.target.value);
      this.generateGalaxy();
    });

    // Rotation Speed
    this.rotationSlider.addEventListener('input', (e) => {
      document.getElementById('rotation-val').innerText = `${e.target.value}x`;
      this.rotationSpeed = parseFloat(e.target.value);
      if (window.soundManager) {
        window.soundManager.updateTelemetryAudio(this.rotationSpeed);
      }
    });

    // Gravity Well strength
    this.gravitySlider.addEventListener('input', (e) => {
      document.getElementById('gravity-val').innerText = e.target.value;
      this.gravityConstant = parseFloat(e.target.value);
      this.centralBH.mass = this.gravityConstant * 2500000;
    });

    // Buttons
    document.getElementById('btn-reset').addEventListener('click', () => {
      this.offsetX = 0;
      this.offsetY = 0;
      this.scale = 1.0;
      this.generateGalaxy();
      this.showToast("Galaxy Reset");
    });

    document.getElementById('btn-supernova').addEventListener('click', () => {
      // Trigger at core (0,0)
      this.triggerSupernova(0, 0);
    });

    // Constellation UI Actions
    document.getElementById('btn-save-const').addEventListener('click', () => {
      if (this.constellationInProgress.length < 2) {
        this.showToast("Need 2+ stars");
        return;
      }
      
      const names = ["Arae", "Centauri", "Orionis", "Cygnus", "Vela", "Draconis", "Pegasi", "Cassiopeia"];
      const prefix = ["Nova", "Hyper", "Neo", "Epsilon", "Alpha"];
      const generatedName = `${prefix[Math.floor(Math.random() * prefix.length)]} ${names[Math.floor(Math.random() * names.length)]}`;
      
      this.constellations.push({
        name: generatedName,
        stars: [...this.constellationInProgress]
      });
      
      this.constellationInProgress = [];
      this.updateConstellationUI();
      
      if (window.soundManager) {
        window.soundManager.playChime(660);
      }
      this.showToast(`Saved: ${generatedName}`);
    });

    document.getElementById('btn-clear-const').addEventListener('click', () => {
      this.constellationInProgress = [];
      this.constellations = [];
      this.updateConstellationUI();
      this.showToast("Constellations Cleared");
    });
  }

  // Constellation Selector
  handleConstellationClick(worldX, worldY) {
    // Find closest star to click point
    let closestStar = null;
    let minDist = 30 / this.scale; // Clicking hit radius
    
    for (let star of this.stars) {
      if (star.isEjected) continue;
      
      // Measure distance in world coordinates
      const dx = star.x - worldX;
      const dy = star.y - worldY;
      const d = Math.sqrt(dx*dx + dy*dy);
      
      if (d < minDist) {
        minDist = d;
        closestStar = star;
      }
    }
    
    if (closestStar) {
      // Prevent double tapping same star consecutively
      if (this.constellationInProgress.length > 0 && this.constellationInProgress[this.constellationInProgress.length - 1] === closestStar) {
        return;
      }
      
      this.constellationInProgress.push(closestStar);
      
      // Play melodic high-pitched chime
      if (window.soundManager) {
        // Map frequency based on stellar size / temperature
        const stellarFreqs = { O: 880, B: 784, A: 698, F: 587, G: 523, K: 440, M: 392 };
        const freq = stellarFreqs[closestStar.temperature] || 440;
        window.soundManager.playChime(freq);
      }
      
      this.showToast(`Node Linked (${closestStar.temperature}-Class)`);
    }
  }

  updateConstellationUI() {
    const listEl = document.getElementById('c-list');
    listEl.innerHTML = '';
    
    if (this.constellations.length === 0) {
      listEl.innerHTML = `<div class="empty-constellations">No active constellations mapped.</div>`;
      return;
    }
    
    this.constellations.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = 'constellation-item';
      item.innerHTML = `
        <span>${c.name} (${c.stars.length} Nodes)</span>
        <button class="delete-btn" data-index="${idx}">×</button>
      `;
      listEl.appendChild(item);
    });
    
    // Add deletion handlers
    listEl.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.target.getAttribute('data-index'));
        this.constellations.splice(idx, 1);
        this.updateConstellationUI();
        this.showToast("Constellation Deleted");
      });
    });
  }

  triggerSupernova(x, y) {
    if (window.soundManager) {
      window.soundManager.playSupernova();
    }
    
    // 1. Affect surrounding stars
    const explosionRadius = 80;
    let affectedCount = 0;
    
    for (let star of this.stars) {
      const dx = star.x - x;
      const dy = star.y - y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      
      if (dist < explosionRadius && !star.isEjected) {
        star.isEjected = true;
        
        // Eject velocity outwards from core center of explosion
        const force = (explosionRadius - dist) * 0.12;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.4;
        star.vx = Math.cos(angle) * force;
        star.vy = Math.sin(angle) * force;
        affectedCount++;
      }
    }
    
    // 2. Generate temporary sparkling dust particles
    const burstCount = 60 + Math.floor(Math.random() * 40);
    for (let i = 0; i < burstCount; i++) {
      this.sparkles.push(new Sparkle(x, y, this.theme));
    }
    
    this.showToast(`Supernova Detected (${affectedCount} Stars Ejected)`);
  }

  // Draw Nebulae Dust Lanes
  drawNebulae() {
    const ctx = this.ctx;
    const size = Math.min(this.canvas.width, this.canvas.height);
    
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    
    // Dynamic color matching
    let nebulaColors = [];
    switch (this.theme) {
      case 'andromeda':
        nebulaColors = ['rgba(6, 182, 212, 0.07)', 'rgba(59, 130, 246, 0.04)', 'rgba(168, 85, 247, 0.02)'];
        break;
      case 'orion':
        nebulaColors = ['rgba(236, 72, 153, 0.08)', 'rgba(168, 85, 247, 0.05)', 'rgba(59, 130, 246, 0.02)'];
        break;
      case 'solar':
        nebulaColors = ['rgba(249, 115, 22, 0.07)', 'rgba(239, 68, 68, 0.04)', 'rgba(250, 204, 21, 0.02)'];
        break;
      case 'void':
        nebulaColors = ['rgba(34, 197, 94, 0.07)', 'rgba(16, 185, 129, 0.04)', 'rgba(6, 182, 212, 0.02)'];
        break;
    }
    
    // Draw 3 layers of cosmic gas
    for (let i = 0; i < 3; i++) {
      const radius = size * (0.35 + i * 0.15);
      const gradient = ctx.createRadialGradient(0, 0, radius * 0.05, 0, 0, radius);
      
      gradient.addColorStop(0, nebulaColors[0]);
      gradient.addColorStop(0.3, nebulaColors[1]);
      gradient.addColorStop(0.7, nebulaColors[2]);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = gradient;
      
      // Skew/rotate slightly for nebula arm alignments
      ctx.rotate(i * 0.2);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.3, radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  // Draw Central black hole and user active singularities
  drawBlackHoles() {
    const ctx = this.ctx;
    
    const renderSingularity = (bh, isCentral) => {
      // 1. Accretion disk glow
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      
      // Accretion disk radial gradient
      const diskGrad = ctx.createRadialGradient(
        bh.x, bh.y, bh.eventHorizon * 0.9,
        bh.x, bh.y, bh.eventHorizon * (isCentral ? 4.5 : 3.5)
      );
      
      const themeColors = {
        orion: { r: 236, g: 72, b: 153 }, // Pink
        andromeda: { r: 6, g: 182, b: 212 }, // Cyan
        solar: { r: 249, g: 115, b: 22 }, // Orange
        void: { r: 34, g: 197, b: 94 } // Green
      };
      
      const rgb = themeColors[this.theme];
      diskGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      diskGrad.addColorStop(0.15, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.7)`);
      diskGrad.addColorStop(0.6, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.25)`);
      diskGrad.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = diskGrad;
      
      ctx.beginPath();
      // accretion disk tilt ellipse
      ctx.ellipse(bh.x, bh.y, bh.eventHorizon * (isCentral ? 4.5 : 3.5), bh.eventHorizon * (isCentral ? 2.5 : 2.0), Math.PI/6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Gravitational lens border shimmer (Einstein ring simulation)
      ctx.beginPath();
      ctx.arc(bh.x, bh.y, bh.eventHorizon * 1.25, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.15 + Math.sin(this.centralBH.pulse) * 0.05})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3. Pitch black event horizon core
      ctx.beginPath();
      ctx.arc(bh.x, bh.y, bh.eventHorizon, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.shadowColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.8)`;
      ctx.shadowBlur = 10;
      ctx.fill();
      
      // Clear shadow properties immediately
      ctx.shadowBlur = 0;
    };

    if (this.centralBH.active) {
      renderSingularity(this.centralBH, true);
    }
    if (this.userBH.active) {
      renderSingularity(this.userBH, false);
    }
  }

  drawConstellations() {
    const ctx = this.ctx;
    
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    
    // Select styling color
    const colors = {
      orion: '#ec4899',
      andromeda: '#06b6d4',
      solar: '#f97316',
      void: '#22c55e'
    };
    const cColor = colors[this.theme];
    
    // Helper to draw a glowing path
    const drawPath = (starsList, isSaved, labelName = "") => {
      if (starsList.length < 1) return;
      
      ctx.beginPath();
      ctx.moveTo(starsList[0].x, starsList[0].y);
      for (let i = 1; i < starsList.length; i++) {
        ctx.lineTo(starsList[i].x, starsList[i].y);
      }
      
      ctx.strokeStyle = isSaved ? `${cColor}80` : `${cColor}b0`;
      ctx.lineWidth = isSaved ? 1.0 : 1.5;
      ctx.setLineDash(isSaved ? [4, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Draw highlighted node rings around vertices
      starsList.forEach((star, index) => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 2.5, 0, Math.PI*2);
        ctx.fillStyle = `${cColor}40`;
        ctx.fill();
        ctx.strokeStyle = cColor;
        ctx.lineWidth = 0.5;
        ctx.stroke();
        
        // Write index if in progress
        if (!isSaved) {
          ctx.fillStyle = '#ffffff';
          ctx.font = '7px monospace';
          ctx.fillText(index + 1, star.x + 6, star.y - 6);
        }
      });
      
      // Label name of saved constellation near the first star
      if (isSaved && labelName && starsList.length > 0) {
        ctx.fillStyle = '#ffffffb0';
        ctx.font = '8px Orbitron, sans-serif';
        ctx.fillText(labelName.toUpperCase(), starsList[0].x + 10, starsList[0].y - 8);
      }
    };
    
    // 1. Draw saved constellations
    this.constellations.forEach(c => {
      drawPath(c.stars, true, c.name);
    });
    
    // 2. Draw current in-progress constellation
    drawPath(this.constellationInProgress, false);
    
    // 3. Draw extension line to mouse pointer
    if (this.constellationInProgress.length > 0) {
      const lastStar = this.constellationInProgress[this.constellationInProgress.length - 1];
      ctx.beginPath();
      ctx.moveTo(lastStar.x, lastStar.y);
      ctx.lineTo(this.mouseWorld.x, this.mouseWorld.y);
      ctx.strokeStyle = `${cColor}40`;
      ctx.lineWidth = 1.0;
      ctx.setLineDash([2, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    ctx.restore();
  }

  showToast(text) {
    const existing = document.querySelector('.interaction-toast');
    if (existing) {
      existing.remove();
    }
    const toast = document.createElement('div');
    toast.className = 'interaction-toast';
    toast.innerText = text;
    document.body.appendChild(toast);
  }

  updateTelemetry() {
    this.simulatedYear += Math.floor(120 * this.rotationSpeed);
    
    // Update labels
    this.telemetryYear.innerText = `CY ${this.simulatedYear.toLocaleString()}`;
    this.telemetryStars.innerText = this.stars.length.toLocaleString();
    this.telemetrySpeed.innerText = `${(this.rotationSpeed * 7.2).toFixed(1)} LY/s`;
    
    const bhMass = this.centralBH.mass + (this.userBH.active ? this.userBH.mass : 0);
    this.telemetryMass.innerText = `${(bhMass / 1000000).toFixed(1)}M M☉`;
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    const ctx = this.ctx;
    
    // Increment pulses
    this.centralBH.pulse += 0.02;
    
    // 1. Motion blur background overlay clear (creates beautiful star trails!)
    ctx.fillStyle = 'rgba(3, 3, 8, 0.18)'; // 0.18 opacity retains glowing motion tail
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Save state and apply transformations (Zoom & Pan offsets)
    ctx.save();
    ctx.translate(this.canvas.width / 2 + this.offsetX, this.canvas.height / 2 + this.offsetY);
    ctx.scale(this.scale, this.scale);
    
    // 2. Draw nebulae dust clouds backdrops
    this.drawNebulae();
    
    // 3. Draw active constellations lines
    this.drawConstellations();
    
    // 4. Update and Draw Normal Stars
    ctx.fillStyle = '#ffffff';
    
    // We group stars by color to avoid context-switching fills, optimizing speed
    const colorGroups = {};
    
    const activeBHs = [];
    if (this.centralBH.active) activeBHs.push(this.centralBH);
    if (this.userBH.active) activeBHs.push(this.userBH);
    
    for (let star of this.stars) {
      // Physics updates
      star.update(this.rotationSpeed, activeBHs);
      
      // Cull out-of-bounds star particles if supernova ejects them too far
      if (star.isEjected && star.ejectedLife <= 0) {
        star.resetToOuterBound();
      }
      
      // Render coordinate mapping:
      const rgb = star.color;
      const colorKey = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${star.brightness})`;
      if (!colorGroups[colorKey]) colorGroups[colorKey] = [];
      colorGroups[colorKey].push(star);
    }
    
    // Multi-pass color grouping draw
    for (let color in colorGroups) {
      ctx.fillStyle = color;
      
      const starsList = colorGroups[color];
      for (let star of starsList) {
        ctx.beginPath();
        // O-class blue giants have a glowing outline shadow
        if (star.temperature === 'O') {
          ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Normal star draw (fast rect or tiny circle)
          ctx.rect(star.x - star.size/2, star.y - star.size/2, star.size, star.size);
          ctx.fill();
        }
      }
    }
    
    // 5. Update and Draw Supernova Sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.update();
      
      if (sp.alpha <= 0) {
        this.sparkles.splice(i, 1);
        continue;
      }
      
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    
    // 6. Draw central black hole event horizon
    this.drawBlackHoles();
    
    ctx.restore();
    
    // 7. Update Dashboard numbers
    this.updateTelemetry();
  }
}

// Start simulator on page load
window.addEventListener('DOMContentLoaded', () => {
  window.galaxySimulation = new GalaxySimulation();
});
