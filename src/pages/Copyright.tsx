import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import PublicLegalLayout, { LegalSection } from "@/components/PublicLegalLayout";

const listClass = "list-disc pl-5 space-y-2";

export default function Copyright() {
  return (
    <PublicLegalLayout
      title="Copyright & content removal"
      description="Ask us to review content that you believe infringes your copyright, or respond if your content was removed or restricted because of a copyright complaint."
    >
      <LegalSection title="Before you send a notice">
        <p>Only the copyright owner or someone authorized to act for the owner should submit a copyright notice. This process covers videos, images, music, podcast audio, artwork, skins, game files and other protected material.</p>
        <p>For harassment, impersonation, privacy or other non-copyright concerns, use the in-app report tool or visit <Link to="/support" className="text-primary underline">Support</Link>.</p>
      </LegalSection>

      <LegalSection title="Send a copyright notice">
        <p>Email <a href="mailto:support@usportz.com?subject=Copyright%20notice" className="text-primary underline">support@usportz.com</a> with the subject “Copyright notice” and include all of the following:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>The copyrighted work you believe was used, with enough detail to identify it.</li>
          <li>The exact U⚡️Sportz page, post, episode, listing or other location of the material. A link or clear screenshot helps.</li>
          <li>Your name, email address and other contact information you want us to use.</li>
          <li>A statement that you have a good-faith belief that the use is not authorized by the copyright owner, its agent or the law.</li>
          <li>A statement, under penalty of perjury, that the information is accurate and that you are the owner or authorized to act for the owner.</li>
          <li>Your physical or electronic signature. Typing your full legal name can serve as an electronic signature.</li>
        </ol>
        <Button asChild className="mt-2">
          <a href="mailto:support@usportz.com?subject=Copyright%20notice">Start a copyright notice</a>
        </Button>
      </LegalSection>

      <LegalSection title="What happens after a notice">
        <p>We may review the information, remove or restrict the material, and notify the member who posted it. We may share the notice and your contact information with that member so they can respond. Incomplete notices may require more information before we can act.</p>
        <p>Do not knowingly make a false copyright claim. Submitting misleading or bad-faith notices may have legal consequences and may lead to account action.</p>
      </LegalSection>

      <LegalSection title="Respond with a counter-notice">
        <p>If your content was removed or restricted because of a mistake or misidentification, email <a href="mailto:support@usportz.com?subject=Copyright%20counter-notice" className="text-primary underline">support@usportz.com</a> with the subject “Copyright counter-notice” and include:</p>
        <ul className={listClass}>
          <li>The material that was removed or restricted and where it appeared before the action.</li>
          <li>Your name, address, telephone number and email address.</li>
          <li>A statement, under penalty of perjury, that you have a good-faith belief the material was removed or disabled because of mistake or misidentification.</li>
          <li>For a DMCA counter-notice, a statement consenting to the jurisdiction of the Federal District Court for your address, or the judicial district where U⚡️Sportz is located if you are outside the United States, and that you will accept service of process from the person who sent the original notice.</li>
          <li>Your physical or electronic signature.</li>
        </ul>
        <p>We may forward a counter-notice to the original complainant. Restoration is not automatic and may depend on the response and applicable law.</p>
        <Button variant="outline" asChild className="mt-2">
          <a href="mailto:support@usportz.com?subject=Copyright%20counter-notice">Start a counter-notice</a>
        </Button>
      </LegalSection>

      <LegalSection title="Repeat infringement and permissions">
        <p>We may restrict or terminate access for members who repeatedly infringe other people&apos;s rights. If you want to use someone else&apos;s content, get permission first; crediting the creator alone may not be enough.</p>
        <p>This page provides a contact and review process, not legal advice. It does not identify a registered DMCA agent. If you are unsure about your rights or obligations, consult a qualified lawyer.</p>
      </LegalSection>
    </PublicLegalLayout>
  );
}
