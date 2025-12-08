// --- 상수 설정 ---
const TEMP_THRESHOLD = 60.0;
const SMOKE_THRESHOLD = 0.1;

// --- 유틸리티 함수 ---
const generateRandom = (min, max) => Math.random() * (max - min) + min;

// --- 핵심 시뮬레이션 로직 ---
window.generateSimulationStep = (stepCount) => {
    const stepId = `S-${String(stepCount).padStart(2, '0')}`;

    // 1. 물리 환경 (Ground Truth)
    const isRealFire = Math.random() > 0.6; 
    let actualTemp, actualSmoke, envType;

    if (isRealFire) {
        actualTemp = generateRandom(65.0, 600.0);
        actualSmoke = generateRandom(0.6, 3.0);
        envType = "FIRE";
    } else {
        actualTemp = generateRandom(20.0, 45.0);
        // 연기 농도 범위 0.1 미만으로 유지 (이전 요청 반영)
        actualSmoke = generateRandom(0.0, 0.1); 
        envType = "SAFE";
    }

    // 2. 이상적인 센서 값
    const expectHeat = actualTemp >= TEMP_THRESHOLD;
    const expectSmoke = actualSmoke >= SMOKE_THRESHOLD;

    // 3. 실제 값(Actual) & 결함 주입 (20% 고장 확률)
    let actualHeatSensor = expectHeat;
    let actualSmokeSensor = expectSmoke;

    if (Math.random() < 0.2) {
        const rand = Math.random();
        if (rand > 0.3) actualHeatSensor = !expectHeat;
        else if (rand > 0.3) actualSmokeSensor = !expectSmoke;
        else {
            actualHeatSensor = !expectHeat;
            actualSmokeSensor = !expectSmoke;
        }
    }

    // 4. 중앙 제어기 로직 (AND 연산) & 5% 고장 확률
    const expectCtrl = actualHeatSensor && actualSmokeSensor;
    let actualCtrl = expectCtrl;
    if (Math.random() < 0.05) actualCtrl = !expectCtrl;

    // 5. 알람 로직 & 5% 고장 확률
    let actualAlarm = actualCtrl;
    if (Math.random() < 0.05) actualAlarm = !actualAlarm;

    // 6. 최종 상태 판별 (로직 수정됨)
    let status = "Unknown";
    let reason = "-";

    if (envType === "FIRE" && actualAlarm) {
        //  화재가 났고 알람이 울렸지만, 제어기가 꺼져있는 경우 (시스템 오류 상황)
        if (!actualCtrl || !actualHeatSensor || !actualSmokeSensor) {
            status = "Warning";
            reason = "제어기 또는 센서 미작동 (알람 우연히 오작동)";
        } else {
        status = "Normal";
        reason = "정상 작동 (화재 감지)";
          }
    } else if (envType === "SAFE" && !actualAlarm) {
        // 안전한 상황에서 알람이 안 울렸더라도, 
        // 센서가 잘못된 값(오작동)을 보이면 Warning으로 처리
        if (actualHeatSensor !== expectHeat || actualSmokeSensor !== expectSmoke) {
            status = "Warning";
            if (actualHeatSensor && !actualSmokeSensor) reason = "열 센서 단독 오작동";
            else if (!actualHeatSensor && actualSmokeSensor) reason = "연기 센서 단독 오작동";
            else reason = "센서 불안정/오류";
        } else {
            status = "Normal";
            reason = "정상 대기";
        }
    } else if (envType === "SAFE" && actualAlarm) {
        status = "Warning";
        if (actualHeatSensor && actualSmokeSensor) reason = "센서 오작동 (알람울림)";
        else reason = "제어기/벨 오작동";
    } else if (envType === "FIRE" && !actualAlarm) {
        status = "Emergency";
        if (!actualHeatSensor && !actualSmokeSensor) reason = "둘 다 감지 실패";
        else if (!actualHeatSensor) reason = "열 감지 실패";
        else if (!actualSmokeSensor) reason = "연기 감지 실패";
        else if (!actualCtrl) reason = "제어기 처리 실패";
        else if (actualCtrl && !actualAlarm) reason = "경보벨 고장";
    } else {
        status = "Unknown Error";
        reason = "알 수 없는 상태";
    }

    return {
        id: stepId,
        timestamp: new Date().toLocaleTimeString(),
        envType,
        temp: actualTemp,
        smoke: actualSmoke,
        sensors: {
            heat: { val: actualHeatSensor, expected: expectHeat },
            smoke: { val: actualSmokeSensor, expected: expectSmoke }
        },
        controller: { val: actualCtrl, expected: expectCtrl },
        alarm: { val: actualAlarm, expected: actualCtrl },
        status,
        reason
    };
};

window.SYSTEM_CONSTANTS = { TEMP_THRESHOLD, SMOKE_THRESHOLD };