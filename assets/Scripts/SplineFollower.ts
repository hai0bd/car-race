import { _decorator, Component, Node, JsonAsset, Vec3, Quat, CCBoolean, CCFloat, CCInteger, PhysicsSystem, geometry, input, Input, EventTouch, math, Prefab, Collider, ITriggerEvent } from 'cc';
import { CameraFollowSmooth } from './CameraFollowSmooth';
import { GameManager } from './GameManager';
import { ESound, AudioManager } from './AudioManager';

// CÁC HELPER CLASSES
import { PathProcessor } from './PathProcessor';
import { CarCollisionHelper } from './CarCollisionHelper';
import { CarVisualHelper } from './CarVisualHelper';

const { ccclass, property } = _decorator;

// Tối ưu bộ nhớ (Temp Variables)
const tempPos = new Vec3();
const tempDir = new Vec3();
const tempTargetRot = new Quat();
const tempCurrentRot = new Quat();
const tempEffectRot = new Quat();
const tempRay = new geometry.Ray();
const tempUpVector = new Vec3(0, 1, 0);
const rayOrigin = new Vec3();
const rayDir = new Vec3();
const tempRight = new Vec3();
const tempFinalPos = new Vec3();
const targetLookPos = new Vec3();
const GLOBAL_UP = new Vec3(0, 1, 0);

@ccclass('SplineFollower')
export class SplineFollower extends Component {

    // --- CÁC PROPERTIES EDITOR (GIỮ NGUYÊN HOÀN TOÀN) ---
    @property({ type: CameraFollowSmooth }) public cameraScript: CameraFollowSmooth | null = null;
    @property({ type: Node }) public targetNode: Node | null = null;
    @property({ type: [JsonAsset] }) public pathDatas: JsonAsset[] = [];
    @property({ type: [CCBoolean] }) public reverseSegments: boolean[] = [];

    @property public normalMaxSpeed: number = 90;
    @property public boostMaxSpeed: number = 120;
    @property public boostTriggerDistance: number = 30.0;
    @property public acceleration: number = 50;
    @property public deceleration: number = 120;
    @property public lookAhead: number = 3.0;
    @property public swipeSensitivity: number = 0.1;
    @property public maxOffset: number = 3.0;
    @property({ type: [CCFloat] }) public segmentMaxOffsets: number[] = [];
    @property public laneChangeSpeed: number = 5.0;
    @property public turnNoseMultiplier: number = 10.0;
    @property public rollMultiplier: number = 15.0;
    @property public autoStitchThreshold: number = 10.0;
    @property public reversePath: boolean = false;
    @property({ type: [CCInteger] }) public ignoreBoostIndices: number[] = [];
    @property({ type: [CCInteger] }) public autoDriveIndices: number[] = [];
    @property({ type: [CCInteger] }) public ignoreTiaFireIndices: number[] = [3, 4, 6, 7];
    @property({ type: [CCInteger] }) public continuousBoostIndices: number[] = [6, 7];
    @property({ type: [CCInteger] }) public shakeCamIndices: number[] = [];
    @property({ type: [CCInteger], tooltip: "Nhập Index các đoạn map cần đổi góc nhìn Action Cam (Vào Ống/Nitro)" })
    public loopViewIndices: number[] = [6, 7];
    @property({ tooltip: "TICK để xe CÓ THỂ DỪNG trên đường ống 360 khi nhả tay (Dễ test Camera). BỎ TICK để xe ép tự động chạy qua ống." })
    public debugStopOnLoop: boolean = false;

    @property({ type: Node }) public effectCam: Node | null = null;
    @property({ type: Node }) public effectCar: Node | null = null;
    @property({ type: Node }) public tiaFireNode: Node | null = null;
    @property({ type: Prefab }) public sparkPrefab: Prefab | null = null;
    @property({ type: Node }) public fireNode: Node | null = null;
    @property({ type: Node }) public carVisualNode: Node | null = null;
    @property({ type: Node }) public skidEffectNode: Node | null = null;

    @property public enableFinishDrift: boolean = true;
    @property public finishDriftAngle: number = 90;
    @property public finishDriftDuration: number = 1.5;
    @property public finishSlideDistance: number = 15.0;
    @property public respawnBackDistance: number = 20.0;
    @property public respawnDelay: number = 1.0;
    @property public blinkDuration: number = 2.0;
    @property public blinkFrequency: number = 0.1;

    // --- BIẾN TRẠNG THÁI (STATE) ---
    public isDead: boolean = false;
    public targetOffset: number = 0;
    public currentOffset: number = 0;
    public currentSpeed: number = 0;
    public isHolding: boolean = false;
    public isInAutoDriveSegment: boolean = false;
    public currentDist: number = 0;

    // --- KẾT NỐI VỚI CÁC HELPER ---
    private pathProc: PathProcessor = new PathProcessor();
    private collisionHelper: CarCollisionHelper = new CarCollisionHelper();
    private visualHelper: CarVisualHelper = new CarVisualHelper();

    // --- BIẾN PRIVATE ---
    private deathTimer: number = 0;
    private isFinished: boolean = false;
    private isDataLoaded: boolean = false;
    private currentIndex: number = 0;
    private isGrounded: boolean = true;
    private smoothedDir: Vec3 = new Vec3();
    private isFirstFrame: boolean = true;
    public currentMaxSpeed: number = 90;
    private currentSegmentIdx: number = 0;
    private boostCooldownTimer: number = 0;
    private readonly ROAT_LAYER_MASK: number = 1 << 2;
    private isWaitingForLandingFire: boolean = false;
    private pendingFireSegmentIndex: number = -1;

    // Dùng Set thay indexOf – tra cứu O(1) thay O(n)
    private loopViewSet: Set<number> = new Set();
    private continuousBoostSet: Set<number> = new Set();

    public get totalDistance(): number {
        return this.pathProc.totalDistance;
    }

    onLoad() {
        if (!this.targetNode) this.targetNode = this.node;
        this.initializePath();
    }

    onEnable() {
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        if (!(globalThis as any).ActiveCars) (globalThis as any).ActiveCars = [];
        if ((globalThis as any).ActiveCars.indexOf(this) === -1) (globalThis as any).ActiveCars.push(this);

        this.node.getComponentsInChildren(Collider).forEach(c => c.on('onTriggerEnter', this.onTriggerEnter, this));
    }

    onDisable() {
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);

        if ((globalThis as any).ActiveCars) {
            const index = (globalThis as any).ActiveCars.indexOf(this);
            if (index > -1) (globalThis as any).ActiveCars.splice(index, 1);
        }
        this.node.getComponentsInChildren(Collider).forEach(c => c.off('onTriggerEnter', this.onTriggerEnter, this));
    }

    private initializePath() {
        this.isDataLoaded = this.pathProc.process({
            pathDatas: this.pathDatas,
            reversePath: this.reversePath,
            autoStitchThreshold: this.autoStitchThreshold,
            segmentMaxOffsets: this.segmentMaxOffsets,
            maxOffset: this.maxOffset,
            reverseSegments: this.reverseSegments,
            ignoreBoostIndices: this.ignoreBoostIndices,
            continuousBoostIndices: this.continuousBoostIndices,
            autoDriveIndices: this.autoDriveIndices
        });

        this.currentMaxSpeed = this.normalMaxSpeed;
        this.currentSegmentIdx = 0;
        this.boostCooldownTimer = 0;
        this.isInAutoDriveSegment = false;

        // Khởi tạo Set từ mảng index – tra cứu nhanh hơn O(1)
        this.loopViewSet = new Set(this.loopViewIndices);
        this.continuousBoostSet = new Set(this.continuousBoostIndices);

        // Cài đặt hiển thị ban đầu qua Helper
        this.visualHelper.updateSpeedEffects(0, false, this.effectCam, this.effectCar);
    }

    // --- CÁC HÀM INPUT ---
    private onTouchStart(event: EventTouch) { this.isHolding = true; }
    private onTouchMove(event: EventTouch) {
        if (!this.isDataLoaded) return;
        this.targetOffset -= event.getDeltaX() * this.swipeSensitivity;
    }
    private onTouchEnd(event: EventTouch) { this.isHolding = false; }

    // --- HÀM UPDATE CHÍNH CHỈ ĐIỀU PHỐI ---
    update(deltaTime: number) {
        if (!this.isDataLoaded || this.pathProc.points.length < 2 || !this.targetNode) return;
        if (GameManager.instance && !GameManager.instance.isGameStarted) return;

        if (this.handleDeathState(deltaTime)) return;

        const isBoosted = this.updateBoostAndSegments(deltaTime);
        if (this.cameraScript) {
            const isEnteringLoop = this.loopViewSet.has(this.currentSegmentIdx);
            this.cameraScript.setLoopMode(isEnteringLoop);
        }
        this.updateSpeed(deltaTime);
        this.visualHelper.updateSpeedEffects(this.currentSpeed, isBoosted, this.effectCam, this.effectCar);

        if (this.currentDist >= this.pathProc.totalDistance) {
            this.handleFinishLine();
            return;
        }

        // Cập nhật va chạm giả nhiều xe
        this.collisionHelper.update(deltaTime, this, this.sparkPrefab);

        // Tính toán vật lý & Góc quay
        this.calculateTransform(deltaTime);
    }

    private handleDeathState(deltaTime: number): boolean {
        if (!this.isDead) return false;

        this.deathTimer -= deltaTime;
        if (this.deathTimer <= 0) {
            this.isDead = false;

            this.visualHelper.setDeathEffect(this.fireNode, false);
            this.visualHelper.startBlinking(this.blinkDuration);

            this.currentDist = Math.max(0, this.currentDist - this.respawnBackDistance);
            this.currentOffset = this.targetOffset = this.currentIndex = this.currentSpeed = 0;
        }
        return true;
    }

    private updateBoostAndSegments(deltaTime: number): boolean {
        let isEarlyBoostZone = false;

        if (this.currentSegmentIdx < this.pathProc.segmentEndDistances.length - 1) {
            const nextSegmentEndDist = this.pathProc.segmentEndDistances[this.currentSegmentIdx];
            const isBoostAllowed = this.pathProc.boostAllowedArr[this.currentSegmentIdx];

            if (this.currentDist >= nextSegmentEndDist) {
                this.currentSegmentIdx++;
                this.isWaitingForLandingFire = true;
                this.pendingFireSegmentIndex = this.currentSegmentIdx;
                if (isBoostAllowed) this.boostCooldownTimer = 1;
            }
            else if (nextSegmentEndDist - this.currentDist <= this.boostTriggerDistance && isBoostAllowed) {
                isEarlyBoostZone = true;
            }
        }

        if (this.boostCooldownTimer > 0) this.boostCooldownTimer = Math.max(0, this.boostCooldownTimer - deltaTime);

        const isContinuousBoost = this.continuousBoostSet.has(this.currentSegmentIdx);
        const shouldBeBoosted = (this.boostCooldownTimer > 0) || isEarlyBoostZone || isContinuousBoost;

        this.currentMaxSpeed = shouldBeBoosted ? this.boostMaxSpeed : this.normalMaxSpeed;
        return shouldBeBoosted;
    }

    private updateSpeed(deltaTime: number) {
        const isLastSegment = (this.currentSegmentIdx === this.pathProc.segmentEndDistances.length - 1);
        this.isInAutoDriveSegment = this.pathProc.autoDriveArr[this.currentSegmentIdx] || isLastSegment;

        const isLoop = this.loopViewSet.has(this.currentSegmentIdx);
        if (isLoop) {
            if (this.debugStopOnLoop) {
                // Nếu TICK: Xe không tự chạy, bắt buộc phải giữ tay chạm (isHolding) mới đi tiếp -> Thả tay là dừng.
                this.isInAutoDriveSegment = false;
            } else {
                // Nếu BỎ TICK: Ép xe tự động chạy băng qua ống luôn kể cả khi thả tay.
                this.isInAutoDriveSegment = true;
            }
        }

        if (isLastSegment) this.targetOffset = math.lerp(this.targetOffset, 0, deltaTime * 2.0);

        if (this.isHolding || this.isInAutoDriveSegment) {
            this.currentSpeed = Math.min(this.currentSpeed + this.acceleration * deltaTime, this.currentMaxSpeed);
        } else if (this.isGrounded) {
            this.currentSpeed = Math.max(this.currentSpeed - this.deceleration * deltaTime, 0);
        }

        if (this.currentSpeed > 0.001) this.currentDist += this.currentSpeed * deltaTime;
    }

    private handleFinishLine() {
        if (!this.isFinished) {
            this.isFinished = true;
            this.currentSpeed = 0;
            if (this.enableFinishDrift) {
                this.visualHelper.playFinishDrift(
                    this.skidEffectNode, this.targetNode, this.carVisualNode,
                    this.finishDriftAngle, this.finishSlideDistance, this.finishDriftDuration
                );

                if (AudioManager.instance) {
                    AudioManager.instance.playEngineSound(ESound.Phanhxe, false);
                }

                // Hiển thị CTA sau khi drift hoàn thành + 1s delay
                this.scheduleOnce(() => {
                    if (AudioManager.instance) {
                        AudioManager.instance.stopCarSound();
                        AudioManager.instance.playSound(ESound.Win, 0, 1, false);
                    }
                    if (this.cameraScript) {
                        this.cameraScript.normalOffset.set(0, 20, -60);
                    }

                    // Delay logic kéo UI ra phía sau sau khi Camera lui ra 
                    this.scheduleOnce(() => {
                        GameManager.instance?.pickCar();
                        /* if (GameManager.instance) {
                            if (GameManager.instance.ctaAllNode) GameManager.instance.ctaAllNode.active = true;
                            GameManager.instance.triggerCTACarAnimation();
                        } */
                    }, 1.5); // Khoảng thời gian 1.5s chờ camera mượt thu phóng trước

                }, this.finishDriftDuration + 1.0);
            } else {
                if (AudioManager.instance) {
                    AudioManager.instance.stopCarSound();
                }

                // Nếu không có hiệu ứng drift, hiển thị ngay sau 1s
                this.scheduleOnce(() => {
                    if (AudioManager.instance) {
                        AudioManager.instance.playSound(ESound.Win, 0, 1, false);
                    }
                    if (this.cameraScript) {
                        this.cameraScript.normalOffset.set(0, 20, -60);
                    }

                    // Tương tự, delay chờ camera
                    this.scheduleOnce(() => {
                        GameManager.instance?.pickCar();
                        /* if (GameManager.instance) {
                            if (GameManager.instance.ctaAllNode) GameManager.instance.ctaAllNode.active = true;
                            GameManager.instance.triggerCTACarAnimation();
                        } */
                    }, 1.5);

                }, 1.0);
            }
        }
    }

    private calculateTransform(deltaTime: number) {
        const pp = this.pathProc;
        while (this.currentIndex < pp.maxIndex && this.currentDist >= pp.distances[this.currentIndex + 1]) {
            this.currentIndex++;
        }

        const currentSegmentDist = pp.distances[this.currentIndex];
        const nextSegmentDist = pp.distances[this.currentIndex + 1];
        const t = (nextSegmentDist - currentSegmentDist) > 0.001 ? (this.currentDist - currentSegmentDist) / (nextSegmentDist - currentSegmentDist) : 0;

        const ptA = pp.points[this.currentIndex];
        const ptB = pp.points[this.currentIndex + 1];
        Vec3.lerp(tempPos, ptA, ptB, t);

        const dynamicMaxOffset = math.lerp(pp.pointMaxOffsets[this.currentIndex], pp.pointMaxOffsets[this.currentIndex + 1], t);
        this.targetOffset = math.clamp(this.targetOffset, -dynamicMaxOffset, dynamicMaxOffset);

        const lookAheadDist = Math.min(this.currentDist + this.lookAhead, pp.totalDistance);
        let lookIdx = this.currentIndex;
        while (lookIdx < pp.maxIndex && lookAheadDist >= pp.distances[lookIdx + 1]) lookIdx++;

        const lookSegLen = pp.distances[lookIdx + 1] - pp.distances[lookIdx];
        const tLook = lookSegLen > 0.001 ? (lookAheadDist - pp.distances[lookIdx]) / lookSegLen : 0;
        Vec3.lerp(targetLookPos, pp.points[lookIdx], pp.points[lookIdx + 1], tLook);
        Vec3.subtract(tempDir, targetLookPos, tempPos);

        if (tempDir.lengthSqr() > 0.001) tempDir.normalize();
        else if (this.currentIndex > 0) Vec3.subtract(tempDir, ptA, pp.points[this.currentIndex - 1]).normalize();

        if (this.isFirstFrame) { this.smoothedDir.set(tempDir); this.isFirstFrame = false; }
        else { Vec3.lerp(this.smoothedDir, this.smoothedDir, tempDir, deltaTime * 12.0).normalize(); }

        Vec3.cross(tempRight, tempUpVector, this.smoothedDir).normalize();
        this.currentOffset = math.lerp(this.currentOffset, this.targetOffset, deltaTime * this.laneChangeSpeed);

        Vec3.scaleAndAdd(tempFinalPos, tempPos, tempRight, this.currentOffset);

        // Raycast mỗi frame – cần thiết để xe bám mặt đường mượt, không giật Y
        Vec3.scaleAndAdd(rayOrigin, tempFinalPos, tempUpVector, 3.0);
        Vec3.multiplyScalar(rayDir, tempUpVector, -1).normalize();
        geometry.Ray.set(tempRay, rayOrigin.x, rayOrigin.y, rayOrigin.z, rayDir.x, rayDir.y, rayDir.z);

        if (PhysicsSystem.instance.raycastClosest(tempRay, this.ROAT_LAYER_MASK, 6.0)) {
            this.isGrounded = true;
            Vec3.lerp(tempUpVector, tempUpVector, PhysicsSystem.instance.raycastClosestResult.hitNormal, deltaTime * 15.0).normalize();
            // Ép xe dính sát xuống điểm trúng tia ray
            tempFinalPos.set(PhysicsSystem.instance.raycastClosestResult.hitPoint);
        } else {
            this.isGrounded = false;
            Vec3.lerp(tempUpVector, tempUpVector, GLOBAL_UP, deltaTime * 1.0).normalize();
        }

        // Logic bật tia lửa nối map
        if (this.isWaitingForLandingFire && this.isGrounded) {
            this.visualHelper.triggerTiaFire(this.tiaFireNode, this.pendingFireSegmentIndex, this.ignoreTiaFireIndices);

            // Nếu tóe lửa mà không nằm trong danh sách bỏ qua thì phát tiếng Ground
            if (this.ignoreTiaFireIndices.indexOf(this.pendingFireSegmentIndex) === -1) {
                if (AudioManager.instance) {
                    AudioManager.instance.playSound(ESound.Ground, 0, 1, false);
                }
            }

            if (this.cameraScript && this.shakeCamIndices.indexOf(this.pendingFireSegmentIndex) !== -1) {
                this.cameraScript.triggerShake(0.2, 0.5);
            }
            this.isWaitingForLandingFire = false;
        }

        this.targetNode.setWorldPosition(tempFinalPos);

        // Quay góc xe
        if (this.smoothedDir.lengthSqr() > 0.001) {
            Quat.fromViewUp(tempTargetRot, this.smoothedDir, tempUpVector);
            const laneChangeDelta = this.targetOffset - this.currentOffset;
            Quat.fromEuler(tempEffectRot, 0, laneChangeDelta * this.turnNoseMultiplier, -laneChangeDelta * this.rollMultiplier);
            Quat.multiply(tempTargetRot, tempTargetRot, tempEffectRot);

            this.targetNode.getWorldRotation(tempCurrentRot);
            Quat.slerp(tempCurrentRot, tempCurrentRot, tempTargetRot, deltaTime * 15);
            this.targetNode.setWorldRotation(tempCurrentRot);
        }

        // Gọi Helper cập nhật nhấp nháy
        this.visualHelper.updateBlinking(deltaTime, this.carVisualNode, this.blinkFrequency);
    }

    private onTriggerEnter(event: ITriggerEvent) {
        if (this.isDead || this.isFinished) return;
        const otherNode = event.otherCollider.node;

        if (otherNode.name.toLowerCase().includes('trap') || otherNode.name.toLowerCase().includes('obstacle')) {
            this.isDead = true;
            this.currentSpeed = 0;
            this.deathTimer = this.respawnDelay;

            this.visualHelper.setDeathEffect(this.fireNode, true);
            AudioManager.instance.playSound(ESound.Vacham, 0, 1, false);
        }
    }
}