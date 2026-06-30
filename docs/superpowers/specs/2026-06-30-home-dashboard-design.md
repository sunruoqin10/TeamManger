# Home / Dashboard 设计稿

- 日期：2026-06-30
- 状态：待用户审阅
- 范围：单 spec 覆盖单次接入

## §1 目标 & 范围

**目标**：在现有 shadcn 工程上加登录鉴权（admin / 1 硬编码）+ 一个新的 home/dashboard 页面（1:1 复刻两张截图）。

**范围内**：
- 装 `react-router-dom` 路由库
- 加 `AuthProvider`（Context + sessionStorage 持久化）
- 把现有 `App.tsx` 登录表单拆到 `src/pages/LoginPage.tsx`
- 新建 `src/pages/HomePage.tsx`（按截图复刻）
- 新建 sidebar 相关组件（logo / 导航 / teams / 用户信息）
- 新建 `src/components/WaveLogo.tsx`（手写 SVG）
- 路由保护（未登录访问 /home → 重定向到 /login；已登录访问 /login → 重定向到 /home）
- 错误处理：错的用户名/密码 → 表单内显示错误提示

**范围外（不做）**：
- Sidebar 上 Dashboard / Team / Projects / Calendar / Documents / Reports 6 个导航的点击逻辑（截图里没有 active/click 视觉提示，且 6 项全是 inactive；保持纯展示）
- "Your teams" 3 个团队项的点击逻辑
- 登出按钮（截图里没有；如果需要后续单独加）
- 真实后端 / 真实鉴权 API
- 单元/E2E 测试
- 路由 query 参数 / 多级嵌套路由

## §2 文件结构

最终在 src/ 下多出的文件：

```
src/
├─ App.tsx                       ← 改成纯路由容器（不再含登录表单）
├─ main.tsx                      ← 套 AuthProvider > ThemeProvider > Router
├─ components/
│  ├─ auth-provider.tsx          ← 新：AuthContext（user / login / logout）
│  ├─ require-auth.tsx           ← 新：受保护路由包装，未登录跳 /login
│  ├─ theme-provider.tsx         ← 已有
│  ├─ theme-toggle.tsx           ← 已有
│  ├─ logo.tsx                   ← 已有（顶栏小 logo）
│  ├─ wave-logo.tsx              ← 新：sidebar 顶部蓝渐变波浪 logo
│  ├─ sidebar.tsx                ← 新：sidebar 整列壳子（含底栏）
│  ├─ sidebar-nav.tsx            ← 新：6 个导航项（NavItem 子组件内联在此文件内）
│  ├─ sidebar-teams.tsx          ← 新：Your teams 区块（TeamRow 子组件内联在此文件内）
│  └─ sidebar-user.tsx           ← 新：底部 Tom Cook 头像 + 名字
├─ pages/
│  ├─ login.tsx                  ← 新：原 App.tsx 登录表单 + 鉴权 state
│  └─ home.tsx                   ← 新：sidebar + 空状态卡
└─ lib/
   └─ utils.ts                   ← 已有
```

`src/components/ui/` 下的 shadcn 组件不变。

路由表（`App.tsx` 内 `<Routes>`）：

| 路径 | 元素 | 保护 |
|---|---|---|
| `/login` | `<LoginPage />` | 公开；已登录则重定向 `/home` |
| `/home` | `<HomePage />` | 受保护；未登录则重定向 `/login` |
| `*` | `<Navigate to="/login" replace />` | 兜底 |

依赖新增：

```json
{
  "dependencies": {
    "react-router-dom": "^7"
  }
}
```

## §3 鉴权 & 状态

### 3.1 硬编码凭证

```ts
const VALID_CREDENTIALS = { userId: "admin", password: "1" } as const;
```

放在 `src/components/auth-provider.tsx` 顶部，**不**走环境变量 / 配置文件——按需求是硬编码。

### 3.2 AuthContext 形状

```ts
type User = { userId: string; displayName: string };  // displayName 暂用 userId

type AuthState =
  | { status: "unauthenticated" }
  | { status: "authenticated"; user: User };

type AuthContextValue = {
  state: AuthState;
  login: (userId: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => void;
};
```

`login` 返回 `Promise` 是为了**留扩展空间**（未来接真 API 时改造为最小改动），本次实现是同步的，会被包成 `Promise.resolve(...)` 立即 resolve。**不做** 800ms loading 假动画（YAGNI）。

### 3.3 持久化

- 成功登录后 `sessionStorage.setItem("auth.user", JSON.stringify(user))`
- 初始化时从 sessionStorage 读
- 失败/登出 `sessionStorage.removeItem("auth.user")`
- 用 `sessionStorage` 而非 `localStorage`：关浏览器即失效，更接近真实"会话"

### 3.4 `AuthProvider` 实现要点

```tsx
const [state, setState] = useState<AuthState>(() => {
  const raw = sessionStorage.getItem("auth.user");
  if (!raw) return { status: "unauthenticated" };
  try {
    const user = JSON.parse(raw) as User;
    return { status: "authenticated", user };
  } catch {
    sessionStorage.removeItem("auth.user");
    return { status: "unauthenticated" };
  }
});

const login = async (userId, password) => {
  if (userId === VALID_CREDENTIALS.userId && password === VALID_CREDENTIALS.password) {
    const user: User = { userId, displayName: userId };
    sessionStorage.setItem("auth.user", JSON.stringify(user));
    setState({ status: "authenticated", user });
    return { ok: true };
  }
  return { ok: false, error: "用户ID 或密码错误" };
};

const logout = () => {
  sessionStorage.removeItem("auth.user");
  setState({ status: "unauthenticated" });
};
```

### 3.5 `RequireAuth` 包装

```tsx
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { state } = useAuth();
  if (state.status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
```

反向（已登录访问 `/login` → 跳 `/home`）在 `LoginPage` 内部用 `useEffect` + `<Navigate>` 实现，不另起包装。

## §4 LoginPage

把现有 `App.tsx` 的登录表单逻辑**拆出**到 `src/pages/LoginPage.tsx`，加四件事：
1. 受控 state 接管 userId / password 输入
2. 调用 `AuthContext.login(...)`
3. 失败时表单内显示错误提示
4. 成功时跳 `/home`
5. 已登录访问 `/login` → 跳 `/home`

### 4.1 组件签名

```tsx
export default function LoginPage() {
  const { state, login } = useAuth();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 已登录 → 跳 /home
  useEffect(() => {
    if (state.status === "authenticated") {
      navigate("/home", { replace: true });
    }
  }, [state.status]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await login(userId, password);
    setSubmitting(false);
    if (!result.ok) setError(result.error);
    // 成功分支由 useEffect 触发 navigate
  };

  // ... 渲染
}
```

### 4.2 与现有 App.tsx 的差异

| 元素 | 现有 | 改造后 |
|---|---|---|
| userId Input | 无状态 | `value={userId}` / `onChange={(e) => setUserId(e.target.value)}` / `name="userId"` |
| password Input | 无状态 | `value={password}` / `onChange={(e) => setPassword(e.target.value)}` / `name="password"` |
| 错误提示 | 无 | 表单顶部（`<form>` 紧邻）加一个红色边框 `role="alert"` 框 |
| 提交按钮 | 无 disabled / loading | `disabled={submitting}` / 文本不变；button 加 `aria-busy={submitting}` |
| 主题切换按钮 | 在 form 内 | **保留** |
| 表单右侧装饰图 | 有 | **保留** |
| Logo | 已有 | **保留** |

### 4.3 错误提示样式

不引新 shadcn 组件（避免拖长 plan），用 shadcn 现成的 destructive 色变量：

```tsx
{error && (
  <div
    role="alert"
    className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
  >
    {error}
  </div>
)}
```

### 4.4 提交时的 disabled 状态

`disabled={submitting}` 让 Button 不可点（防止重复提交），但因为我们 `login` 是同步 + 即时 resolve，**实际上** `submitting` 永远只 true 一帧（不到 1ms），UX 上看不出 loading。**不做**假 loading 动画（YAGNI）。

## §5 HomePage 视觉

### 5.1 整体布局

```
┌────────────────────────────────────────────────────────┐
│ Sidebar  │  Main                                        │
│ (256px)  │  ┌──────────────────────────────────────┐    │
│          │  │                                      │    │
│ WaveLogo │  │  (空状态卡：dashed border + 斜纹)   │    │
│          │  │                                      │    │
│ Nav × 6  │  │                                      │    │
│          │  │                                      │    │
│ YourTeams│  │                                      │    │
│ ×3       │  │                                      │    │
│          │  │                                      │    │
│ ──────── │  │                                      │    │
│ TomCook  │  │                                      │    │
│          │  └──────────────────────────────────────┘    │
└────────────────────────────────────────────────────────┘
```

CSS Grid：`grid-cols-[auto_1fr]`。Sidebar 自适应内容宽度（≈ 16rem），Main 占剩余空间。

### 5.2 Sidebar

```tsx
<aside className="flex h-screen w-64 flex-col border-r border-border bg-background">
  {/* 顶部：WaveLogo，padding 16px */}
  <div className="px-4 py-5">
    <WaveLogo className="h-8 w-auto" />
  </div>

  {/* 中部：导航 + Your teams，可滚动 */}
  <nav className="flex-1 overflow-y-auto px-3">
    <SidebarNav />
    <SidebarTeams />
  </nav>

  {/* 底部：Tom Cook 用户卡 */}
  <SidebarUser />
</aside>
```

颜色用 shadcn 变量，**自动**支持 dark/light：
- `bg-background`：dark → `#0F172A` 系，light → `#FFFFFF`
- `border-r border-border`：dark → `slate-800`，light → `slate-200`

### 5.3 WaveLogo

手写 SVG，渐变蓝色（`#818CF8 → #4F46E5`），h-8 高度。路径用一个简单的双波浪曲线（不需要 1:1 像素级还原 Tailwind 那个 logo，只要"蓝色波浪"的视觉印象）：

```tsx
export function WaveLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 124 24" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="wave-grad" x1="0" y1="0" x2="124" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#818CF8" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <path
        d="M2 12 Q 12 2 22 12 T 42 12 T 62 12 T 82 12 T 102 12 T 122 12"
        fill="none"
        stroke="url(#wave-grad)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
```

### 5.4 SidebarNav（6 项）

```tsx
const items = [
  { name: "Dashboard", icon: Home, active: true },     // ★ 唯一一个 active
  { name: "Team",      icon: Users, active: false },
  { name: "Projects",  icon: Folder, active: false },
  { name: "Calendar",  icon: CalendarDays, active: false },
  { name: "Documents", icon: FileText, active: false },
  { name: "Reports",   icon: PieChart, active: false },
];
```

`NavItem` 组件：

```tsx
function NavItem({ name, icon: Icon, active }: Item) {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}    // 纯展示，prevent 跳转
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-accent text-accent-foreground"   // active：高亮
          : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"  // 非 active：暗色
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {name}
    </a>
  );
}
```

`Home` / `Users` / `Folder` / `CalendarDays` / `FileText` / `PieChart` 全部从 `lucide-react` 来。active 态颜色由 shadcn `--accent` / `--accent-foreground` 控制，dark/light 自动切换。

### 5.5 SidebarTeams

```tsx
function SidebarTeams() {
  const teams = [
    { letter: "H", name: "Heroicons" },
    { letter: "T", name: "Tailwind Labs" },
    { letter: "W", name: "Workcation" },
  ];

  return (
    <div className="mt-8">
      <div className="px-3 text-xs font-semibold text-muted-foreground">
        Your teams
      </div>
      <ul className="mt-2 space-y-0.5">
        {teams.map((t) => (
          <li key={t.name}>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground hover:bg-accent/50"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                {t.letter}
              </span>
              {t.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### 5.6 SidebarUser（Tom Cook）

头像用 `pravatar.cc`：

```tsx
function SidebarUser() {
  return (
    <a
      href="#"
      onClick={(e) => e.preventDefault()}
      className="flex items-center gap-3 border-t border-border p-4 hover:bg-accent/50"
    >
      <img
        src="https://i.pravatar.cc/64?img=12"
        alt="Tom Cook 头像"
        className="h-9 w-9 rounded-full bg-muted"
        loading="lazy"
      />
      <span className="text-sm font-semibold text-foreground">Tom Cook</span>
    </a>
  );
}
```

外网不通时（与之前 shadcn add 撞同样的网络限制）会显示一个空圆——**fallback** 用 `onError` 换成本地 SVG（TC 字母灰底圆）：

```tsx
<img
  src="https://i.pravatar.cc/64?img=12"
  onError={(e) => { e.currentTarget.src = FALLBACK_AVATAR_DATA_URL; }}
  alt="Tom Cook 头像"
  className="h-9 w-9 rounded-full bg-muted object-cover"
/>
```

`FALLBACK_AVATAR_DATA_URL` 是一个 `data:image/svg+xml;utf8,...` 编码的 SVG，灰色背景 + 白色 "TC" 文字（在 plan 里给出完整 data URL）。

### 5.7 Main 区（空状态卡）

```tsx
<main className="flex items-center justify-center bg-background p-8">
  <div
    className={cn(
      "h-full w-full max-w-5xl rounded-2xl",
      "border border-dashed border-border",
      // 斜纹背景：dark 是白条纹 6% 透明，light 是黑条纹 6% 透明
      "bg-[repeating-linear-gradient(135deg,transparent,transparent_10px,hsl(var(--foreground)/0.06)_10px,hsl(var(--foreground)/0.06)_11px)]"
    )}
  />
</main>
```

- `border-dashed`：虚线边框
- `bg-[repeating-linear-gradient(...)]`：斜纹用 CSS gradient，**不引新依赖**；颜色用 `--foreground` 加 alpha 自动适配 dark/light
- `h-full w-full`：撑满 main 区
- 圆角 `rounded-2xl`：与截图卡片圆角视觉一致
- `max-w-5xl`：限制最大宽度，给窗口小一点时合理的居中

## §6 路由 & 错误处理

### 6.1 入口装配（`src/main.tsx` 改后）

```tsx
<StrictMode>
  <AuthProvider>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <App />
    </ThemeProvider>
  </AuthProvider>
</StrictMode>
```

`AuthProvider` 在最外层，`ThemeProvider` 在内层（主题切换不应该受登录态影响；`AuthProvider` 也不依赖主题）。`App` 持有 `<BrowserRouter>`。

### 6.2 `App.tsx` 改后

```tsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LoginPage } from "@/pages/login";
import { HomePage } from "@/pages/home";
import { RequireAuth } from "@/components/require-auth";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/home"
          element={
            <RequireAuth>
              <HomePage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

### 6.3 重定向矩阵

| 当前 | 状态 | 输入路径 | 结果 |
|---|---|---|---|
| 未登录 | 打开根 `/` | `*` → `/login` | 进 LoginPage |
| 未登录 | 手动输 `/home` | `RequireAuth` 检测 | 重定向到 `/login` |
| 已登录 | 已落在 `/home`，刷新 | sessionStorage 恢复 `state.status === "authenticated"` | 仍能进 HomePage |
| 已登录 | 退到 `/login`（点浏览器后退） | `LoginPage` 的 useEffect 检测 | 重定向到 `/home`（用 `replace`，不污染 history） |

### 6.4 错误处理

| 场景 | 行为 |
|---|---|
| 错的 userId 或 password | LoginPage 表单顶部红色 `role="alert"` 框："用户ID 或密码错误" |
| 空 userId / 空 password 提交 | HTML5 `required` 阻止提交（Input 自带） |
| sessionStorage 里 `auth.user` 是非法 JSON | AuthProvider 初始化时 catch + 清掉，按未登录处理 |
| pravatar 头像加载失败 | `onError` 切换到 SVG fallback（TC 字母） |
| 任何未捕获运行时错误 | 浏览器控制台报错；UI 不做 toast（YAGNI） |

### 6.5 几个边界决策

1. **登录后跳哪里？** → 跳 `/home`，不跳回 referer（防止循环）。
2. **登出？** → 范围内**不做**（截图里没出现）。如要加：在 SidebarUser 旁加个图标按钮，调用 `useAuth().logout()`，跳 `/login`。本 spec 不实现。
3. **sessionStorage 跨标签？** → 不同标签页 sessionStorage 是隔离的。开新标签访问 `/home` 仍会被 RequireAuth 弹回 `/login`。这是**预期**的（"会话"语义）。
4. **路由 basename？** → 不设。Vite 默认 dev/preview 是 `/`，直接 `BrowserRouter` 即可。

## §7 验收方式

1. `npm run dev` 后访问 `http://localhost:5173/` → 自动跳到 `/login`，看到登录页
2. 不填 userId 直接点"登录" → 浏览器原生 `required` 提示，不提交
3. 输错的 userId 或 password → 表单顶部红色错误提示
4. 输 `admin` / `1` → 跳 `/home`
5. 在 `/home` 刷新 → 仍能正常进 home（sessionStorage 恢复）
6. 切主题（太阳/月亮按钮）→ Sidebar 与空状态卡颜色都变，斜纹也跟着浅/深调
7. 切到 `/login`（浏览器地址栏改）→ 自动跳回 `/home`
8. 在 `/home` 删 sessionStorage 然后刷新 → 跳回 `/login`

## §8 风险 & 取舍

| 风险 | 应对 |
|---|---|
| pravatar.cc 被网络封 | `onError` 切到本地 SVG fallback（TC 字母） |
| BrowserRouter 在 subpath 部署会 404 | 用户自己部署时再考虑 basename；本项目 dev/preview 都是根路径 |
| sessionStorage 在隐私模式被禁用 | catch 异常，按未登录处理（不抛错） |
| 鉴权硬编码，安全不可接受 | 已在 spec 范围内（admin / 1 是教学/演示凭证）；未来接 API 时把 `AuthProvider.login` 内换成 fetch |
| 斜纹用 inline `[repeating-linear-gradient(...)]` 类名 vs CSS | 选 inline Tailwind arbitrary value（无新 CSS 文件，dark/light 颜色自动用 CSS 变量） |
| WaveLogo 渐变 id 全局冲突 | 用 `wave-grad` 唯一 id |
| 6 个导航项点不动，用户可能困惑 | 在范围外（spec §1 明确不做），用户主动来问再加 |

## §9 实施顺序（概要）

1. 装 `react-router-dom`
2. 写 `src/components/auth-provider.tsx`
3. 写 `src/components/require-auth.tsx`
4. 写 `src/components/wave-logo.tsx`
5. 写 `src/components/sidebar-nav.tsx`（含内联 NavItem）
6. 写 `src/components/sidebar-teams.tsx`（含内联 TeamRow）
7. 写 `src/components/sidebar-user.tsx`
8. 写 `src/components/sidebar.tsx`
9. 写 `src/pages/login.tsx`（从现有 App.tsx 拆出来 + 加 form state）
10. 写 `src/pages/home.tsx`
11. 改 `src/App.tsx` 为路由容器
12. 改 `src/main.tsx` 套 AuthProvider
13. **删除** 现有 `src/App.tsx` 里的登录表单代码（移到 LoginPage）
14. 跑 `npm run build` + `npm run lint` 验证
