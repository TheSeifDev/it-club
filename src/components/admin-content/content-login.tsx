"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import styles from "./admin-content.module.css";

export function ContentLogin({ changePassword = false, requireCurrentPassword = false }: { changePassword?: boolean; requireCurrentPassword?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (changePassword && (password.length < 12 || password !== confirm)) { setError("Use at least 12 characters and enter the same password twice."); return; }
    setPending(true); setError("");
    try {
      const response = await fetch(changePassword ? "/api/site-admin/password" : "/api/site-admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changePassword ? { password, confirmPassword: confirm, ...(requireCurrentPassword ? { currentPassword } : {}) } : { email: email.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "Unable to sign in. Check your details and try again.");
      router.replace(data.passwordChangeRequired ? "/admin/password" : "/admin");
      router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The service could not be reached. Try again."); }
    finally { setPending(false); }
  }
  return (
    <main className={styles.loginPage}>
      <div className={styles.loginGlow} aria-hidden="true" />
      <div className={styles.loginRail}><span>IT CLUB · EDITORIAL OPERATIONS</span><span>PRIVATE WORKSPACE</span></div>
      <section className={styles.loginCard} aria-labelledby="content-login-title">
        <div className={styles.loginBrand}><span className={styles.brandMark}>IT<i>↗</i></span><div><strong>IT CLUB</strong><span>CONTENT STUDIO</span></div><span className={styles.ownerTag}><LockKeyhole size={12} /> INVITE ONLY</span></div>
        <span className={styles.loginKicker}>{changePassword ? requireCurrentPassword ? "ACCOUNT SECURITY / YOUR PASSWORD" : "FIRST SIGN-IN / YOUR PASSWORD" : "THE PEOPLE BEHIND THE STORY"}</span>
        <h1 id="content-login-title">{changePassword ? <>Make this account<br /><em>yours.</em></> : <>Good stories start<br /><em>behind the scenes.</em></>}</h1>
        <p className={styles.loginIntro}>{changePassword ? "Use a unique password with at least 12 characters. A temporary password must be replaced before entering the studio." : "An invitation-only workspace for the people who make IT Club happen. Draft, review and publish from one place."}</p>
        {error && <p className={styles.loginError} role="alert">{error}</p>}
        <form className={styles.loginForm} onSubmit={submit}>
          {!changePassword && <div className={styles.field}><label className={styles.fieldLabel} htmlFor="content-email">Email address</label><input id="content-email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} className={styles.input} disabled={pending} /></div>}
          {changePassword && requireCurrentPassword && <div className={styles.field}><label className={styles.fieldLabel} htmlFor="current-password">Current password</label><input id="current-password" type="password" autoComplete="current-password" maxLength={128} required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={styles.input} disabled={pending} /></div>}
          <div className={styles.field}><label className={styles.fieldLabel} htmlFor="content-password">{changePassword ? "New password" : "Password"}</label><div className={styles.passwordField}><input id="content-password" type={show ? "text" : "password"} autoComplete={changePassword ? "new-password" : "current-password"} minLength={changePassword ? 12 : undefined} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} className={styles.input} disabled={pending} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></div>
          {changePassword && <div className={styles.field}><label className={styles.fieldLabel} htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirm} onChange={(event) => setConfirm(event.target.value)} className={styles.input} disabled={pending} /></div>}
          <button className={styles.loginSubmit} disabled={pending} type="submit">{pending ? <LoaderCircle size={16} className={styles.spin} /> : <LockKeyhole size={16} />}{pending ? "Verifying…" : changePassword ? "Set password & enter" : "Enter the studio"}<ArrowRight size={16} /></button>
        </form>
        <div className={styles.loginSecurity}><ShieldCheck size={16} /><span>{changePassword ? "All previous sessions are revoked when your password changes." : "Accounts are created by the owner. There is no public sign-up."}</span></div>
        <div className={styles.loginBottom}><Link href={changePassword ? "/admin/login" : "/"}><ArrowLeft size={13} /> {changePassword ? "Back to sign in" : "Back to IT Club"}</Link><span>Neon · Private sessions</span></div>
      </section>
      <div className={styles.loginFooter}><span>IT CLUB · CONTENT STUDIO</span><span lang="ar" dir="rtl">الحكاية تبدأ من هنا</span></div>
    </main>
  );
}
