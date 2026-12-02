// Sign-out button (RF-01). It is a form with a Server Action: works even without JavaScript.
import { signOutAction } from "@/app/(public)/login/actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="min-h-10 rounded-lg px-3 text-sm font-medium text-brand-700 hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800"
      >
        Sign out
      </button>
    </form>
  );
}
