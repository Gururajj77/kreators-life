import { birthDateProblem, passwordProblem, PHONE_PICK_HINT, phoneProblem } from '@kreators/shared';
import { useState } from 'react';
import { todayLocal } from '../lib/date';
import { FIELD } from '../lib/ui';
import { PasswordField } from './AccountForm';
import { ChatActions } from './Chat';
import { PhoneField } from './PhoneField';
import { TermsBox } from './TermsBox';

/**
 * The account, made inside a conversation: the same fields and rules as the sign-up page. The strategy session keeps it for a
 * device account that opens Pillars; the setup chat uses the two smaller cards in AccountForm.tsx. Its own file, so it loads with the session.
 */
export function AccountForm({ initialName, initial, onSend }: { initialName: string; initial?: Record<string, string>; onSend: (value: Record<string, string>, label: string) => void }) {
  // After a failed send the card comes back with what was typed, never the password or the terms tick.
  const [v, setV] = useState({ name: initialName, email: initial?.email ?? '', password: '', confirm: '', phone: initial?.phone ?? '', birthDate: initial?.birthDate ?? '' });
  const [agree, setAgree] = useState(false);
  const weak = v.password ? passwordProblem(v.password, v.email) : null;
  const mismatch = v.confirm.length > 0 && v.confirm !== v.password;
  const badPhone = v.phone ? phoneProblem(v.phone) : null;
  const badBirth = v.birthDate ? birthDateProblem(v.birthDate, todayLocal()) : null;
  const ready = v.email.includes('@') && v.password.length > 0 && !weak && v.confirm === v.password && v.phone.length > 0 && !badPhone && v.birthDate.length > 0 && !badBirth && agree;
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const hint = (t: string | null) => (t ? <span className="mt-xs block text-caption text-ink-soft">{t}</span> : null);
  // A real form, like the two cards in AccountForm.tsx: Enter or the keyboard's Go sends it once every field passes.
  return (
    <form
      className="rounded-tile bg-card p-sm shadow-toy-soft"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSend({ name: v.name.trim(), email: v.email.trim(), password: v.password, phone: v.phone.trim(), birthDate: v.birthDate, acceptTerms: 'yes' }, `Account made for ${v.email.trim()}`);
      }}
    >
      <div className="grid gap-xs md:grid-cols-2">
        <label className="block">
          <span className="block text-subhead font-semibold">What should we call you?</span>
          <input value={v.name} onChange={set('name')} maxLength={40} autoComplete="nickname" className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Email</span>
          <input type="email" value={v.email} onChange={set('email')} autoComplete="email" maxLength={254} className={FIELD} />
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Password</span>
          <PasswordField value={v.password} onChange={set('password')} what="password" />
          {hint(weak ?? 'Eight characters or more. Not your email, not one from the usual guess lists.')}
        </label>
        <label className="block">
          <span className="block text-subhead font-semibold">Password, once more</span>
          <PasswordField value={v.confirm} onChange={set('confirm')} what="repeated password" />
          {hint(mismatch ? 'The two do not match yet.' : null)}
        </label>
        <PhoneField value={v.phone} onChange={(phone) => setV((x) => ({ ...x, phone }))} hint={badPhone ?? PHONE_PICK_HINT} />
        <label className="block">
          <span className="block text-subhead font-semibold">Date of birth</span>
          <input type="date" value={v.birthDate} onChange={set('birthDate')} autoComplete="bday" max={todayLocal()} className={FIELD} />
          {hint(badBirth ?? 'Eighteen or over. Never shown to anyone.')}
        </label>
      </div>
      <TermsBox checked={agree} onChange={setAgree} />
      <ChatActions full next="Make my account" ready={ready} submit />
    </form>
  );
}
