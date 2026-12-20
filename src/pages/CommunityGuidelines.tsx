import { Link } from "react-router-dom";
import PublicLegalLayout, { LegalSection } from "@/components/PublicLegalLayout";

const listClass = "list-disc pl-5 space-y-2";

export default function CommunityGuidelines() {
  return (
    <PublicLegalLayout
      title="Community Guidelines"
      description="Play hard, create boldly and treat people with respect. These rules apply across U⚡️Sportz, including profiles, posts, messages, podcasts, live streams, games, recruiting and the marketplace."
    >
      <LegalSection title="Keep the community safe and respectful">
        <p>Everyone should be able to enjoy the game without being targeted or degraded. Do not post, send or encourage:</p>
        <ul className={listClass}>
          <li>Bullying, harassment, threats, hate speech or discrimination.</li>
          <li>Sexual exploitation, grooming, or sexual content involving anyone under 18.</li>
          <li>Graphic violence, dangerous challenges or instructions likely to cause serious harm.</li>
          <li>Impersonation, coordinated attacks or content meant to humiliate another person.</li>
        </ul>
        <p>If someone is in immediate danger, contact local emergency services first. Do not wait for an email response from us.</p>
      </LegalSection>

      <LegalSection title="Protect young athletes">
        <ul className={listClass}>
          <li>You must be at least 10 years old to hold an account, and the date of birth you provide must be accurate.</li>
          <li>Anyone of any age needs an accepted friend request before sending a direct message to a member under 18.</li>
          <li>Coaches and recruiters follow the same messaging rule. Do not use comments, marketplace chats or another feature to bypass it.</li>
          <li>Never ask a young member for sexual images, secrecy, off-platform contact or a private meeting.</li>
          <li>Do not publish a young athlete&apos;s home address, school schedule, live location or other sensitive details.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Share honestly and respect ownership">
        <ul className={listClass}>
          <li>Post content you created or have permission to use, including footage, music, podcast audio, artwork, skins and game files.</li>
          <li>Do not fake recruiting statistics, achievements, identity, affiliations or endorsements.</li>
          <li>Do not use edits, AI tools or captions to deceive, defraud or seriously mislead others.</li>
          <li>Giving credit does not replace permission. Use the <Link to="/copyright" className="text-primary underline">copyright process</Link> for ownership concerns.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Compete fairly">
        <p>Do not cheat, exploit bugs, manipulate scores or achievements, buy or sell accounts, harass other players, or use games for gambling or prize wagering. Report a security problem privately instead of exploiting it.</p>
      </LegalSection>

      <LegalSection title="Buy and sell responsibly">
        <p>The marketplace is for buying and selling sports memorabilia and related permitted items locally, with arrangements made in person. It does not provide shipping or in-app checkout.</p>
        <ul className={listClass}>
          <li>Describe condition, authenticity and price accurately. Counterfeit, stolen and illegal items are prohibited.</li>
          <li>Do not use listings for scams, spam, unrelated services or deceptive external payment requests.</li>
          <li>Meet in a safe public place. Young members should involve a parent or guardian.</li>
          <li>Listing moderation is not authentication, and we do not guarantee a buyer, seller or item.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Respect privacy and security">
        <ul className={listClass}>
          <li>Do not reveal another person&apos;s private information without permission.</li>
          <li>Do not collect member data, scrape the service or access another person&apos;s account.</li>
          <li>Never ask for passwords, full payment-card numbers or full bank account numbers.</li>
          <li>Do not post malware, phishing links, spam, fake giveaways or fraudulent payment requests.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Reporting, blocking and enforcement">
        <p>Use the in-app report and block tools when available. If you cannot use them or need to follow up, contact <a href="mailto:support@usportz.com" className="text-primary underline">support@usportz.com</a> with the relevant username, content link and a description of what happened.</p>
        <p>We may review reported activity and, depending on the circumstances, remove content, limit features, suspend an account or end access. Serious or repeated violations may lead to stronger action. A report does not guarantee a particular outcome.</p>
        <p>These guidelines work together with our <Link to="/terms" className="text-primary underline">Terms of Service</Link> and <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>.</p>
      </LegalSection>
    </PublicLegalLayout>
  );
}
