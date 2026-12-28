# @pbvex/react

The provider and the hooks for React.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Interfaces

### Client

#### Extended by

- [`PBVexClient`](#pbvexclient)

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-auth"></a> `auth` | `readonly` | `AuthClient` |
| <a id="property-authstore"></a> `authStore` | `readonly` | `AuthStore` |

#### Accessors

##### connectionState

###### Get Signature

```ts
get connectionState(): ConnectionState;
```

###### Returns

`ConnectionState`

#### Methods

##### action()

###### Call Signature

```ts
action<Ref>(ref, ...argsAndOptions): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `CallOptions`\> |

###### Returns

`Promise`\<`FunctionReturnType`\<`Ref`\>\>

###### Call Signature

```ts
action<Args, Return>(
   name, 
   args?, 
   options?
): Promise<Return>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `Args` |
| `options?` | `CallOptions` |

###### Returns

`Promise`\<`Return`\>

##### clearAuth()

```ts
clearAuth(): void;
```

###### Returns

`void`

##### close()

```ts
close(): void;
```

###### Returns

`void`

##### mutation()

###### Call Signature

```ts
mutation<Ref>(ref, ...argsAndOptions): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `CallOptions`\> |

###### Returns

`Promise`\<`FunctionReturnType`\<`Ref`\>\>

###### Call Signature

```ts
mutation<Args, Return>(
   name, 
   args?, 
   options?
): Promise<Return>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `Args` |
| `options?` | `CallOptions` |

###### Returns

`Promise`\<`Return`\>

##### query()

###### Call Signature

```ts
query<Ref>(ref, ...argsAndOptions): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `CallOptions`\> |

###### Returns

`Promise`\<`FunctionReturnType`\<`Ref`\>\>

###### Call Signature

```ts
query<Args, Return>(
   name, 
   args?, 
   options?
): Promise<Return>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `Args` |
| `options?` | `CallOptions` |

###### Returns

`Promise`\<`Return`\>

##### resolveAuth()

```ts
resolveAuth(authOverride?): Promise<string | undefined>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `authOverride?` | `string` \| `AuthProvider` |

###### Returns

`Promise`\<`string` \| `undefined`\>

##### setAuth()

```ts
setAuth(value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` \| `AuthProvider` |

###### Returns

`void`

##### watch()

###### Call Signature

```ts
watch<Ref>(ref, ...argsAndOptions): Unsubscribe;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `WatchOptions`\<`FunctionReturnType`\<`Ref`\>\>\> |

###### Returns

`Unsubscribe`

###### Call Signature

```ts
watch<Return>(
   name, 
   args?, 
   options?
): Unsubscribe;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `unknown` |
| `options?` | `WatchOptions`\<`Return`\> |

###### Returns

`Unsubscribe`

***

### PBVexClient

#### Extends

- [`Client`](#client)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-auth-1"></a> `auth` | `readonly` | `AuthClient` | [`Client`](#client).[`auth`](#property-auth) |
| <a id="property-authstore-1"></a> `authStore` | `readonly` | `AuthStore` | [`Client`](#client).[`authStore`](#property-authstore) |

#### Accessors

##### connectionState

###### Get Signature

```ts
get connectionState(): ConnectionState;
```

###### Returns

`ConnectionState`

###### Inherited from

[`Client`](#client).[`connectionState`](#connectionstate)

#### Methods

##### action()

###### Call Signature

```ts
action<Ref>(ref, ...argsAndOptions): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `CallOptions`\> |

###### Returns

`Promise`\<`FunctionReturnType`\<`Ref`\>\>

###### Inherited from

[`Client`](#client).[`action`](#action)

###### Call Signature

```ts
action<Args, Return>(
   name, 
   args?, 
   options?
): Promise<Return>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `Args` |
| `options?` | `CallOptions` |

###### Returns

`Promise`\<`Return`\>

###### Inherited from

[`Client`](#client).[`action`](#action)

##### clearAuth()

```ts
clearAuth(): void;
```

###### Returns

`void`

###### Inherited from

[`Client`](#client).[`clearAuth`](#clearauth)

##### close()

```ts
close(): void;
```

###### Returns

`void`

###### Inherited from

[`Client`](#client).[`close`](#close)

##### mutation()

###### Call Signature

```ts
mutation<Ref>(ref, ...argsAndOptions): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `CallOptions`\> |

###### Returns

`Promise`\<`FunctionReturnType`\<`Ref`\>\>

###### Inherited from

[`Client`](#client).[`mutation`](#mutation)

###### Call Signature

```ts
mutation<Args, Return>(
   name, 
   args?, 
   options?
): Promise<Return>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `Args` |
| `options?` | `CallOptions` |

###### Returns

`Promise`\<`Return`\>

###### Inherited from

[`Client`](#client).[`mutation`](#mutation)

##### query()

###### Call Signature

```ts
query<Ref>(ref, ...argsAndOptions): Promise<FunctionReturnType<Ref>>;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `CallOptions`\> |

###### Returns

`Promise`\<`FunctionReturnType`\<`Ref`\>\>

###### Inherited from

[`Client`](#client).[`query`](#query)

###### Call Signature

```ts
query<Args, Return>(
   name, 
   args?, 
   options?
): Promise<Return>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `any` |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `Args` |
| `options?` | `CallOptions` |

###### Returns

`Promise`\<`Return`\>

###### Inherited from

[`Client`](#client).[`query`](#query)

##### resolveAuth()

```ts
resolveAuth(authOverride?): Promise<string | undefined>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `authOverride?` | `string` \| `AuthProvider` |

###### Returns

`Promise`\<`string` \| `undefined`\>

###### Inherited from

[`Client`](#client).[`resolveAuth`](#resolveauth)

##### setAuth()

```ts
setAuth(value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` \| `AuthProvider` |

###### Returns

`void`

###### Inherited from

[`Client`](#client).[`setAuth`](#setauth)

##### watch()

###### Call Signature

```ts
watch<Ref>(ref, ...argsAndOptions): Unsubscribe;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, `WatchOptions`\<`FunctionReturnType`\<`Ref`\>\>\> |

###### Returns

`Unsubscribe`

###### Inherited from

[`Client`](#client).[`watch`](#watch)

###### Call Signature

```ts
watch<Return>(
   name, 
   args?, 
   options?
): Unsubscribe;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Return` | `any` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `args?` | `unknown` |
| `options?` | `WatchOptions`\<`Return`\> |

###### Returns

`Unsubscribe`

###### Inherited from

[`Client`](#client).[`watch`](#watch)

***

### PBVexError

#### Extends

- `Error`

#### Properties

| Property | Modifier | Type | Overrides |
| ------ | ------ | ------ | ------ |
| <a id="property-code"></a> `code` | `readonly` | `ErrorCode` | - |
| <a id="property-data"></a> `data?` | `readonly` | `PbvexValue` | - |
| <a id="property-details"></a> `details?` | `readonly` | `unknown`[] | - |
| <a id="property-error"></a> `error` | `readonly` | `true` | - |
| <a id="property-message"></a> `message` | `readonly` | `string` | `Error.message` |
| <a id="property-requestid"></a> `requestId?` | `readonly` | `string` | - |
| <a id="property-structurederror"></a> `structuredError` | `readonly` | `StructuredError` | - |

***

### QueryResult

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-data-1"></a> `data` | `T` \| `undefined` |
| <a id="property-error-1"></a> `error` | `Error` \| `null` |
| <a id="property-isloading"></a> `isLoading` | `boolean` |

## Type Aliases

### ArgsOf

```ts
type ArgsOf<T> = T extends FunctionReference<any, infer Args, any, any> ? Args : never;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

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
| `Type` *extends* `FunctionType` | - | The function kind (`query`, `mutation`, `action`, `httpAction`). |
| `Args` | `any` | The (object) arguments to the function. |
| `Return` | `any` | The return type of the function. |
| `Visibility` *extends* `FunctionVisibility` | `"public"` | Whether the function is `public` or `internal`. |

***

### ReturnOf

```ts
type ReturnOf<T> = T extends FunctionReference<any, any, infer Return, any> ? Return : never;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

## Variables

### PBVexContext

```ts
const PBVexContext: Context<Client | null>;
```

## Functions

### PBVexProvider()

```ts
function PBVexProvider(__namedParameters): FunctionComponentElement<ProviderProps<Client | null>>;
```

Provides a PBVex Core Client to the component tree.

Never closes the client on unmount; the client is owned by the caller.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | `PBVexProviderProps` |

#### Returns

`FunctionComponentElement`\<`ProviderProps`\<[`Client`](#client) \| `null`\>\>

***

### useAction()

```ts
function useAction<Ref>(ref): UseCallable<Ref>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"action"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |

#### Returns

`UseCallable`\<`Ref`\>

***

### useMutation()

```ts
function useMutation<Ref>(ref): UseCallable<Ref>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"mutation"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |

#### Returns

`UseCallable`\<`Ref`\>

***

### usePBVexClient()

```ts
function usePBVexClient(): Client;
```

#### Returns

[`Client`](#client)

***

### useQuery()

```ts
function useQuery<Ref>(ref, ...args): ReturnOf<Ref> | undefined;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseArgs`\<`Ref`\> |

#### Returns

[`ReturnOf`](#returnof)\<`Ref`\> \| `undefined`

***

### useQueryResult()

```ts
function useQueryResult<Ref>(ref, ...args): QueryResult<ReturnOf<Ref>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseArgs`\<`Ref`\> |

#### Returns

[`QueryResult`](#queryresult)\<[`ReturnOf`](#returnof)\<`Ref`\>\>

***

### useSubscription()

```ts
function useSubscription<Ref>(ref, ...args): ReturnOf<Ref> | undefined;
```

Backwards-compatible alias for useQuery.

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* [`FunctionReference`](#functionreference)\<`"query"`, `any`, `any`, `"public"`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseArgs`\<`Ref`\> |

#### Returns

[`ReturnOf`](#returnof)\<`Ref`\> \| `undefined`
