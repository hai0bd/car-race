import { _decorator, Color, Component, MeshRenderer, Node } from 'cc';
import { CarMaterials } from '../source/pickCar/scripts/CarMaterial';
const { ccclass, property } = _decorator;

@ccclass('SetupCar')
export class SetupCar extends Component {
    @property(MeshRenderer)
    carRenderer: MeshRenderer = null;

    @property(Color)
    carColor: Color = new Color();

    @property(Color)
    wingColor: Color = new Color();

    @property(Color)
    lineColor: Color = new Color();

    start() {

        const wingMat = this.carRenderer.getMaterialInstance(0);
        const lineMat = this.carRenderer.getMaterialInstance(3);
        const carMat = this.carRenderer.getMaterialInstance(4);

        carMat.setProperty('mainColor', this.carColor);
        wingMat.setProperty('mainColor', this.wingColor);
        lineMat.setProperty('mainColor', this.lineColor);

    }
}


