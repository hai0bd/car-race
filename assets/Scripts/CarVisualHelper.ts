import { Node, Vec3, tween } from 'cc';

const tempDriftPos = new Vec3();

export class CarVisualHelper {
    private blinkDurationTimer: number = 0;
    private blinkIntervalTimer: number = 0;
    public isBlinking: boolean = false;

    private isEffectCamActive: boolean = false;
    private isEffectCarActive: boolean = false;

    // Timer tắt TiaFire – thay thế setTimeout
    private tiaFireTimer: number = 0;
    private tiaFireNode_ref: Node | null = null;

    // Bắt đầu hiệu ứng nhấp nháy khi hồi sinh
    public startBlinking(duration: number) {
        this.isBlinking = true;
        this.blinkDurationTimer = duration;
        this.blinkIntervalTimer = 0;
    }

    // Cập nhật trạng thái nhấp nháy mỗi frame
    public updateBlinking(deltaTime: number, carVisualNode: Node | null, blinkFrequency: number) {
        if (!this.isBlinking || !carVisualNode) return;

        this.blinkDurationTimer -= deltaTime;
        this.blinkIntervalTimer -= deltaTime;

        if (this.blinkIntervalTimer <= 0) {
            this.blinkIntervalTimer = blinkFrequency;
            carVisualNode.active = !carVisualNode.active;
        }

        if (this.blinkDurationTimer <= 0) {
            this.isBlinking = false;
            carVisualNode.active = true;
        }

        // Cập nhật timer tắt TiaFire (thay thế setTimeout)
        if (this.tiaFireTimer > 0) {
            this.tiaFireTimer -= deltaTime;
            if (this.tiaFireTimer <= 0 && this.tiaFireNode_ref && this.tiaFireNode_ref.isValid) {
                this.tiaFireNode_ref.active = false;
                this.tiaFireNode_ref = null;
            }
        }
    }

    // Bật tắt hiệu ứng gió và tia lửa Boost dựa trên tốc độ
    public updateSpeedEffects(currentSpeed: number, isBoosted: boolean, effectCam: Node | null, effectCar: Node | null) {
        if (effectCam) {
            const shouldCamBeActive = currentSpeed >= 60;
            if (this.isEffectCamActive !== shouldCamBeActive) {
                this.isEffectCamActive = shouldCamBeActive;
                effectCam.active = shouldCamBeActive;
            }
        }

        if (effectCar) {
            if (isBoosted && !this.isEffectCarActive) {
                this.isEffectCarActive = true;
                effectCar.active = true;
            } else if (!isBoosted && this.isEffectCarActive) {
                this.isEffectCarActive = false;
                effectCar.active = false;
            }
        }
    }

    // Bật tia lửa (Tia Fire) khi xe tiếp đất nối map
    public triggerTiaFire(tiaFireNode: Node | null, segmentIndex: number, ignoreIndices: number[]) {
        if (!tiaFireNode || ignoreIndices.indexOf(segmentIndex) !== -1) return;

        tiaFireNode.active = true;

        // Lưu ref và dùng timer trong updateBlinking() – KHÔNG dùng setTimeout
        this.tiaFireNode_ref = tiaFireNode;
        this.tiaFireTimer = 0.5;
    }

    // Bật/tắt lửa khi chết
    public setDeathEffect(fireNode: Node | null, isActive: boolean) {
        if (fireNode) fireNode.active = isActive;
    }

    // Chạy Animation Tween trượt lết bánh khi về đích
    public playFinishDrift(
        skidEffectNode: Node | null,
        targetNode: Node | null,
        carVisualNode: Node | null,
        angle: number,
        distance: number,
        duration: number
    ) {
        if (skidEffectNode) skidEffectNode.active = true;
        if (!targetNode || !carVisualNode) return;

        const startRot = carVisualNode.eulerAngles.y;
        const targetRot = startRot + angle;
        const center = targetNode.worldPosition.clone();

        // Tween dịch chuyển vị trí xe trượt đi
        tween({ t: 0 })
            .to(duration, { t: 1 }, {
                easing: 'quadOut',
                onUpdate: (obj: any) => {
                    const rad = (startRot + angle * obj.t) * Math.PI / 180;
                    const move = distance * obj.t;
                    tempDriftPos.set(
                        center.x - Math.sin(rad) * move,
                        center.y,
                        center.z - Math.cos(rad) * move
                    );
                    targetNode.setWorldPosition(tempDriftPos);
                }
            }).start();

        // Tween xoay đuôi xe nghệ thuật
        tween(carVisualNode)
            .to(duration * 0.66, { eulerAngles: new Vec3(0, targetRot + 15, 0) }, { easing: 'cubicOut' }) // Trượt lố góc
            .to(duration * 0.33, { eulerAngles: new Vec3(0, targetRot, 0) }, { easing: 'quadIn' })       // Trả lại góc chuẩn
            .start();
    }
}