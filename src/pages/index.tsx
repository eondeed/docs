import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './home.module.css';

const paths=[
  ['sdk','用 SDK 接入','Build with the SDK','登记账户、发送付款，再核对交易回执。','Register accounts, send payments and verify confirmation.'],
  ['wallet-cli','钱包与命令行','Wallet & CLI','生成测试账户，备份资料包，核对发送记录。','Create accounts, back up files and track submissions.'],
  ['institutions','机构接入','Institutions','按库存、付款和出库台账核对每笔业务。','Reconcile inventory, payments and deliveries.'],
  ['audit','审计与核验','Audit a receipt','复核历史持有人和签名，离线核对资料。','Verify signatures, past holders and documents offline.'],
  ['nodes','运行节点','Run a node','搭建测试链，用跟随节点核对同一高度的区块。','Start a local chain and check block IDs with a follower.'],
  ['http','查阅 API','Explore the API','了解查询接口、JSON-RPC 方法和 TypeScript 类型。','Look up HTTP queries, JSON-RPC methods and TypeScript types.'],
  ['recovery','升级与恢复','Recover a node','处理交易结果未知、节点恢复与账本重放。','Resolve unknown outcomes, restore a node and replay the ledger.'],
  ['ecosystem','查找项目','Find a project','获取钱包、区块浏览器和开源代码。','Find the wallet, block explorer and source repositories.']
];
export default function Home(){
 const {i18n}=useDocusaurusContext();
 const en=i18n.currentLocale==='en';
 const tr=(zh:string,english:string)=>en?english:zh;
 const title=tr('恒契链开发者文档','Developer documentation');
 const lead=tr('从查询一个区块开始，跟随一张仓单完成签发、转让和核销。','Read your first block, then follow a warehouse receipt from issuance to transfer and redemption.');
 return <Layout title={title} description={lead}>
   <main className={styles.page}>
     <section className={styles.intro}>
       <div>
         <p className={styles.caption}>EonDeed　/　{tr('测试网','Testnet')}</p>
         <h1>{en?<>Developer<br/>documentation</>:<>恒契链<br/>开发者文档</>}</h1>
         <p className={styles.lead}>{lead}</p>
         <div className={styles.actions}>
           <Link className={styles.start} to="/quickstart/">{tr('快速开始','Quick start')} <span aria-hidden>→</span></Link>
           <Link to="/receipts/">{tr('查看仓单示例','Receipt walkthrough')}</Link>
         </div>
       </div>
       <aside className={styles.specimen} aria-label={tr('仓单示例','Sample warehouse receipt')}>
         <div className={styles.paper}>
           <div className={styles.row}><b>{tr('电子仓单','Warehouse receipt')}</b><code>WR-001</code></div>
           <div className={styles.details}>
            <span>{tr('品名','Commodity')}</span><b>{tr('铜','Copper')}</b>
            <span>{tr('重量','Weight')}</span><b>25,000 kg</b>
            <span>{tr('存证期限','Retention')}</span><b>{tr('3,650 天','3,650 days')}</b>
           </div>
           <img src={useBaseUrl('/img/seal.svg')} alt=""/>
           <div className={styles.tear}><span>{tr('教学样例','Sample only')}</span><span>ISSUE → TRANSFER → REDEEM</span></div>
         </div>
       </aside>
     </section>
     <div className={styles.scope}>
       <span>{tr('教程适用于测试网交易格式 1。通用资产和主网机制仍在设计中。','These guides use testnet transaction format 1. General asset rules and mainnet mechanisms are still proposals.')}</span>
       <Link to="/networks/">{tr('核对网络与版本','Check the network and version')} →</Link>
     </div>
     <nav className={styles.links} aria-label={tr('文档目录','Guides')}>
       {paths.map(([slug,zh,label,desc,summary])=><Link key={slug} to={'/'+slug+'/'}>
          <b>{tr(zh,label)} <span aria-hidden>↗</span></b>
          <span>{tr(desc,summary)}</span>
       </Link>)}
     </nav>
     <nav className={styles.references} aria-label={tr('常用参考','References')}>
       <Link to="/rpc/">JSON-RPC</Link>
       <Link to="/reference/">{tr('TypeScript 类型','TypeScript types')}</Link>
       <Link to="/operations/">{tr('验证者与查询服务运维','Validator and API operations')}</Link>
     </nav>
     <div className={styles.help}><span>{tr('测试币没有实际价值，练习请使用虚构资料。','Test coins have no monetary value. Use fictional data for exercises.')}</span>
       <Link to="/faq/">{tr('常见问题','Troubleshooting')} →</Link>
     </div>
   </main>
 </Layout>
}
