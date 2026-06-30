# shadcn-ui 接入设计稿

- 日期：2026-06-30
- 状态：待用户审阅
- 范围：单 spec 覆盖单次接入

## §1 目标 & 范围

**目标**：把当前"纯静态 HTML + Tailwind CLI"的登录页工程升级为"**Vite + React + TypeScript + Tailwind CSS + shadcn-ui + next-themes**"工程，并把登录页 1:1 还原为 React 实现，浅色/深色主题、可访问性、视觉外观保持不变。

**范围内**：
- 脚手架生成（Vite + shadcn-ui init + add 必要组件）
- 主题接入（CSS 变量 + `next-themes`）
- 登录页用 shadcn 组件重写
- 旧 Tailwind CLI 相关文件清理
- `img/login.avif` 迁移到 `public/`
- `package.json` scripts 替换为 Vite

**范围外（明确不做）**：
- 路由、状态管理、表单校验库（zod / react-hook-form）
- 国际化方案（i18next 之类）
- 后端 API 接入
- 单元/E2E 测试
- CI / 部署
- 新增额外页面

## §2 工具链、目录结构、脚本

### 2.1 工具链版本
- Vite 5 + React 18 + TypeScript 5
- Tailwind CSS 3.4（保留现有版本，避免锁大版本）
- shadcn-ui（CLI 拉取最新版，components.json 写死 schema）
- `next-themes@^0.3`（shadcn 官方 Vite 模板也是用这个，跟 `next` 没关系）
- 工具库：`class-variance-authority`、`clsx`、`tailwind-merge`、`tailwindcss-animate`、`lucide-react`

### 2.2 目录结构

```
.
├─ public/
│  └─ login.avif          ← 从 img/ 迁过来
├─ src/
│  ├─ components/
│  │  ├─ ui/              ← shadcn add 出来的组件
│  │  │  ├─ button.tsx
│  │  │  ├─ input.tsx
│  │  │  ├─ label.tsx
│  │  │  ├─ checkbox.tsx
│  │  │  └─ separator.tsx
│  │  ├─ logo.tsx            ← 原内联 Logo SVG 抽出来
│  │  ├─ theme-provider.tsx  ← next-themes 包装
│  │  └─ theme-toggle.tsx    ← 太阳/月亮切换按钮
│  ├─ lib/
│  │  └─ utils.ts         ← shadcn 的 cn() 工具
│  ├─ App.tsx             ← 登录页主体
│  ├─ main.tsx            ← React 入口
│  └─ index.css           ← Tailwind 三层 + shadcn CSS 变量
├─ components.json        ← shadcn 配置
├─ index.html             ← Vite 入口 HTML（与现在的不同）
├─ vite.config.ts
├─ tsconfig.json
├─ tsconfig.node.json
├─ tailwind.config.ts
├─ postcss.config.js
└─ package.json
```

### 2.3 `package.json` scripts

```json
{
  "dev":   "vite",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "lint":  "eslint ."
}
```

`tsc -b` 让 TS 类型错误在 build 阶段显式失败。lint 由 Vite 模板默认带。

### 2.4 会被删掉的文件
- `index.html`（旧版）
- `src/input.css`
- `tailwind.config.js`
- `postcss.config.js`
- `dist/` 整个目录
- `img/` 整个目录（搬完后只剩 `public/login.avif`）

## §3 主题系统

### 3.1 颜色模型
shadcn-ui 的颜色用 CSS 变量驱动，Tailwind 工具类引用这些变量。`src/index.css` 里有两组定义：

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 238 84% 67%;
  --primary-foreground: 0 0% 100%;
  --card: 0 0% 100%;
  --card-foreground: 222.2 84% 4.9%;
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  --ring: 238 84% 67%;
  /* ... */
}

.dark {
  --background: 222.2 47% 6%;
  --foreground: 0 0% 100%;
  --primary: 238 84% 67%;
  --primary-foreground: 0 0% 100%;
  --card: 222.2 47% 9%;
  --card-foreground: 0 0% 100%;
  --border: 222.2 32% 17%;
  --input: 222.2 32% 17%;
  --ring: 238 84% 67%;
  /* ... */
}
```

`tailwind.config.ts` 的 `colors` 段把 `--background` 等映射到 `bg-background`、`text-foreground` 这类语义工具上。

**取舍说明**：原来用的 `#0B0F1A` 这种精确十六进制色在迁移后会变成 shadcn 调过的 `--background`，**观感会非常接近但不会 100% 像素一致**。如果要求 1:1 像素还原，得放弃 shadcn 的 CSS 变量、自己在 `index.css` 里手写一份 `:root / .dark` 覆盖。本次默认走"非常接近"路线。

### 3.2 状态管理
用 `next-themes`：

```tsx
// src/components/theme-provider.tsx
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

`main.tsx` 包裹根：

```tsx
<ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
  <App />
</ThemeProvider>
```

### 3.3 切换按钮
`src/components/theme-toggle.tsx` 用 `useTheme()` 钩子，图标用 `lucide-react` 的 `Sun`/`Moon`（替换原来手写的内联 SVG）。外观沿用现有的 14×7 圆角胶囊 + 28×28 圆形滑块，颜色靠 `bg-background` / `bg-primary` 着色。

### 3.4 主题持久化
`next-themes` 默认就写 `localStorage`，键名 `theme`，值 `light | dark | system`，与现有键名一致。旧版本存的是 `'light' | 'dark'`，新版多了 `'system'`。迁移后第一次访问会读到旧值，如果用户没切过系统主题就不影响。

## §4 登录页组件映射

| 现有 HTML 元素 | shadcn/ui 组件 | 备注 |
|---|---|---|
| 顶部 Logo（手写内联 SVG） | `src/components/logo.tsx` | 从原 HTML 抽到独立组件文件，原样保留，不替换成 lucide |
| 主题切换按钮（手写胶囊） | 自写 `theme-toggle.tsx` | 用 lucide `Sun`/`Moon` 替换手写 SVG，颜色 token 用 §3 变量 |
| `<h1>登录您的账户</h1>` | 直接 `<h1>` + Tailwind `text-3xl font-bold tracking-tight` | 标题无 shadcn 组件 |
| "不是会员？开始14天免费试用" | `<p>` + `<a>` | 链接色用 `text-primary` |
| 邮箱 `<input type="email">` | `<Input type="email" />` | shadcn `Input` |
| 邮箱 `<label>` | `<Label htmlFor="email">` | shadcn `Label` |
| 密码 `<input type="password">` | `<Input type="password" />` | 同上 |
| 密码 `<label>` | `<Label htmlFor="password">` | 同上 |
| "记住我" + 自定义勾选框 | 自写 `<Checkbox>`（shadcn `Checkbox`）+ `<Label>` | 用 shadcn `Checkbox` 拿到正确 focus ring |
| "忘记密码了吗?" | `<a>` | 链接色用 `text-primary` |
| 登录按钮 `<button>` | `<Button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 ...">` | 保留原渐变色覆盖；shadcn 默认无渐变变体，className 覆盖 |
| 分隔线 "或者继续" | `<Separator />`（横向）+ 中间文字 `<span>` | shadcn `Separator` 是 `<div role="separator">`，外面套 flex 容器 |
| 谷歌登录按钮 | `<Button variant="outline">` + 原 SVG | 用 shadcn `Button` 的 `variant="outline"` |
| GitHub 登录按钮 | 同上 | 同上 |
| 右侧装饰图 `<div style="background-image">` | `<div>` 引用 `public/login.avif` | 不变 |
| `fade-in-up` 动画 | Tailwind `animate-in fade-in slide-in-from-bottom-4 duration-700` | shadcn 默认带 `tailwindcss-animate`，可以直接用 |

### 4.1 不引入的东西
- **不引入** `react-hook-form` / `zod`：表单只是 `event.preventDefault()` 占位
- **不引入** router
- **不引入** sonner / toast
- **不引入** 国际化方案

## §5 验收方式

### 5.1 验收清单
1. `npm run dev` 启动后访问 `http://localhost:5173`，登录页正常渲染
2. light / dark 切换按钮能用，且刷新后保持上次选择
3. 视觉外观与改造前一致（具体观感差异在 §3.1 已说明）
4. 控制台无 React 警告、无 TS 编译错误
5. `npm run build` 产物能 `npm run preview` 起来
6. `npm run lint` 通过

### 5.2 验收方式
- 跑一遍：build + preview + 浏览器/Playwright 截图比对（light & dark）
- 本次不引入测试框架（§1 范围外），验收靠"编译通过 + 视觉对得上 + 主题切换可用"

## §6 风险 & 取舍记录

| 风险 | 应对 |
|---|---|
| shadcn init 交互式提问会卡住自动化 | 实施时遇到提问逐个问用户 |
| 颜色不完全像素级还原 | 默认"非常接近"；要 1:1 像素，事后调 CSS 变量 |
| 旧 `theme` localStorage 值（`'light' \| 'dark'`）与 next-themes 不完全一致 | 第一次访问后写入新值，影响面仅 1 次 |
| 登录按钮要渐变色，shadcn Button 默认无渐变变体 | className 覆盖，不抽成新 variant，改动最小 |
| 跑 `npm create vite@latest .` 在非空目录可能报"目录非空" | 实施时具体确认（先备份现有文件、必要时清空目录再 init） |
| 现有 `dist/output.css` 和新构建产物会同时存在 | 在 build 脚本里先 `rimraf dist` 再 build |

## §7 实施顺序（概要，细节由 writing-plans 阶段产出）

1. 备份并清空 `src/`、`dist/`、`img/`、旧的 `tailwind.config.js` / `postcss.config.js` / 旧 `index.html`
2. `npm create vite@latest . -- --template react-ts`（遇到交互式问题逐个问）
3. 装 Tailwind：`tailwindcss postcss autoprefixer` + `tailwindcss-animate`
4. `npx shadcn@latest init`（遇到交互式问题逐个问）
5. `npx shadcn@latest add button input label checkbox separator`
6. 装 `next-themes`
7. 写 `theme-provider.tsx` / `theme-toggle.tsx`
8. 搬 `img/login.avif` → `public/login.avif`
9. 写 `App.tsx`（登录页主体）
10. 更新 `package.json` scripts
11. 跑 `npm run build` + `npm run preview` 验证
12. 必要时截图对比 light/dark
