import { Mail } from 'lucide-react'
import type { FormEvent } from 'react'

export default function ContactForm({ email }: { email: string }) {
  function openDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = event.currentTarget
    const fields = new FormData(form)
    const name = String(fields.get('name')).trim()
    const message = String(fields.get('message')).trim()

    if (!message) {
      const field = form.elements.namedItem('message') as HTMLTextAreaElement
      field.setCustomValidity('Enter a message.')
      field.reportValidity()
      return
    }

    const subject = name ? `Portfolio inquiry from ${name}` : 'Portfolio inquiry'
    const body = message.replace(/\r?\n/g, '\r\n')
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <form aria-label="Contact form" onSubmit={openDraft} className="grid min-w-0 gap-3 text-sm">
      <label className="grid gap-1.5 font-medium">
        <span>Name <span className="font-normal text-[var(--muted)]">(optional)</span></span>
        <input name="name" autoComplete="name" maxLength={80} className="contact-field" />
      </label>
      <label className="grid gap-1.5 font-medium">
        Message
        <textarea
          name="message"
          required
          rows={4}
          maxLength={1500}
          onInput={(event) => event.currentTarget.setCustomValidity('')}
          className="contact-field resize-y"
        />
      </label>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button type="submit" aria-describedby="contact-draft-hint" className="portfolio-action">
          <Mail size={16} aria-hidden="true" />
          Open email draft
        </button>
        <p id="contact-draft-hint" className="text-xs text-[var(--muted)]">Your email app opens the draft for you to send.</p>
      </div>
    </form>
  )
}
