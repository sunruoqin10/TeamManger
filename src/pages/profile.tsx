import { Download, Paperclip } from "lucide-react";

import { Sidebar } from "@/components/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const ATTACHMENTS = [
  { name: "resume_back_end_developer.pdf", size: "2.4 MB" },
  { name: "coverletter_back_end_developer.pdf", size: "4.5 MB" },
];

const ABOUT_TEXT =
  "Fugiat ipsum ipsum deserunt culpa aute sint do nostrud anim incididunt cillum culpa consequat. Excepteur qui ipsum aliquip consequat sint. 坐着。在紧急事务中，无菌的鼻孔。 Irure nostrud pariatur mollit ad adipisicing reprehenderit deserunt qui eu.";

export default function ProfilePage() {
  return (
    <div className="grid h-screen grid-cols-[auto_1fr] bg-background text-foreground overflow-hidden transition-colors duration-300">
      <Sidebar />
      <main className="overflow-y-auto">
        <div className="mx-auto flex max-w-4xl flex-col gap-6 p-6 sm:p-8">
          {/* 页面标题 */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight">申请人信息</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              个人信息和申请情况。
            </p>
          </div>

          {/* 身份卡（头像 + 名字 + 邮箱 + Badge） */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                <Avatar className="h-20 w-20 ring-2 ring-border">
                  <AvatarFallback className="text-xl">MF</AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1.5 text-center sm:text-left">
                  <div className="text-xl font-semibold tracking-tight">
                    玛戈·福斯特
                  </div>
                  <div className="text-sm text-muted-foreground">
                    margotfoster@example.com
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
                    <Badge>后端开发者</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 关键信息三栏 */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>全名</CardDescription>
                <CardTitle className="text-lg">玛戈·福斯特</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>应用</CardDescription>
                <CardTitle className="text-lg">后端开发者</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>薪资期望</CardDescription>
                <CardTitle className="text-lg">12万美元</CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* 关于 */}
          <Card>
            <CardHeader>
              <CardTitle>关于</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {ABOUT_TEXT}
              </p>
            </CardContent>
          </Card>

          {/* 附属品 */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>附属品</CardTitle>
                  <CardDescription className="mt-1.5">
                    2 个附件
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {ATTACHMENTS.map((file) => (
                  <li
                    key={file.name}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border p-3 transition-colors hover:bg-accent/40"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Paperclip
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground">
                          {file.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {file.size}
                        </div>
                      </div>
                    </div>
                    <Separator
                      orientation="vertical"
                      className="h-8"
                      aria-hidden="true"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 gap-1.5 text-primary hover:text-primary"
                      onClick={(e) => e.preventDefault()}
                    >
                      <Download className="h-3.5 w-3.5" />
                      下载
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* 邮箱独立卡（可选，但加了让布局更平衡）*/}
          <Card>
            <CardHeader>
              <CardDescription>电子邮件地址</CardDescription>
              <CardTitle className="text-base font-normal text-muted-foreground">
                margotfoster@example.com
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  );
}
