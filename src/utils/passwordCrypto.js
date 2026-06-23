/**
 * 密码 RSA 加密工具
 * 对接 GET /crypto/public-key 返回的 algorithm 字段（如 RSA-OAEP-SHA256）
 * 优先 Web Crypto API，HTTP 非安全上下文回退 node-forge
 */

import forge from 'node-forge'
import request from '@/utils/request'

let cachedPublicKey = null
let cachedKeyId = null
let cachedAlgorithm = null

/** 规范化 PEM 公钥（兼容 JSON 中的 \n 转义） */
function normalizePem(pem) {
  return String(pem || '').replace(/\\n/g, '\n').trim()
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function pemToSpkiBuffer(pem) {
  const b64 = normalizePem(pem)
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s/g, '')
  const binary = atob(b64)
  const buffer = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    buffer[i] = binary.charCodeAt(i)
  }
  return buffer.buffer
}

/**
 * Web Crypto RSA-OAEP SHA-256（MGF1 同为 SHA-256，与多数现代 Java 实现一致）
 */
async function encryptWithWebCrypto(password, publicKeyPem) {
  if (!globalThis.crypto?.subtle) {
    return null
  }

  const spki = pemToSpkiBuffer(publicKeyPem)
  const key = await crypto.subtle.importKey(
    'spki',
    spki,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  )

  const encrypted = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    key,
    new TextEncoder().encode(password)
  )

  return arrayBufferToBase64(encrypted)
}

/**
 * node-forge RSA-OAEP，按 algorithm 字段选择参数
 */
function encryptWithForge(password, publicKeyPem, algorithm) {
  const publicKeyObj = forge.pki.publicKeyFromPem(normalizePem(publicKeyPem))
  const bytes = forge.util.createBuffer(password, 'utf8').getBytes()
  const algo = String(algorithm || 'RSA-OAEP-SHA256').toUpperCase()

  if (algo.includes('PKCS1') || algo.includes('PKCS#1')) {
    return forge.util.encode64(publicKeyObj.encrypt(bytes, 'RSAES-PKCS1-V1_5'))
  }

  // RSA-OAEP-SHA256：主哈希 SHA-256，MGF1 同为 SHA-256
  if (algo.includes('OAEP') && algo.includes('SHA256') && !algo.includes('MGF1SHA1')) {
    const encrypted = publicKeyObj.encrypt(bytes, 'RSA-OAEP', {
      md: forge.md.sha256.create(),
      mgf1: { md: forge.md.sha256.create() },
    })
    return forge.util.encode64(encrypted)
  }

  // RSA/ECB/OAEPWithSHA-256AndMGF1Padding（Java 默认 MGF1 为 SHA-1）
  if (algo.includes('OAEP')) {
    const encrypted = publicKeyObj.encrypt(bytes, 'RSA-OAEP', {
      md: forge.md.sha256.create(),
      mgf1: { md: forge.md.sha1.create() },
    })
    return forge.util.encode64(encrypted)
  }

  return forge.util.encode64(publicKeyObj.encrypt(bytes, 'RSAES-PKCS1-V1_5'))
}

/**
 * 获取公钥 GET /crypto/public-key
 * @returns {Promise<{keyId: string, publicKey: string, algorithm: string}>}
 */
export async function getPublicKey() {
  if (cachedPublicKey && cachedKeyId) {
    return { keyId: cachedKeyId, publicKey: cachedPublicKey, algorithm: cachedAlgorithm }
  }

  const res = await request({ url: '/crypto/public-key', method: 'get' })

  cachedKeyId = res.data?.keyId
  cachedPublicKey = normalizePem(res.data?.publicKey)
  cachedAlgorithm = res.data?.algorithm || 'RSA-OAEP-SHA256'

  if (!cachedPublicKey || !cachedKeyId) {
    throw new Error('获取公钥失败：响应数据不完整')
  }

  return {
    keyId: cachedKeyId,
    publicKey: cachedPublicKey,
    algorithm: cachedAlgorithm,
  }
}

/**
 * 加密密码
 * @param {string} password - 明文密码
 * @param {string} [publicKey] - 公钥 PEM（可选，不传则自动获取）
 * @returns {Promise<{cipher: string, keyId: string}>}
 */
export async function encryptPassword(password, publicKey) {
  if (!password) {
    throw new Error('密码不能为空')
  }

  let keyId
  let algorithm
  if (!publicKey) {
    const keyData = await getPublicKey()
    publicKey = keyData.publicKey
    keyId = keyData.keyId
    algorithm = keyData.algorithm
  } else {
    keyId = cachedKeyId
    algorithm = cachedAlgorithm || 'RSA-OAEP-SHA256'
    publicKey = normalizePem(publicKey)
  }

  try {
    const algo = String(algorithm || '').toUpperCase()
    let cipher = null

    // RSA-OAEP-SHA256 优先走 Web Crypto（与后端 algorithm 字段一致）
    if (algo.includes('OAEP') && globalThis.crypto?.subtle) {
      cipher = await encryptWithWebCrypto(password, publicKey)
    }

    if (!cipher) {
      cipher = encryptWithForge(password, publicKey, algorithm)
    }

    return { cipher, keyId }
  } catch (error) {
    console.error('密码加密失败:', error)
    throw new Error(`密码加密失败: ${error.message}`)
  }
}

/** 清除缓存的公钥（公钥轮换后调用） */
export function clearPublicKeyCache() {
  cachedPublicKey = null
  cachedKeyId = null
  cachedAlgorithm = null
}
