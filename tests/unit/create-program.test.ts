import type { Command } from 'commander';
import { describe, expect, it } from 'vitest';
import createProgram from '../../src/create-program.js';

describe('createProgram', (): void => {
  it('should configure the command name', (): void => {
    const program: Command = createProgram('0.1.0');

    expect(program.name()).toBe('asyncapi-to-angular');
  });

  it('should configure the provided version', (): void => {
    const program: Command = createProgram('1.2.3');

    expect(program.version()).toBe('1.2.3');
  });

  it('should expose the help option', (): void => {
    const program: Command = createProgram('0.1.0');

    expect(program.helpInformation()).toContain('--help');
  });

  it('should expose the version option', (): void => {
    const program: Command = createProgram('0.1.0');

    expect(program.helpInformation()).toContain('--version');
  });

  it('should create independent command instances', (): void => {
    const first: Command = createProgram('0.1.0');
    const second: Command = createProgram('0.2.0');

    expect(first).not.toBe(second);
    expect(first.version()).toBe('0.1.0');
    expect(second.version()).toBe('0.2.0');
  });
});
