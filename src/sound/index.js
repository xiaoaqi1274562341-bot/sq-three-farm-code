import { Howl, Howler } from 'howler';
import bgmMp3 from '../assets/mp3/bg.mp3';
import footWav from '../assets/wav/foot.wav';
import clickMp3 from '../assets/mp3/click.mp3'
import btnMp3 from '../assets/mp3/btn.mp3'
export default class Sound {
    constructor(status) {
        this.playStatus = false;
        this.status = status;
        this.footInstance = null; // 保存当前播放实例

        this.sounds = {
            bgm: new Howl({
                src: [bgmMp3],
                loop: true,
                volume: 0.1,
                preload: true,
            }),
            foot: new Howl({
                src: [footWav],
                volume: 0.2
            }),
            click: new Howl({
                src: [clickMp3],
                volume: 0.5
            }),
            btn: new Howl({
                src: [btnMp3],
                volume: 0.5
            })
        };
    }
    play(name) {
        if (this.sounds[name].playing()) {
            return;
        }
        this.sounds[name].play();
    }
    playFoot() {
        // 检查音效是否正在播放
        if (this.sounds.foot.playing()) {
            return; // 如果正在播放，直接返回，不创建新实例
        }
        this.footInstance = this.sounds.foot.play();
    } ss
    stop(name) {
        if (name) {
            this.sounds[name].stop();
            return;
        }
        for (let key in this.sounds) {
            this.sounds[key].stop();
        }
        // this.status = false;
        this.playStatus = false;
    }
}