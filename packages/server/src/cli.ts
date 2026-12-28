#!/usr/bin/env node
import { runServer } from './index.js';

try {
  process.exitCode = await runServer(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
