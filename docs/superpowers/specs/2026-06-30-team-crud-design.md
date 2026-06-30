# Team CRUD 设计稿

- 日期：2026-06-30
- 状态：待用户审阅
- 范围：单 spec 覆盖 4 步：Context+localStorage 状态层 + 3 个新 shadcn 组件 + 改造 teams 列表与详情页

## §1 目标 & 范围

**目标**：在现有 `teams` 页面基础上加「新增 / 编辑 / 删除」3 个 CRUD 操作，团队成员也跟着管理。

**范围内**：
- 装 `Dialog` / `AlertDialog` / `DropdownMenu` 3 个 shadcn 组件（+ 各自 Radix 依赖）
- 新建 `TeamsProvider` Context + `useTeams()` hook，状态写 `localStorage`
- 把 `src/data/teams.ts` 改成 `MEMBERS_POOL`（全局成员池）+ `TEAMS`（用 `memberIds: number[]` 引用，不再 embed 成员对象）
- teams 列表每行加 kebab 菜单（编辑 / 删除）；team detail 页 header 加"编辑"按钮
- 删除走 `AlertDialog` 二次确认

**范围外（不做）**：
- 角色权限（任何登录用户都能 CRUD）
- 拖拽排序
- 搜索/过滤成员
- 服务端同步（纯 localStorage）
- 撤销操作（删除后不可恢复，只靠确认对话框兜底）
- 表单库（react-hook-form / zod）—— 字段少（name + members），useState 手管就够
- i18n 切换

## §2 数据模型改造 + 新依赖

### 2.1 数据模型（`src/data/teams.ts` 改造）

**之前**：`Team` embed `members: TeamMember[]`，6 个成员被 3 个团队复用同一份对象引用。

**之后**：

```ts
// 全局成员池（"你的组织里所有可能的人"）
export const MEMBERS_POOL: TeamMember[] = [
  { id: 1, name: "莱斯利·亚历山大", ... },
  { id: 2, name: "迈克尔·福斯特",   ... },
  ...  // 现有的 6 个
];

// 团队只引用成员 ID
export type Team = {
  id: number;
  slug: string;
  name: string;
  meta: string;
  memberIds: number[];   // ← 改：原来是 members: TeamMember[]
};

// 初始化数据（首次加载 localStorage 为空时使用）
export const INITIAL_TEAMS: Team[] = [
  { id: 1, slug: "heroicons",     name: "Heroicons",     meta: "更新于 2天前", memberIds: [1, 2, 3, 4, 5, 6] },
  { id: 2, slug: "tailwind-labs", name: "Tailwind Labs", meta: "更新于 2天前", memberIds: [1, 2, 3, 4, 5, 6] },
  { id: 3, slug: "workcation",    name: "Workcation",    meta: "更新于 3天前", memberIds: [1, 2, 3, 4, 5, 6] },
];

// 工具函数：把 memberIds 解析成完整成员对象
export function resolveMembers(team: Team): TeamMember[] {
  return team.memberIds
    .map((id) => MEMBERS_POOL.find((m) => m.id === id))
    .filter((m): m is TeamMember => Boolean(m));
}
```

**为什么这样改：** 当前 `memberIds: [1,2,3,4,5,6]` 3 个团队共享同一份成员池看着冗余，但语义上对：以后想给 Heroicons 加人，单独改它的 `memberIds` 就行，不再需要到处复制成员对象。

### 2.2 新增依赖

```json
{
  "dependencies": {
    "@radix-ui/react-dialog":          "^1",
    "@radix-ui/react-alert-dialog":    "^1",
    "@radix-ui/react-dropdown-menu":   "^2"
  }
}
```

3 个 Radix 包，shadcn 包装组件自己手写（shadcn CLI 撞那个 workspace bug，不走它）。

## §3 新文件 + Context 设计

### 3.1 新增文件

```
src/
├─ components/
│  ├─ teams-provider.tsx         ← 新：Context + useTeams() + localStorage 同步
│  ├─ team-form-dialog.tsx       ← 新：新增/编辑 团队的 Dialog（核心表单）
│  ├─ team-actions-menu.tsx       ← 新：kebab 菜单（编辑 / 删除）
│  └─ ui/
│     ├─ dialog.tsx              ← 新：shadcn Dialog 包装（Radix Dialog）
│     ├─ alert-dialog.tsx        ← 新：shadcn AlertDialog 包装（Radix AlertDialog）
│     └─ dropdown-menu.tsx       ← 新：shadcn DropdownMenu 包装（Radix DropdownMenu）
├─ data/teams.ts                 ← 改：成员池 + memberIds + resolveMembers
├─ pages/
│  ├─ teams.tsx                  ← 改：useTeams() + 加"新增团队"按钮 + 行加 kebab
│  └─ team-detail.tsx            ← 改：useTeams() + header 加"编辑团队"按钮
```

### 3.2 `TeamsProvider` 设计

参照 `AuthProvider` 模式（`src/components/auth-provider.tsx:55-93`）：

```ts
type TeamInput = {
  name: string;
  memberIds: number[];
};

type TeamsContextValue = {
  teams: Team[];
  add: (input: TeamInput) => Team;        // 返回新建的 team（含生成的 id / slug / meta）
  update: (id: number, input: TeamInput) => void;
  remove: (id: number) => void;
};
```

实现要点：
- `useState<Team[]>` 初值：`readPersisted()` 从 `localStorage.getItem("teams.data")` 读 JSON；失败/空 → 用 `INITIAL_TEAMS`
- 每次 mutate 后 `setState(...)` + `localStorage.setItem(...)` 同步
- 生成的 `id` 用 `Math.max(...teams.map(t => t.id), 0) + 1`
- 生成的 `slug`：把 `name` 转 `lowercase-kebab-case`（去特殊字符、合并空格、`--` → `-`），重名时后缀 `-2`、`-3`...
- 生成的 `meta`：固定 `"刚刚"`
- `update` 时不改 `meta`（保持上次更新时间；如要"更新即刷新"再加）
- 写 localStorage 用 `try/catch` 兜底隐私模式 / 配额错误（与 AuthProvider 同样模式）

### 3.3 Dialog 组件（手写 shadcn 标准实现）

**`src/components/ui/dialog.tsx`**：标准 shadcn Dialog
- 暴露 `Dialog` / `DialogTrigger` / `DialogPortal` / `DialogOverlay` / `DialogContent` / `DialogHeader` / `DialogFooter` / `DialogTitle` / `DialogDescription` / `DialogClose`
- 基于 `@radix-ui/react-dialog`，带 focus trap、ESC 关闭、点击 overlay 关闭、滚动锁定
- Overlay 用 `bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out fade-0`
- Content 用 `bg-background border border-border shadow-lg rounded-lg` + `data-[state=open]:animate-in fade-0 zoom-in-95`
- 内置 `X` 关闭按钮（top-right，`absolute right-4 top-4`）

**`src/components/ui/alert-dialog.tsx`**：标准 shadcn AlertDialog
- 暴露 `AlertDialog` / `AlertDialogTrigger` / `AlertDialogPortal` / `AlertDialogOverlay` / `AlertDialogContent` / `AlertDialogHeader` / `AlertDialogFooter` / `AlertDialogTitle` / `AlertDialogDescription` / `AlertDialogAction` / `AlertDialogCancel`
- 基于 `@radix-ui/react-alert-dialog`
- 用法：`AlertDialogAction` 默认 `variant="destructive"`，`AlertDialogCancel` 默认 `variant="outline"`

**`src/components/ui/dropdown-menu.tsx`**：标准 shadcn DropdownMenu
- 暴露 `DropdownMenu` / `DropdownMenuTrigger` / `DropdownMenuContent` / `DropdownMenuItem` / `DropdownMenuSeparator` / `DropdownMenuLabel`
- 基于 `@radix-ui/react-dropdown-menu`
- `DropdownMenuItem` 接受 `variant="destructive"` 让菜单项红字

> shadcn 标准实现约 100 行/组件，按官方 schema 写。`only-export-components` 会再次警告 ~3 个新 false-positive（同 `useAuth` / `buttonVariants` 的情况），按现状保留不修。

## §4 TeamFormDialog UX

### 4.1 触发与场景

- **新增**：`/teams` 列表页右上角"新增团队"按钮 → 打开 Dialog，初始空表单
- **编辑**：列表行 kebab 菜单"编辑团队" / 详情页 header "编辑"按钮 → 打开 Dialog，预填当前 team

### 4.2 弹窗结构

```
┌─ DialogContent max-w-lg ─────────────────────┐
│  DialogHeader                                  │
│  ┌ DialogTitle 编辑团队 / 新增团队 ────────┐   │
│  ┌ DialogDescription 修改团队信息 ─────────┐   │
│                                                │
│  <form onSubmit>                               │
│    ┌ Label 团队名称 * ─────────────────────┐   │
│    ┌ Input placeholder="例如：设计组"  autofocus │  错误时 border-destructive + 提示
│    │                                            │
│    ┌ Label 团队成员 ──────────────────────┐    │
│    ┌ 「已选 X 人」标签 (空时显示「未选成员」) ──┐ │
│    ┌ 已选 chip 列表（可点击 × 移除） ─────────┐ │
│    ┌ 可选成员列表（max-h-64 overflow-y-auto）─┐ │
│    │  [checkbox] [Avatar] 名字 / 邮箱  (每行 hover) │
│    │  ...                                       │
│    │                                            │
│    DialogFooter                                │
│    [取消]                    [保存] (disabled if 无变化) │
└────────────────────────────────────────────────┘
```

### 4.3 校验

| 字段 | 规则 | 错误提示 |
|---|---|---|
| `name` | 必填，trim 后 ≥ 1 字符，≤ 50 字符 | "团队名称不能为空" / "团队名称不能超过 50 个字符" |
| `name` | 与其他团队不重复（自己编辑自己时跳过） | "已存在同名团队「<name>」" |
| `memberIds` | 不强制至少 1 个（允许空团队） | — |

**校验时机**：onSubmit 时全量校验，错误时阻止关闭 Dialog 并把焦点移回错误字段。**不**做 onChange 实时校验（避免用户输入过程中错误闪烁）。

### 4.4 提交流程

1. `<form onSubmit>` 拦截默认，调用 `onValidate()`：
   - 失败 → 设 `errors` state + `setFocus(nameInputRef)` + 不关 Dialog
   - 成功 → 调用 `add(input)` / `update(id, input)` → `setOpen(false)`
2. Dialog 关闭后列表自然重渲（context state 变化）

### 4.5 字段

```ts
type TeamFormState = {
  name: string;
  memberIds: number[];
};

const EMPTY: TeamFormState = { name: "", memberIds: [] };
```

`name` input 用 `controlled` (`value` + `onChange`)；`memberIds` 也 controlled（chip × 与 checkbox 都会改）。

### 4.6 成员选择交互细节

- **可选成员列表**：渲染 `MEMBERS_POOL` 全部成员，按 id 升序
- 每行：`<Checkbox id="member-{id}" checked={memberIds.includes(id)} onChange={toggle(id)} />` + `<Avatar>` + `名字` / `邮箱`
- 行整行点击也能 toggle（`<label>` 包 checkbox + 内容）
- 选中的成员移到"已选 chip"区（顶部），chip 含 `Avatar` + `名字` + 点击 `×` 移除
- 空 chip 区显示"未选成员"占位文字（muted）
- 已选列表里的成员不会在下方可选列表中重复（用 `disabled` 的 checkbox 灰显，label 仍可见，便于查看已选）

### 4.7 视觉

- Dialog `max-w-lg`，padding 24
- 成员列表区域 `max-h-64 overflow-y-auto` 防止过长
- chip 紧凑排列 `flex flex-wrap gap-1.5`
- shadcn `Input` + `Label` + `Checkbox` + `Button` 复用
- 保存按钮 `disabled` 规则：
  - **新增模式**：name 为空（trim 后）→ 禁用
  - **编辑模式**：name 为空 **或** name === `team.name` **且** `memberIds` 与 `team.memberIds` 数组全等（顺序无关）→ 禁用
  - 校验失败时（onSubmit 后）→ 也保持禁用直到修正
  - 避免无意义提交与"没改东西也提交"的副作用

## §5 删除流程 + 其他 UI 细节

### 5.1 列表行 kebab 菜单

`MoreHorizontal` 图标按钮（`h-8 w-8 ghost`），点击展开 `DropdownMenu`：
- "编辑团队" → 打开 `TeamFormDialog`（编辑模式）
- "删除团队" → 打开 `AlertDialog` 确认

### 5.2 `AlertDialog` 确认

```
┌─ AlertDialogContent ─────────────────────────┐
│  AlertDialogHeader                              │
│  ┌ AlertDialogTitle 删除团队？ ──────────────┐  │
│  ┌ AlertDialogDescription ─────────────────────┐  │
│  │  这将永久删除「{team.name}」及其 {N} 名成员关联。│  │
│  │  此操作不可撤销。                            │  │
│  DialogFooter                                  │
│  [取消]                  [删除] (destructive) │
└────────────────────────────────────────────────┘
```

- 取消按钮：默认 focus（按 ESC 也走它）
- 删除按钮：`variant="destructive"`（红色），点击触发 `remove(id)` → `AlertDialog` 关闭
- 误触保护：删除按钮不在 hover 状态变色，必须点开 menu → 再点删除 → 再点确认，3 步

### 5.3 编辑按钮位置

| 位置 | 形式 |
|---|---|
| `/teams` 列表行 | kebab (`MoreHorizontal`) → DropdownMenu |
| `/teams/:teamId` 详情页 header | 顶部「返回」右侧并排的"编辑"按钮（`<Pencil>` 图标 + 文字） |

两个入口都打开同一个 `TeamFormDialog`（编辑模式）。

### 5.4 "新增团队" 按钮位置

`/teams` 页面 header 右侧：
```
┌────────────────────────────────────────────────┐
│  团队                            [+ 新增团队]  │   ← 右侧 primary 按钮
│  你的团队最近动态。                             │
└────────────────────────────────────────────────┘
```

`Button`（`variant="default"`，`<Plus>` 图标 + "新增团队"）。点击打开 `TeamFormDialog`（新增模式）。

### 5.5 空状态

- 当 `teams.length === 0`（用户删光所有团队），列表区显示一个空态卡："还没有任何团队" + "新建一个" 按钮
- 这是 nice-to-have，本次**不做**（YAGNI）。删完会留个空白，刷新页面后 INITIAL_TEAMS 重新填充

> 注：因为我们用 localStorage 持久化，删光后刷新会重新读 localStorage（仍空），不会自动恢复 `INITIAL_TEAMS`。这是**设计选择**：用户的操作是真相之源。如要"重置"按钮再加，范围外。

## §6 验收 + 风险

### 6.1 验收清单

1. **新增**
   - 列表页点"新增团队" → Dialog 打开，焦点在 name input
   - 不填名字直接保存 → 红色错误提示，Dialog 不关
   - 填名字 + 选几个成员 → 保存 → 列表多出一行，Dialog 关闭
   - 刷新页面 → 新团队仍在（localStorage 生效）
2. **编辑**
   - 列表行 kebab → 编辑 / 详情页编辑按钮 → Dialog 打开并预填
   - 改名字 + 改成员 → 保存 → 列表/详情同步
   - 名字改成与另一个团队同名 → 错误提示，不保存
3. **删除**
   - 列表行 kebab → 删除 → AlertDialog 弹出团队名 + 成员数
   - 点取消 → 团队仍在
   - 点删除 → 团队从列表消失，刷新仍在不在（应在，因为 localStorage 同步了删除）
   - 删完后访问 `/teams/:被删的 slug` → 跳回 `/teams`（`Navigate` 兜底）
4. **数据迁移**
   - 升级前已有用户（localStorage 没 `teams.data`）→ 首次加载看到 `INITIAL_TEAMS`
   - 用户已经操作过 → 看到自己保存的列表
5. **主题**：Dialog / AlertDialog / DropdownMenu 都正确响应 dark/light
6. **build / lint**：`npm run build` 通过；`npm run lint` 多了 ~3 个新 false-positive warning（`useTeams` / `Dialog` / `DropdownMenu` 多文件导出），按现状保留不修

### 6.2 风险

| 风险 | 应对 |
|---|---|
| localStorage 在隐私模式被禁用 | catch 异常，按未持久化处理（应用内仍能 CRUD，但刷新丢失） |
| 并发编辑（两个标签页同时改同一团队） | localStorage 不监听 `storage` 事件，可能覆盖。无服务端，简化处理，**不做** 多标签同步 |
| Slug 重名 | 自动加 `-2` / `-3` 后缀 |
| 删除后引用死链 | `/teams/:slug` 找不到时 `<Navigate to="/teams" replace />` |
| 大量团队（>100） | 列表未做虚拟滚动，YAGNI |
| 数据 schema 变化 | 加版本号字段 `version: 1` 到 localStorage payload，未来升级可做 migration；本次先写明注释，不实现 |
| 4 个新 Radix 依赖 | 与现有 `@radix-ui/react-*` 一致，不会触发 peer dep 警告 |

### 6.3 范围外

- 服务端 API / 多用户协作
- 团队描述 / 头像 / 颜色标签
- 拖拽排序
- 搜索 / 过滤
- 撤销（删除走 AlertDialog 二步确认即可）
- 表单库（react-hook-form / zod）—— 字段 ≤ 3 个，useState 手管
- 重置 / 恢复出厂数据按钮

## §7 实施顺序（概要，细节由 writing-plans 阶段产出）

1. 装 3 个 Radix 依赖
2. 写 `src/components/ui/dialog.tsx`
3. 写 `src/components/ui/alert-dialog.tsx`
4. 写 `src/components/ui/dropdown-menu.tsx`
5. 改 `src/data/teams.ts`（MEMBERS_POOL + memberIds + resolveMembers + INITIAL_TEAMS）
6. 写 `src/components/teams-provider.tsx`
7. 在 `src/main.tsx` 把 `TeamsProvider` 套进 `App` 外层（在 `AuthProvider` 内、`ThemeProvider` 外）
8. 写 `src/components/team-form-dialog.tsx`
9. 写 `src/components/team-actions-menu.tsx`
10. 改 `src/pages/teams.tsx`（用 `useTeams()` + 加"新增团队" + 行加 kebab + 替换 `TEAMS` 静态数据为 `teams` 动态）
11. 改 `src/pages/team-detail.tsx`（用 `useTeams()` + 加"编辑"按钮 + 改 `TEAMS.find` → `teams.find`）
12. 跑 `npm run build` + `npm run lint` 验证
