import { useEffect, useState } from "react";
import { api } from "./api.js";
import { ChangePasswordDialog } from "./auth.jsx";
import HoursEditor from "./HoursEditor.jsx";
import Icon from "./icons.jsx";
import { Field, Notice, Tabs } from "./ui.jsx";

const LOGO = `${import.meta.env.BASE_URL}nts-logo.png`;
const CONTACT_FIELDS = ["phone", "email", "website", "description"];
const FIELD_LABELS = { openingHours: "Opening hours", phone: "Phone", email: "Email", website: "Website", description: "Description" };

/**
 * What a company login sees: its own details on the XME map, with the fields it may change
 * (opening hours, phone, email, website, description). Name and address stay with NTS.
 */
export default function CompanyHome({ user, onUserChanged, onSignOut }) {
    const [company, setCompany] = useState(null);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("hours");
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState("");
    const [changingPassword, setChangingPassword] = useState(false);

    useEffect(() => {
        api.myCompany().then((data) => setCompany(data.company)).catch((err) => setError(err.message));
    }, []);

    async function save(values) {
        setSaving(true);
        setError("");
        setSaved("");
        try {
            const data = await api.updateMyCompany(company.instanceId, values);
            setCompany(data.company);
            setSaved(data.changed.length ? `Saved: ${data.changed.map((k) => FIELD_LABELS[k] ?? k).join(", ")}. The map shows it the next time it loads.` : "Nothing changed.");
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="app">
            <header className="topbar company-topbar">
                <div className="brand">
                    <img src={LOGO} alt="NTS" width="44" height="22" />
                    <span>XME</span>
                </div>
                <div className="topbar-spacer" />
                <span className="muted small topbar-user">{user.username}</span>
                <button type="button" className="btn btn-small" onClick={() => setChangingPassword(true)}>
                    <span className="wide-only">Change password</span>
                    <span className="narrow-only">Password</span>
                </button>
                <button type="button" className="btn btn-small" onClick={onSignOut}>
                    <Icon name="logout" size={14} /> Sign out
                </button>
            </header>
            <main className="company-home">
                <Notice onClose={() => setError("")}>{error}</Notice>
                {!company && !error && <p className="muted">Loading…</p>}
                {company && (
                    <>
                        <div className="page-head">
                            <div>
                                <p className="muted small">Your company on the XME map</p>
                                <h1>{company.name}</h1>
                                <p className="muted">{[company.buildingNumber && `No. ${company.buildingNumber}`, company.street].filter(Boolean).join(" · ")}</p>
                            </div>
                        </div>
                        <section className="detail-panel">
                            <Tabs
                                tabs={[{ id: "hours", label: "Opening hours" }, { id: "contact", label: "Contact details" }]}
                                active={tab}
                                onChange={(next) => {
                                    setTab(next);
                                    setSaved("");
                                }}
                            />
                            <div className="detail-body">
                                <Notice kind="info">{saved}</Notice>
                                {tab === "hours" ? (
                                    <>
                                        <p className="muted small">The map lights your building in the evening only while you are open by these hours.</p>
                                        <HoursEditor value={company.fields.openingHours} saving={saving} onSave={(openingHours) => save({ openingHours })} />
                                    </>
                                ) : (
                                    <ContactForm company={company} saving={saving} onSave={save} />
                                )}
                                <p className="muted small">Your company name and address can only be changed by NTS. Please contact NTS if they are wrong.</p>
                            </div>
                        </section>
                    </>
                )}
            </main>
            {changingPassword && (
                <ChangePasswordDialog
                    onClose={() => setChangingPassword(false)}
                    onChanged={(next) => {
                        onUserChanged(next);
                        setChangingPassword(false);
                    }}
                />
            )}
        </div>
    );
}

function ContactForm({ company, saving, onSave }) {
    const initial = Object.fromEntries(CONTACT_FIELDS.map((key) => [key, company.fields[key] ?? ""]));
    const [values, setValues] = useState(initial);
    const changed = CONTACT_FIELDS.some((key) => values[key] !== initial[key]);
    const set = (key) => (event) => setValues((v) => ({ ...v, [key]: event.target.value }));

    return (
        <form
            className="details-form"
            onSubmit={(event) => {
                event.preventDefault();
                onSave(Object.fromEntries(CONTACT_FIELDS.filter((key) => values[key] !== initial[key]).map((key) => [key, values[key]])));
            }}
        >
            <div className="form-grid">
            <Field label="Phone">{(id) => <input id={id} type="tel" value={values.phone} onChange={set("phone")} />}</Field>
            <Field label="Email">{(id) => <input id={id} type="email" value={values.email} onChange={set("email")} />}</Field>
            <Field label="Website" hint="For example https://www.example.com">{(id) => <input id={id} value={values.website} onChange={set("website")} />}</Field>
            <Field label="Description" className="span-2">
                {(id) => <textarea id={id} rows={4} value={values.description} onChange={set("description")} />}
            </Field>
            </div>
            <div className="form-actions">
                <button type="button" className="btn" disabled={!changed || saving} onClick={() => setValues(initial)}>Undo changes</button>
                <button type="submit" className="btn btn-primary" disabled={!changed || saving}>{saving ? "Saving…" : "Save"}</button>
            </div>
        </form>
    );
}
