import { signOut } from "./giris/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className="font-medium text-emerald-700 hover:underline">
        Çıkış
      </button>
    </form>
  );
}
