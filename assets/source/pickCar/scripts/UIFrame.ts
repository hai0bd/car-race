import { _decorator, Color, Component, Node, Sprite } from 'cc';
import { ButtonPickUI } from './ButtonPickUI';
const { ccclass, property } = _decorator;

@ccclass('UIFrame')
export class UIFrame extends Component {
    @property(Sprite)
    frameSprite: Sprite = null;

    @property(Node)
    tick: Node = null;

    @property(Node)
    itemCan: Node = null;

    @property(Sprite)
    canColor: Sprite = null;

    @property(Node)
    itemLight: Node = null;

    @property(Sprite)
    lightBlur: Sprite = null;

    @property(Sprite)
    lightColor: Sprite = null;

    @property(Node)
    itemNone: Node = null;

    init(btn: ButtonPickUI, color: string = null) {
        this.node.active = true;
        if (btn.type == TypeFrame.Can) {
            this.setCan(color);
        }
        else if (btn.type == TypeFrame.Light) {
            this.setLight(color);
        }

    }

    setCan(color: string) {
        this.itemCan.active = true;
        this.itemLight.active = false;
        this.itemNone.active = false;
        if (!color) {
            this.itemNone.active = true;
            color = '#E7E7E7';
        }
        this.canColor.color = new Color().fromHEX(color);

    }

    setLight(color: string) {
        this.itemCan.active = false;
        this.itemLight.active = true;
        this.itemNone.active = false;
        if (!color) {
            this.itemNone.active = true;
            this.lightBlur.node.active = false;
            color = '#858585';
        }
        else {
            this.lightBlur.node.active = true;
            this.lightBlur.color = new Color().fromHEX(color);
        }
        this.lightColor.color = new Color().fromHEX(color);
    }

    onSelect() {
        this.frameSprite.color = new Color().fromHEX('#008FFF');
        this.tick.active = true;
    }

    onDeselect() {
        this.frameSprite.color = new Color().fromHEX('#0262AC');
        this.tick.active = false;
    }

    deinit() {
        this.node.active = false;
        this.onDeselect();
        this.node.off(Node.EventType.TOUCH_START);
    }
}

export enum TypeFrame {
    Can,
    Light
}