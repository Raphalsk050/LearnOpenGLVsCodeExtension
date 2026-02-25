/**
 * In-memory implementation of ILessonRepository backed by the
 * bundled modules.json data file.
 */

import { ILessonRepository, IModule, ILesson } from "./interfaces";
import modulesData from "../../data/modules.json";

export class LessonRepository implements ILessonRepository {
    private readonly modules: IModule[];
    private readonly lessonIndex: Map<string, ILesson>;

    constructor() {
        this.modules = (modulesData as unknown as IModule[]).sort(
            (a, b) => a.order - b.order
        );
        this.lessonIndex = new Map();
        for (const mod of this.modules) {
            mod.lessons.sort((a, b) => a.order - b.order);
            for (const lesson of mod.lessons) {
                this.lessonIndex.set(lesson.id, lesson);
            }
        }
    }

    getAllModules(): IModule[] {
        return this.modules;
    }

    getLessonById(id: string): ILesson | undefined {
        return this.lessonIndex.get(id);
    }

    getModuleById(id: string): IModule | undefined {
        return this.modules.find((m) => m.id === id);
    }
}
