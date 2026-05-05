import { _decorator, Component, Material } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('CarMaterials')
export class CarMaterials {
    @property(Material)
    public carMat: Material = null!;

    @property(Material)
    public wingMat: Material = null!;

    @property(Material)
    public lineMat: Material = null!;
    
    @property(Material)
    public carAccessories: Material = null!;

    @property(Material)
    frontLightMat: Material = null;

    @property(Material)
    backLightMat: Material = null;

    @property(Material)
    ledMat: Material = null;
}