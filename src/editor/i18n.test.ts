import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { localeDir, parseChromePrefs } from './chromePrefs.ts'
import { missingI18nKeys, translate } from './i18n.ts'

describe('i18n', () => {
  it('covers every Arabic key in English', () => {
    assert.deepEqual(missingI18nKeys(), [])
  })

  it('returns locale-specific chrome labels', () => {
    assert.equal(translate('ar', 'tools.clear'), 'مسح الكل')
    assert.equal(translate('en', 'tools.clear'), 'Clear all')
    assert.equal(translate('en', 'missing.key'), 'missing.key')
  })

  it('labels the toggle inspector fields in both locales', () => {
    assert.equal(translate('ar', 'prop.disabled'), 'معطّل')
    assert.equal(translate('en', 'prop.disabled'), 'Disabled')
  })

  it('labels the new blocks in both locales', () => {
    assert.equal(translate('ar', 'block.toggle'), 'مفتاح')
    assert.equal(translate('en', 'block.toggle'), 'Toggle')
    assert.equal(translate('ar', 'block.tabs'), 'تبويبات')
    assert.equal(translate('en', 'block.tabs'), 'Tabs')
  })

  it('labels the modal block and its open flag in both locales', () => {
    assert.equal(translate('ar', 'block.modal'), 'نافذة منبثقة')
    assert.equal(translate('en', 'block.modal'), 'Modal')
    assert.equal(translate('ar', 'prop.open'), 'مفتوح')
    assert.equal(translate('en', 'prop.open'), 'Open')
  })

  it('labels the modal close button in both locales', () => {
    assert.equal(translate('ar', 'modal.close'), 'إغلاق')
    assert.equal(translate('en', 'modal.close'), 'Close')
  })

  it('labels the unsafe-content asset error in both locales', () => {
    assert.equal(translate('ar', 'error.asset.unsafe-content'), 'محتوى الملف غير آمن')
    assert.equal(translate('en', 'error.asset.unsafe-content'), 'The file contains unsafe content')
  })
})

describe('chrome prefs', () => {
  it('parses theme and locale and maps direction', () => {
    assert.deepEqual(parseChromePrefs(null), { theme: 'light', locale: 'ar' })
    assert.deepEqual(parseChromePrefs('{"theme":"dark","locale":"en"}'), {
      theme: 'dark',
      locale: 'en',
    })
    assert.equal(localeDir('ar'), 'rtl')
    assert.equal(localeDir('en'), 'ltr')
  })
})
