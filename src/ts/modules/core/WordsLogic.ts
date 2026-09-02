import { mixArray, uniqueArray } from "../../helpingFunctiouns";
import { LevelData } from "./interfaces";

const MAX_CORRECTION_COMBINATIONS_COUNT: number = 2;

interface Combination {
    result: string;
    content: Array<string>;
}

export class WordsLogic {
    private combinations: Array<Combination> = [];
    private spawnedWords: Array<string> = [];
    private collectedWords: Array<string> = [];

    public isWord(word: string): boolean {
        return this.getAllWords().includes(word);
    }

    public isCombinationResult(combinationResult: string): boolean {
        return this.getAllCombinationsResults().includes(combinationResult);
    }

    public set(combinations: LevelData): void {
        this.clean();
        this.combinations = Object.keys(combinations).map((result: string) => ({
            result,
            content: combinations[result]
        }));
    }

    public spawnWord(...words: Array<string>): void {
        this.spawnedWords.push(...words);
    }

    public collectWord(...words: Array<string>): void {
        this.collectedWords.push(...words);
    }

    public isSameCombination(...words: Array<string>): boolean {
        if(!words.length)return false;
        const firstCombination: string = this.getCombinationResultForWord(words[0]);
        if(!firstCombination)return false;
        const allWordsForFirstCombination: Array<string> = this.getWordsForCombinationResult(firstCombination);
        return words.slice(1).every(word => allWordsForFirstCombination.includes(word));
    }

    public getRandomWords(maxWords: number = 0): Array<string> {
        if(maxWords <= 0)return [];

        const correctionWords: Array<string> = this.getCorrectionWords(maxWords),
            wordsForSpawning: Array<string> = mixArray(this.getWordsForSpawning()),
            sumWords: Array<string> = uniqueArray([...correctionWords, ...wordsForSpawning]);

        console.log("sumWords", {
            correctionWords: correctionWords,
            wordsForSpawning: wordsForSpawning,
            sumWords: sumWords,
            maxWords: maxWords
        });
        return mixArray(sumWords.slice(0, Math.max(maxWords, correctionWords.length)));
    }

    public getCombinationsCount(): number {
        return this.combinations.length;
    }

    public getCollectedCombinationsCount(): number {
        return this.combinations.filter(combination => this.collectedWords.includes(combination.content[0])).length;
    }

    public isFinished(): boolean {
        return this.getCollectedCombinationsCount() >= this.getCombinationsCount();
    }

    private getCorrectionWords(max?: number): Array<string> {
        const result: Array<string> = [],
            needCombinationsCount: number = Math.max(0, MAX_CORRECTION_COMBINATIONS_COUNT - this.howManyHasFullCombinationInActualState());
        for(let i: number = 0; i < needCombinationsCount; i++) {
            result.push(...this.getCorrectionWordsForOneCombination(max));
        }
        return result;
    }

    private getCorrectionWordsForOneCombination(max?: number): Array<string> {
        const sortedCombinationsResults: Array<string> = mixArray(this.getNotCollectedCombinationsResults()).sort((a: string, b: string) => {
            return this.getPriorityForCombinationsResult(b, max) - this.getPriorityForCombinationsResult(a, max);
        });
        const targetCombinationResult: string = sortedCombinationsResults[0];

        if(!targetCombinationResult)return [];

        console.log("targetCombinationResult", {
            targetCombinationResult,
            sortedCombinationsResults: sortedCombinationsResults,
            words: this.getSpawnableWordsForCombinationResult(targetCombinationResult).filter(word => !this.spawnedWords.includes(word))
        });

        return this.getSpawnableWordsForCombinationResult(targetCombinationResult).filter(word => !this.spawnedWords.includes(word));
    }

    private getPriorityForCombinationsResult(combinationResult: string, max?: number): number {
        const spawnedWords: Array<string> = this.getSpawnedSpawnableWordsForCombinationResult(combinationResult),
            wordsForCombination: Array<string> = this.getSpawnableWordsForCombinationResult(combinationResult),
            delta: number = wordsForCombination.length - spawnedWords.length;
        if(max && delta > max)return 0;
        return spawnedWords.length / wordsForCombination.length;
    }

    private hasFullCombinationInActualState(): boolean {
        return this.getNotCollectedCombinationsResults().some(combinationResult => this.getPriorityForCombinationsResult(combinationResult) === 1);
    }

    private howManyHasFullCombinationInActualState(): number {
        return this.getNotCollectedCombinationsResults().filter(combinationResult => this.getPriorityForCombinationsResult(combinationResult) === 1).length;
    }

    private getNotCollectedCombinationsResults(): Array<string> {
        return this.getAllCombinationsResults().filter(combinationResult => {
            return !this.getWordsForCombinationResult(combinationResult).every(word => this.collectedWords.includes(word));
        });
    }

    private getAllWords(): Array<string> {
        return this.combinations.reduce((acc: Array<string>, combination: Combination) => {
            return acc.concat(combination.content);
        }, []);
    }

    private getAllCombinationsResults(): Array<string> {
        return this.combinations.map(combination => combination.result);
    }

    private getSpawnedSpawnableWordsForCombinationResult(combinationResult: string): Array<string> {
        return this.getSpawnableWordsForCombinationResult(combinationResult).filter(word => this.spawnedWords.includes(word));
    }

    private getSpawnableWordsForCombinationResult(combinationResult: string): Array<string> {
        return this.wordsToSpawnableWords(this.getWordsForCombinationResult(combinationResult));
    }

    private wordsToSpawnableWords(words: Array<string>): Array<string> {
        return words.map((word: string) => {
            return this.isCombinationsResult(word) ? this.getSpawnableWordsForCombinationResult(word) : word;
        }).flat();
    }

    private getWordsForCombinationResult(combinationResult: string): Array<string> {
        return this.combinations.find(combination => combination.result === combinationResult)?.content || [];
    }

    public getCombinationResultForWord(word: string): string {
        return this.combinations.find(combination => combination.content.includes(word))?.result || "";
    }

    private getWordsForSpawning(): Array<string> {
        return this.getAllWords().filter(word => !this.spawnedWords.includes(word) && !this.isCombinationsResult(word));
    }

    private isCombinationsResult(str: string): boolean {
        return this.combinations.some(combination => combination.result === str);
    }

    public clean(): void {
        this.combinations.length = 0;
        this.spawnedWords.length = 0;
        this.collectedWords.length = 0;
    }
};