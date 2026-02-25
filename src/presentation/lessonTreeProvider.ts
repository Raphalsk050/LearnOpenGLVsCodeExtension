/**
 * TreeDataProvider that displays lesson modules and lessons
 * in the activity bar sidebar with progress indicators.
 */

import * as vscode from "vscode";
import { ILessonRepository, IModule, ILesson } from "../domain/interfaces";
import { ProgressManager } from "../infrastructure/progressManager";

type TreeElement = ModuleItem | LessonItem;

class ModuleItem extends vscode.TreeItem {
    constructor(public readonly module: IModule) {
        super(module.title, vscode.TreeItemCollapsibleState.Expanded);
        this.description = module.description;
        this.contextValue = "module";
        this.iconPath = new vscode.ThemeIcon("book");
    }
}

class LessonItem extends vscode.TreeItem {
    constructor(
        public readonly lesson: ILesson,
        private readonly completed: boolean,
        private readonly isCurrent: boolean,
        private readonly locked: boolean
    ) {
        super(lesson.title, vscode.TreeItemCollapsibleState.None);

        if (completed) {
            this.iconPath = new vscode.ThemeIcon(
                "check",
                new vscode.ThemeColor("testing.iconPassed")
            );
            this.description = "✅";
        } else if (isCurrent) {
            this.iconPath = new vscode.ThemeIcon(
                "circle-filled",
                new vscode.ThemeColor("charts.blue")
            );
            this.description = "▶ em andamento";
        } else if (locked) {
            this.iconPath = new vscode.ThemeIcon("lock");
            this.description = "🔒";
        } else {
            this.iconPath = new vscode.ThemeIcon("circle-outline");
        }

        this.contextValue = locked ? "lockedLesson" : "lesson";

        if (!locked) {
            this.command = {
                command: "openglLearn.startLesson",
                title: "Start Lesson",
                arguments: [lesson.id],
            };
        }
    }
}

export class LessonTreeProvider
    implements vscode.TreeDataProvider<TreeElement> {
    private readonly onDidChangeTreeDataEmitter =
        new vscode.EventEmitter<TreeElement | undefined | void>();
    readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event;

    constructor(
        private readonly repository: ILessonRepository,
        private readonly progress: ProgressManager
    ) {
        this.progress.onDidChange(() => this.refresh());
    }

    refresh(): void {
        this.onDidChangeTreeDataEmitter.fire();
    }

    getTreeItem(element: TreeElement): vscode.TreeItem {
        return element;
    }

    getChildren(element?: TreeElement): TreeElement[] {
        if (!element) {
            return this.repository
                .getAllModules()
                .map((m) => new ModuleItem(m));
        }

        if (element instanceof ModuleItem) {
            const currentId = this.progress.getCurrentLesson();
            return element.module.lessons.map((lesson) => {
                const completed = this.progress.isCompleted(lesson.id);
                const isCurrent = lesson.id === currentId;
                const locked = this.isLocked(lesson);
                return new LessonItem(lesson, completed, isCurrent, locked);
            });
        }

        return [];
    }

    private isLocked(lesson: ILesson): boolean {
        return lesson.prerequisites.some(
            (prereq) => !this.progress.isCompleted(prereq)
        );
    }

    dispose(): void {
        this.onDidChangeTreeDataEmitter.dispose();
    }
}
