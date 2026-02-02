/**
 * ANIMATION NUIT ÉTOILÉE EN TIME-LAPSE - LENTILLE DE TÉLESCOPE
 * ==============================================================
 * 
 * Sketch JavaScript complet pour une nuit étoilée style "Star Trails" (Time-Lapse).
 * Canvas circulaire 1000x1000px.
 * EFFET : Les étoiles laissent une traînée lumineuse derrière elles.
 */

// ============================================================================
// CLASSE AUDIO - GESTIONNAIRE DE SON SPATIAL
// ============================================================================
class SpaceSound {
    constructor() {
        this.context = null;
        this.oscillators = [];
        this.gainNode = null;
        this.isPlaying = false;
        this.lastPitchIndex = -1; // Pour éviter la répétition
    }

    init() {
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
            this.masterOutput = this.context.createGain();
            this.masterOutput.gain.setValueAtTime(1.0, this.context.currentTime);
            this.masterOutput.connect(this.context.destination);

            this.gainNode = this.context.createGain();
            this.gainNode.connect(this.masterOutput); // Connect to Master instead of Destination
            this.gainNode.gain.setValueAtTime(0.5, this.context.currentTime); // Gain ajusté pour le Brown Noise

            // Filtre "sourd" (Low Pass)
            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(150, this.context.currentTime); // Coupe encore plus pour très sourd
            filter.connect(this.gainNode);

            // Génération de Brown Noise (Bruit brun/rouge : aléatoire intégré)
            // Le bruit brun est naturellement plus "sourd" et "profond" que le blanc ou le rose.
            const bufferSize = this.context.sampleRate * 4; // 4 secondes de buffer
            const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
            const data = buffer.getChannelData(0);

            let lastOut = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                lastOut = (lastOut + (0.02 * white)) / 1.02; // Integration simple pour bruit brun
                data[i] = lastOut * 3.5; // Compensation de volume (le bruit brun est calme)
            }

            const noiseNode = this.context.createBufferSource();
            noiseNode.buffer = buffer;
            noiseNode.loop = true;
            noiseNode.connect(filter);
            noiseNode.start();

            this.oscillators.push(noiseNode); // On le garde ici pour référence (même si c'est pas un osc)
        }
    }

    toggle() {
        if (!this.context) this.init();

        if (this.context.state === 'suspended') {
            this.context.resume();
        }

        return this.isPlaying;
    }

    playJetSound(duration = 20) {
        if (!this.context) this.init();
        if (this.context.state === 'suspended') this.context.resume();

        // 1. Créer un buffer de bruit rose (plus profond que blanc)
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + (0.02 * white)) / 1.02;
            data[i] = lastOut * 3.5;
        }

        const noise = this.context.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        // 2. Filtre Bandpass pour le sifflement du réacteur
        const filter = this.context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, this.context.currentTime);
        filter.Q.value = 1.5;

        // Simulation effet Doppler
        filter.frequency.linearRampToValueAtTime(300, this.context.currentTime + duration);

        // 3. Envelope de volume (Fade In / Fade Out)
        const gain = this.context.createGain();
        const now = this.context.currentTime;

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 2.0); // Fade In 2s
        gain.gain.setValueAtTime(0.25, now + duration - 2.0);
        gain.gain.linearRampToValueAtTime(0, now + duration); // Fade Out 2s

        // Connexion
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterOutput);

        noise.start();
        noise.stop(now + duration);

        return { noise, gain };
    }

    playPopSound() {
        if (!this.context) this.init();
        if (this.context.state === 'suspended') this.context.resume();

        const osc = this.context.createOscillator();
        const gain = this.context.createGain();

        // Son court et descendant
        osc.frequency.setValueAtTime(200, this.context.currentTime);
        osc.frequency.exponentialRampToValueAtTime(10, this.context.currentTime + 0.1);

        // Forme d'onde bruitée ou triangle pour un son un peu "sale"
        osc.type = 'triangle';

        gain.gain.setValueAtTime(3.0, this.context.currentTime); // Boosté (était 1.0)
        gain.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.1);

        osc.connect(gain);
        gain.connect(this.masterOutput);

        osc.start();
        osc.stop(this.context.currentTime + 0.15);
    }

    playConstellationSound() {
        if (!this.context) this.init();
        if (this.context.state === 'suspended') this.context.resume();

        // Accord Céleste avec Variation de Pitch (Jamais 2 fois le même)
        const pitchModifiers = [0.9, 1.0, 1.1];
        let newIndex;
        do {
            newIndex = Math.floor(Math.random() * pitchModifiers.length);
        } while (newIndex === this.lastPitchIndex && pitchModifiers.length > 1);

        this.lastPitchIndex = newIndex;
        const pitch = pitchModifiers[newIndex];

        const notes = [261.63, 329.63, 392.00, 493.88, 523.25]; // C4, E4, G4, B4, C5

        const now = this.context.currentTime;
        const masterGain = this.context.createGain();
        masterGain.connect(this.masterOutput);
        masterGain.gain.setValueAtTime(0, now);
        masterGain.gain.linearRampToValueAtTime(0.08, now + 1.0);
        masterGain.gain.exponentialRampToValueAtTime(0.01, now + 6.0);

        notes.forEach(freq => {
            const osc = this.context.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq * pitch, now); // Application du pitch
            osc.connect(masterGain);
            osc.start();
            osc.stop(now + 6.0);
        });
    }

    startUFOSound() {
        if (!this.context) this.init();
        if (this.context.state === 'suspended') this.context.resume();
        if (this.ufoOsc) return;

        this.ufoOsc = this.context.createOscillator();
        this.ufoGain = this.context.createGain();
        this.ufoPanner = this.context.createStereoPanner();

        // Son type "Soucoupe" : Sinus aigue avec vibrato
        this.ufoOsc.type = 'sine';
        this.ufoOsc.frequency.setValueAtTime(600, this.context.currentTime);

        // Tremolo / Vibrato rapide
        const lfo = this.context.createOscillator();
        lfo.frequency.setValueAtTime(15, this.context.currentTime);
        const lfoGain = this.context.createGain();
        lfoGain.gain.setValueAtTime(20, this.context.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(this.ufoOsc.frequency);
        lfo.start();
        this.ufoLFO = lfo;

        // Volume comparable à l'avion/pop
        // Fade In plus long (2s)
        this.ufoGain.gain.setValueAtTime(0, this.context.currentTime);
        this.ufoGain.gain.linearRampToValueAtTime(0.1, this.context.currentTime + 2.0);

        this.ufoOsc.connect(this.ufoPanner);
        this.ufoPanner.connect(this.ufoGain);
        this.ufoGain.connect(this.masterOutput);

        this.ufoOsc.start();
    }

    updateUFOSound(x, canvasSize) {
        if (!this.ufoPanner) return;
        const pan = (x / canvasSize) * 2 - 1;
        this.ufoPanner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.context.currentTime);
    }

    stopUFOSound(fadeDuration = 0.5) {
        if (this.ufoGain) {
            this.ufoGain.gain.cancelScheduledValues(this.context.currentTime);
            this.ufoGain.gain.linearRampToValueAtTime(0, this.context.currentTime + fadeDuration);

            setTimeout(() => {
                // Vérifier si le gain est bien à 0 avant de couper, au cas où un nouveau start aurait eu lieu ?
                // Mais ici on nettoie tout.
                if (this.ufoOsc) { this.ufoOsc.stop(); this.ufoOsc = null; }
                if (this.ufoLFO) { this.ufoLFO.stop(); this.ufoLFO = null; }
                this.ufoGain = null;
                this.ufoPanner = null;
            }, fadeDuration * 1000 + 50);
        }
    }

    playSatelliteSound(duration = 20) {
        if (!this.context) this.init();
        if (this.context.state === 'suspended') this.context.resume();

        // 1. Oscillateur (Source)
        const beepOsc = this.context.createOscillator();
        beepOsc.type = 'sine';
        beepOsc.frequency.setValueAtTime(1500, this.context.currentTime);

        // 2. Gain Rhythmique (Bip... Bip...)
        const rhythmGain = this.context.createGain();
        rhythmGain.gain.setValueAtTime(0, this.context.currentTime);

        const now = this.context.currentTime;
        // Créer une séquence de bips avec l'automation sur rhythmGain
        for (let i = 0; i < duration * 2; i++) { // 2 bips par seconde
            const time = now + i * 0.5;
            rhythmGain.gain.setValueAtTime(0, time);
            rhythmGain.gain.linearRampToValueAtTime(1.0, time + 0.05); // Valeur 1.0 (le volume final est géré par masterGain)
            rhythmGain.gain.setValueAtTime(1.0, time + 0.1);
            rhythmGain.gain.linearRampToValueAtTime(0, time + 0.15);
        }

        // 3. Panner (Spatialisation)
        const panner = this.context.createStereoPanner();

        // 4. Master Gain (Volume Général + Fade In/Out)
        const masterGain = this.context.createGain();
        masterGain.gain.setValueAtTime(0.015, now); // Volume de base faible (0.015)

        // Connexions : Osc -> RhythmGain -> Panner -> MasterGain -> Destination
        beepOsc.connect(rhythmGain);
        rhythmGain.connect(panner);
        panner.connect(masterGain);
        masterGain.connect(this.masterOutput);

        beepOsc.start();
        beepOsc.stop(now + duration);

        // On retourne masterGain pour que l'extérieur puisse faire des fades sans casser le rythme
        return { osc: beepOsc, gain: masterGain, panner: panner };
    }
    playBlackHoleSound(duration = 40) {
        if (!this.context) this.init();
        if (this.context.state === 'suspended') this.context.resume();

        // 1. Noise Buffer (Pink/Brown noise mix for rumble)
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            lastOut = (lastOut + (0.02 * white)) / 1.02;
            data[i] = lastOut * 3.5;
        }

        const noise = this.context.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        // 2. Lowpass Filter (Very deep rumble)
        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(60, this.context.currentTime); // 60Hz very low

        // 3. Gain (Fade In/Out)
        const gain = this.context.createGain();
        const now = this.context.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.8, now + 3.0); // Slow heavy fade in

        // Connexion DIRECTE à destination (Bypass MasterOutput pour ne pas être muté)
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.context.destination);

        noise.start();
        // Auto stop safety
        noise.stop(now + duration + 5);

        return { osc: noise, gain: gain }; // Return structure compatible for cleanup
    }

    // Nouvelle méthode pour le ducking (baisse de volume de TOUT)
    setMasterVolume(value, rampTime = 1.0, delay = 0) {
        if (!this.masterOutput) return; // Utilise masterOutput maintenant
        const now = this.context.currentTime;
        const startTime = now + delay;

        this.masterOutput.gain.cancelScheduledValues(now);
        // Ancrer la valeur actuelle à 'now' pour une transition fluide immédiate ou retardée
        this.masterOutput.gain.setValueAtTime(this.masterOutput.gain.value, now);

        // Si délai, on maintient la valeur jusqu'au start
        if (delay > 0) {
            this.masterOutput.gain.setValueAtTime(this.masterOutput.gain.value, startTime);
        }

        this.masterOutput.gain.linearRampToValueAtTime(value, startTime + rampTime);
    }
}

// ============================================================================
// CLASSE AIRPLANE - Avion Mystère
// ============================================================================
class Airplane {
    constructor(canvasSize, soundManager) {
        this.canvasSize = canvasSize;
        this.soundManager = soundManager; // Référence audio
        this.activeSound = null; // Pour stocker le son en cours

        this.active = false;
        this.x = 0;
        this.y = 0;
        this.speed = 1.0; // Vitesse ajustée (1.0)
        this.angle = 0;
        this.scale = 0.8;
        this.curveDir = Math.random() < 0.5 ? 1 : -1; // Direction de la courbe
    }

    spawn() {
        // Apparaître sur un bord au hasard
        const side = Math.floor(Math.random() * 4); // 0: Haut, 1: Droite, 2: Bas, 3: Gauche
        let startX, startY, targetX, targetY;

        const buffer = 50; // Marge extérieur

        switch (side) {
            case 0: // Haut
                startX = Math.random() * this.canvasSize;
                startY = -buffer;
                targetX = Math.random() * this.canvasSize;
                targetY = this.canvasSize + buffer;
                break;
            case 1: // Droite
                startX = this.canvasSize + buffer;
                startY = Math.random() * this.canvasSize;
                targetX = -buffer;
                targetY = Math.random() * this.canvasSize;
                break;
            case 2: // Bas
                startX = Math.random() * this.canvasSize;
                startY = this.canvasSize + buffer;
                targetX = Math.random() * this.canvasSize;
                targetY = -buffer;
                break;
            case 3: // Gauche
                startX = -buffer;
                startY = Math.random() * this.canvasSize;
                targetX = this.canvasSize + buffer;
                targetY = Math.random() * this.canvasSize;
                break;
        }

        this.x = startX;
        this.y = startY;
        this.angle = Math.atan2(targetY - startY, targetX - startX);
        this.active = true;

        // Audio géré dans update() selon la proximité
        this.activeSound = null;
    }

    update() {
        if (!this.active) return;

        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;

        // Courbe légère (très légère : 0.0005)
        this.angle += 0.0005 * this.curveDir;

        // GESTION AUDIO DE PROXIMITÉ
        // Le son ne joue que si l'avion est dans le cercle des étoiles (rayon 400)
        const dist = Math.sqrt((this.x - this.canvasSize / 2) ** 2 + (this.y - this.canvasSize / 2) ** 2);

        if (dist < 400) {
            // DEDANS
            if (!this.activeSound && this.soundManager) {
                // Démarrer le son
                this.activeSound = this.soundManager.playJetSound(30);
            }
        } else {
            // DEHORS
            if (this.activeSound && this.activeSound.gain) {
                // Arrêter le son
                const now = this.soundManager.context.currentTime;
                this.activeSound.gain.gain.cancelScheduledValues(now);
                this.activeSound.gain.gain.linearRampToValueAtTime(0, now + 0.5);
                this.activeSound.noise.stop(now + 0.5);
                this.activeSound = null;
            }
        }

        // Désactiver si hors écran (loin)
        const buffer = 100;
        if (this.x < -buffer || this.x > this.canvasSize + buffer ||
            this.y < -buffer || this.y > this.canvasSize + buffer) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + Math.PI / 2); // Orienter vers la direction (le dessin pointe vers le haut par défaut)
        ctx.scale(this.scale, this.scale);

        // Ombre de l'avion (Noir complet)
        ctx.fillStyle = 'black';
        ctx.beginPath();
        // Fuselage
        ctx.moveTo(0, -20);
        ctx.quadraticCurveTo(5, -10, 5, 10);
        ctx.lineTo(0, 25);
        ctx.lineTo(-5, 10);
        ctx.quadraticCurveTo(-5, -10, 0, -20);

        // Ailes
        ctx.moveTo(0, -5);
        ctx.lineTo(25, 10);
        ctx.lineTo(25, 15); // Épaisseur aile
        ctx.lineTo(5, 5);

        ctx.moveTo(0, -5);
        ctx.lineTo(-25, 10);
        ctx.lineTo(-25, 15);
        ctx.lineTo(-5, 5);

        // Queue
        ctx.moveTo(0, 15);
        ctx.lineTo(10, 25);
        ctx.lineTo(-10, 25);
        ctx.lineTo(0, 15);
        ctx.fill();

        // Lumière Rouge Clignotante
        const pulse = (Date.now() % 1000) < 500; // Clignote toutes les 0.5s
        if (pulse) {
            ctx.fillStyle = 'rgba(255, 0, 0, 1)';
            ctx.shadowColor = 'red';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2); // Centre du fuselage
            ctx.fill();
        }

        ctx.restore();
    }

    checkClick(mx, my) {
        if (!this.active) return false;
        // Hitbox simple (cercle de rayon 30)
        const d = Math.sqrt((mx - this.x) ** 2 + (my - this.y) ** 2);
        if (d < 30) {
            this.active = false;

            // Couper le son immédiatement (Fade Out rapide)
            if (this.activeSound && this.activeSound.gain) {
                const now = this.soundManager.context.currentTime;
                this.activeSound.gain.gain.cancelScheduledValues(now);
                this.activeSound.gain.gain.linearRampToValueAtTime(0, now + 0.5);
                this.activeSound.noise.stop(now + 0.5);
                this.activeSound = null;
            }
            return true;
        }
        return false;
    }
}

// ============================================================================
// CLASSE UFO - SOUCOUPE VOLANTE
// ============================================================================
class UFO {
    constructor(canvasSize, soundSystem) {
        this.canvasSize = canvasSize;
        this.sound = soundSystem;
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.size = 40; // Taille de la soucoupe
        this.speed = 2.5; // Vitesse augmentée (2.5)
        this.angle = 0;

        this.targetX = 0;
        this.targetY = 0;
        this.changeDirectionTimer = 0;
    }

    spawn() {
        if (this.active) return;

        // Apparition aléatoire sur les bords
        const side = Math.floor(Math.random() * 4);
        // Cible forcée à l'opposé pour traverser l'écran
        const targetSide = (side + 2) % 4;

        if (side === 0) { // Haut
            this.x = Math.random() * this.canvasSize;
            this.y = -50;
        } else if (side === 1) { // Droite
            this.x = this.canvasSize + 50;
            this.y = Math.random() * this.canvasSize;
        } else if (side === 2) { // Bas
            this.x = Math.random() * this.canvasSize;
            this.y = this.canvasSize + 50;
        } else { // Gauche
            this.x = -50;
            this.y = Math.random() * this.canvasSize;
        }

        // Cible sur le côté opposé
        if (targetSide === 0) { // Haut
            this.targetX = Math.random() * this.canvasSize;
            this.targetY = -50;
        } else if (targetSide === 1) { // Droite
            this.targetX = this.canvasSize + 50;
            this.targetY = Math.random() * this.canvasSize;
        } else if (targetSide === 2) { // Bas
            this.targetX = Math.random() * this.canvasSize;
            this.targetY = this.canvasSize + 50;
        } else { // Gauche
            this.targetX = -50;
            this.targetY = Math.random() * this.canvasSize;
        }

        this.angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
        this.active = true;
        this.changeDirectionTimer = 0;

        // Audio géré dans update
    }

    update() {
        if (!this.active) return;

        // Changement de direction subit
        this.changeDirectionTimer++;
        // Toutes les 60 à 180 frames (1-3 secondes), on change de cap
        if (this.changeDirectionTimer > 60 + Math.random() * 120) {
            this.changeDirectionTimer = 0;

            // Calculer l'angle idéal vers la cible
            const idealAngle = Math.atan2(this.targetY - this.y, this.targetX - this.x);

            // Petit saut d'angle (+/- 45 degrés) pour effet "saccadé" mais vers la cible
            this.angle = idealAngle + (Math.random() - 0.5) * (Math.PI / 2);
        }

        // Avancer
        let moveX = Math.cos(this.angle) * this.speed;
        let moveY = Math.sin(this.angle) * this.speed;

        this.x += moveX;
        this.y += moveY;

        if (this.sound) this.sound.updateUFOSound(this.x, this.canvasSize);

        // GESTION AUDIO DE PROXIMITÉ
        const dist = Math.sqrt((this.x - this.canvasSize / 2) ** 2 + (this.y - this.canvasSize / 2) ** 2);
        if (dist < 400) {
            if (this.sound) this.sound.startUFOSound();
        } else {
            if (this.sound) this.sound.stopUFOSound(0.5);
        }

        // Vérifier si hors écran (large)
        if (this.x < -150 || this.x > this.canvasSize + 150 ||
            this.y < -150 || this.y > this.canvasSize + 150) {
            this.active = false;
            if (this.sound) this.sound.stopUFOSound(2.0); // Fade out lent
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Rotation logique (le vaisseau pointe vers sa direction)
        ctx.rotate(this.angle);

        // Dôme (Verre/Métal)
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(0, -5, 10, Math.PI, 0);
        ctx.fill();

        // Corps de la soucoupe (Disque)
        ctx.fillStyle = 'black'; // Gris foncé métal
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Bordure brillante
        // Removed ctx.strokeStyle and ctx.lineWidth

        // Lumière verte centrale (pulsante)
        const alpha = 0.5 + Math.sin(Date.now() / 100) * 0.5; // Pulsation
        ctx.fillStyle = `rgba(0, 255, 0, ${alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00FF00';
        ctx.beginPath();
        ctx.ellipse(0, 2, 8, 3, 0, 0, Math.PI * 2); // Lumière un peu plus petite
        ctx.fill();

        // Petites lumières autour (optionnel, gardons simple pour l'instant)

        ctx.restore();
    }

    checkClick(mx, my) {
        if (!this.active) return false;

        const d = Math.sqrt((mx - this.x) ** 2 + (my - this.y) ** 2);
        if (d < this.size) {
            this.active = false;
            if (this.sound) this.sound.stopUFOSound(0.1); // Coupe rapide
            return true; // Clicked (Explosion triggered by main class)
        }
        return false;
    }
}

// ============================================================================
// CLASSE SATELLITE - Nouveau Satellite
// ============================================================================
class Satellite {
    constructor(canvasSize, soundManager) {
        this.canvasSize = canvasSize;
        this.soundManager = soundManager;
        this.activeSound = null;
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.speed = 0.6; // Vitesse ajustée (0.6)
        this.angle = 0;
        this.scale = 1.0;
        this.size = 25;
    }

    spawn() {
        if (this.active) return;
        const side = Math.floor(Math.random() * 4);
        const buffer = 50;
        let startX, startY, targetX, targetY;

        switch (side) {
            case 0: // Haut
                startX = Math.random() * this.canvasSize;
                startY = -buffer;
                targetX = Math.random() * this.canvasSize;
                targetY = this.canvasSize + buffer; break;
            case 1: // Droite
                startX = this.canvasSize + buffer;
                startY = Math.random() * this.canvasSize;
                targetX = -buffer;
                targetY = Math.random() * this.canvasSize; break;
            case 2: // Bas
                startX = Math.random() * this.canvasSize;
                startY = this.canvasSize + buffer;
                targetX = Math.random() * this.canvasSize;
                targetY = -buffer; break;
            case 3: // Gauche
                startX = -buffer;
                startY = Math.random() * this.canvasSize;
                targetX = this.canvasSize + buffer;
                targetY = Math.random() * this.canvasSize; break;
        }

        this.x = startX;
        this.y = startY;
        this.angle = Math.atan2(targetY - startY, targetX - startX);
        this.active = true;

        // Audio géré dans update
    }

    update() {
        if (!this.active) return;
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;

        // Update Panner
        if (this.activeSound && this.activeSound.panner) {
            const pan = (this.x / this.canvasSize) * 2 - 1;
            this.activeSound.panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.soundManager.context.currentTime);
        }

        // GESTION AUDIO DE PROXIMITÉ
        const dist = Math.sqrt((this.x - this.canvasSize / 2) ** 2 + (this.y - this.canvasSize / 2) ** 2);

        if (dist < 400) {
            if (!this.activeSound && this.soundManager) {
                this.activeSound = this.soundManager.playSatelliteSound(30);

                // Force Fade In
                if (this.activeSound && this.activeSound.gain) {
                    const now = this.soundManager.context.currentTime;
                    this.activeSound.gain.gain.cancelScheduledValues(now);
                    this.activeSound.gain.gain.setValueAtTime(0, now);
                    this.activeSound.gain.gain.linearRampToValueAtTime(0.015, now + 1.5); // Fade in doux
                }
            }
        } else {
            if (this.activeSound) {
                try {
                    const now = this.soundManager.context.currentTime;
                    this.activeSound.gain.gain.cancelScheduledValues(now);
                    this.activeSound.gain.gain.linearRampToValueAtTime(0, now + 1.0); // Fade out 1s
                    this.activeSound.osc.stop(now + 1.1);
                } catch (e) { }
                this.activeSound = null;
            }
        }

        const buffer = 100;
        if (this.x < -buffer || this.x > this.canvasSize + buffer ||
            this.y < -buffer || this.y > this.canvasSize + buffer) {
            this.active = false;
            // Stop sound
            if (this.activeSound) {
                try {
                    this.activeSound.gain.gain.cancelScheduledValues(0);
                    this.activeSound.gain.gain.value = 0;
                    this.activeSound.osc.stop();
                } catch (e) { }
                this.activeSound = null;
            }
        }
    }

    draw(ctx) {
        if (!this.active) return;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + Math.PI / 2); // Pointe vers la direction

        // Silhouette Noire
        ctx.fillStyle = 'black';
        ctx.beginPath();
        // Corps
        ctx.fillRect(-6, -6, 12, 12);
        // Panneaux
        ctx.fillRect(-22, -4, 16, 8);
        ctx.fillRect(6, -4, 16, 8);
        // Antennes
        ctx.fillRect(-1, -15, 2, 10); // Antenne épaisse

        ctx.fill();

        // LED Bleue Clignotante
        const pulse = (Date.now() % 1000) < 200; // Flash court
        if (pulse) {
            ctx.fillStyle = '#00BFFF'; // Deep Sky Blue
            ctx.shadowColor = '#00BFFF';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    checkClick(mx, my) {
        if (!this.active) return false;
        const d = Math.sqrt((mx - this.x) ** 2 + (my - this.y) ** 2);
        if (d < this.size) {
            this.active = false;
            // Stop Sound
            if (this.activeSound) {
                try {
                    const now = this.soundManager.context.currentTime;
                    this.activeSound.gain.gain.cancelScheduledValues(now);
                    this.activeSound.gain.gain.linearRampToValueAtTime(0, now + 0.2);
                    this.activeSound.osc.stop(now + 0.2);
                } catch (e) { }
                this.activeSound = null;
            }
            return true;
        }
        return false;
    }
}

// ============================================================================
// CLASSE EXPLOSION - Effet Visuel
// ============================================================================
class Debris {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color || [100, 100, 100]; // RGB array
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 1.0; // Opacité
        this.decay = 0.02 + Math.random() * 0.02;
        this.size = Math.random() * 3 + 2;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
    }

    draw(ctx) {
        if (this.life <= 0) return;

        // Interpolation pour que la couleur devienne grise avant la fin
        // On mappe life [1.0 -> 0.0] vers p [1.0 -> 0.0] mais décalé
        // De 1.0 à 0.4 : On passe de Couleur à Gris
        // De 0.4 à 0.0 : On reste Gris (et on fade out via l'alpha)

        let p = (this.life - 0.4) / 0.6;
        if (p < 0) p = 0; // Clamp à Gris
        if (p > 1) p = 1; // Clamp à Couleur (juste au cas où)

        const r = Math.floor(100 + (this.color[0] - 100) * p);
        const g = Math.floor(100 + (this.color[1] - 100) * p);
        const b = Math.floor(100 + (this.color[2] - 100) * p);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${this.life})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Explosion {
    constructor(x, y, color) {
        this.debris = [];
        for (let i = 0; i < 20; i++) {
            this.debris.push(new Debris(x, y, color));
        }
    }

    update() {
        this.debris.forEach(p => p.update());
        // Enlève les particules mortes (optionnel mais propre)
        // Mais ici on va filtrer dans le draw ou gérer globalement 
    }

    draw(ctx) {
        this.debris.forEach(p => p.draw(ctx));
    }

    isDead() {
        // Morte si toutes les particules sont mortes (life <= 0)
        return this.debris.every(p => p.life <= 0);
    }
}

// ============================================================================
// CLASSE PARTICLE - Représente une étoile unique
// ============================================================================
class Particle {
    constructor(x, y, centerX, centerY, size = 2) {
        // Position initiale
        this.x = x;
        this.y = y;
        this.size = size;

        // Calcul de la position polaire par rapport au centre pour une rotation facile
        const dx = x - centerX;
        const dy = y - centerY;
        this.radius = Math.sqrt(dx * dx + dy * dy);
        this.angle = Math.atan2(dy, dx);

        this.opacity = Math.random() * 0.5 + 0.5;

        // Couleur de l'étoile (température)
        // 80% blanc/bleuté, 20% rougeâtre/orangé
        if (Math.random() > 0.8) {
            this.baseColor = [255, 200, 200]; // Rougeâtre
        } else if (Math.random() > 0.5) {
            this.baseColor = [200, 220, 255]; // Bleuté
        } else {
            this.baseColor = [255, 255, 255]; // Blanc
        }

        this.darkness = 0; // 0 = normal, 1 = noir total
        this.recoveryRate = 0.0005; // Vitesse de retour (Divisé par 10 : très long)

        // Propriétés de tremblement (Wobble)
        this.wobbleAngle = Math.random() * Math.PI * 2;
        this.wobbleSpeed = 0.005 + Math.random() * 0.005;
        this.wobbleRadius = 0.5 + Math.random() * 1.5;
    }

    rotate(rotationSpeed) {
        // Incrémente l'angle pour la rotation
        this.angle += rotationSpeed;

        // Pas besoin de recalculoer x/y ici si on dessine directement en polaire,
        // mais utile pour les constellations qui utilisent x/y
    }

    getCartesian(centerX, centerY) {
        return {
            x: centerX + Math.cos(this.angle) * this.radius,
            y: centerY + Math.sin(this.angle) * this.radius
        };
    }

    draw(ctx, centerX, centerY) {
        const pos = this.getCartesian(centerX, centerY);

        // Mise à jour du tremblement
        this.wobbleAngle += this.wobbleSpeed;
        const wobbleX = Math.cos(this.wobbleAngle) * this.wobbleRadius;
        const wobbleY = Math.sin(this.wobbleAngle) * this.wobbleRadius;

        this.x = pos.x + wobbleX; // Ajout du tremblement
        this.y = pos.y + wobbleY;



        // Gestion de la couleur (assombrissement dû au trou noir sur RGB)
        // Si darkness > 0, on réduit vers le noir
        if (this.darkness > 0) {
            this.darkness -= this.recoveryRate;
            if (this.darkness < 0) this.darkness = 0;
        }

        // Interpolation
        // darkness 1 => Noir (0,0,0)
        // darkness 0 => baseColor
        const factor = 1 - this.darkness;
        const r = Math.floor(this.baseColor[0] * factor);
        const g = Math.floor(this.baseColor[1] * factor);
        const b = Math.floor(this.baseColor[2] * factor);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }

    // Méthode appelée par le trou noir
    affectByBlackHole(intensity) {
        // Intensity 0 à 1. Si proche de 1, darkness devient 1.
        if (intensity > this.darkness) {
            this.darkness = intensity;
        }
    }
}

// ============================================================================
// CLASSE CONSTELLATION - Groupe d'étoiles reliées
// ============================================================================
class Constellation {
    constructor(particleIndices, particles) {
        this.particleIndices = particleIndices;
        this.particles = particles;
        this.lineColor = `rgba(100, 150, 255, 0.4)`;
    }

    draw(ctx) {
        ctx.strokeStyle = this.lineColor;
        ctx.lineWidth = 1.0;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        for (let i = 0; i < this.particleIndices.length - 1; i++) {
            const p1 = this.particles[this.particleIndices[i]];
            const p2 = this.particles[this.particleIndices[i + 1]];

            // Éviter de dessiner des lignes qui traversent tout l'écran si bug de wrap (plus pertinent ici mais sécurité)
            if (Math.abs(p1.x - p2.x) < 500 && Math.abs(p1.y - p2.y) < 500) {
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
            }
        }

        // Fermer la boucle si pertinent
        if (this.particleIndices.length >= 3) {
            const first = this.particles[this.particleIndices[0]];
            const last = this.particles[this.particleIndices[this.particleIndices.length - 1]];
            if (Math.abs(first.x - last.x) < 500 && Math.abs(first.y - last.y) < 500) {
                ctx.moveTo(last.x, last.y);
                ctx.lineTo(first.x, first.y);
            }
        }
        ctx.stroke();
    }
}

// ============================================================================
// CLASSE BLACKHOLE - Trou Noir Mystique
// ============================================================================
class BlackHole {
    constructor(canvasSize, soundManager) {
        this.canvasSize = canvasSize;
        this.soundManager = soundManager;
        this.active = false;
        this.x = 0;
        this.y = 0;
        this.size = 60; // Plus gros
        this.vx = 0;
        this.vy = 0;

        // Particules internes qui tournent
        this.internalParticles = [];
        for (let i = 0; i < 30; i++) {
            this.internalParticles.push({
                angle: Math.random() * Math.PI * 2,
                dist: Math.random() * this.size,
                speed: 0.05 + Math.random() * 0.05,
                size: Math.random() * 2 + 1
            });
        }
    }

    spawn() {
        if (this.active) return;

        // Traverse tout l'écran
        const side = Math.floor(Math.random() * 4);
        const buffer = 150;
        let startX, startY, targetX, targetY;

        switch (side) {
            case 0: // Haut
                startX = Math.random() * this.canvasSize; startY = -buffer;
                targetX = Math.random() * this.canvasSize; targetY = this.canvasSize + buffer; break;
            case 1: // Droite
                startX = this.canvasSize + buffer; startY = Math.random() * this.canvasSize;
                targetX = -buffer; targetY = Math.random() * this.canvasSize; break;
            case 2: // Bas
                startX = Math.random() * this.canvasSize; startY = this.canvasSize + buffer;
                targetX = Math.random() * this.canvasSize; targetY = -buffer; break;
            case 3: // Gauche
                startX = -buffer; startY = Math.random() * this.canvasSize;
                targetX = this.canvasSize + buffer; targetY = Math.random() * this.canvasSize; break;
        }

        this.x = startX;
        this.y = startY;
        const angle = Math.atan2(targetY - startY, targetX - startX);
        const speed = 1.0; // Vitesse de traversée

        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;

        this.active = true;

        // AUDIO DUCKING : ON BAISSE LE SON GLOBAL
        if (this.soundManager) {
            this.soundManager.setMasterVolume(0.0, 3.0); // Baisse à 0 (Silence total) en 3 secondes
            // Démarrer le grondement spécifique du trou noir
            this.activeSound = this.soundManager.playBlackHoleSound(60);
        }
    }

    update(starParticles) {
        if (!this.active) return;
        this.x += this.vx;
        this.y += this.vy;

        // Mise à jour particules internes
        this.internalParticles.forEach(p => {
            p.angle += p.speed;
        });

        // INTERACTION AVEC LES ÉTOILES DU FOND
        // Rayon d'effet : ~200px
        const effectRadius = 250;

        starParticles.forEach(p => {
            // Calcul distance simple
            const dx = this.x - p.x;
            const dy = this.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < effectRadius) {
                // Plus on est près, plus c'est noir (intensity -> 1)
                // dist 0 -> 1
                // dist 250 -> 0
                const intensity = 1 - (dist / effectRadius);
                p.affectByBlackHole(intensity);
            }
        });

        // Limites de sortie
        if (this.x < -200 || this.x > this.canvasSize + 200 ||
            this.y < -200 || this.y > this.canvasSize + 200) {
            this.active = false;

            // AUDIO RESTORE : ON REMET LE SON
            if (this.soundManager) {
                // Retour à 1.0 (plein volume) lentement (5s) APRES un délai de 2s (pour laisser le rumble finir)
                this.soundManager.setMasterVolume(1.0, 5.0, 2.0);
            }

            // FADE OUT DU GRONDEMENT
            if (this.activeSound) {
                if (this.soundManager && this.soundManager.context) {
                    const now = this.soundManager.context.currentTime;
                    try {
                        this.activeSound.gain.gain.cancelScheduledValues(now);
                        // Ancrer la valeur actuelle pour éviter le "pop"
                        this.activeSound.gain.gain.setValueAtTime(this.activeSound.gain.gain.value, now);
                        this.activeSound.gain.gain.linearRampToValueAtTime(0, now + 3.0); // Fade out 3s
                        this.activeSound.osc.stop(now + 3.0);
                    } catch (e) { }
                }
                this.activeSound = null;
            }
        }
    }

    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);

        // 1. Halo d'obscurité (Gradient noir vers transparent)
        // Pour assombrir le fond derrière lui (optionnel car on noircit les étoiles, mais ajoute de l'ambiance)
        const grad = ctx.createRadialGradient(0, 0, this.size, 0, 0, this.size * 4);
        grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 4, 0, Math.PI * 2);
        ctx.fill();

        // 2. Particules internes (Tourbillon)
        ctx.fillStyle = 'rgba(100, 100, 100, 0.5)'; // Gris sombre
        this.internalParticles.forEach(p => {
            const px = Math.cos(p.angle) * p.dist;
            const py = Math.sin(p.angle) * p.dist;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // 3. Le Trou Noir (Disque noir parfait au centre)
        ctx.fillStyle = 'black';
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();

        // Petit anneau fin gris pour délimiter l'horizon
        ctx.strokeStyle = 'rgba(50, 50, 50, 0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }
}

// ============================================================================
// CLASSE STARFIELDANIMATION - Contrôleur principal
// ============================================================================
class StarfieldAnimation {
    constructor(containerId = 'root') {
        this.canvasSize = 800; // Augmenté de 600 à 800
        this.radius = 400;     // Augmenté de 300 à 400
        this.constellationRadiusConstraint = 300; // Contrainte pour les constellations (taille originale)
        this.centerX = this.canvasSize / 2;
        this.centerY = this.canvasSize / 2;

        this.sound = new SpaceSound(); // Initialisation audio

        this.airplane = new Airplane(this.canvasSize, this.sound);
        this.ufo = new UFO(this.canvasSize, this.sound);
        this.satellite = new Satellite(this.canvasSize, this.sound);
        this.blackHole = new BlackHole(this.canvasSize, this.sound);


        this.frameCount = 0; // Pour compter les secondes
        this.explosions = []; // Liste des explosions actives

        this.createCanvasAndButton(containerId);

        // Lancer le son au premier clic n'importe où (contournement autoplay)
        window.addEventListener('click', (e) => {
            // Check clicks on moving objects (Airplane / UFO)
            // On le fait ici pour s'assurer que le click est pris en compte
            // Mais attention, on a déjà un click listener sur le canvas ?
            // On va déléguer au canvas pour la précision, ici c'est juste pour init audio

            if (this.sound && !this.sound.context) {
                this.sound.init();
            } else if (this.sound && this.sound.context && this.sound.context.state === 'suspended') {
                this.sound.context.resume();
            }
        }); // Retrait de {once:true} au cas où on veut cliquer plusieurs fois pour interagir

        // Listener principal pour interaction canvas
        this.container.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            // Facteur d'échelle si le canvas est redimensionné CSS
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;

            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;

            // Check detections
            let hit = false;
            if (this.airplane.checkClick(x, y)) {
                this.createExplosion(this.airplane.x, this.airplane.y, [255, 0, 0]); // Rouge
                hit = true;
            }
            if (!hit && this.ufo.checkClick(x, y)) {
                this.createExplosion(this.ufo.x, this.ufo.y, [0, 255, 0]); // Vert
                hit = true;
            }
            if (!hit && this.satellite.checkClick(x, y)) {
                this.createExplosion(this.satellite.x, this.satellite.y, [0, 191, 255]); // Bleu Ciel
                hit = true;
            }
        });
        this.particles = [];
        this.activeConstellation = null; // Une seule constellation active à la fois

        this.constellationNames = [
            "L’Astre du Veilleur", "La Couronne de Cendres", "Le Serment Brisé", "La Griffe d’Azur",
            "Le Dragon Silencieux", "La Balance des Âmes", "Le Masque de l’Aurore", "Les Jumeaux d’Obsidienne",
            "La Clef du Firmament", "Le Cerf Stellaire", "L’Épée Endormie", "La Rose du Vide",
            "Le Phare des Errants", "La Main du Destin", "Le Chant des Profondeurs", "La Spirale du Temps",
            "Le Navire Perdu", "Le Corbeau de Givre", "La Lanterne des Morts", "L’Œil du Néant",
            "La Reine Déchue", "Le Pacte Ancien", "Les Chaînes du Ciel", "Le Sabliers des Dieux",
            "La Forge Céleste", "Le Papillon Nocturne", "La Boussole Brisée", "Le Trône Vide",
            "Les Lames Jumelles", "La Harpe des Vents", "Le Gardien d’Ivoire", "La Flèche Inversée",
            "Le Miroir des Mondes", "La Marche des Titans", "Le Sceau Astral", "La Voile Écarlate",
            "Le Serpent Couronné", "La Prison des Étoiles", "Le Souffle Ancien", "La Balance Infernale",
            "Le Masque du Mensonge", "L’Arbre des Cieux", "La Veuve de Lumière", "Le Jugement Final",
            "La Cloche du Crépuscule", "Le Cœur du Vide", "Les Ailes Brisées", "Le Scribe Éternel",
            "La Porte des Songes", "Le Dernier Rempart"
        ];

        // Vitesse de rotation (plus lent pour un time-lapse réaliste)
        this.rotationSpeed = 0.001;

        this.initializeParticles();
        // this.setupConstellations(); // On ne génère plus au démarrage
        this.setupButtonListener();

        // Fond initial noir
        this.ctx.fillStyle = 'black';
        this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);

        this.animate();
    }

    createCanvasAndButton(containerId) {
        this.container = document.getElementById(containerId); // Store container reference
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = containerId;
            document.body.appendChild(this.container);
        }

        if (!document.getElementById('starfield-styles')) {
            const style = document.createElement('style');
            style.id = 'starfield-styles';
            style.textContent = `
                body {
                    margin: 0;
                    padding: 0;
                    overflow: hidden; /* Plus de scroll */
                    font-family: 'Times New Roman', serif; /* Font plus mystique */
                    background: #000000;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    min-height: 100vh;
                    cursor: none; /* Cache le curseur par défaut */
                }
                /* Custom Cursor */
                .custom-cursor {
                    position: fixed;
                    left: 0;
                    top: 0;
                    width: 10px;
                    height: 10px;
                    border: 2px solid white;
                    border-radius: 50%;
                    pointer-events: none; /* Ignore les clics pour laisser passer au canvas */
                    transform: translate(-50%, -50%);
                    z-index: 9999;
                    mix-blend-mode: difference; /* Négatif */
                    background: white; /* Le fond blanc en difference devient noir sur blanc et blanc sur noir */
                    transition: transform 0.1s ease;
                }
                .custom-cursor.hover {
                    transform: translate(-50%, -50%) scale(1.5);
                    background: transparent;
                }
                #starfield-container {
                    position: relative;
                    width: 99vmin; /* Responsive : s'adapte au plus petit côté de l'écran */
                    height: 99vmin;
                }
                #starCanvas {
                    display: block;
                    width: 100%;
                    height: 100%;
                    border-radius: 50%;
                    box-shadow: 0 0 100px rgba(169, 169, 169, 0.2), 
                                inset 0 0 100px rgba(0, 0, 0, 0.9);
                    background: black;
                }
                .starfield-button-container {
                    position: absolute;
                    bottom: 15%; /* Remonté pour être bien visible sur le fond noir */
                    left: 50%;
                    transform: translateX(-50%);
                    z-index: 100;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 15px;
                }
                #constellationBtn {
                    padding: 12px 28px;
                    font-family: 'Segoe UI', sans-serif;
                    font-size: 14px;
                    color: #fff;
                    background: rgba(30,30,30, 0.8);
                    border: 1px solid rgba(255,255,255,0.2);
                    border-radius: 8px;
                    cursor: pointer;
                    transition: 0.3s;
                    white-space: nowrap;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    position: relative; /* Pour la jauge */
                    overflow: hidden;   /* Pour couper la jauge qui dépasse */
                }
                #constellationBtn:hover {
                    background: rgba(50,50,50, 0.9);
                    border-color: rgba(255,255,255,0.5);
                }
                #constellationBtn:disabled {
                    background: rgba(20, 20, 20, 0.5);
                    color: rgba(150, 150, 150, 0.5);
                    border-color: rgba(100, 100, 100, 0.2);
                    cursor: not-allowed;
                    transform: none;
                }
                
                /* Jauge de cooldown */
                #constellationBtn::after {
                    content: '';
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    height: 4px; /* Barre fine en bas */
                    width: 0%;
                    background: rgba(100, 150, 255, 0.8);
                    transition: width 0s linear;
                }
                
                #constellationBtn.cooldown::after {
                    width: 100%;
                    transition: width 4s linear;
                }
                
                #constellationName {
                    color: rgba(255, 255, 255, 0.95);
                    font-size: 24px;
                    font-style: italic;
                    text-align: center;
                    opacity: 0;
                    transition: opacity 1.5s ease-in-out;
                    text-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
                    min-height: 30px;
                    pointer-events: none;
                    
                    /* Amélioration de la lisibilité */
                    background: rgba(0, 0, 0, 0.6);
                    padding: 8px 20px;
                    border-radius: 20px;
                    backdrop-filter: blur(2px);
                    margin-bottom: 10px; /* Espace avec le bouton */
                }

                /* Intro Screen */
                #intro-screen {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: black;
                    z-index: 1000;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    color: white;
                    text-align: center;
                    opacity: 1;
                    transition: opacity 1.5s ease;
                }
                #intro-screen.hidden {
                    opacity: 0;
                    pointer-events: none;
                }
                #intro-title {
                    font-family: 'Times New Roman', serif;
                    font-style: italic;
                    font-size: 4em;
                    margin-bottom: 0.5em;
                    text-shadow: 0 0 20px rgba(255, 255, 255, 0.5);
                }
                #intro-rules {
                    font-family: 'Segoe UI', sans-serif;
                    font-size: 1.1em;
                    max-width: 600px;
                    line-height: 1.6;
                    color: rgba(255, 255, 255, 0.8);
                    margin-bottom: 2em;
                }
                #start-btn {
                    padding: 12px 30px;
                    font-family: 'Times New Roman', serif;
                    font-size: 1.2em;
                    background: transparent;
                    border: 1px solid rgba(255, 255, 255, 0.5);
                    color: white;
                    cursor: pointer;
                    border-radius: 4px;
                    transition: all 0.3s ease;
                    text-transform: uppercase;
                    letter-spacing: 2px;
                }
                #start-btn:hover {
                    background: white;
                    color: black;
                    box-shadow: 0 0 15px rgba(255, 255, 255, 0.5);
                }

                /* Bouton Son */
                #soundBtn {
                    position: absolute;
                    bottom: 20px;
                    right: 20px;
                    background: none;
                    border: none;
                    color: rgba(255, 255, 255, 0.5);
                    cursor: pointer;
                    font-size: 24px;
                    transition: 0.3s;
                    z-index: 200;
                }
                #soundBtn:hover {
                    color: white;
                    text-shadow: 0 0 10px white;
                }
            `;
            document.head.appendChild(style);
        }

        this.canvas = document.createElement('canvas');
        this.canvas.id = 'starCanvas';
        this.canvas.width = this.canvasSize;
        this.canvas.height = this.canvasSize;
        this.ctx = this.canvas.getContext('2d', { alpha: false });

        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'starfield-button-container';

        // Ajout de l'élément pour le nom
        const nameDisplay = document.createElement('div');
        nameDisplay.id = 'constellationName';
        buttonContainer.appendChild(nameDisplay);

        this.button = document.createElement('button');
        this.button.id = 'constellationBtn';
        this.button.textContent = 'Afficher une constellation';
        buttonContainer.appendChild(this.button);

        // Intro Screen Creation
        this.introScreen = document.createElement('div');
        this.introScreen.id = 'intro-screen';
        this.introScreen.innerHTML = `
            <div id="intro-title">Le Jardin des Étoiles</div>
            <div id="intro-rules">
                <p>Bienvenue dans l'Observatoire.</p>
                <p>Ici, le temps s'écoule lentement.</p>
                <br>
                <p><strong>Générez des constellations</strong> pour dévoiler les mythes oubliés.</p>
                <p><strong>Purifiez le ciel</strong> en détruisant les intrus (Avions, Satellites, OVNIs) qui osent troubler votre vue d'un simple clic.</p>
            </div>
            <button id="start-btn">Entrer</button>
        `;

        // Start Logic
        const startBtn = this.introScreen.querySelector('#start-btn');
        startBtn.addEventListener('click', () => {
            this.introScreen.classList.add('hidden');
            // Init Sound
            if (this.sound) {
                this.sound.init();
                if (this.sound.context.state === 'suspended') {
                    this.sound.context.resume();
                }
            }
        });

        this.container.appendChild(this.canvas);
        this.container.appendChild(buttonContainer);
        this.container.appendChild(this.introScreen); // Add Intro last to be on top

        // Create Custom Cursor Element
        this.cursor = document.createElement('div');
        this.cursor.className = 'custom-cursor';
        document.body.appendChild(this.cursor);

        // Update Cursor Position
        window.addEventListener('mousemove', (e) => {
            this.cursor.style.left = e.clientX + 'px';
            this.cursor.style.top = e.clientY + 'px';
        });

        // Hover Effect on buttons
        const interactables = document.querySelectorAll('button');
        interactables.forEach(el => {
            el.addEventListener('mouseenter', () => this.cursor.classList.add('hover'));
            el.addEventListener('mouseleave', () => this.cursor.classList.remove('hover'));
        });
    }

    createExplosion(x, y, color) {
        this.explosions.push(new Explosion(x, y, color));
        this.sound.playPopSound(); // Or a dedicated explosion sound
    }

    initializeParticles() {
        const particleCount = 2000;

        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * this.radius;

            const x = this.centerX + Math.cos(angle) * r;
            const y = this.centerY + Math.sin(angle) * r;

            const size = Math.random() * 1.5 + 0.5;

            this.particles.push(new Particle(x, y, this.centerX, this.centerY, size));
        }
    }

    generateRandomConstellation() {
        // Logique pour créer UNE constellation aléatoire
        const maxAttempts = 50;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const startIdx = Math.floor(Math.random() * this.particles.length);

            // Si l'étoile de départ est hors de la zone restreinte, on recommence
            if (this.particles[startIdx].radius > this.constellationRadiusConstraint) continue;

            const indices = [startIdx];
            const p1 = this.particles[startIdx];

            // Trouver des voisins proches
            for (let i = 0; i < this.particles.length; i++) {
                if (i === startIdx) continue;
                const p2 = this.particles[i];
                // Distance en pixels sans sqrt pour perf un peu (mais on a besoin de sqrt après)
                const d = Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);

                // Critères : Proche, mais pas trop (pour éviter les amas moches)
                // ET DANS LA ZONE RESTREINTE
                if (d < 130 && d > 10 && indices.length < 9 && p2.radius <= this.constellationRadiusConstraint) {
                    indices.push(i);
                }
            }

            // Si on a trouvé une constellation décente (au moins 3 étoiles)
            if (indices.length >= 3) {
                return new Constellation(indices, this.particles);
            }
        }
        return null; // Pas trouvé (peu probable avec 2000 étoiles)
    }

    setupButtonListener() {
        this.button.addEventListener('click', () => {
            const nameElement = document.getElementById('constellationName');

            // Cooldown de 4 secondes
            this.button.disabled = true;
            this.button.classList.add('cooldown');

            // Afficher nouvelle constellation
            this.activeConstellation = this.generateRandomConstellation();
            // this.button.textContent = 'Masquer la constellation'; // On garde le texte fixe ou on peut le changer si voulu, mais demandé de retirer le "Masquer"

            // Son de constellation
            if (this.sound) this.sound.playConstellationSound();

            // Choisir un nom au hasard
            const randomName = this.constellationNames[Math.floor(Math.random() * this.constellationNames.length)];
            nameElement.textContent = randomName;
            nameElement.style.opacity = '1';

            // Auto-hide après 4 secondes (fin du cooldown)
            setTimeout(() => {
                // Masquer la constellation
                this.activeConstellation = null;

                // Masquer le nom
                nameElement.style.opacity = '0';
                // Ne plus supprimer le textContent pour éviter les clignotements/race conditions
                // Le texte restera caché par l'opacité 0

                // Réactiver le bouton
                this.button.disabled = false;
                this.button.classList.remove('cooldown');
            }, 4000);
        });
    }

    animate() {
        // EFFET DE TRAÎNÉE
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
        this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);

        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
        this.ctx.clip();

        // Étoiles
        for (let particle of this.particles) {
            particle.rotate(this.rotationSpeed);
            particle.draw(this.ctx, this.centerX, this.centerY);
        }

        // Constellation unique (si active)
        if (this.activeConstellation) {
            this.activeConstellation.draw(this.ctx);
        }

        // GESTION DES SPAWN (Séquencé pour éviter la surcharge)
        this.frameCount++;

        // On vérifie une fois par seconde (environ)
        if (this.frameCount >= 60) {
            this.frameCount = 0;

            // 1. SATELLITE (1/20)
            if (!this.satellite.active && Math.random() < (1 / 20)) {
                this.satellite.spawn();
            }

            // 2. AVION (1/40)
            if (!this.airplane.active && Math.random() < (1 / 40)) {
                this.airplane.spawn();
            }

            // 3. UFO (1/60)
            if (!this.ufo.active && Math.random() < (1 / 60)) {
                this.ufo.spawn();
            }

            // 4. BLACK HOLE (1/100) - Probabilité très rare
            if (!this.blackHole.active && Math.random() < (1 / 100)) {
                this.blackHole.spawn();
            }


        }

        // UPDATE DRAW
        if (this.airplane.active) {
            this.airplane.update();
            this.airplane.draw(this.ctx);
        }
        if (this.ufo.active) {
            this.ufo.update();
            this.ufo.draw(this.ctx);
        }
        if (this.satellite.active) {
            this.satellite.update();
            this.satellite.draw(this.ctx);
        }

        // UPDATE BLACK HOLE (Always updated for volume logic even if just finishing)
        if (this.blackHole.active) {
            this.blackHole.update(this.particles); // Pass particles for color effect
            this.blackHole.draw(this.ctx);
        }


        // Explosions
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const exp = this.explosions[i];
            exp.update();
            exp.draw(this.ctx);
            if (exp.isDead()) {
                this.explosions.splice(i, 1);
            }
        }

        this.ctx.restore();

        requestAnimationFrame(() => this.animate());
    }
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    new StarfieldAnimation('starfield-container');
});
