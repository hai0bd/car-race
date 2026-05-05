import { _decorator, Color, Component, Label, Node, sp, Sprite, tween } from 'cc';
import { PlayerData } from './playerData';
const { ccclass, property } = _decorator;

@ccclass('ParameterUI')
export class ParameterUI extends Component {
    @property(Sprite)
    handlingProgress: Sprite = null;

    @property(Sprite)
    speedProgress: Sprite = null;

    @property(Sprite)
    accelerationProgress: Sprite = null;

    @property(Label)
    handlingLabel: Label = null;

    @property(Label)
    speedLabel: Label = null;

    @property(Label)
    accelerationLabel: Label = null;

    start() {
        const handlingValue = PlayerData.parameter[0].value;
        const speedValue = PlayerData.parameter[1].value;
        const accelerationValue = PlayerData.parameter[2].value;

        this.updateParameter(handlingValue, speedValue, accelerationValue);
    }

    updateParameter(handlingValue: number, speedValue: number, accelerationValue: number) {
        this.updateSprite(this.handlingProgress, handlingValue, 1000);
        this.updateSprite(this.speedProgress, speedValue, 255);
        this.updateSprite(this.accelerationProgress, accelerationValue, 60);
        
        this.handlingLabel.string = handlingValue.toString();
        this.speedLabel.string = speedValue.toString();
        this.accelerationLabel.string = accelerationValue.toString();
    }

    updateSprite(sprite: Sprite, value: number, maxValue: number) {
        tween(sprite)
            .to(0.5, { fillRange: value / maxValue }, {
                onUpdate: (target) => {
                    this.updateColor(target)
                }
            })
            .start();
    }

    updateColor(target: Sprite) {
        const red = new Color(255, 0, 0, 255);
        const green = new Color(0, 255, 0, 255);
        let color = new Color();

        Color.lerp(color, red, green, target.fillRange);

        target.color = color;
    }
}


