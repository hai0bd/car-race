export interface ColorData {
    name: string,
    color: number,
}

export interface ParameterData {
    name: string,
    value: number,
}

export interface PlayerData {
    color: ColorData[],
    parameter: ParameterData[],
}

export const PlayerData: PlayerData = {
    color: [
    {
        name: "CarColor",
        color: 0
    },
    {
        name: "WingColor",
        color: 0
    },
    {
        name: "LedColor",
        color: 0
    },
    {
        name: "LineColor",
        color: 3
    },
    {
        name: "BackLightColor",
        color: 4
    },
    {
        name: "FrontLightColor",
        color: 0
    }],
    parameter: [
        {// max 1000
            name: "Handling",
            value: 225
        },
        {// max 255
            name: "Speed",
            value: 100
        },
        {// max 60
            name: "Acceleration",
            value: 12
        },
    ]
}