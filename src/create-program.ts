import { Command } from 'commander';

export default function createProgram(version: string): Command {
  const program: Command = new Command();

  program
    .name('asyncapi-to-angular')
    .description('Generate typed Angular services and runtime validators from AsyncAPI contracts.')
    .version(version, '-v, --version', 'Display the current version.')
    .helpOption('-h, --help', 'Display help for the command.')
    .showHelpAfterError();

  return program;
}
