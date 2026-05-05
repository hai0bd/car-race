import { _decorator, Component, Node, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

const tempEuler = new Vec3();

@ccclass('CarController')
export class CarController extends Component {

    // Tạo một mảng chứa các Node bánh xe để có thể kéo thả từ Editor
    @property({ type: [Node] })
    wheels: Node[] = [];

    // Tốc độ xoay của bánh xe (độ/giây). Xe đua nên để số lớn.
    @property
    rotationSpeed: number = 1500;

    start() {
        // Khởi tạo nếu cần thiết
    }

    update(deltaTime: number) {
        // Kiểm tra xem mảng bánh xe có dữ liệu không
        if (this.wheels.length === 0) return;

        // Tính toán lượng góc xoay thêm trong khung hình này
        // Nhân với deltaTime để đảm bảo tốc độ xoay mượt mà, không bị phụ thuộc vào FPS (khung hình/giây)
        let deltaRotation = this.rotationSpeed * deltaTime;

        // Lặp qua từng bánh xe trong mảng để cập nhật góc xoay
        for (let i = 0; i < this.wheels.length; i++) {
            let wheelNode = this.wheels[i];

            if (wheelNode) {
                // Lấy góc xoay hiện tại của bánh xe (Vec3)
                let currentEuler = wheelNode.eulerAngles;

                // Tính toán góc xoay mới
                tempEuler.set(currentEuler.x - deltaRotation, currentEuler.y, currentEuler.z);

                // Gán lại góc xoay mới cho bánh xe
                wheelNode.eulerAngles = tempEuler;
            }
        }
    }
}