# AsyncAPI to Angular Architecture

## 1. Purpose

This document defines the architecture of `@osumi/asyncapi-to-angular`.

The package is a development-time CLI that generates typed Angular
communication services from supported AsyncAPI contracts.

It delegates network communication to `@osumi/websocket-client`.

This document describes the intended architecture, not the current
implementation status.

See:

- [Development plan](development-plan.md)
- [Shared architecture decisions](decisions.md)
- [Validation log](validation-log.md)

## 2. Design objectives

The generator must provide:

- Explicitly defined AsyncAPI support.
- Strict contract validation.
- Predictable TypeScript model generation.
- Precompiled runtime validators.
- Typed Angular service generation.
- Framework compatibility.
- Deterministic output.
- Safe generated file management.
- Generation manifests.
- Check-only execution.

The generator must not introduce application-specific business logic.

Generated browser applications must not depend on the AsyncAPI parser
or a runtime schema compiler.

## 3. Generation pipeline

The generation process consists of the following phases:

1. Parse and validate CLI arguments.
2. Load the contract source.
3. Validate the original JSON representation.
4. Perform preliminary reference and resource checks.
5. Parse and validate the AsyncAPI document.
6. Validate the supported specification subset.
7. Select the communication profile.
8. Build the normalized contract model.
9. Resolve public names and detect collisions.
10. Generate TypeScript models.
11. Compile runtime validators.
12. Generate Angular services and configuration.
13. Generate runtime contract descriptors.
14. Assemble the complete generation plan.
15. Calculate file hashes and generation metadata.
16. Validate destination ownership and existing files.
17. Compare or safely write the generation result.

Each phase has clearly defined inputs and outputs.

A failed phase must not leave partially generated output.

The generation engine must not depend directly on Commander or
process termination APIs.

Only the CLI entry point is responsible for command-line interaction
and exit status.

## 4. Source organization

The following internal organization is proposed:

```text
bin/
└── cli.ts

src/
├── cli/
├── loading/
├── parsing/
├── contracts/
├── profiles/
├── schemas/
├── naming/
├── generation/
│   ├── models/
│   ├── validators/
│   ├── angular/
│   └── descriptors/
├── manifest/
├── filesystem/
├── errors/
└── utilities/

tests/
examples/
```

Directories are introduced as implementation responsibilities
become necessary.

Do not create empty modules or placeholder implementations merely
to match this proposed structure.

The internal directory layout may evolve without becoming part
of the public API.

The initial package exposes a CLI rather than a supported
programmatic generation API.

## 5. CLI interface

The intended initial CLI options are:

| Option            | Purpose                       |
| ----------------- | ----------------------------- |
| `-u`, `--url`     | Load a contract from a URL    |
| `-f`, `--file`    | Load a contract from a file   |
| `-d`, `--dest`    | Destination directory         |
| `--name`          | Generated client name         |
| `--server`        | Explicit server selection     |
| `--angular21`     | Angular 21 generation mode    |
| `--check`         | Verify output without writing |
| `-v`, `--version` | Display the CLI version       |
| `-h`, `--help`    | Display usage information     |

Exactly one of `--url` and `--file` is required for generation
or check-only execution.

A destination directory and a valid client name are required.

If the document contains multiple candidate servers, the CLI
must require explicit server selection.

Do not silently choose an arbitrary server.

Angular 22 is the default generation target.

Additional options must have a concrete supported use case.

Do not add speculative flags for unimplemented functionality.

Example invocation:

```bash
npx asyncapi-to-angular \
  -u https://example.com/asyncapi.json \
  -d src/app/services \
  --name messaging
```

## 6. CLI execution results

Successful generation and successful check-only execution return
a zero process exit status.

Invalid arguments, unsupported contracts, generation failures and
outdated generated files produce a non-zero process exit status.

The precise exit code mapping will be documented during L07.

Errors must contain actionable information without exposing
credentials or private contract content.

Library internals return results or throw typed errors rather
than calling `process.exit()` directly.

## 7. Contract source loading

The initial source formats are:

- Local JSON files.
- JSON documents retrieved through HTTP or HTTPS.

HTTPS is recommended for non-local network sources.

YAML support is outside the initial JSON profile.

The source loader records the original document bytes and
calculates their SHA-256 hash.

Input-size and network-time limits must be enforced.

The exact defaults will be finalized in L05.

URL retrieval must handle:

- Invalid URLs.
- Network failures.
- Timeout.
- Unsuccessful HTTP responses.
- Oversized responses.
- Unsupported URL schemes.
- Redirect policies.
- Invalid text encoding.

Redirect behavior must be bounded and must not silently forward
credentials to unrelated hosts.

Private development servers and loopback addresses may be
explicitly selected by the operator.

Loading an explicitly selected source does not authorize the
retrieval of arbitrary referenced resources.

Do not log URL credentials, access tokens or complete private
contract documents.

## 8. Preliminary document validation

Treat imported contracts as untrusted input.

Perform bounded inspection of the original JSON before depending
on parser-normalized objects.

Reject:

- Malformed JSON.
- Duplicate decoded property names.
- Unsupported source representations.
- Excessive nesting or document complexity.
- Unsafe numeric representations where applicable.
- Unsupported external references.

The preliminary validation phase must prevent unintended external
reference resolution by later parsing phases.

Do not rely exclusively on a parser's default resolver security.

Do not attempt to retrieve resources that have not been explicitly
authorized by the source-loading policy.

## 9. AsyncAPI parser

Use the official `@asyncapi/parser` package for specification
validation and document processing.

The initial supported specification version is AsyncAPI 3.1.0.

Parser validation is necessary but not sufficient.

A specification-valid document may use communication patterns,
schema dialects or bindings that the generator does not support.

Parser compatibility with AsyncAPI 3.1.0 must be demonstrated
using executable fixtures during L05.

The installed parser version alone is not proof of compatibility.

Parser diagnostics must be normalized into useful generator errors.

## 10. Supported specification subset

The first JSON WebSocket profile targets:

- AsyncAPI 3.1.0.
- JSON documents.
- WebSocket and secure WebSocket servers.
- Text-based JSON messages.
- One selected physical WebSocket channel.
- Server-perspective operations.
- Request-response operations.
- Server-generated events.
- Supported operations without application-level replies.
- Local reusable components.
- Supported schema constructs.
- Contract-defined correlation identifiers.
- Static operation and event discriminators.

Do not silently interpret unsupported bindings or operations.

Native AMQP, Kafka, MQTT and arbitrary binary protocols are not
supported by the initial JSON profile.

STOMP over WebSocket is introduced as a separate communication
profile during L10.

## 11. Server perspective

Contracts are interpreted from the server perspective.

For the JSON profile:

| AsyncAPI action | Client interpretation        |
| --------------- | ---------------------------- |
| `receive`       | Send a message to the server |
| `send`          | Receive a server message     |

An operation containing a supported reply definition represents
a request-response interaction from the client's perspective.

An operation without a reply may represent a notification.

A server `send` operation may represent an application event.

Replies associated with request operations must not automatically
be exposed as independent application events.

Ambiguous operation roles must be rejected.

## 12. Server and channel selection

The initial JSON profile uses one selected WebSocket server
and one physical WebSocket channel.

A channel represents the WebSocket endpoint rather than an
application-specific subscription group.

Application-level rooms, locations or other subscription scopes
do not create additional physical WebSocket channels.

Support server and channel structures that can be translated
unambiguously to the supported runtime configuration.

Do not silently discard unsupported server variables, dynamic
addresses or protocol bindings.

Do not generate browser WebSocket configurations requiring
arbitrary HTTP upgrade headers that the native browser API
cannot supply.

Authentication and environment-specific connection parameters
are supplied by the consuming application.

## 13. Reference resolution

Support local references within the selected AsyncAPI document.

Resolve reusable schemas, messages, channels, operations and other
supported components according to their defined reference semantics.

Validate the expected target category.

Reject missing references, invalid pointers and references that
resolve to incompatible objects.

External file and network references are not supported initially.

Reference handling must distinguish reusable references from
unsupported reference cycles.

Recursive schemas may be supported when:

- Their TypeScript representation is valid.
- Their validation semantics are preserved.
- Generation terminates.
- Runtime input processing remains bounded.

Do not recursively expand references without cycle detection.

Use stable identities for reusable schema definitions.

Reference resolution must not mutate the original document in
ways that make provenance or diagnostics unreliable.

## 14. Request-response contracts

A supported request-response operation defines:

- An operation identifier.
- An outgoing request message.
- Public request parameters.
- An expected reply message or supported reply variants.
- Request correlation metadata.
- Reply correlation metadata.
- Operation discriminators.
- Applicable protocol versions.
- Runtime validation contracts.

Request and reply correlation paths are independent.

Example Osumi-compatible request correlation location:

    $message.payload#/data/requestId

Example application reply correlation location:

    $message.payload#/meta/requestId

The generated runtime descriptor must preserve the direction
and meaning of each correlation location.

The correlation identifier is generated by the runtime.

Do not expose internally generated correlation identifiers as
mandatory consumer-supplied request parameters.

Initial JSON request-response support uses replies on the same
physical WebSocket connection.

Unsupported dynamic reply routing must be rejected.

## 15. Notification contracts

A supported operation without an application-level reply may
generate a notification method.

The generated method validates and delegates sending to the
runtime notification API.

Notification methods do not create pending requests.

They do not guarantee remote processing or delivery.

A contract must not represent an expected reply as a notification
merely because its response schema is missing.

Actual server behavior must be verified during integration testing.

## 16. Event contracts

A supported event definition includes:

- A stable event discriminator.
- A supported protocol version.
- An applicable event schema version where required.
- A payload schema.
- A complete message validation definition.

The generated event API exposes typed application events.

Events must be distinguishable from responses and remote errors.

Reject overlapping event definitions that cannot be classified
unambiguously.

Generated event streams must not automatically subscribe to
application-level server channels.

## 17. Communication profiles

A communication profile defines the contract semantics supported
by a particular runtime protocol.

A profile is responsible for:

- Selecting supported servers and channels.
- Classifying operations.
- Interpreting protocol-specific bindings.
- Interpreting message discriminators.
- Identifying correlation locations.
- Interpreting reserved metadata.
- Building normalized runtime descriptors.
- Rejecting unsupported protocol behavior.

The initial profile supports JSON over WebSocket.

The second profile supports STOMP over WebSocket.

Shared schema processing, naming, generation and file management
must not depend unnecessarily on a particular profile.

Avoid introducing a separate general-purpose protocol description
language.

## 18. Osumi JSON profile

The Osumi-compatible JSON profile supports the `action` and `data`
request envelope used by Osumi Framework plugin-websocket.

Public operation parameters represent application parameters,
not the complete transport envelope.

The runtime adds reserved correlation and protocol metadata
defined by the contract.

Outgoing reserved metadata must not collide with public
application parameter names.

For the initial versioned application envelope:

- Requests use `action` and `data`.
- Request correlation may use `data.requestId`.
- Application responses use contract-defined response metadata.
- Reply correlation may use `meta.requestId`.
- Events use contract-defined discriminators and schema versions.

Successful component responses are defined by the application.

Native dispatcher errors use a separate recognized error format.

The profile must preserve the semantics described in the
websocket-client architecture documentation.

Do not require contracts to include Void Universe business
operations or concepts.

## 19. Contract extensions

Use standard AsyncAPI constructs wherever possible.

Use minimal `x-osumi-*` extensions only when required to describe
information that cannot be expressed unambiguously through
the supported standard constructs.

Possible extension responsibilities include:

- Communication profile selection.
- Application-level discriminators.
- Reserved metadata mappings.
- Protocol version information.
- Public parameter extraction rules.

The exact extension names and accepted values will be specified
during L05.

Extension definitions must be documented and versioned.

Reject unsupported semantic extensions rather than silently
ignoring information required for correct generation.

Do not introduce a parallel contract language when an equivalent
standard AsyncAPI construct exists.

## 20. Normalized contract model

All code generators consume a normalized internal contract model.

The model contains the information required by generation, including:

- Contract identity and version.
- Selected server information.
- Selected communication profile.
- Normalized schema definitions.
- Stable schema identities.
- Request operations.
- Notification operations.
- Event definitions.
- Request and reply correlation metadata.
- Public parameter definitions.
- Message discriminators and versions.
- Validation requirements.
- Resolved TypeScript names.

Normalized contract objects must not depend on mutable parser
model instances.

Avoid passing parser-specific objects directly to code templates.

The normalized representation preserves validation semantics.

Normalization must not silently remove schema restrictions.

The internal representation may contain protocol-specific
structures where communication semantics differ.

## 21. Schema dialect support

The initial schema implementation targets the supported
AsyncAPI schema vocabulary compatible with JSON Schema
Draft 7 processing.

AsyncAPI-specific schema semantics must be normalized explicitly
where required.

Do not assume that every AsyncAPI Schema Object can be passed
unchanged to Ajv.

Other schema dialects and `schemaFormat` values require
explicit support and validation.

External schema formats such as Avro and Protocol Buffers are
outside the initial scope.

A versioned support matrix will identify:

- Supported keywords.
- Supported formats.
- Supported reference patterns.
- Supported combinations.
- Unsupported or restricted constructions.

Unknown validation semantics must not be silently ignored.

## 22. TypeScript model generation

Generate models from supported normalized schemas.

The initial target includes:

| Schema concept     | TypeScript representation         |
| ------------------ | --------------------------------- |
| String             | `string`                          |
| Integer            | `number`, with runtime validation |
| Number             | `number`, with runtime validation |
| Boolean            | `boolean`                         |
| Null               | `null`                            |
| Array              | Typed array                       |
| Object             | Interface or object type          |
| Enum               | Literal union where appropriate   |
| Reusable reference | Named model reference             |

Use `unknown` for intentionally unconstrained values.

Do not generate `any` as a fallback for unsupported schemas.

Preserve reusable model identities instead of unnecessarily
duplicating equivalent referenced definitions.

Model declarations must compile with strict TypeScript settings.

TypeScript models describe static types but do not replace
runtime validation.

## 23. Required, optional and nullable properties

Requiredness and nullability are independent concepts.

For example:

```typescript
interface Example {
  id: string;
  description?: string;
  avatarUrl: string | null;
  metadata?: Record<string, unknown> | null;
}
```

The example represents:

- A required non-null identifier.
- An optional non-null description.
- A required nullable avatar URL.
- An optional nullable metadata property.

Do not infer optionality from nullability.

Do not infer nullability from optionality.

Do not silently treat missing values and explicit null values
as equivalent.

Generated declarations and validators must preserve these
distinctions.

## 24. Object properties and additional properties

Preserve original JSON property names.

Do not rename protocol fields merely to obtain convenient
TypeScript identifiers.

Use quoted property names when required by TypeScript syntax.

Preserve the contract semantics of `additionalProperties`.

Closed object validation must reject unknown properties.

Open object validation must accept only additional values
allowed by the applicable schema.

TypeScript object types do not guarantee exact runtime object
shape validation.

If an additional-property schema cannot be represented safely
in TypeScript, reject the unsupported construction or provide
an explicitly documented supported representation.

Do not widen object contracts silently.

## 25. Composed schemas

Support suitable combinations of:

- `anyOf`.
- `oneOf`.
- `allOf`.
- Conditional negation through supported `not` constraints.
- Local schema references.

An `anyOf` or `oneOf` may generate a TypeScript union when
compatible with the supported schema semantics.

TypeScript unions do not enforce the exactly-one-match
requirement of `oneOf`.

Runtime validators must enforce the original distinction.

Do not naively merge `allOf` object definitions if doing so
changes additional-property or required-property semantics.

A runtime-only restriction may be supported when its static
representation and limitations are explicitly documented.

Reject compositions that cannot be represented safely.

## 26. Exact numeric representation

JSON integer schemas represented as JavaScript numbers must
respect the supported safe integer policy.

Do not generate JavaScript `bigint` directly as a JSON
wire representation.

Exact BIGINT identifiers and DECIMAL values are transported
as strings when defined that way by the contract.

Runtime validators must preserve the required lexical format,
range and precision restrictions.

A regular expression alone does not necessarily validate the
numeric range of an exact integer or decimal string.

Ordinary non-integer numbers follow JavaScript numeric
semantics where the contract permits them.

Do not coerce strings to numbers as part of validation.

The generator and runtime must agree on numeric restrictions.

## 27. Date and format support

Date and date-time values remain strings unless a contract
explicitly defines another representation.

Generated validators enforce supported formats.

Do not convert incoming strings into JavaScript `Date` objects
automatically.

A general date-time format must not be treated as equivalent to
an application-specific canonical UTC representation without
additional validation.

Unknown or unsupported validation formats must produce an
explicit generator diagnostic.

The supported format list and any stricter canonical formats
will be defined and tested during L06.

## 28. Naming strategy

Generated TypeScript names are derived deterministically from
contract identities and operation identifiers.

The initial conventions include:

- PascalCase for model and class names.
- camelCase for operation methods.
- camelCase with a `$` suffix for event observables.
- kebab-case for generated directories and filenames.

Preserve original wire-level identifiers separately.

Validate the explicit client name before deriving filenames
or identifiers.

Normalize communication profile suffixes without duplication.

For example, the name `void-websocket` must not produce a
`void-websocket-websocket` output directory.

Do not introduce arbitrary numeric suffixes to hide ambiguous
public API collisions.

## 29. Collision detection

Detect collisions before generating or writing output.

Collision detection includes:

- Model names.
- Operation method names.
- Event property names.
- Service names.
- Configuration tokens.
- Reserved lifecycle method names.
- Imported identifiers.
- Module filenames.
- Case-insensitive filesystem names.
- Normalized output directories.

Protocol metadata fields must not collide with consumer
parameters.

Reject invalid or ambiguous names with actionable diagnostics.

Contract-controlled names must not introduce path traversal
or arbitrary executable TypeScript source.

Use safe source generation and escaping for strings, identifiers
and property names.

## 30. Runtime validator generation

Use Ajv for the supported normalized schema vocabulary.

Evaluate and implement standalone validator generation.

Use `ajv-formats` for supported standard formats where
appropriate.

Use esbuild to assemble validator helper code when necessary.

Generated validators must not require the consumer to:

- Parse AsyncAPI documents.
- Compile JSON schemas at runtime.
- Execute dynamically generated source.
- Install an AsyncAPI parser for browser execution.

The validator implementation must be compatible with a
restrictive browser Content Security Policy.

This requirement must be demonstrated through real browser
testing, not inferred from dependency selection.

## 31. Validator behavior

Runtime validators must:

- Validate unknown input.
- Preserve the original value.
- Reject unsupported or invalid values.
- Return the runtime validation result expected by the client.
- Provide useful and bounded validation issues.
- Preserve static and runtime schema semantics.

Do not enable:

- Type coercion.
- Silent default insertion.
- Automatic additional-property removal.

Avoid exposing arbitrary raw validation input in errors.

Evaluate regular expression safety and validation complexity
during contract processing and adversarial testing.

Validator compilation failures must stop generation before
destination writes.

## 32. Standalone validator packaging

Generated validator source may depend on small helper
implementations required by Ajv standalone output.

The generator must account for these dependencies explicitly.

Do not assume that standalone output is automatically
dependency-free.

The preferred implementation isolates required helper code
from the schema compiler and parser.

The exact packaging approach will be demonstrated during L06.

Generated validator modules and their TypeScript interfaces
must compile in real Angular consumers.

Measure generated validator size and execution cost.

Avoid compiling the same reusable validator unnecessarily.

## 33. Runtime contract descriptors

Generate contract descriptors compatible with
`@osumi/websocket-client`.

Descriptors include the information needed by the runtime
to validate and process supported operations and messages.

The generated descriptor layer must not duplicate the
runtime's connection or request management.

The generator produces descriptors for:

- Requests.
- Notifications.
- Events.
- Supported response variants.
- Contract identity and version.
- Required protocol metadata.

The browser receives executable validators and normalized
metadata, not a document requiring runtime AsyncAPI parsing.

## 34. Angular service generation

Generate Angular services that delegate to the runtime's
RxJS integration.

For Angular 21, use:

```typescript
@Injectable({ providedIn: 'root' })
```

For Angular 22, use:

```typescript
@Service()
```

The default target is Angular 22.

Angular 21 output is selected using `--angular21`.

Generated services must compile and execute in actual
applications using their respective Angular versions.

Do not introduce a separate Angular runtime dependency
inside the framework-independent WebSocket core.

## 35. Angular dependency injection and configuration

Generated services obtain configuration through Angular
dependency injection.

Generate a typed configuration contract and an appropriate
provider helper.

For example:

    provideMessagingWebSocket(...)

The configuration mechanism supports runtime connection
parameters without hardcoding application environments.

Do not import consumer-specific environment files.

Capture required injected dependencies within a valid
Angular injection context.

An asynchronous URL provider may subsequently use the
captured dependencies.

Do not depend on calling `inject()` from an arbitrary
asynchronous callback.

Root services own their runtime instances unless explicitly
configured otherwise.

Explicit additional injector scopes may create independent
instances.

Multiple components using the same service instance reuse
its logical connection.

Service construction does not automatically connect.

Use Angular lifecycle ownership facilities, including
`DestroyRef`, where appropriate to release owned resources.

## 36. Generated application methods

Request operations expose typed public parameters and return
cold observables.

Example intended API:

```typescript
getRoom(
  params: GetRoomParams,
): Observable<DeepReadonly<GetRoomResponse>>;
```

Each subscription represents a new request.

Request options may expose supported local timeout and
cancellation settings.

Operations without public parameters do not require consumers
to construct an empty request-parameter object.

Notification methods delegate to the runtime notification API.

Server event streams are exposed as typed observable properties.

Example:

```typescript
readonly messageCreated$: Observable<
  DeepReadonly<MessageCreatedEvent>
>;
```

Generated methods do not manually maintain pending requests,
timers, correlations or transport listeners.

Do not expose unrestricted access to the underlying internal
transport merely for convenience.

## 37. Generated lifecycle API

Generated services expose appropriate lifecycle operations
and state observables.

The intended operations include:

- Connect.
- Disconnect.
- Reconnect.
- Dispose, where ownership requires it.
- Observe connection state.
- Observe readiness.
- Observe supported diagnostics.

The generated service does not maintain a second connection
state machine.

Application authentication, subscription recovery and REST
reconciliation remain responsibilities of the consumer.

## 38. Generated output structure

The intended JSON profile output for the client name
`messaging` is:

```text
messaging-websocket/
├── messaging-websocket.service.ts
├── messaging-websocket.config.ts
├── messaging-websocket.models.ts
├── messaging-websocket.events.ts
├── messaging-websocket.validators.ts
├── messaging-websocket.contract.ts
└── generation-manifest.json
```

Additional validator helper modules may be introduced if
required by the validated standalone packaging strategy.

The corresponding STOMP profile uses an appropriate
STOMP-specific directory and filename convention.

The final output structure is confirmed during L07.

Generated files use explicit TypeScript types.

Generated files follow the agreed Osumi export conventions.

Generated modules use relative imports for internal generated
files rather than assuming application-specific path aliases.

Generated files contain a stable notice identifying their
generated nature.

Do not include variable generation timestamps.

## 39. Generation plan

Build the complete intended generation result before making
destination changes.

The generation plan contains:

- Intended destination directory.
- Generated relative file paths.
- Complete generated file contents.
- Expected file hashes.
- Generation manifest contents.
- Existing file ownership information.
- Required file additions or replacements.
- Eligible stale generated files.
- Any detected conflicts.

Validate the complete plan.

No destination files are modified if contract processing,
model generation or validator compilation fails.

## 40. Deterministic generation

Identical contract bytes, generation options and compatible
tool versions must produce identical output.

Generation must not depend on:

- Current timestamps.
- Machine-specific absolute input paths.
- Machine-specific absolute destination paths.
- Filesystem enumeration order.
- Random identifiers.
- Locale-dependent sorting.
- Platform-specific line endings.

Use stable ordering and UTF-8 output with LF line endings.

Avoid changes caused exclusively by object traversal order.

Normalize the ordering of generated model declarations,
imports and manifest information where safe.

Do not reorder schema constructs when their order carries
meaning relevant to generation or validation.

Toolchain versions are part of reproducibility.

Dependency resolution and transitive tool versions must be
considered before claiming reproducible results between
independent installations.

## 41. Generation manifest

Generate a versioned manifest describing the generation result.

The intended metadata includes:

- Manifest format version.
- Generator package version.
- Compatible runtime version range.
- AsyncAPI specification version.
- Contract name and version.
- Selected server.
- Communication profile.
- Angular generation target.
- Normalized generation options.
- Original contract SHA-256 hash.
- Relevant generator tool versions.
- Generated file paths and their content hashes.
- Explicit reproducible source revision, when available.

The manifest must not contain credentials or sensitive
source URL components.

Do not include absolute machine-specific paths.

A mutable source URL is not sufficient to guarantee future
reproduction of the same contract bytes.

The manifest records hashes of the owned generated files.

The manifest does not include a recursive hash of itself.

Its expected contents are compared separately during
check-only execution.

A manifest is ownership and reproducibility metadata,
not a cryptographic signature of filesystem authorization.

## 42. File ownership

Generated file management is based on the validated manifest
and the known generator output structure.

A file is not considered safe to overwrite merely because
its name resembles a generated filename.

Verify the expected ownership and previous file hashes
before replacing or deleting existing generated files.

Protect:

- Unrelated manually maintained files.
- Manually edited generated files.
- Files outside the generated destination.
- Files with conflicting ownership.
- Files associated with malformed or unsupported manifests.

A missing manifest must not authorize overwriting existing
files.

A generated-file comment alone is not sufficient ownership
evidence.

Fail safely when ownership cannot be established.

## 43. Stale generated files

A previous manifest may identify files that are no longer
required by a new generation.

Only eligible owned files may be removed.

Verify that stale files have not been manually modified.

Do not delete unrelated contents from the destination directory.

Report ownership or modification conflicts before writing.

Do not recursively remove a destination directory containing
manual files merely to simplify generation.

## 44. Filesystem safety

Validate all generated relative paths.

Reject:

- Absolute generated paths.
- Path traversal.
- Invalid filename components.
- Ambiguous case-insensitive paths.
- Unsafe symbolic link traversal.
- Paths outside the intended destination.

Treat existing manifests as untrusted input.

Never allow a manifest to grant arbitrary filesystem write
or deletion permissions.

Validate destination paths and relevant filesystem state
before applying changes.

Consider concurrent modifications during generation.

If the destination has changed unexpectedly, fail safely.

Use staging and rollback where appropriate.

The implementation must avoid partial output after normal,
handled generation failures.

Do not promise a portable atomic transaction across multiple
files or complete recovery after process termination, operating
system failure or power loss.

## 45. Check-only execution

The `--check` option builds the same expected generation
result used by normal generation.

It compares the expected files and manifest with existing output.

Detect:

- Missing generated files.
- Outdated generated files.
- Modified generated files.
- Stale owned generated files.
- Manifest mismatches.
- Destination ownership conflicts.

Return a non-zero exit status if the output is not current.

Do not create directories, rewrite files, update the manifest
or remove stale files in check-only mode.

Do not modify unrelated manual files.

Check-only mode must never silently repair generated output.

## 46. Error reporting and diagnostics

Define typed internal errors for the relevant generation phases.

Distinguish at least:

- CLI configuration errors.
- Source loading errors.
- Invalid JSON errors.
- AsyncAPI validation errors.
- Unsupported specification constructs.
- Reference resolution errors.
- Schema generation errors.
- Validator compilation errors.
- Identifier collisions.
- File ownership conflicts.
- Filesystem errors.
- Outdated generation results.

Diagnostics should identify relevant operations, messages
or document paths.

Do not include complete private input documents or
credentials in diagnostic output.

Do not report successful generation when only a subset
of files was produced.

## 47. Runtime compatibility strategy

The generator and runtime have independent package versions.

Generated code declares the compatible runtime version
range through generation metadata.

Document the supported combinations for published versions.

A generator release does not automatically require a runtime
release if its supported public runtime API has not changed.

Changes to runtime descriptor interfaces must be coordinated
between both projects.

During development, validate generated consumers using local
npm tarballs of the actual packages.

Do not depend on an Angular application's access to
workspace-local source aliases.

## 48. Independent messaging example

Use an independent messaging domain for initial examples
and integration tests.

The JSON example may contain:

- Users.
- Rooms.
- Messages.
- Room membership.
- Message pagination.
- Typing notifications.
- System notices.
- Application errors.

The example should exercise:

- Reusable schemas.
- Nested objects.
- Required and optional properties.
- Nullable properties.
- Enumerations.
- Exact string identifiers.
- Request-response operations.
- Server-generated events.
- Correlated native errors.
- Uncorrelated native errors.

The intended initial example contract is:

    examples/messaging/asyncapi.json

The example remains independent of Void Universe.

Its initial executable contract will be created and validated
during L05.

Real Osumi Framework integration will be completed during L08.

## 49. STOMP contract generation

The STOMP profile is introduced during L10.

It will define how supported AsyncAPI operations and channels
map to STOMP destinations and protocol operations.

The profile must address:

- Typed publication methods.
- Typed subscription interfaces.
- Supported destination metadata.
- Required connection configuration.
- Message validation.
- Supported acknowledgement behavior.
- Subscription recovery policies.
- Broker-specific restrictions.

Do not treat broker receipts as application request replies.

Do not imply that a STOMP destination always has the same
queue or topic semantics across all brokers.

The supported contract representation depends on the selected
runtime design and will be validated against a real Artemis
environment during L11.

Do not require access to an internal company broker.

Native AMQP support is outside the initial stable release scope.

## 50. Implementation allocation

| Block | Generator responsibilities                     |
| ----- | ---------------------------------------------- |
| L05   | Loading, parser, profiles and normalized model |
| L06   | Model generation and standalone validators     |
| L07   | Angular, CLI, manifest and filesystem safety   |
| L08   | Real Osumi Framework integration               |
| L10   | STOMP contract and service generation          |
| L11   | Real Artemis integration                       |
| L12   | Adversarial testing and performance            |
| L13   | Documentation, examples and package validation |
| L14   | Publication and smoke tests                    |

Implementation must proceed incrementally.

Each block verifies the behavior actually introduced by that
block rather than claiming completion of future capabilities.

## 51. References

- [Development plan](development-plan.md)
- [Shared architecture decisions](decisions.md)
- [Validation log](validation-log.md)
- [websocket-client architecture](https://github.com/osumionline/websocket-client/blob/main/docs/architecture.md)
- [swagger-to-angular](https://github.com/osumionline/swagger-to-angular)
- [AsyncAPI 3.1.0 specification](https://www.asyncapi.com/docs/reference/specification/v3.1.0)
- [AsyncAPI parser](https://github.com/asyncapi/parser-js)
- [Ajv standalone validation](https://ajv.js.org/standalone.html)
- [Void Universe development plan](https://github.com/igorosabel/Void/blob/main/docs/technical/asyncapi-to-angular-development-plan.md)
