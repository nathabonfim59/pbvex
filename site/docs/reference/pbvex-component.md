# pbvex/component

Types and builders of components, for tools that need nothing else.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Interfaces

### AppDefinition

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-components"></a> `components` | [`ComponentMountDefinition`](#componentmountdefinition)[] |
| <a id="property-kind"></a> `kind` | `"app"` |

***

### ComponentDefinitionWithKind

#### Extends

- `Omit`\<`ComponentDefinition`, `"dependencies"` \| `"moduleHashes"`\>

#### Extended by

- [`TypedComponent`](#typedcomponent)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-args"></a> `args?` | `readonly` | `JSONValue` | `Omit.args` |
| <a id="property-componentid"></a> `componentId` | `readonly` | `string` | `Omit.componentId` |
| <a id="property-dependencies"></a> `dependencies?` | `public` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind)[] | - |
| <a id="property-env"></a> `env?` | `readonly` | `Record`\<`string`, `Readonly`\<\{ `name?`: `string`; `type`: `"value"` \| `"envVar"`; `value?`: `string`; \}\>\> | `Omit.env` |
| <a id="property-kind-1"></a> `kind` | `public` | `"component"` | - |
| <a id="property-modulepaths"></a> `modulePaths` | `readonly` | `string`[] | `Omit.modulePaths` |
| <a id="property-schema"></a> `schema?` | `readonly` | `Readonly`\<\{ `tables`: `Readonly`\<\{ `fields`: `Record`\<`string`, `JSONValue`\>; `indexes?`: `Readonly`\<\{ `fields`: ...[]; `name`: `string`; \}\>[]; `tableName`: `string`; \}\>[]; \}\> | `Omit.schema` |
| <a id="property-sourcemodulepath"></a> `sourceModulePath?` | `public` | `string` | - |

***

### ComponentModule

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-code"></a> `code` | `string` |
| <a id="property-path"></a> `path` | `string` |

***

### ComponentMountDefinition

#### Extended by

- [`TypedMount`](#typedmount)

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-args-1"></a> `args?` | `JSONValue` |
| <a id="property-children"></a> `children?` | [`ComponentMountDefinition`](#componentmountdefinition)[] |
| <a id="property-component"></a> `component` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind) |
| <a id="property-name"></a> `name` | `string` |

***

### ComponentOptions

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-args-2"></a> `args?` | [`ComponentArgValidator`](#componentargvalidator) |
| <a id="property-dependencies-1"></a> `dependencies?` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind)[] |
| <a id="property-env-1"></a> `env?` | `Record`\<`string`, [`EnvEntry`](#enventry)\> |
| <a id="property-modulepaths-1"></a> `modulePaths?` | `string`[] |
| <a id="property-schema-1"></a> `schema?` | [`SchemaDefinition`](pbvex-server.md#schemadefinition)\<`Record`\<`string`, [`TableDefinition`](pbvex-server.md#tabledefinition)\<`Record`\<`string`, [`Validator`](pbvex-values.md#validator)\<`any`\>\>\>\>\> |

***

### TypedComponent

TypedComponent carries type parameters for compile-time inference.
OutArgs is the resolved type the handler sees (after defaults applied).
InArgs is the mount-input type (optional/defaulted fields may be omitted).
The phantom properties are set to null at runtime but typed for inference.

#### Extends

- [`ComponentDefinitionWithKind`](#componentdefinitionwithkind)

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `OutArgs` | `undefined` |
| `Env` *extends* `Record`\<`string`, [`EnvEntry`](#enventry)\> \| `undefined` | `undefined` |
| `InArgs` | `OutArgs` |

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-args-3"></a> `args?` | `readonly` | `JSONValue` | `ComponentDefinitionWithKind.args` |
| <a id="property-componentid-1"></a> `componentId` | `readonly` | `string` | `ComponentDefinitionWithKind.componentId` |
| <a id="property-dependencies-2"></a> `dependencies?` | `public` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind)[] | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind).[`dependencies`](#property-dependencies) |
| <a id="property-env-2"></a> `env?` | `readonly` | `Record`\<`string`, `Readonly`\<\{ `name?`: `string`; `type`: `"value"` \| `"envVar"`; `value?`: `string`; \}\>\> | `ComponentDefinitionWithKind.env` |
| <a id="property-kind-2"></a> `kind` | `public` | `"component"` | [`TypedComponent`](#typedcomponent).[`kind`](#property-kind-2) |
| <a id="property-modulepaths-2"></a> `modulePaths` | `readonly` | `string`[] | `ComponentDefinitionWithKind.modulePaths` |
| <a id="property-schema-2"></a> `schema?` | `readonly` | `Readonly`\<\{ `tables`: `Readonly`\<\{ `fields`: `Record`\<`string`, `JSONValue`\>; `indexes?`: `Readonly`\<\{ `fields`: ...[]; `name`: `string`; \}\>[]; `tableName`: `string`; \}\>[]; \}\> | `ComponentDefinitionWithKind.schema` |
| <a id="property-sourcemodulepath-1"></a> `sourceModulePath?` | `public` | `string` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind).[`sourceModulePath`](#property-sourcemodulepath) |

***

### TypedMount

A ComponentMountDefinition produced by mount(), carrying an opaque brand.

#### Extends

- [`ComponentMountDefinition`](#componentmountdefinition)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-___mountbrand"></a> `[___mountBrand]` | `readonly` | `true` | - |
| <a id="property-args-4"></a> `args?` | `public` | `JSONValue` | [`ComponentMountDefinition`](#componentmountdefinition).[`args`](#property-args-1) |
| <a id="property-children-1"></a> `children?` | `public` | [`ComponentMountDefinition`](#componentmountdefinition)[] | [`ComponentMountDefinition`](#componentmountdefinition).[`children`](#property-children) |
| <a id="property-component-1"></a> `component` | `public` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind) | [`ComponentMountDefinition`](#componentmountdefinition).[`component`](#property-component) |
| <a id="property-name-1"></a> `name` | `public` | `string` | [`ComponentMountDefinition`](#componentmountdefinition).[`name`](#property-name) |

## Type Aliases

### ComponentArgValidator

```ts
type ComponentArgValidator = Validator<any, any>;
```

***

### EnvEntry

```ts
type EnvEntry = object;
```

Env entry shape used in component declarations.

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-name-2"></a> `name?` | `string` |
| <a id="property-type"></a> `type` | `"value"` \| `"envVar"` |
| <a id="property-value"></a> `value?` | `string` |

***

### ResolveEnv

```ts
type ResolveEnv<E> = E extends Record<string, EnvEntry> ? { readonly [K in keyof E]: string } : Record<never, string>;
```

Resolve an env declaration to a typed key→string map (all env values are strings at runtime).

#### Type Parameters

| Type Parameter |
| ------ |
| `E` |

## Variables

### APP\_KIND

```ts
const APP_KIND: "app";
```

***

### COMPONENT\_KIND

```ts
const COMPONENT_KIND: "component";
```

## Functions

### buildComponentGraph()

```ts
function buildComponentGraph(
   components, 
   app, 
   functionModulePaths, 
   modules, 
   bundleSha
): Promise<
  | Readonly<{
  definitions: Readonly<{
     args?: JSONValue;
     componentId: string;
     dependencies?: string[];
     env?: Record<string, Readonly<{
        name?: ...;
        type: ...;
        value?: ...;
     }>>;
     moduleHashes?: Record<string, string>;
     modulePaths: string[];
     schema?: Readonly<{
        tables: ...[];
     }>;
  }>[];
  mounts: Readonly<{
     args?: JSONValue;
     children?: Readonly<{ name: string; componentId: string; args?: JSONValue | undefined; children?: Readonly<...>[] | undefined; }>[];
     componentId: string;
     name: string;
  }>[];
}>
| undefined>;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `components` | [`ComponentDefinitionWithKind`](#componentdefinitionwithkind)[] |
| `app` | [`AppDefinition`](#appdefinition) \| `undefined` |
| `functionModulePaths` | `string`[] |
| `modules` | [`ComponentModule`](#componentmodule)[] |
| `bundleSha` | `string` |

#### Returns

`Promise`\<
  \| `Readonly`\<\{
  `definitions`: `Readonly`\<\{
     `args?`: `JSONValue`;
     `componentId`: `string`;
     `dependencies?`: `string`[];
     `env?`: `Record`\<`string`, `Readonly`\<\{
        `name?`: ...;
        `type`: ...;
        `value?`: ...;
     \}\>\>;
     `moduleHashes?`: `Record`\<`string`, `string`\>;
     `modulePaths`: `string`[];
     `schema?`: `Readonly`\<\{
        `tables`: ...[];
     \}\>;
  \}\>[];
  `mounts`: `Readonly`\<\{
     `args?`: `JSONValue`;
     `children?`: Readonly\<\{ name: string; componentId: string; args?: JSONValue \| undefined; children?: Readonly\<...\>\[\] \| undefined; \}\>\[\];
     `componentId`: `string`;
     `name`: `string`;
  \}\>[];
\}\>
  \| `undefined`\>

***

### defineApp()

```ts
function defineApp(options): AppDefinition;
```

defineApp accepts only TypedMount results from mount(), preventing bypass.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | \{ `components`: [`TypedMount`](#typedmount)[]; \} |
| `options.components` | [`TypedMount`](#typedmount)[] |

#### Returns

[`AppDefinition`](#appdefinition)

***

### defineComponent()

```ts
function defineComponent<Args, Env, InArgs>(options): TypedComponent<Args, Env, InArgs>;
```

defineComponent creates a typed component definition. OutArgs is inferred
from the args validator's output type; InArgs from the input type (which
marks optional/defaulted fields). The Env type parameter captures the
literal env key set for compile-time key checking.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `Args` | `undefined` |
| `Env` *extends* `Record`\<`string`, [`EnvEntry`](#enventry)\> \| `undefined` | `undefined` |
| `InArgs` | `Args` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | \{ `args?`: [`Validator`](pbvex-values.md#validator)\<`Args`, `InArgs`\>; `dependencies?`: [`TypedComponent`](#typedcomponent)\<`undefined`, `undefined`, `undefined`\>[]; `env?`: `Env`; `modulePaths?`: `string`[]; `schema?`: [`SchemaDefinition`](pbvex-server.md#schemadefinition)\<`any`\>; \} |
| `options.args?` | [`Validator`](pbvex-values.md#validator)\<`Args`, `InArgs`\> |
| `options.dependencies?` | [`TypedComponent`](#typedcomponent)\<`undefined`, `undefined`, `undefined`\>[] |
| `options.env?` | `Env` |
| `options.modulePaths?` | `string`[] |
| `options.schema?` | [`SchemaDefinition`](pbvex-server.md#schemadefinition)\<`any`\> |

#### Returns

[`TypedComponent`](#typedcomponent)\<`Args`, `Env`, `InArgs`\>

***

### isAppDefinition()

```ts
function isAppDefinition(value): value is AppDefinition;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is AppDefinition`

***

### isComponentDefinition()

```ts
function isComponentDefinition(value): value is ComponentDefinitionWithKind;
```

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `unknown` |

#### Returns

`value is ComponentDefinitionWithKind`

***

### mount()

```ts
function mount<C>(
   component, 
   name, 
   ...rest
): TypedMount;
```

mount creates a TypedMount with compile-time args validation. The component
type C is matched exactly (not widened to a generic), and In is extracted
via conditional infer — so [In] extends [undefined] resolves correctly and
excess-property checks fire for no-args components.

#### Type Parameters

| Type Parameter |
| ------ |
| `C` *extends* [`TypedComponent`](#typedcomponent)\<`any`, `any`, `any`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `component` | `C` |
| `name` | `string` |
| ...`rest` | `C` *extends* [`TypedComponent`](#typedcomponent)\<`any`, `any`, `I`\> ? `MountRest`\<`I`\> : \[\] |

#### Returns

[`TypedMount`](#typedmount)
