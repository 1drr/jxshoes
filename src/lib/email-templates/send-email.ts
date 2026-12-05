import * as React from 'react'
import { render } from '@react-email/render'
import { TEMPLATES } from './registry'
import { DEFAULT_BRAND_NAME, siteUrl } from '@/lib/brand-defaults'

// Server-only module. Never import from client components.
//
// Provider-agnostic email transport. The managed mail API the engine was
// scaffolded with has been removed along with its dependency; the replacement
// provider (Cloudflare Email Sending vs an external SMTP/API provider) is an
// open owner decision tracked in docs/agent/OWNER_INPUTS.md — G2 wires the
// real provider here behind the same MailTransport interface.
//
// Until a provider is configured, sending fails fast with a clean
// MailNotConfiguredError that calling routes translate into a 503 response,
// mirroring the SMS route's "key absent" behavior. A "log" transport is
// available for local development (MAIL_TRANSPORT=log): it renders the
// template and records it to the server log without any network I/O.

export class MailNotConfiguredError extends Error {
  constructor() {
    super('Email delivery is not configured (no mail transport provider).')
    this.name = 'MailNotConfiguredError'
  }
}

export type SendTemplateEmailResult =
  | { sent: true }
  | { sent: false; reason: 'recipient_suppressed' }

interface OutboundEmail {
  to: string
  fromName: string
  fromAddress: string
  subject: string
  html: string
  text: string
  label: string
  idempotencyKey: string
  replyTo?: string
}

interface MailTransport {
  send(email: OutboundEmail): Promise<SendTemplateEmailResult>
}

const FROM_NAME = DEFAULT_BRAND_NAME
const FROM_ADDRESS = `noreply@${siteUrl().replace(/^https?:\/\//, '')}`

/** No provider configured: every send fails fast with a clean error. */
class NotConfiguredTransport implements MailTransport {
  async send(): Promise<SendTemplateEmailResult> {
    throw new MailNotConfiguredError()
  }
}

/** Local development transport: renders the email and logs it, no I/O. */
class LogTransport implements MailTransport {
  async send(email: OutboundEmail): Promise<SendTemplateEmailResult> {
    console.info(
      `[mail:log] "${email.subject}" → ${email.to} (${email.label}, key ${email.idempotencyKey}, ${email.html.length} bytes html)`
    )
    return { sent: true }
  }
}

class QueuedTransport implements MailTransport {
  /**
   * G2-7 queue transport: enqueues the rendered message on EMAIL_QUEUE and
   * lets the ops Worker consumer pick a provider (Cloudflare Email Service
   * send binding, generic HTTP provider, or log-only). Idempotency: a KV
   * marker per idempotency key prevents duplicate enqueues for retries.
   */
  async send(email: OutboundEmail): Promise<SendTemplateEmailResult> {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare')
    const { env } = getCloudflareContext() as unknown as {
      env?: { EMAIL_QUEUE?: { send: (body: unknown) => Promise<void> }; CONFIG_CACHE?: KVNamespaceLike }
    }
    if (!env?.EMAIL_QUEUE) throw new MailNotConfiguredError()
    const kv = env.CONFIG_CACHE
    if (kv) {
      const marker = `email-sent:${email.idempotencyKey}`
      const existing = await kv.get(marker)
      if (existing) return { sent: false, reason: 'recipient_suppressed' }
      await kv.put(marker, new Date().toISOString(), { expirationTtl: 7 * 24 * 3600 })
    }
    await env.EMAIL_QUEUE.send({
      kind: 'email',
      to: email.to,
      fromName: email.fromName,
      fromAddress: email.fromAddress,
      subject: email.subject,
      html: email.html,
      text: email.text,
      label: email.label,
      idempotencyKey: email.idempotencyKey,
      ...(email.replyTo ? { replyTo: email.replyTo } : {}),
    })
    return { sent: true }
  }
}

type KVNamespaceLike = {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

function createTransport(): MailTransport {
  switch (process.env['MAIL_TRANSPORT']) {
    case 'log':
      return new LogTransport()
    // G2-7: queue-backed delivery (ops Worker consumer + providers).
    case 'queue':
      return new QueuedTransport()
    default:
      return new NotConfiguredTransport()
  }
}

export interface SendTemplateEmailOptions {
  templateData?: Record<string, any>
  /** Dedupes retries of the same logical send; defaults to a random UUID (no dedupe). */
  idempotencyKey?: string
  replyTo?: string
}

/**
 * Renders a registered template and hands it to the configured transport.
 * A suppressed recipient is an expected outcome ({ sent: false }); a missing
 * provider throws MailNotConfiguredError; any other transport failure
 * propagates to the caller.
 */
export async function sendTemplateEmail(
  templateName: string,
  to: string,
  options: SendTemplateEmailOptions = {}
): Promise<SendTemplateEmailResult> {
  const template = TEMPLATES[templateName]
  if (!template) {
    throw new Error(
      `Template '${templateName}' not found. Available: ${Object.keys(TEMPLATES).join(', ')}`
    )
  }

  // Template-level `to` takes precedence — notification templates always
  // send to their fixed address.
  const recipient = template.to || to
  if (!recipient) {
    throw new Error('Recipient is required (the template defines no fixed recipient)')
  }

  const templateData = options.templateData ?? {}
  const element = React.createElement(template.component, templateData)
  const html = await render(element)
  const text = await render(element, { plainText: true })
  const subject =
    typeof template.subject === 'function'
      ? template.subject(templateData)
      : template.subject

  return createTransport().send({
    to: recipient,
    fromName: FROM_NAME,
    fromAddress: FROM_ADDRESS,
    subject,
    html,
    text,
    label: templateName,
    idempotencyKey: options.idempotencyKey || crypto.randomUUID(),
    ...(options.replyTo ? { replyTo: options.replyTo } : {}),
  })
}
