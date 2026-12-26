---
title: TypeScript exports
slug: /reference
---

Generated from `@eondeed/sdk@0.1.1` using TypeDoc and TypeScript. Each heading in the first group names a package export.

See [SDK](./sdk.md), [HTTP](./http.md) and [JSON-RPC](./rpc.md) for examples.

A question mark marks an optional field. A server may return extra fields. In 0.1.1, do not rely on `NodeAccount.block_id` or `AccountDetail.indexed` in these types. `NodeClient.params()` can fetch a missing genesis hash from `chain_status`. Check [network identity](./networks.md) independently.

## Account {#account}

```ts
declare class Account {
    readonly address: Hex;
    readonly publicKeys: PublicKeys;
    private constructor();
    static generate(): Account;
    static fromSecrets(secrets: AccountSecrets): Account;
    exportSecrets(): AccountSecrets;
    sign(alg: SigAlgId, body: Uint8Array): Uint8Array;
    decapsulate(ciphertext: Uint8Array): Uint8Array;
}
```

## AccountDetail {#accountdetail}

```ts
interface AccountDetail {
    address: Hex;
    height: number;
    nonce: number;
    pending_nonce: number;
    balance: Amount;
    registered: boolean;
    keys: {
        mldsa44: number;
        slhdsa_sha2_128s: number;
        mlkem768: number;
    } | null;
    tx_count: number;
    held: number;
    issued: number;
    validator_power?: number;
}
```

## AccountKeysHex {#accountkeyshex}

```ts
interface AccountKeysHex {
    mldsa44: Hex;
    slhdsa_sha2_128s: Hex;
    mlkem768: Hex;
}
```

## AccountSecrets {#accountsecrets}

```ts
interface AccountSecrets {
    mldsaSeed: Uint8Array;
    slhdsaPrivate: Uint8Array;
    mlkemSeed: Uint8Array;
}
```

## addressOf {#addressof}

```ts
declare function addressOf(keys: PublicKeys): Hex;
```

## Amount {#amount}

```ts
type Amount = string;
```

## Api {#api}

```ts
interface Api {
    summary(): Promise<Summary>;
    blocks(q?: PageParams): Promise<Page<BlockRow>>;
    block(ref: string | number): Promise<BlockDetail>;
    txs(q?: TxQuery): Promise<Page<TxRow>>;
    tx(id: string, raw?: boolean): Promise<TxDetail>;
    account(addr: string): Promise<AccountDetail>;
    accountProof(addr: string, height?: number): Promise<ProofResult>;
    assets(q?: AssetQuery): Promise<Page<AssetRow>>;
    asset(id: string, height?: number): Promise<AssetDetail>;
    assetProof(id: string, height?: number): Promise<ProofResult>;
    validators(): Promise<ValidatorList>;
    nodes(): Promise<{
        items: NodeInfo[];
    }>;
    params(): Promise<ChainParams>;
    search(q: string): Promise<SearchResult>;
    series(limit?: number): Promise<{
        items: BlockRow[];
    }>;
    subscribe(h: StreamHandlers): () => void;
}
```

## ApiError {#apierror}

```ts
declare class ApiError extends EonDeedError {
    readonly status: number;
    constructor(status: number, code: string, message: string);
    get notFound(): boolean;
}
```

## AssetDetail {#assetdetail}

```ts
interface AssetDetail {
    id: Hex;
    height: number;
    issuer: Hex;
    holder: Hex;
    commitment: Hex;
    retention_days: number;
    policy_version: number;
    tier: Tier;
    required_sigs: string[];
    status: AssetStatus;
    version: number;
    indexed: boolean;
    issued_height: number;
    issued_time_ms: number;
    updated_height: number;
    updated_time_ms: number;
    steps: AssetStep[];
}
```

## assetIdOf {#assetidof}

```ts
declare function assetIdOf(chainId: string, issuer: Hex, nonce: bigint): Hex;
```

## AssetQuery {#assetquery}

```ts
interface AssetQuery extends PageParams {
    status?: string;
    tier?: string;
    issuer?: string;
    holder?: string;
}
```

## AssetRow {#assetrow}

```ts
interface AssetRow {
    seq: number;
    id: Hex;
    issuer: Hex;
    holder: Hex;
    commitment: Hex;
    retention_days: number;
    tier: Tier;
    required_sigs: string[];
    status: AssetStatus;
    version: number;
    issued_height: number;
    issued_time_ms: number;
    updated_height: number;
    updated_time_ms: number;
}
```

## AssetStatus {#assetstatus}

```ts
type AssetStatus = "active" | "redeemed";
```

## AssetStep {#assetstep}

```ts
interface AssetStep {
    version: number;
    txid: Hex;
    type: "ISSUE" | "TRANSFER" | "REDEEM";
    from: Hex;
    to?: Hex;
    sig_algs: string[];
    size: number;
    fee: Amount;
    height: number;
    time_ms: number;
}
```

## Attachment {#attachment}

```ts
interface Attachment {
    name: string;
    data: Uint8Array;
}
```

## BlockCommit {#blockcommit}

```ts
interface BlockCommit {
    round: number;
    signers: Hex[];
    power: number;
    total_power: number;
}
```

## BlockDetail {#blockdetail}

```ts
interface BlockDetail {
    id: Hex;
    header: Header;
    tx_count: number;
    tx_bytes: number;
    block_bytes: number;
    last_commit_bytes: number;
    txids: Hex[];
    commit?: BlockCommit;
    indexed: boolean;
    interval_ms: number;
    single_txs: number;
    dual_txs: number;
    sig_bytes: Record<string, number>;
    txs: TxRow[];
}
```

## BlockRow {#blockrow}

```ts
interface BlockRow {
    height: number;
    id: Hex;
    time_ms: number;
    proposer: Hex;
    tx_count: number;
    tx_bytes: number;
    block_bytes: number;
    last_commit_bytes: number;
    interval_ms: number;
    round: number;
    signers: number;
    power: number;
    total_power: number;
    single_txs: number;
    dual_txs: number;
    sig_bytes: Record<string, number>;
}
```

## canonicalizeDocument {#canonicalizedocument}

```ts
declare function canonicalizeDocument(document: string | JsonObject, files?: readonly Attachment[]): Uint8Array<ArrayBuffer>;
```

## Chain {#chain}

```ts
declare class Chain {
    readonly node: NodeClient;
    constructor(node: NodeClient, opts?: ConnectOptions);
    info(): Promise<ChainParams>;
    signRegister(account: Account, opts?: SignOptions): Promise<SignedTx>;
    signPay(account: Account, { to, amount }: {
        to: Hex;
        amount: bigint;
    }, opts?: SignOptions): Promise<SignedTx>;
    signIssue(account: Account, { holder, retentionDays, document, files }: {
        holder: Hex;
        retentionDays: number;
        document: string | JsonObject;
        files?: readonly Attachment[];
    }, opts?: SignOptions): Promise<{
        tx: SignedTx;
        assetId: Hex;
        pkg: ReceiptPackage;
    }>;
    signTransfer(account: Account, { assetId, to }: {
        assetId: Hex;
        to: Hex;
    }, opts?: SignOptions): Promise<SignedTx>;
    signRedeem(account: Account, { assetId }: {
        assetId: Hex;
    }, opts?: SignOptions): Promise<SignedTx>;
    send(tx: SignedTx | Hex, opts?: SendOptions): Promise<Receipt>;
    wait(tx: SignedTx, timeoutMs?: number): Promise<Receipt>;
    openPackage(account: Account, pkg: ReceiptPackage): Promise<PackageContent & {
        asset: NodeAsset;
    }>;
    grantPackage(account: Account, pkg: ReceiptPackage, to: Hex): Promise<ReceiptPackage>;
}
```

## ChainParams {#chainparams}

```ts
interface ChainParams {
    chain_id: string;
    genesis_hash: Hex;
    params: Params;
    validators: Validator[];
}
```

## commitmentOf {#commitmentof}

```ts
declare function commitmentOf(assetId: Hex, salt: Uint8Array, canonical: Uint8Array): Hex;
```

## connect {#connect}

```ts
declare function connect(url: string, opts?: ConnectOptions): Chain;
```

## ConnectOptions {#connectoptions}

```ts
interface ConnectOptions extends NodeOptions {
    chainId?: string;
    genesisHash?: Hex;
    maxFee?: bigint;
}
```

## ConsensusState {#consensusstate}

```ts
interface ConsensusState {
    height: number;
    round: number;
    step: ConsensusStep;
    proposer: Hex;
    locked_round: number;
    locked_block: Hex;
    valid_round: number;
    valid_block: Hex;
    prevote_power: number;
    precommit_power: number;
    total_power: number;
    validator: Hex | null;
}
```

## ConsensusStep {#consensusstep}

```ts
type ConsensusStep = "propose" | "prevote" | "precommit" | "commit" | string;
```

## createHttpApi {#createhttpapi}

```ts
declare function createHttpApi(base?: string): Api;
```

## decodeTx {#decodetx}

```ts
declare function decodeTx(raw: Hex | Uint8Array): SignedTx;
```

## decryptKeyfile {#decryptkeyfile}

```ts
declare function decryptKeyfile(file: Keyfile | string, password: string): Promise<Account>;
```

## encryptKeyfile {#encryptkeyfile}

```ts
declare function encryptKeyfile(account: Account, name: string, password: string): Promise<Keyfile>;
```

## EonDeedError {#eondeederror}

```ts
declare class EonDeedError extends Error {
    readonly code: string;
    constructor(code: string, message: string, options?: ErrorOptions);
}
```

## FeeInputs {#feeinputs}

```ts
interface FeeInputs {
    baseFee: bigint;
    registerFee: bigint;
    tip?: bigint;
    maxFee?: bigint;
}
```

## formatAmount {#formatamount}

```ts
declare function formatAmount(units: Amount | bigint | number): string;
```

## grantPackage {#grantpackage}

```ts
declare function grantPackage(pkg: ReceiptPackage, account: Account, to: PublicKeys): Promise<ReceiptPackage>;
```

## Header {#header}

```ts
interface Header {
    version: number;
    chain_id: string;
    height: number;
    time_ms: number;
    prev_hash: Hex;
    tx_root: Hex;
    state_root: Hex;
    validators_hash: Hex;
    next_validators_hash: Hex;
    last_commit_hash: Hex;
    proposer: Hex;
}
```

## Hex {#hex}

```ts
type Hex = string;
```

## IssuePayload {#issuepayload}

```ts
interface IssuePayload {
    asset_id: Hex;
    holder: Hex;
    commitment: Hex;
    retention_days: number;
    tier: Tier;
}
```

## Json {#json}

```ts
type Json = null | boolean | number | bigint | string | Json[] | JsonObject;
```

## JsonObject {#jsonobject}

```ts
interface JsonObject {
    [key: string]: Json;
}
```

## Keyfile {#keyfile}

```ts
interface Keyfile {
    version: number;
    name: string;
    address: Hex;
    public_keys: {
        mldsa44: Hex;
        slhdsa_sha2_128s: Hex;
        mlkem768: Hex;
    };
    kdf: Kdf;
    cipher: string;
    nonce: Hex;
    ciphertext: Hex;
}
```

## MAX_RETENTION_DAYS {#max_retention_days}

```ts
declare const MAX_RETENTION_DAYS = 36500;
```

## NetInfo {#netinfo}

```ts
interface NetInfo {
    node_id: string;
    listen: string[];
    peers: Peer[];
}
```

## NodeAccount {#nodeaccount}

```ts
interface NodeAccount {
    address: Hex;
    height: number;
    nonce: number;
    pending_nonce: number;
    balance: Amount;
    registered: boolean;
}
```

## NodeAsset {#nodeasset}

```ts
interface NodeAsset {
    id: Hex;
    height: number;
    issuer: Hex;
    holder: Hex;
    commitment: Hex;
    retention_days: number;
    policy_version: number;
    tier: Tier;
    required_sigs: string[];
    status: AssetStatus;
    version: number;
}
```

## NodeClient {#nodeclient}

```ts
declare class NodeClient {
    readonly url: string;
    constructor(url: string, opts?: NodeOptions);
    call(method: string, params?: JsonObject): Promise<Json>;
    status(): Promise<NodeStatus>;
    params(): Promise<ChainParams>;
    account(address: Hex): Promise<NodeAccount>;
    accountKeys(address: Hex): Promise<PublicKeys>;
    asset(id: Hex, height?: number): Promise<NodeAsset>;
    assets(holder: Hex, { limit, after }?: {
        limit?: number;
        after?: Hex;
    }): Promise<NodeAsset[]>;
    tx(txid: Hex, raw?: boolean): Promise<NodeTx>;
    submit(raw: Hex): Promise<{
        txid: Hex;
        status?: "pending" | "confirmed";
    }>;
}
```

## NodeError {#nodeerror}

```ts
declare class NodeError extends EonDeedError {
    readonly rpcCode: number;
    readonly dropped?: {
        reason: string;
        kind: string;
        final: boolean;
    };
    constructor(rpcCode: number, message: string, data?: JsonObject);
}
```

## NodeInfo {#nodeinfo}

```ts
interface NodeInfo {
    name: string;
    url: string;
    ok: boolean;
    error?: string;
    latency_ms: number;
    status: NodeStatus | null;
    consensus: ConsensusState | null;
    net: NetInfo | null;
    metrics: NodeMetrics | null;
}
```

## NodeMetrics {#nodemetrics}

```ts
interface NodeMetrics {
    uptime_ms: number;
    cpu_user_ms: number;
    cpu_sys_ms: number;
    cpus: number;
    disk_bytes: number;
    p2p_in_bytes: number;
    p2p_out_bytes: number;
    protocols: {
        protocol: string;
        in_bytes: number;
        out_bytes: number;
    }[] | null;
    sig_verify: {
        alg: string;
        count: number;
        total_us: number;
    }[] | null;
    sigcache_size: number;
    sync_writes: number;
    sync_ms: number;
    sync_max_ms: number;
    db_stalls: number;
    db_stall_ms: number;
}
```

## NodeOptions {#nodeoptions}

```ts
interface NodeOptions {
    timeoutMs?: number;
    fetch?: typeof fetch;
}
```

## NodeStatus {#nodestatus}

```ts
interface NodeStatus {
    chain_id: string;
    genesis_hash: Hex;
    height: number;
    block_id: Hex;
    state_root: Hex;
    time_ms: number;
    mempool_txs: number;
    mempool_bytes: number;
    validators: number;
    peers: number;
}
```

## NodeTx {#nodetx}

```ts
type NodeTx = {
    txid: Hex;
    wid: Hex;
    status: "pending" | "confirmed";
    type: TxType;
    sender: Hex;
    nonce: number;
    fee: Amount;
    size: number;
    sig_algs: string[];
    payload: AccountKeysHex | PayPayload | IssuePayload | TransferPayload | RedeemPayload;
    height?: number;
    index: number;
    block_id?: Hex;
    block_tx_count?: number;
    inclusion_proof?: Hex[];
    raw?: Hex;
};
```

## openPackage {#openpackage}

```ts
declare function openPackage(pkg: ReceiptPackage, account: Account): Promise<PackageContent>;
```

## PackageContent {#packagecontent}

```ts
interface PackageContent {
    document: JsonObject;
    salt: Uint8Array;
    canonical: Uint8Array;
    files: Attachment[];
}
```

## Page {#page}

```ts
interface Page<T> {
    items: T[];
    next_before?: number;
    total?: number;
}
```

## PageParams {#pageparams}

```ts
interface PageParams {
    before?: number;
    limit?: number;
}
```

## Params {#params}

```ts
interface Params {
    base_fee: number;
    register_fee: number;
    block_reward: number;
    max_block_bytes: number;
    max_tx_bytes: number;
    block_interval_ms: number;
    dual_sig_min_days: number;
}
```

## parseAmount {#parseamount}

```ts
declare function parseAmount(text: string): bigint;
```

## Payload {#payload}

```ts
type Payload = {
    type: "REGISTER";
    keys: PublicKeys;
} | {
    type: "PAY";
    to: Hex;
    amount: bigint;
} | {
    type: "ISSUE";
    holder: Hex;
    commitment: Hex;
    retentionDays: number;
} | {
    type: "TRANSFER";
    assetId: Hex;
    to: Hex;
    expectedVersion: bigint;
} | {
    type: "REDEEM";
    assetId: Hex;
    expectedVersion: bigint;
};
```

## PayPayload {#paypayload}

```ts
interface PayPayload {
    to: Hex;
    amount: Amount;
}
```

## Peer {#peer}

```ts
interface Peer {
    id: string;
    addr?: string;
    connected: boolean;
    height: number;
}
```

## ProofResult {#proofresult}

```ts
interface ProofResult {
    proof: StateProof;
    exists: boolean;
    verified: boolean;
}
```

## PublicKeys {#publickeys}

```ts
interface PublicKeys {
    mldsa44: Uint8Array;
    slhdsa: Uint8Array;
    mlkem768: Uint8Array;
}
```

## readDocument {#readdocument}

```ts
declare function readDocument(canonical: Uint8Array): JsonObject;
```

## Receipt {#receipt}

```ts
interface Receipt {
    txid: Hex;
    status: "pending" | "confirmed";
    height?: number;
    assetId?: Hex;
}
```

## ReceiptPackage {#receiptpackage}

```ts
interface ReceiptPackage {
    version: number;
    chain_id: string;
    asset_id: Hex;
    commitment: Hex;
    nonce: Hex;
    ciphertext: Hex;
    recipients: {
        address: Hex;
        kem_ciphertext: Hex;
        wrapped_key: Hex;
    }[];
    files?: string[];
}
```

## RedeemPayload {#redeempayload}

```ts
interface RedeemPayload {
    asset_id: Hex;
    expected_version: number;
}
```

## sealPackage {#sealpackage}

```ts
declare function sealPackage(chainId: string, assetId: Hex, salt: Uint8Array, canonical: Uint8Array, recipients: PublicKeys[], files?: readonly Attachment[]): Promise<ReceiptPackage>;
```

## SearchMatch {#searchmatch}

```ts
interface SearchMatch {
    kind: "block" | "tx" | "asset" | "address";
    ref: string;
}
```

## SearchResult {#searchresult}

```ts
interface SearchResult {
    kind: SearchMatch["kind"] | "";
    ref: string;
    matches: SearchMatch[];
}
```

## SendOptions {#sendoptions}

```ts
interface SendOptions {
    wait?: boolean;
    timeoutMs?: number;
}
```

## SignedTx {#signedtx}

```ts
interface SignedTx extends TxBody {
    txid: Hex;
    wid: Hex;
    algs: SigAlgId[];
    raw: Hex;
    assetId?: Hex;
}
```

## SignOptions {#signoptions}

```ts
interface SignOptions {
    nonce?: bigint | number;
    tip?: bigint;
}
```

## signTx {#signtx}

```ts
declare function signTx(account: Account, tx: {
    chainId: string;
    nonce: bigint;
    payload: Payload;
}, fees: FeeInputs, dual?: boolean): SignedTx;
```

## StateProof {#stateproof}

```ts
interface StateProof {
    address?: Hex;
    asset_id?: Hex;
    height: number;
    state_root: Hex;
    value: Hex;
    proof: unknown;
}
```

## StreamHandlers {#streamhandlers}

```ts
interface StreamHandlers {
    onBlock?: (b: BlockRow) => void;
    onReset?: () => void;
    onStatus?: (connected: boolean) => void;
}
```

## Summary {#summary}

```ts
interface Summary {
    chain_id: string;
    genesis_hash: Hex;
    epoch: number;
    height: number;
    indexed: number;
    sync_error?: string;
    block_id: Hex;
    state_root: Hex;
    time_ms: number;
    mempool_txs: number;
    mempool_bytes: number;
    validators: number;
    peers: number;
    avg_interval_ms: number;
    tps: number;
    params: Params;
    totals: Totals;
}
```

## Tier {#tier}

```ts
type Tier = "single" | "dual";
```

## Totals {#totals}

```ts
interface Totals {
    txs: number;
    tx_bytes: number;
    by_type: Partial<Record<TxType, number>>;
    bytes_by_type: Partial<Record<TxType, number>>;
    single_txs: number;
    dual_txs: number;
    single_bytes: number;
    dual_bytes: number;
    sig_bytes: Record<string, number>;
    fees: Amount;
    assets: number;
    assets_active: number;
    assets_redeemed: number;
    assets_single: number;
    assets_dual: number;
    addresses: number;
}
```

## TransferPayload {#transferpayload}

```ts
interface TransferPayload {
    asset_id: Hex;
    to: Hex;
    expected_version: number;
}
```

## TxBody {#txbody}

```ts
interface TxBody {
    chainId: string;
    sender: Hex;
    nonce: bigint;
    fee: bigint;
    payload: Payload;
}
```

## TxDetail {#txdetail}

```ts
type TxDetail = TxDetailBase & ({
    type: "REGISTER";
    payload: AccountKeysHex;
} | {
    type: "PAY";
    payload: PayPayload;
} | {
    type: "ISSUE";
    payload: IssuePayload;
} | {
    type: "TRANSFER";
    payload: TransferPayload;
} | {
    type: "REDEEM";
    payload: RedeemPayload;
});
```

## TxError {#txerror}

```ts
declare class TxError extends EonDeedError {
    readonly tx: SignedTx;
    readonly canReplace: boolean;
    constructor(code: "rejected" | "dropped" | "unconfirmed" | "unknown", message: string, tx: SignedTx, canReplace: boolean, cause?: unknown);
}
```

## TxQuery {#txquery}

```ts
interface TxQuery extends PageParams {
    type?: string;
    addr?: string;
}
```

## TxRow {#txrow}

```ts
interface TxRow {
    seq: number;
    txid: Hex;
    type: TxType;
    sender: Hex;
    nonce: number;
    fee: Amount;
    size: number;
    sig_algs: string[];
    height: number;
    index: number;
    time_ms: number;
    to?: Hex;
    amount?: Amount;
    asset_id?: Hex;
}
```

## TxType {#txtype}

```ts
type TxType = "REGISTER" | "PAY" | "ISSUE" | "TRANSFER" | "REDEEM";
```

## UNITS_PER_RWC {#units_per_rwc}

```ts
declare const UNITS_PER_RWC = 1000000n;
```

## Validator {#validator}

```ts
interface Validator {
    operator: Hex;
    consensus_pubkey: Hex;
    power: number;
}
```

## ValidatorList {#validatorlist}

```ts
interface ValidatorList {
    items: ValidatorRow[];
    total_power: number;
    blocks: number;
}
```

## ValidatorRow {#validatorrow}

```ts
interface ValidatorRow {
    operator: Hex;
    consensus_key_bytes: number;
    power: number;
    proposed: number;
    signed: number;
}
```

## Referenced declarations {#dependencies}

These names describe the shapes used above. They cannot be imported from the package entry point. Use indexed access such as `Keyfile["kdf"]`.

### Kdf {#kdf}

```ts
interface Kdf {
    name: string;
    time: number;
    memory_kib: number;
    threads: number;
    salt: Hex;
}
```

### SIG_ML_DSA_44 {#sig_ml_dsa_44}

```ts
declare const SIG_ML_DSA_44 = 1;
```

### SIG_SLH_DSA_128S {#sig_slh_dsa_128s}

```ts
declare const SIG_SLH_DSA_128S = 2;
```

### SigAlgId {#sigalgid}

```ts
type SigAlgId = typeof SIG_ML_DSA_44 | typeof SIG_SLH_DSA_128S;
```

### TxDetailBase {#txdetailbase}

```ts
interface TxDetailBase {
    txid: Hex;
    wid: Hex;
    status: "pending" | "confirmed";
    sender: Hex;
    nonce: number;
    fee: Amount;
    size: number;
    sig_algs: string[];
    height?: number;
    index: number;
    block_id?: Hex;
    block_tx_count?: number;
    inclusion_proof?: Hex[];
    raw?: Hex;
    time_ms: number;
}
```
