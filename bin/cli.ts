#!/usr/bin/env node

import type { Command } from 'commander';
import createProgram from '../src/create-program.js';
import getVersion from '../src/get-version.js';

const program: Command = createProgram(getVersion());

if (process.argv.length <= 2) {
  program.outputHelp();
} else {
  await program.parseAsync(process.argv);
}
