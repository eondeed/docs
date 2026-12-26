import type {Config} from '@docusaurus/types';
import type {Options, ThemeConfig} from '@docusaurus/preset-classic';
import {themes} from 'prism-react-renderer';

const pages = process.env.DOCS_PREVIEW === 'github';
const baseUrl = pages ? '/docs/' : '/';
const config: Config = {
  title: 'EonDeed', tagline: '恒契链 · Developer documentation',
  url: pages ? 'https://eondeed.github.io' : 'https://docs.eondeed.com',
  baseUrl, favicon:'img/favicon.svg', trailingSlash:true,
  organizationName:'eondeed', projectName:'docs',
  onBrokenLinks:'throw', onBrokenAnchors:'throw',
  markdown: {hooks:{onBrokenMarkdownLinks:'throw'}},
  i18n:{defaultLocale:'zh-CN', locales:['zh-CN','en'], localeConfigs:{
    'zh-CN':{label:'中文',htmlLang:'zh-CN',baseUrl:baseUrl+'zh/'},
    en:{label:'English',htmlLang:'en',baseUrl:baseUrl+'en/'}
  }},
  presets:[['classic', {
    docs:{routeBasePath:'/',sidebarPath:'./sidebars.ts',showLastUpdateTime:false},
    blog:false,theme:{customCss:'./src/css/custom.css'},
    sitemap:{lastmod:null}
  } satisfies Options]],
  themes:[['@easyops-cn/docusaurus-search-local',{
    hashed:true, language:['en','zh'],docsRouteBasePath:'/',indexBlog:false,
    explicitSearchResultPath:true,searchResultLimits:9
  }]],
  themeConfig:{
    colorMode:{defaultMode:'light',respectPrefersColorScheme:true},
    docs:{sidebar:{autoCollapseCategories:false,hideable:true}},
    navbar:{
      logo:{alt:'EonDeed',src:'img/logo.svg',srcDark:'img/logo-dark.svg'},
      items:[
        {to:'/quickstart/',label:'快速开始',position:'left'},
        {to:'/sdk/',activeBaseRegex:'/(sdk|receipts)/?$',label:'SDK',position:'left'},
        {to:'/http/',activeBaseRegex:'/(http|rpc|reference)/?$',label:'API',position:'left'},
        {to:'/institutions/',activeBaseRegex:'/(institutions|audit)/?$',label:'机构与审计',position:'left'},
        {to:'/nodes/',activeBaseRegex:'/(nodes|operations|recovery)/?$',label:'节点部署',position:'left'},
        {href:'https://www.eondeed.com',label:'官网',position:'right'},
        {href:'https://github.com/eondeed/docs',label:'GitHub',position:'right'},
        {type:'localeDropdown',position:'right'},
        {type:'search',position:'right'}
      ]},
    footer:{copyright:'复旦大学 · 分布式系统（SOFT620028） · 陶莉 · 25263050046'},
    prism:{theme:themes.github,darkTheme:themes.nightOwl,additionalLanguages:['bash','json','go','typescript']}
  } satisfies ThemeConfig
};
export default config;
