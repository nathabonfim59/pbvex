# @pbvex/client

The client that the other packages are built on.

<!-- Made by `pnpm docs:api`. Change the comments in the package instead. -->

## Classes

### AuthApiError

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new AuthApiError(
   status, 
   response, 
   url
): AuthApiError;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `status` | `number` |
| `response` | [`PocketBaseErrorBody`](#pocketbaseerrorbody) |
| `url` | `string` |

###### Returns

[`AuthApiError`](#authapierror)

###### Overrides

```ts
Error.constructor
```

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-response"></a> `response` | `readonly` | [`PocketBaseErrorBody`](#pocketbaseerrorbody) |
| <a id="property-status"></a> `status` | `readonly` | `number` |
| <a id="property-url"></a> `url` | `readonly` | `string` |

***

### AuthClient

#### Constructors

##### Constructor

```ts
new AuthClient(
   request, 
   store, 
   oauth
): AuthClient;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `request` | [`AuthRequest`](#authrequest) |
| `store` | [`AuthStore`](#authstore) |
| `oauth` | (`collection`, `options`) => `Promise`\<[`AuthResponse`](#authresponse)\<[`AuthRecord`](#authrecord)\>\> |

###### Returns

[`AuthClient`](#authclient)

#### Methods

##### collection()

```ts
collection<T>(name?): AuthCollection<T>;
```

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuthRecord`](#authrecord) | [`AuthRecord`](#authrecord) |

###### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `name` | `string` | `'users'` |

###### Returns

[`AuthCollection`](#authcollection)\<`T`\>

***

### AuthCollection

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuthRecord`](#authrecord) | [`AuthRecord`](#authrecord) |

#### Constructors

##### Constructor

```ts
new AuthCollection<T>(
   name, 
   request, 
   store, 
   oauth
): AuthCollection<T>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `request` | [`AuthRequest`](#authrequest) |
| `store` | [`AuthStore`](#authstore)\<`T`\> |
| `oauth` | (`collection`, `options`) => `Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\> |

###### Returns

[`AuthCollection`](#authcollection)\<`T`\>

#### Methods

##### authRefresh()

```ts
authRefresh(options?): Promise<AuthResponse<T>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\>

##### authWithOAuth2()

```ts
authWithOAuth2(options): Promise<AuthResponse<T>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`OAuth2Options`](#oauth2options) |

###### Returns

`Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\>

##### authWithOAuth2Code()

```ts
authWithOAuth2Code(
   provider, 
   code, 
   codeVerifier, 
   redirectURL, 
   createData?, 
   options?
): Promise<AuthResponse<T>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `provider` | `string` |
| `code` | `string` |
| `codeVerifier` | `string` |
| `redirectURL` | `string` |
| `createData?` | `Record`\<`string`, `unknown`\> |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\>

##### authWithOTP()

```ts
authWithOTP(
   otpId, 
   password, 
   options?
): Promise<AuthResponse<T>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `otpId` | `string` |
| `password` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\>

##### authWithPassword()

```ts
authWithPassword(
   identity, 
   password, 
   options?
): Promise<AuthResponse<T>>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `identity` | `string` |
| `password` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\>

##### confirmEmailChange()

```ts
confirmEmailChange(
   token, 
   password, 
   options?
): Promise<true>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `token` | `string` |
| `password` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`true`\>

##### confirmPasswordReset()

```ts
confirmPasswordReset(
   token, 
   password, 
   passwordConfirm, 
   options?
): Promise<true>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `token` | `string` |
| `password` | `string` |
| `passwordConfirm` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`true`\>

##### confirmVerification()

```ts
confirmVerification(token, options?): Promise<true>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `token` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`true`\>

##### create()

```ts
create(data, options?): Promise<T>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `data` | `Record`\<`string`, `unknown`\> |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`T`\>

##### impersonate()

```ts
impersonate(
   recordId, 
   duration?, 
   options?
): Promise<AuthResponse<T>>;
```

Returns impersonated auth data without replacing the current (usually superuser) store.

###### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `recordId` | `string` | `undefined` |
| `duration` | `number` | `0` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) | `undefined` |

###### Returns

`Promise`\<[`AuthResponse`](#authresponse)\<`T`\>\>

##### listAuthMethods()

```ts
listAuthMethods(options?): Promise<AuthMethodsList>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<[`AuthMethodsList`](#authmethodslist)\>

##### requestEmailChange()

```ts
requestEmailChange(newEmail, options?): Promise<true>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `newEmail` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`true`\>

##### requestOTP()

```ts
requestOTP(email, options?): Promise<OtpResponse>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `email` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<[`OtpResponse`](#otpresponse)\>

##### requestPasswordReset()

```ts
requestPasswordReset(email, options?): Promise<true>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `email` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`true`\>

##### requestVerification()

```ts
requestVerification(email, options?): Promise<true>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `email` | `string` |
| `options?` | [`AuthRequestOptions`](#authrequestoptions) |

###### Returns

`Promise`\<`true`\>

***

### AuthStore

#### Extended by

- [`LocalAuthStore`](#localauthstore)

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuthRecord`](#authrecord) | [`AuthRecord`](#authrecord) |

#### Constructors

##### Constructor

```ts
new AuthStore<T>(): AuthStore<T>;
```

###### Returns

[`AuthStore`](#authstore)\<`T`\>

#### Accessors

##### isSuperuser

###### Get Signature

```ts
get isSuperuser(): boolean;
```

###### Returns

`boolean`

##### isValid

###### Get Signature

```ts
get isValid(): boolean;
```

###### Returns

`boolean`

##### record

###### Get Signature

```ts
get record(): T | null;
```

###### Returns

`T` \| `null`

##### token

###### Get Signature

```ts
get token(): string;
```

###### Returns

`string`

#### Methods

##### clear()

```ts
clear(): void;
```

###### Returns

`void`

##### onChange()

```ts
onChange(listener, fireImmediately?): () => void;
```

###### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `listener` | [`AuthChangeListener`](#authchangelistener)\<`T`\> | `undefined` |
| `fireImmediately` | `boolean` | `false` |

###### Returns

() => `void`

##### save()

```ts
save(token, record?): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `token` | `string` |
| `record?` | `T` \| `null` |

###### Returns

`void`

***

### Client

#### Extended by

- [`PBVexClient`](#pbvexclient)

#### Constructors

##### Constructor

```ts
new Client(url, options?): Client;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `url` | `string` \| `URL` |
| `options` | [`ClientOptions`](#clientoptions) |

###### Returns

[`Client`](#client)

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-auth"></a> `auth` | `readonly` | [`AuthClient`](#authclient) |
| <a id="property-authstore"></a> `authStore` | `readonly` | [`AuthStore`](#authstore) |

#### Accessors

##### connectionState

###### Get Signature

```ts
get connectionState(): ConnectionState;
```

###### Returns

[`ConnectionState`](#connectionstate-3)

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`CallOptions`](#calloptions)\> |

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
| `options?` | [`CallOptions`](#calloptions) |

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`CallOptions`](#calloptions)\> |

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
| `options?` | [`CallOptions`](#calloptions) |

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`CallOptions`](#calloptions)\> |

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
| `options?` | [`CallOptions`](#calloptions) |

###### Returns

`Promise`\<`Return`\>

##### resolveAuth()

```ts
resolveAuth(authOverride?): Promise<string | undefined>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `authOverride?` | `string` \| [`AuthProvider`](#authprovider) |

###### Returns

`Promise`\<`string` \| `undefined`\>

##### setAuth()

```ts
setAuth(value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` \| [`AuthProvider`](#authprovider) |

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`WatchOptions`](#watchoptions)\<`FunctionReturnType`\<`Ref`\>\>\> |

###### Returns

[`Unsubscribe`](#unsubscribe)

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
| `options?` | [`WatchOptions`](#watchoptions)\<`Return`\> |

###### Returns

[`Unsubscribe`](#unsubscribe)

***

### FetchRealtimeTransport

#### Implements

- [`RealtimeTransport`](#realtimetransport)

#### Constructors

##### Constructor

```ts
new FetchRealtimeTransport(options): FetchRealtimeTransport;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`FetchRealtimeTransportOptions`](#fetchrealtimetransportoptions) |

###### Returns

[`FetchRealtimeTransport`](#fetchrealtimetransport)

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-baseurl"></a> `baseUrl` | `readonly` | `string` |
| <a id="property-fetchfn"></a> `fetchFn` | `readonly` | (`input`, `init?`) => `Promise`\<`Response`\> |
| <a id="property-getauthtoken"></a> `getAuthToken?` | `readonly` | () => `string` \| `Promise`\<`string` \| `undefined`\> \| `undefined` |
| <a id="property-initialreconnectdelayms"></a> `initialReconnectDelayMs` | `readonly` | `number` |
| <a id="property-maxfunctionargsbytes"></a> `maxFunctionArgsBytes` | `readonly` | `number` |
| <a id="property-maxrealtimebodybytes"></a> `maxRealtimeBodyBytes` | `readonly` | `number` |
| <a id="property-maxreconnectdelayms"></a> `maxReconnectDelayMs` | `readonly` | `number` |
| <a id="property-maxreconnects"></a> `maxReconnects` | `readonly` | `number` |
| <a id="property-maxresponsebodybytes"></a> `maxResponseBodyBytes` | `readonly` | `number` |
| <a id="property-maxreturnvaluebytes"></a> `maxReturnValueBytes` | `readonly` | `number` |
| <a id="property-maxsseeventdatalength"></a> `maxSseEventDataLength` | `readonly` | `number` |
| <a id="property-maxsselinelength"></a> `maxSseLineLength` | `readonly` | `number` |
| <a id="property-realtimepath"></a> `realtimePath` | `readonly` | `string` |
| <a id="property-timeoutms"></a> `timeoutMs` | `readonly` | `number` |

#### Accessors

##### connectionState

###### Get Signature

```ts
get connectionState(): ConnectionState;
```

###### Returns

[`ConnectionState`](#connectionstate-3)

###### Implementation of

[`RealtimeTransport`](#realtimetransport).[`connectionState`](#property-connectionstate)

#### Methods

##### close()

```ts
close(): void;
```

###### Returns

`void`

###### Implementation of

[`RealtimeTransport`](#realtimetransport).[`close`](#close-3)

##### computeSubscriptionId()

```ts
computeSubscriptionId(path, canonicalArgs): Promise<string>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |
| `canonicalArgs` | `string` |

###### Returns

`Promise`\<`string`\>

##### refreshAuth()

```ts
refreshAuth(): void;
```

###### Returns

`void`

###### Implementation of

[`RealtimeTransport`](#realtimetransport).[`refreshAuth`](#property-refreshauth)

##### removeSubscription()

```ts
removeSubscription(subscriptionKey): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `subscriptionKey` | `string` |

###### Returns

`void`

##### watch()

```ts
watch<Args, Return>(
   path, 
   args, 
   options
): Unsubscribe;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Return` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |
| `args` | `Args` |
| `options` | [`WatchOptions`](#watchoptions)\<`Return`\> |

###### Returns

[`Unsubscribe`](#unsubscribe)

###### Implementation of

[`RealtimeTransport`](#realtimetransport).[`watch`](#watch-3)

***

### LocalAuthStore

#### Extends

- [`AuthStore`](#authstore)\<`T`\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuthRecord`](#authrecord) | [`AuthRecord`](#authrecord) |

#### Constructors

##### Constructor

```ts
new LocalAuthStore<T>(options?): LocalAuthStore<T>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`LocalAuthStoreOptions`](#localauthstoreoptions) |

###### Returns

[`LocalAuthStore`](#localauthstore)\<`T`\>

###### Overrides

[`AuthStore`](#authstore).[`constructor`](#constructor-3)

#### Accessors

##### isSuperuser

###### Get Signature

```ts
get isSuperuser(): boolean;
```

###### Returns

`boolean`

###### Inherited from

[`AuthStore`](#authstore).[`isSuperuser`](#issuperuser)

##### isValid

###### Get Signature

```ts
get isValid(): boolean;
```

###### Returns

`boolean`

###### Inherited from

[`AuthStore`](#authstore).[`isValid`](#isvalid)

##### record

###### Get Signature

```ts
get record(): T | null;
```

###### Returns

`T` \| `null`

###### Inherited from

[`AuthStore`](#authstore).[`record`](#record)

##### token

###### Get Signature

```ts
get token(): string;
```

###### Returns

`string`

###### Inherited from

[`AuthStore`](#authstore).[`token`](#token)

#### Methods

##### clear()

```ts
clear(): void;
```

###### Returns

`void`

###### Inherited from

[`AuthStore`](#authstore).[`clear`](#clear)

##### onChange()

```ts
onChange(listener, fireImmediately?): () => void;
```

###### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `listener` | [`AuthChangeListener`](#authchangelistener)\<`T`\> | `undefined` |
| `fireImmediately` | `boolean` | `false` |

###### Returns

() => `void`

###### Inherited from

[`AuthStore`](#authstore).[`onChange`](#onchange)

##### save()

```ts
save(token, record?): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `token` | `string` |
| `record?` | `T` \| `null` |

###### Returns

`void`

###### Overrides

[`AuthStore`](#authstore).[`save`](#save)

***

### PBVexClient

#### Extends

- [`Client`](#client)

#### Constructors

##### Constructor

```ts
new PBVexClient(url, options?): PBVexClient;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `url` | `string` \| `URL` |
| `options` | [`ClientOptions`](#clientoptions) |

###### Returns

[`PBVexClient`](#pbvexclient)

###### Inherited from

[`Client`](#client).[`constructor`](#constructor-4)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-auth-1"></a> `auth` | `readonly` | [`AuthClient`](#authclient) | [`Client`](#client).[`auth`](#property-auth) |
| <a id="property-authstore-1"></a> `authStore` | `readonly` | [`AuthStore`](#authstore) | [`Client`](#client).[`authStore`](#property-authstore) |

#### Accessors

##### connectionState

###### Get Signature

```ts
get connectionState(): ConnectionState;
```

###### Returns

[`ConnectionState`](#connectionstate-3)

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`CallOptions`](#calloptions)\> |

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
| `options?` | [`CallOptions`](#calloptions) |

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`CallOptions`](#calloptions)\> |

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
| `options?` | [`CallOptions`](#calloptions) |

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`CallOptions`](#calloptions)\> |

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
| `options?` | [`CallOptions`](#calloptions) |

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
| `authOverride?` | `string` \| [`AuthProvider`](#authprovider) |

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
| `value` | `string` \| [`AuthProvider`](#authprovider) |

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
| ...`argsAndOptions` | `ArgsAndOptions`\<`Ref`, [`WatchOptions`](#watchoptions)\<`FunctionReturnType`\<`Ref`\>\>\> |

###### Returns

[`Unsubscribe`](#unsubscribe)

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
| `options?` | [`WatchOptions`](#watchoptions)\<`Return`\> |

###### Returns

[`Unsubscribe`](#unsubscribe)

###### Inherited from

[`Client`](#client).[`watch`](#watch)

***

### PBVexError

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new PBVexError(structuredError): PBVexError;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `structuredError` | `StructuredError` |

###### Returns

[`PBVexError`](#pbvexerror)

###### Overrides

```ts
Error.constructor
```

#### Properties

| Property | Modifier | Type | Overrides |
| ------ | ------ | ------ | ------ |
| <a id="property-code"></a> `code` | `readonly` | `ErrorCode` | - |
| <a id="property-data"></a> `data?` | `readonly` | [`PbvexValue`](#pbvexvalue) | - |
| <a id="property-details"></a> `details?` | `readonly` | `unknown`[] | - |
| <a id="property-error"></a> `error` | `readonly` | `true` | - |
| <a id="property-message"></a> `message` | `readonly` | `string` | `Error.message` |
| <a id="property-requestid"></a> `requestId?` | `readonly` | `string` | - |
| <a id="property-structurederror"></a> `structuredError` | `readonly` | `StructuredError` | - |

## Interfaces

### AuthMethodsList

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-mfa"></a> `mfa` | `object` |
| `mfa.duration` | `number` |
| `mfa.enabled` | `boolean` |
| <a id="property-oauth2"></a> `oauth2` | `object` |
| `oauth2.enabled` | `boolean` |
| `oauth2.providers` | [`AuthProviderInfo`](#authproviderinfo)[] |
| <a id="property-otp"></a> `otp` | `object` |
| `otp.duration` | `number` |
| `otp.enabled` | `boolean` |
| <a id="property-password"></a> `password` | `object` |
| `password.enabled` | `boolean` |
| `password.identityFields` | `string`[] |

***

### AuthProviderInfo

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-authurl"></a> `authURL` | `string` |
| <a id="property-codechallenge"></a> `codeChallenge` | `string` |
| <a id="property-codechallengemethod"></a> `codeChallengeMethod` | `string` |
| <a id="property-codeverifier"></a> `codeVerifier` | `string` |
| <a id="property-displayname"></a> `displayName` | `string` |
| <a id="property-name"></a> `name` | `string` |
| <a id="property-state"></a> `state` | `string` |

***

### AuthRequestOptions

#### Extended by

- [`OAuth2Options`](#oauth2options)

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-body"></a> `body?` | `Record`\<`string`, `unknown`\> | - |
| <a id="property-headers"></a> `headers?` | `Record`\<`string`, `string`\> | - |
| <a id="property-mfaid"></a> `mfaId?` | `string` | PocketBase MFA session id returned by the first successful auth method. |
| <a id="property-query"></a> `query?` | `Record`\<`string`, `string` \| `number` \| `boolean` \| `undefined`\> | - |
| <a id="property-signal"></a> `signal?` | `AbortSignal` | - |

***

### AuthResponse

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuthRecord`](#authrecord) | [`AuthRecord`](#authrecord) |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-meta"></a> `meta?` | `Record`\<`string`, `unknown`\> |
| <a id="property-record"></a> `record` | `T` |
| <a id="property-token"></a> `token` | `string` |

***

### AuthStorage

#### Methods

##### getItem()

```ts
getItem(key): string | null;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`string` \| `null`

##### removeItem()

```ts
removeItem(key): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

`void`

##### setItem()

```ts
setItem(key, value): void;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `value` | `string` |

###### Returns

`void`

***

### CallOptions

#### Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-abort"></a> ~~`abort?`~~ | `AbortSignal` | **Deprecated** Use `signal`. |
| <a id="property-auth-2"></a> `auth?` | `string` \| [`AuthProvider`](#authprovider) | - |
| <a id="property-signal-1"></a> `signal?` | `AbortSignal` | - |
| <a id="property-timeoutms-1"></a> `timeoutMs?` | `number` | - |

***

### ClientOptions

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-auth-3"></a> `auth?` | `string` \| [`AuthProvider`](#authprovider) |
| <a id="property-authstore-2"></a> `authStore?` | [`AuthStore`](#authstore)\<[`AuthRecord`](#authrecord)\> |
| <a id="property-baseurl-1"></a> `baseUrl?` | `string` |
| <a id="property-fetch"></a> `fetch?` | (`input`, `init?`) => `Promise`\<`Response`\> |
| <a id="property-limits"></a> `limits?` | `ClientLimits` |
| <a id="property-realtimepath-1"></a> `realtimePath?` | `string` |
| <a id="property-realtimetransport"></a> `realtimeTransport?` | [`RealtimeTransport`](#realtimetransport) |
| <a id="property-timeoutms-2"></a> `timeoutMs?` | `number` |

***

### FetchRealtimeTransportOptions

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-baseurl-2"></a> `baseUrl` | `string` \| `URL` |
| <a id="property-fetch-1"></a> `fetch?` | (`input`, `init?`) => `Promise`\<`Response`\> |
| <a id="property-getauthtoken-1"></a> `getAuthToken?` | () => `string` \| `Promise`\<`string` \| `undefined`\> \| `undefined` |
| <a id="property-initialreconnectdelayms-1"></a> `initialReconnectDelayMs?` | `number` |
| <a id="property-limits-1"></a> `limits?` | `ClientLimits` |
| <a id="property-maxreconnectdelayms-1"></a> `maxReconnectDelayMs?` | `number` |
| <a id="property-maxreconnects-1"></a> `maxReconnects?` | `number` |
| <a id="property-realtimepath-2"></a> `realtimePath?` | `string` |
| <a id="property-timeoutms-3"></a> `timeoutMs?` | `number` |

***

### LocalAuthStoreOptions

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-key"></a> `key?` | `string` |
| <a id="property-storage"></a> `storage?` | [`AuthStorage`](#authstorage) |

***

### OAuth2Options

#### Extends

- [`AuthRequestOptions`](#authrequestoptions)

#### Properties

| Property | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-body-1"></a> `body?` | `Record`\<`string`, `unknown`\> | - | [`AuthRequestOptions`](#authrequestoptions).[`body`](#property-body) |
| <a id="property-createdata"></a> `createData?` | `Record`\<`string`, `unknown`\> | - | - |
| <a id="property-headers-1"></a> `headers?` | `Record`\<`string`, `string`\> | - | [`AuthRequestOptions`](#authrequestoptions).[`headers`](#property-headers) |
| <a id="property-mfaid-1"></a> `mfaId?` | `string` | PocketBase MFA session id returned by the first successful auth method. | [`AuthRequestOptions`](#authrequestoptions).[`mfaId`](#property-mfaid) |
| <a id="property-provider"></a> `provider` | `string` | - | - |
| <a id="property-query-1"></a> `query?` | `Record`\<`string`, `string` \| `number` \| `boolean` \| `undefined`\> | - | [`AuthRequestOptions`](#authrequestoptions).[`query`](#property-query) |
| <a id="property-scopes"></a> `scopes?` | `string`[] | - | - |
| <a id="property-signal-2"></a> `signal?` | `AbortSignal` | - | [`AuthRequestOptions`](#authrequestoptions).[`signal`](#property-signal) |
| <a id="property-urlcallback"></a> `urlCallback?` | (`url`) => `void` \| `Promise`\<`void`\> | - | - |

***

### OtpResponse

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-otpid"></a> `otpId` | `string` |

***

### PocketBaseErrorBody

#### Indexable

```ts
[key: string]: unknown
```

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-data-1"></a> `data?` | `Record`\<`string`, `unknown`\> |
| <a id="property-message-1"></a> `message?` | `string` |
| <a id="property-status-1"></a> `status?` | `number` |

***

### QueryResult

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-data-2"></a> `data` | `T` \| `undefined` |
| <a id="property-error-1"></a> `error` | `Error` \| `null` |
| <a id="property-isloading"></a> `isLoading` | `boolean` |

***

### RealtimeTransport

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-connectionstate"></a> `connectionState` | `readonly` | [`ConnectionState`](#connectionstate-3) |
| <a id="property-refreshauth"></a> `refreshAuth?` | `public` | () => `void` |

#### Methods

##### close()

```ts
close(): void;
```

###### Returns

`void`

##### watch()

```ts
watch<Args, Return>(
   path, 
   args, 
   options
): Unsubscribe;
```

###### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Return` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |
| `args` | `Args` |
| `options` | [`WatchOptions`](#watchoptions)\<`Return`\> |

###### Returns

[`Unsubscribe`](#unsubscribe)

***

### WatchCallbacks

#### Extended by

- [`WatchOptions`](#watchoptions)

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Properties

| Property | Type |
| ------ | ------ |
| <a id="property-onconnectionstatechange"></a> `onConnectionStateChange?` | (`state`) => `void` |
| <a id="property-onerror"></a> `onError?` | (`error`) => `void` |
| <a id="property-onupdate"></a> `onUpdate` | (`result`) => `void` |

***

### WatchOptions

#### Extends

- [`WatchCallbacks`](#watchcallbacks)\<`T`\>

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Properties

| Property | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-initialreconnectdelayms-2"></a> ~~`initialReconnectDelayMs?`~~ | `number` | **Deprecated** Ignored: every query shares the transport's session stream and its reconnect policy. | - |
| <a id="property-maxreconnectdelayms-2"></a> ~~`maxReconnectDelayMs?`~~ | `number` | **Deprecated** Ignored: every query shares the transport's session stream and its reconnect policy. | - |
| <a id="property-maxreconnects-2"></a> ~~`maxReconnects?`~~ | `number` | **Deprecated** Ignored: every query shares the transport's session stream and its reconnect policy. | - |
| <a id="property-onconnectionstatechange-1"></a> `onConnectionStateChange?` | (`state`) => `void` | - | [`WatchCallbacks`](#watchcallbacks).[`onConnectionStateChange`](#property-onconnectionstatechange) |
| <a id="property-onerror-1"></a> `onError?` | (`error`) => `void` | - | [`WatchCallbacks`](#watchcallbacks).[`onError`](#property-onerror) |
| <a id="property-onupdate-1"></a> `onUpdate` | (`result`) => `void` | - | [`WatchCallbacks`](#watchcallbacks).[`onUpdate`](#property-onupdate) |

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

### AuthChangeListener

```ts
type AuthChangeListener<T> = (token, record) => void;
```

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuthRecord`](#authrecord) | [`AuthRecord`](#authrecord) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `token` | `string` |
| `record` | `T` \| `null` |

#### Returns

`void`

***

### AuthProvider

```ts
type AuthProvider = () => string | Promise<string>;
```

#### Returns

`string` \| `Promise`\<`string`\>

***

### AuthRecord

```ts
type AuthRecord = Record<string, unknown> & object;
```

#### Type Declaration

##### collectionId?

```ts
optional collectionId?: string;
```

##### collectionName?

```ts
optional collectionName?: string;
```

##### id

```ts
id: string;
```

##### verified?

```ts
optional verified?: boolean;
```

***

### AuthRequest

```ts
type AuthRequest = <T>(path, init?) => Promise<T>;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `path` | `string` |
| `init?` | \{ `auth?`: `boolean`; `body?`: `Record`\<`string`, `unknown`\>; `method?`: `string`; `options?`: [`AuthRequestOptions`](#authrequestoptions); \} |
| `init.auth?` | `boolean` |
| `init.body?` | `Record`\<`string`, `unknown`\> |
| `init.method?` | `string` |
| `init.options?` | [`AuthRequestOptions`](#authrequestoptions) |

#### Returns

`Promise`\<`T`\>

***

### ConnectionState

```ts
type ConnectionState = "connecting" | "connected" | "reconnecting" | "disconnected";
```

***

### EmptyObject

```ts
type EmptyObject = Record<string, never>;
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
| `Type` *extends* `FunctionType` | - | The function kind (`query`, `mutation`, `action`, `httpAction`). |
| `Args` | `any` | The (object) arguments to the function. |
| `Return` | `any` | The return type of the function. |
| `Visibility` *extends* `FunctionVisibility` | `"public"` | Whether the function is `public` or `internal`. |

***

### IsAny

```ts
type IsAny<T> = 0 extends 1 & T ? true : false;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

***

### IsOptionalArgs

```ts
type IsOptionalArgs<T> = IsAny<T> extends true ? false : [T] extends [undefined | void] ? true : T extends EmptyObject ? true : object extends T ? true : false;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

***

### OptionalArgs

```ts
type OptionalArgs<Args, Options> = IsOptionalArgs<Args> extends true ? [Args, Options] : [Args, Options];
```

#### Type Parameters

| Type Parameter |
| ------ |
| `Args` |
| `Options` |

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

### ReturnOf

```ts
type ReturnOf<T> = T extends FunctionReference<any, any, infer Return, any> ? Return : never;
```

#### Type Parameters

| Type Parameter |
| ------ |
| `T` |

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

### Unsubscribe

```ts
type Unsubscribe = () => void;
```

#### Returns

`void`
