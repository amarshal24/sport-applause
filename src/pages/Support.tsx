import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublicLegalLayout, { LegalSection } from "@/components/PublicLegalLayout";

export default function Support() {
  return (
    <PublicLegalLayout
      title="Support & contact"
      description="Get help with your U⚡️Sportz account, safety, purchases, content or app features. Support is currently available by email."
    >
      <section className="rounded-lg border border-border bg-card p-6 sm:p-8">
        <Mail className="h-7 w-7 text-secondary mb-4" aria-hidden="true" />
        <h2 className="text-2xl font-semibold">Email the support team</h2>
        <p className="text-muted-foreground mt-3 leading-relaxed">Tell us what happened and which part of the app you were using. Please do not send a password, full payment-card number or full bank account number.</p>
        <Button asChild className="mt-6">
          <a href="mailto:support@usportz.com?subject=U%E2%9A%A1%EF%B8%8FSportz%20support"><Mail />Email support@usportz.com</a>
        </Button>
      </section>

      <LegalSection title="What to include">
        <ul className="list-disc pl-5 space-y-2">
          <li>Your username and the email address on the account, if you have one.</li>
          <li>The page or feature involved and a clear description of the problem.</li>
          <li>The approximate date and time, plus any error message you saw.</li>
          <li>A screenshot or screen recording when it helps, with private information covered.</li>
          <li>For a purchase or payout question, the receipt, transaction or payout reference.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Quick help">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border p-5">
            <h3 className="font-semibold text-foreground">Password and account access</h3>
            <p className="text-sm mt-2">Use the password reset screen if you cannot sign in. To delete an account, open the signed-in account menu and choose Delete account.</p>
            <Button variant="link" asChild className="px-0 mt-2"><Link to="/reset-password">Reset a password</Link></Button>
          </div>
          <div className="rounded-lg border border-border p-5">
            <h3 className="font-semibold text-foreground">Email preferences</h3>
            <p className="text-sm mt-2">Open your private unsubscribe link to stop newsletters, event emails or all public updates.</p>
            <Button variant="link" asChild className="px-0 mt-2"><Link to="/unsubscribe">Manage email preferences</Link></Button>
          </div>
          <div className="rounded-lg border border-border p-5">
            <h3 className="font-semibold text-foreground">Safety and conduct</h3>
            <p className="text-sm mt-2">Read the community rules and use the in-app report or block tools when available.</p>
            <Button variant="link" asChild className="px-0 mt-2"><Link to="/community-guidelines">Read Community Guidelines</Link></Button>
          </div>
          <div className="rounded-lg border border-border p-5">
            <h3 className="font-semibold text-foreground">Content ownership</h3>
            <p className="text-sm mt-2">Use the copyright process to request review of content or challenge a removal.</p>
            <Button variant="link" asChild className="px-0 mt-2"><Link to="/copyright">Open the copyright process</Link></Button>
          </div>
        </div>
      </LegalSection>

      <LegalSection title="Safety reports">
        <p>For harassment, threats, impersonation, underage safety or other harmful conduct, report the content or account in the app when possible and block the account. If you cannot do that, email us with the username, content link and relevant details.</p>
        <p>If anyone is in immediate danger, contact local emergency services. U⚡️Sportz support email is not an emergency service.</p>
      </LegalSection>

      <LegalSection title="Purchases, payouts and marketplace">
        <p>For FX, skins, podcasts, games, subscriptions or creator payouts, include the relevant receipt or reference. Never send complete card or bank details. Payment and payout reviews may require us to check the transaction record before we can respond.</p>
        <p>The marketplace is peer-to-peer for local, in-person sports memorabilia transactions. It has no shipping or in-app checkout. Read the <Link to="/community-guidelines" className="text-primary underline">marketplace rules</Link> before arranging a meeting.</p>
      </LegalSection>

      <LegalSection title="Other policies">
        <p>You can also review our <Link to="/terms" className="text-primary underline">Terms of Service</Link> and <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>. For general questions, email <a href="mailto:support@usportz.com" className="text-primary underline">support@usportz.com</a>.</p>
      </LegalSection>
    </PublicLegalLayout>
  );
}
