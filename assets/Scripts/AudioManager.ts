import { _decorator, Component, AudioSource, AudioClip } from 'cc';
const { ccclass, property } = _decorator;
export enum ESound {
    BG = 0,
    Click = 1,
    Vacham = 2,
    Car = 3,
    Phanhxe = 4,
    Win = 5,
    Ground = 6,
}

@ccclass('AudioManager')
export class AudioManager extends Component {

    @property(AudioSource)
    audioSource: AudioSource = null!;

    @property([AudioClip])
    clip: AudioClip[] = [];

    public static instance: AudioManager = null!;

    private carAudioSource: AudioSource = null!;

    protected onLoad(): void {
        AudioManager.instance = this;
        this.carAudioSource = this.node.addComponent(AudioSource);
    }

    public playEngineSound(soundType: ESound, loop: boolean = true): void {
        if (!this.clip[soundType]) return;

        // If the audio source is already playing the exact same sound, don't interrupt it.
        if (this.carAudioSource.playing && this.carAudioSource.clip === this.clip[soundType]) {
            return;
        }

        this.carAudioSource.stop();
        this.carAudioSource.clip = this.clip[soundType];
        this.carAudioSource.loop = loop;
        this.carAudioSource.volume = 1;
        this.carAudioSource.play();
    }

    public stopCarSound(): void {
        if (this.carAudioSource && this.carAudioSource.playing) {
            this.carAudioSource.stop();
        }
    }

    /**
     * @param clipType Loại âm thanh (Enum)
     * @param delay Độ trễ (giây). Nếu = 0 sẽ phát ngay lập tức.
     * @param volume Âm lượng (0.0 - 1.0)
     * @param loop Có lặp lại không (thường dùng cho BG)
     */
    public playSound(clipType: ESound, delay: number = 0, volume: number = 1, loop: boolean = false): void {
        const playLogic = () => {
            if (!this.clip[clipType]) {
                console.warn(`AudioManager: Không tìm thấy Audio Clip tại index ${clipType}`);
                return;
            }

            const selectedClip = this.clip[clipType];

            if (loop) {
                this.audioSource.stop();
                this.audioSource.clip = selectedClip;
                this.audioSource.loop = true;
                this.audioSource.volume = volume;
                this.audioSource.play();
            } else {
                this.audioSource.playOneShot(selectedClip, volume);
            }
        }
        if (delay <= 0) {
            playLogic();
        } else {
            this.scheduleOnce(playLogic, delay);
        }
    }

    public stopSound(): void {
        if (this.audioSource.playing) {
            this.audioSource.stop();
        }
    }
}