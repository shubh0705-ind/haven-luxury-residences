const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const clean = value => typeof value === 'string' ? value.trim() : ''

export function validateInquiry(input) {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const value = {
    name: clean(body.name),
    email: clean(body.email).toLowerCase(),
    phone: clean(body.phone),
    interest: clean(body.interest) || 'Private viewing',
    message: clean(body.message)
  }
  const errors = {}
  if (value.name.length < 2 || value.name.length > 100) errors.name = 'Enter a name between 2 and 100 characters.'
  if (value.email.length > 254 || !emailPattern.test(value.email)) errors.email = 'Enter a valid email address.'
  if (value.phone.length > 30) errors.phone = 'Phone number must be 30 characters or fewer.'
  if (value.interest.length > 60) errors.interest = 'Please select a valid enquiry type.'
  if (value.message.length > 2000) errors.message = 'Message must be 2,000 characters or fewer.'
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
    isSpam: clean(body.website).length > 0
  }
}
