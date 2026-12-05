import React from 'react'
import { Body, Container, Head, Heading, Hr, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { DEFAULT_BRAND_NAME, siteUrl } from '@/lib/brand-defaults'

interface Item { name: string; size?: string | null; quantity: number; price: number }
interface Props {
  name?: string
  orderNumber?: number | string
  items?: Item[]
  subtotal?: number
  delivery?: number
  total?: number
  address?: string
}

const tk = (n?: number) => `BDT ${Number(n ?? 0).toLocaleString('en-US')}`

const OrderPlaced = ({ name, orderNumber, items = [], subtotal, delivery, total, address }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{`Your ${DEFAULT_BRAND_NAME} order #${orderNumber ?? ''} has been received`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>{DEFAULT_BRAND_NAME}</Text>
        <Heading style={h1}>Thanks for your order{name ? `, ${name}` : ''}!</Heading>
        <Text style={text}>We received order <b>#{orderNumber}</b>. Pay the delivery charge by bKash; the rest is cash on delivery. We'll confirm once the payment is verified.</Text>
        <Section style={box}>
          {items.map((i, k) => (
            <Text key={k} style={row}>{i.name}{i.size ? ` (${i.size})` : ''} × {i.quantity} — {tk(i.price * i.quantity)}</Text>
          ))}
          <Hr style={hr} />
          <Text style={row}>Subtotal: {tk(subtotal)}</Text>
          <Text style={row}>Delivery: {tk(delivery)}</Text>
          <Text style={{ ...row, fontWeight: 700 }}>Total: {tk(total)}</Text>
        </Section>
        {address ? <Text style={text}>Delivering to: {address}</Text> : null}
        <Text style={muted}>Track your order anytime at {siteUrl('track-order')} with your order number and phone.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: OrderPlaced,
  subject: (d: Record<string, any>) => `${DEFAULT_BRAND_NAME} order #${d['orderNumber'] ?? ''} received`,
  displayName: 'Order placed',
  previewData: { name: 'Rahim', orderNumber: 1007, items: [{ name: 'Deep Teal Classic Tee', size: 'L', quantity: 2, price: 650 }], subtotal: 1300, delivery: 60, total: 1360, address: 'Mirpur, Dhaka' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Manrope, Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px' }
const brand = { color: '#00333D', fontSize: '22px', fontWeight: 800, letterSpacing: '2px', margin: 0 }
const h1 = { color: '#00333D', fontSize: '24px', margin: '16px 0' }
const text = { color: '#1f2937', fontSize: '15px', lineHeight: '22px' }
const box = { backgroundColor: '#E6FFFF', borderRadius: '8px', padding: '12px 16px' }
const row = { color: '#00333D', fontSize: '14px', margin: '4px 0' }
const hr = { borderColor: '#b3e6e6', margin: '8px 0' }
const muted = { color: '#6b7280', fontSize: '13px' }
