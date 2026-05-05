import { _decorator, Component, Node } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('ClockTrap')
export class ClockTrap extends Component {

    // Tạo một ô trống trong Editor để bạn kéo thả Node TrapClock vào
    @property(Node)
    trapClock: Node = null;

    // Tốc độ lắc (bạn có thể chỉnh sửa trực tiếp trong Editor)
    @property
    speed: number = 2;

    // Góc dao động tối đa (45 độ)
    @property
    maxAngle: number = 45;

    // Biến nội bộ để tích lũy thời gian
    private _time: number = 0;

    start() {
        // Kiểm tra cảnh báo nếu bạn quên gán Node trong Editor
        if (!this.trapClock) {
            console.warn("Bạn chưa gán Node TrapClock vào component ClockTrap!");
        }
    }

    update(deltaTime: number) {
        // Nếu chưa gán Node thì bỏ qua để tránh lỗi game
        if (!this.trapClock) return;

        // 1. Cộng dồn thời gian chạy của game
        this._time += deltaTime;

        // 2. Tính toán góc quay hiện tại bằng hàm Sine
        // Math.sin() luôn trả về giá trị từ -1 đến 1. 
        // Nhân với maxAngle (45) sẽ ra góc từ -45 đến 45.
        let angleZ = this.maxAngle * Math.sin(this._time * this.speed);

        // 3. Áp dụng góc xoay vào trục Z của Node TrapClock
        // Cocos Creator 3.x sử dụng hàm setRotationFromEuler để xoay theo độ (Euler angles)
        this.trapClock.setRotationFromEuler(0, 0, angleZ);
    }
}