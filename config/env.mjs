import { defaultSiteTokens } from "./default.mjs"

/**
 * 解析单个 SITE_n 环境变量字符串
 * 格式示例: "name=Master,backend_url=wss://example.com,token=ABC"
 */
function parseSiteEnv(rawEnv) {
  const site = {}
  const pattern = /(\w+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^,]*))(?:\s*,\s*|\s*$)/g
  let match
  while ((match = pattern.exec(rawEnv))) {
    const key = match[1]
    const value = match[2] !== undefined
      ? match[2].replace(/\\(.)/g, '$1')
      : (match[3] ?? '').trim()
    site[key] = value
  }
  return site
}

function removeEmptyValue(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => !!v)
  )
}

export function buildEnvConfigOld() {
  // 从环境变量 SITE_1, SITE_2, ... 构建 token 列表
  const siteTokens = []
  for (let i = 1; ; i++) {
    const envVar = process.env[`SITE_${i}`]
    if (!envVar) break

    const fields = parseSiteEnv(envVar)
    siteTokens.push({
      name: fields.name || `master-${i}`,
      backend_url: fields.backend_url || fields.url || '',
      token: fields.token || '',
    })
  }

  const envConfig = {
    user_preferences: {},
    site_tokens: siteTokens
  }

  return envConfig
}

export function buildEnvConfig() {
  if (process.env.NODEGET_CONFIG) {
    let config
    try {
      config = JSON.parse(process.env.NODEGET_CONFIG)
    } catch (error) {
      throw new Error(`NODEGET_CONFIG is not valid JSON: ${error instanceof Error ? error.message : String(error)}`)
    }
    if (!Array.isArray(config.site_tokens) || config.site_tokens.length === 0) {
      throw new Error('NODEGET_CONFIG must contain a non-empty site_tokens array')
    }
    for (const site of config.site_tokens) {
      if (!site || typeof site.backend_url !== 'string' || !site.backend_url || typeof site.token !== 'string' || !site.token) {
        throw new Error('NODEGET_CONFIG site_tokens entries must include backend_url and token')
      }
    }
    return { ...config, user_preferences: config.user_preferences || {} }
  }

  // For compatibility
  return buildEnvConfigOld()
}