import type { Drawing, DrawingId } from '../types.ts';
import { astronaut } from './astronaut.ts';
import { butterfly } from './butterfly.ts';
import { cat } from './cat.ts';
import { dancer } from './dancer.ts';
import { dog } from './dog.ts';
import { fish } from './fish.ts';
import { horse } from './horse.ts';
import { turtle } from './turtle.ts';

export const DRAWINGS: Drawing[] = [fish, cat, butterfly, turtle, dog, dancer, horse, astronaut];

const byId = new Map(DRAWINGS.map((d) => [d.id, d]));
export const isDrawingId = (v: unknown): v is DrawingId => typeof v === 'string' && byId.has(v as DrawingId);
export const drawingById = (id: DrawingId): Drawing => byId.get(id)!;
