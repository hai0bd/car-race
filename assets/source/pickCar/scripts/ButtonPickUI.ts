import { _decorator, CCInteger, Color, Component, Enum, Node, Size, Sprite, SpriteFrame, tween, UITransform, Vec3 } from 'cc';
import { TypeFrame } from './UIFrame';
const { ccclass, property/* , executeInEditMode */ } = _decorator;

export enum CamType {
    FRONT = 0,
    TOP = 1,
    BOTTOM = 2
}

@ccclass('ButtonPickUI')
// @executeInEditMode
export class ButtonPickUI extends Component {
    @property(CCInteger)
    angleDefault: number = 45;

    @property({ type: Enum(TypeFrame) })
    type: TypeFrame = TypeFrame.Can;

    @property(UITransform)
    transform: UITransform = null;

    @property(Sprite)
    tabSprite: Sprite = null;

    @property(Node)
    icon: Node = null;

    @property({ type: Enum(CamType) })
    camType: CamType = CamType.FRONT;

    private normalTf: Size = null;
    private iconPos: Vec3 = null;

    /* onFocusInEditor(): void {
        this.transform = this.getComponent(UITransform);
    } */

    onSelect() {
        this.normalTf = this.transform.contentSize.clone();
        this.iconPos = this.icon.position.clone();

        const newHeight = this.normalTf.height * 1.2;

        tween(this.transform)
            .to(0.1, { contentSize: new Size(this.normalTf.width, newHeight) })
            .start();

        tween(this.icon)
            .to(0.1, { position: new Vec3(this.iconPos.x, this.iconPos.y * 1.2, this.iconPos.z) })
            .start();

        // this.transform.contentSize = new Size(this.normalTf.width, this.normalTf.height * 1.2);
        this.tabSprite.color = new Color().fromHEX('#008FFF');
    }

    onDeselect() {
        this.transform.contentSize = this.normalTf;
        this.icon.position = this.iconPos;
        this.tabSprite.color = new Color().fromHEX('#021055');
    }
}
