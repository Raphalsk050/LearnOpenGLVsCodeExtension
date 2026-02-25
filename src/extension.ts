/**
 * Extension entry point — wires up all layers and registers
 * VS Code commands, tree views, and webview panels.
 */

import * as vscode from "vscode";
import { LessonRepository } from "./domain/lessonRepository";
import { ProgressManager } from "./infrastructure/progressManager";
import { EnvironmentChecker } from "./infrastructure/environmentChecker";
import { ValidationRunner } from "./infrastructure/validationRunner";
import { LessonTreeProvider } from "./presentation/lessonTreeProvider";
import { LessonWebviewPanel } from "./presentation/lessonWebviewPanel";

export function activate(context: vscode.ExtensionContext): void {
    // --- Domain ---
    const repository = new LessonRepository();

    // --- Infrastructure ---
    const progress = new ProgressManager(context.globalState);
    const envChecker = new EnvironmentChecker();
    const validator = new ValidationRunner();

    // --- Presentation ---
    const treeProvider = new LessonTreeProvider(repository, progress);
    const webviewPanel = new LessonWebviewPanel(context.extensionUri);

    // Register Tree View
    const treeView = vscode.window.createTreeView("openglLessons", {
        treeDataProvider: treeProvider,
        showCollapseAll: true,
    });

    // --- Handle validation requests from webview ---
    webviewPanel.onValidateRequest(async (lessonId) => {
        const lesson = repository.getLessonById(lessonId);
        if (!lesson) {
            vscode.window.showErrorMessage(`Lição "${lessonId}" não encontrada.`);
            return;
        }

        const projectDir = getProjectDir();
        if (!projectDir) {
            vscode.window.showErrorMessage(
                "Abra uma pasta de workspace para validar o código."
            );
            return;
        }

        const result = await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: `Validando: ${lesson.title}`,
                cancellable: false,
            },
            () => validator.validate(lesson, projectDir)
        );

        webviewPanel.showValidationResult(result);

        if (result.success) {
            progress.completeLesson(lessonId);
            vscode.window.showInformationMessage(
                `🎉 Lição "${lesson.title}" concluída!`
            );
        }
    });

    // --- Commands ---

    const startLessonCmd = vscode.commands.registerCommand(
        "openglLearn.startLesson",
        (arg: unknown) => {
            // arg can be a string (from tree item click) or a TreeItem (from context menu)
            let lessonId: string;
            if (typeof arg === "string") {
                lessonId = arg;
            } else if (arg && typeof arg === "object" && "lesson" in arg) {
                lessonId = (arg as { lesson: { id: string } }).lesson.id;
            } else {
                vscode.window.showErrorMessage("Nenhuma lição selecionada.");
                return;
            }

            const lesson = repository.getLessonById(lessonId);
            if (!lesson) {
                vscode.window.showErrorMessage(`Lição "${lessonId}" não encontrada.`);
                return;
            }

            // Check prerequisites
            const unmet = lesson.prerequisites.filter(
                (p) => !progress.isCompleted(p)
            );
            if (unmet.length > 0) {
                const names = unmet
                    .map((id) => repository.getLessonById(id)?.title ?? id)
                    .join(", ");
                vscode.window.showWarningMessage(
                    `Complete primeiro: ${names}`
                );
                return;
            }

            progress.setCurrentLesson(lessonId);
            webviewPanel.show(lesson);
        }
    );

    const validateCmd = vscode.commands.registerCommand(
        "openglLearn.validateStep",
        async () => {
            const currentId = progress.getCurrentLesson();
            if (!currentId) {
                vscode.window.showWarningMessage(
                    "Nenhuma lição em andamento. Selecione uma lição no painel."
                );
                return;
            }
            const lesson = repository.getLessonById(currentId);
            if (!lesson) { return; }

            const projectDir = getProjectDir();
            if (!projectDir) {
                vscode.window.showErrorMessage(
                    "Abra uma pasta de workspace para validar."
                );
                return;
            }

            const result = await vscode.window.withProgress(
                {
                    location: vscode.ProgressLocation.Notification,
                    title: `Validando: ${lesson.title}`,
                    cancellable: false,
                },
                () => validator.validate(lesson, projectDir)
            );

            webviewPanel.showValidationResult(result);
            if (result.success) {
                progress.completeLesson(currentId);
                vscode.window.showInformationMessage(
                    `🎉 "${lesson.title}" concluída!`
                );
            }
        }
    );

    const resetCmd = vscode.commands.registerCommand(
        "openglLearn.resetProgress",
        async () => {
            const answer = await vscode.window.showWarningMessage(
                "Tem certeza que deseja resetar todo o progresso?",
                { modal: true },
                "Sim, resetar"
            );
            if (answer === "Sim, resetar") {
                progress.reset();
                vscode.window.showInformationMessage("Progresso resetado.");
            }
        }
    );

    const checkEnvCmd = vscode.commands.registerCommand(
        "openglLearn.checkEnvironment",
        async () => {
            const report = await vscode.window.withProgress(
                {
                    location: vscode.ProgressLocation.Notification,
                    title: "Verificando ambiente...",
                    cancellable: false,
                },
                () => envChecker.check()
            );

            progress.markEnvironmentChecked();

            const lines = report.components.map((c) => {
                const icon = c.status === "found" ? "✅" : "❌";
                const ver = c.version ? ` (${c.version})` : "";
                const inst =
                    c.status !== "found" ? `\n   → ${c.installInstructions}` : "";
                return `${icon} ${c.name}${ver}${inst}`;
            });

            const header = report.ready
                ? "🎉 Ambiente pronto!"
                : "⚠️ Componentes faltando:";

            const doc = await vscode.workspace.openTextDocument({
                content: `${header}\nPlataforma: ${report.platform}\n\n${lines.join("\n\n")}`,
                language: "markdown",
            });
            await vscode.window.showTextDocument(doc, { preview: true });
        }
    );

    const nextLessonCmd = vscode.commands.registerCommand(
        "openglLearn.nextLesson",
        () => {
            const currentId = progress.getCurrentLesson();
            if (!currentId) { return; }

            const modules = repository.getAllModules();
            const allLessons = modules.flatMap((m) => m.lessons);
            const idx = allLessons.findIndex((l) => l.id === currentId);

            if (idx >= 0 && idx < allLessons.length - 1) {
                const next = allLessons[idx + 1];
                vscode.commands.executeCommand("openglLearn.startLesson", next.id);
            } else {
                vscode.window.showInformationMessage(
                    "🎓 Parabéns! Você completou todas as lições!"
                );
            }
        }
    );

    // --- Disposables ---
    context.subscriptions.push(
        treeView,
        startLessonCmd,
        validateCmd,
        resetCmd,
        checkEnvCmd,
        nextLessonCmd,
        { dispose: () => webviewPanel.dispose() },
        { dispose: () => treeProvider.dispose() },
        { dispose: () => progress.dispose() }
    );
}

export function deactivate(): void {
    // cleanup handled by disposables
}

function getProjectDir(): string | undefined {
    const config = vscode.workspace
        .getConfiguration("openglLearn")
        .get<string>("projectDir");
    if (config) { return config; }

    const folders = vscode.workspace.workspaceFolders;
    return folders?.[0]?.uri.fsPath;
}
