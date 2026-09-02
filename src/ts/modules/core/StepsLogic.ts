import { EXTRA_MOVES_MECHANIC_KEY, mechanics } from "../mechanics";
import { SERIA_STEPS } from "./constants";

export class StepsLogic {
    private maxSteps: number = 0;
    private steps: number = 0;
    private seria: number = 0;

    public start(steps: number): void {
        this.setMaxSteps(steps);
        this.steps = 0;
        this.cleanSeria();
    }

    public restart(): void {
        this.steps = 0;
        this.cleanSeria();
    }

    public getStepsCount(): number {
        return this.steps;
    }
    
    public addExtraSteps(steps: number): void {
        this.maxSteps += steps;
    }

    public step(success: boolean = false): void {
        this.addStep();
        if(success && mechanics.isAvailable(EXTRA_MOVES_MECHANIC_KEY)) {
            this.addSeria();
        } else {
            this.cleanSeria();
        }
    }

    public addStep(): void {
        this.steps+=1;
    }

    public subStep(): void {
        this.steps-=1;
    }

    public addSeria(): void {
        this.seria+=1;
        this.checkSeria();
    }

    public checkSeria(): void {
        if(this.seria < SERIA_STEPS)return;
        this.cleanSeria();
        this.subStep();
    }

    public setMaxSteps(steps: number): void {
        this.maxSteps = steps;
    }

    public cleanSeria():void {
        this.seria = 0;
    }

    public getResidueSteps(): number {
        return this.maxSteps - this.steps;
    }

    public canStep(): boolean {
        return this.steps < this.maxSteps;
    }

    public getSeria(): number {
        return this.seria;
    }

    public getSeriaProgress(): number {
        return this.seria / SERIA_STEPS;
    }
};