import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
export default {docs:[
  'networks','quickstart','wallet-cli',
  {type:'category',label:'应用开发',collapsed:false,items:['sdk','receipts']},
  {type:'category',label:'接口参考',collapsed:false,items:['http','rpc','reference']},
  {type:'category',label:'机构与审计',collapsed:false,items:['institutions','audit']},
  {type:'category',label:'节点与运维',collapsed:false,items:['nodes','operations','recovery']},
  'ecosystem','faq'
]} satisfies SidebarsConfig;
