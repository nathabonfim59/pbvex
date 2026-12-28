# @pbvex/protocol

What the packages and the server say to each other. Apps rarely need it.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Interfaces

### OpaqueIdEnvelope

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-keyid"></a> `keyId` | `bigint` |
| <a id="property-mac"></a> `mac` | `Uint8Array` |
| <a id="property-namespace"></a> `namespace` | `string` |
| <a id="property-raw"></a> `raw` | `string` |
| <a id="property-table"></a> `table` | `string` |
| <a id="property-version"></a> `version` | `1` \| `2` |

***

### ParsedContentType

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-mediatype"></a> `mediaType` | `string` |
| <a id="property-parameters"></a> `parameters` | `Map`\<`string`, `string`\> |
| <a id="property-subtype"></a> `subtype` | `string` |
| <a id="property-type"></a> `type` | `string` |

## Type Aliases

### ArgsAndOptions

```ts
type ArgsAndOptions<FuncRef, Options> = IsAny<FunctionArgs<FuncRef>> extends true ? [any, Options] : IsEmptyArgs<FunctionArgs<FuncRef>> extends true ? [Options] : object extends FunctionArgs<FuncRef> ? [FunctionArgs<FuncRef>, Options] : [FunctionArgs<FuncRef>, Options];
```

Tuple of function args and call options for typed overloads.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `FuncRef` *extends* [`FunctionReference`](#functionreference)\<`any`, `any`, `any`, `any`\> | - |
| `Options` | `Record`\<`string`, `never`\> |

***

### ComponentDefinition

```ts
type ComponentDefinition = Readonly<{
  args?: ValidatorDescriptor;
  componentId: string;
  dependencies?: string[];
  env?: Record<string, EnvArgDescriptor>;
  moduleHashes?: Record<string, string>;
  modulePaths: string[];
  schema?: SchemaDescriptor;
}>;
```

***

### ComponentGraph

```ts
type ComponentGraph = Readonly<{
  definitions: ComponentDefinition[];
  mounts: ComponentMount[];
}>;
```

***

### ComponentMount

```ts
type ComponentMount = Readonly<{
  args?: JSONValue;
  children?: ComponentMount[];
  componentId: string;
  name: string;
}>;
```

***

### CronJobDescriptor

```ts
type CronJobDescriptor = Readonly<{
  args: JSONValue;
  functionName: string;
  name: string;
  schedule: string;
}>;
```

***

### Deployment

```ts
type Deployment = Readonly<{
  activatedAt?: string;
  active: boolean;
  bundle: DeploymentBundle;
  createdAt: string;
  deploymentId: string;
  manifest: DeploymentManifest;
}>;
```

***

### DeploymentActivateRequest

```ts
type DeploymentActivateRequest = Readonly<{
  atomic: boolean;
}>;
```

***

### DeploymentActivateResponse

```ts
type DeploymentActivateResponse = Readonly<{
  activatedAt: string;
  deploymentId: string;
  previousDeploymentId?: string;
  warnings?: MigrationWarning[];
}>;
```

***

### DeploymentBundle

```ts
type DeploymentBundle = Readonly<{
  js: string;
  sha256: string;
  size: number;
}>;
```

***

### DeploymentConfig

```ts
type DeploymentConfig = Readonly<{
  defaultRequestTimeoutMs: number;
  httpPathPrefix: string;
  maxFunctionArgsBytes: number;
  maxReturnValueBytes: number;
  maxUploadBytes: number;
  realtimePath: string;
}>;
```

***

### DeploymentListResponse

```ts
type DeploymentListResponse = Readonly<{
  deployments: Deployment[];
}>;
```

***

### DeploymentManifest

```ts
type DeploymentManifest = Readonly<{
  components?: ComponentGraph;
  config?: Partial<DeploymentConfig>;
  cronJobs?: CronJobDescriptor[];
  deploymentId: string;
  emailTemplates?: EmailTemplateManifest;
  functions?: FunctionDescriptor[];
  migrations?: MigrationDescriptor[];
  protocolVersion: DeploymentProtocolVersion;
  schema?: SchemaDescriptor;
}>;
```

***

### DeploymentProtocolVersion

```ts
type DeploymentProtocolVersion = "v1";
```

***

### DeploymentRollbackResponse

```ts
type DeploymentRollbackResponse = Readonly<{
  deploymentId: string;
  restoredDeploymentId?: string;
  rolledBackAt: string;
}>;
```

***

### DeploymentUploadRequest

```ts
type DeploymentUploadRequest = Readonly<{
  bundle: string;
  manifest: DeploymentManifest;
  modules?: ModuleSource[];
  sha256: string;
  size: number;
}>;
```

***

### DeploymentUploadResponse

```ts
type DeploymentUploadResponse = Readonly<{
  acceptedAt: string;
  bundleHash: string;
  deploymentId: string;
}>;
```

***

### EmailTemplate

```ts
type EmailTemplate = Readonly<{
  html?: string;
  name: string;
  subject: string;
  text?: string;
}>;
```

***

### EmailTemplateManifest

```ts
type EmailTemplateManifest = Readonly<{
  entries: EmailTemplate[];
  sha256: string;
}>;
```

***

### EmptyObject

```ts
type EmptyObject = Record<string, never>;
```

***

### EnvArgDescriptor

```ts
type EnvArgDescriptor = Readonly<{
  name?: string;
  type: "value" | "envVar";
  value?: string;
}>;
```

***

### ErrorCode

```ts
type ErrorCode = 
  | "bad_request"
  | "invalid_manifest"
  | "invalid_function"
  | "bundle_not_found"
  | "bundle_hash_mismatch"
  | "activation_failed"
  | "not_found"
  | "unauthorized"
  | "forbidden"
  | "conflict"
  | "upload_expired"
  | "upload_consumed"
  | "upload_pending"
  | "upload_too_large"
  | "invalid_content"
  | "storage_full"
  | "internal";
```

***

### FunctionArgs

```ts
type FunctionArgs<FuncRef> = FuncRef extends FunctionReference<any, infer Args, any, any> ? Args : never;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `FuncRef` *extends* [`FunctionReference`](#functionreference)\<`any`, `any`, `any`, `any`\> |

***

### FunctionDescriptor

```ts
type FunctionDescriptor = Readonly<{
  args?: JSONValue;
  exportName: "default" | string;
  modulePath: string;
  name: string;
  returns?: JSONValue;
  route?: FunctionRoute;
  type: FunctionType;
  visibility: FunctionVisibility;
}>;
```

***

### FunctionReference

```ts
type FunctionReference<Type, Args, Return, Visibility> = object & NoArgsDiscriminator<Args>;
```

A shared reference to a registered PBVex function.

#### Type Declaration

##### \_\_args?

```ts
optional __args?: Args;
```

##### \_\_return?

```ts
optional __return?: Return;
```

##### \_path

```ts
_path: string;
```

##### \_type

```ts
_type: Type;
```

##### \_visibility

```ts
_visibility: Visibility;
```

#### Type Parameters

| Type Parameter | Default type | Description |
| ------ | ------ | ------ |
| `Type` *extends* [`FunctionType`](#functiontype) | - | The function kind (`query`, `mutation`, `action`, `httpAction`). |
| `Args` | `any` | The (object) arguments to the function. |
| `Return` | `any` | The return type of the function. |
| `Visibility` *extends* [`FunctionVisibility`](#functionvisibility) | `"public"` | Whether the function is `public` or `internal`. |

***

### FunctionReturnType

```ts
type FunctionReturnType<FuncRef> = FuncRef extends FunctionReference<any, any, infer Return, any> ? Return : never;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `FuncRef` *extends* [`FunctionReference`](#functionreference)\<`any`, `any`, `any`, `any`\> |

***

### FunctionRoute

```ts
type FunctionRoute = Readonly<{
  method: string;
  path?: string;
  pathPrefix?: string;
}>;
```

***

### FunctionType

```ts
type FunctionType = "query" | "mutation" | "action" | "httpAction";
```

***

### FunctionVisibility

```ts
type FunctionVisibility = "public" | "internal";
```

***

### HttpEnvelope

```ts
type HttpEnvelope = Readonly<{
  body?: JSONValue;
  headers?: Record<string, string>;
  method: HttpMethod;
  path: string;
  query?: Record<string, string | string[]>;
}>;
```

***

### HttpMethod

```ts
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
```

***

### HttpResponse

```ts
type HttpResponse = Readonly<{
  body: JSONValue | null;
  headers?: Record<string, string>;
  status: number;
}>;
```

***

### Id

```ts
type Id<TableName> = string & object;
```

#### Type Declaration

##### \_\_table

```ts
__table: TableName;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TableName` *extends* `string` | `string` |

***

### IndexDescriptor

```ts
type IndexDescriptor = Readonly<{
  fields: string[];
  name: string;
}>;
```

***

### JSONObject

```ts
type JSONObject = object;
```

#### Index Signature

```ts
[key: string]: JSONValue
```

***

### JSONValue

```ts
type JSONValue = 
  | null
  | boolean
  | number
  | string
  | JSONValue[]
  | {
[key: string]: JSONValue;
};
```

***

### MigrationDescriptor

```ts
type MigrationDescriptor = Readonly<{
  checksum: string;
  exportName: "default" | string;
  from: ValidatorDescriptor;
  id: string;
  mode: "transactional";
  modulePath: string;
  reversibility: "reversible";
  sourceSchemaHash: string;
  table: string;
  targetSchemaHash: string;
  to: ValidatorDescriptor;
}>;
```

***

### MigrationWarning

```ts
type MigrationWarning = Readonly<{
  byteLimit: number;
  code: "transactional_migration_utilization";
  estimatedBytes: number;
  rowLimit: number;
  rows: number;
  utilizationPercent: number;
}>;
```

***

### ModuleSource

```ts
type ModuleSource = Readonly<{
  bytes: string;
  path: string;
}>;
```

***

### OptionalRestArgs

```ts
type OptionalRestArgs<FuncRef> = IsAny<FunctionArgs<FuncRef>> extends true ? [any] : [FunctionArgs<FuncRef>] extends [undefined | void] ? [] : FunctionArgs<FuncRef> extends EmptyObject ? [EmptyObject] : object extends FunctionArgs<FuncRef> ? [FunctionArgs<FuncRef>] : [FunctionArgs<FuncRef>];
```

Tuple of arguments for a FunctionReference suitable for a rest parameter.

- void/undefined args take no slot.
- Empty/all-optional object args may be omitted or supplied as an object.
- Required args must be supplied exactly once.

#### Type Parameters

| Type Parameter |
| ------ |
| `FuncRef` *extends* [`FunctionReference`](#functionreference)\<`any`, `any`, `any`, `any`\> |

***

### PbvexValue

```ts
type PbvexValue = 
  | null
  | boolean
  | number
  | bigint
  | string
  | ArrayBuffer
  | Id
  | PbvexValue[]
  | {
[key: string]: PbvexValue | undefined;
};
```

***

### RealtimeEnvelope

```ts
type RealtimeEnvelope = Readonly<{
  args?: JSONValue;
  id: string;
  maxEventSize?: number;
  op: RealtimeOp;
  path?: string;
  payload?: JSONValue;
}>;
```

***

### RealtimeOp

```ts
type RealtimeOp = "message" | "subscribe" | "unsubscribe" | "ping" | "pong" | "session";
```

***

### SchemaDescriptor

```ts
type SchemaDescriptor = Readonly<{
  tables: TableDescriptor[];
}>;
```

***

### SseEnvelope

```ts
type SseEnvelope = Readonly<{
  data: RealtimeEnvelope;
  event?: string;
  id?: string;
}>;
```

***

### StorageFileMetadata

```ts
type StorageFileMetadata = Readonly<{
  contentType: string;
  createdBy: string;
  extension: string;
  filename: string;
  kind: "file";
  sha256: string;
  size: number;
  storageId: StorageId;
}>;
```

***

### StorageId

```ts
type StorageId = string & object;
```

Opaque identifier returned by the PBVex storage upload endpoint.

#### Type Declaration

##### \[storageIdBrand\]

```ts
readonly [storageIdBrand]: "StorageId";
```

***

### StorageImageMetadata

```ts
type StorageImageMetadata = Omit<StorageFileMetadata, "kind"> & Readonly<{
  height: number;
  kind: "image";
  thumbs: readonly string[];
  width: number;
}>;
```

***

### StorageUploadResponse

```ts
type StorageUploadResponse = Readonly<{
  metadata?:   | StorageFileMetadata
     | StorageImageMetadata;
  storageId: StorageId;
}>;
```

***

### StructuredError

```ts
type StructuredError = Readonly<{
  code: ErrorCode;
  data?: JSONValue;
  details?: unknown[];
  error: true;
  message: string;
  requestId?: string;
}>;
```

***

### TableDescriptor

```ts
type TableDescriptor = Readonly<{
  fields: Record<string, JSONValue>;
  indexes?: IndexDescriptor[];
  tableName: string;
}>;
```

***

### ValidatorDescriptor

```ts
type ValidatorDescriptor = JSONValue;
```

## Variables

### DEFAULT\_CONFIG

```ts
const DEFAULT_CONFIG: DeploymentConfig;
```

***

### ERROR\_CODES

```ts
const ERROR_CODES: readonly ["bad_request", "invalid_manifest", "invalid_function", "bundle_not_found", "bundle_hash_mismatch", "activation_failed", "not_found", "unauthorized", "forbidden", "conflict", "upload_expired", "upload_consumed", "upload_pending", "upload_too_large", "invalid_content", "storage_full", "internal"];
```

***

### MAX\_ACTIVATION\_WARNINGS

```ts
const MAX_ACTIVATION_WARNINGS: 1 = 1;
```

***

### MAX\_ARRAY\_SIZE

```ts
const MAX_ARRAY_SIZE: 1024 = 1024;
```

***

### MAX\_BUDGET\_BYTES

```ts
const MAX_BUDGET_BYTES: number;
```

***

### MAX\_BUDGET\_NODES

```ts
const MAX_BUDGET_NODES: number;
```

***

### MAX\_DEPLOYMENT\_UPLOAD\_BYTES

```ts
const MAX_DEPLOYMENT_UPLOAD_BYTES: number;
```

***

### MAX\_FIELD\_LENGTH

```ts
const MAX_FIELD_LENGTH: 1024 = 1024;
```

***

### MAX\_FUNCTION\_ARGS\_BYTES

```ts
const MAX_FUNCTION_ARGS_BYTES: number = DEFAULT_CONFIG.maxFunctionArgsBytes;
```

***

### MAX\_FUNCTION\_ARGS\_LIMIT

```ts
const MAX_FUNCTION_ARGS_LIMIT: number;
```

***

### MAX\_IDENTIFIER\_LENGTH

```ts
const MAX_IDENTIFIER_LENGTH: 1024 = 1024;
```

***

### MAX\_MAP\_SIZE

```ts
const MAX_MAP_SIZE: 1024 = 1024;
```

***

### MAX\_PATH\_LENGTH

```ts
const MAX_PATH_LENGTH: 4096 = 4096;
```

***

### MAX\_REALTIME\_ARGS\_BYTES

```ts
const MAX_REALTIME_ARGS_BYTES: number = MAX_FUNCTION_ARGS_BYTES;
```

***

### MAX\_REALTIME\_BODY\_BYTES

```ts
const MAX_REALTIME_BODY_BYTES: number;
```

***

### MAX\_REQUEST\_TIMEOUT\_MS

```ts
const MAX_REQUEST_TIMEOUT_MS: number = DEFAULT_CONFIG.defaultRequestTimeoutMs;
```

***

### MAX\_RESPONSE\_BODY\_BYTES

```ts
const MAX_RESPONSE_BODY_BYTES: number;
```

***

### MAX\_RETURN\_VALUE\_BYTES

```ts
const MAX_RETURN_VALUE_BYTES: number = DEFAULT_CONFIG.maxReturnValueBytes;
```

***

### MAX\_RETURN\_VALUE\_LIMIT

```ts
const MAX_RETURN_VALUE_LIMIT: number;
```

***

### MAX\_SSE\_EVENT\_DATA\_LENGTH

```ts
const MAX_SSE_EVENT_DATA_LENGTH: number;
```

***

### MAX\_SSE\_LINE\_LENGTH

```ts
const MAX_SSE_LINE_LENGTH: number;
```

***

### MAX\_UNION\_BRANCHES

```ts
const MAX_UNION_BRANCHES: 64 = 64;
```

***

### MAX\_UPLOAD\_BYTES

```ts
const MAX_UPLOAD_BYTES: number = DEFAULT_CONFIG.maxUploadBytes;
```

***

### MAX\_VALUE\_DEPTH

```ts
const MAX_VALUE_DEPTH: 128 = 128;
```

***

### SHA256\_HEX\_LENGTH

```ts
const SHA256_HEX_LENGTH: 64 = 64;
```

## Functions

### authenticateComponentIds()

```ts
function authenticateComponentIds(graph, bundleSha): Promise<void>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `graph` | \| `Readonly`\<\{ `definitions`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `componentId`: `string`; `dependencies?`: `string`[]; `env?`: `Record`\<`string`, `Readonly`\<\{ `name?`: ... \| ...; `type`: ... \| ...; `value?`: ... \| ...; \}\>\>; `moduleHashes?`: `Record`\<`string`, `string`\>; `modulePaths`: `string`[]; `schema?`: `Readonly`\<\{ `tables`: `Readonly`\<...\>[]; \}\>; \}\>[]; `mounts`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `children?`: Readonly\<\{ name: string; componentId: string; args?: JSONValue \| undefined; children?: Readonly\<...\>\[\] \| undefined; \}\>\[\]; `componentId`: `string`; `name`: `string`; \}\>[]; \}\> \| `undefined` |
| `bundleSha` | `string` |

#### Returns

`Promise`\<`void`\>

***

### authenticateComponentIdsSync()

```ts
function authenticateComponentIdsSync(graph, bundleSha): void;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `graph` | \| `Readonly`\<\{ `definitions`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `componentId`: `string`; `dependencies?`: `string`[]; `env?`: `Record`\<`string`, `Readonly`\<\{ `name?`: ... \| ...; `type`: ... \| ...; `value?`: ... \| ...; \}\>\>; `moduleHashes?`: `Record`\<`string`, `string`\>; `modulePaths`: `string`[]; `schema?`: `Readonly`\<\{ `tables`: `Readonly`\<...\>[]; \}\>; \}\>[]; `mounts`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `children?`: Readonly\<\{ name: string; componentId: string; args?: JSONValue \| undefined; children?: Readonly\<...\>\[\] \| undefined; \}\>\[\]; `componentId`: `string`; `name`: `string`; \}\>[]; \}\> \| `undefined` |
| `bundleSha` | `string` |

#### Returns

`void`

***

### canonicalHash()

```ts
function canonicalHash(value): Promise<string>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`JSONValue`](#jsonvalue) |

#### Returns

`Promise`\<`string`\>

***

### canonicalHashSync()

```ts
function canonicalHashSync(value): string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`JSONValue`](#jsonvalue) |

#### Returns

`string`

***

### canonicalJson()

```ts
function canonicalJson(value): string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`JSONValue`](#jsonvalue) |

#### Returns

`string`

***

### computeComponentId()

```ts
function computeComponentId(definition, bundleSha): Promise<string>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `definition` | [`ComponentDefinition`](#componentdefinition) |
| `bundleSha` | `string` |

#### Returns

`Promise`\<`string`\>

***

### decodeId()

```ts
function decodeId(value): object;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

#### Returns

`object`

##### namespace

```ts
namespace: string;
```

##### ok

```ts
ok: boolean;
```

##### raw

```ts
raw: string;
```

##### table

```ts
table: string;
```

##### version

```ts
version: 1 | 2;
```

***

### decodeValue()

```ts
function decodeValue(value): PbvexValue;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`JSONValue`](#jsonvalue) |

#### Returns

[`PbvexValue`](#pbvexvalue)

***

### encodeId()

```ts
function encodeId<TableName>(tableName, raw): Id<TableName>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tableName` | `TableName` |
| `raw` | `string` |

#### Returns

[`Id`](#id)\<`TableName`\>

***

### encodeReturnValue()

```ts
function encodeReturnValue(value): JSONValue;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`PbvexValue`](#pbvexvalue) \| `undefined` |

#### Returns

[`JSONValue`](#jsonvalue)

***

### encodeValue()

```ts
function encodeValue(value): JSONValue;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`PbvexValue`](#pbvexvalue) |

#### Returns

[`JSONValue`](#jsonvalue)

***

### errorToJson()

```ts
function errorToJson(error): object;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | [`StructuredError`](#structurederror) |

#### Returns

`object`

***

### formatOpaqueId()

```ts
function formatOpaqueId(envelope, mac): string;
```

Formats a structural ID envelope with an already-authenticated MAC.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `envelope` | `Omit`\<[`OpaqueIdEnvelope`](#opaqueidenvelope), `"mac"`\> |
| `mac` | `Uint8Array` |

#### Returns

`string`

***

### hashSha256()

```ts
function hashSha256(input): Promise<string>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` |

#### Returns

`Promise`\<`string`\>

***

### hashSha256Bytes()

```ts
function hashSha256Bytes(input): Promise<string>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `ArrayBuffer` |

#### Returns

`Promise`\<`string`\>

***

### hashSha256Sync()

```ts
function hashSha256Sync(input): string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` |

#### Returns

`string`

***

### hasOnlyKeys()

```ts
function hasOnlyKeys(value, allowed): boolean;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `object` |
| `allowed` | `string`[] |

#### Returns

`boolean`

***

### id()

```ts
function id<TableName>(_tableName, value): Id<TableName>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `_tableName` | `TableName` |
| `value` | `string` |

#### Returns

[`Id`](#id)\<`TableName`\>

***

### isBase64String()

```ts
function isBase64String(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isComponentId()

```ts
function isComponentId(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isComponentRelativeModulePath()

```ts
function isComponentRelativeModulePath(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isCronExpression()

```ts
function isCronExpression(value): value is string;
```

Returns whether a string is accepted by PocketBase's five-field cron parser.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isErrorCode()

```ts
function isErrorCode(value): value is ErrorCode;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is ErrorCode`

***

### isExportName()

```ts
function isExportName(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isFunctionType()

```ts
function isFunctionType(value): value is FunctionType;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is FunctionType`

***

### isFunctionVisibility()

```ts
function isFunctionVisibility(value): value is FunctionVisibility;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is FunctionVisibility`

***

### isHttpEnvelope()

```ts
function isHttpEnvelope(value): value is Readonly<{ body?: JSONValue; headers?: Record<string, string>; method: HttpMethod; path: string; query?: Record<string, string | string[]> }>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

value is Readonly\<\{ body?: JSONValue; headers?: Record\<string, string\>; method: HttpMethod; path: string; query?: Record\<string, string \| string\[\]\> \}\>

***

### isHttpMethod()

```ts
function isHttpMethod(value): value is HttpMethod;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is HttpMethod`

***

### isHttpResponse()

```ts
function isHttpResponse(value): value is Readonly<{ body: JSONValue; headers?: Record<string, string>; status: number }>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is Readonly<{ body: JSONValue; headers?: Record<string, string>; status: number }>`

***

### isIdentifier()

```ts
function isIdentifier(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isIsoDateString()

```ts
function isIsoDateString(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isJsonValue()

```ts
function isJsonValue(value): value is JSONValue;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is JSONValue`

***

### isModulePath()

```ts
function isModulePath(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isNonNegativeInteger()

```ts
function isNonNegativeInteger(value): value is number;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is number`

***

### isOptionalDescriptor()

```ts
function isOptionalDescriptor(value): boolean;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`JSONValue`](#jsonvalue) |

#### Returns

`boolean`

***

### isPlainObject()

```ts
function isPlainObject(value): value is Record<string, unknown>;
```

Reports whether a value is an ordinary record, including records created in
another JavaScript realm. Cross-realm Object.prototype identities differ,
so prototype identity alone is insufficient; a genuine Object prototype is
itself rooted at null and owns the Object constructor.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is Record<string, unknown>`

***

### isRealtimeEnvelope()

```ts
function isRealtimeEnvelope(value): value is Readonly<{ args?: JSONValue; id: string; maxEventSize?: number; op: RealtimeOp; path?: string; payload?: JSONValue }>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is Readonly<{ args?: JSONValue; id: string; maxEventSize?: number; op: RealtimeOp; path?: string; payload?: JSONValue }>`

***

### isRealtimeOp()

```ts
function isRealtimeOp(value): value is RealtimeOp;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is RealtimeOp`

***

### isSafeFieldName()

```ts
function isSafeFieldName(key): boolean;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

#### Returns

`boolean`

***

### isSha256Hex()

```ts
function isSha256Hex(value): value is string;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is string`

***

### isSseEnvelope()

```ts
function isSseEnvelope(value): value is Readonly<{ data: RealtimeEnvelope; event?: string; id?: string }>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is Readonly<{ data: RealtimeEnvelope; event?: string; id?: string }>`

***

### isStructuredError()

```ts
function isStructuredError(value): value is Readonly<{ code: ErrorCode; data?: JSONValue; details?: unknown[]; error: true; message: string; requestId?: string }>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is Readonly<{ code: ErrorCode; data?: JSONValue; details?: unknown[]; error: true; message: string; requestId?: string }>`

***

### isValidatorDescriptor()

```ts
function isValidatorDescriptor(value): boolean;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`boolean`

***

### isValidValidatorDescriptor()

```ts
function isValidValidatorDescriptor(value): boolean;
```

Validates a PBVex validator descriptor. Mirrors the Go schema validator
(schema.ValidateDescriptor) so the TS and backend layers enforce one
deployable, executable descriptor contract: the same types, keys, and
wire-encoded default/literal values. Recursive types use
`{type:'recursive', name, validator}` with `{type:'ref', name}` cycle points;
refs must resolve to a name declared by an enclosing recursive. `delayed` is
never deployable (its closure has no executable descriptor).

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`boolean`

***

### normalizeConfig()

```ts
function normalizeConfig(config?): DeploymentConfig;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `config?` | `Partial`\<`Readonly`\<\{ `defaultRequestTimeoutMs`: `number`; `httpPathPrefix`: `string`; `maxFunctionArgsBytes`: `number`; `maxReturnValueBytes`: `number`; `maxUploadBytes`: `number`; `realtimePath`: `string`; \}\>\> |

#### Returns

[`DeploymentConfig`](#deploymentconfig)

***

### parseContentType()

```ts
function parseContentType(value): ParsedContentType | undefined;
```

Parse a Content-Type header as a media type per RFC 7231/7230:
`type "/" subtype *( OWS ";" OWS parameter )`
where type and subtype are tokens and parameter values are tokens or
quoted-strings. Parameter names are normalized to lowercase.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

#### Returns

[`ParsedContentType`](#parsedcontenttype) \| `undefined`

***

### parseOpaqueId()

```ts
function parseOpaqueId(value, allowLegacyRoot?): OpaqueIdEnvelope | undefined;
```

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `value` | `string` | `undefined` |
| `allowLegacyRoot` | `boolean` | `true` |

#### Returns

[`OpaqueIdEnvelope`](#opaqueidenvelope) \| `undefined`

***

### readBoundedText()

```ts
function readBoundedText(
   response, 
   maxBytes?, 
   signal?
): Promise<string>;
```

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `response` | `Response` | `undefined` |
| `maxBytes` | `number` | `MAX_RESPONSE_BODY_BYTES` |
| `signal?` | `AbortSignal` | `undefined` |

#### Returns

`Promise`\<`string`\>

***

### structuredError()

```ts
function structuredError(
   code, 
   message, 
   options?
): StructuredError;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `code` | [`ErrorCode`](#errorcode) |
| `message` | `string` |
| `options?` | \{ `data?`: [`JSONValue`](#jsonvalue); `details?`: `unknown`[]; `requestId?`: `string`; \} |
| `options.data?` | [`JSONValue`](#jsonvalue) |
| `options.details?` | `unknown`[] |
| `options.requestId?` | `string` |

#### Returns

[`StructuredError`](#structurederror)

***

### validateActivateRequest()

```ts
function validateActivateRequest(value): DeploymentActivateRequest;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`DeploymentActivateRequest`](#deploymentactivaterequest)

***

### validateActivateResponse()

```ts
function validateActivateResponse(value): DeploymentActivateResponse;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`DeploymentActivateResponse`](#deploymentactivateresponse)

***

### validateComponentFunctionBinding()

```ts
function validateComponentFunctionBinding(functions, graph?): void;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `functions` | `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `exportName`: `string`; `modulePath`: `string`; `name`: `string`; `returns?`: [`JSONValue`](#jsonvalue); `route?`: `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\>; `type`: [`FunctionType`](#functiontype); `visibility`: [`FunctionVisibility`](#functionvisibility); \}\>[] |
| `graph?` | `Readonly`\<\{ `definitions`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `componentId`: `string`; `dependencies?`: `string`[]; `env?`: `Record`\<`string`, `Readonly`\<\{ `name?`: ... \| ...; `type`: ... \| ...; `value?`: ... \| ...; \}\>\>; `moduleHashes?`: `Record`\<`string`, `string`\>; `modulePaths`: `string`[]; `schema?`: `Readonly`\<\{ `tables`: `Readonly`\<...\>[]; \}\>; \}\>[]; `mounts`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `children?`: Readonly\<\{ name: string; componentId: string; args?: JSONValue \| undefined; children?: Readonly\<...\>\[\] \| undefined; \}\>\[\]; `componentId`: `string`; `name`: `string`; \}\>[]; \}\> |

#### Returns

`void`

***

### validateComponents()

```ts
function validateComponents(value): 
  | Readonly<{
  definitions: Readonly<{
     args?: JSONValue;
     componentId: string;
     dependencies?: string[];
     env?: Record<string, Readonly<{
        name?: ... | ...;
        type: ... | ...;
        value?: ... | ...;
     }>>;
     moduleHashes?: Record<string, string>;
     modulePaths: string[];
     schema?: Readonly<{
        tables: Readonly<...>[];
     }>;
  }>[];
  mounts: Readonly<{
     args?: JSONValue;
     children?: Readonly<{ name: string; componentId: string; args?: JSONValue | undefined; children?: Readonly<...>[] | undefined; }>[];
     componentId: string;
     name: string;
  }>[];
}>
  | undefined;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

  \| `Readonly`\<\{
  `definitions`: `Readonly`\<\{
     `args?`: [`JSONValue`](#jsonvalue);
     `componentId`: `string`;
     `dependencies?`: `string`[];
     `env?`: `Record`\<`string`, `Readonly`\<\{
        `name?`: ... \| ...;
        `type`: ... \| ...;
        `value?`: ... \| ...;
     \}\>\>;
     `moduleHashes?`: `Record`\<`string`, `string`\>;
     `modulePaths`: `string`[];
     `schema?`: `Readonly`\<\{
        `tables`: `Readonly`\<...\>[];
     \}\>;
  \}\>[];
  `mounts`: `Readonly`\<\{
     `args?`: [`JSONValue`](#jsonvalue);
     `children?`: Readonly\<\{ name: string; componentId: string; args?: JSONValue \| undefined; children?: Readonly\<...\>\[\] \| undefined; \}\>\[\];
     `componentId`: `string`;
     `name`: `string`;
  \}\>[];
\}\>
  \| `undefined`

***

### validateDeployment()

```ts
function validateDeployment(value): Deployment;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`Deployment`](#deployment)

***

### validateDeploymentListResponse()

```ts
function validateDeploymentListResponse(value): DeploymentListResponse;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`DeploymentListResponse`](#deploymentlistresponse)

***

### validateFieldName()

```ts
function validateFieldName(key, path): void;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `path` | `string` |

#### Returns

`void`

***

### validateManifest()

```ts
function validateManifest(value): DeploymentManifest;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`DeploymentManifest`](#deploymentmanifest)

***

### validateModuleSources()

```ts
function validateModuleSources(value): 
  | Readonly<{
  bytes: string;
  path: string;
}>[]
  | undefined;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

  \| `Readonly`\<\{
  `bytes`: `string`;
  `path`: `string`;
\}\>[]
  \| `undefined`

***

### validateRollbackResponse()

```ts
function validateRollbackResponse(value): DeploymentRollbackResponse;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`DeploymentRollbackResponse`](#deploymentrollbackresponse)

***

### validateUploadRequest()

```ts
function validateUploadRequest(value): Promise<Readonly<{
  bundle: string;
  manifest: DeploymentManifest;
  modules?: Readonly<{
     bytes: string;
     path: string;
  }>[];
  sha256: string;
  size: number;
}>>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`Promise`\<`Readonly`\<\{
  `bundle`: `string`;
  `manifest`: [`DeploymentManifest`](#deploymentmanifest);
  `modules?`: `Readonly`\<\{
     `bytes`: `string`;
     `path`: `string`;
  \}\>[];
  `sha256`: `string`;
  `size`: `number`;
\}\>\>

***

### validateUploadResponse()

```ts
function validateUploadResponse(value): DeploymentUploadResponse;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

[`DeploymentUploadResponse`](#deploymentuploadresponse)

***

### validateValue()

```ts
function validateValue(
   descriptor, 
   value, 
   allowLegacyRoot?
): boolean;
```

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `descriptor` | [`JSONValue`](#jsonvalue) \| `undefined` | `undefined` |
| `value` | `unknown` | `undefined` |
| `allowLegacyRoot` | `boolean` | `true` |

#### Returns

`boolean`

***

### verifyModuleSources()

```ts
function verifyModuleSources(modules, graph?): Promise<void>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `modules` | `Readonly`\<\{ `bytes`: `string`; `path`: `string`; \}\>[] |
| `graph?` | `Readonly`\<\{ `definitions`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `componentId`: `string`; `dependencies?`: `string`[]; `env?`: `Record`\<`string`, `Readonly`\<\{ `name?`: ... \| ...; `type`: ... \| ...; `value?`: ... \| ...; \}\>\>; `moduleHashes?`: `Record`\<`string`, `string`\>; `modulePaths`: `string`[]; `schema?`: `Readonly`\<\{ `tables`: `Readonly`\<...\>[]; \}\>; \}\>[]; `mounts`: `Readonly`\<\{ `args?`: [`JSONValue`](#jsonvalue); `children?`: Readonly\<\{ name: string; componentId: string; args?: JSONValue \| undefined; children?: Readonly\<...\>\[\] \| undefined; \}\>\[\]; `componentId`: `string`; `name`: `string`; \}\>[]; \}\> |

#### Returns

`Promise`\<`void`\>
