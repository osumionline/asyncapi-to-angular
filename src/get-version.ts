import { readFileSync } from 'node:fs';

export default function getVersion(
  packageUrl: URL = new URL('../../package.json', import.meta.url),
): string {
  const content: string = readFileSync(packageUrl, 'utf8');
  const metadata: unknown = JSON.parse(content);

  if (
    typeof metadata !== 'object' ||
    metadata === null ||
    !('version' in metadata) ||
    typeof metadata.version !== 'string'
  ) {
    throw new Error('Invalid package version.');
  }

  return metadata.version;
}
