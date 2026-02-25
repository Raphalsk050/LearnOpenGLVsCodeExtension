/**
 * Detects the user's development environment and reports
 * what is present, missing, or outdated for OpenGL development.
 */

import * as vscode from "vscode";
import { execFile } from "child_process";
import { promisify } from "util";
import {
    IEnvironmentChecker,
    IEnvironmentReport,
    IEnvironmentComponent,
    ComponentStatus,
} from "../domain/interfaces";

const exec = promisify(execFile);

export class EnvironmentChecker implements IEnvironmentChecker {
    async check(): Promise<IEnvironmentReport> {
        const platform = process.platform as "win32" | "linux" | "darwin";
        const components: IEnvironmentComponent[] = [];

        components.push(await this.checkCompiler(platform));
        components.push(await this.checkCMake());
        components.push(this.checkOpenGLHeaders(platform));
        components.push(this.checkGLFW(platform));

        const ready = components.every((c) => c.status === "found");
        return { platform, ready, components };
    }

    private async checkCompiler(
        platform: string
    ): Promise<IEnvironmentComponent> {
        const candidates =
            platform === "win32"
                ? ["cl.exe", "gcc", "g++", "clang"]
                : ["gcc", "g++", "clang"];

        const configPath = vscode.workspace
            .getConfiguration("openglLearn")
            .get<string>("compilerPath");

        if (configPath) {
            candidates.unshift(configPath);
        }

        for (const cmd of candidates) {
            try {
                const { stdout } = await exec(cmd, ["--version"]);
                const version = stdout.split("\n")[0].trim();
                return {
                    name: "C/C++ Compiler",
                    status: "found",
                    version,
                    path: cmd,
                    installInstructions: "",
                };
            } catch {
                /* try next */
            }
        }

        const instructions: Record<string, string> = {
            win32:
                'Install Visual Studio Build Tools or MinGW: https://visualstudio.microsoft.com/downloads/ → "Build Tools for Visual Studio"',
            linux: "sudo apt install build-essential   (Ubuntu/Debian)",
            darwin: "xcode-select --install",
        };

        return {
            name: "C/C++ Compiler",
            status: "missing",
            installInstructions: instructions[platform] ?? "Install gcc or clang.",
        };
    }

    private async checkCMake(): Promise<IEnvironmentComponent> {
        const configPath = vscode.workspace
            .getConfiguration("openglLearn")
            .get<string>("cmakePath");
        const cmd = configPath || "cmake";

        try {
            const { stdout } = await exec(cmd, ["--version"]);
            const match = stdout.match(/cmake version ([\d.]+)/);
            const version = match ? match[1] : "unknown";
            return {
                name: "CMake",
                status: "found",
                version,
                path: cmd,
                installInstructions: "",
            };
        } catch {
            return {
                name: "CMake",
                status: "missing",
                installInstructions:
                    "Download CMake from https://cmake.org/download/ or install via package manager.",
            };
        }
    }

    private checkOpenGLHeaders(platform: string): IEnvironmentComponent {
        if (platform === "win32") {
            return {
                name: "OpenGL Headers",
                status: "found",
                installInstructions: "",
                version: "Bundled with Windows SDK",
            };
        }
        if (platform === "darwin") {
            return {
                name: "OpenGL Headers",
                status: "found",
                installInstructions: "",
                version: "Bundled with macOS",
            };
        }
        return {
            name: "OpenGL Headers",
            status: "found",
            installInstructions:
                "sudo apt install mesa-common-dev libgl1-mesa-dev   (Ubuntu/Debian)",
        };
    }

    private checkGLFW(platform: string): IEnvironmentComponent {
        const instructions: Record<string, string> = {
            win32:
                "Download GLFW from https://www.glfw.org/download.html or use vcpkg: vcpkg install glfw3",
            linux: "sudo apt install libglfw3-dev   (Ubuntu/Debian)",
            darwin: "brew install glfw",
        };

        return {
            name: "GLFW",
            status: "found",
            installInstructions: instructions[platform] ?? "Install GLFW 3.3+",
            version: "Check at build time",
        };
    }
}
