import { permanentRedirect } from 'next/navigation';

/** Round 9, Part 4: the privacy policy moved to /privacy-policy; old links keep working. */
export default function LegacyPrivacyPolicyPage() {
  permanentRedirect('/privacy-policy');
}
