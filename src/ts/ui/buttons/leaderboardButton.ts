import { PI, SECOND } from "../../constants";
import adapter from "../../../adapter";
import { Entry } from "../../../adapterInterfaces";
import { MainIconButton } from "./MainIconButton";
import { animObj, Ease } from "../../animation";
import { Tween } from "../../animation";
import { particles } from "../../modules/particles";
import { localization } from "../../modules/localization";
import { notifications } from "../../modules/notifications";
import { sound } from "../../modules/sound";
import { menus } from "../../modules/menus/menus";
import { AUTH_WINDOW_NAME, LEADERBOARD_WINDOW_NAME } from "../../modules/menus/menusList";
import { LEADERBOARD_MECHANIC_KEY, mechanics } from "../../modules/mechanics";

const UPDATE_RANK_INTERVAL: number = SECOND * 5;

export class LeaderboardButton extends MainIconButton {
    protected leaderboardId: string | undefined;
    private rank: number = 0;
    private lastUpdate: number = 0;

    public isOpened(): boolean {
        return mechanics.isAvailable(LEADERBOARD_MECHANIC_KEY);
    }

    public update(): void {
        this.visible = this.isOpened();
        this.updateRank();
    }

    public updateRank(animation: boolean = true): Promise<any> {
        if(!this.isOpened())return Promise.resolve();

        animation = animation && (this.lastUpdate > 0);
        
        const now: number = Date.now();
        if(now - this.lastUpdate < UPDATE_RANK_INTERVAL)return Promise.resolve();
        this.lastUpdate = now;

        return adapter.leaderboards.getEntry(this.leaderboardId)
            .then((entry: Entry) => {
                this.setRank(entry.rank, animation);
            })
            .catch((error: any) => {
                console.warn("LeaderboardButton.updateRank: error", error);
            });
    }

    public setRank(rank: number, animation: boolean = true): void {
        const oldRank: number = this.rank;
        this.rank = Math.floor(rank) || 0;

        const text: string = this.rank > 0 ? String(this.rank) : "";
        this.info.setText(text);

        if(animation) {
            if(this.rank > oldRank) {
                this.animationDown();
            } else if(this.rank < oldRank) {
                this.animationUp();
            }
        }
    }

    public animationUp(): void {
        const scale: number = 5;

        this.bounceAnim();

        particles.anim({
            x: 0,
            y: this.info.y,
            count: 50,
            alpha: 1,
            size: {min: 5 * scale, max: 7 * scale},
            speed: {min: 70 * scale, max: 250 * scale},
            radius: {min: 0, max: 10 * scale},
            gravity: -200 * scale,
            slowdown: 4,
            time: {min: 400, max: 1200},
            wait: 0,
            self: this.sprite,
            color: 0x00ff00,
            rotation: {min: 0, max: PI * 2},
            speedRotation: {min: 0, max: PI},
            end: {
                size: 0,
                alpha: 1,
            }
        });
    }

    public animationDown(): void {
        const scale: number = 5;

        this.shakeAnim();

        particles.anim({
            x: 0,
            y: this.info.y,
            count: 50,
            size: 0,
            speed: {min: 70 * scale, max: 200 * scale},
            radius: {min: 0, max: 10 * scale},
            gravity: 200 * scale,
            slowdown: 5,
            time: {min: 500, max: 1500},
            wait: {min: 0, max: 500},
            self: this.sprite,
            color: 0xff0000,
            rotation: {min: 0, max: PI * 2},
            speedRotation: {min: 0, max: PI},
            end: {
                size: 12 * scale,
                alpha: 0,
            }
        });
    }

    public bounceAnim(): void {
        const ds: number = 0.07;
        Tween.get(this.sprite.scale, animObj)
            .to({x: 1 + ds, y: 1 - ds}, 100, Ease.quadOut)
            .to({x: 1, y: 1}, 700, Ease.elasticOut)
            .call(() => {
                this.sprite.scale.set(1);
            });
    }

    private shakeAnim(): void {
        const dr: number = Math.PI  * .05;
        this.sprite.rotation = 0;
        Tween.get(this.sprite, animObj)
            .to({rotation: dr}, 70, Ease.quadOut)
            .to({rotation: 0}, 1000, Ease.elasticOut)
            .call(() => {
                this.sprite.rotation = 0;
            });
    }

    protected create(): void {
        super.create();

        this.setSprite({
            texture: "ui",
            frame: "goblet"
        });

        this.sprite.anchor.set(.48, .45);

        this.resize();

        this.setCallback(() => {
            if(adapter.player.isAuth()) {
                this.openLeaderboard();
            } else {
                menus.open(AUTH_WINDOW_NAME, () => {
                    if(adapter.player.isAuth()) {
                        this.openLeaderboard();
                    } else {
                        sound.play({
                            key: "wrong",
                            volume: .5
                        });
                        notifications.add({
                            title: localization.get("auth_error"),
                            duration: SECOND
                        });
                    }
                });
            }
        });

        this.updateRank(false);
    }

    protected openLeaderboard(): void {
        menus.open(LEADERBOARD_WINDOW_NAME);
    }
};

export const leaderboardButton: LeaderboardButton = new LeaderboardButton();