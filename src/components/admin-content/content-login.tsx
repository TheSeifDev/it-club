"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { setupContentLoginMotion } from "./content-login.motion";
import styles from "./content-login.module.css";

type ContentLoginProps = {
  changePassword?: boolean;
  requireCurrentPassword?: boolean;
};

export function ContentLogin({ changePassword = false, requireCurrentPassword = false }: ContentLoginProps) {
  const router = useRouter();
  const pageRef = useRef<HTMLElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    return setupContentLoginMotion(page);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (changePassword && (password.length < 12 || password !== confirm)) {
      setError("Use at least 12 characters and enter the same password twice.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const response = await fetch(changePassword ? "/api/site-admin/password" : "/api/site-admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          changePassword
            ? { password, confirmPassword: confirm, ...(requireCurrentPassword ? { currentPassword } : {}) }
            : { email: email.trim(), password },
        ),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "Unable to sign in. Check your details and try again.");
      router.replace(data.passwordChangeRequired ? "/admin/password" : "/admin");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The service could not be reached. Try again.");
    } finally {
      setPending(false);
    }
  }

  const title = changePassword ? "Choose a new password." : "Shape the public story.";
  const titleLines = changePassword ? ["Choose a new", "password."] : ["Shape the", "public story."];
  const intro = changePassword
    ? "Set a new password before returning to the content studio."
    : "Sign in to shape what IT Club puts into the world.";
  const actionLabel = changePassword ? "Set password & enter" : "Enter the studio";

  return (
    <main className={`${styles.loginPage} site-root`} ref={pageRef} data-login-page>
      <header className={styles.loginHeader} data-login-reveal>
        <Link className={styles.brand} href="/" aria-label="IT Club home">
          <Image className={styles.brandLogo} src="/logo.webp" alt="IT Club" width={42} height={42} priority />
          <span className={styles.brandName}><span>IT</span> <b>CLUB</b><small>BATU</small></span>
        </Link>
        <div className={styles.headerContext} aria-label="Workspace context">
          <span className={styles.contextDot} aria-hidden="true" />
          <span>{changePassword ? "ACCOUNT ACCESS" : "CONTENT STUDIO"}</span>
        </div>
      </header>

      <div className={styles.composition}>
        <section className={styles.hero} aria-labelledby="content-login-title">
          <div className={styles.heroMedia} data-login-depth aria-hidden="true">
            <Image src="/media/club-hero-poster.webp" alt="" fill priority sizes="(max-width: 820px) 100vw, 64vw" className={styles.heroImage} />
            <span className={styles.heroShade} />
          </div>

          <div className={styles.heroTop} data-login-reveal>
            <span>IT Club / Alexandria</span>
            <span className={styles.heroTopRight}>Curiosity deserves a community.</span>
          </div>

          <div className={styles.heroContent}>
            <div className={styles.logoMark} data-login-reveal data-login-depth>
              <Image src="/logo.webp" alt="" width={72} height={72} priority />
              <span>IT Club<br /><small>student-led technology community</small></span>
            </div>
            <p className={styles.eyebrow} data-login-reveal>
              {changePassword ? (requireCurrentPassword ? "Update your credentials" : "First sign-in") : "The people behind the story"}
            </p>
            <h1 id="content-login-title" className={styles.title} aria-label={title}>
              {titleLines.map((line, index) => (
                <span className={styles.titleMask} key={line}>
                  <span className={styles.titleLine} data-login-title-line>
                    {index === 1 ? <em>{line}</em> : line}
                  </span>
                </span>
              ))}
            </h1>
            <p className={styles.intro} data-login-reveal>{intro}</p>
            <div className={styles.chips} aria-label="IT Club values">
              {[
                ["Curiosity", "اسأل"],
                ["Practice", "جرّب"],
                ["Together", "معًا"],
              ].map(([label, arabic]) => (
                <span className={styles.chip} data-login-chip key={label}>
                  <i aria-hidden="true" />
                  <span>{label}</span>
                  <small lang="ar" dir="rtl">{arabic}</small>
                </span>
              ))}
            </div>
          </div>

          <div className={styles.heroFooter} data-login-reveal>
            <span>Learn by doing. Build together. Share forward.</span>
            <span lang="ar" dir="rtl">الفضول بداية. والفريق يكمل.</span>
          </div>
        </section>

        <section className={styles.formSurface} aria-labelledby="form-surface-title" data-login-form-surface>
          <div className={styles.formGlow} aria-hidden="true" />
          <div className={styles.formContent}>
            <div className={styles.formLead}>
              <div className={styles.formBadge} data-login-reveal>
                <span className={styles.contextDot} aria-hidden="true" />
                <span>{changePassword ? "Password required" : "Member access"}</span>
              </div>
              <p className={styles.formKicker} data-login-reveal>{changePassword ? "Your next edit" : "Welcome back"}</p>
              <h2 id="form-surface-title" data-login-reveal>{changePassword ? "Make this account yours." : "Enter the room."}</h2>
              <p className={styles.formIntro} data-login-reveal>{changePassword ? "Your new password keeps this workspace moving with you." : "Use the details provided by the IT Club owner."}</p>
            </div>

            {error && (
              <p className={styles.loginError} role="alert" data-login-reveal>
                <span className={styles.errorMark} aria-hidden="true">!</span>
                <span>{error}</span>
              </p>
            )}

            <form className={styles.loginForm} onSubmit={submit}>
              {!changePassword && (
                <div className={styles.field} data-login-field>
                  <label className={styles.fieldLabel} htmlFor="content-email">Email address</label>
                  <input id="content-email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} className={styles.input} disabled={pending} />
                </div>
              )}

              {changePassword && requireCurrentPassword && (
                <div className={styles.field} data-login-field>
                  <label className={styles.fieldLabel} htmlFor="current-password">Current password</label>
                  <div className={styles.passwordField}>
                    <input id="current-password" type={showCurrentPassword ? "text" : "password"} autoComplete="current-password" maxLength={128} required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={styles.input} disabled={pending} />
                    <button className={styles.visibilityButton} type="button" onClick={() => setShowCurrentPassword((visible) => !visible)} aria-label={showCurrentPassword ? "Hide current password" : "Show current password"} aria-pressed={showCurrentPassword} disabled={pending}>
                      {showCurrentPassword ? <EyeOff size={18} strokeWidth={1.6} /> : <Eye size={18} strokeWidth={1.6} />}
                    </button>
                  </div>
                </div>
              )}

              <div className={styles.field} data-login-field>
                <label className={styles.fieldLabel} htmlFor="content-password">{changePassword ? "New password" : "Password"}</label>
                <div className={styles.passwordField}>
                  <input id="content-password" type={showPassword ? "text" : "password"} autoComplete={changePassword ? "new-password" : "current-password"} minLength={changePassword ? 12 : undefined} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} className={styles.input} disabled={pending} />
                  <button className={styles.visibilityButton} type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} disabled={pending}>
                    {showPassword ? <EyeOff size={18} strokeWidth={1.6} /> : <Eye size={18} strokeWidth={1.6} />}
                  </button>
                </div>
              </div>

              {changePassword && (
                <div className={styles.field} data-login-field>
                  <label className={styles.fieldLabel} htmlFor="confirm-password">Confirm new password</label>
                  <input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirm} onChange={(event) => setConfirm(event.target.value)} className={styles.input} disabled={pending} />
                </div>
              )}

              <button className={styles.loginSubmit} data-login-submit disabled={pending} type="submit">
                <span>{pending ? "Verifying…" : actionLabel}</span>
                {pending ? <LoaderCircle size={18} className={styles.spin} aria-hidden="true" /> : <ArrowRight className={styles.submitArrow} data-login-submit-arrow size={19} strokeWidth={1.5} aria-hidden="true" />}
              </button>
            </form>

            <p className={styles.formNote} data-login-reveal>
              {changePassword ? "Your password changes only after this form is accepted." : "Access is provisioned by the IT Club owner."}
            </p>
            <div className={styles.formBottom} data-login-reveal>
              <Link href={changePassword ? "/admin/login" : "/"}><ArrowLeft size={15} strokeWidth={1.5} /> {changePassword ? "Back to sign in" : "Back to IT Club"}</Link>
              <span>Private workspace</span>
            </div>
          </div>
        </section>
      </div>

      <footer className={styles.loginFooter} data-login-reveal>
        <span>IT Club · Alexandria, Egypt</span>
        <span>Content studio / 2026</span>
      </footer>
    </main>
  );
}
