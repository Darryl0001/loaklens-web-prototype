import { useState, type FormEvent } from 'react';
import { asset } from '../data/assets';
import type { DemoStore } from '../data/demo_store';
import { demoAccounts, demoPassword } from '../data/fixtures';
import { Field, PasswordField } from '../shared/fields';
import { Icon, type IconName } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { ProductRows } from '../shared/product_rows';
import { AppBar, BrandMark, Button, Empty, ErrorMessage, Heading, PageList, messageFrom } from '../shared/ui';

export function Profile({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  const account = store.account;
  return <section className="scroll-region">
    <PageList width={480}>
      <Heading>Profile</Heading>
      <div className="profile-account mt-4 flex items-center gap-4 border-y border-line px-[5px] py-5">
        <span className="grid size-[68px] shrink-0 place-items-center rounded-full bg-pink text-accent"><Icon name="person_outline_rounded" size={34} /></span>
        <div className="min-w-0">
          <h2 className="title-md text-[20px]">{account ? account.display_name || 'Shopper' : 'Guest shopper'}</h2>
          {account && <p className="wrap-anywhere text-muted">{account.email}</p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Button className="profile-account-button" onClick={() => account ? nav.open({ type: 'editProfile' }) : nav.open({ type: 'access', mode: 'register' })}>
              {account ? 'Edit profile' : 'Create account'}
            </Button>
            {!account && <Button variant="text" className="profile-sign-in" onClick={() => nav.open({ type: 'access', mode: 'signIn' })}>Sign in</Button>}
          </div>
        </div>
      </div>
      <ProfileRow icon="favorite_border_rounded" count={store.favorites.length} onClick={() => nav.open({ type: 'favorites' })}>Favorites</ProfileRow>
      <ProfileRow icon="settings_outlined" onClick={() => nav.open({ type: 'settings' })}>Settings</ProfileRow>
      {account && <>
        <ProfileRow icon="logout_rounded" onClick={() => store.signOut()} signOut>Sign out</ProfileRow>
        <ProfileRow icon="admin_panel_settings_outlined" onClick={() => nav.open({ type: 'admin' })}>Admin demo</ProfileRow>
        {!store.accountShop && <section className="business-banner mt-5 rounded-[20px] p-4">
          <div className="flex items-center gap-2">
            <div className="grow space-y-1.5"><h2 className="title-lg font-bold">For businesses</h2><p>Help nearby shoppers find your products.</p></div>
            <img className="business-art" src={asset('assets/account/business-storefront.png')} alt="" />
          </div>
          <Button className="mt-3 w-full" onClick={() => nav.open({ type: 'shopIntro' })}>Set up your shop</Button>
        </section>}
      </>}
    </PageList>
  </section>;
}

function ProfileRow({ children, icon, count = 0, signOut = false, onClick }: {
  children: string; icon: IconName; count?: number; signOut?: boolean; onClick: () => void;
}) {
  return <button type="button" onClick={onClick} className={`profile-row ${signOut ? 'text-accent' : ''}`}>
    <Icon name={icon} size={22} /><span className="title-sm grow">{children}</span>
    {count > 0 && <span className="body-sm">{count}</span>}
    {!signOut && <Icon name="chevron_right_rounded" size={18} />}
  </button>;
}

export function Favorites({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  return <><AppBar title="Favorites" back={nav.back} /><div className="scroll-region"><PageList width={480}>
    {store.favorites.length ? <ProductRows mode="favorites" listings={store.favorites} open={(id) => nav.open({ type: 'product', id })} />
      : <Empty icon="favorite_border_rounded">Tap the heart on a product to save it here.</Empty>}
  </PageList></div></>;
}

export function Settings({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  return <><AppBar title="Settings" back={nav.back} /><div className="scroll-region"><PageList width={480}>
    <button type="button" className="settings-row border-b border-line" onClick={() => nav.open(store.account ? { type: 'editProfile' } : { type: 'access', mode: 'signIn' })}>
      <Icon name="person_outline_rounded" /><span className="grow"><span className="body-lg block">Account</span><span className="body-sm text-muted">{store.account?.email ?? 'Guest shopper'}</span></span>
      <Icon name="chevron_right_rounded" />
    </button>
    <button type="button" className="settings-row" onClick={() => nav.open({ type: 'about' })}>
      <Icon name="info_outline_rounded" /><span className="body-lg grow">About Lokalens</span><Icon name="chevron_right_rounded" />
    </button>
  </PageList></div></>;
}

export function About() {
  const nav = useNavigation();
  return <section className="about-dialog" aria-label="About Lokalens">
    <h2 className="title-lg">Lokalens</h2>
    <p className="mt-4">Discover products from nearby shops.</p>
    <Button variant="text" className="mt-3 self-end" onClick={nav.back}>Close</Button>
  </section>;
}

export function EditProfile({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  const [name, setName] = useState(store.account?.display_name ?? '');
  const [error, setError] = useState('');
  return <><AppBar title="Edit profile" back={nav.back} /><div className="scroll-region"><PageList width={480}>
    <form className="grid gap-[18px]" onSubmit={(event) => {
      event.preventDefault();
      try { store.updateDisplayName(name); nav.back(); }
      catch (failure) { setError(messageFrom(failure)); }
    }}>
      <Field name="display_name" label="Display name" value={name} change={setName} error={error} autoComplete="name" />
      <Button type="submit">Save profile</Button>
    </form>
  </PageList></div></>;
}

export function AccessForm({ store, admin = false, initialRegister = false, success }: {
  store: DemoStore; admin?: boolean; initialRegister?: boolean; success: () => void;
}) {
  const [register, setRegister] = useState(initialRegister);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problems: Record<string, string> = {};
    if (register && !name.trim()) problems.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) problems.email = 'Enter a valid email address.';
    if (!password) problems.password = 'Enter your password.';
    else if (register && password.length < 8) problems.password = 'Use at least 8 characters.';
    if (register && !confirmation) problems.confirmation = 'Confirm your password.';
    else if (register && confirmation !== password) problems.confirmation = 'Passwords do not match.';
    setErrors(problems);
    if (Object.keys(problems).length) return;
    try {
      if (register) store.register(email, password, name);
      else store.signIn(email, password, admin);
      success();
    } catch (error) {
      setErrors({ form: messageFrom(error) });
    }
  }

  function switchMode() {
    setRegister(!register);
    setPassword('');
    setConfirmation('');
    setErrors({});
  }

  return <div className="scroll-region"><PageList width={470}>
    {admin ? <div className="mb-6">
      <div className="admin-brand mb-3.5"><BrandMark /></div>
      <Heading subtitle="Review shops and moderate listings.">Admin sign-in</Heading>
    </div> : <h1 className="mb-[38px] text-center">{register ? 'Create your account' : 'Sign in to Lokalens'}</h1>}
    <form className="flex flex-col" onSubmit={submit} noValidate>
      {register && <div className="mb-[18px]"><Field label="Full name" name="name" value={name} change={setName} error={errors.name} autoComplete="name" /></div>}
      <div className={admin ? 'mb-[13px]' : register ? 'mb-[18px]' : 'mb-6'}>
        <Field label="Email address" name="email" type="email" value={email} change={setEmail} error={errors.email} autoComplete="email" />
      </div>
      <PasswordField key={String(register)} label="Password" name="password" value={password} change={setPassword}
        error={errors.password} autoComplete={register ? 'new-password' : 'current-password'} />
      {register && <div className="mt-[18px]"><PasswordField label="Confirm password" name="confirmation" value={confirmation}
        change={setConfirmation} error={errors.confirmation} autoComplete="new-password" confirmation /></div>}
      {errors.form && <div className="mt-3"><ErrorMessage error={errors.form} /></div>}
      <Button type="submit" className={admin ? 'mt-[19px]' : register ? 'mt-[52px]' : 'mt-9'}>{register ? 'Create account' : 'Sign in'}</Button>
      {!register && <Button variant="text" onClick={() => {
        setEmail(demoAccounts.find((account) => account.id === (admin ? 4 : 5))!.email);
        setPassword(demoPassword);
        setErrors({});
      }}>Use demo account</Button>}
    </form>
    {!admin && <div className="mt-3 flex flex-wrap items-center justify-center">
      <span>{register ? 'Already have an account?' : 'New to Lokalens?'}</span>
      <Button variant="text" className="px-[5px]" onClick={switchMode}>{register ? 'Sign in' : 'Create account'}</Button>
    </div>}
  </PageList></div>;
}
