import { _decorator, CCInteger, Color, Component, Node } from 'cc';
import { ButtonPickUI } from './ButtonPickUI';
import { LayoutFrame } from './LayoutFrame';
import { CarUI } from './CarUI';
import { GameManager } from 'db://assets/Scripts/GameManager';
const { ccclass, property } = _decorator;

@ccclass('ButtonCarUI')
export class ButtonCarUI extends Component {
    @property(ButtonPickUI)
    buttons: ButtonPickUI[] = [];

    @property(Node)
    buttonCTA: Node = null;

    @property(CarUI)
    carUI: CarUI = null;

    @property(LayoutFrame)
    layoutFrame: LayoutFrame[] = [];

    private currentPick: ButtonPickUI = null;
    private isTweening: boolean = false;
    private isLayoutOn: boolean = false;

    start() {
        this.clickButton(this.buttons[0], 0);
        this.buttons.forEach((btn, index) => {
            btn.node.on(Node.EventType.TOUCH_START, () => { this.clickButton(btn, index) }, this);
        });

        this.buttonCTA.on(Node.EventType.TOUCH_START, () => {GameManager.instance.clickStore()})
    }

    clickButton(btn: ButtonPickUI, index: number) {
        if (this.currentPick == btn) return;
        if (this.isTweening) return;
        this.isTweening = true;
        this.scheduleOnce(() => { this.isTweening = false }, 0.4);

        if (this.currentPick) this.currentPick.onDeselect();
        btn.onSelect();

        if(!this.isLayoutOn){
            this.layoutFrame[0].onActive(btn, index);
            this.layoutFrame[1].onDeactive();
            this.isLayoutOn = true;
        }
        else{
            this.layoutFrame[0].onDeactive();
            this.layoutFrame[1].onActive(btn, index);
            this.isLayoutOn = false;
        }

        this.carUI.onHit(btn.angleDefault);
        this.carUI.setCam(btn.camType);
        this.currentPick = btn;

    }
}