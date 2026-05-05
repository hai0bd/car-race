import { _decorator, Camera, Color, Component, easing, Material, Node, Quat, tween, Vec3 } from 'cc';
import { CarMaterials } from './CarMaterial';
import { OptionConfig } from './optionsPickConfig';
import { PlayerData } from './playerData';
import { ParameterUI } from './ParameterUI';
import { CamType } from './ButtonPickUI';
const { ccclass, property } = _decorator;

@ccclass('CarUI')
export class CarUI extends Component {

    @property(CarMaterials)
    mat: CarMaterials = null!;

    @property(ParameterUI)
    private parameterUI: ParameterUI = null;

    @property(Node)
    renderCam: Node = null;

    @property(Node)
    posCam: Node[] = [];

    private startRot: Vec3 = new Vec3();
    private startPos: Vec3 = new Vec3();
    private isReset: boolean = false;
    private currentCamType: CamType = CamType.FRONT;

    onEnable() {
        this.startRot = this.node.eulerAngles.clone();
        this.startPos = this.node.getPosition().clone();
    }

    update(deltaTime: number) {
        if (this.isReset) return;

        let angleY = this.node.eulerAngles.y;
        angleY -= 30 * deltaTime; // Tốc độ xoay (100 độ/giây)
        if (angleY <= this.startRot.y - 180) {
            angleY += 360;
        }

        this.node.setRotationFromEuler(0, angleY, 0);
    }

    updateSkin() {
        const carData = OptionConfig[0].data[PlayerData.color[0].color];
        const wingData = OptionConfig[1].data[PlayerData.color[1].color];
        const ledData = OptionConfig[2].data[PlayerData.color[2].color];
        const lineData = OptionConfig[3].data[PlayerData.color[3].color];
        const backLightData = OptionConfig[4].data[PlayerData.color[4].color];
        const frontLightData = OptionConfig[5].data[PlayerData.color[5].color];

        const carColor = carData.color;
        const wingColor = wingData.color;
        const ledColor = ledData.color;
        const lineColor = lineData.color;
        const backLightColor = backLightData.color;
        const frontLightColor = frontLightData.color;


        let handlingValue = carData.parameter[0].value + wingData.parameter[0].value + ledData.parameter[0].value + lineData.parameter[0].value + backLightData.parameter[0].value + frontLightData.parameter[0].value;

        let speedValue = carData.parameter[1].value + wingData.parameter[1].value + ledData.parameter[1].value + lineData.parameter[1].value + backLightData.parameter[1].value + frontLightData.parameter[1].value;

        let accelerationValue = carData.parameter[2].value + wingData.parameter[2].value + ledData.parameter[2].value + lineData.parameter[2].value + backLightData.parameter[2].value + frontLightData.parameter[2].value;


        this.mat.carMat.setProperty('mainColor', new Color().fromHEX(carColor));
        this.mat.wingMat.setProperty('mainColor', new Color().fromHEX(wingColor != null ? wingColor : "#00000000"));
        this.mat.ledMat.setProperty('mainColor', new Color().fromHEX(ledColor != null ? ledColor : "#00000000"));
        this.mat.lineMat.setProperty('mainColor', new Color().fromHEX(lineColor != null ? lineColor : "#00000000"));
        this.mat.backLightMat.setProperty('mainColor', new Color().fromHEX(backLightColor != null ? backLightColor : "#00000000"));
        this.mat.frontLightMat.setProperty('mainColor', new Color().fromHEX(frontLightColor != null ? frontLightColor : "#00000000"));

        this.parameterUI.updateParameter(PlayerData.parameter[0].value + handlingValue, PlayerData.parameter[1].value + speedValue, PlayerData.parameter[2].value + accelerationValue);

    }

    onHit(angle: number, frame: boolean = false) {
        this.isReset = true; // Ngăn chặn update tiếp tục xoay
        this.startRot.y = angle;

        this.updateSkin();

        // 1. Dừng toàn bộ hành động xoay hiện tại
        tween(this.node).stop();
        tween(this.node)
            .to(0.3, { eulerAngles: this.startRot })
            .call(() => { this.isReset = false; })
            .start();

        if (!frame) return;
        tween(this.node)
            .parallel(
                tween(this.node)
                    .to(0.05, { position: new Vec3(this.startPos.x, this.startPos.y + 0.05, this.startPos.z) }, { easing: 'quartIn' }) // Di chuyển xuống dưới
                    .to(1, { position: this.startPos }, {
                        easing: (k: number): number => {
                            if (k === 0) return 0;
                            if (k === 1) return 1;

                            // Công thức sóng tắt dần (Elastic Out) nhưng được chỉnh sửa
                            // giúp lốp xe nảy cực nhẹ và dừng nhanh (giống xe thật)
                            const p = 0.3; // Chu kỳ nhún
                            const s = p / 4;
                            return Math.pow(2, -5 * k) * Math.sin((k - s) * (2 * Math.PI) / p) + 1;
                        }
                    }),
            )
            .start();
    }

    setCam(type: CamType) {
        if (this.currentCamType == type) return;

        this.currentCamType = type;

        const pos = this.posCam[type].getPosition();
        const rot = this.posCam[type].getRotation();

        tween(this.renderCam)
            .to(0.3, { position: pos, rotation: rot })
            .start();
    }
}


