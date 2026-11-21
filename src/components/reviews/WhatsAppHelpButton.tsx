const HELP_TEXT = 'Hello, I need help with my review link.';

/** A green WhatsApp pill to the team, with a prefilled message about the review link. */
export function WhatsAppHelpButton({ whatsappUrl }: { whatsappUrl: string }) {
  return (
    <a
      href={`${whatsappUrl}?text=${encodeURIComponent(HELP_TEXT)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-6 py-3 text-15 font-bold text-[#073B1F] shadow-[0_14px_28px_-16px_rgba(37,211,102,0.9)] outline-none transition-[filter,transform] duration-200 hover:-translate-y-0.5 hover:brightness-95 focus-visible:ring-2 focus-visible:ring-enquiry-ink focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <svg viewBox="0 0 32 32" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.4L3 29l6.8-1.7c1.9 1 4 1.6 6.2 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3zm7.3 18.2c-.3.9-1.8 1.7-2.5 1.8-.6.1-1.4.1-2.3-.2-3.6-1.2-6-4.7-6.2-4.9-.2-.3-1.5-2-1.5-3.9s1-2.8 1.3-3.2c.3-.4.7-.5 1-.5h.7c.2 0 .5 0 .8.6l1 2.4c.1.2.1.4 0 .6l-.4.7c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 1.7 1.3 2 1.4.2.1.4.1.6-.1l.9-1c.2-.2.4-.2.6-.1l2.3 1.1c.3.2.5.3.5.5.1.2.1.9-.4 1.6z" />
      </svg>
      Message us on WhatsApp
    </a>
  );
}
