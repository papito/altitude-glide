import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, type TextInputInstance, View } from 'react-native';
import { plural } from '@/a11y';
import { logIn, session } from '@/session/session';
import { useTheme } from '@/theme';
import { Action, Field, Form, Header, Para, Problem, ReportLink, TextLink } from './parts';

function span(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return [minutes > 0 && plural(minutes, 'minute'), seconds % 60 > 0 && plural(seconds % 60, 'second')].filter(Boolean).join(' and ');
}

/** PROTOTYPE. `changing` logs in at a new address from the account sheet. Nothing changes until that login succeeds. */
export function LoginScreen({ changing = false }: { changing?: boolean }) {
  const theme = useTheme();
  const { address: asked } = useLocalSearchParams<{ address?: string }>();
  const saved = session.use((s) => s.address);
  const stillListed = session.use((s) => s.stillListed);
  const address = changing ? asked : saved;
  const [login, setLogin] = useState(session.get().login);
  const [password, setPassword] = useState('');
  const passwordField = useRef<TextInputInstance>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  // Altitude counts wrong passwords for each login name, so the wait holds for the name that got it.
  const [wait, setWait] = useState({ name: '', until: 0 });
  const [now, setNow] = useState(Date.now);
  const name = login.trim().toLowerCase();
  const left = wait.name === name ? Math.ceil((wait.until - now) / 1000) : 0;
  const ready = Boolean(address && name && password) && left <= 0;

  useEffect(() => {
    if (left <= 0) return;
    const tick = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(tick);
  }, [left, now]);

  const submit = async () => {
    if (!address || !ready) return;
    setBusy(true);
    setFailure('');
    const answer = await logIn(address, login.trim(), password);
    setBusy(false);
    if (answer.ok) {
      if (changing) router.dismissTo('/account');
      return;
    }
    if (answer.code === 'too_many_attempts') {
      setNow(Date.now());
      return setWait({ name, until: Date.now() + answer.body.retryAfterSeconds * 1000 });
    }
    if (answer.code === 'login_failed') setPassword('');
    setFailure(answer.code === 'login_failed' ? 'Wrong email, username or password' : answer.code === 'no_answer' ? 'Can’t reach this server' : (answer.body?.error ?? 'Altitude couldn’t log you in'));
  };

  return (
    <Form>
      <Header title="Log in" changing={changing} />
      {stillListed && !changing && <Para>You are logged out. Altitude still lists this device until you end its session in the web app, or until 90 days pass.</Para>}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ color: theme.dim, fontSize: 14 }}>Server address</Text>
          <Text selectable style={{ color: theme.text, fontSize: 17 }}>{address ?? 'None yet'}</Text>
        </View>
        {!changing && <TextLink title="Change" onPress={() => router.dismissTo('/address')} />}
      </View>
      <Field label="Email or username" value={login} onChangeText={setLogin} editable={!busy} inputMode="email" autoComplete="username" textContentType="username"
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordField.current?.focus()} />
      <Field ref={passwordField} label="Password" value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoComplete="current-password" textContentType="password"
        returnKeyType="go" onSubmitEditing={submit} />
      <Action title={busy ? 'Logging in…' : 'Log in'} onPress={submit} busy={busy} disabled={!ready} />
      {left > 0 && <Problem title="Too many wrong passwords">{`Try again in ${span(left)}.`}</Problem>}
      {left <= 0 && failure !== '' && <Problem title={failure} />}
      <ReportLink />
    </Form>
  );
}
