import { ParameterData } from "./playerData"

export interface OptionData {
    name: string,
    data: ParamereterOptionData[],
}

export interface ParamereterOptionData {
    color: string,
    parameter: ParameterData[],
}

export const OptionConfig: OptionData[] = [
    {
        name: "Car",
        data: [
            {
                color: "#FF0000",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 100
                    },
                    {// max 255
                        name: "Speed",
                        value: 12
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#FFC300",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 120
                    },
                    {// max 255
                        name: "Speed",
                        value: 21
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#FFFFFF",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 160
                    },
                    {// max 255
                        name: "Speed",
                        value: 8
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 10
                    },
                ]
            },
            {
                color: "#00FF00",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 112
                    },
                    {// max 255
                        name: "Speed",
                        value: 36
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 7
                    },
                ]
            },
            {
                color: "#0000FF",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 111
                    },
                    {// max 255
                        name: "Speed",
                        value: 11
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 11
                    },
                ]
            },
            {
                color: "#3a3a3a",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 210
                    },
                    {// max 255
                        name: "Speed",
                        value: 25
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 3
                    },
                ]
            }
        ]
    },
    {
        name: "Wing",
        // color: [null, "#000000", "#333333", "#666666"]
        data: [
            {
                color: null,
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#000000",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 210
                    },
                    {// max 255
                        name: "Speed",
                        value: 36
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 15
                    },
                ]
            },
            {
                color: "#333333",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 201
                    },
                    {// max 255
                        name: "Speed",
                        value: 12
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 5
                    },
                ]
            },
            {
                color: "#666666",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 240
                    },
                    {// max 255
                        name: "Speed",
                        value: 7
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 10
                    },
                ]
            }

        ]
    },
    {
        name: "Led",
        // color: [null, "#ff00bf", "#0fff1b", "#00d9ff"]
        data: [
            {
                color: null,
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#ff00bf",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: -5
                    },
                ]
            },
            {
                color: "#0fff1b",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: -5
                    },
                ]
            },
            {
                color: "#00d9ff",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: -5
                    },
                ]
            }
        ]
    },
    {
        name: "Line",
        // color: [null, "#888888", "#000000", "#ffffff", "#9A9A9A"]
        data: [
            {
                color: null,
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#888888",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#000000",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#ffffff",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
        ]
    },
    {
        name: "BackLight",
        // color: ["#fffb00", "#ff00bf", "#0fff1b", "#00d9ff", "#ff0000", "#ffffff"]
        data: [
            {
                color: "#ffe240",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 5
                    },
                ]
            },
            {
                color: "#ff00bf",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 10
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#0fff1b",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 15
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 2
                    },
                ]
            },
            {
                color: "#00d9ff",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 7
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 2
                    },
                ]
            },
            {
                color: "#ff0000",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 20
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 7
                    },
                ]
            },
            {
                color: "#ffffff",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 20
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 8
                    },
                ]
            }
        ]
    },
    {
        name: "FrontLight",
        // color: ["#ffffff", "#fffb00", "#ff0000", "#ff00bf", "#0fff1b", "#00d9ff"]
        data: [
            {
                color: "#ffffff",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 0
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 0
                    },
                ]
            },
            {
                color: "#ffe240",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 10
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 3
                    },
                ]
            },
            {
                color: "#ff0000",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 10
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 4
                    },
                ]
            },
            {
                color: "#ff00bf",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 5
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 3
                    },
                ]
            },
            {
                color: "#0fff1b",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 4
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 9
                    },
                ]
            },
            {
                color: "#00d9ff",
                parameter: [
                    {// max 1000
                        name: "Handling",
                        value: 0
                    },
                    {// max 255
                        name: "Speed",
                        value: 7
                    },
                    {// max 60
                        name: "Acceleration",
                        value: 7
                    },
                ]
            }

        ]
    }
]