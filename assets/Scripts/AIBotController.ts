import { _decorator, Component, Node, JsonAsset, Vec3, Quat, PhysicsSystem, geometry, math, CCBoolean, Prefab } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

const tempPos = new Vec3();
const tempDir = new Vec3();
const tempTargetRot = new Quat();
const tempCurrentRot = new Quat();
const tempEffectRot = new Quat();

const tempRay = new geometry.Ray();
const rayOrigin = new Vec3();
const rayDir = new Vec3();
const tempRight = new Vec3();
const tempFinalPos = new Vec3();
const GLOBAL_UP = new Vec3(0, 1, 0);
const hitNormalTemp = new Vec3(0, 1, 0);

@ccclass('AIBotController')
export class AIBotController extends Component {

    @property({ type: [JsonAsset], tooltip: "Kéo thả các file JSON Map giống hệt của Player" })
    public pathDatas: JsonAsset[] = [];

    @property({ type: [CCBoolean], tooltip: "Đánh dấu Tick (v) để đảo ngược RIÊNG đoạn map đó (giống Player)" })
    public reverseSegments: boolean[] = [];

    @property({ tooltip: "Tốc độ chạy của Bot" })
    public speed: number = 85;

    @property({ tooltip: "Khoảng cách lách tối đa (mét)" })
    public maxOffset: number = 3.0;

    @property({ tooltip: "Thời gian (giây) giữa mỗi lần AI quyết định đổi làn" })
    public laneChangeInterval: number = 3.0;

    @property({ tooltip: "Tốc độ di chuyển TỐI THIỂU của Bot" })
    public minSpeed: number = 80;

    @property({ tooltip: "Tốc độ di chuyển TỐI ĐA của Bot" })
    public maxSpeed: number = 110;

    @property({ tooltip: "Thời gian (giây) AI quyết định nhấn/nhả ga đổi tốc độ" })
    public speedChangeInterval: number = 2.0;

    @property({ tooltip: "Khoảng cách (mét) lệch so với Player để bắt đầu kích hoạt dây thun" })
    public rubberBandDistance: number = 20.0;

    @property({ tooltip: "Hệ số giảm tốc khi Bot đi quá xa Player" })
    public rubberBandSlowdown: number = 0.6;

    @property({ tooltip: "Hệ số tăng tốc khi Bot bị Player bỏ xa" })
    public rubberBandSpeedup: number = 1.4;

    @property({ type: Prefab, tooltip: "Kéo Prefab hiệu ứng tia lửa va chạm vào đây" })
    public sparkPrefab: Prefab | null = null;

    // --- [MỚI] CẤU HÌNH VỀ ĐÍCH VÀ DRIFT ---
    @property({ tooltip: "Bật hiệu ứng Drift khi về đích" })
    public enableFinishDrift: boolean = true;

    @property({ tooltip: "Thời gian xe trượt trước khi dừng hẳn (giây)" })
    public finishDriftDuration: number = 1.5;

    @property({ tooltip: "Quãng đường trượt thêm sau vạch đích (mét)" })
    public finishSlideDistance: number = 15.0;

    @property({ tooltip: "NHẬP TAY: Vị trí làn đường khi về đích. VD: -6, -3, 3, 6... Mỗi Bot phải set MỘT SỐ KHÁC NHAU để không đụng nhau!" })
    public finishTargetOffset: number = 3.0;

    @property({ tooltip: "NHẬP TAY: Góc xoay khi Drift (Thường là 90 hoặc -90 để xoay đầu xe ra ngoài)" })
    public finishDriftAngle: number = 90;

    @property({ tooltip: "Thời gian (giây) để xe tăng tốc từ 0 lên Max Speed" })
    public accelerationTime: number = 4.0;

    // --- [MỚI] CẤU HÌNH XUẤT PHÁT ---
    @property({ tooltip: "Khoảng cách xuất phát (mét) so với vạch đích. (VD: Bot 1: 10, Bot 2: 5, Bot 3: 0)" })
    public startDistance: number = 0;

    @property({ tooltip: "Vị trí làn đường lúc xuất phát. (VD: -3 là làn trái, 3 là làn phải)" })
    public startLaneOffset: number = 0;

    private currentUpVector: Vec3 = new Vec3(0, 1, 0);

    private isFinished: boolean = false;
    private isApproachingFinish: boolean = false;
    private driftTimer: number = 0;
    private finalForwardDir: Vec3 = new Vec3();
    private finalPos: Vec3 = new Vec3();
    private points: Vec3[] = [];
    private distances: number[] = [];
    private totalDistance: number = 0;
    public currentDist: number = 0;
    private isDataLoaded: boolean = false;
    private currentIndex: number = 0;
    private maxIndex: number = 0;

    public targetOffset: number = 0;
    public currentOffset: number = 0;
    public currentSpeed: number = 0;

    private smoothedDir: Vec3 = new Vec3();
    private isFirstFrame: boolean = true;
    private laneChangeTimer: number = 0;
    private targetSpeed: number = 85;
    private speedChangeTimer: number = 0;

    private readonly ROAT_LAYER_MASK: number = 1 << 2;
    // Collision được xử lý bởi CarCollisionHelper trong SplineFollower qua ActiveCars

    onLoad() {
        this.loadPathData();
    }

    start() {
        if (!this.isDataLoaded || this.points.length < 2) return;

        // 1. Gán giá trị khởi tạo từ cấu hình (như đã làm ở bước trước)
        this.currentDist = Math.max(0, this.startDistance);
        this.currentOffset = this.startLaneOffset;
        this.targetOffset = this.startLaneOffset;
        this.currentSpeed = 0; // Đảm bảo xe đứng yên lúc đầu

        // 2. Tìm đoạn Spline hiện tại dựa trên currentDist
        while (this.currentIndex < this.maxIndex && this.currentDist >= this.distances[this.currentIndex + 1]) {
            this.currentIndex++;
        }

        const currentSegmentDist = this.distances[this.currentIndex];
        const nextSegmentDist = this.distances[this.currentIndex + 1];
        const distInSegment = this.currentDist - currentSegmentDist;
        const segmentLength = nextSegmentDist - currentSegmentDist;
        const t = segmentLength > 0.001 ? distInSegment / segmentLength : 0;

        // 3. Tính toán vị trí gốc trên đường (chưa tính lách làn)
        const ptA = this.points[this.currentIndex];
        const ptB = this.points[this.currentIndex + 1];
        Vec3.lerp(tempPos, ptA, ptB, t);

        // 4. Tính toán hướng mũi xe
        Vec3.subtract(tempDir, ptB, tempPos);
        if (tempDir.lengthSqr() > 0.001) {
            tempDir.normalize();
        } else if (this.currentIndex > 0) {
            Vec3.subtract(tempDir, ptA, this.points[this.currentIndex - 1]).normalize();
        }

        // Khởi tạo hướng xoay ban đầu cho mượt
        this.smoothedDir.set(tempDir);

        // 5. Tính toán dạt làn (Offset)
        Vec3.cross(tempRight, GLOBAL_UP, this.smoothedDir).normalize();
        Vec3.scaleAndAdd(tempFinalPos, tempPos, tempRight, this.currentOffset);

        // 6. Áp dụng ngay lập tức Vị trí và Góc xoay trước khi game render frame đầu tiên
        this.node.setWorldPosition(tempFinalPos);

        Quat.fromViewUp(tempTargetRot, this.smoothedDir, GLOBAL_UP);
        this.node.setWorldRotation(tempTargetRot);
        this.laneChangeTimer = 3.0;
    }

    onEnable() {
        if (!(globalThis as any).ActiveCars) {
            (globalThis as any).ActiveCars = [];
        }
        if ((globalThis as any).ActiveCars.indexOf(this) === -1) {
            (globalThis as any).ActiveCars.push(this);
        }
    }

    onDisable() {
        if ((globalThis as any).ActiveCars) {
            const index = (globalThis as any).ActiveCars.indexOf(this);
            if (index > -1) {
                (globalThis as any).ActiveCars.splice(index, 1);
            }
        }
    }

    update(deltaTime: number) {
        if (!this.isDataLoaded || this.points.length < 2) return;
        if (GameManager.instance && !GameManager.instance.isGameStarted) return;
        this.speedChangeTimer -= deltaTime;
        if (this.speedChangeTimer <= 0) {
            this.speedChangeTimer = this.speedChangeInterval + Math.random() * 2.0;
            this.targetSpeed = this.minSpeed + Math.random() * (this.maxSpeed - this.minSpeed);
        }

        let finalTargetSpeed = this.targetSpeed;
        const safeDist = this.rubberBandDistance ?? 20.0;
        const safeSlowdown = this.rubberBandSlowdown ?? 0.6;
        const safeSpeedup = this.rubberBandSpeedup ?? 1.4;

        if ((globalThis as any).ActiveCars) {
            const activeCars = (globalThis as any).ActiveCars;
            for (let i = 0; i < activeCars.length; i++) {
                const car = activeCars[i];
                if (car !== this && car.isAI === false && car.currentDist !== undefined) {
                    const distDiff = this.currentDist - car.currentDist;

                    if (distDiff > safeDist) {
                        finalTargetSpeed *= safeSlowdown;
                    }
                    else if (distDiff < -safeDist) {
                        finalTargetSpeed *= safeSpeedup;
                    }
                    break;
                }
            }
        }

        // --- CODE MỚI: TĂNG TỐC TUYẾN TÍNH ---
        // Tính lượng tốc độ cần tăng thêm trong 1 giây
        const accelerationRate = this.maxSpeed / this.accelerationTime;

        if (this.currentSpeed < finalTargetSpeed) {
            // Nếu đang chậm hơn mục tiêu -> Tăng tốc từ từ
            this.currentSpeed += accelerationRate * deltaTime;

            // Chốt chặn không cho vượt quá mục tiêu
            if (this.currentSpeed > finalTargetSpeed) {
                this.currentSpeed = finalTargetSpeed;
            }
        } else {
            // Nếu đang nhanh hơn mục tiêu (VD: do bị ép giảm tốc vì Player ở quá xa) -> Giảm tốc mượt mà
            this.currentSpeed = math.lerp(this.currentSpeed, finalTargetSpeed, deltaTime * 2.0);
        }

        // --- [MỚI] KIỂM TRA XEM CÓ ĐANG Ở VÙNG VỀ ĐÍCH KHÔNG (CÁCH 50M) ---
        if (this.totalDistance > 0 && this.totalDistance - this.currentDist < 50.0) {
            this.isApproachingFinish = true;

            // Ép Bot dạt dần ra làn đích đã được random trong hàm start()
            this.targetOffset = this.finishTargetOffset;
        }

        // 2. Logic tự động lách làn ngẫu nhiên cho Bot
        if (!this.isApproachingFinish) { // [MỚI] Chỉ random lách làn khi chưa về đích
            this.laneChangeTimer -= deltaTime;
            if (this.laneChangeTimer <= 0) {
                this.laneChangeTimer = this.laneChangeInterval + Math.random() * 2;
                this.targetOffset = (Math.random() * 2 - 1) * this.maxOffset;
            }
        }

        // Ép giới hạn lách (Nhưng nếu đang dạt về đích thì thả lỏng để xe bay ra mép ngoài)
        if (!this.isApproachingFinish) {
            this.targetOffset = math.clamp(this.targetOffset, -this.maxOffset, this.maxOffset);
        }

        // 3. Di chuyển tự động tới trước
        if (this.currentSpeed <= 0.001 && !this.isFinished) return;
        this.currentDist += this.currentSpeed * deltaTime;

        // --- [MỚI] BẮT ĐẦU ĐOẠN DRIFT CHO BOT ---
        if (this.currentDist >= this.totalDistance) {
            if (!this.isFinished) {
                this.isFinished = true;
                this.currentSpeed = 0;
                this.targetSpeed = 0;
                this.driftTimer = this.finishDriftDuration;

                this.finalForwardDir.set(this.smoothedDir);
                Vec3.copy(this.finalPos, this.node.worldPosition); // Lấy vị trí thực tế đang dạt hai bên
            }
        }

        if (this.isFinished && this.enableFinishDrift) {
            if (this.driftTimer > 0) {
                this.driftTimer -= deltaTime;
                if (this.driftTimer < 0) this.driftTimer = 0;

                let t = 1.0 - (this.driftTimer / this.finishDriftDuration);
                t = t * (2 - t); // QuadOut Easing

                // Trượt tới
                const currentSlide = this.finishSlideDistance * t;
                Vec3.scaleAndAdd(tempFinalPos, this.finalPos, this.finalForwardDir, currentSlide);

                // Raycast giữ đất
                Vec3.scaleAndAdd(rayOrigin, tempFinalPos, this.currentUpVector, 1.0); // Kéo điểm gốc lên trên đầu
                Vec3.multiplyScalar(rayDir, this.currentUpVector, -1).normalize();    // Bắn thẳng xuống
                geometry.Ray.set(tempRay, rayOrigin.x, rayOrigin.y, rayOrigin.z, rayDir.x, rayDir.y, rayDir.z);

                if (PhysicsSystem.instance.raycastClosest(tempRay, this.ROAT_LAYER_MASK, 2.0)) {
                    hitNormalTemp.set(PhysicsSystem.instance.raycastClosestResult.hitNormal);
                    Vec3.lerp(this.currentUpVector, this.currentUpVector, hitNormalTemp, deltaTime * 18.0).normalize();
                    tempFinalPos.y = PhysicsSystem.instance.raycastClosestResult.hitPoint.y;
                }

                this.node.setWorldPosition(tempFinalPos);

                // Xoay đầu xe Drift
                const currentYaw = math.lerp(0, this.finishDriftAngle, t);
                Quat.fromViewUp(tempTargetRot, this.smoothedDir, this.currentUpVector);
                Quat.fromEuler(tempEffectRot, 0, currentYaw, 0);
                Quat.multiply(tempTargetRot, tempTargetRot, tempEffectRot);

                this.node.getWorldRotation(tempCurrentRot);
                Quat.slerp(tempCurrentRot, tempCurrentRot, tempTargetRot, deltaTime * 15);
                this.node.setWorldRotation(tempCurrentRot);
            }
            return; // Dừng hàm update ở đây, Bot không bám Spline nữa
        }

        while (this.currentIndex < this.maxIndex && this.currentDist >= this.distances[this.currentIndex + 1]) {
            this.currentIndex++;
        }

        const currentSegmentDist = this.distances[this.currentIndex];
        const nextSegmentDist = this.distances[this.currentIndex + 1];
        const distInSegment = this.currentDist - currentSegmentDist;
        const segmentLength = nextSegmentDist - currentSegmentDist;
        const t = segmentLength > 0.001 ? distInSegment / segmentLength : 0;

        const ptA = this.points[this.currentIndex];
        const ptB = this.points[this.currentIndex + 1];
        Vec3.lerp(tempPos, ptA, ptB, t);

        Vec3.subtract(tempDir, ptB, tempPos);
        if (tempDir.lengthSqr() > 0.001) {
            tempDir.normalize();
        } else if (this.currentIndex > 0) {
            Vec3.subtract(tempDir, ptA, this.points[this.currentIndex - 1]).normalize();
        }

        if (this.isFirstFrame) {
            this.smoothedDir.set(tempDir);
            this.isFirstFrame = false;
        } else {
            Vec3.lerp(this.smoothedDir, this.smoothedDir, tempDir, deltaTime * 12.0).normalize();
        }

        Vec3.cross(tempRight, this.currentUpVector, this.smoothedDir).normalize();
        this.currentOffset = math.lerp(this.currentOffset, this.targetOffset, deltaTime * 3.0);

        // Xoá toàn bộ khối FAKE COLLISION & TIA LỬA tại đây – đã được CarCollisionHelper xử lý
        // cho mọi xe (bao gồm Bot) qua ActiveCars, tránh tính 2 lần gây giật lag


        Vec3.scaleAndAdd(tempFinalPos, tempPos, tempRight, this.currentOffset);

        // Raycast mỗi frame – bot cần mượt vì camera player nhìn thấy bot
        Vec3.scaleAndAdd(rayOrigin, tempFinalPos, this.currentUpVector, 1.0);
        Vec3.multiplyScalar(rayDir, this.currentUpVector, -1).normalize();
        geometry.Ray.set(tempRay, rayOrigin.x, rayOrigin.y, rayOrigin.z, rayDir.x, rayDir.y, rayDir.z);

        if (PhysicsSystem.instance.raycastClosest(tempRay, this.ROAT_LAYER_MASK, 5.0)) {
            hitNormalTemp.set(PhysicsSystem.instance.raycastClosestResult.hitNormal);
            if (Vec3.dot(hitNormalTemp, this.currentUpVector) > -0.1) {
                Vec3.lerp(this.currentUpVector, this.currentUpVector, hitNormalTemp, deltaTime * 18.0).normalize();
            }
            tempFinalPos.y = PhysicsSystem.instance.raycastClosestResult.hitPoint.y;
        }

        this.node.setWorldPosition(tempFinalPos);

        if (this.smoothedDir.lengthSqr() > 0.001) {
            Quat.fromViewUp(tempTargetRot, this.smoothedDir, this.currentUpVector);

            const laneChangeDelta = this.targetOffset - this.currentOffset;
            const yawAngle = laneChangeDelta * 5.0;

            Quat.fromEuler(tempEffectRot, 0, yawAngle, 0);
            Quat.multiply(tempTargetRot, tempTargetRot, tempEffectRot);

            this.node.getWorldRotation(tempCurrentRot);
            Quat.slerp(tempCurrentRot, tempCurrentRot, tempTargetRot, deltaTime * 15);
            this.node.setWorldRotation(tempCurrentRot);
        }
    }

    private loadPathData() {
        if (!this.pathDatas || this.pathDatas.length === 0) return;

        this.points = [];
        this.totalDistance = 0;

        const tempOffset = new Vec3();

        for (let j = 0; j < this.pathDatas.length; j++) {
            const jsonAsset = this.pathDatas[j];
            if (!jsonAsset || !jsonAsset.json) continue;

            const data: any[] = jsonAsset.json as any[];
            const tempPoints: Vec3[] = new Array(data.length);
            for (let i = 0; i < data.length; i++) {
                tempPoints[i] = new Vec3(data[i].x, data[i].y, data[i].z);
            }

            if (this.reverseSegments && this.reverseSegments.length > j && this.reverseSegments[j] === true) {
                tempPoints.reverse();
            }

            if (this.points.length > 0 && tempPoints.length > 0) {
                Vec3.subtract(tempOffset, this.points[this.points.length - 1], tempPoints[0]);
                if (tempOffset.lengthSqr() <= 100) {
                    for (let i = 0; i < tempPoints.length; i++) {
                        tempPoints[i].add(tempOffset);
                    }
                }
            }

            for (let i = 0; i < tempPoints.length; i++) {
                if (this.points.length > 0 && Vec3.squaredDistance(this.points[this.points.length - 1], tempPoints[i]) < 0.01) continue;
                this.points.push(tempPoints[i]);
            }
        }

        this.distances = new Array(this.points.length);
        this.distances[0] = 0;
        for (let i = 0; i < this.points.length - 1; i++) {
            this.totalDistance += Vec3.distance(this.points[i], this.points[i + 1]);
            this.distances[i + 1] = this.totalDistance;
        }

        this.maxIndex = this.distances.length - 2;
        this.isDataLoaded = true;
    }
}