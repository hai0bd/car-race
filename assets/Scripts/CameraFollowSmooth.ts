import { _decorator, Component, Node, Vec3, Quat, Camera, math } from "cc";

const { ccclass, property, menu } = _decorator;

const v3_targetPos = new Vec3();
const v3_lookAtPos = new Vec3();
const v3_carUp = new Vec3();
// const v3_shakeOffset = new Vec3();

@ccclass("CameraFollowSmooth")
@menu("Racing/CameraFollowSmooth")
export class CameraFollowSmooth extends Component {

    @property({ type: Node, tooltip: 'Kéo node CarRoot (xe) vào đây' })
    public lookTarget: Node = null!;

    @property({ type: Camera, tooltip: 'Kéo chính node Camera (chứa component Camera) vào đây' })
    public cameraComponent: Camera = null!;

    // --- CẤU HÌNH TRẠNG THÁI BÌNH THƯỜNG ---
    @property({ group: 'Normal Mode' })
    public normalOffset: Vec3 = new Vec3(0, 3.5, 7);

    @property({ group: 'Normal Mode' })
    public normalLookOffset: Vec3 = new Vec3(0, 2, 10);

    @property({ group: 'Normal Mode' })
    public normalFov: number = 45;

    // --- CẤU HÌNH TRẠNG THÁI VÀO ỐNG / NITRO ---
    @property({ group: 'Loop/Nitro Mode', tooltip: 'Hạ thấp y và z để sát vào xe khi vào ống' })
    public loopOffset: Vec3 = new Vec3(0, 1.5, 3.5);

    @property({ group: 'Loop/Nitro Mode' })
    public loopLookOffset: Vec3 = new Vec3(0, 2, 15);

    @property({ group: 'Loop/Nitro Mode', tooltip: 'Mở rộng góc nhìn tạo cảm giác tốc độ' })
    public loopFov: number = 65;

    // --- THÔNG SỐ NỘI SUY (SMOOTHING) ---
    @property({ tooltip: 'Tốc độ đuổi theo của Camera' })
    public followSpeed: number = 8.0;

    @property({ tooltip: 'Tốc độ mượt khi xe lộn vòng' })
    public rotationLerpSpeed: number = 5.0;

    // --- BIẾN TRẠNG THÁI NỘI BỘ ---
    public isInLoop: boolean = false; // Trạng thái hiện tại

    private _currentOffset: Vec3 = new Vec3();
    private _currentLookOffset: Vec3 = new Vec3();
    private _currentPos: Vec3 = new Vec3();
    private _smoothUpVector: Vec3 = new Vec3(0, 1, 0);

    // Biến cho Shake Camera
    private shakeTimer: number = 0;
    private shakeDuration: number = 0;
    private shakeIntensity: number = 0;

    private currentSpeedMulti: number = 1.0;
    private currentRotMulti: number = 1.0;

    start() {
        if (this.lookTarget) {
            this._currentPos.set(this.node.worldPosition);
            this._smoothUpVector.set(0, 1, 0);
        }
        this._currentOffset.set(this.normalOffset);
        this._currentLookOffset.set(this.normalLookOffset);
        if (this.cameraComponent) this.cameraComponent.fov = this.normalFov;
    }
    public setLoopMode(active: boolean) {
        this.isInLoop = active;
    }

    public triggerShake(duration: number = 0.2, intensity: number = 0.4) {
        this.shakeTimer = duration;
        this.shakeDuration = duration;
        this.shakeIntensity = intensity;
    }

    lateUpdate(deltaTime: number) {
        if (!this.lookTarget) return;

        const targetOffset = this.isInLoop ? this.loopOffset : this.normalOffset;
        const targetLookOffset = this.isInLoop ? this.loopLookOffset : this.normalLookOffset;
        const targetFov = this.isInLoop ? this.loopFov : this.normalFov;

        // 1. Dùng Lerp mượt, tĩnh tiến cho FOV và Offset (chuyển cảnh điện ảnh)
        // Hệ số 2.5 là tốc độ thu phóng/đổi góc (có thể tăng giảm tùy ý)
        const transitionSpeed = 1.5;
        const offsetLerp = 1.0 - Math.exp(-transitionSpeed * deltaTime);

        Vec3.lerp(this._currentOffset, this._currentOffset, targetOffset, offsetLerp);
        Vec3.lerp(this._currentLookOffset, this._currentLookOffset, targetLookOffset, offsetLerp);

        if (this.cameraComponent) {
            this.cameraComponent.fov = math.lerp(this.cameraComponent.fov, targetFov, offsetLerp);
        }

        Vec3.transformQuat(v3_targetPos, this._currentOffset, this.lookTarget.worldRotation);
        Vec3.add(v3_targetPos, this.lookTarget.worldPosition, v3_targetPos);

        this._currentPos.set(this.node.worldPosition);

        // 2. KHOÁ CHỨC NĂNG KÉO DÃN CAMERA KHI VÀO LOOP NHƯNG CHUYỂN ĐỔI MƯỢT TRÁNH GIẬT
        const targetSpeedMulti = this.isInLoop ? 15.0 : 1.0;

        // Nội suy mượt hệ số nhân tốc độ bắt theo
        this.currentSpeedMulti = math.lerp(this.currentSpeedMulti, targetSpeedMulti, deltaTime * 3.5);

        const posLerp = 1.0 - Math.exp(-this.followSpeed * this.currentSpeedMulti * deltaTime);
        Vec3.lerp(this._currentPos, this._currentPos, v3_targetPos, posLerp);

        // 2.5. XỬ LÝ SHAKE CAMERA (Rung lắc máy ảnh)
        if (this.shakeTimer > 0) {
            this.shakeTimer -= deltaTime;
            if (this.shakeTimer <= 0) {
                this.shakeTimer = 0;
                // v3_shakeOffset.set(0, 0, 0); // Không cần offset nếu lắc xong
            } else {
                // Giảm chấn (tắt dần độ rung theo thời gian)
                const currentIntensity = this.shakeIntensity * (this.shakeTimer / this.shakeDuration);

                // Tạo dao động ngẫu nhiên trên các trục X, Y, Z
                const offsetX = (Math.random() - 0.5) * 2.0 * currentIntensity;
                const offsetY = (Math.random() - 0.5) * 2.0 * currentIntensity;
                const offsetZ = (Math.random() - 0.5) * 2.0 * currentIntensity;

                // Cập nhật vị trí Camera bằng cách cộng thêm offset lắc
                this._currentPos.x += offsetX;
                this._currentPos.y += offsetY;
                this._currentPos.z += offsetZ;
            }
        }

        this.node.setWorldPosition(this._currentPos);

        Vec3.transformQuat(v3_lookAtPos, this._currentLookOffset, this.lookTarget.worldRotation);
        Vec3.add(v3_lookAtPos, this.lookTarget.worldPosition, v3_lookAtPos);

        Vec3.transformQuat(v3_carUp, Vec3.UNIT_Y, this.lookTarget.worldRotation);

        // 3. Xoay camera nhanh hơn khi lộn vòng để không bị lật hình
        const targetRotMulti = this.isInLoop ? 5.0 : 1.0;
        this.currentRotMulti = math.lerp(this.currentRotMulti, targetRotMulti, deltaTime * 3.5);
        const currentRotSpeed = this.rotationLerpSpeed * this.currentRotMulti;
        const upLerp = 1.0 - Math.exp(-currentRotSpeed * deltaTime);

        Vec3.lerp(this._smoothUpVector, this._smoothUpVector, v3_carUp, upLerp);
        this._smoothUpVector.normalize();
        this.node.lookAt(v3_lookAtPos, this._smoothUpVector);
    }
}