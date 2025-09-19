document.addEventListener('DOMContentLoaded', () => {
    // --- HTML 요소 가져오기 (stopButton 추가) ---
    const startButton = document.getElementById('startButton');
    const stopButton = document.getElementById('stopButton');
    const resetButton = document.getElementById('resetButton');
    // (다른 요소들은 기존과 동일)
    const blockA = document.getElementById('blockA');
    const blockB = document.getElementById('blockB');
    const tempADisplay = document.getElementById('tempA');
    const tempBDisplay = document.getElementById('tempB');
    const initialTempASlider = document.getElementById('initialTempA');
    const initialTempBSlider = document.getElementById('initialTempB');
    const massASlider = document.getElementById('massA');
    const massBSlider = document.getElementById('massB');
    const conductivitySlider = document.getElementById('conductivity');
    const initialTempALabel = document.getElementById('initialTempALabel');
    const initialTempBLabel = document.getElementById('initialTempBLabel');
    const massALabel = document.getElementById('massALabel');
    const massBLabel = document.getElementById('massBLabel');
    const conductivityLabel = document.getElementById('conductivityLabel');
    const canvasA = document.getElementById('canvasA');
    const ctxA = canvasA.getContext('2d');
    const canvasB = document.getElementById('canvasB');
    const ctxB = canvasB.getContext('2d');
    const graphCanvas = document.getElementById('tempGraph');
    const graphCtx = graphCanvas.getContext('2d');

    // --- 전역 변수 ---
    let tempAHistory = [], tempBHistory = [];
    const PARTICLE_COUNT = 30, PARTICLE_RADIUS = 3;
    let particlesA = [], particlesB = [];
    let tempA, tempB, massA, massB, conductivity;
    let physicsInterval, animationFrameId;
    let simulationState = 'stopped'; // 'stopped', 'running', 'paused'

    // ==========================================================
    // ✨✨✨ 시뮬레이션 제어 함수들 (핵심 변경 사항) ✨✨✨
    // ==========================================================

    // 🔬 시뮬레이션 물리 계산 및 업데이트 (1 프레임)
    const simulationTick = () => {
        const heatFlow = (tempA - tempB) * conductivity;
        const deltaTempA = heatFlow / massA;
        const deltaTempB = heatFlow / massB;
        tempA -= deltaTempA;
        tempB += deltaTempB;
        tempAHistory.push(tempA);
        tempBHistory.push(tempB);
        updateVisuals();
        updateParticleSpeeds(particlesA, tempA);
        updateParticleSpeeds(particlesB, tempB);
        drawGraph();
        if (Math.abs(tempA - tempB) < 0.05) {
            pauseSimulation();
            simulationState = 'stopped';
            updateStartButtonUI();
        }
    };
    
    // ▶️ 시뮬레이션 시작/재시작
    const runSimulation = () => {
        if (physicsInterval) return;
        physicsInterval = setInterval(simulationTick, 50);
    };

    // ⏸️ 시뮬레이션 일시정지
    const pauseSimulation = () => {
        clearInterval(physicsInterval);
        physicsInterval = null;
    };

    // ⏹️ 정지 (그래프만 리셋, 슬라이더 값 유지)
    const stopSimulation = () => {
        pauseSimulation();
        simulationState = 'stopped';
        updateStartButtonUI();
        tempAHistory = [];
        tempBHistory = [];
        // 현재 슬라이더 값으로 시각적 요소들만 업데이트
        setupInitialState();
    };

    // 🔄️ 완전 초기화 (슬라이더 및 그래프 모두 리셋)
    const fullReset = () => {
        pauseSimulation();
        simulationState = 'stopped';
        updateStartButtonUI();
        // 슬라이더 값을 기본값으로 설정
        initialTempASlider.value = 100;
        initialTempBSlider.value = 0;
        massASlider.value = 5;
        massBSlider.value = 5;
        conductivitySlider.value = 0.05;
        tempAHistory = [];
        tempBHistory = [];
        // 리셋된 슬라이더 값으로 전체 업데이트
        setupInitialState();
    };

    // 🔘 시작/일시정지 버튼 UI 업데이트
    const updateStartButtonUI = () => {
        if (simulationState === 'running') {
            startButton.textContent = '일시정지';
            startButton.classList.add('pause-button');
        } else if (simulationState === 'paused') {
            startButton.textContent = '재시작';
            startButton.classList.remove('pause-button');
        } else { // 'stopped'
            startButton.textContent = '시작';
            startButton.classList.remove('pause-button');
        }
    };
    
    // --- 이벤트 핸들러 ---
    const handleStartButtonClick = () => {
        if (simulationState === 'running') {
            pauseSimulation();
            simulationState = 'paused';
        } else { // 'stopped' or 'paused'
            runSimulation();
            simulationState = 'running';
        }
        updateStartButtonUI();
    };

    // --- 초기 상태 설정 ---
    // (기존 setupInitialState, updateVisuals, drawGraph 등 나머지 함수는 여기에 그대로 유지됩니다)
    const setupInitialState = () => {
        tempA = parseFloat(initialTempASlider.value);
        tempB = parseFloat(initialTempBSlider.value);
        massA = parseFloat(massASlider.value);
        massB = parseFloat(massBSlider.value);
        conductivity = parseFloat(conductivitySlider.value);
        initParticles();
        updateVisuals();
        drawGraph();
    };
    
    // ... (이 아래로 기존의 updateVisuals, initParticles, Particle 클래스, drawGraph 등 모든 함수를 그대로 붙여넣습니다) ...
    // ... (이 부분은 생략하며, 위의 제어 함수들만 새로 추가/수정하면 됩니다) ...
    const updateVisuals = () => {
        tempADisplay.textContent = `${tempA.toFixed(1)}°C`;
        tempBDisplay.textContent = `${tempB.toFixed(1)}°C`;
        const colorA = `hsl(${240 - tempA * 2.4}, 80%, 50%)`;
        const colorB = `hsl(${240 - tempB * 2.4}, 80%, 50%)`;
        blockA.style.backgroundColor = colorA;
        blockB.style.backgroundColor = colorB;
        initialTempALabel.textContent = initialTempASlider.value;
        initialTempBLabel.textContent = initialTempBSlider.value;
        massALabel.textContent = massASlider.value;
        massBLabel.textContent = massBSlider.value;
        conductivityLabel.textContent = parseFloat(conductivitySlider.value).toFixed(2);
    };
    const mapTempToSpeed = (temp) => 0.5 + (temp / 100) * 2.5;
    class Particle { /* ... 기존과 동일 ... */ 
        constructor(canvas, initialSpeed) {
            this.canvas = canvas; this.x = Math.random() * this.canvas.width; this.y = Math.random() * this.canvas.height;
            const angle = Math.random() * 2 * Math.PI; this.vx = Math.cos(angle) * initialSpeed; this.vy = Math.sin(angle) * initialSpeed;
        }
        draw(ctx) {
            ctx.beginPath(); ctx.arc(this.x, this.y, PARTICLE_RADIUS, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'; ctx.fill();
        }
        update() {
            this.x += this.vx; this.y += this.vy;
            if (this.x < PARTICLE_RADIUS || this.x > this.canvas.width - PARTICLE_RADIUS) this.vx *= -1;
            if (this.y < PARTICLE_RADIUS || this.y > this.canvas.height - PARTICLE_RADIUS) this.vy *= -1;
        }
    }
    const initParticles = () => {
        particlesA = []; particlesB = [];
        const speedA = mapTempToSpeed(tempA); const speedB = mapTempToSpeed(tempB);
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particlesA.push(new Particle(canvasA, speedA)); particlesB.push(new Particle(canvasB, speedB));
        }
    };
    const updateParticleSpeeds = (particles, newTemp) => { /* ... 기존과 동일 ... */ 
        const newSpeed = mapTempToSpeed(newTemp);
        particles.forEach(p => { const currentSpeed = Math.sqrt(p.vx*p.vx + p.vy*p.vy); if (currentSpeed > 0) { const scale = newSpeed / currentSpeed; p.vx *= scale; p.vy *= scale; } });
    };
    const animate = () => { /* ... 기존과 동일 ... */ 
        ctxA.clearRect(0, 0, canvasA.width, canvasA.height); ctxB.clearRect(0, 0, canvasB.width, canvasB.height);
        particlesA.forEach(p => { p.update(); p.draw(ctxA); }); particlesB.forEach(p => { p.update(); p.draw(ctxB); });
        animationFrameId = requestAnimationFrame(animate);
    };
    const drawGraph = () => { /* ... 기존과 동일 ... */ 
        const padding = { top: 20, right: 20, bottom: 40, left: 40 }; const width = graphCanvas.width; const height = graphCanvas.height;
        const drawableWidth = width - padding.left - padding.right; const drawableHeight = height - padding.top - padding.bottom;
        graphCtx.clearRect(0, 0, width, height); graphCtx.fillStyle = '#fff'; graphCtx.fillRect(0, 0, width, height);
        graphCtx.beginPath(); graphCtx.strokeStyle = '#333'; graphCtx.moveTo(padding.left, padding.top); graphCtx.lineTo(padding.left, height - padding.bottom); graphCtx.lineTo(width - padding.right, height - padding.bottom); graphCtx.stroke();
        graphCtx.fillStyle = '#333'; graphCtx.font = '12px sans-serif'; graphCtx.textAlign = 'center'; graphCtx.fillText('가상 시간 (분)', padding.left + drawableWidth / 2, height - 10);
        graphCtx.save(); graphCtx.rotate(-Math.PI / 2); graphCtx.fillText('온도 (°C)', -height / 2, 15); graphCtx.restore();
        for (let i = 0; i <= 5; i++) {
            const temp = i * 20; const y = height - padding.bottom - (temp / 100) * drawableHeight; graphCtx.fillText(temp, padding.left - 20, y + 4);
            graphCtx.beginPath(); graphCtx.strokeStyle = '#ddd'; graphCtx.moveTo(padding.left - 5, y); graphCtx.lineTo(width - padding.right, y); graphCtx.stroke();
        }
        const timeStepInMinutes = 0.05; const maxDataPoints = Math.max(tempAHistory.length, 200); const totalMinutesOnAxis = (maxDataPoints - 1) * timeStepInMinutes;
        let timeIntervalInMinutes; if (totalMinutesOnAxis <= 2) timeIntervalInMinutes = 0.5; else if (totalMinutesOnAxis <= 10) timeIntervalInMinutes = 1; else if (totalMinutesOnAxis <= 20) timeIntervalInMinutes = 2; else timeIntervalInMinutes = 5;
        graphCtx.textAlign = 'center'; graphCtx.fillStyle = '#333';
        for (let timeInMin = 0; timeInMin <= totalMinutesOnAxis; timeInMin += timeIntervalInMinutes) {
            const x = padding.left + (timeInMin / totalMinutesOnAxis) * drawableWidth; graphCtx.fillText(`${timeInMin.toFixed(1)}`, x, height - padding.bottom + 20);
            graphCtx.beginPath(); graphCtx.strokeStyle = '#ddd'; graphCtx.moveTo(x, padding.top); graphCtx.lineTo(x, height - padding.bottom); graphCtx.stroke();
        }
        const drawLine = (history, color) => {
            if (history.length < 2) return; graphCtx.beginPath(); graphCtx.strokeStyle = color; graphCtx.lineWidth = 2;
            for (let i = 0; i < history.length; i++) {
                const x = padding.left + (i / (maxDataPoints - 1)) * drawableWidth; const y = height - padding.bottom - (history[i] / 100) * drawableHeight;
                if (i === 0) graphCtx.moveTo(x, y); else graphCtx.lineTo(x, y);
            } graphCtx.stroke();
        };
        drawLine(tempAHistory, '#e74c3c'); drawLine(tempBHistory, '#3498db');
    };

    // --- 최종 이벤트 리스너 설정 ---
    startButton.addEventListener('click', handleStartButtonClick);
    stopButton.addEventListener('click', stopSimulation);
    resetButton.addEventListener('click', fullReset);
    
    // 슬라이더 조작 시, 시뮬레이션 '정지'와 동일하게 동작
    [initialTempASlider, initialTempBSlider, massASlider, massBSlider, conductivitySlider].forEach(slider => {
        slider.addEventListener('input', stopSimulation);
    });

    // --- 초기 실행 ---
    fullReset(); // 페이지 로드 시 모든 것을 기본값으로 설정
    animate();
});