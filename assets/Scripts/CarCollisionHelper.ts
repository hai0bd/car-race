import { Vec3, Node, Prefab, instantiate } from 'cc';
import { ESound, AudioManager } from './AudioManager';

// Interface chung cho cả SplineFollower (player) và AIBotController (bot)
// Cả 2 class đều có các fields này nên có thể push offset mà không cần biết loại xe
interface ICar {
    node: Node;
    currentDist: number;
    currentOffset: number;
    targetOffset: number;
    currentSpeed: number;
}


const tempImpactPos = new Vec3();

// ============================================================
// OBJECT POOL – Tái sử dụng spark node thay vì instantiate mỗi lần
// Loại bỏ spike lag khi va chạm xe
// ============================================================
class SparkPool {
    private pool: Node[] = [];
    private prefab: Prefab | null = null;

    public init(prefab: Prefab) {
        this.prefab = prefab;
    }

    public get(parent: Node): Node | null {
        // Tìm node đã tắt trong pool → tái sử dụng
        for (let i = 0; i < this.pool.length; i++) {
            if (!this.pool[i].active && this.pool[i].isValid) {
                const node = this.pool[i];
                if (node.parent !== parent) parent.addChild(node);
                node.active = true;
                return node;
            }
        }
        // Pool hết → tạo mới (chỉ xảy ra một số lần đầu)
        if (!this.prefab) return null;
        const node = instantiate(this.prefab);
        parent.addChild(node);
        this.pool.push(node);
        return node;
    }

    public release(node: Node) {
        if (node && node.isValid) node.active = false;
    }
}

export class CarCollisionHelper {
    // Cooldown dùng object thay vì Map để tránh Map iteration overhead
    private sparkCooldowns: { [uuid: string]: number } = {};

    // Timer tắt spark – thay thế hoàn toàn setTimeout
    private sparkTimers: { node: Node, timer: number }[] = [];

    // Object Pool chia sẻ toàn cục
    private readonly sparkPool: SparkPool = new SparkPool();
    private poolInitialized: boolean = false;

    // Khai báo kích thước xe
    private readonly CAR_LENGTH = 4.5;
    private readonly CAR_WIDTH = 2.0;

    public update(deltaTime: number, car: ICar, sparkPrefab: Prefab | null) {
        // Khởi tạo pool lần đầu tiên (lazy init)
        if (!this.poolInitialized && sparkPrefab) {
            this.sparkPool.init(sparkPrefab);
            this.poolInitialized = true;
        }

        // 1. Cập nhật timer tắt spark (thay thế setTimeout)
        for (let i = this.sparkTimers.length - 1; i >= 0; i--) {
            this.sparkTimers[i].timer -= deltaTime;
            if (this.sparkTimers[i].timer <= 0) {
                this.sparkPool.release(this.sparkTimers[i].node);
                this.sparkTimers.splice(i, 1);
            }
        }

        // 2. Cập nhật cooldown tia lửa (dùng plain object thay Map)
        const cooldownKeys = Object.keys(this.sparkCooldowns);
        for (let k = 0; k < cooldownKeys.length; k++) {
            if (this.sparkCooldowns[cooldownKeys[k]] > 0) {
                this.sparkCooldowns[cooldownKeys[k]] -= deltaTime;
            }
        }

        // Lấy danh sách toàn bộ các xe đang chạy
        const activeCars = (globalThis as any).ActiveCars;
        if (!activeCars) return;

        // 3. So sánh khoảng cách với các xe khác
        for (let i = 0; i < activeCars.length; i++) {
            const otherCar = activeCars[i] as ICar;

            // Bỏ qua chính mình hoặc xe đã bị hủy
            if (otherCar === car || !otherCar.node || otherCar.currentDist === undefined) continue;

            // Tính khoảng cách Trục Z (Dist) và Trục X (Offset)
            const distDiff = car.currentDist - otherCar.currentDist;
            let offsetDiff = car.currentOffset - otherCar.currentOffset;

            // NẾU HAI XE QUÁ GẦN NHAU (Nằm trong vùng Va chạm)
            if (Math.abs(distDiff) < this.CAR_LENGTH && Math.abs(offsetDiff) < this.CAR_WIDTH) {

                // A. Sinh hiệu ứng tia lửa từ Object Pool
                const otherUuid = otherCar.node.uuid;
                if ((this.sparkCooldowns[otherUuid] || 0) <= 0) {
                    const sparkNode = this.sparkPool.get(car.node.parent!);
                    if (sparkNode) {
                        // Phát tiếng mài xe
                        if (AudioManager.instance) {
                            AudioManager.instance.playSound(ESound.Ground, 0, 1, false);
                        }

                        // Đặt vị trí tia lửa ở giữa 2 xe
                        Vec3.lerp(tempImpactPos, car.node.worldPosition, otherCar.node.worldPosition, 0.5);
                        tempImpactPos.y += 0.5;
                        sparkNode.setWorldPosition(tempImpactPos);

                        // Lên lịch tắt spark sau 0.5s
                        this.sparkTimers.push({ node: sparkNode, timer: 0.5 });
                    }

                    // Reset cooldown
                    this.sparkCooldowns[otherUuid] = 0.2;
                }

                // B. Chống lỗi dính xe (nếu 2 xe có offset y hệt nhau)
                if (Math.abs(offsetDiff) < 0.05) {
                    offsetDiff = car.node.uuid > otherCar.node.uuid ? 0.1 : -0.1;
                }

                // C. Tính lực đẩy văng 2 xe ra hai bên làn
                const pushForce = 15.0 * deltaTime;
                if (offsetDiff > 0) {
                    // Player ở bên phải bot → đẩy player sang phải, bot sang trái
                    car.currentOffset += pushForce;
                    car.targetOffset += pushForce;
                    otherCar.currentOffset -= pushForce;
                    otherCar.targetOffset -= pushForce;
                } else {
                    // Player ở bên trái bot → đẩy player sang trái, bot sang phải
                    car.currentOffset -= pushForce;
                    car.targetOffset -= pushForce;
                    otherCar.currentOffset += pushForce;
                    otherCar.targetOffset += pushForce;
                }

                // D. Giảm tốc độ nếu húc vào đuôi xe phía trước
                if (distDiff < 0 && distDiff > -this.CAR_LENGTH) {
                    car.currentSpeed = Math.max(car.currentSpeed - 60 * deltaTime, 0);
                }
                // Nếu bot húc vào đuôi player (bot đang chạy sau, player trước)
                if (distDiff > 0 && distDiff < this.CAR_LENGTH) {
                    otherCar.currentSpeed = Math.max(otherCar.currentSpeed - 60 * deltaTime, 0);
                }
            }
        }
    }
}