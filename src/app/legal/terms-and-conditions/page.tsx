import { permanentRedirect } from 'next/navigation';

/** Round 9, Part 4: the terms and conditions moved to /terms-and-conditions; old links keep working. */
export default function LegacyTermsAndConditionsPage() {
  permanentRedirect('/terms-and-conditions');
}
