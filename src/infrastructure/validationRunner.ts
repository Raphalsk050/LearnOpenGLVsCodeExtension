/**
 * Runs validation for a lesson by compiling and/or executing
 * the user's code, then parsing the output.
 */

import { exec } from "child_process";
import { promisify } from "util";
import {
    IValidationRunner,
    IValidationResult,
    IValidationError,
    ILesson,
} from "../domain/interfaces";

const execAsync = promisify(exec);

export class ValidationRunner implements IValidationRunner {
    async validate(
        lesson: ILesson,
        projectDir: string
    ): Promise<IValidationResult> {
        const result: IValidationResult = {
            success: false,
            lessonId: lesson.id,
            errors: [],
            suggestions: [],
            rawOutput: "",
        };

        try {
            // Step 1: Build
            const buildResult = await this.runCommand(
                lesson.guidedCode.buildCommand,
                projectDir,
                lesson.validation.timeout
            );
            result.rawOutput += `[BUILD]\n${buildResult.stdout}\n${buildResult.stderr}\n`;

            if (buildResult.exitCode !== 0) {
                const errors = this.parseBuildErrors(buildResult.stderr);
                result.errors = errors;
                result.suggestions = this.generateSuggestions(errors, lesson);
                return result;
            }

            // Step 2: Run (if validation type requires it)
            if (
                lesson.validation.type === "runtime" ||
                lesson.validation.type === "output"
            ) {
                const runResult = await this.runCommand(
                    lesson.guidedCode.runCommand,
                    projectDir,
                    lesson.validation.timeout
                );
                result.rawOutput += `[RUN]\n${runResult.stdout}\n${runResult.stderr}\n`;

                if (runResult.exitCode !== 0) {
                    result.errors.push({
                        message: `Program exited with code ${runResult.exitCode}`,
                        conceptHint:
                            "Check for null pointers, failed initialization, or missing libraries.",
                    });
                    result.suggestions.push(
                        "Verifique se GLFW e GLAD foram inicializados corretamente."
                    );
                    return result;
                }

                // Step 3: Check output
                if (lesson.validation.expectedOutput) {
                    if (runResult.stdout.includes(lesson.validation.expectedOutput)) {
                        result.success = true;
                    } else {
                        result.errors.push({
                            message: `Expected output "${lesson.validation.expectedOutput}" not found.`,
                            conceptHint: `Review the lesson code — the program should print "${lesson.validation.expectedOutput}".`,
                        });
                        result.suggestions.push(
                            "Verifique se o printf/cout com a mensagem esperada está presente no seu código."
                        );
                    }
                } else {
                    result.success = true;
                }
            } else {
                // compile-only validation
                result.success = true;
            }
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Unknown validation error";
            result.errors.push({ message });
            result.suggestions.push(
                "Verifique se o compilador e CMake estão instalados. Use o comando 'OpenGL Learn: Check Environment'."
            );
        }

        return result;
    }

    private async runCommand(
        command: string,
        cwd: string,
        timeoutMs: number
    ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
        try {
            const { stdout, stderr } = await execAsync(command, {
                cwd,
                timeout: timeoutMs,
                shell: true,
            });
            return { stdout, stderr, exitCode: 0 };
        } catch (err: unknown) {
            const e = err as {
                stdout?: string;
                stderr?: string;
                code?: number;
                killed?: boolean;
            };
            if (e.killed) {
                return {
                    stdout: e.stdout ?? "",
                    stderr: `Process timed out after ${timeoutMs}ms`,
                    exitCode: -1,
                };
            }
            return {
                stdout: e.stdout ?? "",
                stderr: e.stderr ?? String(err),
                exitCode: e.code ?? 1,
            };
        }
    }

    private parseBuildErrors(stderr: string): IValidationError[] {
        const errors: IValidationError[] = [];
        const lines = stderr.split("\n");

        for (const line of lines) {
            // GCC/Clang: file.c:10:5: error: ...
            const match = line.match(/^(.+?):(\d+):\d+:\s*error:\s*(.+)/);
            if (match) {
                errors.push({
                    message: match[3].trim(),
                    file: match[1],
                    line: parseInt(match[2], 10),
                    conceptHint: this.mapErrorToConcept(match[3]),
                });
            }
            // MSVC: file.c(10): error C2065: ...
            const msvcMatch = line.match(/^(.+?)\((\d+)\):\s*error\s+\w+:\s*(.+)/);
            if (msvcMatch) {
                errors.push({
                    message: msvcMatch[3].trim(),
                    file: msvcMatch[1],
                    line: parseInt(msvcMatch[2], 10),
                    conceptHint: this.mapErrorToConcept(msvcMatch[3]),
                });
            }
        }

        if (errors.length === 0 && stderr.trim().length > 0) {
            errors.push({ message: stderr.trim().substring(0, 500) });
        }

        return errors;
    }

    private mapErrorToConcept(errorMsg: string): string {
        const msg = errorMsg.toLowerCase();
        if (msg.includes("undeclared") || msg.includes("undefined")) {
            return "Verifique se incluiu os headers corretos (glad/glad.h, GLFW/glfw3.h) e se as funções estão escritas corretamente.";
        }
        if (msg.includes("linker") || msg.includes("unresolved")) {
            return "Erro de linkagem: verifique se GLFW e OpenGL estão sendo linkados no CMakeLists.txt.";
        }
        if (msg.includes("expected")) {
            return "Erro de sintaxe: verifique ponto-e-vírgula, parênteses e chaves.";
        }
        return "Revise o código da lição atual e compare com o exemplo fornecido.";
    }

    private generateSuggestions(
        errors: IValidationError[],
        lesson: ILesson
    ): string[] {
        const suggestions: string[] = [];

        if (errors.some((e) => e.message.includes("not found"))) {
            suggestions.push(
                `Verifique se todas as dependências da lição "${lesson.title}" estão instaladas.`
            );
        }

        suggestions.push(
            `Revise a seção "Código Guiado" da lição "${lesson.title}" e compare com o seu código.`
        );

        return suggestions;
    }
}
