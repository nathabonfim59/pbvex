# @pbvex/svelte

Queries as state, for Svelte 5.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Interfaces

### QueryResult

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-data"></a> `data` | `T` \| `undefined` |
| <a id="property-error"></a> `error` | `Error` \| `null` |
| <a id="property-isloading"></a> `isLoading` | `boolean` |

## Type Aliases

### QueryArgs

```ts
type QueryArgs<Args> = Args | Skip | (() => Args | Skip);
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |

***

### QueryState

```ts
type QueryState<Data> = Readonly<QueryResult<Data>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Data` |

***

### Skip

```ts
type Skip = typeof skip;
```

## Variables

### ~~createQuery~~

```ts
const createQuery: <Ref>(ref, ...args) => QueryState<ReturnOf<Ref>> = useQuery;
```

Creates component-scoped reactive query state.

Pass a getter when arguments depend on reactive component state:
`useQuery(api.messages.list, () => ({ channel }))`.
The watch is replaced when the getter's value changes and is automatically
unsubscribed when the owning component is destroyed.

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* `FunctionReference`\<`"query"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseQueryArgs`\<`ArgsOf`\<`Ref`\>\> |

#### Returns

[`QueryState`](#querystate)\<`ReturnOf`\<`Ref`\>\>

#### Deprecated

Renamed to useQuery; it now returns rune-backed query state.

***

### skip

```ts
const skip: "skip";
```

Pass this value (or return it from an args getter) to disable a query.

***

### ~~useQueryResult~~

```ts
const useQueryResult: <Ref>(ref, ...args) => QueryState<ReturnOf<Ref>> = useQuery;
```

Creates component-scoped reactive query state.

Pass a getter when arguments depend on reactive component state:
`useQuery(api.messages.list, () => ({ channel }))`.
The watch is replaced when the getter's value changes and is automatically
unsubscribed when the owning component is destroyed.

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* `FunctionReference`\<`"query"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseQueryArgs`\<`ArgsOf`\<`Ref`\>\> |

#### Returns

[`QueryState`](#querystate)\<`ReturnOf`\<`Ref`\>\>

#### Deprecated

Renamed to useQuery; it now returns rune-backed query state.

***

### ~~useSubscription~~

```ts
const useSubscription: <Ref>(ref, ...args) => QueryState<ReturnOf<Ref>> = useQuery;
```

Creates component-scoped reactive query state.

Pass a getter when arguments depend on reactive component state:
`useQuery(api.messages.list, () => ({ channel }))`.
The watch is replaced when the getter's value changes and is automatically
unsubscribed when the owning component is destroyed.

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* `FunctionReference`\<`"query"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseQueryArgs`\<`ArgsOf`\<`Ref`\>\> |

#### Returns

[`QueryState`](#querystate)\<`ReturnOf`\<`Ref`\>\>

#### Deprecated

Renamed to useQuery; it now returns rune-backed query state.

## Functions

### getClient()

```ts
function getClient(): Client;
```

#### Returns

`Client`

***

### setClient()

```ts
function setClient(client): Client;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `client` | `Client` |

#### Returns

`Client`

***

### useAction()

```ts
function useAction<Ref>(ref, client?): MutationCallable<ArgsOf<Ref>, ReturnOf<Ref>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* `FunctionReference`\<`"action"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| `client?` | `Client` |

#### Returns

`MutationCallable`\<`ArgsOf`\<`Ref`\>, `ReturnOf`\<`Ref`\>\>

***

### useMutation()

```ts
function useMutation<Ref>(ref, client?): MutationCallable<ArgsOf<Ref>, ReturnOf<Ref>>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* `FunctionReference`\<`"mutation"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| `client?` | `Client` |

#### Returns

`MutationCallable`\<`ArgsOf`\<`Ref`\>, `ReturnOf`\<`Ref`\>\>

***

### useQuery()

```ts
function useQuery<Ref>(ref, ...args): QueryState<ReturnOf<Ref>>;
```

Creates component-scoped reactive query state.

Pass a getter when arguments depend on reactive component state:
`useQuery(api.messages.list, () => ({ channel }))`.
The watch is replaced when the getter's value changes and is automatically
unsubscribed when the owning component is destroyed.

#### Type Parameters

| Type Parameter |
| ------ |
| `Ref` *extends* `FunctionReference`\<`"query"`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref` | `Ref` |
| ...`args` | `UseQueryArgs`\<`ArgsOf`\<`Ref`\>\> |

#### Returns

[`QueryState`](#querystate)\<`ReturnOf`\<`Ref`\>\>
