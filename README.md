# @osumi/asyncapi-to-angular

Generate typed Angular services and runtime validators from AsyncAPI
contracts.

## Development status

This package is currently under initial development and is not ready for
production use.

## Planned features

- AsyncAPI 3.1 contract validation.
- TypeScript model generation.
- Typed Angular service generation.
- Precompiled runtime validators.
- Angular 21 and Angular 22 support.
- JSON over WebSocket support.
- Osumi Framework compatibility.
- STOMP over WebSocket support.
- Deterministic code generation.
- Generated file protection.
- Generation manifests.
- Integration with `@osumi/websocket-client`.

## Development requirements

- Node.js 24 or later.
- npm 12.
- Node.js 26 is the primary development environment.

## Development

Install dependencies:

```bash
npm ci
```

Run the development checks:

```bash
npm run check
```

Run unit tests:

```bash
npm test
```

Generate a coverage report:

```bash
npm run test:coverage
```

Build the package:

```bash
npm run build
```

## CLI

Display the available options:

```bash
node dist/bin/cli.js --help
```

Display the current version:

```bash
node dist/bin/cli.js --version
```

## Related projects

- [websocket-client](https://github.com/osumionline/websocket-client)

## Development documentation

- [Development plan](docs/development-plan.md)
- [Architecture](docs/architecture.md)
- [Architecture decisions](docs/decisions.md)
- [Compatibility strategy](docs/compatibility.md)
- [Testing strategy](docs/testing.md)
- [Validation log](docs/validation-log.md)
- [Pending work](docs/pending.md)
- [Development continuity](docs/continuity.md)

## License

MIT.
