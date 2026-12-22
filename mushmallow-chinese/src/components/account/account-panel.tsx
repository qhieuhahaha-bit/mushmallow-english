"use client";

import { useState } from "react";
import { LogOut, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signIn, signOut, signUp, syncNow, useAccount, type Account } from "@/lib/account";
import { ACCOUNTS_ENABLED } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const RESET_URL = "https://mushmallow-english.vercel.app/forgot-password";
const MIN_PASSWORD = 8;

function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="grid gap-1.5 font-medium">
      {label}
      <input
        required
        className="h-12 rounded-lg border bg-card px-3 font-normal outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
        {...input}
      />
    </label>
  );
}

function SignInForm() {
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function submit(form: FormData) {
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setPending(true);
    setMessage(null);
    if (creating) {
      const { error, confirm } = await signUp(email, password);
      if (error) setMessage({ text: error, error: true });
      else if (confirm) {
        setMessage({
          text: `Đã gửi thư xác nhận tới ${email}. Bấm liên kết trong thư, rồi đăng nhập ở đây.`,
          error: false,
        });
        setCreating(false);
      }
    } else {
      const error = await signIn(email, password);
      if (error) setMessage({ text: error, error: true });
    }
    setPending(false);
  }

  return (
    <section className="max-w-lg rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">{creating ? "Tạo tài khoản" : "Đăng nhập"}</h2>
      <p className="mt-1 text-muted-foreground">Dùng chung tài khoản với Mushmallow English.</p>
      <form
        className="mt-5 grid gap-4"
        onSubmit={(event) => {
          // Not a form action: that would clear the fields after a wrong password.
          event.preventDefault();
          void submit(new FormData(event.currentTarget));
        }}
      >
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field
          label={creating ? `Mật khẩu, ít nhất ${MIN_PASSWORD} ký tự` : "Mật khẩu"}
          name="password"
          type="password"
          minLength={creating ? MIN_PASSWORD : undefined}
          maxLength={72}
          autoComplete={creating ? "new-password" : "current-password"}
        />
        <p role="status" className={cn("empty:hidden", message?.error ? "text-seal" : "text-primary")}>
          {message?.text}
        </p>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Đang xử lý…" : creating ? "Tạo tài khoản" : "Đăng nhập"}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          className="-ml-4"
          onClick={() => {
            setCreating(!creating);
            setMessage(null);
          }}
        >
          {creating ? "Đã có tài khoản" : "Tạo tài khoản mới"}
        </Button>
        {!creating && (
          <Button asChild variant="ghost" className="-mr-4 max-sm:-ml-4">
            <a href={RESET_URL} target="_blank" rel="noreferrer">
              Quên mật khẩu
            </a>
          </Button>
        )}
      </div>
    </section>
  );
}

function SyncStatus({ sync, syncedAt }: Pick<Extract<Account, { status: "signed-in" }>, "sync" | "syncedAt">) {
  const time = syncedAt && new Date(syncedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return (
    <p role="status" className={cn("mt-4", sync === "failed" && "text-seal")}>
      {sync === "running" && "Đang đồng bộ…"}
      {sync === "done" && `Đã đồng bộ lúc ${time}.`}
      {sync === "failed" && "Chưa đồng bộ được. Tiến độ vẫn an toàn trên máy này và sẽ tự gửi lại."}
    </p>
  );
}

function SignedIn({ account }: { account: Extract<Account, { status: "signed-in" }> }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <section className="max-w-lg rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">Đã đăng nhập</h2>
      <p className="mt-1 break-words">{account.email}</p>
      <SyncStatus sync={account.sync} syncedAt={account.syncedAt} />
      <div className="mt-5 flex flex-wrap gap-2">
        <Button disabled={account.sync === "running"} onClick={() => void syncNow()}>
          <RefreshCw /> Đồng bộ ngay
        </Button>
        <Button
          variant="outline"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            signOut().catch(() => setLeaving(false));
          }}
        >
          <LogOut /> Đăng xuất
        </Button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Đăng xuất không xóa tiến độ trên máy này.</p>
    </section>
  );
}

export function AccountPanel() {
  const account = useAccount();
  if (!ACCOUNTS_ENABLED) return <p>Bản này chưa bật tài khoản. Tiến độ được lưu trên máy bạn đang dùng.</p>;
  if (account.status === "loading") return <div className="min-h-80" aria-busy />;
  return account.status === "guest" ? <SignInForm /> : <SignedIn account={account} />;
}
