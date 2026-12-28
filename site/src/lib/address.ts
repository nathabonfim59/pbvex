/** Where this site will be. A placeholder until that is decided, unless VITE_ADDRESS says it, and the only place that has it. */
export const ADDRESS = `${(import.meta.env.VITE_ADDRESS || 'https://pbvex.example').replace(/\/$/, '')}/`;
