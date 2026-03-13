import { describe, it, expect } from 'vitest'
import { rateLimit } from './rate-limit'

describe('rateLimit', () => {
  it('allows requests under limit', () => {
    const result = rateLimit('1.2.3.4', 'test-allow', 5, 60000)
    expect(result).toBeNull()
  })

  it('blocks requests over limit', () => {
    const ip = '5.6.7.8'
    for (let i = 0; i < 3; i++) {
      rateLimit(ip, 'test-block', 3, 60000)
    }
    const result = rateLimit(ip, 'test-block', 3, 60000)
    expect(result).not.toBeNull()
    expect(result?.status).toBe(429)
  })

  it('different IPs have separate limits', () => {
    for (let i = 0; i < 3; i++) {
      rateLimit('ip-a', 'test-sep', 3, 60000)
    }
    const result = rateLimit('ip-b', 'test-sep', 3, 60000)
    expect(result).toBeNull()
  })
})
