import type { DrawingId } from '../../content/types.ts';
import type { Scene } from '../kit.ts';
import { astronautScene } from './astronaut.ts';
import { butterflyScene } from './butterfly.ts';
import { catScene } from './cat.ts';
import { dancerScene } from './dancer.ts';
import { dogScene } from './dog.ts';
import { fishScene } from './fish.ts';
import { horseScene } from './horse.ts';
import { turtleScene } from './turtle.ts';

export const SCENES: Record<DrawingId, { make: () => Scene; hint: string }> = {
  fish: { make: fishScene, hint: 'נוגעים במים ועושים בועות' },
  cat: { make: catScene, hint: 'מלטפים את החתול והוא מגרגר' },
  dog: { make: dogScene, hint: 'נוגעים בדשא וזורקים את הכדור' },
  butterfly: { make: butterflyScene, hint: 'נוגעים בפרח והפרפר עף אליו' },
  turtle: { make: turtleScene, hint: 'נוגעים בצב והוא מתחבא' },
  horse: { make: horseScene, hint: 'נוגעים בסוס והוא קופץ' },
  dancer: { make: dancerScene, hint: 'נוגעים בבמה בשביל סיבוב' },
  astronaut: { make: astronautScene, hint: 'נוגעים בחלל בשביל סלטה' },
};
