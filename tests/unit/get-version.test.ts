import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import getVersion from '../../src/get-version.js';

describe('getVersion', (): void => {
  let directory: string;
  let packageUrl: URL;

  beforeEach((): void => {
    directory = mkdtempSync(join(tmpdir(), 'asyncapi-to-angular-'));
    packageUrl = pathToFileURL(join(directory, 'package.json'));
  });

  afterEach((): void => {
    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  it('should read the package version', (): void => {
    writeFileSync(packageUrl, JSON.stringify({ version: '1.2.3' }), 'utf8');

    expect(getVersion(packageUrl)).toBe('1.2.3');
  });

  it('should reject metadata without a version', (): void => {
    writeFileSync(packageUrl, JSON.stringify({}), 'utf8');

    expect((): string => getVersion(packageUrl)).toThrow('Invalid package version.');
  });

  it('should reject a non-string version', (): void => {
    writeFileSync(packageUrl, JSON.stringify({ version: 123 }), 'utf8');

    expect((): string => getVersion(packageUrl)).toThrow('Invalid package version.');
  });

  it('should reject null metadata', (): void => {
    writeFileSync(packageUrl, 'null', 'utf8');

    expect((): string => getVersion(packageUrl)).toThrow('Invalid package version.');
  });

  it('should reject malformed JSON', (): void => {
    writeFileSync(packageUrl, '{', 'utf8');

    expect((): string => getVersion(packageUrl)).toThrow(SyntaxError);
  });

  it('should reject a missing package file', (): void => {
    expect((): string => getVersion(packageUrl)).toThrow();
  });
});
