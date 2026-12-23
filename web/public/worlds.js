// Every line Chuse shows. Each keeps its own look; admins add more in settings.
import { S } from './core.js';
import { TYPES } from './price.js';
const BASE = [{ id: 'kids', name: 'Trẻ em', path: '/', types: TYPES, bg: '#8ed3f7' }, { id: 'nail', name: 'Nail & Spa', path: '/nail', types: ['Sơn gel', 'Chăm sóc móng', 'Spa tay chân'], bg: '#430a25' }];
export const worlds = all => [...BASE, ...S.settings.lines.map(l => ({ ...l, path: '/nganh/' + l.id, own: true }))].filter(w => all || w.id === 'kids' || !S.settings.off.includes(w.id));
