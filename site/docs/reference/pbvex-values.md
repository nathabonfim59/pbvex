# pbvex/values

Validators for arguments, results and documents.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Classes

### ValidationError

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new ValidationError(message): ValidationError;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |

###### Returns

[`ValidationError`](#validationerror)

###### Overrides

```ts
Error.constructor
```

## Interfaces

### ImageValidatorOptions

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-mimetypes"></a> `mimeTypes?` | `readonly` | readonly `string`[] |
| <a id="property-thumbs"></a> `thumbs?` | `readonly` | readonly `string`[] |

## Type Aliases

### GenericId

```ts
type GenericId<TableName> = string & object;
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

### ObjectValidator

```ts
type ObjectValidator<Out, In, Shape> = Validator<Out, In> & object;
```

#### Type Declaration

##### kind

```ts
readonly kind: "object";
```

##### extend()

```ts
extend<Fields>(fields): ObjectValidatorFor<MergeShapes<Shape, Fields>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Fields` *extends* `ValidatorShape` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fields` | `Fields` |

###### Returns

[`ObjectValidatorFor`](#objectvalidatorfor)\<`MergeShapes`\<`Shape`, `Fields`\>\>

##### omit()

```ts
omit<Keys>(...keys): ObjectValidatorFor<Omit<Shape, Keys[number]>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Keys` *extends* readonly keyof `Shape` & `string`[] |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`keys` | `Keys` |

###### Returns

[`ObjectValidatorFor`](#objectvalidatorfor)\<`Omit`\<`Shape`, `Keys`\[`number`\]\>\>

##### partial()

```ts
partial(): ObjectValidatorFor<PartialShape<Shape>>;
```

###### Returns

[`ObjectValidatorFor`](#objectvalidatorfor)\<`PartialShape`\<`Shape`\>\>

##### pick()

```ts
pick<Keys>(...keys): ObjectValidatorFor<Pick<Shape, Keys[number]>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Keys` *extends* readonly keyof `Shape` & `string`[] |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`keys` | `Keys` |

###### Returns

[`ObjectValidatorFor`](#objectvalidatorfor)\<`Pick`\<`Shape`, `Keys`\[`number`\]\>\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Out` *extends* `Record`\<`string`, `any`\> | `Record`\<`string`, `any`\> |
| `In` *extends* `Record`\<`string`, `any`\> | `Out` |
| `Shape` *extends* `ValidatorShape` | `ValidatorShape` |

***

### ObjectValidatorFor

```ts
type ObjectValidatorFor<Shape> = ObjectValidator<ObjectOutput<Shape>, ObjectInput<Shape>, Shape>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Shape` *extends* `ValidatorShape` |

***

### Validator

```ts
type Validator<Out, In> = object;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Out` | `any` |
| `In` | `Out` |

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-__inputtype"></a> `__inputType?` | `readonly` | `In` |
| <a id="property-__type"></a> `__type` | `readonly` | `Out` |
| <a id="property-isvalidatorbrand"></a> `isValidatorBrand` | `readonly` | `true` |
| <a id="property-kind"></a> `kind` | `readonly` | [`ValidatorKind`](#validatorkind) |
| <a id="property-optional"></a> `optional` | `readonly` | `boolean` |

#### Methods

##### toJSON()

```ts
toJSON(): unknown;
```

###### Returns

`unknown`

##### validate()

```ts
validate(value): Out;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

###### Returns

`Out`

***

### ValidatorKind

```ts
type ValidatorKind = 
  | "id"
  | "image"
  | "string"
  | "number"
  | "int64"
  | "float64"
  | "boolean"
  | "bytes"
  | "any"
  | "null"
  | "literal"
  | "object"
  | "array"
  | "record"
  | "union"
  | "optional"
  | "defaulted"
  | "delayed"
  | "recursive";
```

## Variables

### v

```ts
const v: object;
```

#### Type Declaration

##### any

```ts
any: () => Validator<any>;
```

###### Returns

[`Validator`](#validator)\<`any`\>

##### array

```ts
array: <T>(item) => Validator<OutputOf<T>[], Exclude<InputOf<T>, undefined>[]>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `item` | `T` |

###### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\>[], `Exclude`\<`InputOf`\<`T`\>, `undefined`\>[]\>

##### bigint

```ts
bigint: () => Validator<bigint>;
```

###### Returns

[`Validator`](#validator)\<`bigint`\>

##### boolean

```ts
boolean: () => Validator<boolean>;
```

###### Returns

[`Validator`](#validator)\<`boolean`\>

##### bytes

```ts
bytes: () => Validator<ArrayBuffer>;
```

###### Returns

[`Validator`](#validator)\<`ArrayBuffer`\>

##### defaulted

```ts
defaulted: <T>(validator, defaultValue) => Validator<OutputOf<T>, InputOf<T> | undefined>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `validator` | `T` |
| `defaultValue` | `OutputOf`\<`T`\> |

###### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\>, `InputOf`\<`T`\> \| `undefined`\>

##### delayed

```ts
delayed: <T>(factory) => Validator<OutputOf<T>, InputOf<T>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `factory` | () => `T` |

###### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\>, `InputOf`\<`T`\>\>

##### float64

```ts
float64: () => Validator<number>;
```

###### Returns

[`Validator`](#validator)\<`number`\>

##### id

```ts
id: <TableName>(tableName) => Validator<GenericId<TableName>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TableName` *extends* `string` | `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tableName` | `TableName` |

###### Returns

[`Validator`](#validator)\<[`GenericId`](#genericid)\<`TableName`\>\>

##### image

```ts
image: (options) => Validator<StorageId>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`ImageValidatorOptions`](#imagevalidatoroptions) |

###### Returns

[`Validator`](#validator)\<[`StorageId`](pbvex-server.md#storageid)\>

##### int64

```ts
int64: () => Validator<bigint>;
```

###### Returns

[`Validator`](#validator)\<`bigint`\>

##### literal

```ts
literal: <T>(value) => Validator<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `string` \| `number` \| `bigint` \| `boolean` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `T` |

###### Returns

[`Validator`](#validator)\<`T`\>

##### null

```ts
null: () => Validator<null> = nullType;
```

###### Returns

[`Validator`](#validator)\<`null`\>

##### number

```ts
number: () => Validator<number>;
```

###### Returns

[`Validator`](#validator)\<`number`\>

##### object

```ts
object: <T>(shape) => ObjectValidatorFor<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `ValidatorShape` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `shape` | `T` |

###### Returns

[`ObjectValidatorFor`](#objectvalidatorfor)\<`T`\>

##### optional

```ts
optional: <T>(validator) => Validator<OutputOf<T> | undefined, InputOf<T> | undefined>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `validator` | `T` |

###### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\> \| `undefined`, `InputOf`\<`T`\> \| `undefined`\>

##### record

```ts
record: <KOut, KIn, Value>(key, value) => Validator<Record<KOut, OutputOf<Value>>, Record<KIn, Exclude<InputOf<Value>, undefined>>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `KOut` *extends* `string` |
| `KIn` *extends* `string` |
| `Value` *extends* [`Validator`](#validator)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | [`Validator`](#validator)\<`KOut`, `KIn`\> |
| `value` | `Value` |

###### Returns

[`Validator`](#validator)\<`Record`\<`KOut`, `OutputOf`\<`Value`\>\>, `Record`\<`KIn`, `Exclude`\<`InputOf`\<`Value`\>, `undefined`\>\>\>

##### recursive

```ts
recursive: <T>(name, factory) => Validator<T>;
```

Declares a named, serializable recursive validator. The descriptor is
`{type:'recursive', name, validator}` where `validator` is the full inner
descriptor; cycle points inside it emit `{type:'ref', name}`. The backend
resolves refs against the enclosing recursive declaration, so recursive
types are genuinely executable (document insert/patch validation, not just
manifest acceptance).

###### Type Parameters

| Type Parameter |
| ------ |
| `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `factory` | () => [`Validator`](#validator)\<`T`\> |

###### Returns

[`Validator`](#validator)\<`T`\>

##### string

```ts
string: () => Validator<string>;
```

###### Returns

[`Validator`](#validator)\<`string`\>

##### union

```ts
union: <T>(...validators) => Validator<OutputOf<T[number]>, InputOf<T[number]>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* readonly [`Validator`](#validator)\<`any`, `any`\>[] |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`validators` | `T` |

###### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\[`number`\]\>, `InputOf`\<`T`\[`number`\]\>\>

## Functions

### any()

```ts
function any(): Validator<any>;
```

#### Returns

[`Validator`](#validator)\<`any`\>

***

### array()

```ts
function array<T>(item): Validator<OutputOf<T>[], Exclude<InputOf<T>, undefined>[]>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `item` | `T` |

#### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\>[], `Exclude`\<`InputOf`\<`T`\>, `undefined`\>[]\>

***

### bigint()

```ts
function bigint(): Validator<bigint>;
```

#### Returns

[`Validator`](#validator)\<`bigint`\>

***

### boolean()

```ts
function boolean(): Validator<boolean>;
```

#### Returns

[`Validator`](#validator)\<`boolean`\>

***

### bytes()

```ts
function bytes(): Validator<ArrayBuffer>;
```

#### Returns

[`Validator`](#validator)\<`ArrayBuffer`\>

***

### defaulted()

```ts
function defaulted<T>(validator, defaultValue): Validator<OutputOf<T>, InputOf<T> | undefined>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `validator` | `T` |
| `defaultValue` | `OutputOf`\<`T`\> |

#### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\>, `InputOf`\<`T`\> \| `undefined`\>

***

### delayed()

```ts
function delayed<T>(factory): Validator<OutputOf<T>, InputOf<T>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `factory` | () => `T` |

#### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\>, `InputOf`\<`T`\>\>

***

### float64()

```ts
function float64(): Validator<number>;
```

#### Returns

[`Validator`](#validator)\<`number`\>

***

### id()

```ts
function id<TableName>(tableName): Validator<GenericId<TableName>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TableName` *extends* `string` | `string` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tableName` | `TableName` |

#### Returns

[`Validator`](#validator)\<[`GenericId`](#genericid)\<`TableName`\>\>

***

### image()

```ts
function image(options?): Validator<StorageId>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`ImageValidatorOptions`](#imagevalidatoroptions) |

#### Returns

[`Validator`](#validator)\<[`StorageId`](pbvex-server.md#storageid)\>

***

### int64()

```ts
function int64(): Validator<bigint>;
```

#### Returns

[`Validator`](#validator)\<`bigint`\>

***

### isValidator()

```ts
function isValidator<T>(value): value is Validator<T, T>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is Validator<T, T>`

***

### literal()

```ts
function literal<T>(value): Validator<T>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `string` \| `number` \| `bigint` \| `boolean` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `T` |

#### Returns

[`Validator`](#validator)\<`T`\>

***

### nullType()

```ts
function nullType(): Validator<null>;
```

#### Returns

[`Validator`](#validator)\<`null`\>

***

### number()

```ts
function number(): Validator<number>;
```

#### Returns

[`Validator`](#validator)\<`number`\>

***

### object()

```ts
function object<T>(shape): ObjectValidatorFor<T>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `ValidatorShape` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `shape` | `T` |

#### Returns

[`ObjectValidatorFor`](#objectvalidatorfor)\<`T`\>

***

### optional()

```ts
function optional<T>(validator): Validator<OutputOf<T> | undefined, InputOf<T> | undefined>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`Validator`](#validator)\<`any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `validator` | `T` |

#### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\> \| `undefined`, `InputOf`\<`T`\> \| `undefined`\>

***

### record()

```ts
function record<KOut, KIn, Value>(key, value): Validator<Record<KOut, OutputOf<Value>>, Record<KIn, Exclude<InputOf<Value>, undefined>>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `KOut` *extends* `string` |
| `KIn` *extends* `string` |
| `Value` *extends* [`Validator`](#validator)\<`any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | [`Validator`](#validator)\<`KOut`, `KIn`\> |
| `value` | `Value` |

#### Returns

[`Validator`](#validator)\<`Record`\<`KOut`, `OutputOf`\<`Value`\>\>, `Record`\<`KIn`, `Exclude`\<`InputOf`\<`Value`\>, `undefined`\>\>\>

***

### recursive()

```ts
function recursive<T>(name, factory): Validator<T>;
```

Declares a named, serializable recursive validator. The descriptor is
`{type:'recursive', name, validator}` where `validator` is the full inner
descriptor; cycle points inside it emit `{type:'ref', name}`. The backend
resolves refs against the enclosing recursive declaration, so recursive
types are genuinely executable (document insert/patch validation, not just
manifest acceptance).

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `factory` | () => [`Validator`](#validator)\<`T`\> |

#### Returns

[`Validator`](#validator)\<`T`\>

***

### string()

```ts
function string(): Validator<string>;
```

#### Returns

[`Validator`](#validator)\<`string`\>

***

### union()

```ts
function union<T>(...validators): Validator<OutputOf<T[number]>, InputOf<T[number]>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* readonly [`Validator`](#validator)\<`any`, `any`\>[] |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`validators` | `T` |

#### Returns

[`Validator`](#validator)\<`OutputOf`\<`T`\[`number`\]\>, `InputOf`\<`T`\[`number`\]\>\>
