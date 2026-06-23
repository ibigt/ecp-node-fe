const forge = require('node-forge')
const { webcrypto } = require('crypto')

const publicKeyPem = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyRbDyHoETNxqsV60QGmT
y2YU4snOlrmRQ4ttbQTmUcr0j8DlGAyUs4jN/ZcN2gFNUCGRP3/RzfcrX2lEyL3D
ydTjuO0bZs2w5cKJyCHoKcbRXKp2xUETdXjBCeZeR8JQAbMxGbBJ8cJIRlYrYppE
dd/9OJo40jUCTd+fRQrCncC562z/EIp1VEe6fTfRIVnmH7zWJLUqK93+Bv3UBhK7
A1SIdxUW07lMrkyFBJ9h4kH3XNT3g0yxIQeNxl4moyrIAxH24IaKF+oxm/e6GhWb
fNADy53VO3GjzcBJKmQnV490L/K7icyXnze0eDPEYFj8jdSyrT5AioVJFCpR1zLm
3QIDAQAB
-----END PUBLIC KEY-----`

function pemToArrayBuffer(pem) {
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')
  const binary = Buffer.from(b64, 'base64')
  return binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength)
}

async function main() {
  const pwd = 'Fnii@123'
  const spki = pemToArrayBuffer(publicKeyPem)
  const key = await webcrypto.subtle.importKey(
    'spki',
    spki,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  )
  const enc = await webcrypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    key,
    new TextEncoder().encode(pwd)
  )
  const b64 = Buffer.from(enc).toString('base64')
  console.log('WebCrypto RSA-OAEP SHA-256:', b64.slice(0, 80))

  const pub = forge.pki.publicKeyFromPem(publicKeyPem)
  const bytes = forge.util.createBuffer(pwd, 'utf8').getBytes()
  const forgeEnc = pub.encrypt(bytes, 'RSA-OAEP', {
    md: forge.md.sha256.create(),
    mgf1: { md: forge.md.sha256.create() },
  })
  console.log('forge OAEP sha256+sha256:', forge.util.encode64(forgeEnc).slice(0, 80))
}

main().catch(console.error)
