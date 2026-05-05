import { JsonAsset, Vec3 } from 'cc';

// Interface Gom nhóm các thông số cấu hình map để truyền vào cho gọn
export interface PathConfig {
    pathDatas: JsonAsset[];
    reversePath: boolean;
    autoStitchThreshold: number;
    segmentMaxOffsets: number[];
    maxOffset: number;
    reverseSegments: boolean[];
    ignoreBoostIndices: number[];
    continuousBoostIndices: number[];
    autoDriveIndices: number[];
}

const tempOffset = new Vec3();

export class PathProcessor {
    public points: Vec3[] = [];
    public distances: number[] = [];
    public pointMaxOffsets: number[] = [];
    public segmentEndDistances: number[] = [];
    
    public boostAllowedArr: boolean[] = [];
    public continuousBoostArr: boolean[] = [];
    public autoDriveArr: boolean[] = [];
    
    public totalDistance: number = 0;
    public maxIndex: number = 0;

    public process(config: PathConfig): boolean {
        if (!config.pathDatas || config.pathDatas.length === 0) return false;

        this.points = [];
        this.pointMaxOffsets = [];
        this.totalDistance = 0;

        const dataList = [...config.pathDatas];
        if (config.reversePath) dataList.reverse();

        const stitchThresholdSqr = config.autoStitchThreshold * config.autoStitchThreshold;
        const segmentEndIndices: number[] = [];

        for (let j = 0; j < dataList.length; j++) {
            const jsonAsset = dataList[j];
            if (!jsonAsset || !jsonAsset.json) continue;

            const currentSegMaxOffset = (config.segmentMaxOffsets.length > j) ? config.segmentMaxOffsets[j] : config.maxOffset;
            const data: any[] = jsonAsset.json as any[];
            const dataLen = data.length;

            const tempPoints: Vec3[] = new Array(dataLen);
            for (let i = 0; i < dataLen; i++) {
                tempPoints[i] = new Vec3(data[i].x, data[i].y, data[i].z);
            }

            if (config.reverseSegments.length > j && config.reverseSegments[j] === true) tempPoints.reverse();
            if (config.reversePath) tempPoints.reverse();

            // Auto Stitching (Nối map)
            if (this.points.length > 0 && tempPoints.length > 0) {
                const lastPointOfPreviousMap = this.points[this.points.length - 1];
                const firstPointOfCurrentMap = tempPoints[0];
                Vec3.subtract(tempOffset, lastPointOfPreviousMap, firstPointOfCurrentMap);

                if (tempOffset.lengthSqr() <= stitchThresholdSqr) {
                    for (let i = 0; i < dataLen; i++) tempPoints[i].add(tempOffset);
                }
            }

            for (let i = 0; i < dataLen; i++) {
                const p = tempPoints[i];
                if (this.points.length > 0) {
                    const lastPoint = this.points[this.points.length - 1];
                    if (Vec3.squaredDistance(lastPoint, p) < 0.01) continue;
                }
                this.points.push(p);
                this.pointMaxOffsets.push(currentSegMaxOffset);
            }
            segmentEndIndices.push(this.points.length - 1);
        }

        // Tính toán khoảng cách
        const pointsLen = this.points.length;
        this.distances = new Array(pointsLen);
        this.distances[0] = 0;

        for (let i = 0; i < pointsLen - 1; i++) {
            const dist = Vec3.distance(this.points[i], this.points[i + 1]);
            this.totalDistance += dist;
            this.distances[i + 1] = this.totalDistance;
        }

        this.segmentEndDistances = [];
        for (let i = 0; i < segmentEndIndices.length; i++) {
            this.segmentEndDistances.push(this.distances[segmentEndIndices[i]]);
        }

        // Ánh xạ mảng thuộc tính của từng Segment
        this.boostAllowedArr = new Array(this.segmentEndDistances.length).fill(true);
        config.ignoreBoostIndices.forEach(idx => {
            if (idx >= 0 && idx < this.boostAllowedArr.length) this.boostAllowedArr[idx] = false;
        });

        this.continuousBoostArr = new Array(this.segmentEndDistances.length).fill(false);
        config.continuousBoostIndices.forEach(idx => {
            if (idx >= 0 && idx < this.continuousBoostArr.length) this.continuousBoostArr[idx] = true;
        });

        this.autoDriveArr = new Array(this.segmentEndDistances.length).fill(false);
        config.autoDriveIndices.forEach(idx => {
            if (idx >= 0 && idx < this.autoDriveArr.length) this.autoDriveArr[idx] = true;
        });

        this.maxIndex = this.distances.length - 2;
        return true; // Load thành công
    }
}