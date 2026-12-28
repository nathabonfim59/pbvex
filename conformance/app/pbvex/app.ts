import { defineApp, mount } from 'pbvex/server';
import { counter } from './components/counter/component.js';

export default defineApp({ components: [mount(counter, 'left'), mount(counter, 'right')] });
