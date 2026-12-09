import { useState, type FormEvent } from 'react';
import { asset } from '../data/assets';
import type { ApiStore } from '../data/api_store';
import { Field, PasswordField } from '../shared/fields';
import { Icon, type IconName } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { ProductRows } from '../shared/product_rows';
import { AppBar, BrandMark, Button, Empty, ErrorMessage, Heading, LoadStatus, PageList } from '../shared/ui';
import { useAction } from '../shared/use_action';
import { useResource } from '../shared/use_resource';

export function Profile({ store }: { store: ApiStore }) {
  const nav = useNavigation();
  const account = store.account;
  const signOut = useAction();
  if (store.profileLoading || store.profileError) return <section className="scroll-region"><PageList width={480}>
    <Heading>Profile</Heading><LoadStatus loading={store.profileLoading} error={store.profileError}
      retry={() => void store.restoreProfile()} label="Loading profile…" />
  </PageList></section>;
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
        <ProfileRow icon="logout_rounded" onClick={() => void signOut.run(() => store.signOut())} disabled={signOut.pending} signOut>Sign out</ProfileRow>
        <ErrorMessage error={signOut.error} />
        <ProfileRow icon="admin_panel_settings_outlined" onClick={() => nav.open({ type: 'admin' })}>Admin</ProfileRow>
        <LoadStatus loading={store.shopLoading && !store.accountShop} error={store.shopError}
          retry={() => void store.refreshShop()} label="Checking shop status…" />
        {!store.accountShop && !store.shopLoading && !store.shopError && <section className="business-banner mt-5 rounded-[20px] p-4">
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

function ProfileRow({ children, icon, count = 0, signOut = false, disabled, onClick }: {
  children: string; icon: IconName; count?: number; signOut?: boolean; disabled?: boolean; onClick: () => void;
}) {
  return <button type="button" onClick={onClick} disabled={disabled} className={`profile-row ${signOut ? 'text-accent' : ''}`}>
    <Icon name={icon} size={22} /><span className="title-sm grow">{children}</span>
    {count > 0 && <span className="body-sm">{count}</span>}
    {!signOut && <Icon name="chevron_right_rounded" size={18} />}
  </button>;
}

export function Favorites({ store }: { store: ApiStore }) {
  const nav = useNavigation();
  const saved = useResource(String(store.shopperScope), () => store.refreshFavorites());
  return <><AppBar title="Favorites" back={nav.back} /><div className="scroll-region"><PageList width={480}>
    <LoadStatus loading={saved.loading && !store.favorites.length} error={saved.error} retry={saved.retry} label="Loading favorites…" />
    {store.favorites.length ? <ProductRows mode="favorites" listings={store.favorites} open={(id) => nav.open({ type: 'product', id })} />
      : !saved.loading && !saved.error && <Empty icon="favorite_border_rounded">Tap the heart on a product to save it here.</Empty>}
  </PageList></div></>;
}

export function Settings({ store }: { store: ApiStore }) {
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

export function EditProfile({ store }: { store: ApiStore }) {
  const nav = useNavigation();
  const [name, setName] = useState(store.account?.display_name ?? '');
  const save = useAction();
  return <><AppBar title="Edit profile" back={nav.back} /><div className="scroll-region"><PageList width={480}>
    <form className="grid gap-[18px]" onSubmit={(event) => {
      event.preventDefault();
      void save.run(async () => { await store.updateDisplayName(name.trim()); nav.back(); });
    }}>
      <Field name="display_name" label="Display name" value={name} change={setName} error={save.error} autoComplete="name" />
      <Button type="submit" disabled={save.pending}>Save profile</Button>
    </form>
  </PageList></div></>;
}

export function AccessForm({ store, admin = false, initialRegister = false, success }: {
  store: ApiStore; admin?: boolean; initialRegister?: boolean; success: () => void;
}) {
  const [register, setRegister] = useState(initialRegister);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const access = useAction();
  const demo = useResource(admin ? 'demo-admin' : null, (signal) => store.demoAdminAvailable(signal));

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
    void access.run(async () => {
      if (register) await store.register(email, password, name);
      else await store.signIn(email, password, admin);
      success();
    });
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
      {access.error && <div className="mt-3"><ErrorMessage error={access.error} /></div>}
      <Button type="submit" disabled={access.pending} className={admin ? 'mt-[19px]' : register ? 'mt-[52px]' : 'mt-9'}>
        {register ? 'Create account' : 'Sign in'}
      </Button>
      {demo.data && <Button variant="outline" className="mt-3" disabled={access.pending} onClick={() => {
        setErrors({});
        void access.run(async () => { await store.signInDemoAdmin(); success(); });
      }}>Use demo account</Button>}
    </form>
    {!admin && <div className="mt-3 flex flex-wrap items-center justify-center">
      <span>{register ? 'Already have an account?' : 'New to Lokalens?'}</span>
      <Button variant="text" className="px-[5px]" disabled={access.pending} onClick={switchMode}>{register ? 'Sign in' : 'Create account'}</Button>
    </div>}
  </PageList></div>;
}
