import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
export default {docs:[
  'quickstart',
  {type:'category',label:'应用开发',collapsed:false,items:['sdk','receipts']},
  {type:'category',label:'接口参考',collapsed:false,items:['http','rpc','reference']},
  'nodes','ecosystem','faq'
]} satisfies SidebarsConfig;
