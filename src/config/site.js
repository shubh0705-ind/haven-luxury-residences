const env = import.meta.env

const clean = value => typeof value === 'string' ? value.trim() : ''

function safeExternalUrl(value) {
  const candidate = clean(value)
  if (!candidate) return ''
  try {
    const url = new URL(candidate)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function safeEmail(value) {
  const candidate = clean(value)
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(candidate) ? candidate : ''
}

function safeAssetPath(value) {
  const candidate = clean(value)
  return candidate.startsWith('/') && !candidate.startsWith('//') ? candidate : ''
}

function safePhone(value) {
  return clean(value).replace(/[^\d+]/g, '').slice(0, 24)
}

function safeWhatsApp(value) {
  return clean(value).replace(/\D/g, '').slice(0, 20)
}

export const siteConfig = {
  name: clean(env.VITE_SITE_NAME) || 'HAVEN',
  area: clean(env.VITE_PROPERTY_AREA) || 'Goa, India',
  address: clean(env.VITE_PROPERTY_ADDRESS),
  mapUrl: safeExternalUrl(env.VITE_PROPERTY_MAP_URL),
  logoUrl: safeAssetPath(env.VITE_BRAND_LOGO_URL),
  contact: {
    email: safeEmail(env.VITE_CONTACT_EMAIL),
    phone: safePhone(env.VITE_CONTACT_PHONE),
    whatsapp: safeWhatsApp(env.VITE_WHATSAPP_NUMBER),
    instagram: safeExternalUrl(env.VITE_INSTAGRAM_URL)
  },
  privacy: {
    controller: clean(env.VITE_PRIVACY_CONTROLLER),
    contactEmail: safeEmail(env.VITE_PRIVACY_CONTACT_EMAIL),
    retention: clean(env.VITE_DATA_RETENTION_PERIOD),
    approved: env.VITE_PRIVACY_NOTICE_APPROVED === 'true'
  },
  specifications: [
    { label: 'BEDROOMS', value: clean(env.VITE_PROPERTY_BEDROOMS) },
    { label: 'PRIVATE POOL', value: clean(env.VITE_PROPERTY_POOL) },
    { label: 'BUILT-UP AREA', value: clean(env.VITE_PROPERTY_BUILT_UP_AREA) },
    { label: 'LEVELS', value: clean(env.VITE_PROPERTY_LEVELS) }
  ].filter(item => item.value)
}

export const whatsappUrl = siteConfig.contact.whatsapp
  ? `https://wa.me/${siteConfig.contact.whatsapp}`
  : ''
