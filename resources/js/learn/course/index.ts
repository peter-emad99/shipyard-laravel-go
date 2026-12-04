import { behavior } from './behavior';
import { concurrency } from './concurrency';
import { data } from './data';
import { failure } from './failure';
import { reading } from './reading';
import { running } from './running';
import { thinking } from './thinking';
import { tools } from './tools';

export type { Lesson, Part } from './types';

export const parts = [reading, running, data, behavior, failure, tools, concurrency, thinking];

export const lessons = parts.flatMap((part) => part.lessons);

export const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));

export const partOf = (lessonId: string) => parts.find((part) => part.lessons.some(({ id }) => id === lessonId));
