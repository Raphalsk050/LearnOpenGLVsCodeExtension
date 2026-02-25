/**
 * Core domain interfaces for the OpenGL Learning extension.
 *
 * These interfaces define the contract for lessons, modules,
 * validation, and user progress — with zero external dependencies.
 */

// ---------------------------------------------------------------------------
// Module & Lesson
// ---------------------------------------------------------------------------

export interface IModule {
    id: string;
    title: string;
    description: string;
    order: number;
    lessons: ILesson[];
}

export interface ILesson {
    id: string;
    moduleId: string;
    title: string;
    order: number;
    explanation: string;
    componentPurpose: string;
    guidedCode: IGuidedCode;
    validation: IValidation;
    prerequisites: string[];
}

// ---------------------------------------------------------------------------
// Guided Code
// ---------------------------------------------------------------------------

export interface IGuidedCode {
    language: "c" | "cpp";
    files: ICodeFile[];
    buildCommand: string;
    runCommand: string;
}

export interface ICodeFile {
    relativePath: string;
    content: string;
    highlights: IHighlight[];
}

export interface IHighlight {
    lineStart: number;
    lineEnd: number;
    explanation: string;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export type ValidationType = "compile" | "runtime" | "output";

export interface IValidation {
    type: ValidationType;
    description: string;
    script: string;
    expectedOutput?: string;
    timeout: number;
}

export interface IValidationResult {
    success: boolean;
    lessonId: string;
    errors: IValidationError[];
    suggestions: string[];
    rawOutput: string;
}

export interface IValidationError {
    message: string;
    file?: string;
    line?: number;
    conceptHint?: string;
}

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

export type ComponentStatus = "found" | "missing" | "outdated";

export interface IEnvironmentComponent {
    name: string;
    status: ComponentStatus;
    version?: string;
    path?: string;
    installInstructions: string;
}

export interface IEnvironmentReport {
    platform: "win32" | "linux" | "darwin";
    ready: boolean;
    components: IEnvironmentComponent[];
}

// ---------------------------------------------------------------------------
// User Progress
// ---------------------------------------------------------------------------

export interface IUserProgress {
    completedLessons: string[];
    currentLessonId: string | null;
    environmentChecked: boolean;
    startedAt: string;
    lastActivity: string;
}

// ---------------------------------------------------------------------------
// Ports (dependency inversion)
// ---------------------------------------------------------------------------

export interface IProgressStore {
    load(): IUserProgress;
    save(progress: IUserProgress): void;
    reset(): void;
}

export interface ILessonRepository {
    getAllModules(): IModule[];
    getLessonById(id: string): ILesson | undefined;
    getModuleById(id: string): IModule | undefined;
}

export interface IEnvironmentChecker {
    check(): Promise<IEnvironmentReport>;
}

export interface IValidationRunner {
    validate(lesson: ILesson, projectDir: string): Promise<IValidationResult>;
}
