import { _decorator, Component, Node, Label, UITransform, Size, math, screen, input, Input, EventTouch, tween, Widget, game, Prefab, instantiate, Vec3 } from 'cc';
import super_html_playable from './super_html/super_html_playable';
import { SplineFollower } from './SplineFollower';
import { ESound, AudioManager } from './AudioManager';

const tempSize = new Size();

const { ccclass, property } = _decorator;

@ccclass('GameManager')
export class GameManager extends Component {

    public static instance: GameManager;
    private _lastWidth: number = 0;
    private _lastHeight: number = 0;
    private _previousSpeed: number = 0;

    // --- BIẾN QUẢN LÝ TUTORIAL VÀ TRẠNG THÁI ---
    @property({ type: Node, tooltip: "Kéo node Tutorial (chứa bàn tay vuốt, text hướng dẫn) vào đây" })
    public tutorialNode: Node | null = null;

    public isGameStarted: boolean = false;

    // --- BIẾN QUẢN LÝ UI RACE PROGRESS ---
    @property({ type: SplineFollower, tooltip: "Kéo Node xe của PLAYER (có gắn SplineFollower) vào đây" })
    public playerCar: SplineFollower | null = null;

    @property({ type: UITransform, tooltip: "Kéo Node chứa thanh tiến trình (Fill) vào đây" })
    public raceProgressFill: UITransform | null = null;

    @property({ tooltip: "Chiều rộng tối đa (100%) của thanh tiến trình" })
    public maxProgressWidth: number = 788;

    // --- [MỚI] BIẾN QUẢN LÝ UI ĐỒNG HỒ TỐC ĐỘ VÀ THỨ HẠNG ---
    @property({ type: Label, tooltip: "Kéo Label hiển thị Tốc độ (VD: 120 km/h) vào đây" })
    public speedLabel: Label | null = null;

    @property({ type: Label, tooltip: "Kéo Label hiển thị Thứ hạng (VD: 1/4) vào đây" })
    public rankLabel: Label | null = null;

    @property({ type: Node, tooltip: "Kéo Node Pháo Hoa vào đây" })
    public phaoHoaNode: Node | null = null;

    @property({ type: UITransform, tooltip: "Kéo Node chứa thanh Fill tốc độ vào đây" })
    public imSpeedFill: UITransform | null = null;

    @property({ tooltip: "Chiều rộng tối đa (100%) của thanh tốc độ" })
    public maxSpeedWidth: number = 186;

    @property({ tooltip: "Mốc tốc độ được tính là 100% thanh (VD: 90)" })
    public referenceMaxSpeed: number = 90;

    @property(Node)
    public pickCarUI: Node = null;

    private hasShownFireworks: boolean = false;
    private isMusicPlayed: boolean = false;

    // Shader Pre-warm: kéo Spark Prefab vào đây để pre-compile GPU shader khi tutorial
    @property({ type: Prefab, tooltip: "Kéo Spark Prefab vào đây – dùng để pre-warm shader" })
    public sparkPrefabForWarm: Prefab | null = null;

    protected onEnable(): void {
        this.updateCanvasSize();
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    }

    protected onDisable(): void {
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    }

    protected onLoad(): void {
        window.gameReady && window.gameReady();
        super_html_playable.set_google_play_url("https://play.google.com/store/apps/details?id=com.carrace2.master3d.racing");
        super_html_playable.set_app_store_url("https://play.google.com/store/apps/details?id=com.carrace2.master3d.racing");

        GameManager.instance = this;
        // Giảm xuống 30fps cho môi trường playable ads AppLovin (WebView hạn chế)
        // 30fps giảm 50% CPU work, vẫn trông mượt với ad gameplay
        game.frameRate = 30;
    }

    start() {
        this.updateCanvasSize();
        this.isMusicPlayed = false;
        this.isGameStarted = false;
        if (this.tutorialNode) {
            this.tutorialNode.active = true;
        }

        if (this.raceProgressFill) {
            const currentHeight = this.raceProgressFill.contentSize.height;
            tempSize.set(0, currentHeight);
            this.raceProgressFill.setContentSize(tempSize);
        }

        // Đảm bảo Pháo Hoa bị tắt khi mới vào game
        if (this.phaoHoaNode) {
            this.phaoHoaNode.active = false;
        }

        if (this.imSpeedFill) {
            const currentHeight = this.imSpeedFill.contentSize.height;
            tempSize.set(0, currentHeight);
            this.imSpeedFill.setContentSize(tempSize);
        }
        // Đặt giá trị mặc định cho UI lúc chưa chạy
        if (this.speedLabel) this.speedLabel.string = "0";
        if (this.rankLabel) this.rankLabel.string = "4";

        // SHADER PRE-WARM (Gợi ý #2 từ Gemini)
        // Bật 1 spark ở vị trí ẩn để ép GPU compile shader ngay trong màn hình tutorial
        // Khi va chạm thực xảy ra, shader đã sẵn sàng → không bị giật
        if (this.sparkPrefabForWarm) {
            this.scheduleOnce(() => {
                const warmNode = instantiate(this.sparkPrefabForWarm!);
                // Đặt xa công tác m camera – vẫn active để GPU compile shader
                warmNode.setWorldPosition(new Vec3(0, -9999, 0));
                this.node.addChild(warmNode);
                // Xóa sau 1 giây, đã đủ để compile xong
                this.scheduleOnce(() => warmNode.destroy(), 1.0);
            }, 0.5); // Đợi 0.5s sau khi mọi thứ đã load xong
        }
    }

    private onTouchStart(event: EventTouch) {
        if (!this.isGameStarted) {
            this.startGame();
        }
    }

    private startGame() {
        this.isGameStarted = true;

        if (this.tutorialNode) {
            this.tutorialNode.active = false;
        }
    }

    protected update(dt: number): void {
        const currentSize = screen.windowSize;
        if (currentSize.width !== this._lastWidth || currentSize.height !== this._lastHeight) {
            this._lastWidth = currentSize.width;
            this._lastHeight = currentSize.height;
            this.updateCanvasSize();
        }

        if (this.isGameStarted && !this.isMusicPlayed) {
            this.isMusicPlayed = true; // Đánh dấu là đã phát để không bị lặp

            if (AudioManager.instance) {
                AudioManager.instance.playSound(ESound.BG, 0, 1, true);
            }
        }

        if (this.isGameStarted && this.playerCar) {
            const totalDist = this.playerCar.totalDistance;
            const currentDist = this.playerCar.currentDist;

            if (AudioManager.instance) {
                if (this.playerCar.isDead) {
                    AudioManager.instance.stopCarSound();
                } else if (currentDist < totalDist) {
                    if (this.playerCar.currentSpeed > 0) {
                        // Check if the car is decelerating
                        if (this.playerCar.currentSpeed < this._previousSpeed) {
                            AudioManager.instance.playEngineSound(ESound.Phanhxe);
                        } else {
                            AudioManager.instance.playEngineSound(ESound.Car);
                        }
                    } else {
                        AudioManager.instance.stopCarSound();
                    }
                }
            }

            this._previousSpeed = this.playerCar.currentSpeed;

            // 1. CẬP NHẬT THANH TIẾN TRÌNH
            if (this.raceProgressFill) {
                if (totalDist > 0) {
                    let progressRatio = currentDist / totalDist;
                    progressRatio = math.clamp(progressRatio, 0, 1);

                    const currentHeight = this.raceProgressFill.contentSize.height;
                    tempSize.set(this.maxProgressWidth * progressRatio, currentHeight);
                    this.raceProgressFill.setContentSize(tempSize);
                }
                if (this.imSpeedFill) {
                    let speedRatio = this.playerCar.currentSpeed / this.referenceMaxSpeed;

                    speedRatio = math.clamp(speedRatio, 0, 1);

                    const currentHeight = this.imSpeedFill.contentSize.height;
                    tempSize.set(this.maxSpeedWidth * speedRatio, currentHeight);
                    this.imSpeedFill.setContentSize(tempSize);
                }
                // --------------------------------------------------
            }

            // 2. CẬP NHẬT ĐỒNG HỒ TỐC ĐỘ (Chỉ hiện số và ép về 0 khi đích)
            if (this.speedLabel) {
                if (totalDist > 0 && currentDist >= totalDist) {
                    this.speedLabel.string = "0";
                    if (!this.hasShownFireworks) {
                        this.hasShownFireworks = true;
                        if (this.phaoHoaNode) {
                            this.phaoHoaNode.active = true;
                        }
                    }
                } else {
                    const speedInt = Math.floor(this.playerCar.currentSpeed * 3);
                    this.speedLabel.string = speedInt.toString();
                }
            }

            // 3. CẬP NHẬT THỨ HẠNG (Chỉ hiện số)
            if (this.rankLabel && (globalThis as any).ActiveCars) {
                const activeCars = (globalThis as any).ActiveCars;
                let currentRank = 1;

                for (let i = 0; i < activeCars.length; i++) {
                    const car = activeCars[i];
                    if (car !== this.playerCar && car.currentDist !== undefined) {
                        if (car.currentDist > this.playerCar.currentDist) {
                            currentRank++;
                        }
                    }
                }

                this.rankLabel.string = currentRank.toString();
            }
        }
    }

    // [TÙY CHỌN] Nếu bạn muốn hiển thị hạng kiểu 1st, 2nd, 3rd thay vì 1/4 thì có thể dùng hàm này:
    private getOrdinalSuffix(i: number): string {
        let j = i % 10, k = i % 100;
        if (j == 1 && k != 11) return i + "st";
        if (j == 2 && k != 12) return i + "nd";
        if (j == 3 && k != 13) return i + "rd";
        return i + "th";
    }

    public getCurrentPlayerRank(): number {
        if (!this.playerCar || !(globalThis as any).ActiveCars) return 1;

        const activeCars = (globalThis as any).ActiveCars;
        let currentRank = 1;

        for (let i = 0; i < activeCars.length; i++) {
            const car = activeCars[i];
            if (car !== this.playerCar && car.currentDist !== undefined) {
                if (car.currentDist > this.playerCar.currentDist) {
                    currentRank++;
                }
            }
        }
        return currentRank;
    }

    pickCar(){
        this.pickCarUI.active = true;
    }

    private updateCanvasSize(): void {
        let canvasSize = screen.windowSize;
        const isLandscape = canvasSize.width > canvasSize.height;
    }

    clickStore() {
        AudioManager.instance.playSound(ESound.Click, 0, 1, false);
        window.gameEnd && window.gameEnd();
        super_html_playable.download();
    }
}