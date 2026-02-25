/**
 * Persists user progress using VS Code's globalState API.
 * Emits events when progress changes so the tree view can refresh.
 */

import * as vscode from "vscode";
import { IProgressStore, IUserProgress } from "../domain/interfaces";

const STORAGE_KEY = "openglLearn.progress";

export class ProgressManager implements IProgressStore {
    private progress: IUserProgress;
    private readonly onDidChangeEmitter = new vscode.EventEmitter<void>();
    readonly onDidChange = this.onDidChangeEmitter.event;

    constructor(private readonly globalState: vscode.Memento) {
        this.progress = this.load();
    }

    load(): IUserProgress {
        const stored = this.globalState.get<IUserProgress>(STORAGE_KEY);
        if (stored) {
            return stored;
        }
        return {
            completedLessons: [],
            currentLessonId: null,
            environmentChecked: false,
            startedAt: new Date().toISOString(),
            lastActivity: new Date().toISOString(),
        };
    }

    save(progress: IUserProgress): void {
        this.progress = {
            ...progress,
            lastActivity: new Date().toISOString(),
        };
        this.globalState.update(STORAGE_KEY, this.progress);
        this.onDidChangeEmitter.fire();
    }

    reset(): void {
        this.save({
            completedLessons: [],
            currentLessonId: null,
            environmentChecked: false,
            startedAt: new Date().toISOString(),
            lastActivity: new Date().toISOString(),
        });
    }

    completeLesson(lessonId: string): void {
        if (!this.progress.completedLessons.includes(lessonId)) {
            this.progress.completedLessons.push(lessonId);
        }
        this.save(this.progress);
    }

    isCompleted(lessonId: string): boolean {
        return this.progress.completedLessons.includes(lessonId);
    }

    setCurrentLesson(lessonId: string): void {
        this.progress.currentLessonId = lessonId;
        this.save(this.progress);
    }

    getCurrentLesson(): string | null {
        return this.progress.currentLessonId;
    }

    getProgress(): IUserProgress {
        return { ...this.progress };
    }

    markEnvironmentChecked(): void {
        this.progress.environmentChecked = true;
        this.save(this.progress);
    }

    dispose(): void {
        this.onDidChangeEmitter.dispose();
    }
}
