---
title: TypeScript 类型
slug: /reference
---

TypeDoc 生成的公开接口，来源为 `@eondeed/sdk@0.1.0`.

用法见 [SDK 教程](./sdk.md)、[HTTP 接口](./http.md)和 [JSON-RPC](./rpc.md)。

## Account {#account}

```ts
class Account {
  readonly address: string
  readonly publicKeys: PublicKeys
  decapsulate(ciphertext: Uint8Array): Uint8Array
  exportSecrets(): AccountSecrets
  sign(alg: SigAlgId, body: Uint8Array): Uint8Array
  static fromSecrets(secrets: AccountSecrets): Account
  static generate(): Account
}
```

## AccountDetail {#accountdetail}

```ts
interface AccountDetail {
  address: string
  balance: string
  height: number
  held: number
  issued: number
  keys: { mldsa44: number; mlkem768: number; slhdsa_sha2_128s: number } | null
  nonce: number
  pending_nonce: number
  registered: boolean
  tx_count: number
  validator_power?: number
}
```

## AccountKeysHex {#accountkeyshex}

```ts
interface AccountKeysHex {
  mldsa44: string
  mlkem768: string
  slhdsa_sha2_128s: string
}
```

## AccountSecrets {#accountsecrets}

```ts
interface AccountSecrets {
  mldsaSeed: Uint8Array
  mlkemSeed: Uint8Array
  slhdsaPrivate: Uint8Array
}
```

## addressOf {#addressof}

```ts
function addressOf(keys: PublicKeys): string
```

## Amount {#amount}

```ts
type Amount = string
```

## Api {#api}

```ts
interface Api {
  account(addr: string): Promise<AccountDetail>
  accountProof(addr: string, height?: number): Promise<ProofResult>
  asset(id: string, height?: number): Promise<AssetDetail>
  assetProof(id: string, height?: number): Promise<ProofResult>
  assets(q?: AssetQuery): Promise<Page<AssetRow>>
  block(ref: string | number): Promise<BlockDetail>
  blocks(q?: PageParams): Promise<Page<BlockRow>>
  nodes(): Promise<{ items: NodeInfo[] }>
  params(): Promise<ChainParams>
  search(q: string): Promise<SearchResult>
  series(limit?: number): Promise<{ items: BlockRow[] }>
  subscribe(h: StreamHandlers): () => void
  summary(): Promise<Summary>
  tx(id: string, raw?: boolean): Promise<TxDetail>
  txs(q?: TxQuery): Promise<Page<TxRow>>
  validators(): Promise<ValidatorList>
}
```

## ApiError {#apierror}

```ts
class ApiError {
  constructor(status: number, code: string, message: string)
  cause?: unknown
  readonly code: string
  message: string
  name: string
  stack?: string
  readonly status: number
  notFound: boolean
}
```

## AssetDetail {#assetdetail}

```ts
interface AssetDetail {
  commitment: string
  height: number
  holder: string
  id: string
  indexed: boolean
  issued_height: number
  issued_time_ms: number
  issuer: string
  policy_version: number
  required_sigs: string[]
  retention_days: number
  status: AssetStatus
  steps: AssetStep[]
  tier: Tier
  updated_height: number
  updated_time_ms: number
  version: number
}
```

## assetIdOf {#assetidof}

```ts
function assetIdOf(chainId: string, issuer: string, nonce: bigint): string
```

## AssetQuery {#assetquery}

```ts
interface AssetQuery {
  before?: number
  holder?: string
  issuer?: string
  limit?: number
  status?: string
  tier?: string
}
```

## AssetRow {#assetrow}

```ts
interface AssetRow {
  commitment: string
  holder: string
  id: string
  issued_height: number
  issued_time_ms: number
  issuer: string
  required_sigs: string[]
  retention_days: number
  seq: number
  status: AssetStatus
  tier: Tier
  updated_height: number
  updated_time_ms: number
  version: number
}
```

## AssetStatus {#assetstatus}

```ts
type AssetStatus = "active" | "redeemed"
```

## AssetStep {#assetstep}

```ts
interface AssetStep {
  fee: string
  from: string
  height: number
  sig_algs: string[]
  size: number
  time_ms: number
  to?: string
  txid: string
  type: "ISSUE" | "TRANSFER" | "REDEEM"
  version: number
}
```

## Attachment {#attachment}

```ts
interface Attachment {
  data: Uint8Array
  name: string
}
```

## BlockCommit {#blockcommit}

```ts
interface BlockCommit {
  power: number
  round: number
  signers: string[]
  total_power: number
}
```

## BlockDetail {#blockdetail}

```ts
interface BlockDetail {
  block_bytes: number
  commit?: BlockCommit
  dual_txs: number
  header: Header
  id: string
  indexed: boolean
  interval_ms: number
  last_commit_bytes: number
  sig_bytes: Record<string, number>
  single_txs: number
  tx_bytes: number
  tx_count: number
  txids: string[]
  txs: TxRow[]
}
```

## BlockRow {#blockrow}

```ts
interface BlockRow {
  block_bytes: number
  dual_txs: number
  height: number
  id: string
  interval_ms: number
  last_commit_bytes: number
  power: number
  proposer: string
  round: number
  sig_bytes: Record<string, number>
  signers: number
  single_txs: number
  time_ms: number
  total_power: number
  tx_bytes: number
  tx_count: number
}
```

## canonicalizeDocument {#canonicalizedocument}

```ts
function canonicalizeDocument(document: string | JsonObject, files?: readonly Attachment[]): Uint8Array<ArrayBuffer>
```

## Chain {#chain}

```ts
class Chain {
  constructor(node: NodeClient, opts?: ConnectOptions)
  readonly node: NodeClient
  grantPackage(account: Account, pkg: ReceiptPackage, to: string): Promise<ReceiptPackage>
  info(): Promise<ChainParams>
  openPackage(account: Account, pkg: ReceiptPackage): Promise<PackageContent & { asset: NodeAsset }>
  send(tx: string | SignedTx, opts?: SendOptions): Promise<Receipt>
  signIssue(account: Account, input: { document: string | JsonObject; files?: readonly Attachment[]; holder: string; retentionDays: number }, opts?: SignOptions): Promise<{ assetId: string; pkg: ReceiptPackage; tx: SignedTx }>
  signPay(account: Account, input: { amount: bigint; to: string }, opts?: SignOptions): Promise<SignedTx>
  signRedeem(account: Account, input: { assetId: string }, opts?: SignOptions): Promise<SignedTx>
  signRegister(account: Account, opts?: SignOptions): Promise<SignedTx>
  signTransfer(account: Account, input: { assetId: string; to: string }, opts?: SignOptions): Promise<SignedTx>
  wait(tx: SignedTx, timeoutMs?: number): Promise<Receipt>
}
```

## ChainParams {#chainparams}

```ts
interface ChainParams {
  chain_id: string
  genesis_hash: string
  params: Params
  validators: Validator[]
}
```

## commitmentOf {#commitmentof}

```ts
function commitmentOf(assetId: string, salt: Uint8Array, canonical: Uint8Array): string
```

## connect {#connect}

```ts
function connect(url: string, opts?: ConnectOptions): Chain
```

## ConnectOptions {#connectoptions}

```ts
interface ConnectOptions {
  chainId?: string
  fetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
  genesisHash?: string
  maxFee?: bigint
  timeoutMs?: number
}
```

## ConsensusState {#consensusstate}

```ts
interface ConsensusState {
  height: number
  locked_block: string
  locked_round: number
  precommit_power: number
  prevote_power: number
  proposer: string
  round: number
  step: string
  total_power: number
  valid_block: string
  valid_round: number
  validator: string | null
}
```

## ConsensusStep {#consensusstep}

```ts
type ConsensusStep = "propose" | "prevote" | "precommit" | "commit" | string
```

## createHttpApi {#createhttpapi}

```ts
function createHttpApi(base?: string): Api
```

## decodeTx {#decodetx}

```ts
function decodeTx(raw: string | Uint8Array<ArrayBufferLike>): SignedTx
```

## decryptKeyfile {#decryptkeyfile}

```ts
function decryptKeyfile(file: string | Keyfile, password: string): Promise<Account>
```

## encryptKeyfile {#encryptkeyfile}

```ts
function encryptKeyfile(account: Account, name: string, password: string): Promise<Keyfile>
```

## EonDeedError {#eondeederror}

```ts
class EonDeedError {
  constructor(code: string, message: string, options?: ErrorOptions)
  cause?: unknown
  readonly code: string
  message: string
  name: string
  stack?: string
}
```

## FeeInputs {#feeinputs}

```ts
interface FeeInputs {
  baseFee: bigint
  maxFee?: bigint
  registerFee: bigint
  tip?: bigint
}
```

## formatAmount {#formatamount}

```ts
function formatAmount(units: string | number | bigint): string
```

## grantPackage {#grantpackage}

```ts
function grantPackage(pkg: ReceiptPackage, account: Account, to: PublicKeys): Promise<ReceiptPackage>
```

## Header {#header}

```ts
interface Header {
  chain_id: string
  height: number
  last_commit_hash: string
  next_validators_hash: string
  prev_hash: string
  proposer: string
  state_root: string
  time_ms: number
  tx_root: string
  validators_hash: string
  version: number
}
```

## Hex {#hex}

```ts
type Hex = string
```

## IssuePayload {#issuepayload}

```ts
interface IssuePayload {
  asset_id: string
  commitment: string
  holder: string
  retention_days: number
  tier: Tier
}
```

## Json {#json}

```ts
type Json = null | boolean | number | bigint | string | Json[] | JsonObject
```

## JsonObject {#jsonobject}

```ts
interface JsonObject { [key: string]: Json }
```

## Keyfile {#keyfile}

```ts
interface Keyfile {
  address: string
  cipher: string
  ciphertext: string
  kdf: Kdf
  name: string
  nonce: string
  public_keys: { mldsa44: string; mlkem768: string; slhdsa_sha2_128s: string }
  version: number
}
```

## MAX_RETENTION_DAYS {#max_retention_days}

```ts
const MAX_RETENTION_DAYS: 36500
```

## NetInfo {#netinfo}

```ts
interface NetInfo {
  listen: string[]
  node_id: string
  peers: Peer[]
}
```

## NodeAccount {#nodeaccount}

```ts
interface NodeAccount {
  address: string
  balance: string
  height: number
  nonce: number
  pending_nonce: number
  registered: boolean
}
```

## NodeAsset {#nodeasset}

```ts
interface NodeAsset {
  commitment: string
  height: number
  holder: string
  id: string
  issuer: string
  policy_version: number
  required_sigs: string[]
  retention_days: number
  status: AssetStatus
  tier: Tier
  version: number
}
```

## NodeClient {#nodeclient}

```ts
class NodeClient {
  constructor(url: string, opts?: NodeOptions)
  readonly url: string
  account(address: string): Promise<NodeAccount>
  accountKeys(address: string): Promise<PublicKeys>
  asset(id: string, height?: number): Promise<NodeAsset>
  assets(holder: string, input?: { after?: string; limit?: number }): Promise<NodeAsset[]>
  call(method: string, params?: JsonObject): Promise<Json>
  params(): Promise<ChainParams>
  status(): Promise<NodeStatus>
  submit(raw: string): Promise<{ status?: "pending" | "confirmed"; txid: string }>
  tx(txid: string, raw?: boolean): Promise<NodeTx>
}
```

## NodeError {#nodeerror}

```ts
class NodeError {
  constructor(rpcCode: number, message: string, data?: JsonObject)
  cause?: unknown
  readonly code: string
  readonly dropped?: { final: boolean; kind: string; reason: string }
  message: string
  name: string
  readonly rpcCode: number
  stack?: string
}
```

## NodeInfo {#nodeinfo}

```ts
interface NodeInfo {
  consensus: ConsensusState | null
  error?: string
  latency_ms: number
  metrics: NodeMetrics | null
  name: string
  net: NetInfo | null
  ok: boolean
  status: NodeStatus | null
  url: string
}
```

## NodeMetrics {#nodemetrics}

```ts
interface NodeMetrics {
  cpu_sys_ms: number
  cpu_user_ms: number
  cpus: number
  db_stall_ms: number
  db_stalls: number
  disk_bytes: number
  p2p_in_bytes: number
  p2p_out_bytes: number
  protocols: { in_bytes: number; out_bytes: number; protocol: string }[] | null
  sig_verify: { alg: string; count: number; total_us: number }[] | null
  sigcache_size: number
  sync_max_ms: number
  sync_ms: number
  sync_writes: number
  uptime_ms: number
}
```

## NodeOptions {#nodeoptions}

```ts
interface NodeOptions {
  fetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
  timeoutMs?: number
}
```

## NodeStatus {#nodestatus}

```ts
interface NodeStatus {
  block_id: string
  chain_id: string
  genesis_hash: string
  height: number
  mempool_bytes: number
  mempool_txs: number
  peers: number
  state_root: string
  time_ms: number
  validators: number
}
```

## NodeTx {#nodetx}

```ts
interface NodeTx {
  block_id?: Hex
  block_tx_count?: number
  fee: Amount
  height?: number
  inclusion_proof?: Hex[]
  index: number
  nonce: number
  payload: AccountKeysHex | PayPayload | IssuePayload | TransferPayload | RedeemPayload
  raw?: Hex
  sender: Hex
  sig_algs: string[]
  size: number
  status: "pending" | "confirmed"
  txid: Hex
  type: TxType
  wid: Hex
}
```

## openPackage {#openpackage}

```ts
function openPackage(pkg: ReceiptPackage, account: Account): Promise<PackageContent>
```

## PackageContent {#packagecontent}

```ts
interface PackageContent {
  canonical: Uint8Array
  document: JsonObject
  files: Attachment[]
  salt: Uint8Array
}
```

## Page {#page}

```ts
interface Page {
  items: T[]
  next_before?: number
  total?: number
}
```

## PageParams {#pageparams}

```ts
interface PageParams {
  before?: number
  limit?: number
}
```

## Params {#params}

```ts
interface Params {
  base_fee: number
  block_interval_ms: number
  block_reward: number
  dual_sig_min_days: number
  max_block_bytes: number
  max_tx_bytes: number
  register_fee: number
}
```

## parseAmount {#parseamount}

```ts
function parseAmount(text: string): bigint
```

## Payload {#payload}

```ts
type Payload = { keys: PublicKeys; type: "REGISTER" } | { amount: bigint; to: Hex; type: "PAY" } | { commitment: Hex; holder: Hex; retentionDays: number; type: "ISSUE" } | { assetId: Hex; expectedVersion: bigint; to: Hex; type: "TRANSFER" } | { assetId: Hex; expectedVersion: bigint; type: "REDEEM" }
```

## PayPayload {#paypayload}

```ts
interface PayPayload {
  amount: string
  to: string
}
```

## Peer {#peer}

```ts
interface Peer {
  addr?: string
  connected: boolean
  height: number
  id: string
}
```

## ProofResult {#proofresult}

```ts
interface ProofResult {
  exists: boolean
  proof: StateProof
  verified: boolean
}
```

## PublicKeys {#publickeys}

```ts
interface PublicKeys {
  mldsa44: Uint8Array
  mlkem768: Uint8Array
  slhdsa: Uint8Array
}
```

## readDocument {#readdocument}

```ts
function readDocument(canonical: Uint8Array): JsonObject
```

## Receipt {#receipt}

```ts
interface Receipt {
  assetId?: string
  height?: number
  status: "pending" | "confirmed"
  txid: string
}
```

## ReceiptPackage {#receiptpackage}

```ts
interface ReceiptPackage {
  asset_id: string
  chain_id: string
  ciphertext: string
  commitment: string
  files?: string[]
  nonce: string
  recipients: { address: string; kem_ciphertext: string; wrapped_key: string }[]
  version: number
}
```

## RedeemPayload {#redeempayload}

```ts
interface RedeemPayload {
  asset_id: string
  expected_version: number
}
```

## sealPackage {#sealpackage}

```ts
function sealPackage(chainId: string, assetId: string, salt: Uint8Array, canonical: Uint8Array, recipients: PublicKeys[], files?: readonly Attachment[]): Promise<ReceiptPackage>
```

## SearchMatch {#searchmatch}

```ts
interface SearchMatch {
  kind: "block" | "address" | "tx" | "asset"
  ref: string
}
```

## SearchResult {#searchresult}

```ts
interface SearchResult {
  kind: "" | "block" | "address" | "tx" | "asset"
  matches: SearchMatch[]
  ref: string
}
```

## SendOptions {#sendoptions}

```ts
interface SendOptions {
  timeoutMs?: number
  wait?: boolean
}
```

## SignedTx {#signedtx}

```ts
interface SignedTx {
  algs: SigAlgId[]
  assetId?: string
  chainId: string
  fee: bigint
  nonce: bigint
  payload: Payload
  raw: string
  sender: string
  txid: string
  wid: string
}
```

## SignOptions {#signoptions}

```ts
interface SignOptions {
  nonce?: number | bigint
  tip?: bigint
}
```

## signTx {#signtx}

```ts
function signTx(account: Account, tx: { chainId: string; nonce: bigint; payload: Payload }, fees: FeeInputs, dual?: boolean): SignedTx
```

## StateProof {#stateproof}

```ts
interface StateProof {
  address?: string
  asset_id?: string
  height: number
  proof: unknown
  state_root: string
  value: string
}
```

## StreamHandlers {#streamhandlers}

```ts
interface StreamHandlers {
  onBlock?: (b: BlockRow) => void
  onReset?: () => void
  onStatus?: (connected: boolean) => void
}
```

## Summary {#summary}

```ts
interface Summary {
  avg_interval_ms: number
  block_id: string
  chain_id: string
  epoch: number
  genesis_hash: string
  height: number
  indexed: number
  mempool_bytes: number
  mempool_txs: number
  params: Params
  peers: number
  state_root: string
  sync_error?: string
  time_ms: number
  totals: Totals
  tps: number
  validators: number
}
```

## Tier {#tier}

```ts
type Tier = "single" | "dual"
```

## Totals {#totals}

```ts
interface Totals {
  addresses: number
  assets: number
  assets_active: number
  assets_dual: number
  assets_redeemed: number
  assets_single: number
  by_type: Partial<Record<TxType, number>>
  bytes_by_type: Partial<Record<TxType, number>>
  dual_bytes: number
  dual_txs: number
  fees: string
  sig_bytes: Record<string, number>
  single_bytes: number
  single_txs: number
  tx_bytes: number
  txs: number
}
```

## TransferPayload {#transferpayload}

```ts
interface TransferPayload {
  asset_id: string
  expected_version: number
  to: string
}
```

## TxBody {#txbody}

```ts
interface TxBody {
  chainId: string
  fee: bigint
  nonce: bigint
  payload: Payload
  sender: string
}
```

## TxDetail {#txdetail}

```ts
type TxDetail = TxDetailBase & ({ payload: AccountKeysHex; type: "REGISTER" } | { payload: PayPayload; type: "PAY" } | { payload: IssuePayload; type: "ISSUE" } | { payload: TransferPayload; type: "TRANSFER" } | { payload: RedeemPayload; type: "REDEEM" })
```

## TxError {#txerror}

```ts
class TxError {
  constructor(code: "unknown" | "rejected" | "dropped" | "unconfirmed", message: string, tx: SignedTx, canReplace: boolean, cause?: unknown)
  readonly canReplace: boolean
  cause?: unknown
  readonly code: string
  message: string
  name: string
  stack?: string
  readonly tx: SignedTx
}
```

## TxQuery {#txquery}

```ts
interface TxQuery {
  addr?: string
  before?: number
  limit?: number
  type?: string
}
```

## TxRow {#txrow}

```ts
interface TxRow {
  amount?: string
  asset_id?: string
  fee: string
  height: number
  index: number
  nonce: number
  sender: string
  seq: number
  sig_algs: string[]
  size: number
  time_ms: number
  to?: string
  txid: string
  type: TxType
}
```

## TxType {#txtype}

```ts
type TxType = "REGISTER" | "PAY" | "ISSUE" | "TRANSFER" | "REDEEM"
```

## UNITS_PER_RWC {#units_per_rwc}

```ts
const UNITS_PER_RWC: 1000000n
```

## Validator {#validator}

```ts
interface Validator {
  consensus_pubkey: string
  operator: string
  power: number
}
```

## ValidatorList {#validatorlist}

```ts
interface ValidatorList {
  blocks: number
  items: ValidatorRow[]
  total_power: number
}
```

## ValidatorRow {#validatorrow}

```ts
interface ValidatorRow {
  consensus_key_bytes: number
  operator: string
  power: number
  proposed: number
  signed: number
}
```
