import { _decorator, Component, Node, v3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('Hieuung')
export class Hieuung extends Component {

    @property({
        tooltip: 'Tỷ lệ nhỏ nhất mà nút sẽ co lại'
    })
    minScale: number = 0.95;

    @property({
        tooltip: 'Tỷ lệ lớn nhất mà nút sẽ phồng ra'
    })
    maxScale: number = 1.05;

    @property({
        tooltip: 'Tốc độ của hiệu ứng nhịp thở'
    })
    speed: number = 1.5;

    @property({
        tooltip: 'Tốc độ phóng to từ 0 lên 1 lúc ban đầu'
    })
    initialSpeed: number = 2.5;

    private _timer: number = 0;
    // --- Biến MỚI để kiểm tra trạng thái ---
    private _isReadyForPulse: boolean = false;

    start() {
        // Bắt đầu với kích thước bằng 0
        this.node.setScale(v3(0, 0, 0));
    }

    update(deltaTime: number) {
        if (!this._isReadyForPulse) {
            let currentScale = this.node.scale.x;
            currentScale += deltaTime * this.initialSpeed;

            if (currentScale >= 1) {
                currentScale = 1; // Chốt lại kích thước là 1
                this._isReadyForPulse = true; // Đánh dấu là đã sẵn sàng cho trạng thái 2
                this._timer = 0; // Reset timer để hiệu ứng nhịp thở bắt đầu mượt mà
            }
            
            this.node.setScale(v3(currentScale, currentScale, currentScale));

        } else {
            this._timer += deltaTime * this.speed;
            const sinValue = Math.sin(this._timer);
            const range = this.maxScale - this.minScale;
            const currentScale = this.minScale + (sinValue + 1) / 2 * range; 
            
            this.node.setScale(v3(currentScale, currentScale, currentScale));
        }
    }
}