import { _decorator, Component, Node, tween, UIOpacity, Vec3 } from 'cc';
import { ButtonPickUI } from './ButtonPickUI';
import { PlayerData } from './playerData';
import { CarUI } from './CarUI';
import { UIFrame } from './UIFrame';
import { OptionConfig } from './optionsPickConfig';
const { ccclass, property } = _decorator;

@ccclass('LayoutFrame')
export class LayoutFrame extends Component {
    @property(UIFrame)
    uiFrame: UIFrame[] = [];

    @property(UIOpacity)
    uiOpacity: UIOpacity = null;

    @property(CarUI)
    carUI: CarUI = null;

    currentSelectFrame: UIFrame = null;

    @property({ displayName: 'Auto update UI Frames' })
    get triggerButton() { return false; }
    set triggerButton(value) {
        if (value) {
            this.myFunction();
        }
    }

    myFunction() {
        this.uiFrame = this.node.getComponentsInChildren(UIFrame);
    }

    onActive(btn: ButtonPickUI, index: number) {
        const colors = OptionConfig[index].data;

        for (let i = 0; i < colors.length; i++) {
            this.uiFrame[i].init(btn, colors[i].color);
            if (PlayerData.color[index].color == i) {
                this.uiFrame[i].onSelect();
                this.currentSelectFrame = this.uiFrame[i];
            }

            this.uiFrame[i].node.on(Node.EventType.TOUCH_START, () => {
                if (this.currentSelectFrame != this.uiFrame[i]) {
                    this.uiFrame[i].onSelect();
                    PlayerData.color[index].color = i;

                    this.carUI.onHit(btn.angleDefault, true);

                    if (this.currentSelectFrame) this.currentSelectFrame.onDeselect();
                    this.currentSelectFrame = this.uiFrame[i];
                }
            }, this);
        }

        this.node.setPosition(0, -660, 0);
        tween(this.node)
            .to(0.35, { position: new Vec3(0, -402, 0) }, { easing: 'backOut' })
            .start();
        tween(this.uiOpacity)
            .to(0.1, { opacity: 255 })
            .start();
    }

    onDeactive() {
        tween(this.node)
            .to(0.25, { position: new Vec3(0, -660, 0) })
            .start();
        tween(this.uiOpacity)
            .to(0.05, { opacity: 100 })
            .to(0.25, { opacity: 0 })
            .call(() => {
                this.uiFrame.forEach(frame => frame.deinit());
                this.currentSelectFrame = null;
            })
            .start();
    }
}
