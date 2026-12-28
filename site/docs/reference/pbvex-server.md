# pbvex/server

What functions, schemas and schedules are made of.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Classes

### ApplicationError

A safe, handler-authored error whose category determines its HTTP status.

#### Extends

- `Error`

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Data` *extends* `PbvexValue` | `PbvexValue` |

#### Constructors

##### Constructor

```ts
new ApplicationError<Data>(category, data?): ApplicationError<Data>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `category` | [`ApplicationErrorCategory`](#applicationerrorcategory) |
| `data?` | `Data` |

###### Returns

[`ApplicationError`](#applicationerror)\<`Data`\>

###### Overrides

```ts
Error.constructor
```

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-category"></a> `category` | `readonly` | [`ApplicationErrorCategory`](#applicationerrorcategory) |
| <a id="property-data"></a> `data` | `readonly` | `Data` \| `undefined` |

***

### CronJobs

#### Implements

- [`CronJobsDefinition`](#cronjobsdefinition)

#### Constructors

##### Constructor

```ts
new CronJobs(): CronJobs;
```

###### Returns

[`CronJobs`](#cronjobs)

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-kind"></a> `kind` | `readonly` | `"pbvex.cronJobs"` |

#### Accessors

##### jobs

###### Get Signature

```ts
get jobs(): readonly CronJobDefinition[];
```

###### Returns

readonly [`CronJobDefinition`](#cronjobdefinition)[]

###### Implementation of

[`CronJobsDefinition`](#cronjobsdefinition).[`jobs`](#property-jobs)

#### Methods

##### cron()

```ts
cron<Ref>(
   name, 
   schedule, 
   func, 
   ...args
): this;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`SchedulableFunctionReference`](#schedulablefunctionreference)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `schedule` | `string` |
| `func` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`this`

***

### `abstract` Expression

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`Value`](#value) \| `undefined` | [`Value`](#value) \| `undefined` |

#### Constructors

##### Constructor

```ts
new Expression<T>(): Expression<T>;
```

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

***

### `abstract` IndexRange

#### Extended by

- [`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder)

#### Constructors

##### Constructor

```ts
new IndexRange(): IndexRange;
```

###### Returns

[`IndexRange`](#abstract-indexrange)

## Interfaces

### ActionCtx

#### Extends

- [`FunctionContext`](#functioncontext)\<`DataModel`\>

#### Extended by

- [`HttpActionCtx`](#httpactionctx)

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |
| `TemplateName` *extends* `string` | `string` |

#### Properties

| Property | Type | Overrides |
| ------ | ------ | ------ |
| <a id="property-auth"></a> `auth` | [`AuthContext`](#authcontext) | [`FunctionContext`](#functioncontext).[`auth`](#property-auth-1) |
| <a id="property-db"></a> `db?` | `undefined` | [`FunctionContext`](#functioncontext).[`db`](#property-db-1) |
| <a id="property-email"></a> `email` | [`EmailContext`](#emailcontext)\<`TemplateName`\> | - |
| <a id="property-http"></a> `http` | [`HttpContext`](#httpcontext) | [`FunctionContext`](#functioncontext).[`http`](#property-http-1) |
| <a id="property-scheduler"></a> `scheduler` | [`SchedulerContext`](#schedulercontext) | [`FunctionContext`](#functioncontext).[`scheduler`](#property-scheduler-1) |
| <a id="property-storage"></a> `storage` | [`StorageContext`](#storagecontext) | [`FunctionContext`](#functioncontext).[`storage`](#property-storage-1) |

#### Methods

##### run()

```ts
run<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"` \| `"action"` \| `"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

##### runAction()

```ts
runAction<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Overrides

[`FunctionContext`](#functioncontext).[`runAction`](#runaction-1)

##### runMutation()

```ts
runMutation<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Overrides

[`FunctionContext`](#functioncontext).[`runMutation`](#runmutation-1)

##### runQuery()

```ts
runQuery<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Overrides

[`FunctionContext`](#functioncontext).[`runQuery`](#runquery-1)

***

### ActionDef

#### Extends

- [`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `Ctx`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Returns` |
| `Ctx` |

#### Properties

| Property | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-args"></a> `args` | [`Validator`](pbvex-values.md#validator)\<`Args`\> | - | [`FunctionDefinition`](#functiondefinition).[`args`](#property-args-2) |
| <a id="property-exportname"></a> `exportName` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`exportName`](#property-exportname-1) |
| <a id="property-handler"></a> `handler` | (`ctx`, `args`) => `Returns` \| `Promise`\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`handler`](#property-handler-1) |
| <a id="property-modulepath"></a> `modulePath` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`modulePath`](#property-modulepath-1) |
| <a id="property-name"></a> `name?` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`name`](#property-name-2) |
| <a id="property-returns"></a> `returns` | [`Validator`](pbvex-values.md#validator)\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`returns`](#property-returns-1) |
| <a id="property-route"></a> `route?` | `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\> | - | [`FunctionDefinition`](#functiondefinition).[`route`](#property-route-1) |
| <a id="property-type"></a> `type` | `"action"` | [`FunctionDefinition`](#functiondefinition).[`type`](#property-type-1) | - |
| <a id="property-visibility"></a> `visibility` | [`Visibility`](#visibility-1) | - | [`FunctionDefinition`](#functiondefinition).[`visibility`](#property-visibility-1) |

***

### AuthContext

#### Methods

##### accountExists()

```ts
accountExists(tokenIdentifier): Promise<boolean>;
```

Whether the account with this `tokenIdentifier` still exists. It is false after somebody deleted it.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tokenIdentifier` | `string` |

###### Returns

`Promise`\<`boolean`\>

##### getUserIdentity()

```ts
getUserIdentity(): Promise<UserIdentity | null>;
```

###### Returns

`Promise`\<[`UserIdentity`](#useridentity) \| `null`\>

***

### CronJobDefinition

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-args-1"></a> `args` | `readonly` | `JSONValue` |
| <a id="property-functionname"></a> `functionName` | `readonly` | `string` |
| <a id="property-name-1"></a> `name` | `readonly` | `string` |
| <a id="property-schedule"></a> `schedule` | `readonly` | `string` |

***

### CronJobsDefinition

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-jobs"></a> `jobs` | `readonly` | readonly [`CronJobDefinition`](#cronjobdefinition)[] |
| <a id="property-kind-1"></a> `kind` | `readonly` | `"pbvex.cronJobs"` |

***

### DatabaseReader

#### Extended by

- [`DatabaseWriter`](#databasewriter)

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Methods

##### get()

```ts
get<TableName>(id): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | [`Id`](#id)\<`TableName`\> |

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

##### normalizeId()

```ts
normalizeId<TableName>(table, id): Id<TableName> | null;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `table` | `TableName` |
| `id` | `string` |

###### Returns

[`Id`](#id)\<`TableName`\> \| `null`

##### query()

```ts
query<TableName>(table): QueryInitializer<TableName, DataModel>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `table` | `TableName` |

###### Returns

[`QueryInitializer`](#queryinitializer)\<`TableName`, `DataModel`\>

***

### DatabaseWriter

#### Extends

- [`DatabaseReader`](#databasereader)\<`DataModel`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Methods

##### delete()

```ts
delete<TableName>(id): Promise<void>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | [`Id`](#id)\<`TableName`\> |

###### Returns

`Promise`\<`void`\>

##### get()

```ts
get<TableName>(id): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | [`Id`](#id)\<`TableName`\> |

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

###### Inherited from

[`DatabaseReader`](#databasereader).[`get`](#get)

##### insert()

```ts
insert<TableName>(table, value): Promise<Id<TableName>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `table` | `TableName` |
| `value` | [`InsertByName`](#insertbyname)\<`DataModel`, `TableName`\> |

###### Returns

`Promise`\<[`Id`](#id)\<`TableName`\>\>

##### normalizeId()

```ts
normalizeId<TableName>(table, id): Id<TableName> | null;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `table` | `TableName` |
| `id` | `string` |

###### Returns

[`Id`](#id)\<`TableName`\> \| `null`

###### Inherited from

[`DatabaseReader`](#databasereader).[`normalizeId`](#normalizeid)

##### patch()

```ts
patch<TableName>(id, value): Promise<void>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | [`Id`](#id)\<`TableName`\> |
| `value` | [`PatchValue`](#patchvalue)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>\> |

###### Returns

`Promise`\<`void`\>

##### query()

```ts
query<TableName>(table): QueryInitializer<TableName, DataModel>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `table` | `TableName` |

###### Returns

[`QueryInitializer`](#queryinitializer)\<`TableName`, `DataModel`\>

###### Inherited from

[`DatabaseReader`](#databasereader).[`query`](#query)

##### replace()

```ts
replace<TableName>(id, value): Promise<void>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | [`Id`](#id)\<`TableName`\> |
| `value` | [`InsertByName`](#insertbyname)\<`DataModel`, `TableName`\> |

###### Returns

`Promise`\<`void`\>

***

### EmailContext

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TemplateName` *extends* `string` | `string` |

#### Methods

##### send()

```ts
send(options): Promise<void>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`EmailSendOptions`](#emailsendoptions)\<`TemplateName`\> |

###### Returns

`Promise`\<`void`\>

***

### EmailSendOptions

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TemplateName` *extends* `string` | `string` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-bcc"></a> `bcc?` | `string` \| readonly `string`[] |
| <a id="property-cc"></a> `cc?` | `string` \| readonly `string`[] |
| <a id="property-template"></a> `template` | `TemplateName` |
| <a id="property-to"></a> `to` | `string` \| readonly `string`[] |
| <a id="property-variables"></a> `variables?` | `Readonly`\<`Record`\<`string`, `string` \| `number` \| `boolean` \| `null`\>\> |

***

### FilterBuilder

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Methods

##### add()

```ts
add<T>(l, r): Expression<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`NumericValue`](#numericvalue) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

##### and()

```ts
and(...exprs): Expression<boolean>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`exprs` | [`Expression`](#abstract-expression)\<`boolean`\>[] |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### div()

```ts
div<T>(l, r): Expression<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`NumericValue`](#numericvalue) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

##### eq()

###### Call Signature

```ts
eq<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`Expression`](#abstract-expression)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

###### Call Signature

```ts
eq<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`Expression`](#abstract-expression)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### field()

```ts
field<FieldPath>(fieldPath): Expression<FieldTypeFromFieldPath<DocumentByName<DataModel, TableName>, FieldPath>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `FieldPath` *extends* `"_id"` \| `"_creationTime"` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldPath` | `FieldPath` |

###### Returns

[`Expression`](#abstract-expression)\<[`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `FieldPath`\>\>

##### gt()

###### Call Signature

```ts
gt<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`Expression`](#abstract-expression)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

###### Call Signature

```ts
gt<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`Expression`](#abstract-expression)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### gte()

###### Call Signature

```ts
gte<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`Expression`](#abstract-expression)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

###### Call Signature

```ts
gte<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`Expression`](#abstract-expression)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### lt()

###### Call Signature

```ts
lt<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`Expression`](#abstract-expression)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

###### Call Signature

```ts
lt<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`Expression`](#abstract-expression)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### lte()

###### Call Signature

```ts
lte<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`Expression`](#abstract-expression)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

###### Call Signature

```ts
lte<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`Expression`](#abstract-expression)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### mod()

```ts
mod<T>(l, r): Expression<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`NumericValue`](#numericvalue) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

##### mul()

```ts
mul<T>(l, r): Expression<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`NumericValue`](#numericvalue) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

##### neg()

```ts
neg<T>(x): Expression<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`NumericValue`](#numericvalue) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `x` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

##### neq()

###### Call Signature

```ts
neq<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`Expression`](#abstract-expression)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

###### Call Signature

```ts
neq<T>(l, r): Expression<boolean>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`Expression`](#abstract-expression)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### not()

```ts
not(x): Expression<boolean>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `x` | [`Expression`](#abstract-expression)\<`boolean`\> |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### or()

```ts
or(...exprs): Expression<boolean>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`exprs` | [`Expression`](#abstract-expression)\<`boolean`\>[] |

###### Returns

[`Expression`](#abstract-expression)\<`boolean`\>

##### sub()

```ts
sub<T>(l, r): Expression<T>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `T` *extends* [`NumericValue`](#numericvalue) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `l` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |
| `r` | [`ExpressionOrValue`](#expressionorvalue)\<`T`\> |

###### Returns

[`Expression`](#abstract-expression)\<`T`\>

***

### FunctionContext

#### Extended by

- [`QueryCtx`](#queryctx)
- [`MutationCtx`](#mutationctx)
- [`ActionCtx`](#actionctx)

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-auth-1"></a> `auth?` | [`AuthContext`](#authcontext) |
| <a id="property-db-1"></a> `db?` | [`DatabaseReader`](#databasereader)\<`DataModel`\> |
| <a id="property-http-1"></a> `http?` | [`HttpContext`](#httpcontext) |
| <a id="property-scheduler-1"></a> `scheduler?` | [`SchedulerContext`](#schedulercontext) |
| <a id="property-storage-1"></a> `storage?` | [`StorageReader`](#storagereader) |

#### Methods

##### runAction()?

```ts
optional runAction<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

##### runMutation()?

```ts
optional runMutation<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

##### runQuery()?

```ts
optional runQuery<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

***

### FunctionDefinition

#### Extended by

- [`QueryDef`](#querydef)
- [`MutationDef`](#mutationdef)
- [`ActionDef`](#actiondef)
- [`HttpActionDef`](#httpactiondef)

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Returns` |
| `Ctx` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-args-2"></a> `args` | [`Validator`](pbvex-values.md#validator)\<`Args`\> |
| <a id="property-exportname-1"></a> `exportName` | `string` |
| <a id="property-handler-1"></a> `handler` | (`ctx`, `args`) => `Returns` \| `Promise`\<`Returns`\> |
| <a id="property-modulepath-1"></a> `modulePath` | `string` |
| <a id="property-name-2"></a> `name?` | `string` |
| <a id="property-returns-1"></a> `returns` | [`Validator`](pbvex-values.md#validator)\<`Returns`\> |
| <a id="property-route-1"></a> `route?` | `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\> |
| <a id="property-type-1"></a> `type` | [`FunctionType`](#functiontype) |
| <a id="property-visibility-1"></a> `visibility` | [`Visibility`](#visibility-1) |

***

### FunctionOptions

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Returns` |
| `Ctx` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-args-3"></a> `args?` | [`ArgDefinition`](#argdefinition)\<`Args`\> |
| <a id="property-handler-2"></a> `handler` | (`ctx`, `args`) => `Returns` \| `Promise`\<`Returns`\> |
| <a id="property-returns-2"></a> `returns?` | [`ReturnDefinition`](#returndefinition)\<`Returns`\> |
| <a id="property-route-2"></a> `route?` | `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\> |

***

### GenericDocument

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-_creationtime"></a> `_creationTime` | `number` |
| <a id="property-_id"></a> `_id` | [`GenericId`](pbvex-values.md#genericid)\<`string`\> |

***

### Headers

#### Methods

##### \[iterator\]()

```ts
iterator: IterableIterator<[string, string]>;
```

###### Returns

`IterableIterator`\<\[`string`, `string`\]\>

##### append()

```ts
append(name, value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `value` | `string` |

###### Returns

`void`

##### delete()

```ts
delete(name): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`void`

##### entries()

```ts
entries(): IterableIterator<[string, string]>;
```

###### Returns

`IterableIterator`\<\[`string`, `string`\]\>

##### forEach()

```ts
forEach(callback, thisArg?): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `callback` | (`value`, `name`, `headers`) => `void` |
| `thisArg?` | `any` |

###### Returns

`void`

##### get()

```ts
get(name): string | null;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`string` \| `null`

##### has()

```ts
has(name): boolean;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`boolean`

##### keys()

```ts
keys(): IterableIterator<string>;
```

###### Returns

`IterableIterator`\<`string`\>

##### set()

```ts
set(name, value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `value` | `string` |

###### Returns

`void`

##### values()

```ts
values(): IterableIterator<string>;
```

###### Returns

`IterableIterator`\<`string`\>

***

### HttpActionCtx

#### Extends

- [`ActionCtx`](#actionctx)\<`DataModel`, `TemplateName`\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |
| `TemplateName` *extends* `string` | `string` |

#### Properties

| Property | Type | Inherited from |
| ------ | ------ | ------ |
| <a id="property-auth-2"></a> `auth` | [`AuthContext`](#authcontext) | [`ActionCtx`](#actionctx).[`auth`](#property-auth) |
| <a id="property-db-2"></a> `db?` | `undefined` | [`ActionCtx`](#actionctx).[`db`](#property-db) |
| <a id="property-email-1"></a> `email` | [`EmailContext`](#emailcontext)\<`TemplateName`\> | [`ActionCtx`](#actionctx).[`email`](#property-email) |
| <a id="property-http-2"></a> `http` | [`HttpContext`](#httpcontext) | [`ActionCtx`](#actionctx).[`http`](#property-http) |
| <a id="property-scheduler-2"></a> `scheduler` | [`SchedulerContext`](#schedulercontext) | [`ActionCtx`](#actionctx).[`scheduler`](#property-scheduler) |
| <a id="property-storage-2"></a> `storage` | [`StorageContext`](#storagecontext) | [`ActionCtx`](#actionctx).[`storage`](#property-storage) |

#### Methods

##### run()

```ts
run<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"` \| `"action"` \| `"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`ActionCtx`](#actionctx).[`run`](#run)

##### runAction()

```ts
runAction<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`ActionCtx`](#actionctx).[`runAction`](#runaction)

##### runMutation()

```ts
runMutation<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`ActionCtx`](#actionctx).[`runMutation`](#runmutation)

##### runQuery()

```ts
runQuery<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`ActionCtx`](#actionctx).[`runQuery`](#runquery)

***

### HttpActionDef

#### Extends

- [`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `Ctx`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Returns` |
| `Ctx` |

#### Properties

| Property | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-args-4"></a> `args` | [`Validator`](pbvex-values.md#validator)\<`Args`\> | - | [`FunctionDefinition`](#functiondefinition).[`args`](#property-args-2) |
| <a id="property-exportname-2"></a> `exportName` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`exportName`](#property-exportname-1) |
| <a id="property-handler-3"></a> `handler` | (`ctx`, `args`) => `Returns` \| `Promise`\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`handler`](#property-handler-1) |
| <a id="property-modulepath-2"></a> `modulePath` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`modulePath`](#property-modulepath-1) |
| <a id="property-name-3"></a> `name?` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`name`](#property-name-2) |
| <a id="property-returns-3"></a> `returns` | [`Validator`](pbvex-values.md#validator)\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`returns`](#property-returns-1) |
| <a id="property-route-3"></a> `route?` | `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\> | - | [`FunctionDefinition`](#functiondefinition).[`route`](#property-route-1) |
| <a id="property-type-2"></a> `type` | `"httpAction"` | [`FunctionDefinition`](#functiondefinition).[`type`](#property-type-1) | - |
| <a id="property-visibility-2"></a> `visibility` | [`Visibility`](#visibility-1) | - | [`FunctionDefinition`](#functiondefinition).[`visibility`](#property-visibility-1) |

***

### HttpContext

#### Methods

##### send()

```ts
send(options): Promise<HttpSendResponse>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`HttpSendOptions`](#httpsendoptions) |

###### Returns

`Promise`\<[`HttpSendResponse`](#httpsendresponse)\>

***

### HttpSendOptions

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-body"></a> `body?` | `string` \| `ArrayBuffer` \| `Uint8Array`\<`ArrayBufferLike`\> |
| <a id="property-headers"></a> `headers?` | `Readonly`\<`Record`\<`string`, `string`\>\> |
| <a id="property-method"></a> `method?` | `"GET"` \| `"HEAD"` \| `"POST"` \| `"PUT"` \| `"PATCH"` \| `"DELETE"` |
| <a id="property-timeoutms"></a> `timeoutMs?` | `number` |
| <a id="property-url"></a> `url` | `string` |

***

### HttpSendResponse

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-body-1"></a> `body` | `readonly` | `Uint8Array` |
| <a id="property-headers-1"></a> `headers` | `readonly` | `Readonly`\<`Record`\<`string`, readonly `string`[]\>\> |
| <a id="property-json"></a> `json` | `readonly` | `unknown` |
| <a id="property-statuscode"></a> `statusCode` | `readonly` | `number` |

***

### IndexDefinition

#### Extends

- `IndexDefinitionJson`

#### Properties

| Property | Modifier | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-fields"></a> `fields` | `readonly` | readonly `string`[] | `IndexDefinitionJson.fields` | - |
| <a id="property-name-4"></a> `name` | `readonly` | `string` | - | `IndexDefinitionJson.name` |

#### Methods

##### toJSON()

```ts
toJSON(): IndexDefinitionJson;
```

###### Returns

`IndexDefinitionJson`

***

### IndexInfo

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-fields-1"></a> `fields` | readonly `string`[] |

***

### IndexRangeBuilder

#### Extends

- [`LowerBoundIndexRangeBuilder`](#lowerboundindexrangebuilder)\<`TableName`, `DataModel`, `IndexFields`\[`FieldNum`\]\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TableName` *extends* `string` | - |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | - |
| `IndexFields` *extends* readonly `string`[] | - |
| `FieldNum` *extends* `number` | `0` |

#### Methods

##### eq()

```ts
eq(fieldName, value): PlusOne<FieldNum> extends IndexFields["length"] ? IndexRange : IndexRangeBuilder<TableName, DataModel, IndexFields, PlusOne<FieldNum>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFields`\[`FieldNum`\] |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFields`\[`FieldNum`\]\> |

###### Returns

`PlusOne`\<`FieldNum`\> *extends* `IndexFields`\[`"length"`\] ? [`IndexRange`](#abstract-indexrange) : [`IndexRangeBuilder`](#indexrangebuilder)\<`TableName`, `DataModel`, `IndexFields`, `PlusOne`\<`FieldNum`\>\>

##### gt()

```ts
gt(fieldName, value): UpperBoundIndexRangeBuilder<TableName, DataModel, IndexFields[FieldNum]>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFields`\[`FieldNum`\] |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFields`\[`FieldNum`\]\> |

###### Returns

[`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder)\<`TableName`, `DataModel`, `IndexFields`\[`FieldNum`\]\>

###### Inherited from

[`LowerBoundIndexRangeBuilder`](#lowerboundindexrangebuilder).[`gt`](#gt-2)

##### gte()

```ts
gte(fieldName, value): UpperBoundIndexRangeBuilder<TableName, DataModel, IndexFields[FieldNum]>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFields`\[`FieldNum`\] |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFields`\[`FieldNum`\]\> |

###### Returns

[`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder)\<`TableName`, `DataModel`, `IndexFields`\[`FieldNum`\]\>

###### Inherited from

[`LowerBoundIndexRangeBuilder`](#lowerboundindexrangebuilder).[`gte`](#gte-2)

##### lt()

```ts
lt(fieldName, value): IndexRange;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFields`\[`FieldNum`\] |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFields`\[`FieldNum`\]\> |

###### Returns

[`IndexRange`](#abstract-indexrange)

###### Inherited from

[`LowerBoundIndexRangeBuilder`](#lowerboundindexrangebuilder).[`lt`](#lt-2)

##### lte()

```ts
lte(fieldName, value): IndexRange;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFields`\[`FieldNum`\] |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFields`\[`FieldNum`\]\> |

###### Returns

[`IndexRange`](#abstract-indexrange)

###### Inherited from

[`LowerBoundIndexRangeBuilder`](#lowerboundindexrangebuilder).[`lte`](#lte-2)

***

### LowerBoundIndexRangeBuilder

#### Extends

- [`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder)\<`TableName`, `DataModel`, `IndexFieldName`\>

#### Extended by

- [`IndexRangeBuilder`](#indexrangebuilder)

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `IndexFieldName` *extends* `string` |

#### Methods

##### gt()

```ts
gt(fieldName, value): UpperBoundIndexRangeBuilder<TableName, DataModel, IndexFieldName>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFieldName` |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFieldName`\> |

###### Returns

[`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder)\<`TableName`, `DataModel`, `IndexFieldName`\>

##### gte()

```ts
gte(fieldName, value): UpperBoundIndexRangeBuilder<TableName, DataModel, IndexFieldName>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFieldName` |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFieldName`\> |

###### Returns

[`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder)\<`TableName`, `DataModel`, `IndexFieldName`\>

##### lt()

```ts
lt(fieldName, value): IndexRange;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFieldName` |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFieldName`\> |

###### Returns

[`IndexRange`](#abstract-indexrange)

###### Inherited from

[`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder).[`lt`](#lt-3)

##### lte()

```ts
lte(fieldName, value): IndexRange;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFieldName` |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFieldName`\> |

###### Returns

[`IndexRange`](#abstract-indexrange)

###### Inherited from

[`UpperBoundIndexRangeBuilder`](#upperboundindexrangebuilder).[`lte`](#lte-3)

***

### MigrationContext

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-activationtime"></a> `activationTime` | `readonly` | `number` |
| <a id="property-migrationid"></a> `migrationId` | `readonly` | `string` |

#### Methods

##### fail()

```ts
fail(message): never;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |

###### Returns

`never`

***

### MigrationDefinition

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `From` *extends* [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> | [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> |
| `To` *extends* [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> | [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> |
| `Table` *extends* `string` | `string` |

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-down"></a> `down` | `readonly` | (`newDoc`, `ctx`) => `MigrationOutput`\<`ValidatorInput`\<`From`\>\> |
| <a id="property-from"></a> `from` | `readonly` | `From` |
| <a id="property-id"></a> `id` | `readonly` | `string` |
| <a id="property-kind-2"></a> `kind` | `readonly` | `"pbvex.migration"` |
| <a id="property-mode"></a> `mode` | `readonly` | `"transactional"` |
| <a id="property-table"></a> `table` | `readonly` | `Table` |
| <a id="property-to-1"></a> `to` | `readonly` | `To` |
| <a id="property-up"></a> `up` | `readonly` | (`oldDoc`, `ctx`) => `MigrationOutput`\<`ValidatorInput`\<`To`\>\> |

***

### MigrationOptions

#### Type Parameters

| Type Parameter |
| ------ |
| `From` *extends* [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> |
| `To` *extends* [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> |
| `Table` *extends* `string` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-down-1"></a> `down` | (`newDoc`, `ctx`) => `MigrationOutput`\<`ValidatorInput`\<`From`\>\> |
| <a id="property-from-1"></a> `from` | `From` |
| <a id="property-id-1"></a> `id` | `string` |
| <a id="property-mode-1"></a> `mode` | `"transactional"` |
| <a id="property-table-1"></a> `table` | `Table` |
| <a id="property-to-2"></a> `to` | `To` |
| <a id="property-up-1"></a> `up` | (`oldDoc`, `ctx`) => `MigrationOutput`\<`ValidatorInput`\<`To`\>\> |

***

### MutationCtx

#### Extends

- [`FunctionContext`](#functioncontext)\<`DataModel`\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Properties

| Property | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-auth-3"></a> `auth` | [`AuthContext`](#authcontext) | [`FunctionContext`](#functioncontext).[`auth`](#property-auth-1) | - |
| <a id="property-db-3"></a> `db` | [`DatabaseWriter`](#databasewriter)\<`DataModel`\> | [`FunctionContext`](#functioncontext).[`db`](#property-db-1) | - |
| <a id="property-http-3"></a> `http?` | [`HttpContext`](#httpcontext) | - | [`FunctionContext`](#functioncontext).[`http`](#property-http-1) |
| <a id="property-scheduler-3"></a> `scheduler` | [`SchedulerContext`](#schedulercontext) | [`FunctionContext`](#functioncontext).[`scheduler`](#property-scheduler-1) | - |
| <a id="property-storage-3"></a> `storage` | [`StorageContext`](#storagecontext) | [`FunctionContext`](#functioncontext).[`storage`](#property-storage-1) | - |

#### Methods

##### runAction()?

```ts
optional runAction<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`FunctionContext`](#functioncontext).[`runAction`](#runaction-1)

##### runMutation()?

```ts
optional runMutation<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`FunctionContext`](#functioncontext).[`runMutation`](#runmutation-1)

##### runQuery()?

```ts
optional runQuery<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`FunctionContext`](#functioncontext).[`runQuery`](#runquery-1)

***

### MutationDef

#### Extends

- [`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `Ctx`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Returns` |
| `Ctx` |

#### Properties

| Property | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-args-5"></a> `args` | [`Validator`](pbvex-values.md#validator)\<`Args`\> | - | [`FunctionDefinition`](#functiondefinition).[`args`](#property-args-2) |
| <a id="property-exportname-3"></a> `exportName` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`exportName`](#property-exportname-1) |
| <a id="property-handler-4"></a> `handler` | (`ctx`, `args`) => `Returns` \| `Promise`\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`handler`](#property-handler-1) |
| <a id="property-modulepath-3"></a> `modulePath` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`modulePath`](#property-modulepath-1) |
| <a id="property-name-5"></a> `name?` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`name`](#property-name-2) |
| <a id="property-returns-4"></a> `returns` | [`Validator`](pbvex-values.md#validator)\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`returns`](#property-returns-1) |
| <a id="property-route-4"></a> `route?` | `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\> | - | [`FunctionDefinition`](#functiondefinition).[`route`](#property-route-1) |
| <a id="property-type-3"></a> `type` | `"mutation"` | [`FunctionDefinition`](#functiondefinition).[`type`](#property-type-1) | - |
| <a id="property-visibility-3"></a> `visibility` | [`Visibility`](#visibility-1) | - | [`FunctionDefinition`](#functiondefinition).[`visibility`](#property-visibility-1) |

***

### OrderedQuery

#### Extended by

- [`Query`](#query-2)

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Methods

##### collect()

```ts
collect(): Promise<DocumentByName<DataModel, TableName>[]>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[]\>

##### filter()

```ts
filter(predicate): this;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `predicate` | (`q`) => [`Expression`](#abstract-expression)\<`boolean`\> |

###### Returns

`this`

##### first()

```ts
first(): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

##### paginate()

```ts
paginate(opts): Promise<PaginationResult<TableName, DataModel>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `opts` | [`PaginationOptions`](#paginationoptions) |

###### Returns

`Promise`\<[`PaginationResult`](#paginationresult)\<`TableName`, `DataModel`\>\>

##### take()

```ts
take(n): Promise<DocumentByName<DataModel, TableName>[]>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `n` | `number` |

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[]\>

##### unique()

```ts
unique(): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

***

### PaginationOptions

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-cursor"></a> `cursor` | `string` \| `null` |
| <a id="property-numitems"></a> `numItems` | `number` |

***

### PaginationResult

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-continuecursor"></a> `continueCursor` | `string` | Opaque cursor for the next page; the runtime emits an empty string when `isDone` is true. |
| <a id="property-isdone"></a> `isDone` | `boolean` | True when pagination is complete and there is no next page. |
| <a id="property-page"></a> `page` | [`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[] | Documents in this page. |

***

### Query

#### Extends

- [`OrderedQuery`](#orderedquery)\<`TableName`, `DataModel`\>

#### Extended by

- [`QueryInitializer`](#queryinitializer)

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Methods

##### collect()

```ts
collect(): Promise<DocumentByName<DataModel, TableName>[]>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[]\>

###### Inherited from

[`OrderedQuery`](#orderedquery).[`collect`](#collect)

##### filter()

```ts
filter(predicate): this;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `predicate` | (`q`) => [`Expression`](#abstract-expression)\<`boolean`\> |

###### Returns

`this`

###### Inherited from

[`OrderedQuery`](#orderedquery).[`filter`](#filter)

##### first()

```ts
first(): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

###### Inherited from

[`OrderedQuery`](#orderedquery).[`first`](#first)

##### order()

```ts
order(direction): OrderedQuery<TableName, DataModel>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `direction` | `"asc"` \| `"desc"` |

###### Returns

[`OrderedQuery`](#orderedquery)\<`TableName`, `DataModel`\>

##### paginate()

```ts
paginate(opts): Promise<PaginationResult<TableName, DataModel>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `opts` | [`PaginationOptions`](#paginationoptions) |

###### Returns

`Promise`\<[`PaginationResult`](#paginationresult)\<`TableName`, `DataModel`\>\>

###### Inherited from

[`OrderedQuery`](#orderedquery).[`paginate`](#paginate)

##### take()

```ts
take(n): Promise<DocumentByName<DataModel, TableName>[]>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `n` | `number` |

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[]\>

###### Inherited from

[`OrderedQuery`](#orderedquery).[`take`](#take)

##### unique()

```ts
unique(): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

###### Inherited from

[`OrderedQuery`](#orderedquery).[`unique`](#unique)

***

### QueryCtx

#### Extends

- [`FunctionContext`](#functioncontext)\<`DataModel`\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Properties

| Property | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-auth-4"></a> `auth` | [`AuthContext`](#authcontext) | [`FunctionContext`](#functioncontext).[`auth`](#property-auth-1) | - |
| <a id="property-db-4"></a> `db` | [`DatabaseReader`](#databasereader)\<`DataModel`\> | [`FunctionContext`](#functioncontext).[`db`](#property-db-1) | - |
| <a id="property-http-4"></a> `http?` | [`HttpContext`](#httpcontext) | - | [`FunctionContext`](#functioncontext).[`http`](#property-http-1) |
| <a id="property-scheduler-4"></a> `scheduler?` | [`SchedulerContext`](#schedulercontext) | - | [`FunctionContext`](#functioncontext).[`scheduler`](#property-scheduler-1) |
| <a id="property-storage-4"></a> `storage` | [`StorageReader`](#storagereader) | [`FunctionContext`](#functioncontext).[`storage`](#property-storage-1) | - |

#### Methods

##### runAction()?

```ts
optional runAction<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`FunctionContext`](#functioncontext).[`runAction`](#runaction-1)

##### runMutation()?

```ts
optional runMutation<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`FunctionContext`](#functioncontext).[`runMutation`](#runmutation-1)

##### runQuery()?

```ts
optional runQuery<Ref>(ref, ...args): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`FunctionReturnType`](#functionreturntype)\<`Ref`\>\>

###### Inherited from

[`FunctionContext`](#functioncontext).[`runQuery`](#runquery-1)

***

### QueryDef

#### Extends

- [`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `Ctx`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Returns` |
| `Ctx` |

#### Properties

| Property | Type | Overrides | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-args-6"></a> `args` | [`Validator`](pbvex-values.md#validator)\<`Args`\> | - | [`FunctionDefinition`](#functiondefinition).[`args`](#property-args-2) |
| <a id="property-exportname-4"></a> `exportName` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`exportName`](#property-exportname-1) |
| <a id="property-handler-5"></a> `handler` | (`ctx`, `args`) => `Returns` \| `Promise`\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`handler`](#property-handler-1) |
| <a id="property-modulepath-4"></a> `modulePath` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`modulePath`](#property-modulepath-1) |
| <a id="property-name-6"></a> `name?` | `string` | - | [`FunctionDefinition`](#functiondefinition).[`name`](#property-name-2) |
| <a id="property-returns-5"></a> `returns` | [`Validator`](pbvex-values.md#validator)\<`Returns`\> | - | [`FunctionDefinition`](#functiondefinition).[`returns`](#property-returns-1) |
| <a id="property-route-5"></a> `route?` | `Readonly`\<\{ `method`: `string`; `path?`: `string`; `pathPrefix?`: `string`; \}\> | - | [`FunctionDefinition`](#functiondefinition).[`route`](#property-route-1) |
| <a id="property-type-4"></a> `type` | `"query"` | [`FunctionDefinition`](#functiondefinition).[`type`](#property-type-1) | - |
| <a id="property-visibility-4"></a> `visibility` | [`Visibility`](#visibility-1) | - | [`FunctionDefinition`](#functiondefinition).[`visibility`](#property-visibility-1) |

***

### QueryInitializer

#### Extends

- [`Query`](#query-2)\<`TableName`, `DataModel`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

#### Methods

##### collect()

```ts
collect(): Promise<DocumentByName<DataModel, TableName>[]>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[]\>

###### Inherited from

[`Query`](#query-2).[`collect`](#collect-1)

##### filter()

```ts
filter(predicate): this;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `predicate` | (`q`) => [`Expression`](#abstract-expression)\<`boolean`\> |

###### Returns

`this`

###### Inherited from

[`Query`](#query-2).[`filter`](#filter-1)

##### first()

```ts
first(): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

###### Inherited from

[`Query`](#query-2).[`first`](#first-1)

##### fullTableScan()

```ts
fullTableScan(): Query<TableName, DataModel>;
```

###### Returns

[`Query`](#query-2)\<`TableName`, `DataModel`\>

##### order()

```ts
order(direction): OrderedQuery<TableName, DataModel>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `direction` | `"asc"` \| `"desc"` |

###### Returns

[`OrderedQuery`](#orderedquery)\<`TableName`, `DataModel`\>

###### Inherited from

[`Query`](#query-2).[`order`](#order)

##### paginate()

```ts
paginate(opts): Promise<PaginationResult<TableName, DataModel>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `opts` | [`PaginationOptions`](#paginationoptions) |

###### Returns

`Promise`\<[`PaginationResult`](#paginationresult)\<`TableName`, `DataModel`\>\>

###### Inherited from

[`Query`](#query-2).[`paginate`](#paginate-1)

##### take()

```ts
take(n): Promise<DocumentByName<DataModel, TableName>[]>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `n` | `number` |

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>[]\>

###### Inherited from

[`Query`](#query-2).[`take`](#take-1)

##### unique()

```ts
unique(): Promise<DocumentByName<DataModel, TableName> | null>;
```

###### Returns

`Promise`\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\> \| `null`\>

###### Inherited from

[`Query`](#query-2).[`unique`](#unique-1)

##### withIndex()

```ts
withIndex<IndexName>(indexName, range?): Query<TableName, DataModel>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `IndexName` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `indexName` | `IndexName` |
| `range?` | (`q`) => [`IndexRange`](#abstract-indexrange) |

###### Returns

[`Query`](#query-2)\<`TableName`, `DataModel`\>

***

### Request

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-body-2"></a> `body` | `readonly` | `Uint8Array`\<`ArrayBufferLike`\> \| `null` |
| <a id="property-bodyused"></a> `bodyUsed` | `readonly` | `boolean` |
| <a id="property-headers-2"></a> `headers` | `readonly` | [`Headers`](#headers) |
| <a id="property-method-1"></a> `method` | `readonly` | `string` |
| <a id="property-url-1"></a> `url` | `readonly` | `string` |

#### Methods

##### arrayBuffer()

```ts
arrayBuffer(): Promise<ArrayBuffer>;
```

###### Returns

`Promise`\<`ArrayBuffer`\>

##### json()

```ts
json(): Promise<any>;
```

###### Returns

`Promise`\<`any`\>

##### text()

```ts
text(): Promise<string>;
```

###### Returns

`Promise`\<`string`\>

***

### Response

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-body-3"></a> `body` | `readonly` | `Uint8Array`\<`ArrayBufferLike`\> \| `null` |
| <a id="property-bodyused-1"></a> `bodyUsed` | `readonly` | `boolean` |
| <a id="property-headers-3"></a> `headers` | `readonly` | [`Headers`](#headers) |
| <a id="property-ok"></a> `ok` | `readonly` | `boolean` |
| <a id="property-status"></a> `status` | `readonly` | `number` |
| <a id="property-statustext"></a> `statusText` | `readonly` | `string` |
| <a id="property-type-5"></a> `type` | `readonly` | `string` |
| <a id="property-url-2"></a> `url` | `readonly` | `string` |

#### Methods

##### arrayBuffer()

```ts
arrayBuffer(): Promise<ArrayBuffer>;
```

###### Returns

`Promise`\<`ArrayBuffer`\>

##### json()

```ts
json(): Promise<any>;
```

###### Returns

`Promise`\<`any`\>

##### text()

```ts
text(): Promise<string>;
```

###### Returns

`Promise`\<`string`\>

***

### SchedulerContext

#### Methods

##### cancel()

```ts
cancel(id): Promise<void>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | [`JobId`](#jobid) |

###### Returns

`Promise`\<`void`\>

##### runAfter()

```ts
runAfter<Ref>(
   delayMs, 
   func, 
   ...args
): Promise<JobId>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`SchedulableFunctionReference`](#schedulablefunctionreference)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `delayMs` | `number` |
| `func` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`JobId`](#jobid)\>

##### runAt()

```ts
runAt<Ref>(
   when, 
   func, 
   ...args
): Promise<JobId>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`SchedulableFunctionReference`](#schedulablefunctionreference)\<`any`, `any`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `when` | `number` \| `Date` |
| `func` | `Ref` |
| ...`args` | [`OptionalRestArgs`](#optionalrestargs)\<`Ref`\> |

###### Returns

`Promise`\<[`JobId`](#jobid)\>

***

### SchemaDefinition

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Tables` *extends* `Record`\<`string`, [`TableDefinition`](#tabledefinition)\> | `Record`\<`string`, [`TableDefinition`](#tabledefinition)\> |

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-kind-3"></a> `kind` | `readonly` | `"schema"` |
| <a id="property-tablenames"></a> `tableNames` | `readonly` | readonly keyof `Tables` & `string`[] |
| <a id="property-tables"></a> `tables` | `readonly` | `Readonly`\<`BoundTables`\<`Tables`\> & `Record`\<`string`, \| [`SchemaTableDefinition`](#schematabledefinition)\<`string`\> \| `undefined`\>\> |

#### Methods

##### getTable()

```ts
getTable<Name>(name): BoundTable<Tables[Name], Name>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Name` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `Name` |

###### Returns

`BoundTable`\<`Tables`\[`Name`\], `Name`\>

##### toJSON()

```ts
toJSON(): SchemaDefinitionJson;
```

###### Returns

`SchemaDefinitionJson`

***

### StorageContext

#### Extends

- [`StorageReader`](#storagereader)

#### Properties

| Property | Type | Inherited from |
| ------ | ------ | ------ |
| <a id="property-delete"></a> `delete` | (`id`) => `Promise`\<`void`\> | - |
| <a id="property-generateuploadurl"></a> `generateUploadUrl` | (`options?`) => `Promise`\<`string`\> | - |
| <a id="property-getmetadata"></a> `getMetadata` | (`id`) => `Promise`\< \| `Readonly`\<\{ `contentType`: `string`; `createdBy`: `string`; `extension`: `string`; `filename`: `string`; `kind`: `"file"`; `sha256`: `string`; `size`: `number`; `storageId`: [`StorageId`](#storageid); \}\> \| [`StorageImageMetadata`](#storageimagemetadata) \| `null`\> | [`StorageReader`](#storagereader).[`getMetadata`](#property-getmetadata-1) |
| <a id="property-geturl"></a> `getUrl` | (`id`, `options?`) => `Promise`\<`string` \| `null`\> | [`StorageReader`](#storagereader).[`getUrl`](#property-geturl-1) |

***

### StorageGetUrlOptions

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-mode-2"></a> `mode` | `"public"` \| `"identity"` \| `"capability"` | Identity-bound URLs are the default and require the caller's bearer token. Capability URLs authorize anyone possessing the short-lived signed URL. Public URLs are stable, CDN-cacheable bearer URLs that remain valid until deletion. |

***

### StorageImageUploadOptions

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-field"></a> `field` | `string` | Top-level field declared with `v.image()`. |
| <a id="property-table-2"></a> `table` | `string` | Top-level schema table containing the image field. |

***

### StorageReader

#### Extended by

- [`StorageContext`](#storagecontext)

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-getmetadata-1"></a> `getMetadata` | (`id`) => `Promise`\< \| `Readonly`\<\{ `contentType`: `string`; `createdBy`: `string`; `extension`: `string`; `filename`: `string`; `kind`: `"file"`; `sha256`: `string`; `size`: `number`; `storageId`: [`StorageId`](#storageid); \}\> \| [`StorageImageMetadata`](#storageimagemetadata) \| `null`\> |
| <a id="property-geturl-1"></a> `getUrl` | (`id`, `options?`) => `Promise`\<`string` \| `null`\> |

***

### TableDefinition

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Fields` *extends* `Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\> | `Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\> |

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-fields-2"></a> `fields` | `readonly` | `Readonly`\<`Fields`\> |
| <a id="property-indexes"></a> `indexes?` | `readonly` | readonly [`IndexDefinition`](#indexdefinition)[] |
| <a id="property-kind-4"></a> `kind` | `readonly` | `"table"` |
| <a id="property-tablename"></a> `tableName` | `readonly` | `string` |

#### Methods

##### index()

```ts
index<KS>(name, fields): TableDefinition<Fields>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `KS` *extends* readonly `IndexableFieldPaths`\<`Fields`\>[] |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `fields` | `KS` |

###### Returns

[`TableDefinition`](#tabledefinition)\<`Fields`\>

##### toJSON()

```ts
toJSON(): TableDefinitionJson;
```

###### Returns

`TableDefinitionJson`

***

### TableInfo

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Document` *extends* [`GenericDocument`](#genericdocument) | [`GenericDocument`](#genericdocument) |
| `Indexes` *extends* `Record`\<`string`, [`IndexInfo`](#indexinfo)\> \| `never` | `Record`\<`string`, [`IndexInfo`](#indexinfo)\> |
| `Insert` *extends* `Record`\<`string`, `any`\> | [`WithoutSystemFields`](#withoutsystemfields)\<`Document`\> |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-document"></a> `document` | `Document` |
| <a id="property-indexes-1"></a> `indexes?` | `Indexes` |
| <a id="property-insert"></a> `insert` | `Insert` |

***

### TextDecoder

#### Methods

##### decode()

```ts
decode(input?): string;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input?` | `ArrayBuffer` \| `ArrayBufferView`\<`ArrayBufferLike`\> \| `null` |

###### Returns

`string`

***

### TextEncoder

#### Methods

##### encode()

```ts
encode(s): Uint8Array;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `s` | `string` |

###### Returns

`Uint8Array`

***

### UpperBoundIndexRangeBuilder

#### Extends

- [`IndexRange`](#abstract-indexrange)

#### Extended by

- [`LowerBoundIndexRangeBuilder`](#lowerboundindexrangebuilder)

#### Type Parameters

| Type Parameter |
| ------ |
| `TableName` *extends* `string` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `IndexFieldName` *extends* `string` |

#### Methods

##### lt()

```ts
lt(fieldName, value): IndexRange;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFieldName` |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFieldName`\> |

###### Returns

[`IndexRange`](#abstract-indexrange)

##### lte()

```ts
lte(fieldName, value): IndexRange;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fieldName` | `IndexFieldName` |
| `value` | [`FieldTypeFromFieldPath`](#fieldtypefromfieldpath)\<[`DocumentByName`](#documentbyname)\<`DataModel`, `TableName`\>, `IndexFieldName`\> |

###### Returns

[`IndexRange`](#abstract-indexrange)

***

### URL

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-hash"></a> `hash` | `string` |
| <a id="property-host"></a> `host` | `string` |
| <a id="property-hostname"></a> `hostname` | `string` |
| <a id="property-href"></a> `href` | `string` |
| <a id="property-origin"></a> `origin` | `string` |
| <a id="property-password"></a> `password` | `string` |
| <a id="property-pathname"></a> `pathname` | `string` |
| <a id="property-port"></a> `port` | `string` |
| <a id="property-protocol"></a> `protocol` | `string` |
| <a id="property-search"></a> `search` | `string` |
| <a id="property-searchparams"></a> `searchParams` | [`URLSearchParams`](#urlsearchparams) |
| <a id="property-username"></a> `username` | `string` |

#### Methods

##### toJSON()

```ts
toJSON(): string;
```

###### Returns

`string`

##### toString()

```ts
toString(): string;
```

###### Returns

`string`

***

### URLSearchParams

#### Methods

##### \[iterator\]()

```ts
iterator: IterableIterator<[string, string]>;
```

###### Returns

`IterableIterator`\<\[`string`, `string`\]\>

##### append()

```ts
append(name, value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `value` | `string` |

###### Returns

`void`

##### delete()

```ts
delete(name): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`void`

##### entries()

```ts
entries(): IterableIterator<[string, string]>;
```

###### Returns

`IterableIterator`\<\[`string`, `string`\]\>

##### forEach()

```ts
forEach(callback, thisArg?): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `callback` | (`value`, `name`, `params`) => `void` |
| `thisArg?` | `any` |

###### Returns

`void`

##### get()

```ts
get(name): string | null;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`string` \| `null`

##### getAll()

```ts
getAll(name): string[];
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`string`[]

##### has()

```ts
has(name): boolean;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |

###### Returns

`boolean`

##### keys()

```ts
keys(): IterableIterator<string>;
```

###### Returns

`IterableIterator`\<`string`\>

##### set()

```ts
set(name, value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `value` | `string` |

###### Returns

`void`

##### toString()

```ts
toString(): string;
```

###### Returns

`string`

##### values()

```ts
values(): IterableIterator<string>;
```

###### Returns

`IterableIterator`\<`string`\>

***

### UserIdentity

#### Indexable

```ts
[claim: string]: any
```

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-birthday"></a> `birthday?` | `string` |
| <a id="property-email-2"></a> `email?` | `string` |
| <a id="property-emailverified"></a> `emailVerified?` | `boolean` |
| <a id="property-familyname"></a> `familyName?` | `string` |
| <a id="property-gender"></a> `gender?` | `string` |
| <a id="property-givenname"></a> `givenName?` | `string` |
| <a id="property-issuer"></a> `issuer` | `string` |
| <a id="property-language"></a> `language?` | `string` |
| <a id="property-name-7"></a> `name?` | `string` |
| <a id="property-nickname"></a> `nickname?` | `string` |
| <a id="property-phonenumber"></a> `phoneNumber?` | `string` |
| <a id="property-phonenumberverified"></a> `phoneNumberVerified?` | `boolean` |
| <a id="property-pictureurl"></a> `pictureUrl?` | `string` |
| <a id="property-preferredusername"></a> `preferredUsername?` | `string` |
| <a id="property-profileurl"></a> `profileUrl?` | `string` |
| <a id="property-subject"></a> `subject` | `string` |
| <a id="property-timezone"></a> `timezone?` | `string` |
| <a id="property-tokenidentifier"></a> `tokenIdentifier` | `string` |
| <a id="property-updatedat"></a> `updatedAt?` | `string` |

## Type Aliases

### ApplicationErrorCategory

```ts
type ApplicationErrorCategory = "bad_request" | "unauthorized" | "forbidden" | "not_found" | "conflict";
```

***

### ArgDefinition

```ts
type ArgDefinition<Args> = 
  | Validator<Args>
  | { [K in keyof Args]: Validator<Args[K]> };
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |

***

### BodyInit

```ts
type BodyInit = string | Uint8Array | ArrayBuffer | null;
```

***

### DocumentByName

```ts
type DocumentByName<DataModel, TableName> = DataModel[TableName]["document"];
```

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `TableName` *extends* [`TableNamesInDataModel`](#tablenamesindatamodel)\<`DataModel`\> |

***

### EmailTemplateVariables

```ts
type EmailTemplateVariables = Readonly<Record<string, string | number | boolean | null>>;
```

***

### ExpressionOrValue

```ts
type ExpressionOrValue<T> = Expression<T> | T;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`Value`](#value) \| `undefined` | [`Value`](#value) \| `undefined` |

***

### FieldPaths

```ts
type FieldPaths<TableInfo> = NestedFieldPaths<TableInfo["document"]>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `TableInfo` *extends* `object` |

***

### FieldTypeFromFieldPath

```ts
type FieldTypeFromFieldPath<Document, FieldPath> = FieldTypeAtPath<Document, FieldPath> extends Value | undefined ? FieldTypeAtPath<Document, FieldPath> : Value | undefined;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Document` *extends* [`GenericDocument`](#genericdocument) |
| `FieldPath` *extends* `string` |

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

### GenericDataModel

```ts
type GenericDataModel = Record<string, TableInfo>;
```

***

### HeadersInit

```ts
type HeadersInit = 
  | Headers
  | Record<string, string>
  | string[][]
  | undefined;
```

***

### HttpAction

```ts
type HttpAction<Args, Returns, Ctx> = HttpActionDef<Args, Returns, Ctx>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` *extends* [`Request`](#request) | [`Request`](#request) |
| `Returns` *extends* [`Response`](#response) | [`Response`](#response) |
| `Ctx` *extends* [`HttpActionCtx`](#httpactionctx) | [`HttpActionCtx`](#httpactionctx) |

***

### Id

```ts
type Id<TableName> = GenericId<TableName>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TableName` *extends* `string` | `string` |

***

### IndexNamesForTable

```ts
type IndexNamesForTable<DataModel, TableName> = NonNullable<NamedTableInfo<DataModel, TableName>["indexes"]> extends never ? never : keyof NonNullable<NamedTableInfo<DataModel, TableName>["indexes"]> & string;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `TableName` *extends* [`TableNamesInDataModel`](#tablenamesindatamodel)\<`DataModel`\> |

***

### InsertByName

```ts
type InsertByName<DataModel, TableName> = DataModel[TableName]["insert"];
```

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `TableName` *extends* [`TableNamesInDataModel`](#tablenamesindatamodel)\<`DataModel`\> |

***

### JobId

```ts
type JobId = string & object;
```

#### Type Declaration

##### \[jobIdBrand\]

```ts
readonly [jobIdBrand]: "JobId";
```

***

### JobID

```ts
type JobID = JobId;
```

***

### NamedIndex

```ts
type NamedIndex<DataModel, TableName, IndexName> = NonNullable<NamedTableInfo<DataModel, TableName>["indexes"]>[IndexName];
```

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `TableName` *extends* [`TableNamesInDataModel`](#tablenamesindatamodel)\<`DataModel`\> |
| `IndexName` *extends* [`IndexNamesForTable`](#indexnamesfortable)\<`DataModel`, `TableName`\> |

***

### NamedTableInfo

```ts
type NamedTableInfo<DataModel, TableName> = DataModel[TableName];
```

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |
| `TableName` *extends* [`TableNamesInDataModel`](#tablenamesindatamodel)\<`DataModel`\> |

***

### NumericValue

```ts
type NumericValue = number | bigint;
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

### PatchValue

```ts
type PatchValue<Document> = Partial<WithoutSystemFields<Document>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Document` *extends* [`GenericDocument`](#genericdocument) |

***

### RequestInit

```ts
type RequestInit = object;
```

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-body-4"></a> `body?` | [`BodyInit`](#bodyinit) |
| <a id="property-headers-4"></a> `headers?` | [`HeadersInit`](#headersinit) |
| <a id="property-method-2"></a> `method?` | `string` |

***

### ResponseInit

```ts
type ResponseInit = object;
```

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-headers-5"></a> `headers?` | [`HeadersInit`](#headersinit) |
| <a id="property-status-1"></a> `status?` | `number` |
| <a id="property-statustext-1"></a> `statusText?` | `string` |

***

### ReturnDefinition

```ts
type ReturnDefinition<Returns> = 
  | Validator<Returns>
  | { [K in keyof Returns]: Validator<Returns[K]> };
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Returns` |

***

### SchedulableFunctionReference

```ts
type SchedulableFunctionReference<Args, Return> = FunctionReference<"mutation" | "action", Args, Return, FunctionVisibility>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

***

### SchemaTableDefinition

```ts
type SchemaTableDefinition<TableName, Fields> = TableDefinition<Fields> & object;
```

#### Type Declaration

##### documentValidator

```ts
readonly documentValidator: ObjectValidatorFor<DocumentValidatorFields<Fields, TableName>>;
```

##### tableName

```ts
readonly tableName: TableName;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `TableName` *extends* `string` | - |
| `Fields` *extends* `Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\> | `Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\> |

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

### TableNamesInDataModel

```ts
type TableNamesInDataModel<DataModel> = keyof DataModel & string;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) |

***

### Value

```ts
type Value = any;
```

***

### Visibility

```ts
type Visibility = "public" | "internal";
```

***

### WithoutSystemFields

```ts
type WithoutSystemFields<Document> = Omit<Document, "_id" | "_creationTime">;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Document` *extends* [`GenericDocument`](#genericdocument) |

## Variables

### DAY\_MS

```ts
const DAY_MS: number;
```

One 24-hour day expressed in milliseconds.

***

### Headers

```ts
Headers: {
(init?): Headers;
  prototype: Headers;
};
```

#### Type Declaration

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `init?` | [`HeadersInit`](#headersinit) |

#### Returns

[`Headers`](#headers)

##### prototype

```ts
prototype: Headers;
```

***

### HOUR\_MS

```ts
const HOUR_MS: number;
```

One hour expressed in milliseconds.

***

### MINUTE\_MS

```ts
const MINUTE_MS: number;
```

One minute expressed in milliseconds.

***

### Request

```ts
Request: {
(input, init?): Request;
  prototype: Request;
};
```

#### Type Declaration

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` |
| `init?` | [`RequestInit`](#requestinit) |

#### Returns

[`Request`](#request)

##### prototype

```ts
prototype: Request;
```

***

### Response

```ts
Response: {
(body?, init?): Response;
  prototype: Response;
};
```

#### Type Declaration

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `body?` | [`BodyInit`](#bodyinit) |
| `init?` | [`ResponseInit`](#responseinit) |

#### Returns

[`Response`](#response)

##### prototype

```ts
prototype: Response;
```

***

### SECOND\_MS

```ts
const SECOND_MS: 1000 = 1_000;
```

One second expressed in milliseconds.

***

### TextDecoder

```ts
TextDecoder: {
(label?): TextDecoder;
  prototype: TextDecoder;
};
```

#### Type Declaration

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `label?` | `string` |

#### Returns

[`TextDecoder`](#textdecoder)

##### prototype

```ts
prototype: TextDecoder;
```

***

### TextEncoder

```ts
TextEncoder: {
(): TextEncoder;
  prototype: TextEncoder;
};
```

#### Type Declaration

#### Returns

[`TextEncoder`](#textencoder)

##### prototype

```ts
prototype: TextEncoder;
```

***

### URL

```ts
URL: {
(url, base?): URL;
  prototype: URL;
};
```

#### Type Declaration

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `url` | `string` |
| `base?` | `string` \| [`URL`](#url) |

#### Returns

[`URL`](#url)

##### prototype

```ts
prototype: URL;
```

***

### URLSearchParams

```ts
URLSearchParams: {
(init?): URLSearchParams;
  prototype: URLSearchParams;
};
```

#### Type Declaration

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `init?` | \| `string` \| `Record`\<`string`, `string`\> \| `string`[][] \| [`URLSearchParams`](#urlsearchparams) |

#### Returns

[`URLSearchParams`](#urlsearchparams)

##### prototype

```ts
prototype: URLSearchParams;
```

***

### WEEK\_MS

```ts
const WEEK_MS: number;
```

One seven-day week expressed in milliseconds.

## Functions

### action()

```ts
function action<Args, Returns, DataModel>(options): ActionDef<Args, Returns, ActionCtx<DataModel, string>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `Record`\<`string`, `never`\> |
| `Returns` | `any` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`ActionCtx`](#actionctx)\<`DataModel`, `string`\>\> |

#### Returns

[`ActionDef`](#actiondef)\<`Args`, `Returns`, [`ActionCtx`](#actionctx)\<`DataModel`, `string`\>\>

***

### cronJobs()

```ts
function cronJobs(): CronJobs;
```

Creates the recurring job definition exported from `pbvex/crons.ts`.

#### Returns

[`CronJobs`](#cronjobs)

***

### defineComponentFns()

```ts
function defineComponentFns<C>(component): object;
```

Creates function factories whose contexts are typed from a component definition.

#### Type Parameters

| Type Parameter |
| ------ |
| `C` *extends* [`TypedComponent`](pbvex-component.md#typedcomponent)\<`any`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `component` | `C` |

#### Returns

`object`

##### action

```ts
action: <Returns, Args>(options) => FunctionDefinition<Args, Returns, ComponentCtx<C, ActionCtx<GenericDataModel, string>>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Returns` | `any` |
| `Args` | `Record`\<`string`, `never`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`ActionCtx`](#actionctx)\<[`GenericDataModel`](#genericdatamodel), `string`\>\>\> |

###### Returns

[`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`ActionCtx`](#actionctx)\<[`GenericDataModel`](#genericdatamodel), `string`\>\>\>

##### internalAction

```ts
internalAction: <Returns, Args>(options) => FunctionDefinition<Args, Returns, ComponentCtx<C, ActionCtx<GenericDataModel, string>>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Returns` | `any` |
| `Args` | `Record`\<`string`, `never`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`ActionCtx`](#actionctx)\<[`GenericDataModel`](#genericdatamodel), `string`\>\>\> |

###### Returns

[`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`ActionCtx`](#actionctx)\<[`GenericDataModel`](#genericdatamodel), `string`\>\>\>

##### internalMutation

```ts
internalMutation: <Returns, Args>(options) => FunctionDefinition<Args, Returns, ComponentCtx<C, MutationCtx<GenericDataModel>>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Returns` | `any` |
| `Args` | `Record`\<`string`, `never`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`MutationCtx`](#mutationctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\> |

###### Returns

[`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`MutationCtx`](#mutationctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\>

##### internalQuery

```ts
internalQuery: <Returns, Args>(options) => FunctionDefinition<Args, Returns, ComponentCtx<C, QueryCtx<GenericDataModel>>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Returns` | `any` |
| `Args` | `Record`\<`string`, `never`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`QueryCtx`](#queryctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\> |

###### Returns

[`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`QueryCtx`](#queryctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\>

##### mutation

```ts
mutation: <Returns, Args>(options) => FunctionDefinition<Args, Returns, ComponentCtx<C, MutationCtx<GenericDataModel>>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Returns` | `any` |
| `Args` | `Record`\<`string`, `never`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`MutationCtx`](#mutationctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\> |

###### Returns

[`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`MutationCtx`](#mutationctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\>

##### query

```ts
query: <Returns, Args>(options) => FunctionDefinition<Args, Returns, ComponentCtx<C, QueryCtx<GenericDataModel>>>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Returns` | `any` |
| `Args` | `Record`\<`string`, `never`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`QueryCtx`](#queryctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\> |

###### Returns

[`FunctionDefinition`](#functiondefinition)\<`Args`, `Returns`, `ComponentCtx`\<`C`, [`QueryCtx`](#queryctx)\<[`GenericDataModel`](#genericdatamodel)\>\>\>

***

### defineMigration()

```ts
function defineMigration<From, To, Table>(options): MigrationDefinition<From, To, Table>;
```

Defines a pure synchronous, reversible transactional document migration.

#### Type Parameters

| Type Parameter |
| ------ |
| `From` *extends* [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> |
| `To` *extends* [`ObjectValidator`](pbvex-values.md#objectvalidator)\<`any`, `any`\> |
| `Table` *extends* `string` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`MigrationOptions`](#migrationoptions)\<`From`, `To`, `Table`\> |

#### Returns

[`MigrationDefinition`](#migrationdefinition)\<`From`, `To`, `Table`\>

***

### defineSchema()

```ts
function defineSchema<Tables>(tables): SchemaDefinition<Tables>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Tables` *extends* `Record`\<`string`, [`TableDefinition`](#tabledefinition)\<`Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\>\>\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tables` | `Tables` |

#### Returns

[`SchemaDefinition`](#schemadefinition)\<`Tables`\>

***

### defineTable()

```ts
function defineTable<Fields>(fields, options?): TableDefinition<Fields>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Fields` *extends* `Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fields` | `Readonly`\<`Fields`\> & `object` |
| `options?` | \{ `indexes?`: readonly [`IndexDefinition`](#indexdefinition)[]; \} |
| `options.indexes?` | readonly [`IndexDefinition`](#indexdefinition)[] |

#### Returns

[`TableDefinition`](#tabledefinition)\<`Fields`\>

***

### httpAction()

```ts
function httpAction<Args, Returns, DataModel>(options): HttpActionDef<Args, Returns, HttpActionCtx<DataModel, string>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` *extends* [`Request`](#request) | [`Request`](#request) |
| `Returns` *extends* [`Response`](#response) | [`Response`](#response) |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`HttpActionCtx`](#httpactionctx)\<`DataModel`, `string`\>\> |

#### Returns

[`HttpActionDef`](#httpactiondef)\<`Args`, `Returns`, [`HttpActionCtx`](#httpactionctx)\<`DataModel`, `string`\>\>

***

### index()

```ts
function index(name, fields): IndexDefinition;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `fields` | readonly `string`[] |

#### Returns

[`IndexDefinition`](#indexdefinition)

***

### internalAction()

```ts
function internalAction<Args, Returns, DataModel>(options): ActionDef<Args, Returns, ActionCtx<DataModel, string>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `Record`\<`string`, `never`\> |
| `Returns` | `any` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`ActionCtx`](#actionctx)\<`DataModel`, `string`\>\> |

#### Returns

[`ActionDef`](#actiondef)\<`Args`, `Returns`, [`ActionCtx`](#actionctx)\<`DataModel`, `string`\>\>

***

### internalMutation()

```ts
function internalMutation<Args, Returns, DataModel>(options): MutationDef<Args, Returns, MutationCtx<DataModel>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `Record`\<`string`, `never`\> |
| `Returns` | `any` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`MutationCtx`](#mutationctx)\<`DataModel`\>\> |

#### Returns

[`MutationDef`](#mutationdef)\<`Args`, `Returns`, [`MutationCtx`](#mutationctx)\<`DataModel`\>\>

***

### internalQuery()

```ts
function internalQuery<Args, Returns, DataModel>(options): QueryDef<Args, Returns, QueryCtx<DataModel>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `Record`\<`string`, `never`\> |
| `Returns` | `any` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`QueryCtx`](#queryctx)\<`DataModel`\>\> |

#### Returns

[`QueryDef`](#querydef)\<`Args`, `Returns`, [`QueryCtx`](#queryctx)\<`DataModel`\>\>

***

### isCronJobsDefinition()

```ts
function isCronJobsDefinition(value): value is CronJobsDefinition;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is CronJobsDefinition`

***

### isFunctionDefinition()

```ts
function isFunctionDefinition(value): value is FunctionDefinition<any, any, any>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is FunctionDefinition<any, any, any>`

***

### isMigrationDefinition()

```ts
function isMigrationDefinition(value): value is MigrationDefinition<ObjectValidator<any, any>, ObjectValidator<any, any>, string>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is MigrationDefinition<ObjectValidator<any, any>, ObjectValidator<any, any>, string>`

***

### isSchemaDefinition()

```ts
function isSchemaDefinition(value): value is SchemaDefinition<Record<string, TableDefinition<Record<string, Validator<any>>>>>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is SchemaDefinition<Record<string, TableDefinition<Record<string, Validator<any>>>>>`

***

### isTableDefinition()

```ts
function isTableDefinition(value): value is TableDefinition<Record<string, Validator<any>>>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is TableDefinition<Record<string, Validator<any>>>`

***

### mutation()

```ts
function mutation<Args, Returns, DataModel>(options): MutationDef<Args, Returns, MutationCtx<DataModel>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `Record`\<`string`, `never`\> |
| `Returns` | `any` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`MutationCtx`](#mutationctx)\<`DataModel`\>\> |

#### Returns

[`MutationDef`](#mutationdef)\<`Args`, `Returns`, [`MutationCtx`](#mutationctx)\<`DataModel`\>\>

***

### normalizeArgs()

```ts
function normalizeArgs<Args>(args): Validator<Args>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `args` | [`ArgDefinition`](#argdefinition)\<`Args`\> \| `undefined` |

#### Returns

[`Validator`](pbvex-values.md#validator)\<`Args`\>

***

### normalizeReturns()

```ts
function normalizeReturns<Returns>(returns): Validator<Returns>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Returns` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `returns` | [`ReturnDefinition`](#returndefinition)\<`Returns`\> \| `undefined` |

#### Returns

[`Validator`](pbvex-values.md#validator)\<`Returns`\>

***

### paginationResultValidator()

```ts
function paginationResultValidator<Item>(itemValidator): ObjectValidatorFor<{
  continueCursor: Validator<string, string>;
  isDone: Validator<boolean, boolean>;
  page: Validator<OutputOf<Item>[], Exclude<InputOf<Item>, undefined>[]>;
}>;
```

Builds the canonical closed validator for a PBVex pagination result.

#### Type Parameters

| Type Parameter |
| ------ |
| `Item` *extends* [`Validator`](pbvex-values.md#validator)\<`any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `itemValidator` | `Item` |

#### Returns

[`ObjectValidatorFor`](pbvex-values.md#objectvalidatorfor)\<\{
  `continueCursor`: [`Validator`](pbvex-values.md#validator)\<`string`, `string`\>;
  `isDone`: [`Validator`](pbvex-values.md#validator)\<`boolean`, `boolean`\>;
  `page`: [`Validator`](pbvex-values.md#validator)\<`OutputOf`\<`Item`\>[], `Exclude`\<`InputOf`\<`Item`\>, `undefined`\>[]\>;
\}\>

***

### query()

```ts
function query<Args, Returns, DataModel>(options): QueryDef<Args, Returns, QueryCtx<DataModel>>;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `Record`\<`string`, `never`\> |
| `Returns` | `any` |
| `DataModel` *extends* [`GenericDataModel`](#genericdatamodel) | [`GenericDataModel`](#genericdatamodel) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FunctionOptions`](#functionoptions)\<`Args`, `Returns`, [`QueryCtx`](#queryctx)\<`DataModel`\>\> |

#### Returns

[`QueryDef`](#querydef)\<`Args`, `Returns`, [`QueryCtx`](#queryctx)\<`DataModel`\>\>

## References

### defineApp

Re-exports [defineApp](pbvex-component.md#defineapp)

***

### defineComponent

Re-exports [defineComponent](pbvex-component.md#definecomponent)

***

### GenericId

Re-exports [GenericId](pbvex-values.md#genericid)

***

### isValidator

Re-exports [isValidator](pbvex-values.md#isvalidator)

***

### mount

Re-exports [mount](pbvex-component.md#mount)
