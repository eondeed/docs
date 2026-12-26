import {Application} from 'typedoc';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import ts from 'typescript';
const sdk='node_modules/@eondeed/sdk';
const version=JSON.parse(readFileSync(sdk+'/package.json','utf8')).version;
const app=await Application.bootstrap({
  entryPoints:[sdk+'/dist/index.d.ts'],tsconfig:'./scripts/tsconfig.sdk.json',
  excludeExternals:false,excludePrivate:true,excludeProtected:true,skipErrorChecking:false,
  disableSources:true,readme:'none',logLevel:'Warn'
});
const project=await app.convert();
if(!project?.children?.some(c=>c.name==='Chain')) throw Error('Missing public SDK exports');
const exports=project.children.map(x=>x.tryGetTargetReflectionDeep?.()??x);
const ticks=String.fromCharCode(96).repeat(3);
// TypeDoc identifies the package exports. Use the declaration AST to preserve
// generics, discriminated unions, inheritance, and local type dependencies.
const declarations = new Map();
for (const file of readdirSync(sdk+'/dist').filter(f=>f.endsWith('.d.ts')).sort()) {
  const source=ts.createSourceFile(file,readFileSync(sdk+'/dist/'+file,'utf8'),ts.ScriptTarget.Latest,true);
  for (const node of source.statements) {
    if (!ts.isDeclarationStatement(node) && !ts.isVariableStatement(node)) continue;
    const name = ts.isVariableStatement(node) ? node.declarationList.declarations[0].name.getText() : node.name?.getText();
    if (!name) continue;
    if (declarations.has(name)) throw Error('Ambiguous declaration: '+name);
    declarations.set(name,{node,source});
  }
}
const printer=ts.createPrinter({removeComments:true,newLine:ts.NewLineKind.LineFeed});
const publicNames=new Set(exports.map(x=>x.name));
const order=names=>[...names].sort((a,b)=>a.localeCompare(b,'en'));
const rendered=new Map();
function collect(name) {
  if (rendered.has(name)) return;
  if (!declarations.has(name)) throw Error('Missing declaration: '+name);
  const {node,source}=declarations.get(name);
  // Keep private constructors to avoid implying that callers can use new.
  const declaration=ts.isClassDeclaration(node)
    ? ts.factory.updateClassDeclaration(node,node.modifiers,node.name,node.typeParameters,node.heritageClauses,
        node.members.filter(m=>!m.name || !ts.isPrivateIdentifier(m.name)))
    : node;
  rendered.set(name,printer.printNode(ts.EmitHint.Unspecified,declaration,source).replace(/^export /,''));
  function visit(n) {
    if (ts.isTypeReferenceNode(n) || ts.isTypeQueryNode(n) || ts.isExpressionWithTypeArguments(n)) {
      const ref=(n.typeName??n.exprName??n.expression).getText(source);
      if (declarations.has(ref)) collect(ref);
    }
    ts.forEachChild(n,visit);
  }
  visit(declaration);
}
for (const name of publicNames) collect(name);
const helpers=order([...rendered.keys()].filter(n=>!publicNames.has(n)));
for (const en of [false,true]) {
  const folder=en?'i18n/en/docusaurus-plugin-content-docs/current/':'docs/';
  const heading=en?'TypeScript exports':'TypeScript 类型';
  const lines=['---','title: '+heading,'slug: /reference','---','',
    (en?'Generated from ':'从发布包 ' )+'`@eondeed/sdk@'+version+'`'+
      (en?' using TypeDoc and TypeScript. Each heading in the first group names a package export.':' 的声明文件生成。TypeDoc 确定公开导出，TypeScript 保留原始字段和泛型。第一组标题对应包入口可导入的名称。'),'',
    en?'See [SDK](./sdk.md), [HTTP](./http.md) and [JSON-RPC](./rpc.md) for examples.':'用法见 [SDK 教程](./sdk.md)、[HTTP 接口](./http.md)和 [JSON-RPC](./rpc.md)。','',
    en?'A question mark marks an optional field. A server may return extra fields. In 0.1.1, do not rely on `NodeAccount.block_id` or `AccountDetail.indexed` in these types. `NodeClient.params()` can fetch a missing genesis hash from `chain_status`. Check [network identity](./networks.md) independently.':
    '问号表示字段可省略。服务端可能返回更多字段。0.1.1 的类型没有声明 `NodeAccount.block_id` 和 `AccountDetail.indexed`。`NodeClient.params()` 可从 `chain_status` 补取缺失的创世哈希，仍须独立核对[网络身份](./networks.md)。',''];
  const emit=(name,level)=>lines.push(level+' '+name+' {#'+name.toLowerCase()+'}','',ticks+'ts',rendered.get(name),ticks,'');
  for(const name of order(publicNames)) emit(name,'##');
  if (helpers.length) {
    lines.push((en?'## Referenced declarations':'## 引用的内部声明')+' {#dependencies}','',
      en?'These names describe the shapes used above. They cannot be imported from the package entry point. Use indexed access such as `Keyfile["kdf"]`.':
      '以下名称解释上文用到的类型，包入口未导出它们。需要引用字段类型时可写 `Keyfile["kdf"]`。','');
    for(const name of helpers) emit(name,'###');
  }
  writeFileSync(folder+'reference.md',lines.join('\n'));
}
console.log('TypeDoc processed '+publicNames.size+' exports and '+helpers.length+' referenced declarations, SDK '+version);
