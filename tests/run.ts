import './unit/collision.test';
import './unit/logic.test';
import { runAll } from './framework';

process.exit(runAll() === 0 ? 0 : 1);
