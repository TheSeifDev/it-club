"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Check, Copy, LoaderCircle, LockKeyhole, Plus, RefreshCw, ShieldCheck, UsersRound } from "lucide-react";
import base from "./admin-content.module.css";
import access from "./content-access.module.css";
import { DashboardMotion } from "./admin-content-motion";

const styles: Record<string, string> = Object.fromEntries(
  [...new Set([...Object.keys(base), ...Object.keys(access)])].map((key) => [key, [base[key], access[key]].filter(Boolean).join(" ")]),
);

type Department = "oc" | "hr" | "pr";
type Member = { user_id: string; email: string; role: "owner" | "editor" | "publisher"; department: Department | null; enabled: boolean; password_change_required: boolean; created_at: string };
const DEPARTMENT_AREAS: Record<Department, string> = { oc: "Events · Hackathons", hr: "Tracks · Store", pr: "Partners" };

function departmentAreas(member: Member): string {
  if (member.role === "owner") return "Owner workspace";
  return member.department ? DEPARTMENT_AREAS[member.department] : "Needs owner assignment";
}

export function ContentTeam() {
  const [members, setMembers] = useState<Member[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "publisher">("editor");
  const [department, setDepartment] = useState<Department | "">("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/site-admin/team?limit=100&offset=0", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "The account list could not be loaded.");
      setMembers(data.members ?? []);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The account service could not be reached."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    // Initial API read updates this view after the request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setPending(true); setNotice("");
    if (!department) { setError("Choose a department before creating the account."); setPending(false); return; }
    try {
      const response = await fetch("/api/site-admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim(), role, department }) });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.temporaryPassword) throw new Error(data.error || "The account could not be created.");
      setCreated({ email: email.trim(), password: data.temporaryPassword }); setCopied(false); setEmail(""); setDepartment(""); setNotice("Account created. Share the temporary password privately with this person."); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Account creation failed."); }
    finally { setPending(false); }
  }
  async function update(member: Member, patch: { enabled?: boolean; role?: "editor" | "publisher"; department?: Department; resetPassword?: true }) {
    if (patch.enabled === false && !window.confirm(`Disable access for ${member.email}? Their active sessions will be revoked.`)) return;
    if (patch.resetPassword && !window.confirm(`Reset password for ${member.email}? All sessions will be revoked.`)) return;
    setPending(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/site-admin/team/${encodeURIComponent(member.user_id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "The account could not be changed.");
      if (data.temporaryPassword) { setCreated({ email: member.email, password: data.temporaryPassword }); setCopied(false); }
      await load(); setNotice(data.temporaryPassword ? "Temporary password reissued. Share it privately; it expires in 24 hours." : "Access updated. Permissions take effect on the next request.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The account could not be changed."); }
    finally { setPending(false); }
  }
  return <div className={`site-root ${styles.adminShell}`} data-admin-shell>
    <DashboardMotion sectionKey="team" listKey={`${loading}:${members.length}:${pending}`} editorOpen={Boolean(created)} />
    <header className={styles.masthead}>
      <div className={styles.brandBlock}><span className={styles.brandMark}><Image src="/logo.webp" alt="IT Club" width={38} height={38} /></span><div className={styles.brandText}><strong>IT CLUB</strong><span>CONTENT STUDIO</span></div></div>
      <div className={styles.workspacePill}><span>WORKSPACE</span><i>OWNER</i></div>
      <nav className={styles.workspaceNav} aria-label="Content workspace"><Link href="/admin" className={styles.workspaceTab}><ArrowLeft size={14} /> Content dashboard</Link><Link href="/admin/team" className={`${styles.workspaceTab} ${styles.navActive}`} aria-current="page"><LockKeyhole size={14} /> Accounts</Link></nav>
      <div className={styles.mastheadTools}><Link href="/" className={styles.mastheadLink} target="_blank" rel="noreferrer">View site <ArrowUpRight size={13} /></Link><span className={styles.secureSession}><span /> OWNER</span><Link href="/admin" className={styles.signOutLink}>Back to studio <ArrowLeft size={13} /></Link></div>
    </header>
    <main className={styles.mainArea}><div className={styles.mainScroll}>
      <div className={styles.pageHeading} data-dashboard-intro><div><span className={styles.pageEyebrow}>THE PEOPLE YOU TRUST</span><h1 data-dashboard-heading>Access & accounts<span>.</span></h1><p>Create scoped editorial accounts. Every collaborator has a department area; no account receives an unscoped content claim.</p></div><ShieldCheck size={28} color="#52e8d1" /></div>
      <div className={styles.accessRoles}><div data-dashboard-row><span>01 / EDITOR</span><h2>Draft & prepare</h2><p>Create and edit records inside the assigned department area. Upload artwork. Cannot publish or manage accounts.</p></div><div data-dashboard-row><span>02 / PUBLISHER</span><h2>Review & go live</h2><p>Everything an editor can do in the assigned area, plus publish, unpublish and archive. Cannot manage accounts.</p></div><div data-dashboard-row><span>03 / OWNER</span><h2>Set the access</h2><p>Owner access is protected and cannot be granted from this form.</p></div></div>
      {notice && <p className={styles.noticeBar} role="status"><Check size={16} />{notice}</p>}
      {error && <p className={styles.errorBar} role="alert">{error}</p>}
      {created && <section className={styles.credentialCard} aria-labelledby="credential-title"><span className={styles.pageEyebrow}>ONE-TIME CREDENTIALS</span><h2 id="credential-title">Give them the keys.</h2><p>These credentials are only shown now. Share them through a trusted private channel. The password must be changed at first login within 24 hours.</p><dl><dt>Email</dt><dd>{created.email}</dd><dt>Temporary password</dt><dd><code>{created.password}</code></dd></dl><div className={styles.dialogActions}><button type="button" className={styles.buttonPrimary} onClick={async () => { try { await navigator.clipboard.writeText(`Sign in at /admin/login\nEmail: ${created.email}\nTemporary password: ${created.password}\nChange the password at first sign-in.`); setCopied(true); } catch { setError("Clipboard unavailable. Copy the credentials manually."); } }}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy credentials"}</button><button type="button" className={styles.buttonSecondary} onClick={() => setCreated(null)}>I saved them — dismiss</button></div></section>}
      <section className={styles.accountFormPanel} aria-labelledby="add-account-title"><div><span className={styles.collectionKicker}>INVITE A COLLABORATOR</span><h2 id="add-account-title">Create an account</h2><p>Choose a role and required department. No automatic emails are sent; you share the credentials yourself.</p></div><form onSubmit={create} className={styles.accountForm}><div className={styles.field}><label className={styles.fieldLabel} htmlFor="account-email">Email</label><input id="account-email" type="email" autoComplete="off" autoCapitalize="none" spellCheck={false} required className={styles.input} value={email} onChange={(event) => setEmail(event.target.value)} disabled={pending} /></div><div className={styles.field}><label className={styles.fieldLabel} htmlFor="account-role">Access level</label><select id="account-role" className={styles.input} value={role} onChange={(event) => setRole(event.target.value as "editor" | "publisher")} disabled={pending}><option value="editor">Editor — drafts only</option><option value="publisher">Publisher — can publish</option></select></div><div className={styles.field}><label className={styles.fieldLabel} htmlFor="account-department">Department<span aria-hidden="true" className={styles.requiredMark}>*</span></label><select id="account-department" className={styles.input} value={department} onChange={(event) => setDepartment(event.target.value as Department | "")} required disabled={pending}><option value="">Choose one</option><option value="oc">OC — Events · Hackathons</option><option value="hr">HR — Tracks · Store</option><option value="pr">PR — Partners</option></select></div><button type="submit" className={styles.buttonPrimary} disabled={pending}>{pending ? <LoaderCircle size={15} className={styles.spin} /> : <Plus size={15} />}Create account</button></form></section>
      <section className={styles.collectionPanel} aria-labelledby="accounts-title"><div className={styles.collectionHead}><div><span className={styles.collectionKicker}>ACCOUNT REGISTER</span><h2 id="accounts-title">Your content team<small>{members.length} loaded</small></h2><p>Disable access without deleting the person’s content history.</p></div><button type="button" className={styles.iconButton} onClick={() => void load()} aria-label="Refresh account list" disabled={pending}><RefreshCw size={16} className={loading ? styles.spin : ""} /></button></div><div className={styles.tableWrap}><table className={styles.contentTable}><thead><tr><th scope="col">PERSON</th><th scope="col">ROLE</th><th scope="col">DEPARTMENT AREA</th><th scope="col">STATUS</th><th scope="col">FIRST LOGIN</th><th scope="col">ACCESS</th></tr></thead><tbody>{loading ? <tr><td colSpan={6}><div className={styles.loadingRow}><LoaderCircle size={18} className={styles.spin} />Loading accounts…</div></td></tr> : members.map((member) => <tr key={member.user_id} data-dashboard-row><td><strong>{member.email}</strong></td><td>{member.role === "owner" ? <span className={styles.ownerTag}>Owner</span> : <select aria-label={`Role for ${member.email}`} className={styles.accountRoleSelect} value={member.role} onChange={(event) => void update(member, { role: event.target.value as "editor" | "publisher" })} disabled={pending}><option value="editor">Editor</option><option value="publisher">Publisher</option></select>}</td><td><span className={styles.areaTag}>{departmentAreas(member)}</span>{member.role !== "owner" && <select aria-label={`Department for ${member.email}`} className={styles.accountRoleSelect} value={member.department ?? ""} onChange={(event) => { const next = event.target.value as Department; if (next) void update(member, { department: next }); }} disabled={pending}><option value="oc">OC</option><option value="hr">HR</option><option value="pr">PR</option></select>}</td><td><span className={`${styles.statusPill} ${member.enabled ? styles.statusPublished : styles.statusArchived}`}>{member.enabled ? "Enabled" : "Disabled"}</span></td><td><span className={styles.tableDate}>{member.password_change_required ? "Password change needed" : "Ready"}</span></td><td>{member.role === "owner" ? <span className={styles.fieldHint}>Protected</span> : <><button type="button" className={styles.buttonSecondary} onClick={() => void update(member, { enabled: !member.enabled })} disabled={pending}>{member.enabled ? "Disable" : "Enable"}</button><button type="button" className={styles.buttonSecondary} onClick={() => void update(member, { resetPassword: true })} disabled={pending} aria-label={`Reset password for ${member.email}`}>Reset password</button></>}</td></tr>)}{!loading && !members.length && <tr><td colSpan={6}><div className={styles.emptyState}><UsersRound size={24} /><p>No accounts loaded.</p></div></td></tr>}</tbody></table></div><footer className={styles.tableFooter}><span>First 100 accounts · passwords are never stored in plaintext</span><span>OWNER VERIFIED</span></footer></section>
    </div></main>
  </div>;
}
