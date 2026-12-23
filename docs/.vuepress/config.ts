import { defineUserConfig } from 'vuepress'
import type { DefaultThemeOptions } from 'vuepress'
import path from 'path';
import fs from 'fs';

// Static HTML is rendered before Vue mounts. Apply the embedded document theme in
// the head so the standalone navigation never has a chance to paint in the app.
const embeddedThemeScript = `
(() => {
  const query = new URLSearchParams(window.location.search);
  if (query.get('inset') !== 'true') return;
  const root = document.documentElement;
  const dark = query.get('theme') === 'dark' ||
    (query.get('theme') !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const color = (key, fallback) => {
    const value = query.get(key);
    return value && CSS.supports('color', value) ? value : fallback;
  };
  root.setAttribute('data-pa-embedded', 'true');
  if (!query.has('showPageNav') || query.get('showPageNav') === 'none') {
    root.setAttribute('data-pa-hide-nav', 'true');
  }
  root.style.setProperty('--pa-doc-bg', color('bgColor', dark ? '#100D0B' : '#F4EFE8'));
  root.style.setProperty('--pa-doc-text', color('color', dark ? '#F3EDE6' : '#1C1612'));
  root.style.setProperty('--pa-doc-accent', color('accentColor', dark ? '#E9A06E' : '#A8532A'));
  root.style.setProperty('--pa-doc-surface', dark ? '#191512' : '#FBF8F3');
  root.style.setProperty('--pa-doc-border', dark ? '#241F1A' : '#E9E2D8');
})();
`;

const embeddedThemeStyle = `
html[data-pa-embedded] {
  --c-bg: var(--pa-doc-bg) !important;
  --c-bg-light: var(--pa-doc-surface) !important;
  --c-bg-lighter: var(--pa-doc-border) !important;
  --c-border: var(--pa-doc-border) !important;
  --c-border-dark: var(--pa-doc-border) !important;
  --c-text: var(--pa-doc-text) !important;
  --c-text-light: var(--pa-doc-text) !important;
  --c-text-lighter: var(--pa-doc-text) !important;
  --c-brand: var(--pa-doc-accent) !important;
  --c-brand-light: var(--pa-doc-accent) !important;
  --t-color: 0s !important;
  background: var(--pa-doc-bg) !important;
  color: var(--pa-doc-text) !important;
}
html[data-pa-embedded] body,
html[data-pa-embedded] #app,
html[data-pa-embedded] .theme-container,
html[data-pa-embedded] .page {
  background: var(--pa-doc-bg) !important;
  color: var(--pa-doc-text) !important;
}
html[data-pa-embedded][data-pa-hide-nav] .navbar,
html[data-pa-embedded][data-pa-hide-nav] .sidebar,
html[data-pa-embedded][data-pa-hide-nav] .sidebar-mask,
html[data-pa-embedded][data-pa-hide-nav] .page-nav,
html[data-pa-embedded][data-pa-hide-nav] .page-meta {
  display: none !important;
}
html[data-pa-embedded][data-pa-hide-nav] .page {
  padding-top: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
html[data-pa-embedded][data-pa-hide-nav] {
  --navbar-height: 0px !important;
}
html[data-pa-embedded][data-pa-hide-nav] .theme-default-content {
  padding: 1.25rem 1.25rem 2rem !important;
}
`;

// 自动获取侧边栏
function readFileList(dir, filesList = [], isChild = false) {
  const pathDir = `./docs/${dir}`
  let files = fs.readdirSync(pathDir);
  files.forEach((item, index) => {
    const fullPath = path.join(pathDir, item);
    const stat = fs.statSync(fullPath);
    // 是否还有子目录
    const noList = ['docs/.vuepress', 'docs/.DS_Store', 'docs/zh']
    if (stat.isDirectory() && !noList.includes(fullPath)) {
      const link = fullPath.replace(`docs`, '')
      filesList.push({
        text: path.basename(fullPath),
        link,
        children: []
      })
      readFileList(path.join(dir, item), filesList, true)
    } else {
      const name = path.extname(fullPath)
      const noHome = path.basename(fullPath) != 'README.md'
      if (name == '.md' && noHome) {
        const link = fullPath.replace(`docs`, '')
        const sidebar = {
          text: path.basename(fullPath, path.extname(fullPath)),
          link,
        }
        if (isChild) {

          const len = filesList.length - 1;
          if (filesList[len].children) {
            if (index == 0) {
              filesList[len].link = link
            }
            filesList[len].children.push(link)
          }
        } else {
          filesList.push(link)
        }
      }

    }
  })

  return filesList;
}

export default defineUserConfig<DefaultThemeOptions>({
  // 站点配置
  lang: 'en-US',
  title: 'Joyark docs',
  description: 'docs work',
  head: [
    ['script', {}, embeddedThemeScript],
    ['style', {}, embeddedThemeStyle],
    ['link', { rel: 'icon', href: '/images/logo.png' }],
    ['base', { target: '_parent' }]
  ],
  // VuePress beta.32 can bundle these identity helpers after their first use in
  // a circular SSR chunk. Hoisted declarations retain the original behavior.
  bundlerConfig: {
    viteOptions: {
      plugins: [{
        name: 'vuepress-client-hook-hoisting',
        enforce: 'pre',
        transform(source, id) {
          const match = id.replace(/\\/g, '/').match(/\/@vuepress\/client\/lib\/utils\/(defineClientAppSetup|defineClientAppEnhance)\.js$/);
          if (!match) return null;
          const name = match[1];
          const argument = name === 'defineClientAppSetup' ? 'clientAppSetup' : 'clientAppEnhance';
          const original = `export const ${name} = (${argument}) => ${argument};`;
          if (!source.includes(original)) return null;
          return source.replace(original, `export function ${name}(${argument}) { return ${argument}; }`);
        },
      }],
    },
  },
  // 多语言
  locales: {
    // 键名是该语言所属的子路径
    // 作为特例，默认语言可以使用 '/' 作为其路径。
    '/': {
      lang: 'en-US',
      title: 'Joyark docs',
    },
    '/zh/': {
      lang: 'zh-CN',
      title: 'Joyark docs',
    },
  },
  theme: path.resolve(__dirname, './theme/index.ts'),
  // 主题配置
  themeConfig: {
    displayAllHeaders: true,
    logo: '/images/logo.png',
    locales: {
      '/': {
        selectLanguageName: 'English',
        contributors: false,
        sidebar: readFileList('')
      },
      '/zh/': {
        selectLanguageName: '简体中文',
        selectLanguageText: '选择语言',
        lastUpdatedText: '上次更新',
        contributors: false,
        sidebar: readFileList('zh/')
      },
    },
  },
  markdown: {
    html: true
  }
})

